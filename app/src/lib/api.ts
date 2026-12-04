import { Platform } from 'react-native'
import type { Id, Media } from './types'

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3020').replace(/\/$/, '')

let authToken: string | null = null
export const setAuthToken = (token: string | null) => {
  authToken = token
}
export const getAuthToken = () => authToken

/** Wird gerufen, wenn der Server eine gesendete Anmeldung nicht mehr anerkennt (abgelaufen, Konto gelöscht). */
let onUnauthorized: ((token: string) => void) | null = null
export const setUnauthorizedHandler = (fn: ((token: string) => void) | null) => {
  onUnauthorized = fn
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

type Options = { method?: string; body?: unknown; token?: string | null; form?: FormData }

/** Fehlertexte kommen vom Server bereits auf Deutsch; hier nur die Notfälle. */
function messageFrom(status: number, data: unknown): string {
  const d = data as { error?: string; message?: string; errors?: { message?: string; data?: { errors?: { message?: string }[] } }[] } | null
  const fieldMsg = d?.errors?.[0]?.data?.errors?.[0]?.message
  const msg = d?.error ?? fieldMsg ?? d?.errors?.[0]?.message ?? d?.message
  if (msg && !/^(Forbidden|Not Found|Unauthorized|Something went wrong)/i.test(msg)) return msg
  if (status === 401) return 'Bitte melde dich neu an.'
  if (status === 403) return 'Das darfst du hier nicht.'
  if (status === 404) return 'Das gibt es nicht (mehr).'
  return 'Da ist etwas schiefgelaufen. Versuch es gleich nochmal.'
}

export async function api<T>(path: string, opts: Options = {}): Promise<T> {
  const token = opts.token === undefined ? authToken : opts.token
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (token) headers.Authorization = `JWT ${token}`
  let body: BodyInit | undefined
  if (opts.form) body = opts.form
  else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(opts.body)
  }

  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, { method: opts.method ?? (body ? 'POST' : 'GET'), headers, body })
  } catch {
    throw new ApiError('Keine Verbindung. Ist das Internet da?', 0)
  }
  const data = (await res.json().catch(() => null)) as unknown
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized?.(token)
    throw new ApiError(messageFrom(res.status, data), res.status)
  }
  return data as T
}

/** Baut Payload-Abfragen: where({ wishlist: { equals: 3 } }) -> "where[wishlist][equals]=3" */
export function query(params: Record<string, unknown>): string {
  const parts: string[] = []
  const walk = (prefix: string, value: unknown) => {
    if (value == null) return
    if (Array.isArray(value)) value.forEach((v, i) => walk(`${prefix}[${i}]`, v))
    else if (typeof value === 'object') {
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) walk(`${prefix}[${k}]`, v)
    } else parts.push(`${encodeURIComponent(prefix)}=${encodeURIComponent(String(value))}`)
  }
  for (const [k, v] of Object.entries(params)) walk(k, v)
  return parts.length ? `?${parts.join('&')}` : ''
}

/** Absolute Bild-Adresse + Auth-Header für <Image>. Fotos sind nur angemeldet abrufbar. */
export function mediaSource(media: Id | Media | null | undefined, size: 'thumb' | 'full' = 'full') {
  if (!media || typeof media !== 'object') return null
  const rel = (size === 'thumb' ? media.sizes?.thumb?.url : null) ?? media.url
  if (!rel) return null
  const uri = rel.startsWith('http') ? rel : `${API_URL}${rel}`
  return { uri, headers: authToken ? { Authorization: `JWT ${authToken}` } : undefined }
}

export type PickedImage = { uri: string; mimeType?: string | null; fileName?: string | null; file?: File | null }

export async function uploadImage(img: PickedImage, alt?: string): Promise<Media> {
  const form = new FormData()
  const name = img.fileName ?? `foto-${Date.now()}.jpg`
  if (Platform.OS === 'web') {
    const blob = img.file ?? (await (await fetch(img.uri)).blob())
    form.append('file', blob, name)
  } else {
    form.append('file', { uri: img.uri, name, type: img.mimeType ?? 'image/jpeg' } as unknown as Blob)
  }
  form.append('_payload', JSON.stringify({ alt: alt ?? '' }))
  const res = await api<{ doc: Media }>('/api/media', { method: 'POST', form })
  return res.doc
}
