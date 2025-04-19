import { prisma } from "../lib/prisma.js";
import ErrorHandler from "../utils/utility-class.js";
import { TryCatch } from "./error.js";

// Middleware to make sure only admin is allowed
export const adminOnly = TryCatch(async (req, res, next) => {
  const { id } = req.query;

  if (!id) return next(new ErrorHandler("Please login first", 401));

  const user = await prisma.admin.findUnique({
    where: {
      id: id as string,
    },
  });
  if (!user) return next(new ErrorHandler("Please login first", 401));

  next();
});
export const laundryOnly = TryCatch(async (req, res, next) => {
  const { id } = req.query;

  if (!id) return next(new ErrorHandler("Please login first", 401));

  const user = await prisma.laundryShop.findUnique({
    where: {
      id: id as string,
    },
  });
  if (!user) return next(new ErrorHandler("Please login first", 401));

  next();
});
export const customerOnly = TryCatch(async (req, res, next) => {
  const { id } = req.query;

  if (!id) return next(new ErrorHandler("Please login first", 401));

  const user = await prisma.customer.findUnique({
    where: {
      id: id as string,
    },
  });
  if (!user) return next(new ErrorHandler("Please login first", 401));

  next();
});
export const pgOnly = TryCatch(async (req, res, next) => {
  const { id } = req.query;

  if (!id) return next(new ErrorHandler("Please login first", 401));

  const user = await prisma.pG.findUnique({
    where: {
      id: id as string,
    },
  });
  if (!user) return next(new ErrorHandler("Please login first", 401));

  next();
});
