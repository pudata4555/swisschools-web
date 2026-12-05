import nodemailer from 'nodemailer';

// Sends through the server's local mail service (Postfix on 127.0.0.1 by default),
// so no mailbox password is needed. Set SMTP_* in .env only if you use an external relay.
const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST || '127.0.0.1',
  port: Number(process.env.SMTP_PORT || 25),
  secure: false,
  ignoreTLS: !process.env.SMTP_USER,
  auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
});

const FROM = process.env.MAIL_FROM || 'SwisSchools <noreply@swisschools.com>';

export async function sendMail({ to, subject, text }) {
  await transport.sendMail({ from: FROM, to, subject, text });
}
