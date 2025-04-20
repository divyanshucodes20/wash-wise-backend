import express from "express";
import { getPGById, updatePGById,getPGOrders,getPGDashboardData,getUsersByPGId } from "../controllers/pg.js";
import { pgOnly } from "../middlewares/auth.js";



const router = express.Router();
router.put("update",pgOnly,updatePGById);
router.get("/orders",pgOnly,getPGOrders);
router.get("/dashboard",pgOnly,getPGDashboardData);
router.get("/users",pgOnly,getUsersByPGId);
router.get("/:id",getPGById);


export default router;