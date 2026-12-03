import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireCmsAuth } from '@/lib/cms-auth'
import { SETTINGS_CATALOG as DEFAULT_SETTINGS } from '@/lib/settings-catalog'
function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}


export async function GET(req: NextRequest) {
  const authError = requireCmsAuth(req);
  if (authError) return authError;

  const supabase = getSupabase();
  if (!supabase) return NextResponse.json({ settings: DEFAULT_SETTINGS });

  const { data } = await supabase.from('cms_settings_kv').select('key, value');
  const dbMap: Record<string, string> = {};
  (data || []).forEach((r: { key: string; value: string }) => { dbMap[r.key] = r.value; });

  const merged = DEFAULT_SETTINGS.map(def => ({
    ...def,
    value: dbMap[def.key] !== undefined ? dbMap[def.key] : def.value,
  }));

  return NextResponse.json({ settings: merged });
}

export async function PUT(req: NextRequest) {
  const authError = requireCmsAuth(req);
  if (authError) return authError;

  const supabase = getSupabase();
  if (!supabase) return NextResponse.json({ error: 'Supabase non configuré' }, { status: 503 });

  const body = await req.json();

  // Support both single {key, value} and batch {updates: [{key, value}]}
  const updates: { key: string; value: string }[] = body.updates
    ? body.updates
    : [{ key: body.key, value: body.value }];

  for (const { key, value } of updates) {
    if (!key) continue;
    // Les secrets (clés d'API chiffrées) ne s'écrivent que par leur route dédiée, qui valide et chiffre.
    if (key.startsWith('secret_')) {
      return NextResponse.json({ error: 'Ce réglage est protégé.' }, { status: 403 });
    }
    const { error } = await supabase
      .from('cms_settings_kv')
      .upsert({ key, value: value ?? '', updated_at: new Date().toISOString() }, { onConflict: 'key' });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

export async function POST(req: NextRequest) {
  return PUT(req);
}
