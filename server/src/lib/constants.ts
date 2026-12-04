/**
 * Zentrale Wertelisten. BEWUSST als Text-Felder mit Validierung statt Payload-`select`:
 * Postgres-Enums werden vom Schema-Push nicht erweitert (Hofhelden-Vorfall 2026-06-23).
 * Neue Werte hier ergänzen genügt – keine DB-Migration nötig.
 */
export const TONES = ['kind', 'jugend', 'erwachsen'] as const
export type Tone = (typeof TONES)[number]

export const OCCASIONS = [
  'weihnachten',
  'nikolaus',
  'geburtstag',
  'ostern',
  'einschulung',
  'hochzeit',
  'sonstiges',
] as const
export type Occasion = (typeof OCCASIONS)[number]

export const WISH_KINDS = ['wunsch', 'vorschlag'] as const
export type WishKind = (typeof WISH_KINDS)[number]

export const RESERVATION_STATES = ['reserviert', 'gekauft'] as const
export type ReservationState = (typeof RESERVATION_STATES)[number]

export const CIRCLE_ROLES = ['admin', 'mitglied'] as const
export type CircleRole = (typeof CIRCLE_ROLES)[number]

export const LIST_STATES = ['aktiv', 'archiviert'] as const

/** Validator für Text-Felder mit fester Werteliste. */
export const oneOf =
  (values: readonly string[]) =>
  (value: unknown): true | string =>
    value == null || value === '' || values.includes(String(value)) ? true : `Erlaubt: ${values.join(', ')}`

/** Platzhalter-Domain für Kinderprofile – es wird KEINE echte E-Mail eines Kindes gespeichert. */
export const CHILD_EMAIL_DOMAIN = 'kinder.wunschzettel.invalid'
