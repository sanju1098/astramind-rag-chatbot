import "server-only";

import nodemailer from "nodemailer";

function getTransporter() {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    throw new Error("Missing SMTP configuration.");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: {
      user,
      pass,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
}

type ResetPasswordEmail = {
  email: string;
  url: string;
};

export async function sendResetPasswordEmail({
  email,
  url,
}: ResetPasswordEmail) {
  const transporter = getTransporter();

  const from = process.env.SMTP_FROM || `AstraMind <${process.env.SMTP_USER}>`;

  const safeUrl = url
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  await transporter.sendMail({
    from,
    to: email,
    subject: "Reset your AstraMind password",
    text: [
      "Reset your AstraMind password",
      "",
      "We received a request to reset your password.",
      "",
      `Reset your password: ${url}`,
      "",
      "This link expires in 15 minutes.",
      "",
      "If you did not request a password reset, you can ignore this email.",
      "",
      "The AstraMind Team",
    ].join("\n"),
    html: `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Reset your AstraMind password</title>
        </head>
        <body style="margin:0;padding:24px;background-color:#101010;font-family:Arial,sans-serif;color:#ededed;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            <tr>
              <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#191919;border:1px solid #303030;border-radius:8px;">
                  <tr>
                    <td style="padding:32px;">
                      <p style="margin:0 0 28px;color:#ff6363;font-size:22px;font-weight:600;">
                        AstraMind
                      </p>

                      <h1 style="margin:0 0 16px;font-size:26px;font-weight:600;color:#ededed;">
                        Reset your password
                      </h1>

                      <p style="margin:0 0 24px;font-size:15px;line-height:1.7;color:#b5b5b5;">
                        We received a request to reset the password associated with your AstraMind account.
                      </p>

                      <a href="${safeUrl}" style="display:inline-block;padding:12px 24px;background-color:#ff6363;color:#181010;text-decoration:none;font-size:14px;font-weight:600;border-radius:6px;">
                        Reset Password
                      </a>

                      <p style="margin:24px 0 12px;font-size:14px;line-height:1.7;color:#b5b5b5;">
                        This link expires in 15 minutes and can only be used once.
                      </p>

                      <p style="margin:0;font-size:14px;line-height:1.7;color:#b5b5b5;">
                        If you did not request a password reset, you can safely ignore this email.
                      </p>

                      <hr style="border:0;border-top:1px solid #303030;margin:28px 0;" />

                      <p style="margin:0;font-size:13px;color:#999999;">
                        The AstraMind Team
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,
  });
}
