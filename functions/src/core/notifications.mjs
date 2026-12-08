import nodemailer from 'nodemailer';
import { STUDIO_INFO } from './defaults.mjs';

export function formatOwnerAlertText(booking) {
  const fns = (booking.functionDates || [])
    .map((f) => `${f.ceremonyLabel} (${f.date})`)
    .join(', ');
  return [
    `New Wedding Booking Alert — ${STUDIO_INFO.name}`,
    `ID: ${booking.id}`,
    `Client: ${booking.name} (${booking.phone})`,
    `Package: ${booking.packageName}`,
    `Functions: ${fns}`,
    `Total: ₹${Number(booking.totalAmount || 0).toLocaleString('en-IN')}`,
    `Status: ${booking.status}`,
  ].join('\n');
}

export async function sendOwnerNotifications(booking) {
  const message = formatOwnerAlertText(booking);
  const attempts = [];
  const tasks = [];

  // 1. Twilio WhatsApp + SMS
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const studioPhone = process.env.STUDIO_ALERT_PHONE || `+${STUDIO_INFO.whatsappNumber}`;

  if (twilioSid && twilioToken && process.env.TWILIO_WHATSAPP_FROM) {
    tasks.push(
      (async () => {
        const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
        const body = new URLSearchParams({
          To: `whatsapp:${studioPhone}`,
          From: process.env.TWILIO_WHATSAPP_FROM,
          Body: message,
        });
        const resp = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
          {
            method: 'POST',
            headers: {
              Authorization: `Basic ${auth}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body,
          }
        );
        attempts.push({ channel: 'twilio_whatsapp', ok: resp.ok, status: resp.status });
      })()
    );
  }

  if (twilioSid && twilioToken && process.env.TWILIO_SMS_FROM) {
    tasks.push(
      (async () => {
        const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
        const body = new URLSearchParams({
          To: studioPhone,
          From: process.env.TWILIO_SMS_FROM,
          Body: message,
        });
        const resp = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
          {
            method: 'POST',
            headers: {
              Authorization: `Basic ${auth}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body,
          }
        );
        attempts.push({ channel: 'twilio_sms', ok: resp.ok, status: resp.status });
      })()
    );
  }

  // 2. Meta WhatsApp Cloud API
  if (process.env.WHATSAPP_CLOUD_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID) {
    tasks.push(
      (async () => {
        const resp = await fetch(
          `https://graph.facebook.com/v20.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${process.env.WHATSAPP_CLOUD_TOKEN}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              to: STUDIO_INFO.whatsappNumber,
              type: 'text',
              text: { body: message },
            }),
          }
        );
        attempts.push({ channel: 'meta_whatsapp', ok: resp.ok, status: resp.status });
      })()
    );
  }

  // 3. Email via SMTP (Nodemailer)
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    tasks.push(
      (async () => {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: Number(process.env.SMTP_PORT || 587) === 465,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });
        await transporter.sendMail({
          from: process.env.SMTP_FROM || process.env.SMTP_USER,
          to: process.env.STUDIO_ALERT_EMAIL || STUDIO_INFO.defaultAdminEmails[0],
          subject: `New Booking ${booking.id}: ${booking.name} (${booking.packageName})`,
          text: message,
        });
        attempts.push({ channel: 'smtp_email', ok: true });
      })()
    );
  }

  // 4. Optional Webhook
  if (process.env.ALERT_WEBHOOK_URL) {
    tasks.push(
      (async () => {
        const resp = await fetch(process.env.ALERT_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event: 'booking.created', booking, message }),
        });
        attempts.push({ channel: 'webhook', ok: resp.ok, status: resp.status });
      })()
    );
  }

  if (tasks.length === 0) {
    return {
      mode: 'manual_whatsapp_fallback',
      messagePreview: message,
      channelsAttempted: 0,
      attempts: [],
      note: 'Configure TWILIO_*, WHATSAPP_CLOUD_*, or SMTP_* secrets in Firebase Functions to enable automated push alerts.',
    };
  }

  await Promise.allSettled(tasks);
  return {
    mode: 'live',
    channelsAttempted: attempts.length,
    attempts,
  };
}
