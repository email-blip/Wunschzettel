import { beforeAll, describe, expect, it } from 'vitest'
import { getPayload, type Payload } from 'payload'
import config from '../../payload.config'
import { Users } from '../../collections/Users'

/** Konto-Funktionen: Passwort vergessen / neu vergeben / ändern. */
let payload: Payload
const email = `konto${Date.now()}@test.de`
let userId: number

beforeAll(async () => {
  payload = await getPayload({ config })
  const u = await payload.create({
    collection: 'users',
    data: { name: 'Konto <Test>', email, password: 'altesPasswort1', tone: 'erwachsen' },
    overrideAccess: true,
  })
  userId = u.id as number
})

describe('Passwort vergessen', () => {
  it('Mail führt auf die eigene Seite /passwort/<token>, nicht ins Admin', async () => {
    const fp = typeof Users.auth === 'object' ? Users.auth.forgotPassword : undefined
    const html = await fp!.generateEmailHTML!({ token: 'abc123', user: { name: 'Konto <Test>' } } as never)
    expect(html).toContain('/passwort/abc123')
    expect(html).not.toContain('/admin')
    // Name wird entschärft – kein HTML aus Nutzereingaben in der Mail.
    expect(html).not.toContain('<Test>')
    expect(await fp!.generateEmailSubject!({} as never)).toMatch(/Wunschwichtel/)
  })

  it('Token setzt ein neues Passwort; das alte gilt nicht mehr', async () => {
    const token = await payload.forgotPassword({ collection: 'users', data: { email }, disableEmail: true })
    expect(typeof token).toBe('string')
    await payload.resetPassword({ collection: 'users', data: { token: token as string, password: 'neuesPasswort2' }, overrideAccess: true })
    await expect(payload.login({ collection: 'users', data: { email, password: 'altesPasswort1' } })).rejects.toThrow()
    const ok = await payload.login({ collection: 'users', data: { email, password: 'neuesPasswort2' } })
    expect(ok.token).toBeTruthy()
  })

  it('ein benutzter Token funktioniert kein zweites Mal', async () => {
    const token = (await payload.forgotPassword({ collection: 'users', data: { email }, disableEmail: true })) as string
    await payload.resetPassword({ collection: 'users', data: { token, password: 'drittesPasswort3' }, overrideAccess: true })
    await expect(
      payload.resetPassword({ collection: 'users', data: { token, password: 'viertesPasswort4' }, overrideAccess: true }),
    ).rejects.toThrow()
  })

  it('unbekannte Adresse verrät nichts (kein Fehler, kein Token)', async () => {
    const token = await payload.forgotPassword({ collection: 'users', data: { email: 'gibtsnicht@test.de' }, disableEmail: true })
    expect(token).toBeFalsy()
  })
})

describe('Passwort ändern', () => {
  it('Nutzer ändert das eigene Passwort, aber nicht das eines Fremden', async () => {
    const me = await payload.findByID({ collection: 'users', id: userId, overrideAccess: true })
    const other = await payload.create({
      collection: 'users',
      data: { name: 'Anderer', email: `anderer${Date.now()}@test.de`, password: 'pw12345678', tone: 'erwachsen' },
      overrideAccess: true,
    })
    const as = { user: { ...me, collection: 'users' }, overrideAccess: false } as const
    await payload.update({ collection: 'users', id: userId, data: { password: 'selbstGeaendert5' }, ...as })
    expect((await payload.login({ collection: 'users', data: { email, password: 'selbstGeaendert5' } })).token).toBeTruthy()
    await expect(payload.update({ collection: 'users', id: other.id, data: { password: 'gekapert12345' }, ...as })).rejects.toThrow()
  })
})
