import express from "express";
import { getUserById, getUserDashboardData, getUserOrders, getUserRecentOrders, loginUser, updateUser } from "../controllers/user.js";
import { customerOnly } from "../middlewares/auth.js";




const router = express.Router();
router.put("update",customerOnly,updateUser);
router.get("/orders",customerOnly,getUserOrders);
router.get("/dashboard",customerOnly,getUserDashboardData);
router.get("/recent-orders",customerOnly,getUserRecentOrders);
router.post("/login",customerOnly,loginUser)
router.get("/:id",getUserById);


export default router;