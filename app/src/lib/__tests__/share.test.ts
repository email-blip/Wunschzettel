import { parseShare, titleFromText } from '../share'

describe('Teilen aus anderen Apps', () => {
  it('nimmt den Link aus webUrl und den Namen aus dem Text', () => {
    const s = parseShare({ webUrl: 'https://www.ebay.de/itm/123', text: 'LEGO Technic Bagger 42121 | eBay https://www.ebay.de/itm/123' })
    expect(s).toEqual({ url: 'https://www.ebay.de/itm/123', title: 'LEGO Technic Bagger 42121', images: [] })
  })

  it('findet den Link auch mitten im Text (Kleinanzeigen, Vinted)', () => {
    const s = parseShare({ text: 'Schau mal, was ich gefunden habe: Puky Laufrad rot\nhttps://www.kleinanzeigen.de/s-anzeige/puky/42' })
    expect(s?.url).toBe('https://www.kleinanzeigen.de/s-anzeige/puky/42')
    expect(s?.title).toBe('Puky Laufrad rot')
  })

  it('bevorzugt den Seitentitel aus Safari', () => {
    expect(parseShare({ webUrl: 'https://shop.example/p/1', meta: { title: ' Holzeisenbahn Starter-Set ' } })?.title).toBe('Holzeisenbahn Starter-Set')
  })

  it('nimmt Screenshots als Fotos, höchstens drei, und ignoriert Nicht-Bilder', () => {
    const files = [1, 2, 3, 4].map((n) => ({ path: `/private/tmp/shot${n}.png`, mimeType: 'image/png', fileName: `shot${n}.png` }))
    const s = parseShare({ files: [{ path: '/tmp/a.pdf', mimeType: 'application/pdf' }, ...files] })
    expect(s?.images).toHaveLength(3)
    expect(s?.images[0].uri).toBe('file:///private/tmp/shot1.png')
    expect(s?.url).toBeNull()
  })

  it('gibt null zurück, wenn nichts Brauchbares geteilt wurde', () => {
    expect(parseShare(null)).toBeNull()
    expect(parseShare({ text: '   ' })).toBeNull()
    expect(parseShare({ files: [{ path: '/tmp/a.pdf', mimeType: 'application/pdf' }] })).toBeNull()
  })

  it('lässt keinen reinen Link als Titel stehen und kürzt auf 120 Zeichen', () => {
    expect(titleFromText('https://amzn.eu/d/abc')).toBe('')
    expect(titleFromText('x'.repeat(300))).toHaveLength(120)
  })
})
