import type { CollectionConfig, Where } from 'payload'
import { beitretenEndpoint, codeErneuernEndpoint, mitgliedHinzufuegenEndpoint } from '../endpoints/circleActions'
import { generateInviteCode } from '../lib/inviteCode'
import { getScope, inIds, resetScope, type SessionUser } from '../lib/scope'

/**
 * Kreis = Familie oder Freundeskreis. Wer drin ist, sieht die dort geteilten Wunschzettel.
 * Beitritt ausschließlich über den Einladungscode (Endpunkt `beitreten`).
 */
export const Circles: CollectionConfig = {
  slug: 'circles',
  labels: { singular: 'Kreis', plural: 'Kreise' },
  admin: { useAsTitle: 'name', group: 'Familie', defaultColumns: ['name', 'owner', 'inviteCode'] },
  access: {
    read: async ({ req }): Promise<boolean | Where> => {
      const scope = await getScope(req)
      if (!scope) return false
      if (scope.isAdmin) return true
      return { id: { in: inIds(scope.circleIds) } }
    },
    create: ({ req }) => {
      const me = req.user as SessionUser | null
      return Boolean(me) && !me?.istKind
    },
    update: async ({ req }): Promise<boolean | Where> => {
      const scope = await getScope(req)
      if (!scope) return false
      if (scope.isAdmin) return true
      return { id: { in: inIds(scope.adminCircleIds) } }
    },
    delete: async ({ req }): Promise<boolean | Where> => {
      const scope = await getScope(req)
      if (!scope) return false
      if (scope.isAdmin) return true
      return { id: { in: inIds(scope.adminCircleIds) } }
    },
  },
  endpoints: [beitretenEndpoint, codeErneuernEndpoint, mitgliedHinzufuegenEndpoint],
  hooks: {
    beforeChange: [
      ({ data, operation, req, originalDoc, context }) => {
        if (context?.allowCodeChange) return data
        const me = req.user as SessionUser | null
        if (operation === 'create') {
          if (me && me.rolle !== 'admin') data.owner = me.id
          if (!data.owner && me) data.owner = me.id
          data.inviteCode = generateInviteCode()
        } else if (me && me.rolle !== 'admin') {
          // Besitzer und Code sind nur über die Endpunkte änderbar.
          data.owner = originalDoc?.owner
          data.inviteCode = originalDoc?.inviteCode
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== 'create') return doc
        const ownerId = typeof doc.owner === 'object' ? doc.owner?.id : doc.owner
        if (ownerId) {
          await req.payload.create({
            collection: 'memberships',
            data: { circle: doc.id, user: ownerId, role: 'admin' },
            overrideAccess: true,
            req,
          })
        }
        resetScope(req)
        return doc
      },
    ],
    beforeDelete: [
      async ({ req, id }) => {
        await req.payload.delete({
          collection: 'memberships',
          where: { circle: { equals: id } },
          overrideAccess: true,
          req,
        })
      },
    ],
  },
  fields: [
    { name: 'name', label: 'Name', type: 'text', required: true, maxLength: 60 },
    { name: 'emoji', label: 'Symbol', type: 'text', maxLength: 8, defaultValue: '🎄' },
    { name: 'owner', label: 'Gegründet von', type: 'relationship', relationTo: 'users' },
    {
      name: 'inviteCode',
      label: 'Einladungscode',
      type: 'text',
      unique: true,
      index: true,
      admin: { readOnly: true },
    },
  ],
}
