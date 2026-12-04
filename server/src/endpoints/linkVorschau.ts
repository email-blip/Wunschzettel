import type { Endpoint } from 'payload'
import { fetchLinkPreview } from '../lib/linkPreview'

/**
 * POST /api/wishes/link-vorschau  { url }
 * Liest Titel, Bild, Shop-Name und ggf. Preis einer Produktseite aus, damit ein eingefügter
 * Link in der App sofort wie ein Geschenk aussieht. Nur für angemeldete Nutzer; SSRF-geschützt.
 */
export const linkVorschauEndpoint: Endpoint = {
  path: '/link-vorschau',
  method: 'post',
  handler: async (req) => {
    if (!req.user) return Response.json({ error: 'Nicht angemeldet.' }, { status: 401 })
    let url: unknown
    try {
      url = ((await req.json?.()) as { url?: unknown } | undefined)?.url
    } catch {
      url = undefined
    }
    const preview = await fetchLinkPreview(url)
    if (!preview) return Response.json({ error: 'Das sieht nicht nach einer Web-Adresse aus.' }, { status: 400 })
    return Response.json({ preview })
  },
}
