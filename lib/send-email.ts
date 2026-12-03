import { SITE_URL } from './site-url';
import { DEFAULT_CONTACT_EMAIL } from './site-contact';
import { loadConnectionEnv } from './connections';
import { emailPalette, emailText, fillText, type EmailSettings, type EmailTextId } from './email-texts';

// Envoi d'email via Brevo — utilisé directement côté serveur (pas d'appel HTTP à soi-même)
export async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  const cfg = await loadConnectionEnv(); // Vercel d'abord, sinon réglé dans l'admin (onglet Connexions)
  const apiKey = cfg.BREVO_API_KEY;
  if (!apiKey) {
    console.warn('[sendEmail] BREVO_API_KEY manquante — email non envoyé');
    return { skipped: true };
  }

  const senderEmail = cfg.SENDER_EMAIL || DEFAULT_CONTACT_EMAIL;
  const senderName  = cfg.SENDER_NAME  || 'Happy Humans';

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender:      { name: senderName, email: senderEmail },
      to:          [{ email: to }],
      subject,
      htmlContent: html,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) console.error('[sendEmail] Erreur Brevo:', data);
  return res.ok ? { id: data.messageId } : { error: data.message };
}

/**
 * Échappe une valeur saisie par un visiteur avant de l'insérer dans le HTML d'un e-mail.
 * Sans cela, le formulaire public de contact permettait d'envoyer, depuis l'expéditeur du site et vers
 * N'IMPORTE QUELLE adresse, un e-mail contenant le HTML de son choix (liens d'hameçonnage).
 */
export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

type Kv = EmailSettings

export function bookingConfirmationHtml(data: { name?: string; date?: string; time?: string; slot_type?: string }, kv: Kv = {}) {
  const p = emailPalette(kv);
  const t = (id: EmailTextId, vars: Record<string, string> = {}) => fillText(esc(emailText(id, kv)), vars);
  const date = data.date ? ` ${t('booking_date', { date: `<strong>${esc(data.date)}</strong>`, time: `<strong>${esc(data.time)}</strong>` })}` : '';
  return `
    <div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;padding:40px 20px;color:${p.text}">
      <p style="font-size:13px;color:${p.primary};letter-spacing:2px;text-transform:uppercase;margin-bottom:8px">${t('brand')}</p>
      <h1 style="font-size:26px;font-weight:400;margin:0 0 24px">${t('booking_title')}</h1>
      <p style="font-size:15px;line-height:1.7;color:#444">
        ${t('booking_intro', { name: esc(data.name) })}${date}
      </p>
      <p style="font-size:15px;line-height:1.7;color:#444;margin-top:16px">${t('booking_followup')}</p>
      <div style="margin:32px 0;padding:20px 24px;background:${p.bg};border-left:3px solid ${p.primary};border-radius:4px">
        <p style="font-size:13px;color:${p.primary};margin:0 0 4px;font-weight:600">${t('booking_box_title')}</p>
        <p style="font-size:14px;color:#444;margin:0">${data.slot_type === 'discovery' ? t('booking_type_discovery') : t('booking_type_coaching')}</p>
      </div>
      <p style="font-size:13px;color:${p.accent};margin-top:32px;font-style:italic">${t('signature')}</p>
    </div>`;
}

export function contactConfirmationHtml(name: string, kv: Kv = {}) {
  const p = emailPalette(kv);
  const t = (id: EmailTextId, vars: Record<string, string> = {}) => fillText(esc(emailText(id, kv)), vars);
  return `
    <div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;padding:40px 20px;color:${p.text}">
      <p style="font-size:13px;color:${p.primary};letter-spacing:2px;text-transform:uppercase;margin-bottom:8px">${t('brand')}</p>
      <h1 style="font-size:26px;font-weight:400;margin:0 0 24px">${t('contact_title')}</h1>
      <p style="font-size:15px;line-height:1.7;color:#444">${t('contact_intro', { name: esc(name) })}</p>
      <div style="margin:32px 0;text-align:center">
        <a href="${SITE_URL}/booking" style="display:inline-block;background:${p.primary};color:white;text-decoration:none;padding:12px 28px;border-radius:24px;font-size:13px;font-weight:600">${t('contact_button')}</a>
      </div>
      <p style="font-size:13px;color:${p.accent};margin-top:32px;font-style:italic">${t('signature')}</p>
    </div>`;
}

/** E-mail de bienvenue de la newsletter. */
export function newsletterWelcomeHtml(kv: Kv = {}) {
  const p = emailPalette(kv);
  const host = new URL(SITE_URL).hostname;
  const t = (id: EmailTextId, vars: Record<string, string> = {}) => fillText(esc(emailText(id, kv)), vars);
  return `
    <div style="font-family:Georgia,serif;max-width:580px;margin:0 auto;color:${p.text}">
      <div style="background:${p.dark};padding:32px 40px;text-align:center">
        <h1 style="color:${p.bg};font-weight:300;font-size:28px;margin:0;letter-spacing:0.05em">${t('newsletter_title')}</h1>
        <p style="color:${p.accent};font-size:12px;letter-spacing:0.2em;margin:8px 0 0">${t('newsletter_tagline')}</p>
      </div>
      <div style="padding:40px;background:${p.bg}">
        <p style="font-size:18px;margin:0 0 16px">${t('newsletter_greeting')}</p>
        <p style="color:#57534e;line-height:1.7;margin:0 0 20px">${t('newsletter_body_1')}</p>
        <p style="color:#57534e;line-height:1.7;margin:0 0 32px">${t('newsletter_body_2')}</p>
        <a href="${SITE_URL}/blog" style="display:inline-block;background:${p.primary};color:#fff;text-decoration:none;padding:14px 28px;border-radius:50px;font-size:14px;font-family:sans-serif">${t('newsletter_button')}</a>
      </div>
      <div style="padding:24px 40px;background:${p.bg};text-align:center;border-top:1px solid ${p.primary}33">
        <p style="font-size:12px;color:#78716c;margin:0">
          ${t('newsletter_footer', { site: esc(host) })}<br/>
          <a href="${SITE_URL}/mentions-legales" style="color:${p.primary}">${t('newsletter_unsubscribe')}</a> · <a href="${SITE_URL}" style="color:${p.primary}">${esc(host)}</a>
        </p>
      </div>
    </div>`;
}

export function adminNotifHtml(data: Record<string, string | undefined>, kv: Kv = {}) {
  const p = emailPalette(kv);
  return `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:32px 20px">
      <h2 style="color:${p.primary}">Nouvelle demande — ${esc(data.name)}</h2>
      <table style="width:100%;border-collapse:collapse;font-size:14px">
        ${Object.entries({ Nom: data.name, Email: data.email, Téléphone: data.phone, Date: data.date ? `${data.date} à ${data.time}` : undefined, Type: data.slot_type, Message: data.message })
          .filter(([, v]) => v)
          .map(([k, v]) => `<tr><td style="padding:6px 0;color:#666;width:100px">${k}</td><td style="padding:6px 0"><strong>${esc(v)}</strong></td></tr>`)
          .join('')}
      </table>
    </div>`;
}
