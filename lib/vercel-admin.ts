// Hébergement (Vercel) : vérifier le dossier racine du projet et redéployer, depuis l'admin.
// Le jeton vient de la connexion « vercel » (variable Vercel prioritaire, sinon enregistré chiffré dans le CMS).
// Il n'est jamais renvoyé au navigateur ni écrit dans un journal.
import { loadConnectionEnv } from '@/lib/connections'

const API = 'https://api.vercel.com'

export class VercelAdminError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

export type VercelConfig = { token: string; project: string; teamId?: string }

/** Pure : lit la configuration depuis les valeurs de connexion. */
export function vercelConfigFrom(env: Record<string, string | undefined>): VercelConfig | null {
  const token = env.VERCEL_API_TOKEN?.trim()
  const project = env.VERCEL_TARGET_PROJECT?.trim()
  if (!token || !project) return null
  return { token, project, teamId: env.VERCEL_API_TEAM_ID?.trim() || undefined }
}

/** Dossier racine accepté : vide (racine du dépôt) ou un chemin relatif simple, sans « .. ». */
export function validRootDirectory(value: string): boolean {
  if (value === '') return true
  return /^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/.test(value) && value.length <= 100 && !value.split('/').some(p => p === '..' || p === '.')
}

export type VercelProjectStatus = {
  name: string
  rootDirectory: string
  productionBranch: string | null
  production: { state: string; commit: string | null; url: string | null } | null
}

async function api<T>(cfg: VercelConfig, path: string, init?: RequestInit): Promise<T> {
  const url = new URL(API + path)
  if (cfg.teamId) url.searchParams.set('teamId', cfg.teamId)
  let res: Response
  try {
    res = await fetch(url, {
      ...init,
      headers: { Authorization: `Bearer ${cfg.token}`, ...(init?.body ? { 'Content-Type': 'application/json' } : {}) },
      signal: AbortSignal.timeout(20_000),
      cache: 'no-store',
    })
  } catch {
    throw new VercelAdminError('Vercel ne répond pas pour le moment. Réessayez dans quelques minutes.', 502)
  }
  const data = (await res.json().catch(() => ({}))) as { error?: { message?: string } } & Record<string, unknown>
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new VercelAdminError('Vercel refuse ce jeton pour ce projet. Recréez-le avec l’équipe du site comme portée.', 422)
    }
    throw new VercelAdminError(data.error?.message ?? 'Vercel a refusé la demande.', 502)
  }
  return data as T
}

export async function loadVercelConfig(): Promise<VercelConfig | null> {
  return vercelConfigFrom(await loadConnectionEnv())
}

export async function getProjectStatus(cfg: VercelConfig): Promise<VercelProjectStatus> {
  const p = await api<{
    name: string; rootDirectory?: string | null
    link?: { productionBranch?: string }
    latestDeployments?: { readyState?: string; url?: string; target?: string | null; meta?: { githubCommitSha?: string } }[]
  }>(cfg, `/v9/projects/${encodeURIComponent(cfg.project)}`)
  const prod = (p.latestDeployments ?? []).find(d => d.target === 'production') ?? null
  return {
    name: p.name,
    rootDirectory: p.rootDirectory ?? '',
    productionBranch: p.link?.productionBranch ?? null,
    production: prod ? { state: prod.readyState ?? 'UNKNOWN', commit: prod.meta?.githubCommitSha?.slice(0, 8) ?? null, url: prod.url ?? null } : null,
  }
}

export async function setRootDirectory(cfg: VercelConfig, rootDirectory: string): Promise<void> {
  if (!validRootDirectory(rootDirectory)) throw new VercelAdminError('Dossier racine invalide.', 422)
  await api(cfg, `/v9/projects/${encodeURIComponent(cfg.project)}`, {
    method: 'PATCH',
    body: JSON.stringify({ rootDirectory: rootDirectory || null }),
  })
}

/** Relance le dernier déploiement de production (même commit, avec la configuration actuelle du projet). */
export async function redeployProduction(cfg: VercelConfig): Promise<{ id: string }> {
  const list = await api<{ deployments?: { uid: string }[] }>(
    cfg, `/v6/deployments?projectId=${encodeURIComponent(cfg.project)}&target=production&state=READY&limit=1`,
  )
  const last = list.deployments?.[0]
  if (!last) throw new VercelAdminError('Aucun déploiement de production à relancer.', 404)
  const created = await api<{ id: string }>(cfg, '/v13/deployments?forceNew=1&skipAutoDetectionConfirmation=1', {
    method: 'POST',
    body: JSON.stringify({ name: cfg.project, project: cfg.project, target: 'production', deploymentId: last.uid }),
  })
  return { id: created.id }
}
