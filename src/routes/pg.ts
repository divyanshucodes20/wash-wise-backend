import express from "express";
import { getPGById, updatePGById,getPGOrders,getPGDashboardData,getUsersByPGId,getRecentOrders,onboardUsersOfPg,addSingleUserInPg,removeUserFromPg,newPg } from "../controllers/pg.js";
import { pgOnly } from "../middlewares/auth.js";



const router = express.Router();
router.put("update",pgOnly,updatePGById);
router.get("/orders",pgOnly,getPGOrders);
router.get("/dashboard",pgOnly,getPGDashboardData);
router.get("/users",pgOnly,getUsersByPGId);
router.get("/recent-orders",pgOnly,getRecentOrders);
router.post("/onboard-users",pgOnly,onboardUsersOfPg);
router.post("/add-user",pgOnly,addSingleUserInPg);
router.post("/remove-user",pgOnly,removeUserFromPg);
router.post("/new",newPg);
router.get("/:id",getPGById);


export default router;