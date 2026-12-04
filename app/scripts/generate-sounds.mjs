// Erzeugt die App-Töne als kleine WAV-Dateien – synthetisiert, also lizenzfrei und reproduzierbar
// (gleiches Vorgehen wie die Hofhelden-Fanfare). Aufruf: node scripts/generate-sounds.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RATE = 22050
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'sounds')
mkdirSync(OUT, { recursive: true })

const note = (n) => 440 * 2 ** ((n - 69) / 12) // MIDI -> Hz

/** Glockenton: Grundton + unharmonische Obertöne, exponentiell ausklingend. */
function bell(buf, start, freq, dur, gain = 0.5) {
  const partials = [
    [1, 1],
    [2.01, 0.45],
    [3.02, 0.22],
    [4.2, 0.12],
  ]
  const s0 = Math.floor(start * RATE)
  const len = Math.floor(dur * RATE)
  for (let i = 0; i < len && s0 + i < buf.length; i++) {
    const t = i / RATE
    const attack = Math.min(1, t / 0.004)
    let v = 0
    for (const [mult, amp] of partials) v += amp * Math.sin(2 * Math.PI * freq * mult * t) * Math.exp(-t * (4 + mult * 2.2))
    buf[s0 + i] += v * gain * attack
  }
}

/** Weicher Ton mit Tonhöhen-Gleiten (für Plopp / Wusch / Fehler). */
function sweep(buf, start, f0, f1, dur, gain = 0.5, shape = 'sine') {
  const s0 = Math.floor(start * RATE)
  const len = Math.floor(dur * RATE)
  let phase = 0
  for (let i = 0; i < len && s0 + i < buf.length; i++) {
    const p = i / len
    const f = f0 + (f1 - f0) * p * p
    phase += (2 * Math.PI * f) / RATE
    const env = Math.sin(Math.PI * Math.min(1, p * 1.02)) ** 1.5
    const raw = shape === 'tri' ? (2 / Math.PI) * Math.asin(Math.sin(phase)) : Math.sin(phase)
    buf[s0 + i] += raw * env * gain
  }
}

/** Gefiltertes Rauschen (Papier / Wind). */
function noise(buf, start, dur, gain = 0.2, colour = 0.15) {
  const s0 = Math.floor(start * RATE)
  const len = Math.floor(dur * RATE)
  let last = 0
  let seed = 1337
  for (let i = 0; i < len && s0 + i < buf.length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0
    const white = seed / 2 ** 31 - 1
    last += colour * (white - last)
    const p = i / len
    buf[s0 + i] += last * Math.sin(Math.PI * p) * gain
  }
}

function write(name, seconds, build) {
  const buf = new Float32Array(Math.ceil(seconds * RATE))
  build(buf)
  let peak = 0
  for (const v of buf) peak = Math.max(peak, Math.abs(v))
  const norm = peak > 0 ? 0.85 / peak : 1
  const fade = Math.floor(0.02 * RATE)
  const data = Buffer.alloc(buf.length * 2)
  for (let i = 0; i < buf.length; i++) {
    const tail = Math.min(1, (buf.length - i) / fade)
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf[i] * norm * tail)) * 32767), i * 2)
  }
  const head = Buffer.alloc(44)
  head.write('RIFF', 0)
  head.writeUInt32LE(36 + data.length, 4)
  head.write('WAVEfmt ', 8)
  head.writeUInt32LE(16, 16)
  head.writeUInt16LE(1, 20)
  head.writeUInt16LE(1, 22)
  head.writeUInt32LE(RATE, 24)
  head.writeUInt32LE(RATE * 2, 28)
  head.writeUInt16LE(2, 32)
  head.writeUInt16LE(16, 34)
  head.write('data', 36)
  head.writeUInt32LE(data.length, 40)
  writeFileSync(join(OUT, `${name}.wav`), Buffer.concat([head, data]))
  console.log(`✓ ${name}.wav  ${(data.length / 1024).toFixed(0)} KB`)
}

// tap: kurzer, weicher Plopp für Knöpfe und Tab-Wechsel
write('tap', 0.09, (b) => sweep(b, 0, 620, 380, 0.08, 0.6))

// open: zwei helle Glöckchen aufwärts – Zettel/Bildschirm öffnet sich
write('open', 0.7, (b) => {
  bell(b, 0, note(79), 0.5, 0.5)
  bell(b, 0.09, note(84), 0.6, 0.45)
})

// send: Papier-Wusch + aufsteigendes Glitzern – der Wunsch fliegt zum Nordpol
write('send', 1.5, (b) => {
  noise(b, 0, 0.5, 0.35, 0.3)
  sweep(b, 0.02, 300, 1500, 0.45, 0.22, 'tri')
  ;[76, 79, 83, 86, 91].forEach((n, i) => bell(b, 0.38 + i * 0.085, note(n), 0.7, 0.34))
})

// success: kleine Schlittenglöckchen-Fanfare – reserviert / geschafft
write('success', 1.6, (b) => {
  ;[
    [72, 0],
    [76, 0.12],
    [79, 0.24],
    [84, 0.4],
  ].forEach(([n, t]) => bell(b, t, note(n), 0.9, 0.42))
  bell(b, 0.4, note(88), 1.1, 0.2)
  for (let i = 0; i < 6; i++) bell(b, 0.05 + i * 0.11, note(96 + (i % 2) * 3), 0.12, 0.07)
})

// secret: geheimnisvolles „Psst“ – zwei tiefe Töne + Hauch (geheime Idee eingetragen)
write('secret', 0.9, (b) => {
  noise(b, 0, 0.35, 0.3, 0.5)
  bell(b, 0.12, note(64), 0.6, 0.4)
  bell(b, 0.3, note(71), 0.6, 0.32)
})

// error: sanft absteigend, nie schrill
write('error', 0.42, (b) => {
  sweep(b, 0, 330, 250, 0.18, 0.5, 'tri')
  sweep(b, 0.19, 250, 185, 0.22, 0.5, 'tri')
})

// join: fröhlicher Dreiklang – jemand ist dem Kreis beigetreten
write('join', 1.0, (b) => {
  ;[67, 72, 76].forEach((n, i) => bell(b, i * 0.1, note(n), 0.8, 0.4))
})
