import type { CollectionConfig, Where } from 'payload'
import { APIError } from 'payload'
import type { SessionUser } from '../lib/scope'

const MAX_IMAGE = 10 * 1024 * 1024

/**
 * Fotos zu Wünschen und Profilbilder. Nur Bilder, serverseitig auf 1600 px verkleinert
 * (Hofhelden-Erfahrung: Handy-Originale machen Listen zäh).
 * Lesen: angemeldete Nutzer. Eine Bindung je Kreis ist eine spätere Härtung (siehe docs/SICHERHEIT.md).
 */
export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Foto', plural: 'Fotos' },
  admin: { group: 'System' },
  upload: {
    mimeTypes: ['image/*'],
    resizeOptions: { width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true },
    imageSizes: [{ name: 'thumb', width: 480, height: 480, fit: 'cover' }],
  },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: ({ req }) => Boolean(req.user),
    update: ({ req }): boolean | Where => {
      const me = req.user as SessionUser | null
      if (!me) return false
      if (me.rolle === 'admin') return true
      return { owner: { equals: me.id } }
    },
    delete: ({ req }): boolean | Where => {
      const me = req.user as SessionUser | null
      if (!me) return false
      if (me.rolle === 'admin') return true
      return { owner: { equals: me.id } }
    },
  },
  hooks: {
    beforeValidate: [
      ({ req, operation }) => {
        if (operation !== 'create') return
        const f = (req as unknown as { file?: { size?: number; mimetype?: string } }).file
        if (!f) return
        if (!(f.mimetype || '').startsWith('image')) throw new APIError('Nur Bilder sind erlaubt.', 400)
        if ((f.size || 0) > MAX_IMAGE) throw new APIError('Bild zu groß (max. 10 MB).', 400)
      },
    ],
    beforeChange: [
      ({ data, operation, req, originalDoc }) => {
        const me = req.user as SessionUser | null
        if (operation === 'create' && me) data.owner = me.id
        if (operation === 'update' && me?.rolle !== 'admin') data.owner = originalDoc?.owner
        return data
      },
    ],
  },
  fields: [
    { name: 'alt', label: 'Bildbeschreibung', type: 'text', maxLength: 200 },
    { name: 'owner', type: 'relationship', relationTo: 'users', index: true },
  ],
}
