'use client'

import { useState, type FormEvent } from 'react'

/** Formular „Neues Passwort“. Spricht direkt mit Payloads `reset-password`. */
export function ResetForm({ token }: { token: string }) {
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (password.length < 8) return setError('Das Passwort braucht mindestens 8 Zeichen.')
    if (password !== repeat) return setError('Die beiden Eingaben stimmen nicht überein.')
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/users/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        body: JSON.stringify({ token, password }),
      })
      if (res.ok) setDone(true)
      else setError('Der Link ist abgelaufen oder wurde schon benutzt. Fordere in der App einen neuen an.')
    } catch {
      setError('Keine Verbindung. Bitte versuch es gleich nochmal.')
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <section className="note" aria-live="polite">
        <h2>Geschafft!</h2>
        <p>Dein neues Passwort gilt ab sofort. Öffne die App und melde dich damit an.</p>
        <a className="btn" href="wunschzettel://">
          App öffnen
        </a>
      </section>
    )
  }

  return (
    <form className="note" onSubmit={submit} noValidate>
      <h2>Neues Passwort</h2>
      <label className="field">
        <span>Neues Passwort</span>
        <input type="password" name="new-password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      <label className="field">
        <span>Nochmal eingeben</span>
        <input type="password" name="new-password-repeat" autoComplete="new-password" minLength={8} required value={repeat} onChange={(e) => setRepeat(e.target.value)} />
      </label>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Einen Moment…' : 'Passwort speichern'}
      </button>
    </form>
  )
}
