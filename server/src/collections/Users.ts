import type { CollectionConfig, Where } from 'payload'
import { isAdminField } from '../access/roles'
import { TONES, oneOf } from '../lib/constants'
import { getScope, inIds, sameId, type SessionUser } from '../lib/scope'
import { kindAnlegenEndpoint, kindSitzungEndpoint } from '../endpoints/userActions'

/**
 * Nutzer (Auth). Kinder haben KEIN eigenes E-Mail-Konto: Eltern legen ein Kinderprofil an
 * (`istKind`, `managedBy`), das über den Endpunkt `kind-sitzung` auf dem Familiengerät
 * angemeldet wird. `tone` steuert die Ansprache in der App (kindlich / Jugendsprache / erwachsen).
 */
export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    tokenExpiration: 60 * 60 * 24 * 365, // dauerhaft angemeldet (wie Hofhelden)
    maxLoginAttempts: 10,
    lockTime: 10 * 60 * 1000,
    forgotPassword: {
      // Link führt auf die eigene Webseite (`/passwort/<token>`), nicht in die Admin-Oberfläche.
      generateEmailSubject: () => 'Wunschwichtel: Neues Passwort vergeben',
      generateEmailHTML: (args) => {
        const base = (process.env.PUBLIC_URL || 'http://localhost:3020').replace(/\/$/, '')
        const link = `${base}/passwort/${args?.token ?? ''}`
        const name = String((args?.user as { name?: string } | undefined)?.name ?? '').replace(/[<>&"]/g, '')
        return `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#2A211B">
<p>Hallo ${name},</p>
<p>für dein Wunschzettel-Konto wurde ein neues Passwort angefordert. Über diesen Link vergibst du es (eine Stunde gültig):</p>
<p><a href="${link}" style="display:inline-block;background:#C8302C;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">Neues Passwort vergeben</a></p>
<p style="color:#6B5D50;font-size:14px">Du warst das nicht? Dann ignoriere diese Nachricht – dein Passwort bleibt unverändert.</p>
</div>`
      },
    },
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'tone', 'istKind', 'rolle'],
    group: 'Familie',
  },
  access: {
    // Selbstregistrierung; Rolle/Kind-Felder sind per Feld-Zugriff geschützt.
    create: () => true,
    // Admin-Oberfläche nur für Admins.
    admin: ({ req }) => (req.user as SessionUser | null)?.rolle === 'admin',
    read: async ({ req }): Promise<boolean | Where> => {
      const scope = await getScope(req)
      if (!scope) return false
      if (scope.isAdmin) return true
      return { id: { in: inIds(scope.memberUserIds) } }
    },
    update: ({ req }): boolean | Where => {
      const me = req.user as SessionUser | null
      if (!me) return false
      if (me.rolle === 'admin') return true
      return { or: [{ id: { equals: me.id } }, { managedBy: { equals: me.id } }] }
    },
    delete: ({ req }): boolean | Where => {
      const me = req.user as SessionUser | null
      if (!me) return false
      if (me.rolle === 'admin') return true
      // Konto-Löschung durch den Nutzer selbst (Apple-Pflicht) bzw. durch Eltern für Kinderprofile.
      return { or: [{ id: { equals: me.id } }, { managedBy: { equals: me.id } }] }
    },
  },
  endpoints: [kindAnlegenEndpoint, kindSitzungEndpoint],
  hooks: {
    afterRead: [
      ({ doc, req }) => {
        // E-Mail-Adressen sind privat: andere Kreis-Mitglieder sehen sie nicht.
        const me = req.user as SessionUser | null
        if (!me || !doc) return doc
        if (me.rolle === 'admin' || sameId(me.id, doc.id) || sameId(doc.managedBy, me.id)) return doc
        const { email: _email, ...rest } = doc as Record<string, unknown>
        return rest
      },
    ],
    beforeDelete: [
      async ({ req, id }) => {
        const payload = req.payload
        const opts = { overrideAccess: true, req } as const

        // Kinderprofile dieses Nutzers mitlöschen (rekursiv, mit deren Daten).
        const kids = await payload.find({
          collection: 'users',
          where: { managedBy: { equals: id } },
          depth: 0,
          limit: 200,
          pagination: false,
          ...opts,
        })
        for (const kid of kids.docs) await payload.delete({ collection: 'users', id: kid.id, ...opts })

        await payload.delete({ collection: 'reservations', where: { user: { equals: id } }, ...opts })
        await payload.delete({ collection: 'push-tokens', where: { user: { equals: id } }, ...opts })
        await payload.delete({ collection: 'wishlists', where: { owner: { equals: id } }, ...opts })
        // Eigene Vorschläge auf fremden Zetteln verschwinden mit dem Konto.
        await payload.delete({ collection: 'wishes', where: { createdBy: { equals: id } }, ...opts })
        await payload.delete({ collection: 'memberships', where: { user: { equals: id } }, ...opts })

        // Eigene Kreise: an ein verbleibendes Mitglied übergeben, sonst auflösen.
        const circles = await payload.find({
          collection: 'circles',
          where: { owner: { equals: id } },
          depth: 0,
          limit: 200,
          pagination: false,
          ...opts,
        })
        for (const circle of circles.docs) {
          const rest = await payload.find({
            collection: 'memberships',
            where: { circle: { equals: circle.id } },
            depth: 0,
            limit: 1,
            sort: 'createdAt',
            ...opts,
          })
          const heir = rest.docs[0]
          if (heir) {
            await payload.update({ collection: 'memberships', id: heir.id, data: { role: 'admin' }, ...opts })
            await payload.update({
              collection: 'circles',
              id: circle.id,
              data: { owner: typeof heir.user === 'object' ? heir.user?.id : heir.user },
              ...opts,
            })
          } else {
            await payload.delete({ collection: 'circles', id: circle.id, ...opts })
          }
        }
        await payload.delete({ collection: 'media', where: { owner: { equals: id } }, ...opts })
      },
    ],
  },
  fields: [
    { name: 'name', label: 'Anzeigename', type: 'text', required: true, maxLength: 60 },
    {
      name: 'tone',
      label: 'Ansprache',
      type: 'text',
      required: true,
      defaultValue: 'erwachsen',
      validate: oneOf(TONES),
      admin: { description: 'kind · jugend · erwachsen' },
    },
    {
      name: 'avatarKey',
      label: 'Avatar',
      type: 'text',
      maxLength: 200,
      admin: { description: 'Schlüssel eines eingebauten Avatars (z. B. "elch") oder Medien-URL' },
    },
    {
      name: 'geburtstag',
      label: 'Geburtstag (MM-TT, ohne Jahr)',
      type: 'text',
      validate: (v: unknown) => (v == null || v === '' || /^\d{2}-\d{2}$/.test(String(v)) ? true : 'Format MM-TT'),
    },
    {
      name: 'rolle',
      label: 'Rolle',
      type: 'text',
      required: true,
      defaultValue: 'mitglied',
      validate: oneOf(['mitglied', 'admin']),
      access: { create: isAdminField, update: isAdminField },
    },
    {
      name: 'istKind',
      label: 'Kinderprofil',
      type: 'checkbox',
      defaultValue: false,
      access: { create: isAdminField, update: isAdminField },
    },
    {
      name: 'managedBy',
      label: 'Verwaltet von (Elternteil)',
      type: 'relationship',
      relationTo: 'users',
      access: { create: isAdminField, update: isAdminField },
    },
  ],
}
