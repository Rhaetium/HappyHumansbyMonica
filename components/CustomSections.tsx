import type React from 'react';
import Link from 'next/link';
import { parseCardLines, parseLinkCardLines, parseStepLines, parseTestimonialLines, parseTimelineLines, videoEmbedUrl, wrapperClasses } from '@/lib/block-options';
import { parseBlocks, parseListLines, parseStatLines, validFaqItems, type CustomBlock } from '@/lib/custom-sections';
import { faqPageSchema, safeJsonLd } from '@/lib/json-ld';

/**
 * Blocs personnalisés ajoutés depuis le CMS (admin → page → « Blocs personnalisés »,
 * positionnés librement dans « Structure »).
 * Rendu sobre, cohérent avec le site ; les images peuvent venir de la médiathèque.
 */
function renderBlock(b: CustomBlock): React.ReactElement | null {
  switch (b.type) {
    case 'split': {
      const imageRight = b.layout !== 'image-left';
      const text = (
        <div className={imageRight ? '' : 'md:order-2'}>
          {b.badge && <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-amber-800">{b.badge}</p>}
          {b.title && <h2 className="mb-4 text-2xl font-serif font-light text-stone-900 md:text-3xl">{b.title}</h2>}
          {b.text && <p className="whitespace-pre-line text-base leading-relaxed text-stone-600">{b.text}</p>}
          {b.ctaLabel && b.ctaHref && (
            <Link href={b.ctaHref} className="mt-6 inline-block rounded-full bg-[color:var(--hh-primary)] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[color:var(--hh-dark)]">
              {b.ctaLabel}
            </Link>
          )}
        </div>
      );
      const image = b.image ? (
        <div className={imageRight ? '' : 'md:order-1'}>
          <img src={b.image} alt={b.imageAlt || b.title || ''} loading="lazy" className="h-auto w-full rounded-2xl object-cover shadow-sm" />
        </div>
      ) : null;
      return (
        <section className="bg-white">
          <div className="mx-auto grid max-w-5xl items-center gap-8 px-6 py-14 md:grid-cols-2 md:px-10 md:py-20">
            {text}
            {image}
          </div>
        </section>
      );
    }
    case 'texte':
      return (
        <section className="bg-white px-6 py-14 md:px-10 md:py-20">
          <div className={`mx-auto max-w-3xl ${b.align === 'center' ? 'text-center' : ''}`}>
            {b.badge && <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-amber-800">{b.badge}</p>}
            {b.title && <h2 className="mb-4 text-2xl font-serif font-light text-stone-900 md:text-3xl">{b.title}</h2>}
            <p className="whitespace-pre-line text-base leading-relaxed text-stone-600">{b.text}</p>
          </div>
        </section>
      );
    case 'image':
      return (
        <section className="bg-white px-6 py-10 md:px-10">
          <div className="mx-auto max-w-5xl">
            {b.image && <img src={b.image} alt={b.alt || ''} loading="lazy" className="h-auto w-full rounded-2xl object-cover shadow-sm" />}
            {b.caption && <p className="mt-3 text-center text-sm text-stone-500">{b.caption}</p>}
          </div>
        </section>
      );
    case 'cta':
      return (
        <section className="bg-[color:var(--hh-primary)] px-6 py-14 text-center md:py-20">
          <div className="mx-auto max-w-xl">
            <h2 className="mb-3 text-2xl font-serif font-light text-white">{b.title}</h2>
            {b.text && <p className="mb-7 whitespace-pre-line text-sm leading-relaxed text-emerald-100">{b.text}</p>}
            <Link href={b.href} className="inline-block rounded-full bg-white px-8 py-3 text-sm font-semibold text-[color:var(--hh-primary)] transition hover:bg-amber-50">
              {b.button}
            </Link>
          </div>
        </section>
      );
    case 'citation':
      return (
        <section className="bg-[color:var(--hh-bg)] px-6 py-14 text-center md:px-10 md:py-20">
          <div className="mx-auto max-w-3xl">
            <p className="font-serif text-xl font-light italic leading-relaxed text-stone-800 md:text-2xl">« {b.quote} »</p>
            {b.author && <p className="mt-4 text-sm font-semibold uppercase tracking-[0.18em] text-stone-500">— {b.author}</p>}
          </div>
        </section>
      );
    case 'faq': {
      const items = validFaqItems(b.items);
      if (items.length === 0) return null;
      const schema = faqPageSchema(items);
      return (
        <section className="bg-[color:var(--hh-bg)] px-6 py-14 md:px-10 md:py-20">
          <div className="mx-auto max-w-3xl">
            {b.badge && <p className="mb-2 text-center text-xs font-bold uppercase tracking-[0.22em] text-amber-800">{b.badge}</p>}
            {b.title && <h2 className="mb-8 text-center text-2xl font-serif font-light text-stone-900 md:text-3xl">{b.title}</h2>}
            {/* <details> : les réponses restent dans le HTML (lisibles par Google et les assistants IA), repliées pour les visiteurs */}
            <div className="divide-y divide-stone-200">
              {items.map((it, i) => (
                <details key={i} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-left text-base font-medium text-stone-900">
                    <span>{it.q}</span>
                    <span aria-hidden className="mt-0.5 text-xl leading-none text-[color:var(--hh-primary)] transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 whitespace-pre-line border-l-2 border-[color:var(--hh-primary)] pl-4 text-sm leading-relaxed text-stone-600">{it.a}</p>
                </details>
              ))}
            </div>
          </div>
          {schema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(schema) }} />}
        </section>
      );
    }
    case 'liste': {
      const points = parseListLines(b.text);
      if (points.length === 0) return null;
      return (
        <section className="bg-white px-6 py-14 md:px-10 md:py-20">
          <div className="mx-auto max-w-3xl">
            {b.badge && <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-amber-800">{b.badge}</p>}
            {b.title && <h2 className="mb-6 text-2xl font-serif font-light text-stone-900 md:text-3xl">{b.title}</h2>}
            <ul className="space-y-3">
              {points.map((p, i) => (
                <li key={i} className="flex gap-3 text-base leading-relaxed text-stone-600">
                  <span aria-hidden className="mt-1 text-[color:var(--hh-primary)]">✓</span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      );
    }
    case 'chiffres': {
      const stats = parseStatLines(b.text);
      if (stats.length === 0) return null;
      return (
        <section className="bg-white px-6 py-14 md:px-10 md:py-20">
          <div className="mx-auto max-w-5xl">
            {b.title && <h2 className="mb-10 text-center text-2xl font-serif font-light text-stone-900 md:text-3xl">{b.title}</h2>}
            <dl className="grid gap-8 text-center sm:grid-cols-2 lg:grid-cols-4">
              {stats.map((st, i) => (
                <div key={i}>
                  <dt className="font-serif text-4xl font-light text-[color:var(--hh-primary)] md:text-5xl">{st.value}</dt>
                  {st.label && <dd className="mt-2 text-sm leading-snug text-stone-500">{st.label}</dd>}
                </div>
              ))}
            </dl>
          </div>
        </section>
      );
    }
    case 'cartes': {
      const cards = parseCardLines(b.text);
      if (cards.length === 0) return null;
      return (
        <section className="bg-white px-6 py-14 md:px-10 md:py-20">
          <div className="mx-auto max-w-5xl">
            {b.badge && <p className="mb-2 text-center text-xs font-bold uppercase tracking-[0.22em] text-amber-800">{b.badge}</p>}
            {b.title && <h2 className="mb-10 text-center text-2xl font-serif font-light text-stone-900 md:text-3xl">{b.title}</h2>}
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((c, i) => (
                <li key={i} className="rounded-2xl border border-stone-200 bg-white/70 p-6 shadow-sm">
                  {c.icon && <p aria-hidden className="mb-3 text-3xl">{c.icon}</p>}
                  <h3 className="mb-2 text-lg font-serif font-medium text-stone-900">{c.title}</h3>
                  {c.text && <p className="text-sm leading-relaxed text-stone-600">{c.text}</p>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      );
    }
    case 'temoignages': {
      const items = parseTestimonialLines(b.text);
      if (items.length === 0) return null;
      return (
        <section className="bg-[color:var(--hh-bg)] px-6 py-14 md:px-10 md:py-20">
          <div className="mx-auto max-w-5xl">
            {b.title && <h2 className="mb-10 text-center text-2xl font-serif font-light text-stone-900 md:text-3xl">{b.title}</h2>}
            <div className="grid gap-6 md:grid-cols-2">
              {items.map((t, i) => (
                <figure key={i} className="rounded-2xl bg-white p-6 shadow-sm">
                  <blockquote className="font-serif text-lg font-light italic leading-relaxed text-stone-800">« {t.quote} »</blockquote>
                  {t.author && <figcaption className="mt-4 text-sm font-semibold uppercase tracking-[0.15em] text-stone-500">— {t.author}</figcaption>}
                </figure>
              ))}
            </div>
          </div>
        </section>
      );
    }
    case 'video': {
      const src = videoEmbedUrl(b.url);
      if (!src) return null;
      return (
        <section className="bg-white px-6 py-10 md:px-10 md:py-14">
          <div className="mx-auto max-w-4xl">
            {b.title && <h2 className="mb-6 text-center text-2xl font-serif font-light text-stone-900 md:text-3xl">{b.title}</h2>}
            <div className="aspect-video w-full overflow-hidden rounded-2xl shadow-sm">
              <iframe
                src={src}
                title={b.title || 'Vidéo'}
                loading="lazy"
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="h-full w-full border-0"
              />
            </div>
            {b.caption && <p className="mt-3 text-center text-sm text-stone-500">{b.caption}</p>}
          </div>
        </section>
      );
    }
    case 'bouton': {
      if (!b.label || !b.href) return null;
      return (
        <section className={`bg-white px-6 py-8 md:px-10 ${b.align === 'left' ? 'text-left' : 'text-center'}`}>
          <div className="mx-auto max-w-3xl">
            <Link href={b.href} className="inline-block rounded-full bg-[color:var(--hh-primary)] px-8 py-3 text-sm font-semibold text-white transition hover:bg-[color:var(--hh-dark)]">
              {b.label}
            </Link>
          </div>
        </section>
      );
    }
    case 'ouverture': {
      const rond = b.imageShape === 'rond';
      return (
        <section className="overflow-hidden bg-[color:var(--hh-primary)] text-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-10 px-6 py-16 md:px-10 md:py-20">
            {b.image && rond && (
              <div className="mx-auto flex flex-[0_1_300px] justify-center">
                <img src={b.image} alt={b.imageAlt || ''} className="aspect-square w-full max-w-[280px] rounded-full border-[6px] border-[color:var(--hh-accent)] object-cover shadow-2xl" />
              </div>
            )}
            <div className="min-w-0 flex-[1_1_480px]">
              {b.badge && <p className="mb-4 text-xs font-bold uppercase tracking-[0.12em] text-white/80">{b.badge}</p>}
              <h1 className="mb-5 text-4xl font-bold leading-[1.08] text-white md:text-[3.4rem]">{b.title}</h1>
              {b.text && <p className="mb-7 whitespace-pre-line text-lg leading-relaxed text-white/90 md:text-xl">{b.text}</p>}
              {(b.button && b.href) || (b.button2 && b.href2) ? (
                <div className="flex flex-wrap items-center gap-3">
                  {b.button && b.href && (
                    <Link href={b.href} className="inline-block rounded-full bg-[color:var(--hh-accent)] px-7 py-4 text-base font-bold text-white transition hover:bg-white hover:text-[color:var(--hh-primary)]">{b.button}</Link>
                  )}
                  {b.button2 && b.href2 && (
                    <Link href={b.href2} className="inline-block rounded-full border-2 border-white/60 px-6 py-3.5 text-base font-bold text-white transition hover:border-white">{b.button2}</Link>
                  )}
                </div>
              ) : null}
              {b.note && <p className="mt-4 whitespace-pre-line text-sm text-white/75">{b.note}</p>}
            </div>
            {b.image && !rond && (
              <div className="mx-auto flex flex-[1_1_320px] justify-center">
                <img src={b.image} alt={b.imageAlt || ''} className="h-auto w-full max-w-[440px] drop-shadow-[0_18px_24px_rgba(0,0,0,0.35)]" />
              </div>
            )}
          </div>
        </section>
      );
    }
    case 'bandeau':
      if (!b.quote) return null;
      return (
        <section className="bg-[color:var(--hh-bg)] px-6 py-12 md:px-10 md:py-16">
          <div className="mx-auto max-w-5xl rounded-[28px] bg-[color:var(--hh-accent)] px-8 py-10 text-white md:px-12 md:py-12">
            {b.badge && <p className="mb-4 text-xs font-bold uppercase tracking-[0.12em] text-white/85">{b.badge}</p>}
            <p className="mb-4 font-serif text-2xl italic leading-snug md:text-3xl">{b.quote}</p>
            {b.text && <p className="whitespace-pre-line text-base leading-relaxed text-white/90">{b.text}</p>}
          </div>
        </section>
      );
    case 'etapes': {
      const groups = parseStepLines(b.text);
      if (groups.length === 0) return null;
      return (
        <section className="bg-[color:var(--hh-bg)] px-6 py-16 md:px-10 md:py-20">
          <div className="mx-auto max-w-6xl">
            {b.badge && <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[color:var(--hh-accent)]">{b.badge}</p>}
            {b.title && <h2 className="mb-3 text-3xl font-bold text-[color:var(--hh-primary)] md:text-4xl">{b.title}</h2>}
            {b.intro && <p className="mb-10 max-w-2xl whitespace-pre-line text-lg leading-relaxed text-stone-600">{b.intro}</p>}
            {groups.map((g, gi) => (
              <div key={gi} className="mb-9 last:mb-0">
                {g.heading && <p className="mb-4 text-xs font-bold uppercase tracking-[0.12em] text-[color:var(--hh-accent)]">{g.heading}</p>}
                <ol className="grid gap-4 md:grid-cols-2">
                  {g.steps.map(st => (
                    <li key={st.n} className="flex items-start gap-4 rounded-2xl bg-white p-5 shadow-[0_6px_20px_rgba(18,33,74,0.07)]">
                      <span aria-hidden className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-[color:var(--hh-primary)] font-serif text-lg font-bold text-white">{st.n}</span>
                      <div>
                        <h3 className="mb-1 text-lg font-bold text-[color:var(--hh-primary)]">{st.title}</h3>
                        {st.text && <p className="text-[0.97rem] leading-relaxed text-stone-600">{st.text}</p>}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>
      );
    }
    case 'frise': {
      const items = parseTimelineLines(b.text);
      if (items.length === 0) return null;
      return (
        <section className="bg-[color:var(--hh-primary)] px-6 py-16 text-white md:px-10 md:py-20">
          <div className="mx-auto max-w-6xl">
            {b.badge && <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[color:var(--hh-accent-light)]">{b.badge}</p>}
            {b.title && <h2 className="mb-6 text-3xl font-bold text-white md:text-4xl">{b.title}</h2>}
            {b.intro && <p className="mb-10 max-w-3xl whitespace-pre-line text-lg leading-relaxed text-white/85">{b.intro}</p>}
            <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {items.map((it, i) => (
                <li key={i} className="border-t-[3px] border-[color:var(--hh-accent)] pt-4">
                  <p className="mb-1.5 font-serif text-2xl font-bold text-[color:var(--hh-accent-light)]">{it.when}</p>
                  {it.text && <p className="text-[0.95rem] leading-relaxed text-white/85">{it.text}</p>}
                </li>
              ))}
            </ol>
          </div>
        </section>
      );
    }
    case 'offre': {
      const points = parseListLines(b.text);
      return (
        <section className="bg-white px-6 py-16 md:px-10 md:py-20">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-10">
            <div className="min-w-0 flex-[1_1_460px]">
              {b.badge && <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[color:var(--hh-accent)]">{b.badge}</p>}
              {b.title && <h2 className="mb-5 text-3xl font-bold text-[color:var(--hh-primary)] md:text-4xl">{b.title}</h2>}
              {points.length > 0 && (
                <ul className="mb-7 list-disc space-y-2 pl-5 text-lg leading-relaxed text-stone-700">
                  {points.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              )}
              {b.price && (
                <div className="inline-block rounded-2xl bg-white p-6 shadow-[0_10px_30px_rgba(18,33,74,0.08)] ring-1 ring-stone-100">
                  <p className="font-serif text-4xl font-bold text-[color:var(--hh-primary)] md:text-5xl">{b.price}</p>
                  {b.priceNote && <p className="mt-1.5 text-sm text-stone-600">{b.priceNote}</p>}
                </div>
              )}
              {b.button && b.href && (
                <div className="mt-6"><Link href={b.href} className="inline-block rounded-full bg-[color:var(--hh-accent)] px-7 py-3.5 text-base font-bold text-white transition hover:bg-[color:var(--hh-primary)]">{b.button}</Link></div>
              )}
            </div>
            {b.image && (
              <div className="mx-auto flex flex-[0_1_240px] justify-center">
                <img src={b.image} alt={b.imageAlt || ''} loading="lazy" className="h-auto w-full max-w-[260px] rounded-2xl shadow-[0_14px_30px_rgba(18,33,74,0.18)]" />
              </div>
            )}
          </div>
        </section>
      );
    }
    case 'liens': {
      const cards = parseLinkCardLines(b.text);
      if (cards.length === 0) return null;
      return (
        <section className="bg-[color:var(--hh-bg)] px-6 py-16 md:px-10 md:py-20">
          <div className="mx-auto max-w-6xl">
            {b.badge && <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[color:var(--hh-accent)]">{b.badge}</p>}
            {b.title && <h2 className="mb-6 text-3xl font-bold text-[color:var(--hh-primary)] md:text-4xl">{b.title}</h2>}
            <div className="grid gap-5 md:grid-cols-2">
              {cards.map((c, i) => (
                <Link key={i} href={c.href} className="block rounded-2xl bg-[color:var(--hh-primary)] p-7 text-white transition hover:bg-[color:var(--hh-dark)]">
                  {c.kicker && <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.12em] text-white/75">{c.kicker}</p>}
                  <p className="mb-2 font-serif text-2xl font-bold">{c.title}</p>
                  {c.text && <p className="text-base leading-relaxed text-white/85">{c.text} <span aria-hidden>→</span></p>}
                </Link>
              ))}
            </div>
          </div>
        </section>
      );
    }
    case 'espace':
      return <section aria-hidden className={`bg-white ${b.size === 'petit' ? 'h-6' : b.size === 'grand' ? 'h-24' : 'h-12'}`} />;
  }
}

/** Bloc + réglages avancés : sans réglage, le HTML est exactement celui du bloc seul. */
export function CustomBlockView({ b }: { b: CustomBlock }) {
  const inner = renderBlock(b);
  if (!inner) return null;
  const classes = wrapperClasses(b.style);
  const anchor = b.style?.anchor;
  if (!classes && !anchor) return inner;
  return (
    <div id={anchor} className={`${classes} ${anchor ? 'scroll-mt-24' : ''}`.trim() || undefined}>
      {inner}
    </div>
  );
}

export default function CustomSections({ blocksJson }: { blocksJson?: string | null }) {
  const blocks = parseBlocks(blocksJson);
  if (blocks.length === 0) return null;
  return (
    <>
      {blocks.map((b) => (
        <CustomBlockView key={b.id} b={b} />
      ))}
    </>
  );
}
