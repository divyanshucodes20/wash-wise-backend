import { Request } from "express";
import { UserReview } from "../models/userReview.js";
import { TryCatch } from "../middlewares/error.js";
import ErrorHandler from "../utils/utility-class.js";
import { redis, redisTTL } from "../app.js";
import { invalidateCache, uploadSingleToCloudinary } from "../utils/features.js";
import { NewUserReviewRequestBody } from "../types/types.js";
import { User } from "../models/user.js";

export const writeReview = TryCatch(async (req: Request, res, next) => {
  const { userName, reviewDescription, userEmail } = req.body;
  const userPicture=req.file as Express.Multer.File|undefined;
  let finalPicture:string;

  if (!userName || !reviewDescription || !userEmail) {
    return next(new ErrorHandler("All fields are required", 400));
  }
  if(!userPicture) {
    const user=await User.findOne({email:userEmail});
    if(!user) return next(new ErrorHandler("Please Upload Your Image or SignUp to write review", 404));
    finalPicture=user.photo;
  }
  else{
    const uploadResult = await uploadSingleToCloudinary(userPicture);
    finalPicture = uploadResult?.url;
  }
  const review = await UserReview.create({
    userName,
    reviewDescription,
    userPicture: finalPicture,
    userEmail,
    uploaded: false,
  });
  await invalidateCache({ userReview: true });

  return res.status(201).json({
    success: true,
    message: "Review submitted successfully",
    review,
  });
});

export const getUploadedReviews = TryCatch(async (req, res, next) => {
  const key = "uploaded-reviews";

  let reviews:string|NewUserReviewRequestBody[]|null;
  reviews = await redis.get(key);

  if (reviews) reviews = JSON.parse(reviews);
  else {
    reviews = await UserReview.find({ uploaded: true });
    await redis.setex(key, redisTTL, JSON.stringify(reviews));
  }

  return res.status(200).json({
    success: true,
    reviews,
  });
});
export const getNonUploadedReviews = TryCatch(async (req, res, next) => {
  const key = "non-uploaded-reviews";

  let reviews:string|NewUserReviewRequestBody[]|null;
  reviews = await redis.get(key);

  if (reviews) reviews = JSON.parse(reviews);
  else {
    reviews = await UserReview.find({ uploaded: false });
    await redis.setex(key, redisTTL, JSON.stringify(reviews));
  }

  return res.status(200).json({
    success: true,
    reviews,
  });
});
export const deleteReview = TryCatch(async (req, res, next) => {
    const { id } = req.params;
    const review = await UserReview.findById(id);
    if (!review) return next(new ErrorHandler("Review not found", 404));
    await review.deleteOne();
    await invalidateCache({ userReview: true });
    return res.status(200).json({
      success: true,
      message: "User Review deleted successfully",
    });
});
export const getReview=TryCatch(async (req, res, next) => {
  const {id}=req.params;
    const review = await UserReview.findById(id);
    if (!review) return next(new ErrorHandler("Review not found", 404));
    return res.status(200).json({
      success: true,
      review,
    });
});
export const updateReview=TryCatch(async (req, res, next) => {
  const {id}=req.params;
  const review = await UserReview.findById(id);
  if (!review) return next(new ErrorHandler("Review not found", 404));
  const { userName, reviewDescription, userEmail } = req.body;
  const userPicture=req.file as Express.Multer.File|undefined;
  let finalPicture:string;

  if (!userName || !reviewDescription || !userEmail) {
    return next(new ErrorHandler("All fields are required", 400));
  }
  if(!userPicture) {
    finalPicture=review.userPicture;
  }
  else{
    const uploadResult = await uploadSingleToCloudinary(userPicture);
    finalPicture = uploadResult?.url;
  }
  await UserReview.findByIdAndUpdate(id,{
    userName,
    reviewDescription,
    userPicture: finalPicture,
    userEmail,
    uploaded: false,
  });
  await invalidateCache({ userReview: true });

  return res.status(201).json({
    success: true,
    message: "Review updated successfully",
  });
});
export const switchUploadedStatus = TryCatch(async (req, res, next) => {
    const { id } = req.params;
  
    const review = await UserReview.findById(id);
    if (!review) return next(new ErrorHandler("Review not found", 404));
  
    review.uploaded = !review.uploaded;
    await review.save();
  
    // Invalidate review-related cache
    await invalidateCache({ userReview: true });
  
    return res.status(200).json({
      success: true,
      message: `Review ${review.uploaded ? "Uploaded" : "Not Uploaded"} successfully`,
    });
  });