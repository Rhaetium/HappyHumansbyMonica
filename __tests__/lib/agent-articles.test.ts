import { describe, expect, it } from 'vitest'
import { buildAgentArticle } from '@/lib/agent-articles'

describe('articles créés par l’agent', () => {
  it('crée toujours un brouillon, avec une adresse déduite du titre', () => {
    const r = buildAgentArticle([], { title: 'Comment retrouver son élan ?', content: '<p>Réponse</p>', published: true, published_at: '2026-01-01' })
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.article.published).toBe(false)
      expect(r.article.published_at).toBeNull()
      expect(r.article.slug).toBe('comment-retrouver-son-elan')
    }
  })
  it('retire les scripts du contenu', () => {
    const r = buildAgentArticle([], { title: 'T', content: '<p>ok</p><script>alert(1)</script><img src=x onerror=alert(1)>' })
    expect(r.ok && r.article.content).not.toMatch(/script|onerror/)
  })
  it('évite une adresse déjà prise', () => {
    const r = buildAgentArticle(['coaching'], { title: 'Coaching', content: '<p>x</p>' })
    expect(r.ok && r.article.slug).toBe('coaching-2')
  })
  it('refuse titre/contenu absents, adresse invalide, trop long, trop de mots-clés', () => {
    for (const args of [{}, { title: 'x' }, { content: '<p>x</p>' }, { title: 'x', content: 'y', slug: 'Pas Valide' }, { title: 'x'.repeat(121), content: 'y' }, { title: 'x', content: 'y', seoDescription: 'z'.repeat(171) }, { title: 'x', content: 'y', tags: Array(9).fill('a') }]) {
      expect(buildAgentArticle([], args).ok).toBe(false)
    }
  })
})
