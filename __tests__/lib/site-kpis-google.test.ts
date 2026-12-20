import { describe, it, expect } from 'vitest'
import { parseServiceAccountJson, validateConnectionValues, connectionById } from '@/lib/connections'
import { loadGscCredentials } from '@/lib/search-console-api'
import { summarizeDeployments } from '@/lib/site-kpis'

const FAKE = JSON.stringify({ type: 'service_account', client_email: 'robot@projet.iam.gserviceaccount.com', private_key: '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n' })

describe('connexion Google Search Console', () => {
  it('lit le fichier JSON du compte de service, même mis sur une ligne', () => {
    expect(parseServiceAccountJson(FAKE)?.clientEmail).toBe('robot@projet.iam.gserviceaccount.com')
    expect(parseServiceAccountJson(JSON.stringify(JSON.parse(FAKE), null, 2).replace(/\n/g, ' '))).not.toBeNull()
  })
  it('refuse un fichier qui n’est pas un compte de service', () => {
    expect(parseServiceAccountJson('{"a":1}')).toBeNull()
    expect(parseServiceAccountJson('pas du json')).toBeNull()
    const r = validateConnectionValues(connectionById('google')!, { GSC_SERVICE_ACCOUNT_JSON: '{"a":1}' })
    expect(r.ok).toBe(false)
  })
  it('le JSON est prioritaire, les deux variables restent possibles', () => {
    expect(loadGscCredentials({ GSC_SERVICE_ACCOUNT_JSON: FAKE })?.clientEmail).toContain('robot@')
    expect(loadGscCredentials({ GSC_SERVICE_ACCOUNT_EMAIL: 'a@b.fr', GSC_SERVICE_ACCOUNT_PRIVATE_KEY: 'k' })?.clientEmail).toBe('a@b.fr')
    expect(loadGscCredentials({})).toBeNull()
  })
})

describe('KPI Vercel', () => {
  it('résume les déploiements', () => {
    const k = summarizeDeployments([
      { state: 'READY', target: 'production', created: 1_700_000_000_000, buildingAt: 1_700_000_001_000, ready: 1_700_000_041_000 },
      { state: 'ERROR' },
      { readyState: 'READY' },
    ])
    expect(k).toMatchObject({ recent: 3, ready: 2, failed: 1 })
    expect(k.lastProduction?.buildSeconds).toBe(40)
    expect(summarizeDeployments([]).lastProduction).toBeNull()
  })
})
