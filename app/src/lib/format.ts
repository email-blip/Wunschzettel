import type { Occasion } from './types'

const DAY = 86_400_000

/** Ganze Tage bis zum Datum (0 = heute, negativ = vorbei). Rechnet in lokalen Kalendertagen. */
export function daysUntil(iso: string | null | undefined, now = new Date()): number | null {
  if (!iso) return null
  const target = new Date(iso)
  if (Number.isNaN(target.getTime())) return null
  const a = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const b = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate())
  return Math.round((b - a) / DAY)
}

/** Nächstes sinnvolles Datum für einen Anlass (mittags, damit Zeitzonen den Tag nicht kippen). */
export function defaultEventDate(occasion: Occasion, now = new Date(), birthday?: string | null): string | null {
  const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12, 0, 0)
  const next = (m: number, d: number) => {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const thisYear = at(now.getFullYear(), m, d)
    return (thisYear >= today ? thisYear : at(now.getFullYear() + 1, m, d)).toISOString()
  }
  if (occasion === 'weihnachten') return next(12, 24)
  if (occasion === 'nikolaus') return next(12, 6)
  if (occasion === 'geburtstag' && birthday && /^\d{2}-\d{2}$/.test(birthday)) {
    const [m, d] = birthday.split('-').map(Number)
    return next(m, d)
  }
  if (occasion === 'ostern') {
    const y = now.getFullYear()
    const e = easterSunday(y)
    const today = new Date(y, now.getMonth(), now.getDate())
    return (e >= today ? e : easterSunday(y + 1)).toISOString()
  }
  return null
}

/** Ostersonntag nach der Gaußschen Osterformel (gregorianisch). */
export function easterSunday(year: number): Date {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(year, month - 1, day, 12, 0, 0)
}

export function formatPrice(value: number | null | undefined): string | null {
  if (value == null || !Number.isFinite(value) || value <= 0) return null
  const hasCents = Math.round(value * 100) % 100 !== 0
  return `${value.toFixed(hasCents ? 2 : 0).replace('.', ',')} €`
}

/** "49,90" / "49.90 €" / "ca. 50" -> Zahl oder null */
export function parsePrice(input: string): number | null {
  const m = input.replace(/\s/g, '').match(/(\d+)(?:[.,](\d{1,2}))?/)
  if (!m) return null
  const n = Number(`${m[1]}.${m[2] ?? '0'}`)
  return Number.isFinite(n) && n > 0 ? n : null
}

export function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`
}

/** "24.12.2026" / "24.12." / "24.12.26" -> ISO (mittags) oder null. Ohne Jahr: das nächste Vorkommen. */
export function parseDate(input: string, now = new Date()): string | null {
  const m = input.trim().match(/^(\d{1,2})\.\s*(\d{1,2})\.?\s*(\d{2}|\d{4})?$/)
  if (!m) return null
  const day = Number(m[1])
  const month = Number(m[2])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  let year = m[3] ? Number(m[3]) : now.getFullYear()
  if (m[3] && m[3].length === 2) year += 2000
  let d = new Date(year, month - 1, day, 12, 0, 0)
  if (d.getMonth() !== month - 1) return null
  if (!m[3] && d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) d = new Date(year + 1, month - 1, day, 12, 0, 0)
  return d.toISOString()
}

/** Shop-Name aus einer Adresse: "https://www.lego.com/de" -> "lego.com" */
export function hostOf(url: string): string {
  const m = url.match(/^https?:\/\/(?:www\.)?([^/?#]+)/i)
  return m ? m[1] : url
}

export function looksLikeUrl(input: string): boolean {
  return /^https?:\/\/[^\s.]+\.[^\s]{2,}/i.test(input.trim())
}

/** Ergänzt "www.shop.de/x" zu "https://www.shop.de/x". */
export function normalizeUrl(input: string): string {
  const s = input.trim()
  if (!s) return s
  return /^https?:\/\//i.test(s) ? s : `https://${s}`
}

export function formatCode(code: string | undefined | null): string {
  if (!code) return ''
  return code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code
}
