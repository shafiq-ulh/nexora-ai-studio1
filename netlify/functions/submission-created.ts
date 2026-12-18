import nodemailer from 'nodemailer';
import { siteConfig } from '../../src/config/siteConfig';

type NetlifyEvent = {
  body: string | null;
};

/**
 * Netlify delivers the form-submissions event with the fields flat at the
 * top level (plus a "form-name" key), not nested under "data". Some older
 * payloads nest under "data" or wrap the whole thing. Extract both shapes
 * defensively.
 */
const extractSubmission = (
  body: string | null,
): { formName: string; fields: Record<string, unknown> } => {
  let raw = JSON.parse(body || '{}') as Record<string, unknown>;

  // Unwrap known payload wrappers.
  for (const wrapper of ['submission', 'payload', 'body']) {
    if (raw[wrapper] && typeof raw[wrapper] === 'object') {
      raw = raw[wrapper] as Record<string, unknown>;
    }
  }

  const nested =
    raw.data && typeof raw.data === 'object' ? (raw.data as Record<string, unknown>) : null;

  const fields =
    nested ??
    Object.fromEntries(
      Object.entries(raw).filter(
        ([key]) =>
          key !== 'form-name' &&
          key !== 'form_name' &&
          key !== 'id' &&
          key !== 'site_id' &&
          key !== 'created_at',
      ),
    );

  let formName = 'unknown';
  if (typeof raw.form_name === 'string' && raw.form_name) formName = raw.form_name;
  else if (typeof raw['form-name'] === 'string' && raw['form-name']) formName = raw['form-name'];

  return { formName, fields };
};

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const buildCopy = (formName: string, data: Record<string, unknown>) => {
  const name = typeof data.fullName === 'string' && data.fullName.trim() ? data.fullName.trim() : 'there';

  if (formName === 'consultation-booking') {
    return {
      subject: 'Your consultation request — Sylva Intelligence',
      heading: `Thanks, ${name}.`,
      intro:
        'We received your consultation request and will confirm your preferred date and time within 24–48 hours.',
      outro: 'If anything changes, simply reply to this email.',
    };
  }

  if (formName === 'review-submission') {
    return {
      subject: 'Thanks for your review — Sylva Intelligence',
      heading: `Thanks for the feedback, ${name}.`,
      intro:
        'Your review has been received. We read every review personally, verify the details of your project, and publish the best ones on our reviews page.',
      outro: 'If you would like to update anything, simply reply to this email.',
    };
  }

  return {
    subject: 'Your project inquiry — Sylva Intelligence',
    heading: `Thanks, ${name}.`,
    intro:
      'We received your project inquiry and will review the details carefully. Expect a reply within 24–48 hours.',
    outro: 'If you have anything to add, just reply to this email.',
  };
};

const buildHtml = (heading: string, intro: string, outro: string) => `
<div style="background:#f4f4f2;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e3e3df;">
    <div style="background:#080B10;padding:28px 32px;">
      <p style="margin:0;color:#C9A96E;font-size:12px;letter-spacing:3px;text-transform:uppercase;">${escapeHtml(
        siteConfig.agencyName
      )}</p>
    </div>
    <div style="padding:32px;">
      <h1 style="margin:0 0 16px;font-size:24px;color:#111;font-weight:600;">${escapeHtml(heading)}</h1>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#444;">${escapeHtml(intro)}</p>
      <p style="margin:0 0 24px;font-size:15px;line-height:1.7;color:#444;">${escapeHtml(outro)}</p>
      <p style="margin:0;font-size:13px;line-height:1.7;color:#777;">— ${escapeHtml(
        siteConfig.founderName
      )}, ${escapeHtml(siteConfig.founderTitle)}</p>
    </div>
    <div style="border-top:1px solid #e3e3df;padding:20px 32px;">
      <p style="margin:0;font-size:12px;color:#999;line-height:1.6;">
        ${escapeHtml(siteConfig.agencyName)} · <a href="mailto:${escapeHtml(
          siteConfig.businessEmail
        )}" style="color:#C9A96E;text-decoration:none;">${escapeHtml(siteConfig.businessEmail)}</a>
      </p>
    </div>
  </div>
</div>
`;

/**
 * Append the submission to the Google Sheets lead tracker. Skipped silently
 * when LEAD_SHEET_URL is not set, so the function works before and after the
 * sheet is wired up.
 */
const postToLeadSheet = async (
  formName: string,
  data: Record<string, unknown>,
): Promise<void> => {
  const sheetUrl = process.env.LEAD_SHEET_URL;
  if (!sheetUrl) return;

  const payload: Record<string, unknown> = {
    form_name: formName,
    submitted_at: new Date().toISOString(),
    ...data,
  };

  await fetch(sheetUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
};

/** Forward the full submission to the owner as a permanent email record. */
const sendOwnerRecord = async (
  transporter: ReturnType<typeof nodemailer.createTransport>,
  user: string,
  formName: string,
  data: Record<string, unknown>,
): Promise<void> => {
  const to = process.env.OWNER_RECORD_EMAIL || siteConfig.businessEmail;

  const prettify = (key: string) => key.replace(/([A-Z])/g, ' $1').trim();

  const lines = Object.entries(data)
    .filter(([key, value]) => key !== 'bot-field' && key !== 'form-name' && value !== '' && value != null)
    .map(
      ([key, value]) =>
        `${prettify(key)}: ${Array.isArray(value) ? value.join(', ') : String(value)}`,
    )
    .join('\n');

  const name =
    typeof data.fullName === 'string' && data.fullName.trim()
      ? data.fullName.trim()
      : 'Unknown';

  await transporter.sendMail({
    from: `"${siteConfig.agencyName} Forms" <${user}>`,
    to,
    subject: `[${siteConfig.agencyName}] New ${formName} — ${name}`,
    text: `New ${formName} submission (also stored in the Netlify Forms dashboard).\n\n${lines}`,
  });
};

export async function handler(event: NetlifyEvent) {
  try {
    const user = process.env.GMAIL_USER;
    const pass = process.env.GMAIL_APP_PASSWORD;

    if (!user || !pass) {
      console.warn('Auto-responder skipped: GMAIL_USER or GMAIL_APP_PASSWORD not set.');
      return { statusCode: 200, body: 'skipped: missing credentials' };
    }

    const { formName, fields: data } = extractSubmission(event.body);

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });

    // 1) Lead sheet: append the submission to the Google Sheets tracker
    //    (skipped silently until LEAD_SHEET_URL is set).
    try {
      await postToLeadSheet(formName, data);
    } catch (error) {
      console.error('Lead sheet append failed:', error);
    }

    // 2) Owner record: forward the whole submission to the business inbox.
    //    Failure here must not block the visitor auto-response below.
    try {
      await sendOwnerRecord(transporter, user, formName, data);
    } catch (error) {
      console.error('Owner record email failed:', error);
    }

    // 2) Auto-response to the visitor.
    const email = typeof data.email === 'string' ? data.email.trim() : '';

    if (!email) {
      console.warn(`Auto-responder skipped for ${formName}: no email field.`);
      return { statusCode: 200, body: 'skipped: no email' };
    }

    const { subject, heading, intro, outro } = buildCopy(formName, data);

    await transporter.sendMail({
      from: `"${siteConfig.agencyName}" <${user}>`,
      to: email,
      replyTo: siteConfig.businessEmail,
      subject,
      html: buildHtml(heading, intro, outro),
    });

    return { statusCode: 200, body: 'auto-response sent' };
  } catch (error) {
    console.error('Auto-responder failed:', error);
    return { statusCode: 200, body: 'error logged' };
  }
}
