import express from "express";
import { adminOnly } from "../middlewares/auth.js";
import {
  allOrders,
  confirmPayment,
  deleteOrder,
  getAdminCompletedOrders,
  getMyCompletedOrders,
  getMyPendingOrders,
  getNonPaymentOrders,
  getSingleOrder,
  myOrders,
  newOrder,
  processOrder,
} from "../controllers/order.js";
import { singleUpload } from "../middlewares/multer.js";

const app = express.Router();

// route - /api/v1/order/new
app.post("/new",singleUpload, newOrder);

// route - /api/v1/order/my
app.get("/my", myOrders);
app.get("/my/pending",getMyPendingOrders);
app.get("/my/completed",getMyCompletedOrders);

// route - /api/v1/order/my
app.get("/all", adminOnly, allOrders);
app.get("/completed", adminOnly, getAdminCompletedOrders);


app
  .route("/:id")
  .get(getSingleOrder)
  .put(adminOnly, processOrder)
  .delete(adminOnly, deleteOrder);
app.put("/confirm/:id", adminOnly, confirmPayment);
app.get("/pending",adminOnly,getNonPaymentOrders);

export default app;
