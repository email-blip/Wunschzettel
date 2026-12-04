import { View } from 'react-native'
import { avatarKeys } from '../lib/avatars'
import { space } from '../lib/theme'
import { toneLabel } from '../lib/tone'
import type { Tone } from '../lib/types'
import { Avatar, Chip, Tap, Txt, useTheme } from './ui'

/** Avatar-Auswahl: große Tippflächen, die gewählte Figur bekommt einen goldenen Ring. */
export function AvatarPicker({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  const theme = useTheme()
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, justifyContent: 'center' }} accessibilityRole="radiogroup" accessibilityLabel="Avatar auswählen">
      {avatarKeys.map((key) => (
        <Tap
          key={key}
          onPress={() => onChange(key)}
          accessibilityRole="radio"
          accessibilityState={{ selected: value === key }}
          accessibilityLabel={`Avatar ${key}`}
          style={{ padding: 2 }}>
          <Avatar avatarKey={key} size={54} ring={value === key ? theme.gold : 'rgba(0,0,0,0.08)'} />
        </Tap>
      ))}
    </View>
  )
}

const TONE_HINT: Record<Tone, string> = {
  kind: 'Kurze Sätze, große Knöpfe. Für die ganz Jungen.',
  jugend: 'Locker und direkt. Für Jugendliche.',
  erwachsen: 'Witzig-feierlich. Für Erwachsene und Großeltern.',
}

const TONE_ICON: Record<Tone, string> = { kind: '🧸', jugend: '🎧', erwachsen: '🎩' }

export function TonePicker({ value, onChange, only }: { value: Tone; onChange: (tone: Tone) => void; only?: Tone[] }) {
  const tones = only ?? (['kind', 'jugend', 'erwachsen'] as Tone[])
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }} accessibilityRole="radiogroup" accessibilityLabel="Ansprache auswählen">
        {tones.map((t) => (
          <Chip key={t} label={toneLabel[t]} icon={TONE_ICON[t]} selected={value === t} onPress={() => onChange(t)} />
        ))}
      </View>
      <Txt variant="small" color="#6B5D50">
        {TONE_HINT[value]}
      </Txt>
    </View>
  )
}
