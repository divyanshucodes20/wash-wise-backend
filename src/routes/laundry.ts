import express from "express";
import { getDashboardData,getDailyEarningsPGWise,
    getPGsByLaundryShop,
    getPendingPayments,getRecentOrders,getTodaysCollections,getUsersWithPG,
    getLaundryOrders,dislinkPG,createNewCollection,getUserById,
    getLaundryById,checkLaundryLimit,markPaymentAsPaid,getDirectUsers,removeDirectUser,updatedLaundrySettings,newLaundryShop,addSingleUserInLaundry,removeUserFromLaundry
 } from "../controllers/laundry.js"
import { laundryOnly } from "../middlewares/auth.js";

const router = express.Router();

router.get("/dashboard",laundryOnly,getDashboardData);
router.get("/recent-orders",laundryOnly,getRecentOrders);
router.get("/todays-collections",laundryOnly,getTodaysCollections);
router.get("/pending-payments",laundryOnly,getPendingPayments);
router.get("/pgs",laundryOnly,getPGsByLaundryShop);
router.get("/users",laundryOnly,getUsersWithPG);
router.get("/user/:id",laundryOnly,getUserById);
router.get("/search-orders",laundryOnly,getLaundryOrders);
router.get("/daily-earnings",laundryOnly,getDailyEarningsPGWise);
router.post("/dislink-pg",laundryOnly,dislinkPG);
router.post("/create-collection",laundryOnly,createNewCollection);
router.post("/check-laundry-limit",laundryOnly,checkLaundryLimit);
router.put("/mark-payment",laundryOnly,markPaymentAsPaid);
router.get("/direct-users",laundryOnly,getDirectUsers);
router.put("/remove-direct-user/:id",laundryOnly,removeDirectUser);
router.put("/update-laundry-settings",laundryOnly,updatedLaundrySettings);
router.post("/new",newLaundryShop);
router.post("/add-user",laundryOnly,addSingleUserInLaundry);
router.post("/remove-user",laundryOnly,removeUserFromLaundry);


router.get("/:id",getLaundryById);





export default router;
