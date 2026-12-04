import { describe, expect, it } from 'vitest'
import { extractPreview, isPrivateAddress, parsePublicHttpUrl } from '../linkPreview'
import { formatInviteCode, generateInviteCode, normalizeInviteCode } from '../inviteCode'

describe('parsePublicHttpUrl (SSRF-Schutz)', () => {
  it('lässt normale Shop-Adressen zu', () => {
    expect(parsePublicHttpUrl('https://www.example.com/produkt?id=1')?.hostname).toBe('www.example.com')
  })
  it.each([
    'ftp://example.com/x',
    'javascript:alert(1)',
    'http://localhost/admin',
    'http://127.0.0.1/',
    'http://10.0.0.5/',
    'http://192.168.1.1/',
    'http://169.254.169.254/latest/meta-data',
    'http://[::1]/',
    'http://intranet/',
    'https://user:pw@example.com/',
    'https://example.com:8443/',
    'kein link',
  ])('blockt %s', (u) => {
    expect(parsePublicHttpUrl(u)).toBeNull()
  })
  it('erkennt private Adressen', () => {
    expect(isPrivateAddress('172.20.1.1')).toBe(true)
    expect(isPrivateAddress('::ffff:10.1.1.1')).toBe(true)
    expect(isPrivateAddress('fd00::1')).toBe(true)
    expect(isPrivateAddress('93.184.216.34')).toBe(false)
  })
})

describe('extractPreview', () => {
  const page = new URL('https://www.shop.example/p/123')
  it('liest OpenGraph-Daten', () => {
    const html = `<html><head>
      <meta property="og:title" content="LEGO&amp;reg; Feuerwehr &quot;Station&quot;">
      <meta content="/img/a.jpg" property="og:image">
      <meta property="og:site_name" content="Spielzeugladen">
      <meta property="product:price:amount" content="49,99">
      <title>egal</title></head></html>`
    expect(extractPreview(html, page)).toEqual({
      url: 'https://www.shop.example/p/123',
      title: 'LEGO&reg; Feuerwehr "Station"',
      image: 'https://www.shop.example/img/a.jpg',
      shop: 'Spielzeugladen',
      price: 49.99,
    })
  })
  it('fällt auf <title> und Hostnamen zurück', () => {
    const p = extractPreview('<title> Rollschuhe  Gr. 34 </title>', page)
    expect(p.title).toBe('Rollschuhe Gr. 34')
    expect(p.shop).toBe('shop.example')
    expect(p.image).toBeNull()
    expect(p.price).toBeNull()
  })
  it('verwirft Bild-Adressen mit fremdem Schema', () => {
    const p = extractPreview('<meta property="og:image" content="data:image/png;base64,xx">', page)
    expect(p.image).toBeNull()
  })
})

describe('Einladungscode', () => {
  it('ist 8 Zeichen lang und ohne verwechselbare Zeichen', () => {
    for (let i = 0; i < 50; i++) expect(generateInviteCode()).toMatch(/^[A-HJKMNP-Z2-9]{8}$/)
  })
  it('wird tolerant normalisiert und lesbar formatiert', () => {
    expect(normalizeInviteCode(' abcd-efgh ')).toBe('ABCDEFGH')
    expect(formatInviteCode('ABCDEFGH')).toBe('ABCD-EFGH')
  })
})
