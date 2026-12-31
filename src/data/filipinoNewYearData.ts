export type DialectKey = 'Tagalog' | 'Taglish' | 'English' | 'Bisaya' | 'Ilocano';
export type DialectFilter = 'All' | DialectKey;
export type CardThemeId = 'midnight-parol' | 'capiz-ivory' | 'fiesta-crimson' | 'banaue-gold';
export type MotifId = 'parol' | 'fruits' | 'polka' | 'fireworks';

export interface GreetingPreset {
  id: string;
  dialect: DialectKey;
  salutation: string;
  headline: string;
  message: string;
}

export interface CardTheme {
  id: CardThemeId;
  name: string;
  subtitle: string;
  surfaceBg: string;
  innerBorder: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  motifColor: string;
  badgeText: string;
}

export interface LuckyMotif {
  id: MotifId;
  label: string;
  tagalogNote: string;
}

export interface RoundFruit {
  id: string;
  filipino: string;
  english: string;
  symbolism: string;
}

export interface CulturalTradition {
  id: string;
  number: string;
  title: string;
  filipinoTerm: string;
  summary: string;
  detail: string;
}

export interface WishItem {
  id: string;
  recipient: string;
  sender: string;
  location: string;
  dialect: DialectKey;
  message: string;
  cheers: number;
  cheeredByMe: boolean;
  createdAt: string;
}

export const GENERATED_IMAGES = {
  heroManila: '/src/assets/images/hero_manila_new_year_1798704636266.jpg',
  mediaNoche: '/src/assets/images/media_noche_feast_1798704636373.jpg',
  roundFruits: '/src/assets/images/twelve_round_fruits_1798704637656.jpg',
  capizParol: '/src/assets/images/capiz_parol_lantern_1798704636352.jpg',
} as const;

export const DIALECTS: DialectKey[] = ['Tagalog', 'Taglish', 'English', 'Bisaya', 'Ilocano'];

export const DIALECT_LABELS: Record<
  DialectKey,
  { recipientPrefix: string; signOffPrefix: string }
> = {
  Tagalog: { recipientPrefix: 'Para kay', signOffPrefix: 'Nagmamahal' },
  Taglish: { recipientPrefix: 'Para kay', signOffPrefix: 'Nagmamahal' },
  English: { recipientPrefix: 'For', signOffPrefix: 'With love' },
  Bisaya: { recipientPrefix: 'Alang kang', signOffPrefix: 'Nagmahal' },
  Ilocano: { recipientPrefix: 'Para ken', signOffPrefix: 'Siaayat' },
};

export const GREETING_PRESETS: Record<DialectKey, GreetingPreset[]> = {
  Tagalog: [
    {
      id: 'tl-1',
      dialect: 'Tagalog',
      salutation: 'Manigong Bagong Taon',
      headline: 'Masagana at Mapayapang Bagong Taon',
      message:
        'Nawa ay mapuno ng biyaya, magandang kalusugan, at walang hanggang pagmamahalan ang inyong tahanan sa pagpasok ng bagong taon.',
    },
    {
      id: 'tl-2',
      dialect: 'Tagalog',
      salutation: 'Maligayang Bagong Taon',
      headline: 'Bagong Simula, Bagong Pag-asa',
      message:
        'Salamat sa lahat ng tawanan at alaala nitong nakaraang taon. Sabay-sabay nating salubungin ang mas maliwanag at masayang bukas.',
    },
  ],
  Taglish: [
    {
      id: 'tg-1',
      dialect: 'Taglish',
      salutation: 'Happy New Year, Kapamilya',
      headline: 'Manigong Bagong Taon sa Inyong Lahat',
      message:
        'Wishing you a year full of good health, overflowing blessings, at maraming masayang kwentuhan around the dinner table. Ingat palagi!',
    },
    {
      id: 'tg-2',
      dialect: 'Taglish',
      salutation: 'Cheers to a Brighter Year',
      headline: 'More Blessings & Good Vibes Ahead',
      message:
        'Kahit malayo o malapit, laging kasama kayo sa aming dasal at Media Noche toast. May every dream you worked hard for bloom this year.',
    },
  ],
  English: [
    {
      id: 'en-1',
      dialect: 'English',
      salutation: 'Warmest New Year Wishes',
      headline: 'Peace, Abundance, and Joy to Your Home',
      message:
        'May the warmth of family, the sweetness of shared meals, and the light of fresh beginnings fill every single month of the coming year.',
    },
    {
      id: 'en-2',
      dialect: 'English',
      salutation: 'Happy New Year',
      headline: 'Wishing You Twelve Months of Prosperity',
      message:
        'Grateful for your kindness and companionship through every season. Here is to good health, joyful reunions, and new milestones ahead.',
    },
  ],
  Bisaya: [
    {
      id: 'ceb-1',
      dialect: 'Bisaya',
      salutation: 'Malipayong Bag-ong Tuig',
      headline: 'Mauswagong Bag-ong Tuig Kaninyong Tanan',
      message:
        'Hinaut nga puno sa grasya, maayong panglawas, ug kalipay ang inyong pamilya karong bag-ong tuig. Amping kanunay!',
    },
    {
      id: 'ceb-2',
      dialect: 'Bisaya',
      salutation: 'Bulahang Bag-ong Tuig',
      headline: 'Daghang Panalangin ug Kalinaw',
      message:
        'Daghang salamat sa panaghigalaay ug pag-uban sa niaging tuig. Magpadayon unta ang kalampusan ug katawa sa atong kinabuhi.',
    },
  ],
  Ilocano: [
    {
      id: 'ilo-1',
      dialect: 'Ilocano',
      salutation: 'Naragsak a Baro a Tawen',
      headline: 'Naimbag ken Narang-ay a Baro a Tawen',
      message:
        'Sapay koma ta napno iti bendision, nasayaat a salun-at, ken kappia ti pagtaenganyo iti daytoy a baro a tawen.',
    },
    {
      id: 'ilo-2',
      dialect: 'Ilocano',
      salutation: 'Naimbag a Baro a Tawen',
      headline: 'Agyaman iti Napalabas, Naragsak a Masakbayan',
      message:
        'Agyamanak unay iti ayat ken suportayo. Sapay koma ta adu pay a ragsak ken balligi ti umay kadatayo amin.',
    },
  ],
};

