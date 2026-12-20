// Menu d'origine du site et forme d'un lien. Sans React : partagé par l'en-tête (client), l'API agent (serveur) et les tests.

export type NavItem = {
  id: string;
  href?: string;
  label: string;
  visible: boolean;
  position: number;
  isDropdown?: boolean;
  isCta?: boolean;
  icon?: string;
  dropdownItems?: NavItem[];
};

/** Menu d'origine du site : affiché tant qu'aucun menu n'a été enregistré dans le CMS (et point de départ de l'éditeur). */
export const DEFAULT_NAV: NavItem[] = [
  { id: '2', label: 'Coaching',      visible: true, position: 1,  isDropdown: true,
    dropdownItems: [
      { id: '2a', href: '/coaching',         label: 'Coaching individuel', visible: true, position: 1, icon: 'star' },
      { id: '2b', href: '/temoignages',      label: 'Témoignages',        visible: false, position: 2, icon: 'chat' },
      { id: '2c', href: '/sparring-partner', label: 'Sparring Partner',   visible: true, position: 3, icon: 'users' },
    ]},
  { id: '3', href: '/entreprises',    label: 'Entreprises',        visible: true, position: 2 },
  { id: '4', href: '/happiness-design',label: 'Happiness Design (V1/V2)',visible: true, position: 3 },
  { id: '5', href: '/relations',      label: 'Relations',          visible: true, position: 4 },
  { id: '1', href: '/a-propos',       label: 'Monica',             visible: true, position: 5 },
  { id: '6', href: '/contact',        label: 'Contact',            visible: true, position: 6 },
  { id: '7', href: '/booking',        label: 'Réserver une séance',visible: true, position: 7, isCta: true },
];
