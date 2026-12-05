// Besorgt ueber die App-Store-Connect-API alles, was der Export zum Signieren braucht:
// ein Distributions-Zertifikat passend zum privaten Schluessel aus DIST_KEY_PATH und je ein
// App-Store-Profil pro Bundle-ID. Xcodes automatische Signierung scheitert mit API-Schluessel,
// sobald die App eine App-Gruppe nutzt (Abfrage der App-Gruppen liefert 401).
//
// Aufruf: node asc-signing.mjs <bundle-id>=<profilname> [...]
// Umgebung: ASC_KEY_PATH, ASC_KEY_ID, ASC_ISSUER_ID, DIST_KEY_PATH, OUT_DIR
// Ergebnis in OUT_DIR: dist.pem (Zertifikat), <uuid>.mobileprovision je Profil.
// Gibt nichts Geheimes und keine Namen aus (das Protokoll ist oeffentlich).

import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const { ASC_KEY_PATH, ASC_KEY_ID, ASC_ISSUER_ID, DIST_KEY_PATH, OUT_DIR } = process.env
for (const [k, v] of Object.entries({ ASC_KEY_PATH, ASC_KEY_ID, ASC_ISSUER_ID, DIST_KEY_PATH, OUT_DIR })) {
  if (!v) throw new Error(`Umgebungsvariable ${k} fehlt`)
}
const wanted = process.argv.slice(2).map((a) => {
  const i = a.indexOf('=')
  return { identifier: a.slice(0, i), name: a.slice(i + 1) }
})
if (!wanted.length) throw new Error('Keine Bundle-IDs angegeben')

const b64url = (b) => Buffer.from(b).toString('base64url')

function token() {
  const now = Math.floor(Date.now() / 1000)
  const head = b64url(JSON.stringify({ alg: 'ES256', kid: ASC_KEY_ID, typ: 'JWT' }))
  const body = b64url(JSON.stringify({ iss: ASC_ISSUER_ID, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' }))
  const sig = crypto.sign('sha256', Buffer.from(`${head}.${body}`), {
    key: fs.readFileSync(ASC_KEY_PATH, 'utf8'),
    dsaEncoding: 'ieee-p1363',
  })
  return `${head}.${body}.${b64url(sig)}`
}

async function api(method, route, body) {
  const res = await fetch(`https://api.appstoreconnect.apple.com/v1${route}`, {
    method,
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (res.status === 204) return null
  const json = await res.json().catch(() => ({}))
  if (!res.ok) {
    const why = (json.errors ?? []).map((e) => `${e.code}: ${e.detail ?? e.title}`).join(' | ')
    throw new Error(`${method} ${route.split('?')[0]} -> ${res.status} ${why}`)
  }
  return json
}

fs.mkdirSync(OUT_DIR, { recursive: true })

// 1. Zertifikat: vorhandenes zum Schluessel suchen, sonst einmalig anlegen
const ownKey = crypto.createPublicKey(fs.readFileSync(DIST_KEY_PATH, 'utf8')).export({ type: 'spki', format: 'der' })
const certs = await api('GET', '/certificates?filter[certificateType]=DISTRIBUTION&limit=200')
let cert = certs.data.find((c) => {
  try {
    const x = new crypto.X509Certificate(Buffer.from(c.attributes.certificateContent, 'base64'))
    return x.publicKey.export({ type: 'spki', format: 'der' }).equals(ownKey) && new Date(x.validTo) > new Date()
  } catch {
    return false
  }
})
if (cert) {
  console.log('Distributions-Zertifikat: vorhanden')
} else {
  const csr = execFileSync('/usr/bin/openssl', ['req', '-new', '-key', DIST_KEY_PATH, '-subj', '/CN=Wunschwichtel CI/C=DE'], {
    encoding: 'utf8',
  })
  const made = await api('POST', '/certificates', {
    data: { type: 'certificates', attributes: { certificateType: 'DISTRIBUTION', csrContent: csr } },
  })
  cert = made.data
  console.log('Distributions-Zertifikat: neu angelegt')
}
const x509 = new crypto.X509Certificate(Buffer.from(cert.attributes.certificateContent, 'base64'))
fs.writeFileSync(path.join(OUT_DIR, 'dist.pem'), x509.toString())

// 2. Profile: je Bundle-ID frisch erzeugen, damit die aktuellen Faehigkeiten (App-Gruppe) enthalten sind
for (const w of wanted) {
  const ids = await api('GET', `/bundleIds?filter[identifier]=${encodeURIComponent(w.identifier)}&limit=200`)
  const bundle = ids.data.find((b) => b.attributes.identifier === w.identifier)
  if (!bundle) throw new Error(`Bundle-ID ${w.identifier} ist im Entwickler-Portal nicht registriert`)

  const old = await api('GET', `/profiles?filter[name]=${encodeURIComponent(w.name)}&limit=200`)
  for (const p of old.data.filter((p) => p.attributes.name === w.name)) await api('DELETE', `/profiles/${p.id}`)

  const made = await api('POST', '/profiles', {
    data: {
      type: 'profiles',
      attributes: { name: w.name, profileType: 'IOS_APP_STORE' },
      relationships: {
        bundleId: { data: { type: 'bundleIds', id: bundle.id } },
        certificates: { data: [{ type: 'certificates', id: cert.id }] },
      },
    },
  })
  const { uuid, profileContent } = made.data.attributes
  fs.writeFileSync(path.join(OUT_DIR, `${uuid}.mobileprovision`), Buffer.from(profileContent, 'base64'))
  console.log(`Profil fuer ${w.identifier}: erzeugt`)
}
