import { resend } from "../app.js";
import { adminGmail } from "../controllers/contact.js";
import { OrderItemType } from "../types/types.js";

export const sendOnboadingMail = async (email: string, userName: string) => {
    try {
        await resend.emails.send({
            from: "CraftsHeaven <no-reply@divyanshucodings.live>",
            to: email,
            subject: "Welcome to CraftsHeaven!",
            html: `<h1>Welcome to CraftsHeaven, ${userName}!</h1>
            <p>We are thrilled to have you on board. Get ready to explore a world of creativity and craftsmanship.</p>
            <p>Thank you for joining us!</p>
            <p>Best regards,</p>
            <p>The CraftsHeaven Team</p>`,    
        });
    } catch (error) {
        console.error(`Failed to send notification email to ${email}:`, error);
    }
}
export const orderPlacedEmail = async (email: string, orderId: string) => {
    try{
        await resend.emails.send({
            from: "CraftsHeaven <no-reply@divyanshucodings.live>",
            to: email,
            subject: "Order Confirmation",
            html: `<h1>Order Confirmation</h1>
            <p>Dear Customer,</p>
            <p>Thank you for your order! Your order ID is <strong>${orderId}</strong>.</p>
            <p>We first need to confirm your payment. Once confirmed, we will process your order and send you a confirmation email.</p>
            <p>If you have any questions, feel free to reach out to us.</p>
            <p>Best regards,</p>
            <p>The CraftsHeaven Team</p>`,
        });
    }catch (error) {
        console.error(`Failed to send notification email to ${email}:`, error);
    }
}
export const orderShippedEmail = async (email: string, orderId: string) => {
    try{
        await resend.emails.send({
            from:"CraftsHeaven <no-reply@divyanshucodings.live>",
            to: email,
            subject: "Order Shipped",
            html: `<h1>Order Shipped</h1>
            <p>Dear Customer,</p>
            <p>Your order with ID <strong>${orderId}</strong> has been shipped!</p>
            <p>You can track your order using my orders in our website.</p>
            <p>If you have any questions, feel free to reach out to us.</p>
            <p>Best regards,</p>
            <p>The CraftsHeaven Team</p>`,
        });
    }
    catch (error) {
        console.error(`Failed to send notification email to ${email}:`, error);
    }
}
export const orderPaymentSuccessEmail = async (email: string, orderId: string) => {
    try{
        await resend.emails.send({
            from:"CraftsHeaven <no-reply@divyanshucodings.live>",
            to: email,
            subject: "Payment Successful",
            html: `<h1>Payment Successful</h1>
            <p>Dear Customer,</p>
            <p>Your payment for order ID <strong>${orderId}</strong> has been successfully processed.</p>
            <p>We will begin processing your order shortly.</p>
            <p>If you have any questions, feel free to reach out to us.</p>
            <p>Best regards,</p>
            <p>The CraftsHeaven Team</p>`,
        });
    }
    catch (error) {
        console.error(`Failed to send notification email to ${email}:`, error);
    }
}
export const newOrderReceivedEmail = async (userName:string,userEmail:string,orderItems:OrderItemType[]) => {
    try{
        await resend.emails.send({
            from:"CraftsHeaven <no-reply@divyanshucodings.live>",
            to: adminGmail || "divyanshuimp20@gmail.com",
            subject: "New Order Received",
            html: `<h1>New Order Received</h1>
            <p>Dear Admin,</p>
            <p>You have received a new order from ${userName} with (${userEmail}).</p>
            <p>Order Details:</p>
            <ul>
                ${orderItems.map((item) => `<li>${item.name} - Quantity: ${item.quantity}</li>`).join("")}
            </ul>
            <p>Thank you for your attention!</p>
            <p>Best regards,</p>
            <p>The CraftsHeaven Team</p>`,
        });
    }
    catch (error) {
        console.error(`Failed to send notification email`, error);
    }
}
export const orderDeletionEmail = async (userName:string,userEmail:string,orderId:string,orderItems:OrderItemType[]) => {
    try{
        await resend.emails.send({
            from:"CraftsHeaven <no-reply@divyanshucodings.live>",
            to: userEmail,
            subject: "Order Deleted",
            html: `<h1>Order Deleted</h1>
            <p>Dear ${userName},</p>
            <p>Your order with ID <strong>${orderId}</strong> has been deleted by our side due to unsuccessful payment or other reasons.</p>
            <p>Order Details:</p>
            <ul>
                ${orderItems.map((item) => `<li>${item.name} - Quantity: ${item.quantity}</li>`).join("")}
            </ul>
            <p>If you have any questions, feel free to reach out to us.</p>
            <p>Best regards,</p>
            <p>The CraftsHeaven Team</p>`,
        });
    }
    catch (error) {
        console.error(`Failed to send notification email`, error);
    }
}
