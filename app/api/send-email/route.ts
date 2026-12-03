import { NextRequest, NextResponse } from 'next/server';
import { sendEmail, bookingConfirmationHtml, contactConfirmationHtml, adminNotifHtml } from '@/lib/send-email';
import { requireCmsAuth } from '@/lib/cms-auth';
import { getKvSettings } from '@/lib/cms-settings-server';
import { emailSubject } from '@/lib/email-subjects';

// Endpoint HTTP pour tests manuels ou intégrations tierces
// Les routes internes (booking, contact) utilisent lib/send-email directement
export async function POST(req: NextRequest) {
  // Route d'administration : réservée aux sessions CMS authentifiées (avant : ouverte à tout le monde)
  const authError = requireCmsAuth(req);
  if (authError) return authError;

  const { type, to, data } = await req.json();

  if (!to || !type) {
    return NextResponse.json({ error: 'to et type requis' }, { status: 400 });
  }

  // Objets réglables dans ⚙️ Paramètres → 📧 Emails automatiques
  const kv = await getKvSettings();
  let subject = '';
  let html = '';

  if (type === 'booking_confirmation') {
    subject = emailSubject('booking_confirmation', kv, { name: data?.name });
    html = bookingConfirmationHtml(data || {}, kv);
  } else if (type === 'contact_confirmation') {
    subject = emailSubject('contact_confirmation', kv, { name: data?.name });
    html = contactConfirmationHtml(data?.name || '', kv);
  } else if (type === 'booking_admin' || type === 'admin') {
    subject = emailSubject('admin_notice', kv, { name: data?.name });
    html = adminNotifHtml(data || {}, kv);
  } else {
    return NextResponse.json({ error: `Type inconnu: ${type}` }, { status: 400 });
  }

  const result = await sendEmail({ to, subject, html });
  if ('error' in result) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ success: true, id: result.id });
}
