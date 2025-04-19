import express from "express";
import { getDashboardData,getDailyEarningsPGWise,
    getPGsByLaundryShop,
    getPendingPayments,getRecentOrders,getTodaysCollections,getUsersWithPG,
    searchOrders,dislinkPG,createNewCollection,getUserById,
    getLaundryById
 } from "../controllers/laundry.js"
import { laundryOnly } from "../middlewares/auth.js";

const router = express.Router();

router.get("/dashboard/:id",laundryOnly,getDashboardData);
router.get("/recent-orders/:id",laundryOnly,getRecentOrders);
router.get("/todays-collections/:id",laundryOnly,getTodaysCollections);
router.get("/pending-payments/:id",laundryOnly,getPendingPayments);
router.get("/pgs/:id",laundryOnly,getPGsByLaundryShop);
router.get("/users/:id",laundryOnly,getUsersWithPG);
router.get("/user/:id",laundryOnly,getUserById);
router.get("/search-orders/:id",laundryOnly,searchOrders);
router.get("/daily-earnings/:id",laundryOnly,getDailyEarningsPGWise);
router.post("/dislink-pg",laundryOnly,dislinkPG);
router.post("/create-collection",laundryOnly,createNewCollection);
router.get("/:id",getLaundryById);





export default router;
