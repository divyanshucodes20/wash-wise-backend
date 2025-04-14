import { Request } from "express";
import { redis, redisTTL } from "../app.js";
import { TryCatch } from "../middlewares/error.js";
import { Order } from "../models/order.js";
import { NewOrderRequestBody, OrderItemType } from "../types/types.js";
import {orderDeletionEmail,orderPlacedEmail,orderPaymentSuccessEmail,orderShippedEmail,newOrderReceivedEmail} from "../utils/emails.js"
import { invalidateCache, uploadSingleToCloudinary} from "../utils/features.js";
import ErrorHandler from "../utils/utility-class.js";
import { User } from "../models/user.js";

export const myOrders = TryCatch(async (req, res, next) => {
  const { user } = req.query;

  const key = `my-orders-${user}`;

  let orders;

  orders = await redis.get(key);

  if (orders) orders = JSON.parse(orders);
  else {
    orders = await Order.find({ user }).populate("user", "name email");
    await redis.setex(key, redisTTL, JSON.stringify(orders));
  }
  return res.status(200).json({
    success: true,
    orders,
  });
});

export const allOrders = TryCatch(async (req, res, next) => {
  const key = `all-orders`;

  let orders;

  orders = await redis.get(key);

  if (orders) orders = JSON.parse(orders);
  else {
    //get confirmed payment orders only
    orders = await Order.find({paymentStatus:"Completed"}).populate("user", "name email");
    await redis.setex(key, redisTTL, JSON.stringify(orders));
  }
  return res.status(200).json({
    success: true,
    orders,
  });
});

export const getSingleOrder = TryCatch(async (req, res, next) => {
  const { id } = req.params;
  const key = `order-${id}`;

  let order;
  order = await redis.get(key);

  if (order) order = JSON.parse(order);
  else {
    order = await Order.findById(id).populate("user", "name email");

    if (!order) return next(new ErrorHandler("Order Not Found", 404));

    await redis.setex(key, redisTTL, JSON.stringify(order));
  }
  return res.status(200).json({
    success: true,
    order,
  });
});

export const newOrder = TryCatch(
  async (req: Request<{}, {}, NewOrderRequestBody>, res, next) => {
    const {
      shippingInfo,
      orderItems,
      user,
      subtotal,
      shippingCharges,
      discount,
      total,
      paymentRefId,
      paymentStatus,
    } = req.body;
    const paymentScreenShot = req.file as Express.Multer.File|undefined;

    if (!shippingInfo || !orderItems || !user || !subtotal || !total) {
      return next(new ErrorHandler("Please Enter All Fields", 400));
    }
    if(!paymentRefId || !paymentStatus || !paymentScreenShot){
      return next(new ErrorHandler("Please Enter Payment Details", 400));
    }

    if (orderItems.length === 0) {
      return next(new ErrorHandler("Please Add Items to Order", 400));
    }
    const shippingParsed = typeof shippingInfo === "string" ? JSON.parse(shippingInfo) : shippingInfo;
    const orderItemsParsed = typeof orderItems ==="string"?JSON.parse(orderItems):orderItems;
    const ssUrl=await uploadSingleToCloudinary(paymentScreenShot);
    const order = await Order.create({
      shippingInfo:shippingParsed,
      orderItems:orderItemsParsed,
      user,
      subtotal,
      shippingCharges,
      discount,
      total,
      paymentRefId,
      paymentStatus,
      //@ts-ignore
      paymentScreenShot: ssUrl?.url!,
    });
    const sanitizedItems: OrderItemType[] = order.orderItems.map((item) => ({
      name: item.name ?? "Unknown Item",
      photo: item.photo ?? "",
      price: item.price ?? 0,
      quantity: item.quantity ?? 1,
      productId: item.productId?.toString() ?? "unknown",
    }));
    const u=await User.findById(user);
    if (!u) return next(new ErrorHandler("User Not Found", 404));
    await newOrderReceivedEmail(u.name, u.email, sanitizedItems);    
    await orderPlacedEmail(u.email, order._id.toString())
    // Invalidate cache for relevant entities
    await invalidateCache({
      product: true,
      order: true,
      admin: true,
      userId:user,
      productId: order.orderItems.map((i) => String(i.productId)),
    });

    return res.status(201).json({
      success: true,
      message: "Order Placed Successfully",
    });
  }
);



