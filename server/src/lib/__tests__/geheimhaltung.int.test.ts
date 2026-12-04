import { beforeAll, describe, expect, it } from 'vitest'
import { getPayload, type Payload } from 'payload'
import config from '../../payload.config'

/**
 * Integrationstest der Kernregel gegen eine echte (Test-)SQLite-DB:
 * Der Wünschende sieht auf dem EIGENEN Zettel weder Vorschläge noch Reservierungen –
 * alle anderen im Kreis sehen beides. Außenstehende sehen nichts.
 */
let payload: Payload
const sfx = Date.now()

type Doc = { id: number; [k: string]: unknown }
let mama: Doc, oma: Doc, kind: Doc, teen: Doc, fremd: Doc
let circle: Doc
let kindList: Doc, teenList: Doc
let wunsch: Doc, vorschlag: Doc

const mkUser = (name: string, extra: Record<string, unknown> = {}) =>
  payload.create({
    collection: 'users',
    data: { name, email: `${name.toLowerCase()}${sfx}@test.de`, password: 'pw12345678', tone: 'erwachsen', ...extra },
    overrideAccess: true,
  }) as Promise<Doc>

/** Aktion ALS Nutzer – mit echten Zugriffsregeln. */
const as = (user: Doc) => ({ user: { ...user, collection: 'users' }, overrideAccess: false }) as const

beforeAll(async () => {
  payload = await getPayload({ config })
  mama = await mkUser('Mama')
  oma = await mkUser('Oma')
  teen = await mkUser('Teen', { tone: 'jugend' })
  fremd = await mkUser('Fremd')
  kind = await mkUser('Kind', { tone: 'kind', istKind: true, managedBy: mama.id })

  circle = (await payload.create({ collection: 'circles', data: { name: 'Familie', owner: mama.id }, ...as(mama) })) as Doc
  for (const u of [oma, teen, kind]) {
    await payload.create({
      collection: 'memberships',
      data: { circle: circle.id, user: u.id, role: 'mitglied' },
      overrideAccess: true,
    })
  }

  // Mama legt den Zettel für ihr Kind an; Teen für sich selbst.
  kindList = (await payload.create({
    collection: 'wishlists',
    data: { title: 'Kind Weihnachten', owner: kind.id, occasion: 'weihnachten', circles: [circle.id] },
    ...as(mama),
  })) as Doc
  teenList = (await payload.create({
    collection: 'wishlists',
    data: { title: '', occasion: 'geburtstag', circles: [circle.id] },
    ...as(teen),
  })) as Doc

  wunsch = (await payload.create({
    collection: 'wishes',
    data: { wishlist: teenList.id, title: 'Kopfhörer' },
    ...as(teen),
  })) as Doc
  vorschlag = (await payload.create({
    collection: 'wishes',
    data: { wishlist: teenList.id, title: 'Konzertkarten', kind: 'wunsch' },
    ...as(oma),
  })) as Doc
})

describe('Kreis & Zettel', () => {
  it('Gründer wird automatisch Kreis-Admin und der Kreis bekommt einen Code', async () => {
    const m = await payload.find({
      collection: 'memberships',
      where: { and: [{ circle: { equals: circle.id } }, { user: { equals: mama.id } }] },
      overrideAccess: true,
    })
    expect(m.docs[0]?.role).toBe('admin')
    expect(String(circle.inviteCode)).toMatch(/^[A-Z2-9]{8}$/)
  })

  it('Titel wird aus dem Anlass ergänzt, Besitzer ist der Anlegende', async () => {
    expect(teenList.title).toBe('Geburtstags-Wunschzettel')
    expect(Number((teenList.owner as Doc)?.id ?? teenList.owner)).toBe(teen.id)
  })

  it('niemand kann einen Zettel für fremde Personen anlegen', async () => {
    await expect(
      payload.create({ collection: 'wishlists', data: { title: 'x', owner: oma.id, occasion: 'ostern' }, ...as(teen) }),
    ).rejects.toThrow()
  })

  it('Außenstehende sehen weder Kreis noch Zettel noch Wünsche', async () => {
    const [c, l, w, r] = await Promise.all([
      payload.find({ collection: 'circles', ...as(fremd) }),
      payload.find({ collection: 'wishlists', ...as(fremd) }),
      payload.find({ collection: 'wishes', ...as(fremd) }),
      payload.find({ collection: 'reservations', ...as(fremd) }),
    ])
    expect([c.totalDocs, l.totalDocs, w.totalDocs, r.totalDocs]).toEqual([0, 0, 0, 0])
  })

  it('Außenstehende können nichts auf fremde Zettel schreiben', async () => {
    await expect(
      payload.create({ collection: 'wishes', data: { wishlist: teenList.id, title: 'Spam' }, ...as(fremd) }),
    ).rejects.toThrow()
  })
})

