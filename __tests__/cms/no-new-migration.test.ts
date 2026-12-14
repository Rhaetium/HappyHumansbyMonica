import { describe, it, expect } from 'vitest'
import { readdirSync } from 'node:fs'
import path from 'node:path'

/**
 * Monica n'exécute jamais de SQL. Tout nouveau contenu ou réglage se range dans les tables existantes
 * (`site_content` : page + block_key + value, JSON compris ; `cms_settings_kv` : clé + valeur) et se modifie depuis le CMS.
 *
 * Ce test échoue si un fichier de `supabase/migrations/` apparaît sans avoir été décidé en connaissance de cause.
 * Avant d'ajouter une migration, vérifiez qu'un champ JSON de `site_content` ne suffit pas (voir
 * docs/TRAVAILLER-AVEC-MONICA.md, « Aucune migration pour Monica »). Si elle est vraiment indispensable : l'ajouter ici
 * avec la raison, l'indiquer dans la PR, et la faire appliquer par le développeur, pas par Monica.
 */
const KNOWN = [
  '20260327050811_create_cms_tables.sql',
  '20260330043951_new-migration.sql',
  '20260330084228_btc-schema-b2b.sql',
  '20260330084549_btc-schema-b2b.sql',
  '20260401000000_update_cms_settings.sql',
  '20260406010000_seed_articles_complets.sql',
  '20260406010001_rls_bypass_seed.sql',
  '20260406010002_rls_revoke_seed.sql',
  '20260416091500_add_voice_notes_to_cms_blog_posts.sql',
  '20260619_create_booking_slots.sql',
  '20260619_create_cms_settings_kv.sql',
  '20260623_booking_slots.sql',
  '20260623_contact_messages.sql',
  '20260703000000_cms_ux_upgrade.sql',
  '20260711000000_content_history.sql',
  '20261102000000_questionnaires.sql',
  '20261109000000_rls_verrouillage.sql',
]

describe('aucune migration SQL cachée', () => {
  it('ne contient que des migrations déjà connues', () => {
    const dir = path.join(process.cwd(), 'supabase', 'migrations')
    const found = readdirSync(dir).filter(f => f.endsWith('.sql')).sort()
    const added = found.filter(f => !KNOWN.includes(f))
    expect(added, `Nouvelle migration SQL : ${added.join(', ')}. Monica ne doit pas avoir à exécuter de SQL : rangez la donnée dans site_content / cms_settings_kv (voir docs/TRAVAILLER-AVEC-MONICA.md).`).toEqual([])
  })
})
