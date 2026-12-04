import type { CollectionConfig, Where } from 'payload'
import { APIError } from 'payload'
import { RESERVATION_STATES, oneOf } from '../lib/constants'
import { getScope, includesId, inIds, relId, sameId, type SessionUser } from '../lib/scope'

/**
 * Reservierung („Das schenke ich!“). GEHEIM: Der Wünschende kann Reservierungen auf dem
 * eigenen Zettel weder lesen noch anlegen – erzwungen über `wishlist in otherListIds`.
 * `wishlist` wird aus dem Wunsch abgeleitet (denormalisiert), damit die Zugriffsregel
 * ohne verschachtelte Abfrage auskommt.
 * `anteil` gesetzt = Beteiligung an einem Gemeinschaftsgeschenk (mehrere Reservierungen erlaubt).
 */
export const Reservations: CollectionConfig = {
  slug: 'reservations',
  labels: { singular: 'Reservierung', plural: 'Reservierungen' },
  admin: { group: 'Wünsche', defaultColumns: ['wish', 'user', 'status', 'anteil'] },
  access: {
    read: async ({ req }): Promise<boolean | Where> => {
      const scope = await getScope(req)
      if (!scope) return false
      if (scope.isAdmin) return true
      return { wishlist: { in: inIds(scope.otherListIds) } }
    },
    create: ({ req }) => Boolean(req.user),
    update: ({ req }): boolean | Where => {
      const me = req.user as SessionUser | null
      if (!me) return false
      if (me.rolle === 'admin') return true
      return { user: { equals: me.id } }
    },
    delete: ({ req }): boolean | Where => {
      const me = req.user as SessionUser | null
      if (!me) return false
      if (me.rolle === 'admin') return true
      return { user: { equals: me.id } }
    },
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, req, originalDoc }) => {
        const me = req.user as SessionUser | null

        if (operation === 'update') {
          data.wish = originalDoc?.wish
          data.wishlist = originalDoc?.wishlist
          data.user = originalDoc?.user
          return data
        }

        const wishId = relId(data.wish)
        if (!wishId) throw new APIError('Wunsch fehlt.', 400)
        const wish = await req.payload
          .findByID({ collection: 'wishes', id: wishId, depth: 0, overrideAccess: true, req })
          .catch(() => null)
        if (!wish) throw new APIError('Diesen Wunsch gibt es nicht mehr.', 404)
        const listId = relId(wish.wishlist)
        data.wishlist = listId

        if (me && me.rolle !== 'admin') {
          const scope = await getScope(req)
          // Greift auch für den Wünschenden selbst: der eigene Zettel ist nie in otherListIds.
          if (!scope || !includesId(scope.otherListIds, listId)) {
            throw new APIError('Hier kannst du nichts reservieren.', 403)
          }
          data.user = me.id
        }
        if (!data.user) throw new APIError('Nutzer fehlt.', 400)

        const existing = await req.payload.find({
          collection: 'reservations',
          where: { wish: { equals: wishId } },
          limit: 100,
          depth: 0,
          overrideAccess: true,
          pagination: false,
          req,
        })
        if (existing.docs.some((r) => sameId(r.user, data.user))) {
          throw new APIError('Das hast du schon reserviert.', 409)
        }
        const mineIsShare = typeof data.anteil === 'number' && data.anteil > 0
        const fullTaken = existing.docs.some((r) => !(typeof r.anteil === 'number' && r.anteil > 0))
        if (fullTaken) throw new APIError('Da war jemand schneller – schon vergeben.', 409)
        if (!mineIsShare && existing.docs.length > 0) {
          throw new APIError('Hier legen schon andere zusammen – beteilige dich mit einem Anteil.', 409)
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'wish', type: 'relationship', relationTo: 'wishes', required: true, index: true },
    { name: 'wishlist', type: 'relationship', relationTo: 'wishlists', index: true },
    { name: 'user', label: 'Schenkt', type: 'relationship', relationTo: 'users', index: true },
    { name: 'status', type: 'text', required: true, defaultValue: 'reserviert', validate: oneOf(RESERVATION_STATES) },
    { name: 'anteil', label: 'Anteil in € (Gemeinschaftsgeschenk)', type: 'number', min: 0, max: 100000 },
    { name: 'note', label: 'Notiz für die anderen Schenkenden', type: 'text', maxLength: 200 },
  ],
}
