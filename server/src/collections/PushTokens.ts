import type { CollectionConfig, Where } from 'payload'
import { nobody } from '../access/roles'
import type { SessionUser } from '../lib/scope'

/** Expo-Push-Token je Gerät. Ein Token gehört immer genau einem (dem zuletzt angemeldeten) Profil. */
export const PushTokens: CollectionConfig = {
  slug: 'push-tokens',
  labels: { singular: 'Push-Gerät', plural: 'Push-Geräte' },
  admin: { group: 'System', defaultColumns: ['user', 'platform', 'updatedAt'] },
  access: {
    read: ({ req }): boolean | Where => {
      const me = req.user as SessionUser | null
      if (!me) return false
      if (me.rolle === 'admin') return true
      return { user: { equals: me.id } }
    },
    create: ({ req }) => Boolean(req.user),
    update: nobody,
    delete: ({ req }): boolean | Where => {
      const me = req.user as SessionUser | null
      if (!me) return false
      if (me.rolle === 'admin') return true
      return { user: { equals: me.id } }
    },
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        if (operation !== 'create') return data
        const me = req.user as SessionUser | null
        if (me) data.user = me.id
        // Profilwechsel auf demselben Gerät: altes Token-Dokument ersetzen.
        if (data.token) {
          await req.payload.delete({
            collection: 'push-tokens',
            where: { token: { equals: data.token } },
            overrideAccess: true,
            req,
          })
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', index: true },
    {
      name: 'token',
      type: 'text',
      required: true,
      index: true,
      maxLength: 200,
      validate: (v: unknown) =>
        /^(Expo|Exponent)PushToken\[[\w-]+\]$/.test(String(v ?? '')) ? true : 'Ungültiges Push-Token.',
    },
    { name: 'platform', type: 'text', maxLength: 20 },
  ],
}
