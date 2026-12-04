import type { CollectionConfig, Where } from 'payload'
import { APIError } from 'payload'
import { linkVorschauEndpoint } from '../endpoints/linkVorschau'
import { WISH_KINDS, oneOf } from '../lib/constants'
import { parsePublicHttpUrl } from '../lib/linkPreview'
import { sendPushLater } from '../lib/push'
import { getScope, includesId, inIds, relId, sameId, type Id, type SessionUser } from '../lib/scope'

/**
 * Wunsch auf einem Zettel.
 *  - kind = 'wunsch':    vom Wünschenden (oder Eltern für ihr Kind) – für alle im Kreis sichtbar.
 *  - kind = 'vorschlag': Geschenkidee eines ANDEREN – für den Wünschenden UNSICHTBAR.
 */
export const Wishes: CollectionConfig = {
  slug: 'wishes',
  labels: { singular: 'Wunsch', plural: 'Wünsche' },
  admin: { useAsTitle: 'title', group: 'Wünsche', defaultColumns: ['title', 'wishlist', 'kind', 'createdBy'] },
  access: {
    read: async ({ req }): Promise<boolean | Where> => {
      const scope = await getScope(req)
      if (!scope) return false
      if (scope.isAdmin) return true
      return {
        or: [
          { and: [{ wishlist: { in: inIds(scope.ownListIds) } }, { kind: { equals: 'wunsch' } }] },
          { wishlist: { in: inIds(scope.otherListIds) } },
        ],
      }
    },
    create: ({ req }) => Boolean(req.user),
    update: async ({ req }): Promise<boolean | Where> => {
      const scope = await getScope(req)
      if (!scope) return false
      if (scope.isAdmin) return true
      return {
        or: [
          // eigene Wünsche auf dem eigenen Zettel
          { and: [{ wishlist: { in: inIds(scope.ownListIds) } }, { kind: { equals: 'wunsch' } }] },
          // alles auf Zetteln der eigenen Kinder
          { wishlist: { in: inIds(scope.childListIds) } },
          // eigene Vorschläge auf fremden Zetteln
          { and: [{ wishlist: { in: inIds(scope.otherListIds) } }, { createdBy: { equals: scope.userId } }] },
        ],
      }
    },
    delete: async ({ req }): Promise<boolean | Where> => {
      const scope = await getScope(req)
      if (!scope) return false
      if (scope.isAdmin) return true
      return {
        or: [
          { and: [{ wishlist: { in: inIds(scope.ownListIds) } }, { kind: { equals: 'wunsch' } }] },
          { wishlist: { in: inIds(scope.childListIds) } },
          { and: [{ wishlist: { in: inIds(scope.otherListIds) } }, { createdBy: { equals: scope.userId } }] },
        ],
      }
    },
  },
  endpoints: [linkVorschauEndpoint],
  hooks: {
    beforeChange: [
      async ({ data, operation, req, originalDoc }) => {
        const me = req.user as SessionUser | null
        if (!me || me.rolle === 'admin') return data
        const scope = await getScope(req)
        if (!scope) return data

        if (operation === 'update') {
          data.wishlist = originalDoc?.wishlist
          data.kind = originalDoc?.kind
          data.createdBy = originalDoc?.createdBy
          return data
        }

        const listId = relId(data.wishlist)
        const isOwn = includesId(scope.ownListIds, listId)
        const isChildList = includesId(scope.childListIds, listId)
        const isOther = includesId(scope.otherListIds, listId)
        if (!isOwn && !isOther) throw new APIError('Diesen Wunschzettel gibt es für dich nicht.', 403)

        if (isOwn) data.kind = 'wunsch'
        else if (isChildList) data.kind = data.kind === 'vorschlag' ? 'vorschlag' : 'wunsch'
        else data.kind = 'vorschlag'
        data.createdBy = me.id
        return data
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== 'create') return doc
        const listId = relId(doc.wishlist)
        if (!listId) return doc
        const list = await req.payload
          .findByID({ collection: 'wishlists', id: listId, depth: 0, overrideAccess: true, req })
          .catch(() => null)
        if (!list || list.status === 'archiviert') return doc
        const circles = ((list.circles as unknown[]) ?? []).map(relId).filter((x): x is Id => x != null)
        if (!circles.length) return doc

        const ownerId = relId(list.owner)
        const actor = relId(req.user)
        const [members, owner] = await Promise.all([
          req.payload.find({
            collection: 'memberships',
            where: { circle: { in: circles } },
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
        // Der Wünschende erfährt NIE von Vorschlägen – und braucht auch keine Meldung über eigene Wünsche.
        const targets = [...new Set(members.docs.map((m) => relId(m.user)).filter((x): x is Id => x != null))].filter(
          (u) => !sameId(u, ownerId) && !sameId(u, actor),
        )
        const name = owner?.name ?? 'jemanden'
        sendPushLater(
          req.payload,
          targets,
          doc.kind === 'vorschlag'
            ? {
                title: '💡 Geheime Geschenkidee',
                body: `Neue Idee für ${name}: „${doc.title}“. Nicht verraten!`,
                data: { screen: 'wishlist', id: listId },
              }
            : {
                title: '✨ Neuer Wunsch',
                body: `${name} wünscht sich „${doc.title}“.`,
                data: { screen: 'wishlist', id: listId },
              },
        )
        return doc
      },
    ],
    beforeDelete: [
      async ({ req, id }) => {
        await req.payload.delete({
          collection: 'reservations',
          where: { wish: { equals: id } },
          overrideAccess: true,
          req,
        })
      },
    ],
  },
  fields: [
    { name: 'wishlist', type: 'relationship', relationTo: 'wishlists', required: true, index: true },
    { name: 'title', label: 'Was?', type: 'text', required: true, maxLength: 120 },
    { name: 'description', label: 'Beschreibung', type: 'textarea', maxLength: 1000 },
    { name: 'photos', label: 'Fotos', type: 'upload', relationTo: 'media', hasMany: true, maxRows: 6 },
    {
      name: 'links',
      label: 'Links (Shop / Geschäft)',
      type: 'array',
      maxRows: 5,
      fields: [
        {
          name: 'url',
          type: 'text',
          required: true,
          maxLength: 2000,
          validate: (v: unknown) => (parsePublicHttpUrl(v) ? true : 'Bitte eine gültige Web-Adresse (https://…) angeben.'),
        },
        { name: 'label', type: 'text', maxLength: 200 },
        { name: 'shop', type: 'text', maxLength: 80 },
        { name: 'image', type: 'text', maxLength: 2000 },
      ],
    },
    { name: 'store', label: 'Geschäft vor Ort', type: 'text', maxLength: 120 },
    { name: 'price', label: 'Ungefährer Preis (€)', type: 'number', min: 0, max: 100000 },
    {
      name: 'priority',
      label: 'Wie sehr? (1–3)',
      type: 'number',
      min: 1,
      max: 3,
      defaultValue: 2,
    },
    { name: 'kind', type: 'text', required: true, defaultValue: 'wunsch', validate: oneOf(WISH_KINDS), index: true },
    { name: 'createdBy', type: 'relationship', relationTo: 'users', index: true },
  ],
}
