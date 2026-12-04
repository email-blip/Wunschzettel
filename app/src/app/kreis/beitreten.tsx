import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { Burst } from '../../components/Celebrate'
import { Screen } from '../../components/Screen'
import { Button, Chip, Field, Note, Txt } from '../../components/ui'
import { fetchChildren, joinCircle, useLoad } from '../../lib/data'
import { formatCode } from '../../lib/format'
import { useSession } from '../../lib/session'
import { cue } from '../../lib/sound'
import { fonts, paper, space } from '../../lib/theme'
import { useT } from '../../lib/tone'
import { sameId, type Id, type User } from '../../lib/types'

const clean = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)

export default function JoinCircle() {
  const t = useT()
  const { user } = useSession()
  const params = useLocalSearchParams<{ code?: string }>()
  const [code, setCode] = useState(clean(params.code ?? ''))
  const [kids, setKids] = useState<Id[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [burst, setBurst] = useState(0)
  const { data: children } = useLoad<User[]>(() => (user && !user.istKind ? fetchChildren(user.id) : Promise.resolve([])), String(user?.id))

  const submit = async () => {
    if (code.length < 6) return setError('Der Code hat 8 Zeichen.')
    setBusy(true)
    setError(null)
    try {
      const res = await joinCircle(code, kids)
      cue('join')
      setBurst((n) => n + 1)
      setTimeout(() => router.replace(`/kreis/${res.doc.id}`), 900)
    } catch (e) {
      cue('error')
      setError(e instanceof Error ? e.message : 'Fehler')
      setBusy(false)
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <Screen back title={t('kreise.beitreten')} footer={<Button label={burst ? t('kreis.beitreten.ok') : t('ok')} icon="🗝️" onPress={() => void submit()} loading={busy && !burst} disabled={Boolean(burst)} sound={null} />}>
        <Note style={{ gap: space.lg }}>
          <Field
            label={t('kreis.code')}
            value={formatCode(code)}
            onChangeText={(v) => setCode(clean(v))}
            placeholder="ABCD-EFGH"
            autoCapitalize="characters"
            autoCorrect={false}
            autoFocus
            maxLength={9}
            error={error}
            style={{ fontFamily: fonts.display, fontSize: 28, letterSpacing: 4, textAlign: 'center' }}
            onSubmitEditing={() => void submit()}
          />
          {children && children.length > 0 ? (
            <View style={{ gap: space.sm }}>
              <Txt variant="label" color={paper.inkSoft}>
                Kinder gleich mitnehmen
              </Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                {children.map((c) => {
                  const on = kids.some((k) => sameId(k, c.id))
                  return <Chip key={String(c.id)} label={c.name} icon="🧸" selected={on} onPress={() => setKids((cur) => (on ? cur.filter((k) => !sameId(k, c.id)) : [...cur, c.id]))} />
                })}
              </View>
            </View>
          ) : null}
        </Note>
      </Screen>
      <Burst trigger={burst} />
    </View>
  )
}
