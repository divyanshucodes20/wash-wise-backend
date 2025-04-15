import { Request, Response } from "express";
import nodemailer from "nodemailer";
import { adminGmail } from "../app.js";
import { sendUserPersonalizedEmail } from "../utils/emails.js";

// Save the contact form submission
export const submitContactForm = async (req: Request, res: Response) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    // Send email notification
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.GMAIL_USER, // Your Gmail address
        pass: process.env.GMAIL_PASS, // Your Gmail password or app-specific password
      },
    });

    const mailOptions = {
      from: email,
      to: adminGmail,
      subject: `New Contact Form Submission: ${subject}`,
      text: `You have a new contact form submission:\n\nName: ${name}\nEmail: ${email}\nMessage: ${message}`,
    };

    await transporter.sendMail(mailOptions);

    return res.status(201).json({ success: true, message: "Contact form submitted successfully" });
  } catch (error) {
    console.error("Error submitting contact form:", error);
    return res.status(500).json({ success: false, message: "Something went wrong" });
  }
};
export const sendOneCustomerEmail = async (req: Request, res: Response) => {
  try {
    const { email, subject, message,userName } = req.body;

    if (!email || !subject || !message||!userName) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }
   await sendUserPersonalizedEmail(email, subject, message, userName);
    
    return res.status(201).json({ success: true, message: "Email sent successfully" });
  } catch (error) {
    console.error("Error sending email:", error);
    return res.status(500).json({ success: false, message: "Something went wrong" });
  }
}
export const sendBulkEmail = async (req: Request, res: Response) => {
  try{
    const { emails, subject, message } = req.body;

    if (!emails || !subject || !message) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }
    for 
    (const email of emails) {
        await sendUserPersonalizedEmail(email, subject, message, "User");
      }
    return res.status(201).json({ success: true, message: "Emails sent successfully" });
  }
  catch(error){
    console.error("Error sending email:", error);
    return res.status(500).json({ success: false, message: "Something went wrong" });
  }
}
