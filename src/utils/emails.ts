import { resend } from "../app.js";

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