export const processOrder = TryCatch(async (req, res, next) => {
  const { id } = req.params;

  const order = await Order.findById(id);

  if (!order) return next(new ErrorHandler("Order Not Found", 404));
  if(order.paymentStatus==="Pending"){
    return next(new ErrorHandler("Payment Not Confirmed.Please confirm payment status to process order", 400));
  }

  switch (order.status) {
    case "Processing":
      order.status = "Shipped";
      const user=await User.findById(order.user);
      if (!user) return next(new ErrorHandler("User Not Found", 404));
      await orderShippedEmail(user.email, order._id.toString())
      break;
    case "Shipped":
      order.status = "Delivered";
      break;
    default:
      order.status = "Delivered";
      break;
  }

  await order.save();

  await invalidateCache({
    product: false,
    order: true,
    admin: true,
    userId: order.user,
    orderId: String(order._id),
  });

  return res.status(200).json({
    success: true,
    message: "Order Processed Successfully",
  });
});

export const deleteOrder = TryCatch(async (req, res, next) => {
  const { id } = req.params;

  const order = await Order.findById(id);
  if (!order) return next(new ErrorHandler("Order Not Found", 404));

  const user=await User.findById(order.user);
  if (!user) return next(new ErrorHandler("User Not Found", 404));
  await order.deleteOne();
  const sanitizedItems: OrderItemType[] = order.orderItems.map((item) => ({
    name: item.name ?? "Unknown Item",
    photo: item.photo ?? "",
    price: item.price ?? 0,
    quantity: item.quantity ?? 1,
    productId: item.productId?.toString() ?? "unknown",
  }));
  await orderDeletionEmail(user.name,user.email,order._id.toString(),sanitizedItems);

  await invalidateCache({
    product: false,
    order: true,
    admin: true,
    userId: order.user,
    orderId: String(order._id),
  });


  return res.status(200).json({
    success: true,
    message: "Order Deleted Successfully",
  });
});
export const confirmPayment = TryCatch(async (req, res, next) => {
  const { id } = req.params;

  const order = await Order.findById(id);

  if (!order) return next(new ErrorHandler("Order Not Found", 404));

  if(order.paymentStatus==="Completed"){
    return next(new ErrorHandler("Payment Already Confirmed", 400));
  }
  order.paymentStatus = "Completed";
  await order.save();
  const user=await User.findById(order.user);
  if (!user) return next(new ErrorHandler("User Not Found", 404));
  await orderPaymentSuccessEmail(user.email, order._id.toString())

  await invalidateCache({
    product: false,
    order: true,
    admin: true,
    userId: order.user,
    orderId: String(order._id),
  });

  return res.status(200).json({
    success: true,
    message: "Order Processed Successfully",
  });
});
export const getNonPaymentOrders = TryCatch(async (req, res, next) => {
  const key = `non-payment-orders`;

  let orders;

  orders = await redis.get(key);

  if (orders) orders = JSON.parse(orders);
  else {
    //get unconfirmed payment orders only
    orders = await Order.find({paymentStatus:"Pending"}).populate("user", "name email");
    await redis.setex(key, redisTTL, JSON.stringify(orders));
  }
  return res.status(200).json({
    success: true,
    orders,
  });
});
export const getMyCompletedOrders = TryCatch(async (req, res, next) => {
  const { user } = req.query;

  const key = `my-completed-orders-${user}`;
  let orders: string | NewOrderRequestBody[] | null;

orders = await redis.get(key);


  if (orders) orders = JSON.parse(orders);
  else {
    orders = await Order.find({ user, status: "Delivered" }).populate("user", "name email");
    await redis.setex(key, redisTTL, JSON.stringify(orders));
  }

  return res.status(200).json({
    success: true,
    orders,
  });
});
export const getMyPendingOrders = TryCatch(async (req, res, next) => {
  const { user } = req.query;

  const key = `my-pending-orders-${user}`;

  let orders: string | NewOrderRequestBody[] | null;

orders = await redis.get(key);

  if (orders) orders = JSON.parse(orders);
  else {
    orders = await Order.find({ user, status: { $ne: "Delivered" } }).populate("user", "name email");
    await redis.setex(key, redisTTL, JSON.stringify(orders));
  }

  return res.status(200).json({
    success: true,
    orders,
  });
});
export const getAdminCompletedOrders = TryCatch(async (req, res, next) => {
  const key = `admin-completed-orders`;

  let orders: string | NewOrderRequestBody[] | null;

orders = await redis.get(key);

  if (orders) orders = JSON.parse(orders);
  else {
    orders = await Order.find({ status: "Delivered" }).populate("user", "name email");
    await redis.setex(key, redisTTL, JSON.stringify(orders));
  }

  return res.status(200).json({
    success: true,
    orders,
  });
});


