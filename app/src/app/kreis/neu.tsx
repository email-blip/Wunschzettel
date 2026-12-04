import { router } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { Screen } from '../../components/Screen'
import { Button, Field, Note, Tap, Txt, useTheme } from '../../components/ui'
import { createCircle } from '../../lib/data'
import { cue } from '../../lib/sound'
import { paper, space } from '../../lib/theme'
import { useT } from '../../lib/tone'

const EMOJIS = ['🏡', '🎄', '👨‍👩‍👧‍👦', '🧑‍🤝‍🧑', '🦌', '⭐', '🎂', '🧸', '⚽', '🎸', '🐶', '🌈']

function EmojiPicker({ value, onChange }: { value: string; onChange: (e: string) => void }) {
  const theme = useTheme()
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }} accessibilityRole="radiogroup" accessibilityLabel="Zeichen auswählen">
      {EMOJIS.map((e) => (
        <Tap
          key={e}
          onPress={() => onChange(e)}
          accessibilityRole="radio"
          accessibilityState={{ selected: value === e }}
          accessibilityLabel={e}
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: value === e ? '#FBE7B5' : paper.raised,
            borderWidth: value === e ? 3 : 1.5,
            borderColor: value === e ? theme.gold : paper.line,
          }}>
          <Text style={{ fontSize: 26 }} allowFontScaling={false}>
            {e}
          </Text>
        </Tap>
      ))}
    </View>
  )
}

export default function NewCircle() {
  const t = useT()
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('🏡')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    if (name.trim().length < 2) return setError('Wie soll der Kreis heißen?')
    setBusy(true)
    setError(null)
    try {
      const doc = await createCircle({ name: name.trim(), emoji })
      cue('join')
      router.replace(`/kreis/${doc.id}`)
    } catch (e) {
      cue('error')
      setError(e instanceof Error ? e.message : 'Fehler')
      setBusy(false)
    }
  }

  return (
    <Screen back title={t('kreise.neu')} subtitle={t('kreise.unter')} footer={<Button label={t('speichern')} icon={emoji} onPress={() => void submit()} loading={busy} sound={null} />}>
      <Note style={{ gap: space.lg }}>
        <Field label="Name" value={name} onChangeText={setName} placeholder="z. B. Familie Sommer" maxLength={60} error={error} autoFocus />
        <View style={{ gap: space.sm }}>
          <Txt variant="label" color={paper.inkSoft}>
            Zeichen
          </Txt>
          <EmojiPicker value={emoji} onChange={setEmoji} />
        </View>
      </Note>
    </Screen>
  )
}
