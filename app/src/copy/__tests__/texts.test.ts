import { festiveLines, texts } from '../texts'

const TONES = ['kind', 'jugend', 'erwachsen'] as const
const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',')

describe('Texte in drei Stimmen', () => {
  it('jeder Schlüssel hat alle drei Stimmen, keine ist leer', () => {
    for (const [key, voices] of Object.entries(texts)) {
      for (const tone of TONES) {
        expect(`${key}/${tone}: ${voices[tone]?.trim() ? 'ok' : 'LEER'}`).toBe(`${key}/${tone}: ok`)
      }
    }
  })

  it('Platzhalter stimmen zwischen Jugend und Erwachsenen überein', () => {
    // Die Kinderstimme darf {name} weglassen (kürzere Sätze), aber keine fremden Platzhalter einführen.
    for (const [key, voices] of Object.entries(texts)) {
      expect(`${key}: ${placeholders(voices.jugend)}`).toBe(`${key}: ${placeholders(voices.erwachsen)}`)
      for (const p of voices.kind.match(/\{\w+\}/g) ?? []) expect(voices.erwachsen).toContain(p)
    }
  })

  it('jede Stimme hat genug Weihnachtszeilen für Abwechslung', () => {
    for (const tone of TONES) expect(festiveLines[tone].length).toBeGreaterThanOrEqual(5)
  })
})
