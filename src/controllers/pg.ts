import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { TryCatch } from "../middlewares/error.js";
import { Request, Response } from "express";

export const getPGById = TryCatch(async (req: Request, res: Response) => {
  const pgId = req.params.id;

  const pgDetails = await prisma.pG.findUnique({
    where: { id: pgId },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      address: true,
      allowedKgPerUserPerMonth: true,
      customers: {
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          address: true,
        },
      },
      pgShopLinks: {
        select: {
          laundryShop: {
            select: {
              id: true,
              name: true,
              phone: true,
              email: true,
              address: true,
              ratePerKg: true,
            },
          },
        },
      },
    },
  });

  const formatted = {
    ...pgDetails,
    laundryServices: pgDetails?.pgShopLinks.map(link => link.laundryShop),
  };

  return res.json(formatted);
});

  export const getPGDashboardData = TryCatch(async (req: Request, res: Response) => {
    const { pgId } = req.query;
  
    if (!pgId) {
      return res.status(400).json({ message: 'pgId is required' });
    }
  
    const now = new Date();
    const targetMonth = Number(req.query.month) || now.getMonth() + 1; // JavaScript months are 0-indexed
    const targetYear = Number(req.query.year) || now.getFullYear();
  
    // 1. Total number of residents
    const numberOfResidents = await prisma.customer.count({
      where: { pgId: pgId as string }
    });
  
    // 2. Total laundry weight this month
    const monthStart = new Date(targetYear, targetMonth - 1, 1);
    const monthEnd = new Date(targetYear, targetMonth, 0, 23, 59, 59, 999); // End of the month
  
    const laundryEntries = await prisma.laundryEntry.findMany({
      where: {
        pgId: pgId as string,
        dateCollected: {
          gte: monthStart,
          lte: monthEnd
        }
      },
      select: {
        totalKg: true,
        dateCollected: true
      }
    });
  
    const monthlyWeight = laundryEntries.reduce((sum, entry) => sum + entry.totalKg, 0);
    const averageKgPerUser = numberOfResidents > 0 ? monthlyWeight / numberOfResidents : 0;
  
    // 3. Chart Data: Daily laundry count and total weight
    const chartMap: Record<string, { count: number; weight: number }> = {};
  
    laundryEntries.forEach(entry => {
      const dateKey = entry.dateCollected.toISOString().split('T')[0]; // YYYY-MM-DD
      if (!chartMap[dateKey]) {
        chartMap[dateKey] = { count: 0, weight: 0 };
      }
      chartMap[dateKey].count += 1;
      chartMap[dateKey].weight += entry.totalKg;
    });
  
    const chartData = Object.entries(chartMap).map(([date, data]) => ({
      date,
      count: data.count,
      weight: data.weight
    }));
  
    return res.status(200).json({
      numberOfResidents,
      monthlyWeight,
      averageKgPerUser: parseFloat(averageKgPerUser.toFixed(2)),
      chartData
    });
  });
  export const getUsersByPGId = TryCatch(async (req: Request, res: Response) => {
    const { page = '1', pageSize = '10', search = '', id } = req.query;
    const pgId = id as string;
    if (!pgId) {
      return res.status(400).json({ message: 'pgId is required' });
    }
  
    const currentPage = Number(page);
    const size = Number(pageSize);
    const searchTerm = search.toString().trim();
  
    const whereClause: Prisma.CustomerWhereInput = {
      pgId,
      ...(searchTerm && {
        name: {
          contains: searchTerm,
          mode: 'insensitive',
        },
      }),
    };
  
    const [customers, totalCount] = await Promise.all([
      prisma.customer.findMany({
        skip: (currentPage - 1) * size,
        take: size,
        where: whereClause,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          roomNo: true,
          address: true,
        },
      }),
      prisma.customer.count({
        where: whereClause,
      }),
    ]);
  
    return res.status(200).json({
      data: customers,
      totalCount,
      currentPage,
      totalPages: Math.ceil(totalCount / size),
    });
  });
  export const getPGOrders = TryCatch(async (req: Request, res: Response) => {
    const { page = "1", pageSize = "10", customerName, status, paymentStatus } = req.query;
    const pgId = req.query.pgId as string;
  
    const currentPage = Number(page);
    const size = Number(pageSize);
  
    const whereClause: any = {
      pgId,
      customer: {
        name: customerName
          ? {
              contains: customerName as string,
              mode: "insensitive",
            }
          : undefined,
      },
      deliveredDate: status === "delivered"
        ? { not: null }
        : status === "pending"
        ? null
        : undefined,
      payments: paymentStatus
        ? {
            some: {
              paid: paymentStatus === "paid",
            },
          }
        : undefined,
    };
  
    const [orders, totalCount] = await Promise.all([
      prisma.laundryEntry.findMany({
        skip: (currentPage - 1) * size,
        take: size,
        where: whereClause,
        include: {
          customer: true,
          payments: true,
        },
      }),
      prisma.laundryEntry.count({ where: whereClause }),
    ]);
  
    return res.status(200).json({
      data: orders,
      totalCount,
      currentPage,
      totalPages: Math.ceil(totalCount / size),
    });
  });
  export const updatePGById = TryCatch(async (req: Request, res: Response) => {
    const pgId = req.query.id as string;
    const { name, phone, email, address, allowedKgPerUserPerMonth } = req.body;
  
    const updatedPG = await prisma.pG.update({
      where: { id: pgId },
      data: {
        name,
        phone,
        email,
        address,
        allowedKgPerUserPerMonth,
      },
    });
  
    return res.status(200).json(updatedPG);
  });
  export const getRecentOrders= TryCatch(async (req: Request, res: Response) => {
    const pgId= req.query.pgId as string;
    const orders= await prisma.laundryEntry.findMany({
      where: { pgId },
      orderBy: { createdAt: "desc" },
      take: 5,
        include: {
          customer: {
            select: {
              name: true,
            },
          },
          pg: {
            select: {
              name: true,
            },
          },
          payments: {
            select: {
              amount: true,
              paidDate: true,
            },
          },
        },
      });
      return res.status(200).json(orders);
    });  