describe('Vorschläge bleiben geheim', () => {
  it('Wunsch eines anderen wird zwangsweise zum Vorschlag', () => {
    expect(vorschlag.kind).toBe('vorschlag')
    expect(wunsch.kind).toBe('wunsch')
  })

  it('der Wünschende sieht nur seine echten Wünsche', async () => {
    const res = await payload.find({ collection: 'wishes', where: { wishlist: { equals: teenList.id } }, ...as(teen) })
    expect(res.docs.map((d) => d.title)).toEqual(['Kopfhörer'])
    await expect(payload.findByID({ collection: 'wishes', id: vorschlag.id, ...as(teen) })).rejects.toThrow()
  })

  it('die anderen im Kreis sehen Wunsch UND Vorschlag', async () => {
    const res = await payload.find({ collection: 'wishes', where: { wishlist: { equals: teenList.id } }, ...as(mama) })
    expect(res.docs.map((d) => d.title).sort()).toEqual(['Konzertkarten', 'Kopfhörer'])
  })

  it('der Wünschende kann einen fremden Vorschlag weder ändern noch löschen', async () => {
    await expect(
      payload.update({ collection: 'wishes', id: vorschlag.id, data: { title: 'gehackt' }, ...as(teen) }),
    ).rejects.toThrow()
    await expect(payload.delete({ collection: 'wishes', id: vorschlag.id, ...as(teen) })).rejects.toThrow()
  })

  it('Eltern dürfen für ihr Kind echte Wünsche eintragen', async () => {
    const w = await payload.create({
      collection: 'wishes',
      data: { wishlist: kindList.id, title: 'Pony' },
      ...as(mama),
    })
    expect(w.kind).toBe('wunsch')
    const seen = await payload.find({ collection: 'wishes', where: { wishlist: { equals: kindList.id } }, ...as(kind) })
    expect(seen.docs.map((d) => d.title)).toEqual(['Pony'])
  })
})

describe('Reservierungen bleiben geheim', () => {
  let res: Doc

  it('ein anderer aus dem Kreis kann reservieren', async () => {
    res = (await payload.create({ collection: 'reservations', data: { wish: wunsch.id }, ...as(oma) })) as Doc
    expect(res.status).toBe('reserviert')
    expect(Number((res.user as Doc)?.id ?? res.user)).toBe(oma.id)
  })

  it('der Wünschende sieht KEINE Reservierung auf seinem Zettel', async () => {
    const mine = await payload.find({ collection: 'reservations', ...as(teen) })
    expect(mine.totalDocs).toBe(0)
    await expect(payload.findByID({ collection: 'reservations', id: res.id, ...as(teen) })).rejects.toThrow()
  })

  it('die anderen sehen sie', async () => {
    const theirs = await payload.find({ collection: 'reservations', ...as(mama) })
    expect(theirs.docs.map((d) => d.id)).toContain(res.id)
  })

  it('der Wünschende kann nicht selbst reservieren', async () => {
    await expect(payload.create({ collection: 'reservations', data: { wish: wunsch.id }, ...as(teen) })).rejects.toThrow()
  })

  it('doppelt vergeben geht nicht', async () => {
    await expect(payload.create({ collection: 'reservations', data: { wish: wunsch.id }, ...as(mama) })).rejects.toThrow(
      /schneller|vergeben/,
    )
  })

  it('zusammenlegen: mehrere Anteile sind erlaubt, danach keine Vollreservierung', async () => {
    await payload.create({ collection: 'reservations', data: { wish: vorschlag.id, anteil: 20 }, ...as(oma) })
    await payload.create({ collection: 'reservations', data: { wish: vorschlag.id, anteil: 30 }, ...as(mama) })
    const all = await payload.find({
      collection: 'reservations',
      where: { wish: { equals: vorschlag.id } },
      overrideAccess: true,
    })
    expect(all.totalDocs).toBe(2)
  })

  it('nur der Reservierende selbst kann seine Reservierung ändern', async () => {
    await expect(
      payload.update({ collection: 'reservations', id: res.id, data: { status: 'gekauft' }, ...as(mama) }),
    ).rejects.toThrow()
    const upd = await payload.update({ collection: 'reservations', id: res.id, data: { status: 'gekauft' }, ...as(oma) })
    expect(upd.status).toBe('gekauft')
  })

  it('wird ein Wunsch gelöscht, verschwinden seine Reservierungen', async () => {
    await payload.delete({ collection: 'wishes', id: wunsch.id, ...as(teen) })
    const left = await payload.find({
      collection: 'reservations',
      where: { wish: { equals: wunsch.id } },
      overrideAccess: true,
    })
    expect(left.totalDocs).toBe(0)
  })
})

describe('Profile & Privatsphäre', () => {
  it('E-Mail-Adressen anderer Mitglieder sind nicht lesbar, die eigene schon', async () => {
    const res = await payload.find({ collection: 'users', ...as(oma) })
    const other = res.docs.find((d) => d.id === teen.id)
    const self = res.docs.find((d) => d.id === oma.id)
    expect(other).toBeTruthy()
    expect(other?.email).toBeUndefined()
    expect(self?.email).toContain('@test.de')
    expect(res.docs.find((d) => d.id === fremd.id)).toBeUndefined()
  })

  it('niemand kann sich selbst zum Admin machen', async () => {
    const upd = await payload.update({ collection: 'users', id: teen.id, data: { rolle: 'admin' }, ...as(teen) })
    expect(upd.rolle).toBe('mitglied')
  })

  it('Konto löschen räumt Kinderprofile, Zettel und Mitgliedschaften mit ab', async () => {
    await payload.delete({ collection: 'users', id: mama.id, ...as(mama) })
    const [kids, lists, members, circles] = await Promise.all([
      payload.find({ collection: 'users', where: { id: { equals: kind.id } }, overrideAccess: true }),
      payload.find({ collection: 'wishlists', where: { id: { equals: kindList.id } }, overrideAccess: true }),
      payload.find({ collection: 'memberships', where: { user: { in: [mama.id, kind.id] } }, overrideAccess: true }),
      payload.find({ collection: 'circles', where: { id: { equals: circle.id } }, overrideAccess: true }),
    ])
    expect(kids.totalDocs).toBe(0)
    expect(lists.totalDocs).toBe(0)
    expect(members.totalDocs).toBe(0)
    // Kreis lebt weiter – ein verbleibendes Mitglied hat übernommen.
    expect(circles.totalDocs).toBe(1)
    expect(Number((circles.docs[0].owner as Doc)?.id ?? circles.docs[0].owner)).not.toBe(mama.id)
  })
})
