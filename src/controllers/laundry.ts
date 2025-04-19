import { prisma } from "../lib/prisma.js";
import { TryCatch } from "../middlewares/error.js";
import { startOfMonth, endOfMonth, eachDayOfInterval, format } from 'date-fns';
import { LaundryItemType } from "../types/types.js";
import { Request, Response } from "express";



export const getDashboardData = TryCatch(async (req:Request, res:Response) => {
    const laundryShopId = req.params.id as string;
    if (!laundryShopId) {
      return res.status(400).json({ message: "Invalid Laundry" });
    }
  
    const now = new Date();
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
  
    // 1. PG Links
    const pgLinksCount = await prisma.pGShopLink.count({
      where: { laundryShopId }
    });
  
    // 2. Users (Direct + PG)
    const customers = await prisma.customer.findMany({
      where: {
        laundryEntries: {
          some: { laundryShopId }
        }
      },
      select: { id: true, pgId: true }
    });
  
    const pgUsers = customers.filter(c => c.pgId !== null).length;
    const directUsers = customers.filter(c => c.pgId === null).length;
    const totalUsers = customers.length;
  
    // 3. Total Earnings (Paid payments this month)
    const paymentsSum = await prisma.payment.aggregate({
      _sum: { amount: true },
      where: {
        laundryShopId,
        paidDate: {
          gte: startOfMonth,
          lte: now
        },
        paid: true,
      }
    });
  
    const totalEarnings = paymentsSum._sum.amount || 0;
  
    // 4. Total Laundry Weight Collected (this month)
    const weightSum = await prisma.laundryEntry.aggregate({
      _sum: { totalKg: true },
      where: {
        laundryShopId,
        dateCollected: {
          gte: startOfMonth,
          lte: now
        }
      }
    });
  
    const totalWeightKg = weightSum._sum.totalKg || 0;
  
    return res.status(200).json({
      pgLinks: pgLinksCount,
      pgUsers,
      directUsers,
      totalUsers,
      totalEarningsThisMonth: totalEarnings,
      totalLaundryWeightKgThisMonth: totalWeightKg
    });
  });
  export const getDailyEarningsPGWise = TryCatch(async (req:Request, res:Response,) => {
    const laundryShopId = req.params.id as string;
  
    if (!laundryShopId) {
      return res.status(400).json({ message: "Missing laundryShopId" });
    }
  
    const now = new Date();
    const start = startOfMonth(now);
    const end = endOfMonth(now);
  
    // Get all PGs linked to this shop
    const pgLinks = await prisma.pGShopLink.findMany({
      where: { laundryShopId },
      include: { pg: true }
    });
  
    const pgMap = pgLinks.reduce((acc, link) => {
      acc[link.pg.id] = link.pg.name;
      return acc;
    }, {} as Record<string, string>);
  
    // Get all payments for this shop in this month where PG is present
    const payments = await prisma.payment.findMany({
      where: {
        laundryShopId,
        paidDate: {
          gte: start,
          lte: end
        },
        laundryEntry: {
          pgId: {
            not: null
          }
        }
      },
      select: {
        amount: true,
        paidDate: true,
        laundryEntry: {
          select: {
            pgId: true
          }
        }
      }
    });
  
    // Prepare date buckets
    const days = eachDayOfInterval({ start, end }).map(d => format(d, 'yyyy-MM-dd'));
    const result: Record<string, Record<string, number>> = {};
  
    for (const day of days) {
      result[day] = {};
      for (const pgId in pgMap) {
        result[day][pgMap[pgId]] = 0;
      }
    }
  
    // Populate earnings
    for (const payment of payments) {
      if (!payment.paidDate || !payment.laundryEntry || !payment.laundryEntry.pgId) continue;
  
      const dateStr = format(payment.paidDate, 'yyyy-MM-dd');
      const pgName = pgMap[payment.laundryEntry.pgId];
  
      if (result[dateStr] && pgName) {
        result[dateStr][pgName] += payment.amount;
      }
    }
  
    return res.status(200).json({ data: result });
  });
  // Recent Orders API
