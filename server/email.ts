import nodemailer from "nodemailer";

// Read env vars lazily — ESM hoists imports before dotenv.config() in index.ts.
let transporter: nodemailer.Transporter | null = null;
let transporterKey: string | null = null;

function getTransporter() {
  const emailUser = process.env.EMAIL_USER;
  const emailPass = process.env.EMAIL_PASS;
  if (!emailUser || !emailPass) {
    throw new Error("Email is not configured. Set EMAIL_USER and EMAIL_PASS in your environment.");
  }

  const key = `${emailUser}:${emailPass}`;
  if (!transporter || transporterKey !== key) {
    transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: emailUser,
        pass: emailPass,
      },
    });
    transporterKey = key;
  }
  return transporter;
}

export async function sendPasswordResetEmail(to: string, resetLink: string) {
  const from = process.env.EMAIL_USER!;
  const mailer = getTransporter();

  await mailer.sendMail({
    from: `"Lend & Borrow" <${from}>`,
    to,
    subject: "Reset your password",
    text: [
      "You requested a password reset for your Lend & Borrow account.",
      "",
      "Click the link below to choose a new password:",
      resetLink,
      "",
      "This link expires in 1 hour. If you did not request this, you can ignore this email.",
    ].join("\n"),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1e293b;">
        <h2 style="color: #2563eb;">Reset your password</h2>
        <p>You requested a password reset for your Lend & Borrow account.</p>
        <p>
          <a href="${resetLink}" style="display: inline-block; background: #2563eb; color: #fff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-weight: 600;">
            Reset password
          </a>
        </p>
        <p style="font-size: 14px; color: #64748b;">This link expires in 1 hour. If you did not request this, you can ignore this email.</p>
        <p style="font-size: 12px; color: #94a3b8; word-break: break-all;">${resetLink}</p>
      </div>
    `,
  });
}

export async function sendContactEmail({
  name,
  email,
  subject,
  message,
}: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  const from = process.env.EMAIL_USER!;
  const to = process.env.CONTACT_EMAIL || from;
  const mailer = getTransporter();

  await mailer.sendMail({
    from: `"Lend & Borrow" <${from}>`,
    to,
    replyTo: email,
    subject: `[Contact] ${subject}`,
    text: [
      "New contact form submission",
      "",
      `Name: ${name}`,
      `Email: ${email}`,
      `Subject: ${subject}`,
      "",
      "Message:",
      message,
    ].join("\n"),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1e293b;">
        <h2 style="color: #2563eb;">New contact form submission</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
        <p><strong>Subject:</strong> ${subject}</p>
        <p style="margin-top: 16px;"><strong>Message:</strong></p>
        <p style="white-space: pre-wrap; background: #f8fafc; padding: 12px; border-radius: 8px;">${message}</p>
      </div>
    `,
  });
}
