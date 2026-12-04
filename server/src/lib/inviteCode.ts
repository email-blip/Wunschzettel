import { randomInt } from 'crypto'

/** Ohne verwechselbare Zeichen (0/O, 1/I/L) – Codes werden auch vorgelesen und abgetippt. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export function generateInviteCode(length = 8): string {
  let out = ''
  for (let i = 0; i < length; i++) out += ALPHABET[randomInt(ALPHABET.length)]
  return out
}

/** Eingabe tolerant normalisieren: Leerzeichen/Bindestriche raus, Großschreibung. */
export function normalizeInviteCode(input: unknown): string {
  return String(input ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
}

export function formatInviteCode(code: string): string {
  return code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code
}
