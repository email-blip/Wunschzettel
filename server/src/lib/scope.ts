import type { Payload, PayloadRequest } from 'payload'

export type Id = string | number

export type SessionUser = {
  id: Id
  name?: string
  rolle?: 'mitglied' | 'admin'
  istKind?: boolean
  managedBy?: Id | { id: Id } | null
}

export const relId = (v: unknown): Id | null => {
  if (v == null) return null
  if (typeof v === 'object') return ((v as { id?: Id }).id ?? null) as Id | null
  return v as Id
}

export const sameId = (a: unknown, b: unknown): boolean => {
  const x = relId(a)
  const y = relId(b)
  return x != null && y != null && String(x) === String(y)
}

export const includesId = (ids: Id[], id: unknown): boolean => ids.some((x) => sameId(x, id))

/** Fallback-Wert für leere `in`-Abfragen (leere Listen ergäben sonst ungültiges SQL). */
export const inIds = (ids: Id[]): Id[] => (ids.length ? ids : [-1])

/**
 * Sichtbarkeits-Rahmen eines Nutzers – das Herz der Geheimhaltung.
 *
 *  - ownListIds:   Zettel, deren WÜNSCHENDER der Nutzer selbst ist. Dort sieht er nur echte
 *                  Wünsche, NIE Vorschläge anderer und NIE Reservierungen.
 *  - otherListIds: Zettel anderer (über gemeinsame Kreise) sowie Zettel der eigenen Kinder.
 *                  Dort sieht er alles – Wünsche, Vorschläge, Reservierungen.
 *  - childListIds: Teilmenge von otherListIds – Zettel der selbst verwalteten Kinderprofile.
 */
export type Scope = {
  userId: Id
  isAdmin: boolean
  childIds: Id[]
  circleIds: Id[]
  adminCircleIds: Id[]
  memberUserIds: Id[]
  ownListIds: Id[]
  otherListIds: Id[]
  childListIds: Id[]
}

const CACHE_KEY = '__wzScope'

export async function getScope(req: PayloadRequest): Promise<Scope | null> {
  const user = req.user as SessionUser | null
  if (!user?.id) return null
  const ctx = (req.context ?? {}) as Record<string, unknown>
  if (ctx[CACHE_KEY]) return ctx[CACHE_KEY] as Scope
  const scope = await buildScope(req.payload, user, req)
  ctx[CACHE_KEY] = scope
  return scope
}

/** Nach Schreibvorgängen, die den Rahmen ändern (Beitritt, neuer Zettel …), Cache verwerfen. */
export function resetScope(req: PayloadRequest): void {
  if (req.context) delete (req.context as Record<string, unknown>)[CACHE_KEY]
}

export async function buildScope(payload: Payload, user: SessionUser, req?: PayloadRequest): Promise<Scope> {
  const userId = user.id
  const base = { depth: 0, limit: 2000, overrideAccess: true, pagination: false, req } as const

  const kids = await payload.find({ collection: 'users', where: { managedBy: { equals: userId } }, ...base })
  const childIds = kids.docs.map((d) => d.id as Id)

  const mine = await payload.find({ collection: 'memberships', where: { user: { equals: userId } }, ...base })
  const circleIds = uniq(mine.docs.map((m) => relId(m.circle)).filter((x): x is Id => x != null))
  const adminCircleIds = uniq(
    mine.docs
      .filter((m) => m.role === 'admin')
      .map((m) => relId(m.circle))
      .filter((x): x is Id => x != null),
  )

  let memberUserIds: Id[] = []
  if (circleIds.length) {
    const all = await payload.find({ collection: 'memberships', where: { circle: { in: circleIds } }, ...base })
    memberUserIds = all.docs.map((m) => relId(m.user)).filter((x): x is Id => x != null)
  }
  memberUserIds = uniq([...memberUserIds, ...childIds, userId])

  const own = await payload.find({ collection: 'wishlists', where: { owner: { equals: userId } }, ...base })
  const ownListIds = own.docs.map((d) => d.id as Id)

  const otherIds: Id[] = []
  const childListIds: Id[] = []
  if (circleIds.length) {
    const shared = await payload.find({
      collection: 'wishlists',
      where: { and: [{ owner: { not_equals: userId } }, { circles: { in: circleIds } }] },
      ...base,
    })
    otherIds.push(...shared.docs.map((d) => d.id as Id))
  }
  if (childIds.length) {
    const ofKids = await payload.find({ collection: 'wishlists', where: { owner: { in: childIds } }, ...base })
    childListIds.push(...ofKids.docs.map((d) => d.id as Id))
    otherIds.push(...childListIds)
  }

  return {
    userId,
    isAdmin: user.rolle === 'admin',
    childIds,
    circleIds,
    adminCircleIds,
    memberUserIds,
    ownListIds,
    otherListIds: uniq(otherIds),
    childListIds,
  }
}

function uniq(ids: Id[]): Id[] {
  const seen = new Set<string>()
  const out: Id[] = []
  for (const id of ids) {
    const k = String(id)
    if (!seen.has(k)) {
      seen.add(k)
      out.push(id)
    }
  }
  return out
}
