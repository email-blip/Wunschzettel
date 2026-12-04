import { randomBytes } from 'crypto'
import type { Endpoint, PayloadRequest } from 'payload'
import { CHILD_EMAIL_DOMAIN, TONES } from '../lib/constants'
import { getScope, includesId, resetScope, sameId, type SessionUser } from '../lib/scope'

const json = (body: unknown, status = 200) => Response.json(body, { status })

async function readBody(req: PayloadRequest): Promise<Record<string, unknown>> {
  try {
    return ((await req.json?.()) ?? {}) as Record<string, unknown>
  } catch {
    return {}
  }
}

const randomPassword = () => randomBytes(24).toString('base64url')

/**
 * POST /api/users/kind-anlegen  { name, tone?, avatarKey?, geburtstag?, circleIds?: [] }
 * Ein Erwachsener legt ein Kinderprofil an. Es wird keine E-Mail des Kindes erhoben;
 * das Profil erhält eine technische Platzhalter-Adresse und ein Zufallspasswort.
 */
export const kindAnlegenEndpoint: Endpoint = {
  path: '/kind-anlegen',
  method: 'post',
  handler: async (req) => {
    const me = req.user as SessionUser | null
    if (!me) return json({ error: 'Nicht angemeldet.' }, 401)
    if (me.istKind) return json({ error: 'Kinderprofile können keine Profile anlegen.' }, 403)

    const body = await readBody(req)
    const name = String(body.name ?? '').trim()
    if (name.length < 1 || name.length > 60) return json({ error: 'Bitte einen Namen angeben.' }, 400)
    const tone = TONES.includes(body.tone as never) ? String(body.tone) : 'kind'

    const scope = await getScope(req)
    const circleIds = Array.isArray(body.circleIds) ? body.circleIds : []
    for (const cid of circleIds) {
      if (!scope || !includesId(scope.circleIds, cid)) return json({ error: 'Kreis nicht gefunden.' }, 403)
    }

    const child = await req.payload.create({
      collection: 'users',
      data: {
        name,
        tone,
        avatarKey: typeof body.avatarKey === 'string' ? body.avatarKey.slice(0, 200) : undefined,
        geburtstag: typeof body.geburtstag === 'string' && body.geburtstag ? body.geburtstag : undefined,
        email: `kind-${randomBytes(9).toString('hex')}@${CHILD_EMAIL_DOMAIN}`,
        password: randomPassword(),
        rolle: 'mitglied',
        istKind: true,
        managedBy: me.id,
      },
      overrideAccess: true,
      req,
    })

    for (const cid of circleIds) {
      await req.payload.create({
        collection: 'memberships',
        data: { circle: cid, user: child.id, role: 'mitglied' },
        overrideAccess: true,
        req,
      })
    }
    resetScope(req)
    return json({ doc: { id: child.id, name: child.name, tone: child.tone, avatarKey: child.avatarKey, istKind: true } }, 201)
  },
}

/**
 * POST /api/users/:id/kind-sitzung
 * Der verwaltende Erwachsene holt ein Anmelde-Token für sein Kinderprofil, damit die App auf
 * dem Familiengerät in den Kindermodus wechseln kann. Das Zufallspasswort wird dabei erneuert.
 */
export const kindSitzungEndpoint: Endpoint = {
  path: '/:id/kind-sitzung',
  method: 'post',
  handler: async (req) => {
    const me = req.user as SessionUser | null
    if (!me) return json({ error: 'Nicht angemeldet.' }, 401)
    const id = req.routeParams?.id as string | undefined
    if (!id) return json({ error: 'Profil fehlt.' }, 400)

    const child = await req.payload
      .findByID({ collection: 'users', id, depth: 0, overrideAccess: true, req })
      .catch(() => null)
    if (!child || !child.istKind || !sameId(child.managedBy, me.id)) {
      return json({ error: 'Kein Zugriff auf dieses Profil.' }, 403)
    }

    const password = randomPassword()
    await req.payload.update({ collection: 'users', id: child.id, data: { password }, overrideAccess: true, req })
    const session = await req.payload.login({
      collection: 'users',
      data: { email: String(child.email), password },
    })
    return json({ token: session.token, exp: session.exp, user: session.user })
  },
}