export const CARD_THEMES: CardTheme[] = [
  {
    id: 'midnight-parol',
    name: 'Midnight Parol',
    subtitle: 'Deep indigo sky & warm capiz gold',
    surfaceBg: '#141929',
    innerBorder: '#E5B14B',
    textPrimary: '#F7F1E4',
    textSecondary: '#C8C0B0',
    accent: '#E5B14B',
    motifColor: '#E5B14B',
    badgeText: 'Manila Midnight Edition',
  },
  {
    id: 'capiz-ivory',
    name: 'Capiz Ivory',
    subtitle: 'Heirloom parchment & antique vermilion',
    surfaceBg: '#F6F0E4',
    innerBorder: '#B93824',
    textPrimary: '#1D1916',
    textSecondary: '#585048',
    accent: '#B93824',
    motifColor: '#C28B2A',
    badgeText: 'Capiz Heritage Paper',
  },
  {
    id: 'fiesta-crimson',
    name: 'Fiesta Crimson',
    subtitle: 'Festive kundiman red & burnished brass',
    surfaceBg: '#5C1816',
    innerBorder: '#F0C56A',
    textPrimary: '#FDF7EC',
    textSecondary: '#E7CFC2',
    accent: '#F0C56A',
    motifColor: '#F0C56A',
    badgeText: 'Bisperas Fiesta Print',
  },
  {
    id: 'banaue-gold',
    name: 'Harvest Gold',
    subtitle: 'Deep narra espresso & golden harvest',
    surfaceBg: '#231A14',
    innerBorder: '#DBA243',
    textPrimary: '#F9F3E8',
    textSecondary: '#CEBEA8',
    accent: '#DBA243',
    motifColor: '#DBA243',
    badgeText: 'Media Noche Keepsake',
  },
];

export const LUCKY_MOTIFS: LuckyMotif[] = [
  { id: 'parol', label: 'Capiz Parol', tagalogNote: 'Guiding light for the home' },
  { id: 'fruits', label: '12 Round Fruits', tagalogNote: 'Twelve months of abundance' },
  { id: 'polka', label: 'Polka Dots', tagalogNote: 'Prosperity and good fortune' },
  { id: 'fireworks', label: 'Salubong Sparks', tagalogNote: 'Joyful midnight welcome' },
];

export const TWELVE_ROUND_FRUITS: RoundFruit[] = [
  { id: 'ubas', filipino: 'Ubas', english: 'Grapes', symbolism: 'Abundance and sweet family unity' },
  { id: 'mansanas', filipino: 'Mansanas', english: 'Red Apple', symbolism: 'Harmony and peace at home' },
  { id: 'dalandan', filipino: 'Dalandan', english: 'Sweet Orange', symbolism: 'Golden luck and bright fortune' },
  { id: 'pakwan', filipino: 'Pakwan', english: 'Watermelon', symbolism: 'Overflowing blessings and vitality' },
  { id: 'melon', filipino: 'Melon', english: 'Cantaloupe', symbolism: 'Warmth and lasting good health' },
  { id: 'suha', filipino: 'Suha', english: 'Pomelo', symbolism: 'Protection and family prosperity' },
  { id: 'peras', filipino: 'Peras', english: 'Pear', symbolism: 'Steady growth and endurance' },
  { id: 'chico', filipino: 'Chico', english: 'Sapodilla', symbolism: 'Sweet rewards for hard work' },
  { id: 'kiwi', filipino: 'Kiwi', english: 'Kiwi', symbolism: 'Fresh beginnings and renewal' },
  { id: 'longan', filipino: 'Longan', english: 'Longan', symbolism: 'Close-knit family ties' },
  { id: 'pinya', filipino: 'Pinya', english: 'Pineapple', symbolism: 'Welcoming wealth in the new year' },
  { id: 'bayabas', filipino: 'Bayabas', english: 'Guava', symbolism: 'Resilience and everyday gratitude' },
];

