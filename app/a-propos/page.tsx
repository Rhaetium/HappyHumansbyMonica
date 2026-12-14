'use client'
import { safeHref } from '@/lib/safe-href'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import Link from 'next/link'
import { useCmsContent } from '@/hooks/useCmsContent'
import { A_PROPOS_DEFAULTS } from '@/lib/cms-defaults/a-propos'
import { PAGE_SECTIONS, resolveSections } from '@/lib/cms-sections'
import { customSectionDefs, customSectionId, isCustomSectionId, parseBlocks } from '@/lib/custom-sections'
import { CustomBlockView } from '@/components/CustomSections'
import { Fragment, type ReactNode } from 'react'
import EditableImage from '@/components/EditableImage';

// Une ligne du CMS = un élément (puces, repères) ; les lignes vides sont ignorées
const lines = (v: string | undefined) => (v ?? '').split('\n').map(x => x.trim()).filter(Boolean)

export default function AProposPage() {
  const c = useCmsContent('a-propos', A_PROPOS_DEFAULTS)

  // ── Sections de la page : ordre et affichage modifiables dans le CMS (admin → page → Structure) ──
  const sections: Record<string, ReactNode> = {
    hero: (
      <section className="hh-hero relative overflow-hidden bg-stone-900">
        <EditableImage page="a-propos" fieldKey="hero_image" variant="cover" duotone
          src={c.hero_image || A_PROPOS_DEFAULTS.hero_image}
          alt={c.t_monica_schneider_executive_coach}
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="hh-hero-veil absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
        <div className="relative z-10 mx-auto flex max-w-5xl flex-wrap items-center gap-10 px-6 pb-16 pt-12 md:px-10 md:pb-24 md:pt-20">
          {c.photo && (
            <div className="mx-auto w-56 shrink-0 md:mx-0 md:w-72">
              <EditableImage page="a-propos" fieldKey="photo" variant="block" src={c.photo} alt={c.t_monica_schneider}
                className="aspect-square w-full rounded-full border-4 border-[color:var(--hh-accent)] object-cover object-top shadow-2xl" />
            </div>
          )}
          <div className="min-w-0 flex-1 basis-80">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-amber-300">{c.get('hero_badge')}</p>
            <h1 className="mb-4 text-4xl font-serif font-light leading-[1.1] text-white md:text-6xl">{c.get('page_title')}</h1>
            <p className="mb-8 max-w-xl text-lg leading-relaxed text-gray-300">{c.get('intro_text', undefined, { multiline: true })}</p>
            <Link href={safeHref(c.hero_cta_href, '/booking')} className="inline-flex rounded-full bg-[color:var(--hh-accent)] px-7 py-3 text-sm font-semibold text-white transition hover:opacity-90">
              {c.get('hero_cta')}
            </Link>
          </div>
        </div>
      </section>
    ),
    pratique: (
      <section className="bg-white py-20 md:py-28">
        <div className="mx-auto max-w-5xl px-6 md:px-10">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-800">{c.get('pratique_badge')}</p>
          <h2 className="mb-8 text-3xl font-serif font-light leading-tight text-stone-900 md:text-4xl">{c.get('pratique_title')}</h2>
          <div className="grid items-start gap-10 md:grid-cols-2">
            <div className="space-y-4 text-base leading-relaxed text-stone-600">
              <p>{c.get('pratique_p1')}</p>
              <p>{c.get('pratique_p2')}</p>
              <p>{c.get('pratique_p3')}</p>
              <p>{c.get('pratique_p4')}</p>
            </div>
            <div className="space-y-5">
              <div className="rounded-2xl bg-white p-7 shadow-md">
                <p className="mb-3 font-semibold text-stone-900">{c.get('pratique_list_title')}</p>
                <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-stone-600">
                  {lines(c.pratique_list).map((l, i) => <li key={i}>{l}</li>)}
                </ul>
              </div>
              <div className="rounded-2xl bg-[color:var(--hh-bg)] p-7">
                <p className="mb-2 font-semibold text-stone-900">{c.get('mentoring_label')}</p>
                <p className="text-sm leading-relaxed text-stone-600">{c.get('mentoring_text')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    ),
    vision: (
      <section className="bg-white pb-20 md:pb-28">
        <div className="mx-auto max-w-5xl px-6 md:px-10">
          <div className="rounded-3xl bg-[color:var(--hh-primary)] p-8 text-white md:p-12">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-white/80">{c.get('vision_badge')}</p>
            <p className="mb-5 text-2xl font-serif font-light italic leading-snug md:text-3xl">{c.get('vision_quote')}</p>
            <p className="text-base leading-relaxed text-white/90">{c.get('vision_text', undefined, { multiline: true })}</p>
          </div>
        </div>
      </section>
    ),
    formation: (
      <section className="bg-[color:var(--hh-bg)] py-20 md:py-28">
        <div className="mx-auto max-w-5xl px-6 md:px-10">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-800">{c.get('formation_badge')}</p>
          <h2 className="mb-8 text-3xl font-serif font-light text-stone-900 md:text-4xl">{c.get('formation_title')}</h2>
          <div className="mb-10 grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl bg-white p-7 shadow-sm"><p className="mb-2 font-semibold text-stone-900">{c.get('formation_coaching_label')}</p><p className="text-sm leading-relaxed text-stone-600">{c.get('formation_coaching_text')}</p></div>
            <div className="rounded-2xl bg-white p-7 shadow-sm"><p className="mb-2 font-semibold text-stone-900">{c.get('formation_philo_label')}</p><p className="text-sm leading-relaxed text-stone-600">{c.get('formation_philo_text')}</p></div>
          </div>
          <p className="mb-4 text-lg font-semibold text-stone-900">{c.get('memoire_title')}</p>
          <div className="mb-10 grid gap-4 md:grid-cols-2">
            {(['memoire_1', 'memoire_2'] as const).map((k, i) => (
              <div key={k} className="flex items-start gap-4 rounded-2xl bg-white p-6 shadow-sm">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[color:var(--hh-dark)] font-serif font-bold text-white">{i + 1}</span>
                <p className="text-sm leading-relaxed text-stone-600">{c.get(k, undefined, { multiline: true })}</p>
              </div>
            ))}
          </div>
          <p className="mb-4 max-w-3xl text-base leading-relaxed text-stone-700">{c.get('formation_text')}</p>
          <Link href={safeHref(c.formation_cta_href, '/happiness-design')} className="text-sm font-semibold text-[color:var(--hh-primary)] hover:underline">{c.get('formation_cta')}</Link>
        </div>
      </section>
    ),
    parcours: (
      <section className="bg-[color:var(--hh-dark)] py-20 text-white md:py-28">
        <div className="mx-auto max-w-5xl px-6 md:px-10">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-300">{c.get('parcours_badge')}</p>
          <h2 className="mb-8 text-3xl font-serif font-light leading-tight text-white md:text-4xl">{c.get('parcours_title')}</h2>
          <div className="mb-12 grid gap-8 text-base leading-relaxed text-white/90 md:grid-cols-2 md:gap-12">
            <div className="space-y-4">
              <p>{c.get('bio_p1', undefined, { multiline: true })}</p>
              <p>{c.get('bio_p2')}</p>
            </div>
            <div className="space-y-4">
              <p>{c.get('bio_p3')}</p>
              <p>{c.get('bio_p4', undefined, { multiline: true })}</p>
              <p>{c.get('bio_p5')}</p>
            </div>
          </div>
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {lines(c.timeline_items).map((row, i) => {
              const [year, ...rest] = row.split('|').map(x => x.trim())
              return (
                <li key={i} className="border-t-[3px] border-[color:var(--hh-accent)] pt-3">
                  <p className="mb-1 font-serif text-xl font-bold text-amber-200">{year}</p>
                  <p className="text-sm leading-relaxed text-white/90">{rest.map((r, j) => <span key={j} className="block">{r}</span>)}</p>
                </li>
              )
            })}
          </ol>
        </div>
      </section>
    ),
    clients: (
      <section className="bg-white py-16 md:py-20">
        <div className="mx-auto max-w-3xl px-6 text-center md:px-10">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-800">{c.get('clients_badge')}</p>
          <p className="text-2xl font-serif font-light leading-snug text-stone-900 md:text-3xl">{c.get('clients_quote')}</p>
        </div>
      </section>
    ),
    offres: (
      <section className="bg-white pb-20 pt-4 md:pb-28">
        <div className="mx-auto max-w-5xl px-6 md:px-10">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-800">{c.get('offres_badge')}</p>
          <h2 className="mb-8 text-3xl font-serif font-light text-stone-900 md:text-4xl">{c.get('offres_title')}</h2>
          <div className="grid gap-5 md:grid-cols-2">
            {([1, 2] as const).map(n => (
              <Link key={n} href={safeHref(c[`offre${n}_href`], n === 1 ? '/happiness-design' : '/entreprises')} className="block rounded-2xl bg-[color:var(--hh-dark)] p-7 text-white transition hover:opacity-95">
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-amber-200">{c.get(`offre${n}_label`)}</p>
                <p className="mb-2 text-2xl font-serif font-semibold">{c.get(`offre${n}_title`)}</p>
                <p className="text-sm leading-relaxed text-white/90">{c.get(`offre${n}_text`)}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    ),
    cta: (
      <section className="bg-[color:var(--hh-primary)] py-16 text-center">
        <div className="mx-auto max-w-2xl px-6">
          <h2 className="mb-3 text-2xl font-serif font-light text-white md:text-3xl">{c.get('footer_cta_title')}</h2>
          <p className="mb-6 text-white/90">{c.get('footer_cta_text')}</p>
          <Link href={safeHref(c.footer_cta_booking_href, '/booking')} className="inline-flex rounded-full bg-white px-7 py-3 text-sm font-semibold text-[color:var(--hh-primary)] transition hover:bg-amber-50">
            {c.get('footer_cta_booking')}
          </Link>
        </div>
      </section>
    ),
  }
  const customBlocks = parseBlocks(c.content?.['custom_sections'] ?? '')
  const sectionIds = resolveSections(
    [...PAGE_SECTIONS['a-propos'], ...customSectionDefs(customBlocks)],
    c.sections_layout,
  )

  return (
    <>
      <Header />
      <main className="pt-[72px]">
        {sectionIds.map(id => {
          if (isCustomSectionId(id)) {
            const b = customBlocks.find(x => customSectionId(x.id) === id);
            return b ? <CustomBlockView key={id} b={b} /> : null;
          }
          return <Fragment key={id}>{sections[id]}</Fragment>;
        })}
      </main>
      <Footer />
    </>
  )
}
