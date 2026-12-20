import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { requireCmsAuth } from '@/lib/cms-auth'
import { loadSupabaseKpis, loadVercelKpis } from '@/lib/site-kpis'
import { loadVercelConfig } from '@/lib/vercel-admin'

export const dynamic = 'force-dynamic'

/** GET /api/cms/kpis — chiffres du site (Supabase + Vercel) pour le tableau de bord. Réservé à l'admin. */
export async function GET(req: NextRequest) {
  const denied = requireCmsAuth(req)
  if (denied) return denied
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  const supabase = url && key ? await loadSupabaseKpis(createClient(url, key)).catch(() => null) : null
  const cfg = await loadVercelConfig()
  const vercel = cfg ? await loadVercelKpis(cfg).catch(() => null) : null
  return NextResponse.json({ supabase, vercel, vercelConfigured: !!cfg }, { headers: { 'Cache-Control': 'no-store' } })
}
