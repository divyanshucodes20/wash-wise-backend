import express from "express";
import { adminOnly } from "../middlewares/auth.js";
import { approveLaundryShop, approvePg, getAdminDashboardData, getAdminRecentLaundryShops, getAdminRecentOrders, getAdminRecentPGs, getAdminRecentUsers, getAllLaundryShops, getAllOrders, getAllPGs, getAllUsers, newAdmin } from "../controllers/admin.js";




const router = express.Router();
router.get("/orders",adminOnly,getAllOrders);
router.get("/dashboard",adminOnly,getAdminDashboardData);
router.get("/recent-orders",adminOnly,getAdminRecentOrders);
router.get("/pgs",adminOnly,getAllPGs);
router.get("/laundry-shops",adminOnly,getAllLaundryShops);
router.get("/users",adminOnly,getAllUsers);
router.get("/recent-users",adminOnly,getAdminRecentUsers);
router.get("/recent-pgs",adminOnly,getAdminRecentPGs);
router.get("/recent-laundry-shops",adminOnly,getAdminRecentLaundryShops);
router.put("/approve-pg/",adminOnly,approvePg);
router.put("/approve-laundry-shop/",adminOnly,approveLaundryShop);
router.post("/new",adminOnly,newAdmin);


export default router;