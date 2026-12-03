// Forme d'un logo envoyé dans le CMS. Les formes « cercle » et « arrondi » découpent l'image au carré ; c'est voulu
// pour un logo carré, mais un logo en une ligne (« HAPPY HUMANS ») y serait rogné : on ne verrait que le milieu des lettres.
// À l'envoi, un logo nettement plus large que haut passe donc automatiquement en « sans découpe ».
// Même chose pour le nom du site écrit à côté du logo : un logo sur une seule ligne l'écrit déjà, on ne le répète pas
// (sinon on lit « HAPPY HUMANS Happy Humans »). Les deux réglages restent modifiables dans Paramètres → Logo & Identité.

/** À partir de ce rapport largeur/hauteur, un logo est considéré comme large. */
export const WIDE_LOGO_RATIO = 1.8

export type ImageSize = { width: number; height: number }

/** Réglages posés avec un logo large : sans découpe, et sans répéter le nom du site à côté. */
export const WIDE_LOGO_SETTINGS = { logo_shape: 'square', logo_show_name: 'false' } as const

export function isWideLogo(size: ImageSize | null | undefined): boolean {
  return !!size && size.width > 0 && size.height > 0 && size.width / size.height >= WIDE_LOGO_RATIO
}

/**
 * Dimensions d'une image choisie par l'utilisateur (null si illisible ou hors navigateur : on ne change alors rien).
 * Ne bloque jamais : au bout de `timeoutMs`, on renonce (l'envoi du logo attend ce résultat).
 */
export async function readImageSize(file: File, timeoutMs = 3000): Promise<ImageSize | null> {
  if (typeof createImageBitmap === 'function' && !/svg/i.test(file.type)) {
    try {
      const bitmap = await createImageBitmap(file)
      const size = { width: bitmap.width, height: bitmap.height }
      bitmap.close?.()
      return size
    } catch { /* on essaie autrement */ }
  }
  if (typeof Image === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return null
  return new Promise(resolve => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    const timer = setTimeout(() => done(null), timeoutMs)
    const done = (size: ImageSize | null) => { clearTimeout(timer); URL.revokeObjectURL(url); resolve(size) }
    img.onload = () => done({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => done(null)
    img.src = url
  })
}