export const getRecentOrders = TryCatch(
    async (req:Request, res:Response) => {
      const  laundryShopId  = req.params.id;
  
      const orders = await prisma.laundryEntry.findMany({
        where: {
          laundryShopId: laundryShopId,
        },
        orderBy: {
          dateCollected: 'desc',
        },
        take: 5, // Fetch only the 5 most recent orders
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
  
      return res.json(orders);
    }
  );
  // Today's Collections API
export const getTodaysCollections = TryCatch(
    async (req:Request,res:Response) => {
      const today = new Date().toISOString().split('T')[0]; // Format date to YYYY-MM-DD
  
      const collections = await prisma.laundryEntry.findMany({
        where: {
          laundryShopId: req.params.id,
          dateCollected: {
            gte: new Date(today),
            lt: new Date(new Date(today).setDate(new Date(today).getDate() + 1)), // Filter for today's date
          },
        },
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
            },
          },
        },
      });
  
      const response = collections.map((entry) => {
        const entryData: any = {
          amount: entry.payments[0]?.amount || 0,
          pg: entry.pg ? { name: entry.pg.name } : undefined,
          customer: entry.customer ? { name: entry.customer.name } : undefined,
        };
  
        return entryData;
      });
  
      return res.json(response);
    }
  );
// Pending Payments API
export const getPendingPayments = TryCatch(
    async (req:Request,res:Response) => {
      const payments = await prisma.payment.findMany({
        where: {
          laundryShopId: req.params.id,
          paidDate: null, // Find payments where the `paidDate` is null (pending)
        },
        orderBy: {
          date: 'desc', // Order by the most recent payments
        },
        take: 5, // Only the top 5 payments
        select: {
          amount: true,
          laundryEntry: {
            select: {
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
            },
          },
        },
      });
  
      return res.json(payments);
    }
  );
  // Show PG customers with details API
  export const getPGsByLaundryShop = TryCatch(
    async (req: Request, res: Response) => {
      const { id: laundryShopId } = req.params;
      const { page = '1', pageSize = '10' } = req.query;
  
      const currentPage = Number(page);
      const size = Number(pageSize);
  
      const [pgLinks, totalCount] = await Promise.all([
        prisma.pGShopLink.findMany({
          where: {
            laundryShopId,
          },
          skip: (currentPage - 1) * size,
          take: size,
          select: {
            pg: {
              select: {
                name: true,
                phone: true,
                // Assuming email is stored in a `PG` field (add it to model if not)
                // If PG doesn't have email, remove this
                // email: true 
              }
            }
          }
        }),
        prisma.pGShopLink.count({
          where: {
            laundryShopId,
          },
        }),
      ]);
  
      // Extract only PG data from links
      const pgs = pgLinks.map(link => link.pg);
  
      return res.json({
        data: pgs,
        totalCount,
        currentPage,
        totalPages: Math.ceil(totalCount / size),
      });
    }
  );
  
  
  // Get PG details by ID
