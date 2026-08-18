const nodemailer = require('nodemailer');

function createTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '587');
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass }
  });
}

async function sendApprovalEmail({ toEmail, fullName, username, tempPassword, voiceType }) {
  const transporter = createTransporter();
  const siteUrl = process.env.SITE_URL || 'https://eklektos-choir.vercel.app';
  const loginUrl = `${siteUrl}/login.html`;

  const subject = `?? Welcome to Eklektos Teens Choir! Your Account Details`;
  const html = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #0c0817; color: #ffffff; padding: 30px; border-radius: 16px; border: 1px solid rgba(255,255,255,0.1);">
      <div style="text-align: center; margin-bottom: 25px;">
        <h1 style="color: #f9a8d4; font-size: 28px; margin: 0;">Eklektos Teens Choir</h1>
        <p style="color: #a78bfa; font-size: 14px; margin-top: 5px;">VOICE OF GLORY & EXCELLENCE</p>
      </div>

      <div style="background: rgba(255,255,255,0.05); padding: 20px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.1); margin-bottom: 20px;">
        <h2 style="margin-top: 0; color: #ffffff;">Congratulations, ${fullName}! ??</h2>
        <p style="color: #d1d5db; line-height: 1.6;">
          Your audition registration for the <strong>${voiceType}</strong> section has been <strong>approved</strong> by the choir directors!
        </p>
        <p style="color: #d1d5db; line-height: 1.6;">
          Here are your official credentials to access the Member Portal:
        </p>
        
        <div style="background: #1e1533; padding: 15px; border-radius: 8px; border-left: 4px solid #f9a8d4; margin: 15px 0;">
          <p style="margin: 5px 0; color: #ffffff;"><strong>Username / Email:</strong> <code style="color: #f9a8d4;">${username}</code> / <code>${toEmail}</code></p>
          <p style="margin: 5px 0; color: #ffffff;"><strong>Temporary Password:</strong> <code style="background: rgba(255,255,255,0.1); padding: 2px 6px; border-radius: 4px; color: #34d399; font-weight: bold;">${tempPassword}</code></p>
          <p style="margin: 5px 0; color: #9ca3af; font-size: 12px;">?? <em>For security, you will be required to change this password on your first login.</em></p>
        </div>

        <div style="text-align: center; margin-top: 25px;">
          <a href="${loginUrl}" style="background: linear-gradient(135deg, #ec4899, #8b5cf6); color: #ffffff; padding: 12px 30px; text-decoration: none; border-radius: 30px; font-weight: bold; display: inline-block; box-shadow: 0 4px 15px rgba(236,72,153,0.4);">
            Log in to Member Portal
          </a>
        </div>
      </div>

      <div style="text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px;">
        <p>Eklektos Teens Choir • Harmonizing Young Voices</p>
      </div>
    </div>
  `;

  if (!transporter) {
    console.log(`?? [EMAIL SIMULATION (SMTP not configured)]:`);
    console.log(`To: ${toEmail}`);
    console.log(`Subject: ${subject}`);
    console.log(`Username: ${username} | Temp Password: ${tempPassword}`);
    return { success: true, simulated: true };
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || '"Eklektos Teens Choir" <no-reply@eklektoschoir.org>',
      to: toEmail,
      subject,
      html
    });
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error('? Email sending error:', err);
    return { success: false, error: err.message };
  }
}

async function sendRejectionEmail({ toEmail, fullName }) {
  const transporter = createTransporter();
  const subject = `Eklektos Teens Choir Audition Update`;
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background: #0c0817; color: #ffffff; padding: 30px; border-radius: 16px;">
      <h2 style="color: #f9a8d4;">Eklektos Teens Choir</h2>
      <p>Dear ${fullName},</p>
      <p>Thank you for expressing interest and submitting your audition request for Eklektos Teens Choir.</p>
      <p>At this time, our current voice sections are fully filled for this cohort. We encourage you to continue singing and audition again during our next open intake!</p>
      <p style="margin-top: 20px; color: #9ca3af;">Warm regards,<br>Eklektos Choir Administration</p>
    </div>
  `;

  if (!transporter) {
    console.log(`?? [REJECTION EMAIL SIMULATION]: To ${toEmail} for ${fullName}`);
    return { success: true, simulated: true };
  }

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || '"Eklektos Teens Choir" <no-reply@eklektoschoir.org>',
      to: toEmail,
      subject,
      html
    });
    return { success: true };
  } catch (err) {
    console.error('? Email sending error:', err);
    return { success: false, error: err.message };
  }
}

module.exports = { sendApprovalEmail, sendRejectionEmail };
