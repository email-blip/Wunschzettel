import type { Metadata } from 'next'
import { ResetForm } from './ResetForm'

export const metadata: Metadata = { title: 'Neues Passwort · Wunschwichtel', robots: { index: false } }

/** Ziel des Links aus der „Passwort vergessen“-Mail. */
export default async function ResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  return (
    <>
      <h1>Passwort vergessen?</h1>
      <p className="lead">Kein Drama. Selbst der Weihnachtsmann verlegt mal seinen Schlüssel.</p>
      <ResetForm token={decodeURIComponent(token).slice(0, 200)} />
    </>
  )
}
