import { formatInviteCode, normalizeInviteCode } from '@/lib/inviteCode'

/**
 * Landeseite eines geteilten Einladungslinks. Zeigt den Code groß zum Abtippen und öffnet –
 * falls die App installiert ist – direkt den Beitritts-Bildschirm (wunschzettel://beitreten?code=…).
 * Bewusst OHNE Datenbankabfrage: die Seite verrät nicht, ob ein Code gültig ist.
 */
export default async function InvitePage({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params
  const code = normalizeInviteCode(decodeURIComponent(raw)).slice(0, 12)
  const deepLink = `wunschzettel://beitreten?code=${encodeURIComponent(code)}`

  return (
    <>
      <h1>Du bist eingeladen!</h1>
      <p className="lead">Jemand möchte Wunschzettel mit dir teilen. Streng geheim, versteht sich.</p>
      <section className="note" aria-labelledby="code-titel">
        <h2 id="code-titel">Dein Einladungscode</h2>
        <p>In der App unter „Mit Code beitreten“ eingeben:</p>
        <span className="code" aria-label={`Code ${code.split('').join(' ')}`}>
          {formatInviteCode(code) || '––––'}
        </span>
        <a className="btn" href={deepLink}>
          In der App öffnen
        </a>
      </section>
      <ol className="steps">
        <li>App „Wunschwichtel“ öffnen (per TestFlight-Einladung installieren).</li>
        <li>Anmelden oder neues Konto anlegen.</li>
        <li>„Mit Code beitreten“ antippen und den Code eingeben.</li>
      </ol>
      <p className="foot">
        <a href="/datenschutz">Datenschutz</a>
      </p>
    </>
  )
}
