import type { Payload } from 'payload'
import type { Id } from './scope'

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send'

export type PushMessage = {
  title: string
  body: string
  /** Frei wählbare Nutzdaten, z. B. { screen: 'wishlist', id: 12 } für Deep-Links in der App. */
  data?: Record<string, unknown>
  sound?: 'default' | null
}

type TokenDoc = { id: Id; token?: string }
type Ticket = { status?: string; details?: { error?: string } }

/**
 * Sendet eine Push-Mitteilung über den Expo-Push-Dienst an alle Geräte der genannten Nutzer.
 * Fehler dürfen den auslösenden Schreibvorgang NIE scheitern lassen -> alles abgefangen.
 * PUSH_DISABLED=true (Tests/Dev) unterdrückt den Netzwerkaufruf.
 */
export async function sendPush(payload: Payload, userIds: Id[], msg: PushMessage): Promise<number> {
  if (!userIds.length || process.env.PUSH_DISABLED === 'true' || process.env.NODE_ENV === 'test') return 0
  try {
    const res = await payload.find({
      collection: 'push-tokens',
      where: { user: { in: userIds } },
      limit: 500,
      depth: 0,
      overrideAccess: true,
      pagination: false,
    })
    const docs = (res.docs as TokenDoc[]).filter((d) => typeof d.token === 'string' && d.token.length > 0)
    if (!docs.length) return 0

    const messages = docs.map((d) => ({
      to: d.token,
      title: msg.title,
      body: msg.body,
      data: msg.data ?? {},
      sound: msg.sound === null ? undefined : 'default',
    }))

    const response = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(messages),
      signal: AbortSignal.timeout(8000),
    })
    const json = (await response.json().catch(() => null)) as { data?: Ticket[] } | null
    const tickets = json?.data ?? []
    // Abgemeldete Geräte aufräumen.
    await Promise.all(
      tickets.map(async (t, i) => {
        if (t?.status === 'error' && t.details?.error === 'DeviceNotRegistered' && docs[i]) {
          await payload
            .delete({ collection: 'push-tokens', id: docs[i].id, overrideAccess: true })
            .catch(() => undefined)
        }
      }),
    )
    return messages.length
  } catch (err) {
    payload.logger.warn({ err }, 'Push-Versand fehlgeschlagen')
    return 0
  }
}

/** Nach dem Commit senden (Hooks laufen in einer Transaktion; Push darf nichts blockieren). */
export function sendPushLater(payload: Payload, userIds: Id[], msg: PushMessage): void {
  if (!userIds.length) return
  const t = setTimeout(() => void sendPush(payload, userIds, msg), 1200)
  t.unref?.()
}
