import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // « amber » = la couleur d'accent du thème (Paramètres → Thème & Couleurs → Couleur accent) : sur-titres, étiquettes,
        // surbrillances. Les nuances claires sont mélangées avec du blanc, les foncées avec du noir.
        amber: {
          50: 'rgb(var(--hh-amber-50) / <alpha-value>)',
          100: 'rgb(var(--hh-amber-100) / <alpha-value>)',
          200: 'rgb(var(--hh-amber-200) / <alpha-value>)',
          300: 'rgb(var(--hh-amber-300) / <alpha-value>)',
          400: 'rgb(var(--hh-amber-400) / <alpha-value>)',
          500: 'rgb(var(--hh-amber-500) / <alpha-value>)',
          600: 'rgb(var(--hh-amber-600) / <alpha-value>)',
          700: 'rgb(var(--hh-amber-700) / <alpha-value>)',
          800: 'rgb(var(--hh-amber-800) / <alpha-value>)',
          900: 'rgb(var(--hh-amber-900) / <alpha-value>)',
          950: 'rgb(var(--hh-amber-950) / <alpha-value>)',
        },
        // « stone » = les gris du site : dérivés de la couleur du texte du thème (Paramètres → Thème & Couleurs → Couleur texte).
        stone: {
          50: 'rgb(var(--hh-stone-50) / <alpha-value>)',
          100: 'rgb(var(--hh-stone-100) / <alpha-value>)',
          200: 'rgb(var(--hh-stone-200) / <alpha-value>)',
          300: 'rgb(var(--hh-stone-300) / <alpha-value>)',
          400: 'rgb(var(--hh-stone-400) / <alpha-value>)',
          500: 'rgb(var(--hh-stone-500) / <alpha-value>)',
          600: 'rgb(var(--hh-stone-600) / <alpha-value>)',
          700: 'rgb(var(--hh-stone-700) / <alpha-value>)',
          800: 'rgb(var(--hh-stone-800) / <alpha-value>)',
          900: 'rgb(var(--hh-stone-900) / <alpha-value>)',
          950: 'rgb(var(--hh-stone-950) / <alpha-value>)',
        },
        gray: {
          50: 'rgb(var(--hh-stone-50) / <alpha-value>)',
          100: 'rgb(var(--hh-stone-100) / <alpha-value>)',
          200: 'rgb(var(--hh-stone-200) / <alpha-value>)',
          300: 'rgb(var(--hh-stone-300) / <alpha-value>)',
          400: 'rgb(var(--hh-stone-400) / <alpha-value>)',
          500: 'rgb(var(--hh-stone-500) / <alpha-value>)',
          600: 'rgb(var(--hh-stone-600) / <alpha-value>)',
          700: 'rgb(var(--hh-stone-700) / <alpha-value>)',
          800: 'rgb(var(--hh-stone-800) / <alpha-value>)',
          900: 'rgb(var(--hh-stone-900) / <alpha-value>)',
          950: 'rgb(var(--hh-stone-950) / <alpha-value>)',
        },
        // Palette Happy Humans — alignée sur le logo
        'hh-green':      '#2d5f54',   // vert sapin foncé (logo tronc)
        'hh-green-dark': '#1e3a34',   // vert très foncé (texte/titres)
        'hh-green-mid':  '#3d7a6c',   // vert moyen (hover, accents)
        'hh-green-light':'#eef4f2',   // vert très clair (backgrounds)
        'hh-gold':       '#c9a96e',   // or doré (logo feuilles, "HAPPINESS DESIGN")
        'hh-gold-light': '#e8d5b0',   // or clair (accents doux)
        'hh-cream':      '#f5f0e8',   // beige crème (fond logo)
        'hh-cream-dark': '#ede5d8',   // beige plus foncé (sections alt)
        'hh-text':       '#1e3a34',   // texte principal
        'hh-text-muted': '#4a6862',   // texte secondaire
        // Rétrocompatibilité
        'cloud-dancer':  '#f5f0e8',
        'eucalyptus':    '#2d5f54',
        'charcoal':      '#1e3a34',
      },
      fontFamily: {
        serif: ['Playfair Display', 'Georgia', 'serif'],
        sans:  ['Inter', 'system-ui', 'sans-serif'],
      },
      spacing: {
        'section': '80px',
      },
      maxWidth: {
        'container': '1400px',
      },
    },
  },
  plugins: [],
}
export default config
