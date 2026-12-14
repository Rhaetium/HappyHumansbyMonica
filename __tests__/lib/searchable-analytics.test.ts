import { describe, it, expect } from 'vitest'
import { cleanSearchableToken, searchableDomain, DEFAULT_SEARCHABLE_TOKEN } from '@/lib/searchable-analytics'

describe('Searchable Analytics', () => {
  it('accepte un jeton pst_… et refuse le reste', () => {
    expect(cleanSearchableToken(` ${DEFAULT_SEARCHABLE_TOKEN} `)).toBe(DEFAULT_SEARCHABLE_TOKEN)
    expect(cleanSearchableToken('')).toBe('')
    expect(cleanSearchableToken('"><script>')).toBe('')
    expect(cleanSearchableToken(undefined)).toBe('')
  })
  it('déduit le domaine de l’adresse du site', () => {
    expect(searchableDomain('https://www.exemple.fr/')).toBe('exemple.fr')
    expect(searchableDomain('pas une url')).toBe('')
  })
})
