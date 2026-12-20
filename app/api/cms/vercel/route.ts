import { NextRequest, NextResponse } from 'next/server'
import { requireCmsAuth } from '@/lib/cms-auth'
import {
  VercelAdminError, getProjectStatus, loadVercelConfig, redeployProduction, setRootDirectory, validRootDirectory,
} from '@/lib/vercel-admin'

export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'no-store' }
const NOT_SET = 'Renseignez d’abord le jeton et le projet Vercel (Connexions → Hébergement).'
const fail = (e: unknown) =>
  e instanceof VercelAdminError
    ? NextResponse.json({ error: e.message }, { status: e.status })
    : NextResponse.json({ error: 'Action impossible.' }, { status: 500 })

// État du projet : dossier racine, branche de production, dernier déploiement. Ne renvoie jamais le jeton.
export async function GET(req: NextRequest) {
  const authError = requireCmsAuth(req)
  if (authError) return authError
  const cfg = await loadVercelConfig()
  if (!cfg) return NextResponse.json({ error: NOT_SET }, { status: 422, headers: NO_STORE })
  try {
    return NextResponse.json(await getProjectStatus(cfg), { headers: NO_STORE })
  } catch (e) {
    return fail(e)
  }
}

// Corps : { action: 'redeploy' } ou { action: 'set-root', rootDirectory: 'vitrine' }.
export async function POST(req: NextRequest) {
  const authError = requireCmsAuth(req)
  if (authError) return authError
  const body = (await req.json().catch(() => null)) as { action?: unknown; rootDirectory?: unknown } | null
  const cfg = await loadVercelConfig()
  if (!cfg) return NextResponse.json({ error: NOT_SET }, { status: 422 })
  try {
    if (body?.action === 'redeploy') {
      await redeployProduction(cfg)
      return NextResponse.json({ ok: true, message: 'Redéploiement lancé. Comptez 1 à 2 minutes.' }, { headers: NO_STORE })
    }
    if (body?.action === 'set-root') {
      const root = typeof body.rootDirectory === 'string' ? body.rootDirectory.trim() : null
      if (root === null || !validRootDirectory(root)) return NextResponse.json({ error: 'Dossier racine invalide.' }, { status: 422 })
      await setRootDirectory(cfg, root)
      return NextResponse.json({ ok: true, message: 'Dossier racine enregistré. Relancez le déploiement pour qu’il soit pris en compte.' }, { headers: NO_STORE })
    }
  } catch (e) {
    return fail(e)
  }
  return NextResponse.json({ error: 'Action inconnue.' }, { status: 400 })
}
