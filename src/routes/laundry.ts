import express from "express";
import { getDashboardData,getDailyEarningsPGWise,getPGById,
    getPGsByLaundryShop,
    getPendingPayments,getRecentOrders,getTodaysCollections,getUserById,getUsersWithPG,
    searchOrders,dislinkPG,createNewCollection
 } from "../controllers/laundry.js"
import { laundryOnly } from "../middlewares/auth.js";

const router = express.Router();

router.get("/dashboard/:id",laundryOnly,getDashboardData);
router.get("/recent-orders/:id",laundryOnly,getRecentOrders);
router.get("/todays-collections/:id",laundryOnly,getTodaysCollections);
router.get("/pending-payments/:id",laundryOnly,getPendingPayments);
router.get("/pgs/:id",getPGById);
router.get("/pgs/:id",laundryOnly,getPGsByLaundryShop);
router.get("/users/:id",laundryOnly,getUsersWithPG);
router.get("/user/:id",getUserById);
router.get("/search-orders/:id",laundryOnly,searchOrders);
router.get("/daily-earnings/:id",laundryOnly,getDailyEarningsPGWise);
router.post("/dislink-pg",laundryOnly,dislinkPG);
router.post("/create-collection",laundryOnly,createNewCollection);




export default router;
