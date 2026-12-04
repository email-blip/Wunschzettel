import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Screen } from '../../components/Screen'
import { Button, Field, Note, Txt } from '../../components/ui'
import { api } from '../../lib/api'
import { cue } from '../../lib/sound'
import { paper, space } from '../../lib/theme'

export default function Forgot() {
  const params = useLocalSearchParams<{ email?: string }>()
  const [email, setEmail] = useState(params.email ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const submit = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Bitte deine E-Mail-Adresse eingeben.')
    setBusy(true)
    setError(null)
    try {
      await api('/api/users/forgot-password', { body: { email: email.trim().toLowerCase() }, token: null })
      cue('send')
      setSent(true)
    } catch (e) {
      // Der Server verrät bewusst nicht, ob es die Adresse gibt – nur echte Verbindungsfehler melden.
      if ((e as { status?: number }).status === 0) {
        cue('error')
        setError(e instanceof Error ? e.message : 'Keine Verbindung.')
      } else setSent(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen occasion="weihnachten" back title="Passwort vergessen?" subtitle="Kein Drama. Selbst der Weihnachtsmann verlegt mal seinen Schlüssel.">
      <Note style={{ gap: space.lg }}>
        {sent ? (
          <>
            <Txt variant="heading" accessibilityLiveRegion="polite">
              📬 Post ist unterwegs
            </Txt>
            <Txt color={paper.inkSoft}>
              Wenn es zu dieser Adresse ein Konto gibt, liegt gleich eine E-Mail mit einem Link im Postfach. Er gilt eine Stunde. Schau auch im Spam-Ordner nach.
            </Txt>
            <Button label="Nochmal senden" variant="paper" small onPress={() => setSent(false)} />
          </>
        ) : (
          <>
            <Field
              label="E-Mail"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="username"
              returnKeyType="send"
              onSubmitEditing={() => void submit()}
              error={error}
              hint="Wir schicken dir einen Link, mit dem du ein neues Passwort vergibst."
            />
            <Button label="Link schicken" icon="📮" loading={busy} sound={null} onPress={() => void submit()} />
          </>
        )}
      </Note>
    </Screen>
  )
}
