import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { TryCatch } from "../middlewares/error.js";
import { Request, Response } from "express";
import xlsx from "xlsx";
import admin from "firebase-admin";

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

  return res.status(200).json(formatted);
});

  export const getPGDashboardData = TryCatch(async (req: Request, res: Response) => {
    const pgId  = req.query.id as string;
  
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
  
    await prisma.pG.update({
      where: { id: pgId },
      data: {
        name,
        phone,
        email,
        address,
        allowedKgPerUserPerMonth,
      },
    });
  
    return res.status(200).json({
      message: "PG updated successfully",
      success: true,
    });
  });
  export const getRecentOrders= TryCatch(async (req: Request, res: Response) => {
    const pgId= req.query.id as string;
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
    export const onboardUsersOfPg = TryCatch(async (req: Request, res: Response) => {
      const pgId = req.query.id as string;
      const filePath = req.file?.path as string;
    
      if (!pgId || !filePath) {
        return res.status(400).json({ error: "PG ID or file missing" });
      }
    
      const pg = await prisma.pG.findUnique({ where: { id: pgId } });
      const pgShopLink = await prisma.pGShopLink.findFirst({
        where: { pgId },
        select: { laundryShopId: true },
      });
    
      if (!pg) {
        return res.status(404).json({ error: "PG not found" });
      }
    
      const workbook = xlsx.readFile(filePath);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
    
      interface Student {
        name: string;
        email: string;
        phone: string;
        roomNo: string;
      }
    
      const students = xlsx.utils.sheet_to_json<Student>(sheet);
      const defaultPassword = "washwise20";
      const createdUids: string[] = [];
    
      try {
        for (const student of students) {
          const { name, email, phone, roomNo } = student;
    
          // Step 1: Create Firebase Auth User
          const userRecord = await admin.auth().createUser({
            email,
            password: defaultPassword,
            displayName: name,
            phoneNumber: phone.startsWith("+") ? phone : `+91${phone}`,
          });
    
          // Step 2: Store in Firestore
          try {
            await admin.firestore().collection("users").doc(userRecord.uid).set({
              name,
              email,
              phone,
              roomNo,
              pgId,
              mustChangePassword: true,
              createdAt: new Date(),
            });
          } catch (err) {
            await admin.auth().deleteUser(userRecord.uid);
            throw new Error(`Firestore failed for ${email}`);
          }
    
          // Step 3: Store in your database
          try {
            await prisma.customer.create({
              data: {
                id: userRecord.uid,
                name,
                email,
                phone,
                roomNo,
                pgId,
                address: pg.address,
                laundryShopId: pgShopLink?.laundryShopId,
              },
            });
          } catch (err) {
            await admin.auth().deleteUser(userRecord.uid);
            await admin.firestore().collection("users").doc(userRecord.uid).delete();
            throw new Error(`Database failed for ${email}`);
          }
    
          createdUids.push(userRecord.uid);
        }
    
        res.status(200).json({ message: "All students onboarded successfully", success: true });
      } catch (err) {
        for (const uid of createdUids) {
          try {
            await admin.auth().deleteUser(uid);
            await admin.firestore().collection("users").doc(uid).delete();
            await prisma.customer.delete({ where: { id: uid } });
          } catch (rollbackErr) {
            console.error(`Failed to rollback for UID ${uid}:`, rollbackErr);
          }
        }
    
        res.status(500).json({ error: "Student onboarding failed, all rolled back", success: false });
      }
    });
    export const addSingleUserInPg = TryCatch(async (req: Request, res: Response) => {
      const pgId = req.query.id as string;
      const { name, email, phone, roomNo } = req.body;
    
      if (!pgId || !email || !name || !phone || !roomNo) {
        return res.status(400).json({ error: "Missing required fields", success: false });
      }
    
      const pg = await prisma.pG.findUnique({ where: { id: pgId } });
      if (!pg) {
        return res.status(404).json({ error: "PG not found",success: false });
      }
    
      const pgShopLink = await prisma.pGShopLink.findFirst({
        where: { pgId },
        select: { laundryShopId: true },
      });
    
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
          roomNo,
          pgId,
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
            roomNo,
            pgId,
            address: pg.address,
            laundryShopId: pgShopLink?.laundryShopId,
          },
        });
    
        return res.status(200).json({ message: "User onboarded successfully", success: true });
      } catch (err: any) {
        if (err.code === "auth/email-already-exists") {
          return res.status(400).json({ error: "Email already exists" });
        }
        return res.status(500).json({ error: "User onboarding failed", success: false,});
      }
    });
    export const removeUserFromPg = TryCatch(async (req: Request, res: Response) => {
      const pgId = req.query.id as string;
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
        await prisma.customer.delete({ where: { id: userId,pgId } });
    
        return res.status(200).json({ message: "User removed from PG successfully",success:true });
      } catch (err: any) {
        return res.status(500).json({ error: "Failed to remove user", details: err.message });
      }
    });
    export const newPg = TryCatch(async (req: Request, res: Response) => {
      const { name, phone, email, address, allowedKgPerUserPerMonth,id } = req.body;
    
      if (!name || !phone || !email || !address || !allowedKgPerUserPerMonth||!id) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      const existingPG = await prisma.pG.findUnique({ where: { id } });
      if (existingPG) {
        return res.status(200).json({success:true,
          message:"Welcome back!",
          pg: existingPG,
          });
      }
      const newpg=await prisma.pG.create({
        data: {
          id,
          name,
          phone,
          email,
          address,
          allowedKgPerUserPerMonth,
        },
      });
    
      return res.status(201).json({
        success:true,
        message: "PG created successfully",
        pg: newpg,
      });
    });
    