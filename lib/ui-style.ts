// Forme générale du site (boutons, cartes, ombres) : réglages du CMS (Paramètres → Thème & Couleurs → « Forme & style »).
// Lus côté serveur (app/layout.tsx) et posés en attributs sur <html> ; les règles sont dans app/globals.css.

export type UiStyleSetting = {
  key: 'ui_button' | 'ui_card' | 'ui_shadow' | 'ui_density'
  attr: 'data-ui-button' | 'data-ui-card' | 'data-ui-shadow' | 'data-ui-density'
  label: string
  value: string
  options: string[]
  optionLabels: string[]
}

export const UI_STYLE_SETTINGS: UiStyleSetting[] = [
  { key: 'ui_button', attr: 'data-ui-button', label: 'Forme des boutons', value: 'pill',
    options: ['pill', 'rounded', 'square'], optionLabels: ['Arrondis complets (actuel)', 'Légèrement arrondis', 'Carrés'] },
  { key: 'ui_card', attr: 'data-ui-card', label: 'Arrondi des cartes et encadrés', value: 'large',
    options: ['large', 'small', 'square'], optionLabels: ['Très arrondi (actuel)', 'Peu arrondi', 'Carrés'] },
  { key: 'ui_shadow', attr: 'data-ui-shadow', label: 'Ombres des cartes', value: 'soft',
    options: ['soft', 'none', 'strong'], optionLabels: ['Légères (actuel)', 'Aucune (à plat)', 'Marquées'] },
  { key: 'ui_density', attr: 'data-ui-density', label: 'Espacement des sections', value: 'normal',
    options: ['normal', 'compact', 'airy'], optionLabels: ['Normal (actuel)', 'Resserré', 'Aéré'] },
]

/** Valeur valable pour un réglage, sinon celle par défaut. */
export function uiStyleValue(setting: UiStyleSetting, raw: string | undefined): string {
  return raw && setting.options.includes(raw) ? raw : setting.value
}

/** Attributs data-ui-* à poser sur <html>. */
export function uiStyleAttributes(settings: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(UI_STYLE_SETTINGS.map(s => [s.attr, uiStyleValue(s, settings[s.key])]))
}
