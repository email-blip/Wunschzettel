import type { CollectionConfig, Where } from 'payload'
import { APIError } from 'payload'
import { LIST_STATES, OCCASIONS, oneOf } from '../lib/constants'
import { sendPushLater } from '../lib/push'
import { getScope, includesId, inIds, relId, resetScope, sameId, type Id, type SessionUser } from '../lib/scope'

const OCCASION_LABEL: Record<string, string> = {
  weihnachten: 'Weihnachts-Wunschzettel',
  nikolaus: 'Nikolaus-Wunschzettel',
  geburtstag: 'Geburtstags-Wunschzettel',
  ostern: 'Oster-Wunschzettel',
  einschulung: 'Wunschzettel zur Einschulung',
  hochzeit: 'Hochzeits-Wunschzettel',
  sonstiges: 'Wunschzettel',
}

/**
 * Wunschzettel: gehört einem WÜNSCHENDEN (`owner`), hat einen Anlass und ist für Kreise freigegeben.
 * Eltern dürfen Zettel für ihre Kinderprofile anlegen und pflegen.
 */
export const Wishlists: CollectionConfig = {
  slug: 'wishlists',
  labels: { singular: 'Wunschzettel', plural: 'Wunschzettel' },
  admin: { useAsTitle: 'title', group: 'Wünsche', defaultColumns: ['title', 'owner', 'occasion', 'status'] },
  access: {
    read: async ({ req }): Promise<boolean | Where> => {
      const scope = await getScope(req)
      if (!scope) return false
      if (scope.isAdmin) return true
      return { id: { in: inIds([...scope.ownListIds, ...scope.otherListIds]) } }
    },
    create: ({ req }) => Boolean(req.user),
    update: async ({ req }): Promise<boolean | Where> => {
      const scope = await getScope(req)
      if (!scope) return false
      if (scope.isAdmin) return true
      return { or: [{ owner: { equals: scope.userId } }, { owner: { in: inIds(scope.childIds) } }] }
    },
    delete: async ({ req }): Promise<boolean | Where> => {
      const scope = await getScope(req)
      if (!scope) return false
      if (scope.isAdmin) return true
      return { or: [{ owner: { equals: scope.userId } }, { owner: { in: inIds(scope.childIds) } }] }
    },
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, req, originalDoc }) => {
        const me = req.user as SessionUser | null
        // Interne Aufrufe (Seed, Tests mit overrideAccess ohne Nutzer) unverändert durchlassen.
        if (!me || me.rolle === 'admin') return data
        const scope = await getScope(req)
        if (!scope) return data

        if (operation === 'create') {
          const owner = relId(data.owner) ?? me.id
          if (!sameId(owner, me.id) && !includesId(scope.childIds, owner)) {
            throw new APIError('Wunschzettel gibt es nur für dich selbst oder deine Kinderprofile.', 403)
          }
          data.owner = owner
          data.createdBy = me.id
        } else {
          data.owner = originalDoc?.owner
          data.createdBy = originalDoc?.createdBy
        }

        // Freigabe nur für Kreise, in denen man selbst Mitglied ist. Bereits gesetzte Kreise bleiben erlaubt.
        if (Array.isArray(data.circles)) {
          const before = ((originalDoc?.circles as unknown[]) ?? []).map(relId)
          for (const c of data.circles) {
            const cid = relId(c)
            if (!includesId(scope.circleIds, cid) && !before.some((b) => sameId(b, cid))) {
              throw new APIError('Du kannst nur für eigene Kreise freigeben.', 403)
            }
          }
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, operation, req }) => {
        resetScope(req)
        // Neu freigegebene Kreise benachrichtigen (nicht den Wünschenden selbst).
        const now = ((doc.circles as unknown[]) ?? []).map(relId).filter((x): x is Id => x != null)
        const before =
          operation === 'create' ? [] : ((previousDoc?.circles as unknown[]) ?? []).map(relId).filter(Boolean)
        const fresh = now.filter((c) => !before.some((b) => sameId(b, c)))
        if (!fresh.length || doc.status === 'archiviert') return doc

        const ownerId = relId(doc.owner)
        const [members, owner] = await Promise.all([
          req.payload.find({
            collection: 'memberships',
            where: { circle: { in: fresh } },
            limit: 1000,
            depth: 0,
            overrideAccess: true,
            pagination: false,
            req,
          }),
          ownerId
            ? req.payload.findByID({ collection: 'users', id: ownerId, depth: 0, overrideAccess: true, req }).catch(() => null)
            : null,
        ])
        const actor = relId(req.user)
        const targets = [...new Set(members.docs.map((m) => relId(m.user)).filter((x): x is Id => x != null))].filter(
          (u) => !sameId(u, ownerId) && !sameId(u, actor),
        )
        sendPushLater(req.payload, targets, {
          title: '📜 Neuer Wunschzettel!',
          body: `${owner?.name ?? 'Jemand'} hat „${doc.title}“ freigegeben. Psst – wer schenkt was?`,
          data: { screen: 'wishlist', id: doc.id },
        })
        return doc
      },
    ],
    beforeDelete: [
      async ({ req, id }) => {
        // Wünsche einzeln löschen, damit deren Aufräum-Hook (Reservierungen) läuft.
        await req.payload.delete({
          collection: 'wishes',
          where: { wishlist: { equals: id } },
          overrideAccess: true,
          req,
        })
      },
    ],
    afterDelete: [
      ({ doc, req }) => {
        resetScope(req)
        return doc
      },
    ],
  },
  fields: [
    {
      name: 'title',
      label: 'Titel',
      type: 'text',
      required: true,
      maxLength: 80,
      hooks: {
        beforeValidate: [
          ({ value, siblingData }) =>
            typeof value === 'string' && value.trim()
              ? value.trim()
              : (OCCASION_LABEL[String(siblingData?.occasion ?? 'sonstiges')] ?? 'Wunschzettel'),
        ],
      },
    },
    { name: 'owner', label: 'Wünscht sich was', type: 'relationship', relationTo: 'users', index: true },
    {
      name: 'occasion',
      label: 'Anlass',
      type: 'text',
      required: true,
      defaultValue: 'weihnachten',
      validate: oneOf(OCCASIONS),
    },
    { name: 'eventDate', label: 'Datum des Anlasses', type: 'date' },
    { name: 'circles', label: 'Freigegeben für', type: 'relationship', relationTo: 'circles', hasMany: true },
    { name: 'note', label: 'Nachricht an die Schenkenden', type: 'textarea', maxLength: 500 },
    { name: 'status', type: 'text', required: true, defaultValue: 'aktiv', validate: oneOf(LIST_STATES) },
    { name: 'createdBy', label: 'Angelegt von', type: 'relationship', relationTo: 'users' },
  ],
}
