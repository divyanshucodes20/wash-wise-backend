import { prisma } from "../lib/prisma.js";
import { TryCatch } from "../middlewares/error.js";
import { Request, Response } from "express";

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
          address: true,
          name: true,
          phone: true,
          email: true,
        },
      });
  
      return res.json(pgDetails);
    }
  );