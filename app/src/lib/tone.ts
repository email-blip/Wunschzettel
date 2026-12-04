import { festiveLines, texts, type TextKey } from '../copy/texts'
import { useSession } from './session'
import type { Tone } from './types'

export function translate(tone: Tone, key: TextKey, vars?: Record<string, string | number>): string {
  const entry = texts[key]
  let out: string = entry[tone] ?? entry.erwachsen
  if (vars) {
    for (const [k, val] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(val))
  }
  return out
}

/** Hook: liefert `t('schluessel', { name })` in der Stimme des aktiven Profils. */
export function useT() {
  const { tone } = useSession()
  return (key: TextKey, vars?: Record<string, string | number>) => translate(tone, key, vars)
}

/** Tageszeile: bleibt über den Tag stabil, wechselt täglich. */
export function festiveLine(tone: Tone, now = new Date()): string {
  const lines = festiveLines[tone]
  const day = Math.floor(now.getTime() / 86_400_000)
  return lines[day % lines.length]
}

export const toneLabel: Record<Tone, string> = {
  kind: 'Für Kleine',
  jugend: 'Locker',
  erwachsen: 'Feierlich',
}

/** Kinder bekommen größere Schrift und größere Tippflächen. */
export const scaleFor = (tone: Tone): number => (tone === 'kind' ? 1.12 : 1)
