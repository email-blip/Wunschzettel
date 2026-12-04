import type { Endpoint, PayloadRequest } from 'payload'
import { generateInviteCode, normalizeInviteCode } from '../lib/inviteCode'
import { sendPushLater } from '../lib/push'
import { getScope, includesId, relId, resetScope, type Id, type SessionUser } from '../lib/scope'

const json = (body: unknown, status = 200) => Response.json(body, { status })

async function readBody(req: PayloadRequest): Promise<Record<string, unknown>> {
  try {
    return ((await req.json?.()) ?? {}) as Record<string, unknown>
  } catch {
    return {}
  }
}

async function ensureMembership(req: PayloadRequest, circleId: Id, userId: Id): Promise<boolean> {
  const existing = await req.payload.find({
    collection: 'memberships',
    where: { and: [{ circle: { equals: circleId } }, { user: { equals: userId } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  })
  if (existing.totalDocs > 0) return false
  await req.payload.create({
    collection: 'memberships',
    data: { circle: circleId, user: userId, role: 'mitglied' },
    overrideAccess: true,
    req,
  })
  return true
}

/**
 * POST /api/circles/beitreten  { code, kinderIds?: [] }
 * Tritt mit dem Einladungscode einem Kreis bei; optional gleich mit eigenen Kinderprofilen.
 */
export const beitretenEndpoint: Endpoint = {
  path: '/beitreten',
  method: 'post',
  handler: async (req) => {
    const me = req.user as SessionUser | null
    if (!me) return json({ error: 'Nicht angemeldet.' }, 401)
    const body = await readBody(req)
    const code = normalizeInviteCode(body.code)
    if (code.length < 6) return json({ error: 'Bitte den Einladungscode eingeben.' }, 400)

    const found = await req.payload.find({
      collection: 'circles',
      where: { inviteCode: { equals: code } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      req,
    })
    const circle = found.docs[0]
    if (!circle) {
      // Kleine Bremse gegen Code-Raten.
      await new Promise((r) => setTimeout(r, 400))
      return json({ error: 'Diesen Code kennen wir nicht.' }, 404)
    }

    const scope = await getScope(req)
    const joined = await ensureMembership(req, circle.id, me.id)
    const kinderIds = Array.isArray(body.kinderIds) ? (body.kinderIds as Id[]) : []
    for (const kid of kinderIds) {
      if (scope && includesId(scope.childIds, kid)) await ensureMembership(req, circle.id, kid)
    }
    resetScope(req)

    if (joined) {
      const members = await req.payload.find({
        collection: 'memberships',
        where: { circle: { equals: circle.id } },
        limit: 500,
        depth: 0,
        overrideAccess: true,
        pagination: false,
        req,
      })
      const others = members.docs
        .map((m) => relId(m.user))
        .filter((x): x is Id => x != null && String(x) !== String(me.id))
      sendPushLater(req.payload, others, {
        title: `${circle.emoji ?? '🎉'} Zuwachs im Kreis!`,
        body: `${me.name ?? 'Jemand'} ist jetzt bei „${circle.name}“ dabei.`,
        data: { screen: 'circle', id: circle.id },
      })
    }
    return json({ doc: { id: circle.id, name: circle.name, emoji: circle.emoji }, joined })
  },
}

/** POST /api/circles/:id/code-erneuern – alter Code wird sofort ungültig (nur Kreis-Admin). */
export const codeErneuernEndpoint: Endpoint = {
  path: '/:id/code-erneuern',
  method: 'post',
  handler: async (req) => {
    const scope = await getScope(req)
    if (!scope) return json({ error: 'Nicht angemeldet.' }, 401)
    const id = req.routeParams?.id as string
    if (!scope.isAdmin && !includesId(scope.adminCircleIds, id)) return json({ error: 'Kein Zugriff.' }, 403)
    const doc = await req.payload.update({
      collection: 'circles',
      id,
      data: { inviteCode: generateInviteCode() },
      overrideAccess: true,
      // Kontext-Flag: Hook lässt Code-Wechsel hier zu (req.user wäre sonst kein Admin).
      context: { allowCodeChange: true },
    })
    return json({ inviteCode: doc.inviteCode })
  },
}

/**
 * POST /api/circles/:id/mitglied-hinzufuegen  { userId }
 * Ein Mitglied nimmt ein EIGENES Kinderprofil in den Kreis auf (kein Code nötig).
 */
export const mitgliedHinzufuegenEndpoint: Endpoint = {
  path: '/:id/mitglied-hinzufuegen',
  method: 'post',
  handler: async (req) => {
    const scope = await getScope(req)
    if (!scope) return json({ error: 'Nicht angemeldet.' }, 401)
    const id = req.routeParams?.id as string
    const body = await readBody(req)
    const userId = body.userId as Id | undefined
    if (!includesId(scope.circleIds, id)) return json({ error: 'Kein Zugriff.' }, 403)
    if (userId == null || !includesId(scope.childIds, userId)) {
      return json({ error: 'Nur eigene Kinderprofile können so hinzugefügt werden.' }, 403)
    }
    const added = await ensureMembership(req, id, userId)
    resetScope(req)
    return json({ added })
  },
}
