import { describe, expect, it } from 'vitest'
import { CONNECTIONS, connectionsStatus } from '@/lib/connections'
import { validRootDirectory, vercelConfigFrom } from '@/lib/vercel-admin'

describe('vercel-admin', () => {
  it('lit la configuration seulement si jeton et projet sont présents', () => {
    expect(vercelConfigFrom({})).toBeNull()
    expect(vercelConfigFrom({ VERCEL_API_TOKEN: 'vcp_x' })).toBeNull()
    expect(vercelConfigFrom({ VERCEL_API_TOKEN: ' vcp_x ', VERCEL_TARGET_PROJECT: 'p', VERCEL_API_TEAM_ID: 'team_abcdefghij' }))
      .toEqual({ token: 'vcp_x', project: 'p', teamId: 'team_abcdefghij' })
  })
  it('accepte un dossier racine simple et refuse les chemins dangereux', () => {
    for (const ok of ['', 'vitrine', 'apps/site']) expect(validRootDirectory(ok)).toBe(true)
    for (const bad of ['../x', '/etc', 'a/../b', 'a b', './x', 'a//b']) expect(validRootDirectory(bad)).toBe(false)
  })
  it('la connexion Vercel garde le jeton secret et n’utilise pas les variables système de Vercel', () => {
    const c = CONNECTIONS.find(x => x.id === 'vercel')!
    expect(c.fields.find(f => f.env === 'VERCEL_API_TOKEN')?.secret).toBe(true)
    expect(c.fields.map(f => f.env)).not.toContain('VERCEL_PROJECT_ID')
    const st = connectionsStatus({}, {}).connections.find(x => x.id === 'vercel')!
    expect(st.configured).toBe(false)
  })
})
