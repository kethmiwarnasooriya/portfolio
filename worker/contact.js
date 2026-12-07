/**
 * POST /api/contact: validates a contact-form message and emails it through Resend.
 *
 * Secrets (set with `npx wrangler secret put <NAME>`; locally in .dev.vars):
 *   RESEND_API_KEY      Resend API key (re_…)
 *   CONTACT_TO_EMAIL    inbox that receives the messages
 * Optional:
 *   CONTACT_FROM_EMAIL  sender, e.g. "Portfolio <hello@your-domain.com>" once a domain is
 *                       verified in Resend. Defaults to Resend's test sender, which can
 *                       only deliver to the email address the Resend account was created with.
 */

const LIMITS = { name: [2, 100], email: [3, 254], subject: [3, 150], message: [10, 5000] };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_BODY_BYTES = 16 * 1024;

export async function handleContact(request, env) {
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405, { Allow: 'POST' });
  }

  // Only accept submissions from this site's own pages.
  const origin = request.headers.get('Origin');
  if (!origin || new URL(origin).host !== new URL(request.url).host) {
    return json({ error: 'Forbidden' }, 403);
  }

  // At most a few messages per minute from one visitor (binding set in wrangler.jsonc).
  if (env.CONTACT_RATE_LIMITER) {
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const { success } = await env.CONTACT_RATE_LIMITER.limit({ key: ip });
    if (!success) return json({ error: 'Too many messages. Please try again in a minute.' }, 429);
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return json({ error: 'Message is too long.' }, 413);

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: 'Invalid request.' }, 400);
  }
  if (!body || typeof body !== 'object') return json({ error: 'Invalid request.' }, 400);

  // Honeypot: a hidden field people never see. Bots that fill it get a fake success.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return json({ ok: true });
  }

  const f = {};
  for (const [key, [min, max]] of Object.entries(LIMITS)) {
    const value = typeof body[key] === 'string' ? body[key].trim() : '';
    if (value.length < min || value.length > max) {
      return json({ error: `Please check the ${key} field.`, field: key }, 400);
    }
    f[key] = value;
  }
  if (!EMAIL_RE.test(f.email)) return json({ error: 'Please enter a valid email address.', field: 'email' }, 400);
  // Single-line fields must not carry line breaks into email headers.
  f.name = f.name.replace(/[\r\n]+/g, ' ');
  f.subject = f.subject.replace(/[\r\n]+/g, ' ');

  if (!env.RESEND_API_KEY || !env.CONTACT_TO_EMAIL) {
    console.error('Contact form is not configured: RESEND_API_KEY or CONTACT_TO_EMAIL is missing.');
    return json({ error: 'The contact form is not available right now.' }, 503);
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM_EMAIL || 'Portfolio Contact <onboarding@resend.dev>',
      to: [env.CONTACT_TO_EMAIL],
      reply_to: `${f.name} <${f.email}>`,
      subject: `Portfolio message: ${f.subject}`,
      text: `New message from your portfolio contact form\n\nName: ${f.name}\nEmail: ${f.email}\nSubject: ${f.subject}\n\n${f.message}\n\n(Reply to this email to answer ${f.name} directly.)`,
      html: emailHtml(f),
    }),
  });

  if (!res.ok) {
    console.error('Resend error', res.status, await res.text());
    return json({ error: 'The message could not be sent. Please try again later.' }, 502);
  }
  return json({ ok: true });
}

function emailHtml(f) {
  const e = escapeHtml;
  return `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#17181f">
  <h2 style="margin:0 0 12px;font-size:18px;color:#6a46d8">New message from your portfolio</h2>
  <table style="border-collapse:collapse;margin-bottom:16px">
    <tr><td style="padding:2px 12px 2px 0;color:#63677d">Name</td><td>${e(f.name)}</td></tr>
    <tr><td style="padding:2px 12px 2px 0;color:#63677d">Email</td><td><a href="mailto:${e(f.email)}">${e(f.email)}</a></td></tr>
    <tr><td style="padding:2px 12px 2px 0;color:#63677d">Subject</td><td>${e(f.subject)}</td></tr>
  </table>
  <div style="white-space:pre-wrap;padding:14px 16px;background:#f5f3fb;border-radius:8px">${e(f.message)}</div>
  <p style="margin-top:16px;font-size:13px;color:#63677d">Reply to this email to answer ${e(f.name)} directly.</p>
</div>`;
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  });
}
