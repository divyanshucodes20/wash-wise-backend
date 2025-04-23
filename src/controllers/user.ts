import { TryCatch } from "../middlewares/error.js";
import { Request, Response } from "express";



export const getUserDashboardData=TryCatch(async (req: Request, res: Response) => {
    const userId=req.query.id as string;

});

export const getUserRecentOrders=TryCatch(async (req: Request, res: Response) => {});

export const getUserById=TryCatch(async (req: Request, res: Response) => {});

export const getUserOrders=TryCatch(async (req: Request, res: Response) => {});

export const updateUser=TryCatch(async (req: Request, res: Response) => {});