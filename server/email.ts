import nodemailer from "nodemailer";

export async function sendEmail({
    from,
    to,
    subject,
    body,
    appPassword
}: {
    from: string;
    to: string | string[];
    subject: string;
    body: string;
    appPassword: string;
}) {
    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: from,
            pass: appPassword
        }
    });

    const mailOptions = {
        from,
        to: Array.isArray(to) ? to.join(", ") : to,
        subject,
        text: body, // Plain text for now as requested
        html: body.replace(/\n/g, "<br/>") // Simple HTML conversion
    };

    return await transporter.sendMail(mailOptions);
}
