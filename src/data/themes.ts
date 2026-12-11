export type ThemeCategory = 'Classic' | 'Hindu Festival' | 'Muslim Festival' | 'Celebration';

export type FestivalMotif =
  | 'none'
  | 'diya'
  | 'mandala'
  | 'holi'
  | 'marigold'
  | 'peacock'
  | 'kite'
  | 'ramzan'
  | 'eid-fitr'
  | 'eid-adha'
  | 'milad'
  | 'lantern'
  | 'royal';

export interface WebsiteTheme {
  id: string;
  name: string;
  category: ThemeCategory;
  badge: string;
  greetingText: string;
  headerBg: string;
  headerSearchBg: string;
  accentColor: string;
  accentHoverBg: string;
  bannerBg: string;
  bannerBorder: string;
  bannerText: string;
  glowGradient: string;
  darkCardBg: string;
  motif: FestivalMotif;
  particleColors: [string, string, string];
}

export const WEBSITE_THEMES: WebsiteTheme[] = [
  {
    id: 'classic-crimson',
    name: 'Classic Arman Crimson',
    category: 'Classic',
    badge: 'Default Signature',
    greetingText: '',
    headerBg: '#C4122F',
    headerSearchBg: '#A50E27',
    accentColor: '#C4122F',
    accentHoverBg: '#A50E27',
    bannerBg: '#FFF8EB',
    bannerBorder: '#F3DFB8',
    bannerText: '#7C2D12',
    glowGradient: 'from-[#F59E0B]/20 via-[#C4122F]/12 to-transparent',
    darkCardBg: 'from-[#281A17] via-[#1E1B18] to-[#2B1715]',
    motif: 'none',
    particleColors: ['#C4122F', '#F59E0B', '#D97706'],
  },
  {
    id: 'diwali',
    name: 'Diwali (Deepavali)',
    category: 'Hindu Festival',
    badge: 'Hindu Festival',
    greetingText: 'Shubh Deepavali · Wishing Joy, Light & Ghar Jaisa Khana',
    headerBg: '#9A3412',
    headerSearchBg: '#7C2D12',
    accentColor: '#D97706',
    accentHoverBg: '#B45309',
    bannerBg: '#FFFBEB',
    bannerBorder: '#FDE68A',
    bannerText: '#92400E',
    glowGradient: 'from-[#F59E0B]/30 via-[#EA580C]/18 to-transparent',
    darkCardBg: 'from-[#3B180B] via-[#1E1B18] to-[#422006]',
    motif: 'diya',
    particleColors: ['#F59E0B', '#FBBF24', '#EA580C'],
  },
  {
    id: 'navratri',
    name: 'Navratri & Garba',
    category: 'Hindu Festival',
    badge: 'Hindu Festival',
    greetingText: 'Shubh Navratri · Special Family Dinner & Takeaway Open',
    headerBg: '#BE185D',
    headerSearchBg: '#9D174D',
    accentColor: '#DB2777',
    accentHoverBg: '#BE185D',
    bannerBg: '#FDF2F8',
    bannerBorder: '#FBCFE8',
    bannerText: '#9D174D',
    glowGradient: 'from-[#EC4899]/24 via-[#F59E0B]/16 to-transparent',
    darkCardBg: 'from-[#3B0D24] via-[#1E1B18] to-[#3B1E0E]',
    motif: 'mandala',
    particleColors: ['#EC4899', '#F59E0B', '#A855F7'],
  },
  {
    id: 'holi',
    name: 'Holi (Festival of Colors)',
    category: 'Hindu Festival',
    badge: 'Hindu Festival',
    greetingText: 'Happy Holi · Rang Barse with Fresh Home-Style Non-Veg',
    headerBg: '#A21CAF',
    headerSearchBg: '#86198F',
    accentColor: '#C026D3',
    accentHoverBg: '#A21CAF',
    bannerBg: '#FAF5FF',
    bannerBorder: '#E9D5FF',
    bannerText: '#6B21A8',
    glowGradient: 'from-[#EC4899]/22 via-[#10B981]/14 to-[#F59E0B]/16',
    darkCardBg: 'from-[#36103D] via-[#1E1B18] to-[#1E293B]',
    motif: 'holi',
    particleColors: ['#EC4899', '#22C55E', '#F59E0B'],
  },
  {
    id: 'ganesh-chaturthi',
    name: 'Ganesh Chaturthi',
    category: 'Hindu Festival',
    badge: 'Hindu Festival',
    greetingText: 'Ganpati Bappa Morya · Warm Wishes from Arman Chicken Point',
    headerBg: '#C2410C',
    headerSearchBg: '#9A3412',
    accentColor: '#EA580C',
    accentHoverBg: '#C2410C',
    bannerBg: '#FFF7ED',
    bannerBorder: '#FED7AA',
    bannerText: '#9A3412',
    glowGradient: 'from-[#FB923C]/26 via-[#F59E0B]/18 to-transparent',
    darkCardBg: 'from-[#431407] via-[#1E1B18] to-[#2E1A0F]',
    motif: 'marigold',
    particleColors: ['#FB923C', '#F59E0B', '#EF4444'],
  },
  {
    id: 'janmashtami',
    name: 'Janmashtami',
    category: 'Hindu Festival',
    badge: 'Hindu Festival',
    greetingText: 'Shubh Janmashtami · Celebrate With Your Loved Ones',
    headerBg: '#1D4ED8',
    headerSearchBg: '#1E40AF',
    accentColor: '#2563EB',
    accentHoverBg: '#1D4ED8',
    bannerBg: '#EFF6FF',
    bannerBorder: '#BFDBFE',
    bannerText: '#1E3A8A',
    glowGradient: 'from-[#3B82F6]/24 via-[#14B8A6]/18 to-[#F59E0B]/15',
    darkCardBg: 'from-[#172554] via-[#1E1B18] to-[#134E4A]',
    motif: 'peacock',
    particleColors: ['#3B82F6', '#14B8A6', '#FBBF24'],
  },
  {
    id: 'makar-sankranti',
    name: 'Makar Sankranti / Uttarayan',
    category: 'Hindu Festival',
    badge: 'Hindu Festival',
    greetingText: 'Happy Uttarayan · Hot Mutton, Chicken & Bajra Rotla Specials',
    headerBg: '#0369A1',
    headerSearchBg: '#075985',
    accentColor: '#0284C7',
    accentHoverBg: '#0369A1',
    bannerBg: '#F0F9FF',
    bannerBorder: '#BAE6FD',
    bannerText: '#0C4A6E',
    glowGradient: 'from-[#38BDF8]/24 via-[#F59E0B]/16 to-transparent',
    darkCardBg: 'from-[#0C4A6E] via-[#1E1B18] to-[#292524]',
    motif: 'kite',
    particleColors: ['#0EA5E9', '#F59E0B', '#EF4444'],
  },
  {
    id: 'ramzan',
    name: 'Ramzan (Ramadan Kareem)',
    category: 'Muslim Festival',
    badge: 'Muslim Festival',
    greetingText: 'Ramzan Mubarak · Fresh Iftar & Family Dinner Served Daily',
    headerBg: '#065F46',
    headerSearchBg: '#064E3B',
    accentColor: '#059669',
    accentHoverBg: '#047857',
    bannerBg: '#ECFDF5',
    bannerBorder: '#A7F3D0',
    bannerText: '#065F46',
    glowGradient: 'from-[#10B981]/24 via-[#F59E0B]/18 to-transparent',
    darkCardBg: 'from-[#064E3B] via-[#1E1B18] to-[#1C1917]',
    motif: 'ramzan',
    particleColors: ['#FBBF24', '#10B981', '#FDE68A'],
  },
  {
    id: 'eid-ul-fitr',
    name: 'Eid-ul-Fitr (Eid Mubarak)',
    category: 'Muslim Festival',
    badge: 'Muslim Festival',
    greetingText: 'Eid Mubarak · Celebrate Meethi Eid With Royal Biryani & Mutton',
    headerBg: '#0F766E',
    headerSearchBg: '#115E59',
    accentColor: '#0D9488',
    accentHoverBg: '#0F766E',
    bannerBg: '#F0FDFA',
    bannerBorder: '#99F6E4',
    bannerText: '#115E59',
    glowGradient: 'from-[#14B8A6]/24 via-[#FBBF24]/20 to-transparent',
    darkCardBg: 'from-[#134E4A] via-[#1E1B18] to-[#292014]',
    motif: 'eid-fitr',
    particleColors: ['#FBBF24', '#14B8A6', '#F59E0B'],
  },
  {
    id: 'eid-ul-adha',
    name: 'Eid-ul-Adha (Bakra Eid)',
    category: 'Muslim Festival',
    badge: 'Muslim Festival',
    greetingText: 'Eid-ul-Adha Mubarak · Authentic Home-Made Mutton & Specials',
    headerBg: '#14532D',
    headerSearchBg: '#052E16',
    accentColor: '#15803D',
    accentHoverBg: '#166534',
    bannerBg: '#F0FDF4',
    bannerBorder: '#BBF7D0',
    bannerText: '#14532D',
    glowGradient: 'from-[#22C55E]/22 via-[#D97706]/20 to-transparent',
    darkCardBg: 'from-[#14532D] via-[#1E1B18] to-[#2E2212]',
    motif: 'eid-adha',
    particleColors: ['#F59E0B', '#22C55E', '#FDE047'],
  },
  {
    id: 'eid-milad',
    name: 'Eid-e-Milad-un-Nabi',
    category: 'Muslim Festival',
    badge: 'Muslim Festival',
    greetingText: 'Eid-e-Milad Mubarak · Peace, Blessings & Warm Hospitality',
    headerBg: '#15803D',
    headerSearchBg: '#166534',
    accentColor: '#16A34A',
    accentHoverBg: '#15803D',
    bannerBg: '#F0FDF4',
    bannerBorder: '#BBF7D0',
    bannerText: '#166534',
    glowGradient: 'from-[#22C55E]/22 via-[#EAB308]/16 to-transparent',
    darkCardBg: 'from-[#166534] via-[#1E1B18] to-[#1F2937]',
    motif: 'milad',
    particleColors: ['#4ADE80', '#FACC15', '#FDE68A'],
  },
  {
    id: 'shab-e-barat',
    name: 'Shab-e-Barat / Noor Night',
    category: 'Muslim Festival',
    badge: 'Muslim Festival',
    greetingText: 'Blessed Night · Warm Wishes from Arman Chicken Point Sihor',
    headerBg: '#1E293B',
    headerSearchBg: '#0F172A',
    accentColor: '#334155',
    accentHoverBg: '#1E293B',
    bannerBg: '#F8FAFC',
    bannerBorder: '#CBD5E1',
    bannerText: '#1E293B',
    glowGradient: 'from-[#FBBF24]/24 via-[#64748B]/16 to-transparent',
    darkCardBg: 'from-[#0F172A] via-[#1E1B18] to-[#1E293B]',
    motif: 'lantern',
    particleColors: ['#FBBF24', '#E2E8F0', '#F59E0B'],
  },
  {
    id: 'wedding-royal',
    name: 'Royal Shaadi & Party Feast',
    category: 'Celebration',
    badge: 'Celebration',
    greetingText: 'Bulk Party, Wedding & Family Catering Orders Open',
    headerBg: '#881337',
    headerSearchBg: '#4C0519',
    accentColor: '#9F1239',
    accentHoverBg: '#881337',
    bannerBg: '#FFF1F2',
    bannerBorder: '#FECDD3',
    bannerText: '#881337',
    glowGradient: 'from-[#F43F5E]/22 via-[#F59E0B]/20 to-transparent',
    darkCardBg: 'from-[#4C0519] via-[#1E1B18] to-[#3B2608]',
    motif: 'royal',
    particleColors: ['#F59E0B', '#FB7185', '#FDE68A'],
  },
];

export function getWebsiteThemeById(themeId?: string): WebsiteTheme {
  return WEBSITE_THEMES.find((t) => t.id === themeId) || WEBSITE_THEMES[0];
}
