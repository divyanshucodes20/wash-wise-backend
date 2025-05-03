import { prisma } from "../lib/prisma.js";
import { TryCatch } from "../middlewares/error.js";
import { Request, Response } from "express";



export const getUserDashboardData = TryCatch(async (req: Request, res: Response) => {
    const userId = req.query.id as string;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  
    const user = await prisma.customer.findUnique({
      where: { id: userId },
      include: {
        pg: true,
        laundryShop: true,
      },
    });
  
    if (!user) return res.status(404).json({ message: 'User not found' });
  
    const laundryEntries = await prisma.laundryEntry.findMany({
      where: {
        customerId: userId,
        dateCollected: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });
  
    const totalKg = laundryEntries.reduce((acc, entry) => acc + entry.totalKg, 0);
    const orderCount = laundryEntries.length;
  
    res.status(200).json({
      monthlyLimit: user.pg ? user.pg.allowedKgPerUserPerMonth : null,
      usedKg: totalKg,
      remainingKg: user.pg ? user.pg.allowedKgPerUserPerMonth - totalKg : null,
      totalOrders: orderCount,
      laundryShop: user.laundryShop,
      pg: user.pg,
    });
  });
  

  export const getUserRecentOrders = TryCatch(async (req: Request, res: Response) => {
    const userId = req.query.id as string;
  
    const recentOrders = await prisma.laundryEntry.findMany({
      where: { customerId: userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        payments: true,
      },
    });
  
    res.status(200).json(recentOrders);
  });
  

  export const getUserById = TryCatch(async (req: Request, res: Response) => {
    const userId = req.query.id as string;
  
    const user = await prisma.customer.findUnique({
      where: { id: userId },
      include: {
        pg: true,
        laundryShop: true,
      },
    });
  
    if (!user) return res.status(404).json({ message: 'User not found' });
  
    res.status(200).json(user);
  });
  

  export const getUserOrders = TryCatch(async (req: Request, res: Response) => {
    const userId = req.query.id as string;
  
    const orders = await prisma.laundryEntry.findMany({
      where: { customerId: userId },
      include: {
        laundryItems: true,
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  
    res.status(200).json(orders);
  });
  

  export const updateUser = TryCatch(async (req: Request, res: Response) => {
    const userId = req.query.id as string;
    const { name, email, phone, address } = req.body;
  
    await prisma.customer.update({
      where: { id: userId },
      data: {
        name,
        email,
        phone,
        address,
      },
    });
  
    res.status(200).json({
      message: 'User updated successfully',
      success: true,
    });
  });
export const loginUser = TryCatch(async (req: Request, res: Response) => {
  const userid= req.query.id as string;
  const user = await prisma.customer.findUnique({
    where: { id: userid },
    include: {
      pg: true,
      laundryShop: true,
    },
  });
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.status(200).json({
    success: true,
    message: `Welcome back ${user.name}`,
    user
  });  
});
  