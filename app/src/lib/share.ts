import type { PickedImage } from './api'
import { looksLikeUrl, normalizeUrl } from './format'

/** Was aus dem Teilen-Menü des iPhones ankommt, auf das Nötige reduziert. */
export type SharedWish = { url: string | null; title: string; images: PickedImage[] }

type RawFile = { path: string; mimeType?: string | null; fileName?: string | null }
export type RawShare = {
  webUrl?: string | null
  text?: string | null
  meta?: { title?: string } | null
  files?: RawFile[] | null
}

const URL_RE = /https?:\/\/[^\s<>"']+/i
// Floskeln, die Shop-Apps vor oder hinter den Produktnamen setzen.
const FILLER = [
  /^schau (dir|mal)[^:!\n]*[:!]\s*/i,
  /^sieh dir (das|dies(e[sn]?)?) an[^:!\n]*[:!]?\s*/i,
  /^ich habe (das|dies(e[sn]?)?)? ?[^:\n]{0,40}(gefunden|entdeckt)[:!]\s*/i,
  /^check out (this|what)[^:!\n]*[:!]\s*/i,
  /\s*[|–-]\s*(ebay|amazon(\.de)?|kleinanzeigen|vinted|etsy|otto|zalando)\b.*$/i,
]

/** Produktname aus dem geteilten Text: Link raus, Floskeln raus, erste sinnvolle Zeile. */
export function titleFromText(text: string | null | undefined): string {
  if (!text) return ''
  let s = text.replace(new RegExp(URL_RE.source, 'gi'), ' ')
  const line = s
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length >= 2)
  s = line ?? ''
  for (const re of FILLER) s = s.replace(re, '')
  return s.replace(/\s+/g, ' ').replace(/^["„“'»]+|["“”'«]+$/g, '').trim().slice(0, 120)
}

export function isImage(f: RawFile): boolean {
  return (f.mimeType ?? '').startsWith('image/') || /\.(jpe?g|png|heic|heif|webp|gif)$/i.test(f.path)
}

/** Null, wenn nichts Brauchbares geteilt wurde (kein Link, kein Bild, kein Text). */
export function parseShare(raw: RawShare | null | undefined, maxImages = 3): SharedWish | null {
  if (!raw) return null
  const fromText = raw.text?.match(URL_RE)?.[0] ?? null
  const candidate = raw.webUrl || fromText
  const url = candidate && looksLikeUrl(normalizeUrl(candidate)) ? normalizeUrl(candidate) : null
  const images = (raw.files ?? [])
    .filter(isImage)
    .slice(0, maxImages)
    .map((f) => ({ uri: f.path.startsWith('/') ? `file://${f.path}` : f.path, mimeType: f.mimeType ?? 'image/jpeg', fileName: f.fileName ?? null, file: null }))
  const title = (raw.meta?.title?.trim() || titleFromText(raw.text)).slice(0, 120)
  if (!url && images.length === 0 && !title) return null
  return { url, title, images }
}

// Ein Platz reicht: Es wird immer nur ein Wunsch auf einmal geteilt.
let pending: SharedWish | null = null
const listeners = new Set<() => void>()

export function setPendingShare(next: SharedWish | null) {
  pending = next
  listeners.forEach((l) => l())
}
export const getPendingShare = () => pending
export function subscribeShare(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
