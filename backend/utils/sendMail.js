const nodemailer = require('nodemailer');

const sendEmail = async (to, subject, text, attachments = []) => {
    try {
        const transporter = nodemailer.createTransport({
            service: 'Gmail',
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 20000,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to,
            subject,
            text,
            attachments
        };
        await transporter.sendMail(mailOptions)
    }
    catch (error) {
        console.error('Error sending email:', error.message);
        throw error;
    }
}

module.exports = sendEmail;
