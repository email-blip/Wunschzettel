import { lookup } from 'dns/promises'
import { isIP } from 'net'

export type LinkPreview = {
  url: string
  title: string | null
  image: string | null
  shop: string | null
  price: number | null
}

const MAX_BYTES = 600_000

/** Private/Loopback/Link-Local-Adressen: dürfen vom Server NIE abgerufen werden (SSRF-Schutz). */
export function isPrivateAddress(ip: string): boolean {
  const kind = isIP(ip)
  if (kind === 4) {
    const [a, b] = ip.split('.').map(Number)
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    )
  }
  if (kind === 6) {
    const v = ip.toLowerCase()
    if (v === '::' || v === '::1') return true
    if (v.startsWith('::ffff:')) return isPrivateAddress(v.slice(7))
    return v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe8') || v.startsWith('fe9') || v.startsWith('fea') || v.startsWith('feb')
  }
  return true
}

export function parsePublicHttpUrl(input: unknown): URL | null {
  try {
    const url = new URL(String(input ?? '').trim())
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (url.username || url.password) return null
    if (url.port && !['80', '443'].includes(url.port)) return null
    const host = url.hostname.replace(/^\[|\]$/g, '')
    if (isIP(host) && isPrivateAddress(host)) return null
    if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal') || !host.includes('.')) return null
    return url
  } catch {
    return null
  }
}

async function assertPublicHost(url: URL): Promise<void> {
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (isIP(host)) {
    if (isPrivateAddress(host)) throw new Error('private address')
    return
  }
  const addrs = await lookup(host, { all: true })
  if (!addrs.length || addrs.some((a) => isPrivateAddress(a.address))) throw new Error('private address')
}

const decode = (s: string): string =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/\s+/g, ' ')
    .trim()

function metaContent(html: string, keys: string[]): string | null {
  for (const key of keys) {
    const a = new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*content=["']([^"']+)["']`, 'i').exec(html)
    if (a?.[1]) return decode(a[1])
    const b = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${key}["']`, 'i').exec(html)
    if (b?.[1]) return decode(b[1])
  }
  return null
}

/** Reine Auswertung des HTML – getrennt vom Netzwerk, damit testbar. */
export function extractPreview(html: string, pageUrl: URL): LinkPreview {
  const title =
    metaContent(html, ['og:title', 'twitter:title']) ??
    (/<title[^>]*>([^<]{1,300})<\/title>/i.exec(html)?.[1] ? decode(/<title[^>]*>([^<]{1,300})<\/title>/i.exec(html)![1]) : null)

  let image = metaContent(html, ['og:image:secure_url', 'og:image', 'twitter:image'])
  if (image) {
    try {
      const abs = new URL(image, pageUrl)
      image = abs.protocol === 'https:' || abs.protocol === 'http:' ? abs.toString() : null
    } catch {
      image = null
    }
  }

  const rawPrice = metaContent(html, ['product:price:amount', 'og:price:amount'])
  const priceNum = rawPrice ? Number(rawPrice.replace(',', '.')) : NaN

  const shop = metaContent(html, ['og:site_name']) ?? pageUrl.hostname.replace(/^www\./, '')

  return {
    url: pageUrl.toString(),
    title: title ? title.slice(0, 200) : null,
    image,
    shop: shop ? shop.slice(0, 80) : null,
    price: Number.isFinite(priceNum) && priceNum > 0 ? Math.round(priceNum * 100) / 100 : null,
  }
}

/** Lädt die Seite (max. 3 Weiterleitungen, jede einzeln geprüft) und liest Titel/Bild/Shop aus. */
export async function fetchLinkPreview(input: unknown): Promise<LinkPreview | null> {
  let url = parsePublicHttpUrl(input)
  if (!url) return null
  try {
    for (let hop = 0; hop < 4; hop++) {
      await assertPublicHost(url)
      const res = await fetch(url, {
        redirect: 'manual',
        signal: AbortSignal.timeout(6000),
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; LinkPreview/1.0)',
          Accept: 'text/html,application/xhtml+xml',
          'Accept-Language': 'de-DE,de;q=0.9,en;q=0.5',
        },
      })
      if (res.status >= 300 && res.status < 400) {
        const next = parsePublicHttpUrl(new URL(res.headers.get('location') ?? '', url).toString())
        if (!next) return null
        url = next
        continue
      }
      if (!res.ok || !res.body) return fallback(url)
      if (!(res.headers.get('content-type') ?? '').includes('html')) return fallback(url)

      const reader = res.body.getReader()
      const chunks: Uint8Array[] = []
      let total = 0
      while (total < MAX_BYTES) {
        const { done, value } = await reader.read()
        if (done || !value) break
        chunks.push(value)
        total += value.byteLength
      }
      await reader.cancel().catch(() => undefined)
      const html = Buffer.concat(chunks).toString('utf8')
      return extractPreview(html, url)
    }
    return fallback(url)
  } catch {
    return fallback(url)
  }
}

function fallback(url: URL): LinkPreview {
  return { url: url.toString(), title: null, image: null, shop: url.hostname.replace(/^www\./, ''), price: null }
}
