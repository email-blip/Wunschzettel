import { router } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { AvatarPicker, TonePicker } from '../../components/pickers'
import { Screen } from '../../components/Screen'
import { Button, Chip, Field, Note, Txt } from '../../components/ui'
import { randomAvatar } from '../../lib/avatars'
import { createChild, fetchCircles, useLoad } from '../../lib/data'
import { useSession } from '../../lib/session'
import { cue } from '../../lib/sound'
import { paper, space } from '../../lib/theme'
import { useT } from '../../lib/tone'
import { sameId, type Id, type Tone } from '../../lib/types'

export default function NewChild() {
  const t = useT()
  const { user, addChildSession } = useSession()
  const [name, setName] = useState('')
  const [tone, setTone] = useState<Tone>('kind')
  const [avatarKey, setAvatarKey] = useState<string>(() => randomAvatar())
  const [circleIds, setCircleIds] = useState<Id[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { data: circles } = useLoad(fetchCircles, String(user?.id))

  const selected: Id[] = circleIds ?? circles?.map((c) => c.id) ?? []

  const submit = async () => {
    if (name.trim().length < 1) return setError('Wie heißt das Kind?')
    setBusy(true)
    setError(null)
    try {
      const child = await createChild({ name: name.trim(), tone, avatarKey, circleIds: selected })
      // Gleich auf diesem Gerät bereitstellen: danach genügt ein Tipp zum Wechseln.
      await addChildSession(child.id).catch(() => undefined)
      cue('join')
      router.back()
    } catch (e) {
      cue('error')
      setError(e instanceof Error ? e.message : 'Fehler')
      setBusy(false)
    }
  }

  return (
    <Screen back title={t('profil.kindNeu')} subtitle="Ohne E-Mail, ohne Passwort. Du verwaltest das Profil." footer={<Button label={t('speichern')} icon="🧸" onPress={() => void submit()} loading={busy} sound={null} />}>
      <Note style={{ gap: space.lg }}>
        <Field label="Vorname" value={name} onChangeText={setName} placeholder="z. B. Emma" maxLength={60} error={error} autoFocus />
        <View style={{ gap: space.sm }}>
          <Txt variant="label" color={paper.inkSoft}>
            Figur
          </Txt>
          <AvatarPicker value={avatarKey} onChange={setAvatarKey} />
        </View>
        <View style={{ gap: space.sm }}>
          <Txt variant="label" color={paper.inkSoft}>
            Ansprache
          </Txt>
          <TonePicker value={tone} onChange={setTone} only={['kind', 'jugend']} />
        </View>
        {circles && circles.length > 0 ? (
          <View style={{ gap: space.sm }}>
            <Txt variant="label" color={paper.inkSoft}>
              In welchen Kreisen?
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {circles.map((c) => {
                const on = selected.some((x) => sameId(x, c.id))
                return (
                  <Chip
                    key={String(c.id)}
                    label={c.name}
                    icon={c.emoji ?? '🏡'}
                    selected={on}
                    onPress={() => setCircleIds(on ? selected.filter((x) => !sameId(x, c.id)) : [...selected, c.id])}
                  />
                )
              })}
            </View>
          </View>
        ) : null}
      </Note>
    </Screen>
  )
}
