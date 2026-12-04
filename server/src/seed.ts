import 'dotenv/config'
import { getPayload } from 'payload'
import config from './payload.config'

/**
 * Erstbefüllung (idempotent). Legt den Admin an – und mit SEED_DEMO=true eine Demo-Familie
 * für die lokale Entwicklung. Der Lauf erzeugt außerdem das DB-Schema (Schema-Push).
 * Aufruf: npm run seed
 */
const run = async () => {
  const payload = await getPayload({ config })
  const find = async (email: string) =>
    (await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1, overrideAccess: true }))
      .docs[0]

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.org'
  const adminPassword = process.env.ADMIN_PASSWORD || 'wunschzettel123'
  if (!(await find(adminEmail))) {
    await payload.create({
      collection: 'users',
      data: { name: 'Admin', email: adminEmail, password: adminPassword, rolle: 'admin', tone: 'erwachsen' },
      overrideAccess: true,
    })
    payload.logger.info(`✓ Admin angelegt: ${adminEmail}`)
  } else {
    payload.logger.info('• Admin existiert bereits')
  }

  if (process.env.SEED_DEMO === 'true' && !(await find('mama@demo.test'))) {
    const mk = (name: string, email: string, tone: string, extra: Record<string, unknown> = {}) =>
      payload.create({
        collection: 'users',
        data: { name, email, password: 'demo12345', tone, rolle: 'mitglied', ...extra },
        overrideAccess: true,
      })
    const mama = await mk('Mama', 'mama@demo.test', 'erwachsen', { avatarKey: 'stern' })
    const oma = await mk('Oma Inge', 'oma@demo.test', 'erwachsen', { avatarKey: 'eule' })
    const teen = await mk('Luis', 'luis@demo.test', 'jugend', { avatarKey: 'fuchs' })
    const kid = await mk('Emma', 'kind-demo@kinder.wunschzettel.invalid', 'kind', {
      avatarKey: 'elch',
      istKind: true,
      managedBy: mama.id,
    })

    const circle = await payload.create({
      collection: 'circles',
      data: { name: 'Familie Demo', emoji: '🎄', owner: mama.id },
      overrideAccess: true,
    })
    for (const u of [oma, teen, kid]) {
      await payload.create({
        collection: 'memberships',
        data: { circle: circle.id, user: u.id, role: 'mitglied' },
        overrideAccess: true,
      })
    }

    const list = await payload.create({
      collection: 'wishlists',
      data: {
        title: 'Emmas Weihnachts-Wunschzettel',
        owner: kid.id,
        occasion: 'weihnachten',
        eventDate: `${new Date().getFullYear()}-12-24T12:00:00.000Z`,
        circles: [circle.id],
        createdBy: mama.id,
      },
      overrideAccess: true,
    })
    const pony = await payload.create({
      collection: 'wishes',
      data: {
        wishlist: list.id,
        title: 'Ein echtes Pony',
        description: 'Oder ein Kuschel-Pony. Aber ein großes!',
        priority: 3,
        kind: 'wunsch',
        createdBy: kid.id,
      },
      overrideAccess: true,
    })
    await payload.create({
      collection: 'wishes',
      data: { wishlist: list.id, title: 'Malkasten mit Glitzer', priority: 2, price: 15, kind: 'wunsch', createdBy: kid.id },
      overrideAccess: true,
    })
    await payload.create({
      collection: 'wishes',
      data: {
        wishlist: list.id,
        title: 'Reitstunden-Gutschein',
        description: 'Statt echtem Pony 😉',
        price: 60,
        kind: 'vorschlag',
        createdBy: oma.id,
      },
      overrideAccess: true,
    })
    await payload.create({
      collection: 'reservations',
      data: { wish: pony.id, user: oma.id, status: 'reserviert', note: 'Das Kuschel-Pony übernehme ich!' },
      overrideAccess: true,
    })
    const luisList = await payload.create({
      collection: 'wishlists',
      data: { title: 'Luis – Weihnachten', owner: teen.id, occasion: 'weihnachten', circles: [circle.id], createdBy: teen.id },
      overrideAccess: true,
    })
    await payload.create({
      collection: 'wishes',
      data: {
        wishlist: luisList.id,
        title: 'Kopfhörer',
        links: [{ url: 'https://www.example.com/kopfhoerer', label: 'Die hier', shop: 'example.com' }],
        price: 80,
        priority: 3,
        kind: 'wunsch',
        createdBy: teen.id,
      },
      overrideAccess: true,
    })
    payload.logger.info(`✓ Demo-Familie angelegt (Einladungscode ${circle.inviteCode}; Logins *@demo.test / demo12345)`)
  }

  process.exit(0)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
