import { adminGmail, resend } from "../app.js";
import { OrderItemType } from "../types/types.js";

const baseStyles = `
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    color: #333;
    padding: 20px;
    background-color: #fff8f1;
    border-radius: 10px;
    border: 1px solid #f0e6dc;
    max-width: 600px;
    margin: auto;
`;
const headingStyle = `color: #b76e79; font-size: 24px; margin-bottom: 10px;`;
const paragraphStyle = `font-size: 16px; line-height: 1.5;`;
const listStyle = `font-size: 16px; margin-top: 10px;`;

export const sendOnboadingMail = async (email: string, userName: string) => {
    try {
        await resend.emails.send({
            from: "WhySoCrafty <no-reply@divyanshucodings.live>",
            to: email,
            subject: "Welcome to WhySoCrafty!",
            html: `
            <div style="${baseStyles}">
                <h1 style="${headingStyle}">Welcome to WhySoCrafty, ${userName}!</h1>
                <p style="${paragraphStyle}">We are thrilled to have you on board. Get ready to explore a world of creativity and craftsmanship.</p>
                <p style="${paragraphStyle}">Thank you for joining us!</p>
                <p style="${paragraphStyle}">Best regards,<br/>The WhySoCrafty Team</p>
            </div>`,
        });
    } catch (error) {
        console.error(`Failed to send notification email to ${email}:`, error);
    }
}

export const orderPlacedEmail = async (email: string, orderId: string) => {
    try {
        await resend.emails.send({
            from: "WhySoCrafty <no-reply@divyanshucodings.live>",
            to: email,
            subject: "Order Confirmation",
            html: `
            <div style="${baseStyles}">
                <h1 style="${headingStyle}">Order Confirmation</h1>
                <p style="${paragraphStyle}">Dear Customer,</p>
                <p style="${paragraphStyle}">Thank you for your order! Your order ID is <strong>${orderId}</strong>.</p>
                <p style="${paragraphStyle}">We first need to confirm your payment. Once confirmed, we will process your order and send you a confirmation email.</p>
                <p style="${paragraphStyle}">If you have any questions, feel free to reach out to us at ${adminGmail}.</p>
                <p style="${paragraphStyle}">Best regards,<br/>The WhySoCrafty Team</p>
            </div>`,
        });
    } catch (error) {
        console.error(`Failed to send notification email to ${email}:`, error);
    }
}

export const orderShippedEmail = async (email: string, orderId: string) => {
    try {
        await resend.emails.send({
            from: "WhySoCrafty <no-reply@divyanshucodings.live>",
            to: email,
            subject: "Order Shipped",
            html: `
            <div style="${baseStyles}">
                <h1 style="${headingStyle}">Order Shipped</h1>
                <p style="${paragraphStyle}">Dear Customer,</p>
                <p style="${paragraphStyle}">Your order with ID <strong>${orderId}</strong> has been shipped!</p>
                <p style="${paragraphStyle}">You can track your order using "My Orders" on our website.</p>
                <p style="${paragraphStyle}">If you have any questions, feel free to reach out to us at ${adminGmail}</p>
                <p style="${paragraphStyle}">Best regards,<br/>The WhySoCrafty Team</p>
            </div>`,
        });
    } catch (error) {
        console.error(`Failed to send notification email to ${email}:`, error);
    }
}

export const orderPaymentSuccessEmail = async (email: string, orderId: string) => {
    try {
        await resend.emails.send({
            from: "WhySoCrafty <no-reply@divyanshucodings.live>",
            to: email,
            subject: "Payment Successful",
            html: `
            <div style="${baseStyles}">
                <h1 style="${headingStyle}">Payment Successful</h1>
                <p style="${paragraphStyle}">Dear Customer,</p>
                <p style="${paragraphStyle}">Your payment for order ID <strong>${orderId}</strong> has been successfully processed.</p>
                <p style="${paragraphStyle}">We will begin processing your order shortly.</p>
                <p style="${paragraphStyle}">If you have any questions, feel free to reach out to us at ${adminGmail}</p>
                <p style="${paragraphStyle}">Best regards,<br/>The WhySoCrafty Team</p>
            </div>`,
        });
    } catch (error) {
        console.error(`Failed to send notification email to ${email}:`, error);
    }
}

export const newOrderReceivedEmail = async (userName: string, userEmail: string, orderItems: OrderItemType[]) => {
    try {
        await resend.emails.send({
            from: "WhySoCrafty <no-reply@divyanshucodings.live>",
            to: adminGmail || "divyanshuimp20@gmail.com",
            subject: "New Order Received",
            html: `
            <div style="${baseStyles}">
                <h1 style="${headingStyle}">New Order Received</h1>
                <p style="${paragraphStyle}">Dear Admin,</p>
                <p style="${paragraphStyle}">You have received a new order from ${userName} (${userEmail}).</p>
                <p style="${paragraphStyle}">Order Details:</p>
                <ul style="${listStyle}">
                    ${orderItems.map((item) => `<li>${item.name} - Quantity: ${item.quantity}</li>`).join("")}
                </ul>
                <p style="${paragraphStyle}">Thank you for your attention!</p>
                <p style="${paragraphStyle}">Best regards,<br/>The WhySoCrafty Team</p>
            </div>`,
        });
    } catch (error) {
        console.error(`Failed to send notification email`, error);
    }
}

export const orderDeletionEmail = async (userName: string, userEmail: string, orderId: string, orderItems: OrderItemType[]) => {
    try {
        await resend.emails.send({
            from: "WhySoCrafty <no-reply@divyanshucodings.live>",
            to: userEmail,
            subject: "Order Deleted",
            html: `
            <div style="${baseStyles}">
                <h1 style="${headingStyle}">Order Deleted</h1>
                <p style="${paragraphStyle}">Dear ${userName},</p>
                <p style="${paragraphStyle}">Your order with ID <strong>${orderId}</strong> has been deleted by our side due to unsuccessful payment or other reasons.</p>
                <p style="${paragraphStyle}">Order Details:</p>
                <ul style="${listStyle}">
                    ${orderItems.map((item) => `<li>${item.name} - Quantity: ${item.quantity}</li>`).join("")}
                </ul>
                <p style="${paragraphStyle}">If you have any questions, feel free to reach out to us at ${adminGmail}.</p>
                <p style="${paragraphStyle}">Best regards,<br/>The WhySoCrafty Team</p>
            </div>`,
        });
    } catch (error) {
        console.error(`Failed to send notification email`, error);
    }
}
export const sendUserPersonalizedEmail = async (email: string, subject: string, message: string, userName: string) => {
    try {
        await resend.emails.send({
            from: "WhySoCrafty <no-reply@divyanshucodings.live>",
            to: email,
            subject: subject,
            html: `
            <div style="${baseStyles}">
                <h1 style="${headingStyle}">Hello ${userName},</h1>
                <p style="${paragraphStyle}">${message}</p>
                <p style="${paragraphStyle}">Best regards,<br/>The WhySoCrafty Team</p>
            </div>`,
        });
    } catch (error) {
        console.error(`Failed to send personalized email to ${email}:`, error);
    }
}
