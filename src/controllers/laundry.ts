import { prisma } from "../lib/prisma.js";
import { TryCatch } from "../middlewares/error.js";
import { startOfMonth, endOfMonth, eachDayOfInterval, format, add } from 'date-fns';
import { LaundryItemType } from "../types/types.js";
import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import admin from "firebase-admin"



export const getDashboardData = TryCatch(async (req:Request, res:Response) => {
    const laundryShopId = req.query.id as string;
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
    const laundryShopId = req.query.id as string;
  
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
      const  laundryShopId  = req.query.id as string;
  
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
  
      return res.json(orders).status(200);
    }
  );
  // Today's Collections API
export const getTodaysCollections = TryCatch(
    async (req:Request,res:Response) => {
      const today = new Date().toISOString().split('T')[0]; // Format date to YYYY-MM-DD
  
      const collections = await prisma.laundryEntry.findMany({
        where: {
          laundryShopId: req.query.id as string,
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
  
      return res.json(response).status(200);
    }
  );
// Pending Payments API
export const getPendingPayments = TryCatch(
    async (req:Request,res:Response) => {
      const payments = await prisma.payment.findMany({
        where: {
          laundryShopId: req.query.id as string,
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
  
      return res.json(payments).status(200);
    }
  );
  // Show PG customers with details API
  export const getPGsByLaundryShop = TryCatch(
    async (req: Request, res: Response) => {
      const laundryShopId = req.query.id as string;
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
      }).status(200);
    }
  );
// Dislink PG from LaundryShop (alternative solution)
export const dislinkPG = TryCatch(
    async (req:Request, res:Response) => {
      const { pgId} = req.body;
      const laundryShopId = req.query.id as string;
  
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
  
      return res.json({ message: 'PG successfully unlinked from Laundry Shop',success:true }).status(200);
    }
  );
  
  // Show all users with PG info
export const getUsersWithPG = TryCatch(async (req: Request, res: Response) => {
  const { page = '1', pageSize = '10', search = '' } = req.query;
  const laundryShopId = req.query.id as string;
  const currentPage = Number(page);
  const size = Number(pageSize);
  const searchQuery = String(search).trim();

  // 1. Find all PGs assigned to this laundry shop
  const pgLinks = await prisma.pGShopLink.findMany({
    where: { laundryShopId },
    select: { pgId: true }
  });

  const linkedPGIds = pgLinks.map(link => link.pgId);

  // 2. Build common filters
  const baseWhere: Prisma.CustomerWhereInput = {
    OR: [
      { laundryEntries: { some: { laundryShopId } } },
      { pgId: { in: linkedPGIds } }
    ],
    ...(searchQuery && {
      name: {
        contains: searchQuery,
        mode: Prisma.QueryMode.insensitive
      }
    })
  };

  const [customers, totalCount] = await Promise.all([
    prisma.customer.findMany({
      skip: (currentPage - 1) * size,
      take: size,
      where: baseWhere,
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
        laundryShop: {
          select: {
            id: true,
            name: true
          }
        }
      }
    }),
    prisma.customer.count({ where: baseWhere })
  ]);

  return res.status(200).json({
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
          laundryShopId: req.query.id as string,
        },
        select: {
          address: true,
          email: true,
          phone: true,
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
  
      return res.json(userDetails).status(200);
    }
  );

  // Create New Collection API
  export const createNewCollection = TryCatch(async (req:Request, res:Response) => {
    const {
      customerId,
      pgId,
      totalKg,
      items = [],
      payment
    } = req.body;
    const laundryShopId = req.query.id as string;


  
    // 1. Create Laundry Entry
    const laundryEntry = await prisma.laundryEntry.create({
      data: {
        customerId,
        pgId,
        laundryShopId,
        totalKg,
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
      success: true,
    });
  });
  export const getLaundryById = TryCatch(
    async (req:Request, res:Response) => {
      const { id } = req.params;
  
      const laundry = await prisma.laundryShop.findUnique({
        where: {
          id,
        },
        select:{
          phone: true,
          email: true,
          name: true,
          address: true,
        }
      });
  
      return res.json(laundry).status(200);
    });
  export const markPaymentAsPaid=TryCatch(async(req:Request,res:Response)=>{
    const { paymentId } = req.body;
    const laundryShopId = req.query.id as string;
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      select: { amount: true, paid: true, laundryEntryId: true }
    });
    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }
    if (payment.paid) {
      return res.status(400).json({ message: "Payment already marked as paid" });
    }
    await prisma.payment.update({
      where: { id: paymentId,laundryShopId },
      data: { paid: true, paidDate: new Date() }
    });
    return res.status(200).json({ message: "Payment marked as paid",success:true });

  })
  export const checkLaundryLimit = TryCatch(async (req: Request, res: Response) => {
    const { customerId, pgId, newWeight } = req.body;
  
    if (!customerId || !pgId || !newWeight) {
      return res.status(400).json({ message: "Missing required fields" });
    }
  
    // 1. Fetch PG and get monthly kg limit
    const pg = await prisma.pG.findUnique({
      where: { id: pgId },
      select: { allowedKgPerUserPerMonth: true }
    });
  
    if (!pg) {
      return res.status(404).json({ message: "PG not found" });
    }
  
    const allowedLimit = pg.allowedKgPerUserPerMonth;
  
    // 2. Get current month date range
    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const endOfMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0);
  
    // 3. Sum totalKg for this customer + PG in this month
    const laundry=await prisma.laundryShop.findUnique({
      where:{
        id:req.query.id as string
      },
      select:{
        ratePerKg:true
      }
    })
    const pastWeight = await prisma.laundryEntry.aggregate({
      where: {
        customerId,
        pgId,
        laundryShopId: req.query.id as string,
        dateCollected: {
          gte: startOfMonth,
          lte: endOfMonth
        }
      },
      _sum: {
        totalKg: true
      }
    });
  
    const alreadyUsed = pastWeight._sum.totalKg || 0;
    const projectedTotal = alreadyUsed + newWeight;
  
    if (projectedTotal > allowedLimit) {
      const excessKg = projectedTotal - allowedLimit;
  
      return res.status(200).json({
        exceeded: true,
        allowedLimit,
        usedSoFar: alreadyUsed,
        total: projectedTotal,
        ratePerKg: laundry?.ratePerKg,
        excessKg: +excessKg.toFixed(2),
        message: `Limit exceeded by ${excessKg.toFixed(2)} kg`
      });
    }
  
    return res.status(200).json({
      exceeded: false,
      allowedLimit,
      usedSoFar: alreadyUsed,
      total: projectedTotal,
      message: "Within monthly PG limit"
    });
  });

  export const getDirectUsers = TryCatch(
    async (req: Request, res: Response) => {
      const { page = '1', pageSize = '10', search = '' } = req.query;
      const laundryShopId = req.query.id as string;
  
      const currentPage = Number(page);
      const size = Number(pageSize);
      const searchQuery = String(search).trim();
  
      const whereCondition: Prisma.CustomerWhereInput = {
        laundryEntries: {
          some: { laundryShopId },
        },
        pgId: null,
        ...(searchQuery && {
          name: {
            contains: searchQuery,
            mode: Prisma.QueryMode.insensitive
          }
        })
      };
  
      const [customers, totalCount] = await Promise.all([
        prisma.customer.findMany({
          skip: (currentPage - 1) * size,
          take: size,
          where: whereCondition,
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            roomNo: true,
            laundryShop: {
              select: {
                id: true,
                name: true
              }
            }
          },
        }),
        prisma.customer.count({ where: whereCondition }),
      ]);
  
      return res.status(200).json({
        data: customers,
        totalCount,
        currentPage,
        totalPages: Math.ceil(totalCount / size),
      });
    }
  );
  
  
  export const removeDirectUser = TryCatch(
    async (req:Request, res:Response) => {
      const { id } = req.params;
      const laundryShopId = req.query.id as string;
  
      const user=await prisma.customer.findUnique({
        where: {
          id,
          laundryEntries: {
            some: { laundryShopId },
          },
          pgId: null,
        },
      });
      if (user && !user.pgId) {
        user.laundryShopId = null;
      }
  
      return res.status(200).json({ message: "User removed successfully", success: true });
    });
  export const updatedLaundrySettings = TryCatch(
    async (req:Request, res:Response) => {
      const laundryShopId = req.query.id as string;
  
      const { phone, email, name, address,ratePerKg } = req.body;
  
      await prisma.laundryShop.update({
        where: {
          id:laundryShopId,
        },
        data: {
          phone,
          email,
          name,
          address,
          ratePerKg
        },
      });
  
      return res.status(200).json({
        message: "Laundry settings updated successfully",
        success: true,
      });
    }
  )
  export const newLaundryShop = TryCatch(
    async (req:Request, res:Response) => {
      const { phone, email, name, address,ratePerKg,id } = req.body;

      if (!phone || !email || !name || !address || !ratePerKg || !id) {
        return res.status(400).json({ message: "All fields are required" });
      }
      const existingLaundry = await prisma.laundryShop.findUnique({
        where: { id },
      });
      if(existingLaundry) {
        return res.status(200).json({
          success: true,
          message: `Welcome, ${existingLaundry.name}`,
          laundry: existingLaundry,
      });
      }

  
      const newLaundry = await prisma.laundryShop.create({
        data: {
          phone,
          email,
          name,
          address,
          ratePerKg,
          id,
        },
      });
  
      return res.status(201).json({
        success: true,
        message: `Welcome, ${newLaundry.name}`,
        laundry: newLaundry,
      });
    });
    export const getLaundryOrders = TryCatch(async (req: Request, res: Response) => {
      const { page = "1", pageSize = "10", customerName, status, paymentStatus, pgName } = req.query;
      const laundryShopId = req.query.laundryShopId as string;
    
      const currentPage = Number(page);
      const size = Number(pageSize);
    
      const whereClause: any = {
        laundryShopId,
        customer: {
          name: customerName
            ? {
                contains: customerName as string,
                mode: "insensitive",
              }
            : undefined,
        },
        pg: pgName
          ? {
              name: {
                contains: pgName as string,
                mode: "insensitive",
              },
            }
          : undefined,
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
            pg: true,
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
    export const addSingleUserInLaundry = TryCatch(async (req: Request, res: Response) => {
          const laundryShopId = req.query.id as string;
          const { name, email, phone, address,} = req.body;
        
          if (!email || !name || !phone || !address) {
            return res.status(400).json({ error: "Missing required fields" });
          }
          const defaultPassword = "washwise20";
        
          try {
            // Step 1: Firebase Auth
            const userRecord = await admin.auth().createUser({
              email,
              password: defaultPassword,
              displayName: name,
              phoneNumber: phone.startsWith("+") ? phone : `+91${phone}`,
            });
        
            // Step 2: Firestore
            await admin.firestore().collection("users").doc(userRecord.uid).set({
              name,
              email,
              phone,
              address,
              mustChangePassword: true,
              createdAt: new Date(),
            });
        
            // Step 3: Prisma DB
            await prisma.customer.create({
              data: {
                id: userRecord.uid,
                name,
                email,
                phone,
                address: address,
                laundryShopId,
              },
            });
        
            return res.status(200).json({ message: "User onboarded successfully", success: true });
          } catch (err: any) {
            if (err.code === "auth/email-already-exists") {
              return res.status(400).json({ error: "Email already exists" });
            }
            return res.status(500).json({ error: "User onboarding failed" });
          }
        });
    
        export const removeUserFromLaundry = TryCatch(async (req: Request, res: Response) => {
          const laundryShopId = req.query.id as string;
          const { userId } = req.body;
        
          if (!userId) {
            return res.status(400).json({ error: "User ID is required" });
          }
        
          try {
            // Step 1: Delete from Firebase Auth
            await admin.auth().deleteUser(userId);
        
            // Step 2: Delete from Firestore
            await admin.firestore().collection("users").doc(userId).delete();
        
            // Step 3: Delete from Prisma DB
            await prisma.customer.delete({ where: { id: userId,laundryShopId } });
        
            return res.status(200).json({ message: "User removed from PG successfully", success: true });
          } catch (err: any) {
            return res.status(500).json({ error: "Failed to remove user", details: err.message });
          }
        });
  