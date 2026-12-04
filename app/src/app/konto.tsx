import { useState } from 'react'
import { SectionTitle } from '../components/cards'
import { Screen } from '../components/Screen'
import { Button, Field, Note, Txt } from '../components/ui'
import { useSession } from '../lib/session'
import { cue } from '../lib/sound'
import { paper, seasonalOccasion, space, themeFor } from '../lib/theme'

/** Konto & Sicherheit: Name, Anmelde-Adresse, Passwort ändern. Nur für das Hauptkonto, nicht für Kinderprofile. */
export default function Account() {
  const { user, updateMe, changePassword } = useSession()
  const theme = themeFor(seasonalOccasion())
  const [name, setName] = useState(user?.name ?? '')
  const [nameBusy, setNameBusy] = useState(false)
  const [nameMsg, setNameMsg] = useState<string | null>(null)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [repeat, setRepeat] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  if (!user) return null

  const saveName = async () => {
    if (name.trim().length < 1) return setNameMsg('Der Name darf nicht leer sein.')
    setNameBusy(true)
    setNameMsg(null)
    try {
      await updateMe({ name: name.trim() })
      cue('success')
      setNameMsg('Gespeichert.')
    } catch (e) {
      cue('error')
      setNameMsg(e instanceof Error ? e.message : 'Fehler')
    } finally {
      setNameBusy(false)
    }
  }

  const savePassword = async () => {
    setDone(false)
    if (!current) return setError('Bitte das bisherige Passwort eingeben.')
    if (next.length < 8) return setError('Das neue Passwort braucht mindestens 8 Zeichen.')
    if (next !== repeat) return setError('Die beiden neuen Eingaben stimmen nicht überein.')
    setBusy(true)
    setError(null)
    try {
      await changePassword(current, next)
      cue('success')
      setCurrent('')
      setNext('')
      setRepeat('')
      setDone(true)
    } catch (e) {
      cue('error')
      setError(e instanceof Error ? e.message : 'Fehler')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen back title="Konto & Sicherheit">
      <Note style={{ gap: space.lg }}>
        <Field label="Anzeigename" value={name} onChangeText={setName} maxLength={60} autoComplete="name" hint={nameMsg ?? 'So sehen dich die anderen im Kreis.'} />
        <Button label="Namen speichern" variant="paper" small loading={nameBusy} disabled={name.trim() === user.name} sound={null} onPress={() => void saveName()} />
        {user.email ? (
          <Txt variant="small" color={paper.inkSoft}>
            Angemeldet als {user.email}. Diese Adresse sieht außer dir niemand.
          </Txt>
        ) : null}
      </Note>

      <SectionTitle color={theme.onSkySoft}>Passwort ändern</SectionTitle>
      <Note style={{ gap: space.lg }}>
        <Field label="Bisheriges Passwort" value={current} onChangeText={setCurrent} secureTextEntry autoComplete="current-password" textContentType="password" />
        <Field label="Neues Passwort" value={next} onChangeText={setNext} secureTextEntry autoComplete="new-password" textContentType="newPassword" passwordRules="minlength: 8;" hint="Mindestens 8 Zeichen. Das iPhone schlägt dir gern ein sicheres vor." />
        <Field label="Neues Passwort wiederholen" value={repeat} onChangeText={setRepeat} secureTextEntry autoComplete="new-password" textContentType="newPassword" error={error} />
        {done ? (
          <Txt variant="small" color={paper.success} accessibilityLiveRegion="polite">
            Passwort geändert. Auf diesem Gerät bleibst du angemeldet.
          </Txt>
        ) : null}
        <Button label="Passwort ändern" icon="🔑" loading={busy} sound={null} onPress={() => void savePassword()} />
      </Note>
    </Screen>
  )
}
