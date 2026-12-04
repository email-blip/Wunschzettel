import type { CollectionConfig, Where } from 'payload'
import { nobody } from '../access/roles'
import { CIRCLE_ROLES, oneOf } from '../lib/constants'
import { getScope, inIds, resetScope } from '../lib/scope'

/** Mitgliedschaft Nutzer <-> Kreis. Anlegen nur über Endpunkte (Einladungscode). */
export const Memberships: CollectionConfig = {
  slug: 'memberships',
  labels: { singular: 'Mitgliedschaft', plural: 'Mitgliedschaften' },
  admin: { group: 'Familie', defaultColumns: ['circle', 'user', 'role'] },
  access: {
    read: async ({ req }): Promise<boolean | Where> => {
      const scope = await getScope(req)
      if (!scope) return false
      if (scope.isAdmin) return true
      return { circle: { in: inIds(scope.circleIds) } }
    },
    create: nobody,
    update: async ({ req }): Promise<boolean | Where> => {
      const scope = await getScope(req)
      if (!scope) return false
      if (scope.isAdmin) return true
      return { circle: { in: inIds(scope.adminCircleIds) } }
    },
    delete: async ({ req }): Promise<boolean | Where> => {
      const scope = await getScope(req)
      if (!scope) return false
      if (scope.isAdmin) return true
      // Selbst austreten, eigenes Kind herausnehmen oder als Kreis-Admin entfernen.
      return {
        or: [
          { user: { equals: scope.userId } },
          { user: { in: inIds(scope.childIds) } },
          { circle: { in: inIds(scope.adminCircleIds) } },
        ],
      }
    },
  },
  hooks: {
    beforeChange: [
      ({ data, operation, originalDoc }) => {
        if (operation === 'update') {
          data.circle = originalDoc?.circle
          data.user = originalDoc?.user
        }
        return data
      },
    ],
    afterChange: [
      ({ doc, req }) => {
        resetScope(req)
        return doc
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
    { name: 'circle', type: 'relationship', relationTo: 'circles', required: true, index: true },
    { name: 'user', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'role', type: 'text', required: true, defaultValue: 'mitglied', validate: oneOf(CIRCLE_ROLES) },
  ],
}
