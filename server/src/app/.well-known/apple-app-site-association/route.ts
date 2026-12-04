/**
 * Verknüpft die iPhone-App mit dieser Adresse. Dadurch bietet iOS an, das Passwort im
 * Schlüsselbund zu speichern und beim nächsten Anmelden per Face ID einzusetzen.
 * APPLE_TEAM_ID = 10-stellige Team-ID des Apple-Entwicklerkontos (nicht geheim).
 */
export const dynamic = 'force-dynamic'

const BUNDLE_ID = 'de.sommerlabs.wunschzettel'

export function GET() {
  const team = (process.env.APPLE_TEAM_ID || '').trim()
  const apps = team ? [`${team}.${BUNDLE_ID}`] : []
  return Response.json(
    { webcredentials: { apps } },
    { headers: { 'Cache-Control': 'public, max-age=3600' } },
  )
}
