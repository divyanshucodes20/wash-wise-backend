import express from "express";
import { sendBulkEmail, sendOneCustomerEmail, submitContactForm } from "../controllers/contact.js";

const router = express.Router();

router.post("/", submitContactForm);
router.post("/send/one",sendOneCustomerEmail);
router.post("/send/bulk", sendBulkEmail);

export default router;
