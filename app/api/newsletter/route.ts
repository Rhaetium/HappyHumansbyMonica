import { NextRequest, NextResponse } from 'next/server'
import { loadConnectionEnv } from '@/lib/connections'
import { getKvSettings } from '@/lib/cms-settings-server'
import { emailText } from '@/lib/email-texts'
import { newsletterWelcomeHtml } from '@/lib/send-email'

// Newsletter Happy Humans — Brevo (contacts) + Resend (email de bienvenue)
// Variables requises : BREVO_API_KEY (obligatoire), RESEND_API_KEY (optionnel)
// Liste Brevo cible : listIds [2] — "Newsletter Happy Humans"

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()

    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { error: 'Adresse email invalide' },
        { status: 400 }
      )
    }

    // 1. Ajout dans Brevo
    const brevoApiKey = (await loadConnectionEnv()).BREVO_API_KEY
    if (brevoApiKey) {
      const brevoRes = await fetch('https://api.brevo.com/v3/contacts', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'api-key': brevoApiKey,
        },
        body: JSON.stringify({
          email,
          listIds: [2],
          updateEnabled: true,
        }),
      })

      if (!brevoRes.ok) {
        const err = await brevoRes.json()
        // Contact déjà inscrit → pas une erreur bloquante
        if (err.code !== 'duplicate_parameter') {
          console.error('Brevo error:', err)
          return NextResponse.json({ error: 'Erreur inscription newsletter' }, { status: 400 })
        }
      }
    } else {
      console.warn('BREVO_API_KEY non configurée — inscription simulée')
    }

    // 2. Email de bienvenue via Resend (optionnel)
    const resendApiKey = process.env.RESEND_API_KEY
    if (resendApiKey) {
      const { Resend } = await import('resend')
      const resend = new Resend(resendApiKey)
      const kv = await getKvSettings()
      await resend.emails.send({
        // Adresse d'expédition réglable (⚙️ Paramètres → 📧 Emails automatiques) ; sans réglage, l'adresse d'essai de Resend
        from: (kv.email_newsletter_from || '').trim() || `${emailText('brand', kv)} <onboarding@resend.dev>`,
        to: [email],
        subject: emailText('newsletter_subject', kv),
        html: newsletterWelcomeHtml(kv),
      })
    }

    return NextResponse.json(
      { success: true, message: 'Inscription confirm\u00e9e !' },
      { status: 200 }
    )
  } catch (error) {
    console.error('Newsletter error:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
