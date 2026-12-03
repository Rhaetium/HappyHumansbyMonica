import { describe, it, expect } from 'vitest'
import { UI_STYLE_SETTINGS, uiStyleAttributes, uiStyleValue } from '@/lib/ui-style'

describe('ui-style', () => {
  it('valeurs par défaut quand rien n\'est enregistré', () => {
    expect(uiStyleAttributes({})).toEqual({ 'data-ui-button': 'pill', 'data-ui-card': 'large', 'data-ui-shadow': 'soft', 'data-ui-density': 'normal' })
  })
  it('accepte une valeur valable, refuse le reste', () => {
    expect(uiStyleAttributes({ ui_button: 'square', ui_card: 'nimporte' })['data-ui-button']).toBe('square')
    expect(uiStyleAttributes({ ui_card: 'nimporte' })['data-ui-card']).toBe('large')
    expect(uiStyleValue(UI_STYLE_SETTINGS[0], undefined)).toBe('pill')
  })
  it('chaque réglage a autant de libellés que d\'options, et son défaut en fait partie', () => {
    for (const s of UI_STYLE_SETTINGS) {
      expect(s.optionLabels).toHaveLength(s.options.length)
      expect(s.options).toContain(s.value)
    }
  })
})
