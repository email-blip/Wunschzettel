import { useState } from 'react'
import { View } from 'react-native'
import { AvatarPicker, TonePicker } from '../../components/pickers'
import { Screen } from '../../components/Screen'
import { Button, Field, Note, Txt } from '../../components/ui'
import { randomAvatar } from '../../lib/avatars'
import { useSession } from '../../lib/session'
import { cue } from '../../lib/sound'
import { space } from '../../lib/theme'
import type { Tone } from '../../lib/types'

export default function Register() {
  const { register } = useSession()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [tone, setTone] = useState<Tone>('erwachsen')
  const [avatarKey, setAvatarKey] = useState<string>(() => randomAvatar())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    if (name.trim().length < 1) return setError('Wie sollen wir dich nennen?')
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Diese E-Mail-Adresse sieht nicht richtig aus.')
    if (password.length < 8) return setError('Das Passwort braucht mindestens 8 Zeichen.')
    setBusy(true)
    setError(null)
    try {
      await register({ name, email, password, tone, avatarKey })
      cue('success')
    } catch (e) {
      cue('error')
      const msg = e instanceof Error ? e.message : ''
      setError(/already|bereits|unique|registered|vergeben/i.test(msg) ? 'Mit dieser E-Mail gibt es schon ein Konto.' : msg || 'Das hat nicht geklappt.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen occasion="weihnachten" back title="Neu hier?" subtitle="In einer Minute bist du dabei.">
      <Note style={{ gap: space.lg }}>
        <Field label="Dein Name" value={name} onChangeText={setName} autoComplete="given-name" placeholder="z. B. Oma Inge" maxLength={60} />
        <View style={{ gap: space.sm }}>
          <Txt variant="label" color="#6B5D50">
            Deine Figur
          </Txt>
          <AvatarPicker value={avatarKey} onChange={setAvatarKey} />
        </View>
        <View style={{ gap: space.sm }}>
          <Txt variant="label" color="#6B5D50">
            Wie soll die App mit dir reden?
          </Txt>
          <TonePicker value={tone} onChange={setTone} only={['jugend', 'erwachsen']} />
        </View>
        <Field
          label="E-Mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="username"
          hint="Nur zum Anmelden. Andere sehen sie nicht."
        />
        <Field
          label="Passwort"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          passwordRules="minlength: 8;"
          hint="Mindestens 8 Zeichen. Das iPhone merkt es sich für dich."
          error={error}
        />
        <Button label="Konto anlegen" icon="🎄" onPress={submit} loading={busy} sound={null} />
        <Txt variant="small" color="#6B5D50" center>
          Kinder brauchen kein eigenes Konto. Ihr Profil legst du gleich danach an.
        </Txt>
      </Note>
    </Screen>
  )
}
