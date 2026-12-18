import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { CustomBlockView } from '@/components/CustomSections'
import type { CustomPage } from '@/lib/custom-pages'

/**
 * Affichage d'une page libre du CMS (adresse /p/<slug>, ou accueil en mode vitrine).
 * Si la page commence par un bloc « Ouverture », c'est lui qui fait office de bandeau : le titre générique n'est pas affiché.
 */
export default function CustomPageView({ page }: { page: CustomPage }) {
  const ownHero = page.blocks[0]?.type === 'ouverture'
  return (
    <>
      <Header />
      <main className="pt-[72px]">
        {!ownHero && (
          <section className="bg-[color:var(--hh-bg)] px-6 py-20 text-center md:px-10 md:py-24">
            <h1 className="mx-auto max-w-3xl font-serif text-3xl font-light text-stone-900 md:text-5xl">{page.title}</h1>
            {page.intro && (
              <p className="mx-auto mt-6 max-w-2xl whitespace-pre-line text-base leading-relaxed text-stone-600 md:text-lg">
                {page.intro}
              </p>
            )}
          </section>
        )}
        {page.blocks.map(b => (
          <CustomBlockView key={b.id} b={b} />
        ))}
      </main>
      <Footer />
    </>
  )
}
