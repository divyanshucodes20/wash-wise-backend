import { TryCatch } from "../middlewares/error.js";
import { Request,Response } from "express";



export const getAdminDashboardData=TryCatch(async (req:Request, res:Response) => {});

export const getAdminRecentOrders=TryCatch(async (req:Request, res:Response) => {});

export const getAdminRecentUsers=TryCatch(async (req:Request, res:Response) => {});

export const getAdminRecentPGs=TryCatch(async (req:Request, res:Response) => {});

export const getAdminRecentLaundryShops=TryCatch(async (req:Request, res:Response) => {});

export const getAllUsers=TryCatch(async (req:Request, res:Response) => {});

export const getAllPGs=TryCatch(async (req:Request, res:Response) => {});

export const getAllLaundryShops=TryCatch(async (req:Request, res:Response) => {});

export const getAllOrders=TryCatch(async (req:Request, res:Response) => {});

export const approvePg=TryCatch(async (req:Request, res:Response) => {});

export const approveLaundryShop=TryCatch(async (req:Request, res:Response) => {});