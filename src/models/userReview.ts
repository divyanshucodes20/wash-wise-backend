import mongoose from "mongoose";

const schema = new mongoose.Schema({
  userName:{
    type: String,
    required: true,
  },
  reviewDescription:{
    type: String,
    required: true,
  },
  userPicture:{
    type: String,
    required: true,
  },
  userEmail:{
    type: String,
    required: true,
  },
  uploaded:{
    type:Boolean,
    default: false,
  }
});

export const UserReview = mongoose.model("UserReview", schema);