export const getPGById = TryCatch(
    async (req:Request, res:Response) => {
      const pgId = req.params.id;
  
      const pgDetails = await prisma.pG.findUnique({
        where: {
          id: pgId,
        },
        select: {
            allowedKgPerUserPerMonth: true,
          customers: {
            select: {
              name: true,
              phone: true,
              email: true,
            },
          },
          pgShopLinks: {
            select: {
              laundryShop: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      });
  
      return res.json(pgDetails);
    }
  );
  // Dislink PG from LaundryShop
// Dislink PG from LaundryShop (alternative solution)
export const dislinkPG = TryCatch(
    async (req:Request, res:Response) => {
      const { pgId, laundryShopId } = req.body;
  
      // First, find the link
      const link = await prisma.pGShopLink.findFirst({
        where: {
          pgId: pgId,
          laundryShopId: laundryShopId, // Filter by pgId and laundryShopId
        },
      });
  
      if (!link) {
        return res.status(404).json({ message: 'Link not found' });
      }
  
      // Then, delete the found link
      await prisma.pGShopLink.delete({
        where: {
          id: link.id, // Delete by the link's unique ID
        },
      });
  
      return res.json({ message: 'PG successfully unlinked from Laundry Shop' });
    }
  );
  
  // Show all users with PG info
  export const getUsersWithPG = TryCatch(async (req: Request, res: Response) => {
    const { page = '1', pageSize = '10' } = req.query;
    const laundryShopId = req.params.id;
    const currentPage = Number(page);
    const size = Number(pageSize);
  
    // 1. Find all PGs assigned to this laundry shop
    const pgLinks = await prisma.pGShopLink.findMany({
      where: { laundryShopId },
      select: { pgId: true }
    });
  
    const linkedPGIds = pgLinks.map(link => link.pgId);
  
    // 2. Query customers who are:
    //    - Either directly linked to this laundryShop
    //    - OR belong to PGs that are assigned to this laundryShop
    const [customers, totalCount] = await Promise.all([
      prisma.customer.findMany({
        skip: (currentPage - 1) * size,
        take: size,
        where: {
          OR: [
            { laundryEntries: { some: { laundryShopId } } },
            { pgId: { in: linkedPGIds } }
          ]
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          roomNo: true,
          pg: {
            select: {
              id: true,
              name: true
            }
          },
          laundryShop:{
            select: {
              id: true,
              name: true
            }
          }
        }
      }),
  
      prisma.customer.count({
        where: {
          OR: [
            { laundryShopId },
            { pgId: { in: linkedPGIds } }
          ]
        }
      })
    ]);
  
    return res.json({
      data: customers,
      totalCount,
      currentPage,
      totalPages: Math.ceil(totalCount / size)
    });
  });
  
  
  
  // Get user details by ID
export const getUserById = TryCatch(
    async (req:Request, res:Response) => {
      const { id } = req.params;
  
      const userDetails = await prisma.customer.findUnique({
        where: {
          id,
        },
        include: {
          pg: {
            select: {
              name: true,
            },
          },
          laundryEntries: {
            select: {
              totalKg: true,
              deliveredDate: true,
              overLimit: true,
              extraCharge: true,
              dateCollected: true,
            },
          },
        },
      });
  
      return res.json(userDetails);
    }
  );
  // Search Orders with Pagination
  export const searchOrders = TryCatch(
    async (req:Request, res:Response) => {
      const { page = '1', pageSize = '10', searchQuery = '' } = req.query;
  
      const currentPage = Number(page);
      const size = Number(pageSize);
  
      const orders = await prisma.laundryEntry.findMany({
        where: {
          laundryShopId: req.params.id,
          OR: [
            {
              customer: {
                name: {
                  contains: searchQuery as string,
                  mode: 'insensitive',
                },
              },
            },
            {
              pg: {
                name: {
                  contains: searchQuery as string,
                  mode: 'insensitive',
                },
              },
            },
          ],
        },
        skip: (currentPage - 1) * size,
        take: size,
        orderBy: {
          dateCollected: 'desc',
        },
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
              paid: true,
              amount: true,
              paidDate: true,
            },
          },
        },
      });
  
      return res.json(orders);
    }
  );
  // Create New Collection API
  export const createNewCollection = TryCatch(async (req:Request, res:Response) => {
    const {
      customerId,
      pgId,
      laundryShopId,
      totalKg,
      notes,
      items = [],
      payment
    } = req.body;
  
    // 1. Create Laundry Entry
    const laundryEntry = await prisma.laundryEntry.create({
      data: {
        customerId,
        pgId,
        laundryShopId,
        totalKg,
        notes,
        dateCollected: new Date(),
        laundryItems: {
          create: items.map((item: LaundryItemType) => ({
            type: item.type,
            quantity: item.quantity,
            weightKg: item.weight
          }))
        }
      }
    });
  
    // 2. Create Payment (if provided)
    if (payment?.amount) {
      await prisma.payment.create({
        data: {
          customerId,
          laundryEntryId: laundryEntry.id,
          laundryShopId,
          amount: payment.amount,
          paid: payment.paid || false,
          paidDate: payment.paid ? new Date() : null
        }
      });
    }
  
    res.status(201).json({
      message: "New laundry collection created",
      laundryEntryId: laundryEntry.id
    });
  });
  