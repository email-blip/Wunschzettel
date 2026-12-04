import type { Occasion } from './types'

/**
 * Designsystem „Nordpol-Postamt“: jeder Wunschzettel ist Post – Papier, Stempel, Siegellack.
 * Dunkle, stimmungsvolle Bühne (Nachthimmel) + warme Papierkarten davor.
 * Jeder Anlass bringt seine eigene Farbwelt mit; Struktur und Typografie bleiben gleich.
 */
export const fonts = {
  display: 'Baloo2_800ExtraBold',
  displayMedium: 'Baloo2_600SemiBold',
  body: 'AtkinsonHyperlegible_400Regular',
  bodyBold: 'AtkinsonHyperlegible_700Bold',
} as const

export const paper = {
  base: '#FBF3E4',
  raised: '#FFFAF0',
  line: '#E6D8BE',
  ink: '#2A211B',
  inkSoft: '#6B5D50',
  danger: '#B3261E',
  success: '#2E7D4F',
} as const

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const
export const radius = { sm: 10, md: 16, lg: 24, pill: 999 } as const

/** Mindest-Tippfläche (Kinder & Senioren): 52 pt statt der üblichen 44. */
export const TOUCH = 52

export type OccasionTheme = {
  key: Occasion
  label: string
  emoji: string
  /** Bühne: Verlauf von oben nach unten */
  sky: readonly [string, string, string]
  /** Text direkt auf der Bühne */
  onSky: string
  onSkySoft: string
  /** Hauptfarbe für Knöpfe / Siegel */
  accent: string
  onAccent: string
  /** Zweitfarbe (Folie, Sterne, Hervorhebung) */
  gold: string
  /** Was vom Himmel fällt */
  particles: readonly string[]
  /** Zeichen im Stempel */
  stamp: string
}

export const themes: Record<Occasion, OccasionTheme> = {
  weihnachten: {
    key: 'weihnachten',
    label: 'Weihnachten',
    emoji: '🎄',
    sky: ['#0B2622', '#123A31', '#1C5142'],
    onSky: '#FBF3E4',
    onSkySoft: '#B9D3C6',
    accent: '#C8302C',
    onAccent: '#FFFFFF',
    gold: '#E9B44C',
    particles: ['❄', '❅', '✦', '·'],
    stamp: '★',
  },
  nikolaus: {
    key: 'nikolaus',
    label: 'Nikolaus',
    emoji: '🎅',
    sky: ['#3A0D12', '#6B1620', '#8F2430'],
    onSky: '#FFF4E6',
    onSkySoft: '#EBC1BC',
    accent: '#E9B44C',
    onAccent: '#3A0D12',
    gold: '#FFD98A',
    particles: ['❄', '✦', '·'],
    stamp: '✦',
  },
  geburtstag: {
    key: 'geburtstag',
    label: 'Geburtstag',
    emoji: '🎂',
    sky: ['#1B1B4B', '#35308A', '#5A47B8'],
    onSky: '#FFF8EC',
    onSkySoft: '#C9C3F2',
    accent: '#FF6B4A',
    onAccent: '#FFFFFF',
    gold: '#FFD23F',
    particles: ['●', '▲', '■', '✦'],
    stamp: '♪',
  },
  ostern: {
    key: 'ostern',
    label: 'Ostern',
    emoji: '🐣',
    sky: ['#17463B', '#2C7A5B', '#7DBB7A'],
    onSky: '#FFFBEA',
    onSkySoft: '#D5ECC9',
    accent: '#F2A93B',
    onAccent: '#2A211B',
    gold: '#FFE08A',
    particles: ['✿', '❀', '·'],
    stamp: '✿',
  },
  einschulung: {
    key: 'einschulung',
    label: 'Einschulung',
    emoji: '🎒',
    sky: ['#0E3350', '#17557F', '#2C7FB0'],
    onSky: '#FFFBEA',
    onSkySoft: '#BFDDF0',
    accent: '#F25C3B',
    onAccent: '#FFFFFF',
    gold: '#FFD23F',
    particles: ['✎', '★', '·'],
    stamp: 'A',
  },
  hochzeit: {
    key: 'hochzeit',
    label: 'Hochzeit',
    emoji: '💍',
    sky: ['#2B2330', '#4A3B52', '#7A6480'],
    onSky: '#FFF7F0',
    onSkySoft: '#DCCCE0',
    accent: '#C99A5B',
    onAccent: '#2B2330',
    gold: '#F0D6A8',
    particles: ['♥', '✦', '·'],
    stamp: '♥',
  },
  sonstiges: {
    key: 'sonstiges',
    label: 'Einfach so',
    emoji: '🎁',
    sky: ['#12283A', '#1E4460', '#2F6A8C'],
    onSky: '#FBF3E4',
    onSkySoft: '#BCD3E3',
    accent: '#E0563A',
    onAccent: '#FFFFFF',
    gold: '#E9B44C',
    particles: ['✦', '·'],
    stamp: '✦',
  },
}

export const occasionOrder: Occasion[] = [
  'weihnachten',
  'geburtstag',
  'nikolaus',
  'ostern',
  'einschulung',
  'hochzeit',
  'sonstiges',
]

export const themeFor = (occasion?: string | null): OccasionTheme => themes[(occasion as Occasion) ?? 'weihnachten'] ?? themes.weihnachten

/** Standard-Bühne der App, solange kein Zettel den Ton angibt: richtet sich nach der Jahreszeit. */
export function seasonalOccasion(now = new Date()): Occasion {
  const m = now.getMonth() + 1
  const d = now.getDate()
  if (m === 12 && d <= 6) return 'nikolaus'
  if (m === 11 || m === 12) return 'weihnachten'
  if (m === 3 || m === 4) return 'ostern'
  return 'sonstiges'
}