export const CULTURAL_TRADITIONS: CulturalTradition[] = [
  {
    id: 'media-noche',
    number: '01',
    title: 'Media Noche at Midnight',
    filipinoTerm: 'Salo-salo ng Pamilya',
    summary: 'Families gather before twelve for a table filled with pancit for long life, sticky kakanin to keep loved ones close, and festive lechon.',
    detail: 'Serving rice cakes like biko, tikoy, or bibingka symbolizes family bonds staying tightly woven throughout the coming year.',
  },
  {
    id: 'polka-coins',
    number: '02',
    title: 'Polka Dots & Jingling Coins',
    filipinoTerm: 'Bilog na Disenyo at Barya',
    summary: 'Circular patterns mirror coins and continuity. Wearing polka dots with crisp bills and coins in your pockets welcomes steady abundance.',
    detail: 'At the stroke of midnight, many shake coins in their pockets or roll them gently across the threshold for good fortune.',
  },
  {
    id: 'jump-doors',
    number: '03',
    title: 'Open Doors, Lights & Midnight Leap',
    filipinoTerm: 'Buksan ang Pinto at Tumalon',
    summary: 'Every window, cabinet, and light stays bright as midnight arrives so blessings flow freely—while kids leap high hoping to grow taller.',
    detail: 'Clearing debts and sweeping the house before December 31 ensures the household welcomes January 1 with calm and open space.',
  },
  {
    id: 'torotot',
    number: '04',
    title: 'Torotot, Pots & Joyful Noise',
    filipinoTerm: 'Ingay ng Salubong',
    summary: 'Colorful paper party horns, clanging pot lids, and karaoke chorus lines chase away last year’s worries and unite the whole barangay.',
    detail: 'Today, more Filipino neighborhoods choose safe torotot horns, community fireworks, and music so pets and elders can celebrate comfortably.',
  },
];

export const INITIAL_WISHES: WishItem[] = [
  {
    id: 'wish-1',
    recipient: 'Pamilya Reyes sa Laguna',
    sender: 'Ate Clarisse',
    location: 'Toronto, Canada',
    dialect: 'Taglish',
    message:
      'Manigong Bagong Taon, Ma at Pa! Video call tayo eksaktong alas-dose ng Manila time. Miss na miss ko na ang pancit at biko sa bahay.',
    cheers: 18,
    cheeredByMe: false,
    createdAt: 'Dec 31 · Manila',
  },
  {
    id: 'wish-2',
    recipient: 'Mga Higala sa Cebu',
    sender: 'Marco & Bea',
    location: 'Cebu City',
    dialect: 'Bisaya',
    message:
      'Malipayong Bag-ong Tuig kaninyong tanan! Hinaut nga puno sa katawa, maayong lawas, ug daghang grasya ang atong tibuok tuig.',
    cheers: 14,
    cheeredByMe: false,
    createdAt: 'Dec 31 · Cebu',
  },
  {
    id: 'wish-3',
    recipient: 'Lolo Ben & Lola Teresita',
    sender: 'Mga Apo sa Quezon City',
    location: 'Quezon City',
    dialect: 'Tagalog',
    message:
      'Salamat po sa walang sawang pagmamahal at pag-aalaga. Dalangin namin ang mas mahaba, malusog, at masayang buhay para sa inyong dalawa.',
    cheers: 24,
    cheeredByMe: false,
    createdAt: 'Dec 31 · Metro Manila',
  },
  {
    id: 'wish-4',
    recipient: 'Apo Lakay ken Pamilya',
    sender: 'Kuya Dennis',
    location: 'Baguio City',
    dialect: 'Ilocano',
    message:
      'Naragsak a Baro a Tawen kadakayo amin! Sapay koma ta kanayon ti kappia ken ragsak iti pagtaengantayo.',
    cheers: 11,
    cheeredByMe: false,
    createdAt: 'Dec 31 · Cordillera',
  },
  {
    id: 'wish-5',
    recipient: 'Friends & Coworkers Everywhere',
    sender: 'Nadia Tan',
    location: 'Makati',
    dialect: 'English',
    message:
      'May the year ahead bring gentle mornings, brave new chapters, and a full table shared with the people who make life feel like home.',
    cheers: 9,
    cheeredByMe: false,
    createdAt: 'Dec 31 · Makati',
  },
];
