'use client';
import { useState, useEffect } from 'react';

import { DEFAULT_NAV, type NavItem } from '@/lib/default-nav';

export { DEFAULT_NAV };
export type { NavItem };

/** Évènement envoyé par l'éditeur de menu après un enregistrement : l'en-tête recharge le menu aussitôt. */
export const NAV_UPDATED_EVENT = 'hh-nav-updated';

export function useCmsNavigation(): { nav: NavItem[]; loading: boolean } {
  const [nav, setNav] = useState<NavItem[]>(DEFAULT_NAV);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = (fresh: boolean) => {
      fetch('/api/cms/navigation', fresh ? { cache: 'no-store' } : undefined)
        .then(r => r.ok ? r.json() : { nav: null })
        .then(({ nav: items }) => {
          if (alive && items && Array.isArray(items) && items.length > 0) setNav(items);
        })
        .catch(() => {})
        .finally(() => { if (alive) setLoading(false); });
    };
    load(false);
    const onUpdated = () => load(true);
    window.addEventListener(NAV_UPDATED_EVENT, onUpdated);
    return () => { alive = false; window.removeEventListener(NAV_UPDATED_EVENT, onUpdated); };
  }, []);

  return { nav, loading };
}
