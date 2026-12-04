import { router } from 'expo-router'
import { useState } from 'react'
import { Screen } from '../../components/Screen'
import { Button, Field, Note } from '../../components/ui'
import { useSession } from '../../lib/session'
import { cue } from '../../lib/sound'
import { space } from '../../lib/theme'

export default function Login() {
  const { login } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    if (!email.trim() || !password) {
      setError('Bitte E-Mail und Passwort eingeben.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await login(email, password)
      cue('open')
    } catch (e) {
      cue('error')
      const msg = e instanceof Error ? e.message : ''
      setError(/email|password|passwor|credentials|anmeld/i.test(msg) || !msg ? 'E-Mail oder Passwort stimmt nicht.' : msg)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen occasion="weihnachten" back title="Willkommen zurück" subtitle="Die Wichtel haben dich schon vermisst.">
      <Note style={{ gap: space.lg }}>
        <Field
          label="E-Mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="username"
          returnKeyType="next"
        />
        <Field
          label="Passwort"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
          error={error}
        />
        <Button label="Anmelden" onPress={submit} loading={busy} sound={null} />
        <Button label="Passwort vergessen?" variant="paper" small onPress={() => router.push({ pathname: '/vergessen', params: email.trim() ? { email: email.trim() } : {} })} />
      </Note>
    </Screen>
  )
}
