export type Id = number | string

export type Tone = 'kind' | 'jugend' | 'erwachsen'

export type Occasion = 'weihnachten' | 'nikolaus' | 'geburtstag' | 'ostern' | 'einschulung' | 'hochzeit' | 'sonstiges'

export type User = {
  id: Id
  name: string
  email?: string
  tone: Tone
  avatarKey?: string | null
  geburtstag?: string | null
  istKind?: boolean
  managedBy?: Id | User | null
}

export type Circle = {
  id: Id
  name: string
  emoji?: string | null
  owner?: Id | User | null
  inviteCode?: string
}

export type Membership = {
  id: Id
  circle: Id | Circle
  user: Id | User
  role: 'admin' | 'mitglied'
}

export type Media = {
  id: Id
  url?: string | null
  alt?: string | null
  sizes?: { thumb?: { url?: string | null } }
}

export type WishLink = { id?: string; url: string; label?: string | null; shop?: string | null; image?: string | null }

export type Wishlist = {
  id: Id
  title: string
  owner: Id | User
  occasion: Occasion
  eventDate?: string | null
  circles?: (Id | Circle)[]
  note?: string | null
  status: 'aktiv' | 'archiviert'
}

export type Wish = {
  id: Id
  wishlist: Id | Wishlist
  title: string
  description?: string | null
  photos?: (Id | Media)[] | null
  links?: WishLink[] | null
  store?: string | null
  price?: number | null
  priority?: number | null
  kind: 'wunsch' | 'vorschlag'
  createdBy?: Id | User | null
}

export type Reservation = {
  id: Id
  wish: Id | Wish
  wishlist?: Id | Wishlist
  user: Id | User
  status: 'reserviert' | 'gekauft'
  anteil?: number | null
  note?: string | null
}

export type LinkPreview = {
  url: string
  title: string | null
  image: string | null
  shop: string | null
  price: number | null
}

export type Paged<T> = { docs: T[]; totalDocs: number }

export const idOf = (v: unknown): Id | null => {
  if (v == null) return null
  if (typeof v === 'object') return ((v as { id?: Id }).id ?? null) as Id | null
  return v as Id
}

export const sameId = (a: unknown, b: unknown): boolean => {
  const x = idOf(a)
  const y = idOf(b)
  return x != null && y != null && String(x) === String(y)
}

export const asDoc = <T extends { id: Id }>(v: Id | T | null | undefined): T | null =>
  v != null && typeof v === 'object' ? (v as T) : null
