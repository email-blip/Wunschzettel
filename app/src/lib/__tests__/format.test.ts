import { avatarFor, avatarKeys } from '../avatars'
import { daysUntil, defaultEventDate, easterSunday, formatCode, formatPrice, hostOf, looksLikeUrl, normalizeUrl, parseDate, parsePrice } from '../format'

const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 9, 0, 0)

describe('daysUntil', () => {
  it('zählt Kalendertage, nicht 24-Stunden-Blöcke', () => {
    const now = new Date(2026, 11, 4, 23, 30)
    expect(daysUntil(new Date(2026, 11, 24, 12).toISOString(), now)).toBe(20)
    expect(daysUntil(new Date(2026, 11, 5, 0, 5).toISOString(), now)).toBe(1)
    expect(daysUntil(new Date(2026, 11, 4, 1).toISOString(), now)).toBe(0)
    expect(daysUntil(new Date(2026, 11, 1, 12).toISOString(), now)).toBe(-3)
  })
  it('verträgt leere und kaputte Werte', () => {
    expect(daysUntil(null)).toBeNull()
    expect(daysUntil('quatsch')).toBeNull()
  })
})

describe('defaultEventDate', () => {
  it('Weihnachten: dieses Jahr, danach nächstes', () => {
    expect(new Date(defaultEventDate('weihnachten', at(2026, 12, 4))!).getFullYear()).toBe(2026)
    expect(new Date(defaultEventDate('weihnachten', at(2026, 12, 24))!).getFullYear()).toBe(2026)
    expect(new Date(defaultEventDate('weihnachten', at(2026, 12, 25))!).getFullYear()).toBe(2027)
  })
  it('Geburtstag aus MM-TT', () => {
    const d = new Date(defaultEventDate('geburtstag', at(2026, 12, 4), '03-15')!)
    expect([d.getFullYear(), d.getMonth() + 1, d.getDate()]).toEqual([2027, 3, 15])
    expect(defaultEventDate('geburtstag', at(2026, 12, 4), null)).toBeNull()
  })
  it('Ostern nach Gauß', () => {
    expect([easterSunday(2026).getMonth() + 1, easterSunday(2026).getDate()]).toEqual([4, 5])
    expect([easterSunday(2027).getMonth() + 1, easterSunday(2027).getDate()]).toEqual([3, 28])
    expect(new Date(defaultEventDate('ostern', at(2026, 12, 4))!).getFullYear()).toBe(2027)
  })
  it('ohne festen Termin: null', () => {
    expect(defaultEventDate('hochzeit')).toBeNull()
  })
})

describe('parseDate', () => {
  const now = at(2026, 12, 4)
  const ymd = (iso: string | null) => (iso ? [new Date(iso).getFullYear(), new Date(iso).getMonth() + 1, new Date(iso).getDate()] : null)
  it('liest gängige Schreibweisen', () => {
    expect(ymd(parseDate('24.12.2026', now))).toEqual([2026, 12, 24])
    expect(ymd(parseDate('24.12.26', now))).toEqual([2026, 12, 24])
    expect(ymd(parseDate(' 6. 1. ', now))).toEqual([2027, 1, 6])
    expect(ymd(parseDate('24.12.', now))).toEqual([2026, 12, 24])
  })
  it('lehnt Unsinn ab', () => {
    expect(parseDate('31.02.2027', now)).toBeNull()
    expect(parseDate('12/24/2026', now)).toBeNull()
    expect(parseDate('morgen', now)).toBeNull()
  })
})

describe('Preise', () => {
  it('formatiert deutsch', () => {
    expect(formatPrice(25)).toBe('25 €')
    expect(formatPrice(49.9)).toBe('49,90 €')
    expect(formatPrice(0)).toBeNull()
    expect(formatPrice(null)).toBeNull()
  })
  it('liest Eingaben tolerant', () => {
    expect(parsePrice('49,90')).toBe(49.9)
    expect(parsePrice('ca. 50 €')).toBe(50)
    expect(parsePrice('19.5')).toBe(19.5)
    expect(parsePrice('gratis')).toBeNull()
  })
})

describe('Links und Codes', () => {
  it('erkennt und ergänzt Adressen', () => {
    expect(normalizeUrl('www.shop.de/x')).toBe('https://www.shop.de/x')
    expect(looksLikeUrl('https://www.shop.de/x')).toBe(true)
    expect(looksLikeUrl('https://kein punkt')).toBe(false)
    expect(hostOf('https://www.lego.com/de-de/product/1')).toBe('lego.com')
  })
  it('gliedert den Einladungscode', () => {
    expect(formatCode('K78WXA6R')).toBe('K78W-XA6R')
    expect(formatCode('')).toBe('')
  })
})

describe('Avatare', () => {
  it('bleibt pro Name stabil und fällt nie ins Leere', () => {
    expect(avatarFor(null, 'Oma Inge')).toBe(avatarFor(undefined, 'Oma Inge'))
    expect(avatarFor('gibtsnicht', 'x').emoji).toBeTruthy()
    expect(avatarFor('fuchs').emoji).toBe('🦊')
    expect(avatarKeys.length).toBeGreaterThanOrEqual(12)
  })
})
