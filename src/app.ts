import express from "express";
import { connectRedis } from "./utils/features.js";
import { errorMiddleware } from "./middlewares/error.js";
import { config } from "dotenv";
import morgan from "morgan";
import cors from "cors";
import { v2 as cloudinary } from "cloudinary";
import { Resend } from 'resend';
// Importing Routes
import contactRoutes from "./routes/contact.js";
import laundryRouter from "./routes/laundry.js";
import pgRouter from "./routes/pg.js";
import userRouter from "./routes/user.js";
import adminRouter from "./routes/admin.js";
import admin from "firebase-admin";

config({
  path: "./.env",
});
admin.initializeApp({
  credential: admin.credential.cert("./washwise_firebase_key.json"),
});
export const adminGmail = process.env.GMAIL_USER;
const port = process.env.PORT || 4000;
const redisURI = process.env.REDIS_URI || "";
const clientURL = process.env.CLIENT_URL || "";
export const redisTTL = process.env.REDIS_TTL || 60 * 60 * 4;

export const redis = connectRedis(redisURI);

export const resend = new Resend(process.env.RESEND_KEY);

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_API_KEY,
  api_secret: process.env.CLOUD_API_SECRET,
});

const app = express();

app.use(express.json());
app.use(morgan("dev"));
app.use(
  cors({
    origin: [clientURL],
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);

app.get("/", (req, res) => {
  res.send("API Working with /api/v1");
});


// Using Routes
app.use("/api/v1/laundry", laundryRouter);
app.use("/api/v1/pg", pgRouter);
app.use("/api/v1/user", userRouter);
app.use("/api/v1/admin", adminRouter);

app.use("/api/v1/contact", contactRoutes);

app.use("/uploads", express.static("uploads"));
app.use(errorMiddleware);

app.listen(port, () => {
  console.log(`Express is working on http://localhost:${port}`);
});
