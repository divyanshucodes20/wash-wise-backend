import { prisma } from "../lib/prisma.js";
import { TryCatch } from "../middlewares/error.js";
import { Request,Response } from "express";
import { startOfMonth } from "date-fns";

export const getAdminDashboardData = TryCatch(async (req: Request, res: Response) => {
  const startDate = startOfMonth(new Date());

  const [totalUsers] = await Promise.all([
    prisma.customer.count(),
  ]);

  const [totalPGs] = await Promise.all([
    prisma.pG.count(),
  ]);

  const [totalLaundries] = await Promise.all([
    prisma.laundryShop.count(),
  ]);

  const [totalOrders, monthlyOrders] = await Promise.all([
    prisma.laundryEntry.count(),
    prisma.laundryEntry.count({ where: { createdAt: { gte: startDate } } }),
  ]);

  res.status(200).json({
    users: totalUsers,
    pgs: totalPGs,
    laundries: totalLaundries,
    orders: { total: totalOrders, monthly: monthlyOrders },
  });
});


export const getAdminRecentOrders = TryCatch(async (req: Request, res: Response) => {
    const orders = await prisma.laundryEntry.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { customer: true, payments: true },
    });
    res.status(200).json(orders);
  });
  
  export const getAdminRecentUsers = TryCatch(async (req: Request, res: Response) => {
    const users = await prisma.customer.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { pg: true },
    });
    res.status(200).json(users);
  });
  
  export const getAdminRecentPGs = TryCatch(async (req: Request, res: Response) => {
    const pgs = await prisma.pG.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    res.status(200).json(pgs);
  });
  
  export const getAdminRecentLaundryShops = TryCatch(async (req: Request, res: Response) => {
    const shops = await prisma.laundryShop.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    res.status(200).json(shops);
  });
  

export const getAllUsers = TryCatch(async (req: Request, res: Response) => {
    const users = await prisma.customer.findMany({
      include: { pg: true, laundryShop: true },
    });
    res.status(200).json(users);
  });
  
  export const getAllPGs = TryCatch(async (req: Request, res: Response) => {
    const pgs = await prisma.pG.findMany()
    res.status(200).json(pgs);
  });
  
  export const getAllLaundryShops = TryCatch(async (req: Request, res: Response) => {
    const shops = await prisma.laundryShop.findMany()
    res.status(200).json(shops);
  });
  
  export const getAllOrders = TryCatch(async (req: Request, res: Response) => {
    const orders = await prisma.laundryEntry.findMany({
      include: {
        customer: true,
        laundryItems: true,
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.status(200).json(orders);
  });
  

export const approvePg = TryCatch(async (req: Request, res: Response) => {
    const pgId = req.query.id as string;
  
    await prisma.pG.update({
      where: { id: pgId },
      data: { isVerified: true },
    });
  
    res.status(200).json({ message: "PG approved", success: true});
  });
  
  export const approveLaundryShop = TryCatch(async (req: Request, res: Response) => {
    const shopId = req.query.id as string;
  
    await prisma.laundryShop.update({
      where: { id: shopId },
      data: { isVerified: true },
    });
  
    res.status(200).json({ message: "Laundry shop approved", success: true});
  });
  export const newAdmin = TryCatch(async (req: Request, res: Response) => {
    const { email,name,id} = req.body;
    const admin = await prisma.admin.create({
      data: {
        email,
        name,
        id,
      },
    });
    res.status(201).json({ message: "Admin created", success: true, admin });
  });
  