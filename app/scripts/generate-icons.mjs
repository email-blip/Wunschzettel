// Erzeugt App-Icon, Splash-Motiv, Android-Vordergrund und Favicon aus EINER Vektor-Zeichnung.
// Aufruf: node scripts/generate-icons.mjs   (nutzt sharp aus ../server/node_modules)
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const require = createRequire(join(here, '../../server/package.json'))
const sharp = require('sharp')
const out = join(here, '../assets/images')

const star = (cx, cy, r, fill) => {
  const pts = []
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2
    const rr = i % 2 === 0 ? r : r * 0.42
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`)
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`
}

/** Der Wunschzettel mit Siegel – gezeichnet in einem 1024er-Raster, um (512,512) zentriert. */
const motif = `
  <g transform="rotate(-6 512 512)">
    <rect x="262" y="212" width="500" height="600" rx="56" fill="#000" opacity="0.22" transform="translate(0 22)"/>
    <rect x="262" y="212" width="500" height="600" rx="56" fill="#FBF3E4"/>
    <rect x="262" y="212" width="500" height="600" rx="56" fill="none" stroke="#FFFDF6" stroke-width="6"/>
    <rect x="330" y="300" width="250" height="34" rx="17" fill="#2A211B"/>
    <rect x="330" y="386" width="364" height="24" rx="12" fill="#E6D8BE"/>
    <rect x="330" y="446" width="290" height="24" rx="12" fill="#E6D8BE"/>
    <rect x="330" y="506" width="332" height="24" rx="12" fill="#E6D8BE"/>
    <rect x="330" y="566" width="200" height="24" rx="12" fill="#E6D8BE"/>
  </g>
  <circle cx="690" cy="716" r="138" fill="#8F1F1C"/>
  <circle cx="690" cy="704" r="138" fill="#C8302C"/>
  <circle cx="690" cy="704" r="104" fill="none" stroke="#E0554F" stroke-width="8"/>
  ${star(690, 706, 78, '#E9B44C')}
`

const flakes = [
  [150, 170, 13], [870, 150, 10], [110, 560, 8], [915, 520, 12], [200, 880, 10], [520, 110, 7], [860, 900, 8], [400, 930, 6],
]
  .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FBF3E4" opacity="0.5"/>`)
  .join('')

const bg = `
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#0B2622"/><stop offset="0.55" stop-color="#123A31"/><stop offset="1" stop-color="#1C5142"/>
  </linearGradient></defs>
  <rect width="1024" height="1024" fill="url(#sky)"/>${flakes}`

const svg = (inner) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">${inner}</svg>`)

await sharp(svg(bg + motif)).png().toFile(join(out, 'icon.png'))
await sharp(svg(motif)).png().toFile(join(out, 'splash-icon.png'))
// Android: Motiv in die sichere Zone (66 %) verkleinern.
await sharp(svg(`<g transform="translate(512 512) scale(0.62) translate(-512 -512)">${motif}</g>`)).png().toFile(join(out, 'android-icon-foreground.png'))
await sharp(svg(bg)).png().toFile(join(out, 'android-icon-background.png'))
await sharp(svg(`<g transform="translate(512 512) scale(0.62) translate(-512 -512)"><rect x="262" y="212" width="500" height="600" rx="56" fill="#fff"/><circle cx="690" cy="704" r="138" fill="#fff"/></g>`)).png().toFile(join(out, 'android-icon-monochrome.png'))
await sharp(svg(bg + motif)).resize(64, 64).png().toFile(join(out, 'favicon.png'))
console.log('✓ Icons erzeugt in', out)
