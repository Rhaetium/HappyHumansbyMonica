import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/AuthProvider';
import CookieConsentBanner from '@/components/CookieConsentBanner';
import DynamicFavicon from '@/components/DynamicFavicon';
import MaintenanceGate from '@/components/MaintenanceGate';
import { InlineEditProvider } from '@/contexts/InlineEditContext';
import InlineEditor from '@/components/InlineEditor';
import { getKvSettings } from '@/lib/cms-settings-server';
import { DEFAULT_CONTACT_EMAIL } from '@/lib/site-contact';
import { DEFAULT_PROFILES } from '@/lib/site-social';
import {
  DEFAULT_PERSON_JOB_TITLE,
  DEFAULT_PERSON_NAME,
  DEFAULT_SEO_KEYWORDS,
  DEFAULT_SITE_DESCRIPTION,
  DEFAULT_SITE_TITLE,
  parseKeywords,
  languageNames,
  parseLanguages,
} from '@/lib/site-seo';
import { extractVerificationToken } from '@/lib/search-console';
import { SITE_URL } from '@/lib/site-url';
import { resolveFromEnvironment } from '@/lib/analytics-ids';
import SearchableAnalytics from '@/components/SearchableAnalytics';
import { DEFAULT_SEARCHABLE_TOKEN } from '@/lib/searchable-analytics';
import { uiStyleAttributes } from '@/lib/ui-style';
import { heroVeilValue } from '@/lib/hero-photo';
import { buildThemeCSS, customFontsHref, resolveTheme, googleFontsHref } from '@/lib/themes';
import { buildTypographyCSS, resolveTypography } from '@/lib/typography';
import DuotoneFilter from '@/components/DuotoneFilter';
import GoogleTagManager from '@/components/GoogleTagManager';
import CmsServerContent from '@/components/CmsServerContent';
import { SITE_DEFAULTS } from '@/lib/cms-defaults/site';
import { FOOTER_DEFAULTS } from '@/lib/cms-defaults/footer';
import { FIL_ARIANE_DEFAULTS } from '@/lib/cms-defaults/fil-ariane';


// Couleur de la barre du navigateur sur mobile : la couleur principale du thème choisi dans le CMS (Paramètres → Thème & Couleurs).
// Valeur de secours (preset par défaut) si la base est indisponible.
export async function generateViewport(): Promise<Viewport> {
  const kv = await getKvSettings();
  const { tokens } = resolveTheme(kv.theme_preset, { primary: kv.theme_primary });
  return { themeColor: tokens.primary };
}

const DEFAULT_TITLE = DEFAULT_SITE_TITLE;
const DEFAULT_DESCRIPTION = DEFAULT_SITE_DESCRIPTION;

// SEO global piloté par le CMS (Paramètres → SEO global), avec fallback
export async function generateMetadata(): Promise<Metadata> {
  const kv = await getKvSettings();
  const seoTitle = kv.seo_title || DEFAULT_TITLE;
  const seoDescription = kv.seo_description || DEFAULT_DESCRIPTION;
  // JPG : Facebook, LinkedIn, WhatsApp et X n'affichent pas les images SVG
  const ogImage = kv.og_image || '/og-happy-humans.jpg';
  const personName = kv.geo_person_name || DEFAULT_PERSON_NAME;
  const keywords = parseKeywords(kv.seo_keywords);
  // Nom de la marque : Paramètres → Identité (site_name) ; « Happy Humans » n'est qu'un repli
  const brandName = kv.site_name || 'Happy Humans';
  // Google Search Console : Monica colle la balise fournie par Google, on n'en garde que le jeton.
  const googleVerification = extractVerificationToken(kv.gsc_verification);

  return {
    ...baseMetadata,
    title: {
      default: seoTitle,
      template: `%s | ${brandName}`,
    },
    publisher: brandName,
    description: seoDescription,
    keywords,
    authors: [{ name: personName, url: SITE_URL }],
    creator: personName,
    ...(googleVerification ? { verification: { google: googleVerification } } : {}),
    openGraph: {
      ...baseMetadata.openGraph,
      siteName: brandName,
      title: seoTitle,
      description: seoDescription,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: seoTitle,
        },
      ],
    },
    twitter: {
      ...baseMetadata.twitter,
      title: seoTitle,
      description: seoDescription,
      images: [ogImage],
    },
  };
}

const baseMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: '%s | Happy Humans',
  },
  description: DEFAULT_DESCRIPTION,
  keywords: DEFAULT_SEO_KEYWORDS,
  authors: [{ name: DEFAULT_PERSON_NAME, url: SITE_URL }],
  creator: DEFAULT_PERSON_NAME,
  publisher: 'Happy Humans',
  icons: {
    icon: [
      { url: '/og-images/og-default.svg' },
      { url: '/favicon.ico' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
    other: [
      { rel: 'android-chrome-192x192', url: '/android-chrome-192x192.png' },
      { rel: 'android-chrome-512x512', url: '/android-chrome-512x512.png' },
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    url: SITE_URL,
    siteName: 'Happy Humans',
    title: 'Happy Humans — Monica Schneider',
    description:
      "Accompagnement individuel et collectif pour managers, dirigeants et entreprises en quête d'alignement, de clarté et de transformation durable.",
    images: [
      {
        url: '/og-happy-humans.jpg',
        width: 1200,
        height: 630,
        alt: 'Happy Humans - coaching et transformation avec Monica Schneider',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Happy Humans | Coaching & transformation avec Monica Schneider',
    description:
      'Executive coaching, philosophical counselling et accompagnement des entreprises avec Monica Schneider.',
    images: ['/og-happy-humans.jpg'],
  },
};

// Schemas JSON-LD — enrichis par les réglages Géo du CMS (Paramètres → Géo & Business)
function buildSchemas(kv: Record<string, string>) {
  const businessName = kv.geo_business_name || 'Happy Humans - Monica Schneider';
  const siteName = kv.site_name || 'Happy Humans';
  const locale = kv.geo_default_locale || 'fr-FR';
  const address = kv.geo_address || 'Paris, France';
  const [locality, country] = address.split(',').map(s => s.trim());
  const geo = kv.geo_lat && kv.geo_lng
    ? { '@type': 'GeoCoordinates', latitude: kv.geo_lat, longitude: kv.geo_lng }
    : undefined;
  const languages = parseLanguages(kv.geo_languages);
  const areaServed = (kv.geo_service_area || 'Paris, France, Europe')
    .split(',').map(s => s.trim()).filter(Boolean);

  // Profils publics : réglés dans ⚙️ Paramètres → Réseaux sociaux (jamais écrits en dur ici).
  const profiles = [kv.linkedin_url, kv.instagram_url, kv.facebook_url, kv.personal_site_url].filter(
    (url): url is string => Boolean(url && url.trim()),
  );

  // Identifiants stables : relient entre eux le site, l'entreprise et la personne (les IA comprennent
  // que « Monica Schneider » et « Happy Humans » désignent la même activité).
  const orgId = `${SITE_URL}/#organization`;
  const personId = `${SITE_URL}/#person`;

  const schemaWebSite = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    publisher: { '@id': orgId },
    name: siteName,
    alternateName: businessName,
    url: SITE_URL,
    description: kv.seo_description || 'Plateforme de coaching et de transformation portée par Monica Schneider.',
    inLanguage: locale,
  };

  const schemaOrganization = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': orgId,
    founder: { '@id': personId },
    name: businessName,
    url: SITE_URL,
    // PNG : Google n'accepte pas le SVG comme logo d'organisation
    logo: `${SITE_URL}/logo-happy-humans.png`,
    image: `${SITE_URL}/og-happy-humans.jpg`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: locality || 'Paris',
      addressCountry: country || 'France',
    },
    ...(geo ? { geo } : {}),
    areaServed,
    ...(kv.geo_price_range ? { priceRange: kv.geo_price_range } : {}),
    sameAs: profiles.length ? profiles : DEFAULT_PROFILES,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      // adresse réglée dans ⚙️ Paramètres → Général, repli si elle n'est pas encore enregistrée
      email: kv.contact_email || DEFAULT_CONTACT_EMAIL,
      availableLanguage: languageNames(languages),
    },
  };

  const schemaPerson = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': personId,
    name: kv.geo_person_name || DEFAULT_PERSON_NAME,
    jobTitle: kv.geo_person_job_title || DEFAULT_PERSON_JOB_TITLE,
    url: SITE_URL,
    image: `${SITE_URL}/og-happy-humans.jpg`,
    ...(locality ? { workLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: locality } } } : {}),
    sameAs: profiles.length ? profiles : DEFAULT_PROFILES,
    knowsLanguage: languages,
    worksFor: { '@id': orgId },
  };

  return { schemaWebSite, schemaOrganization, schemaPerson };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const kv = await getKvSettings();
  const { schemaWebSite, schemaOrganization, schemaPerson } = buildSchemas(kv);
  // Mesure d'audience : identifiants réglés dans l'admin, sinon Vercel, sinon ceux d'origine
  const analyticsIds = resolveFromEnvironment(kv, process.env);
  // Thème SSR : preset + surcharges publiés, injectés dans <head> (zéro flash).
  // Sans Supabase : repli sur le preset par défaut (forest).
  const typo = resolveTypography(kv);
  const { id: themeId, tokens: themeTokens } = resolveTheme(kv.theme_preset, {
    primary: kv.theme_primary, dark: kv.theme_dark, light: kv.theme_light,
    accent: kv.theme_accent, bg: kv.theme_bg, bgCard: kv.theme_bg_card, text: kv.theme_text,
    fontHeading: typo.settings.fontHeading, fontBody: typo.settings.fontBody,
  });
  const customFonts = customFontsHref([typo.settings.fontHeading, typo.settings.fontBody]);
  return (
    <html lang="fr" data-theme={themeId} data-hero={kv.hero_style === 'dark' ? 'dark' : 'light'} style={{ '--hh-hero-veil': heroVeilValue(kv.hero_veil) } as React.CSSProperties} {...uiStyleAttributes(kv)}>
      <head>
        <style id="hh-theme-ssr" dangerouslySetInnerHTML={{ __html: buildThemeCSS(themeTokens) + '\n' + buildTypographyCSS(typo.settings) }} />
        <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 44 44'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0%25' y1='0%25' x2='100%25' y2='100%25'%3E%3Cstop offset='0%25' stop-color='%232d5f54'/%3E%3Cstop offset='100%25' stop-color='%233d7a72'/%3E%3C/linearGradient%3E%3C/defs%3E%3Ccircle cx='22' cy='22' r='20' fill='url(%23g)'/%3E%3Cg stroke='white' stroke-width='1.5' fill='none' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='11' y='13' width='22' height='20' rx='3'/%3E%3Cline x1='11' y1='19' x2='33' y2='19'/%3E%3Cline x1='16' y1='9' x2='16' y2='15'/%3E%3Cline x1='28' y1='9' x2='28' y2='15'/%3E%3Cpath d='M17 26L20 29L27 22' stroke-width='2'/%3E%3C/g%3E%3C/svg%3E" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="preconnect" href="https://images.unsplash.com" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Polices Google : feuille chargée sans bloquer l'affichage (media="print" puis "all" une fois reçue).
            Le texte s'affiche tout de suite avec la police de secours (display=swap), puis bascule. Sans JavaScript, <noscript> la charge normalement. */}
        <link href={googleFontsHref(themeTokens)} rel="stylesheet" media="print" data-hh-fonts="" suppressHydrationWarning />
        {customFonts && <link href={customFonts} rel="stylesheet" media="print" data-hh-fonts="" suppressHydrationWarning />}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){document.querySelectorAll('link[data-hh-fonts]').forEach(function(l){function a(){l.media='all'}if(l.sheet){a()}else{l.addEventListener('load',a);setTimeout(a,3000)}})})()",
          }}
        />
        <noscript>
          <link href={googleFontsHref(themeTokens)} rel="stylesheet" />
        </noscript>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaWebSite) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaOrganization) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaPerson) }}
        />
      </head>
      <body>
        <DuotoneFilter />
        <MaintenanceGate>
          <InlineEditProvider>
            <AuthProvider>
              <DynamicFavicon />
              {/* Textes partagés (bandeau cookies, pied de page, fil d'Ariane) lus sur le serveur : présents dans le HTML */}
              <CmsServerContent pages={{ site: SITE_DEFAULTS, footer: FOOTER_DEFAULTS, 'fil-ariane': FIL_ARIANE_DEFAULTS }}>
                {children}
                <CookieConsentBanner />
              </CmsServerContent>
              <InlineEditor />
              <GoogleTagManager gtmId={analyticsIds.gtm} gaId={analyticsIds.ga} />
              <SearchableAnalytics token={kv.searchable_site_token ?? DEFAULT_SEARCHABLE_TOKEN} siteUrl={SITE_URL} />
            </AuthProvider>
          </InlineEditProvider>
        </MaintenanceGate>
      </body>
    </html>
  );
}
