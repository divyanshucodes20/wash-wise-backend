import express from "express";
import { adminOnly } from "../middlewares/auth.js";
import { deleteReview, getNonUploadedReviews, getReview, getUploadedReviews, switchUploadedStatus, updateReview, writeReview } from "../controllers/userReview.js";
import { singleUpload } from "../middlewares/multer.js";

const app = express.Router();

// route - /api/v1/user/new
app.post("/new",singleUpload, writeReview);

// Route - /api/v1/user/all
app.get("/uploaded", adminOnly, getUploadedReviews);
app.get("/non-uploaded", adminOnly, getNonUploadedReviews);

// Route - /api/v1/user/dynamicID
app.route("/:id",).get(adminOnly,getReview).delete(adminOnly, deleteReview).put(adminOnly,singleUpload,updateReview);
app.put("/switch/:id",adminOnly,switchUploadedStatus);

export default app;
