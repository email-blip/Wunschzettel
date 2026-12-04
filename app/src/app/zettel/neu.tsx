import { router, useLocalSearchParams } from 'expo-router'
import { useMemo, useState } from 'react'
import { View } from 'react-native'
import { Screen } from '../../components/Screen'
import { Avatar, Button, Chip, Field, Note, Tap, Txt } from '../../components/ui'
import { createList, fetchChildren, fetchCircles, useLoad } from '../../lib/data'
import { defaultEventDate, formatDate, parseDate } from '../../lib/format'
import { useSession } from '../../lib/session'
import { cue } from '../../lib/sound'
import { occasionOrder, paper, seasonalOccasion, space, themes } from '../../lib/theme'
import { useT } from '../../lib/tone'
import { sameId, type Id, type Occasion, type User } from '../../lib/types'

export default function NewList() {
  const t = useT()
  const { user } = useSession()
  const params = useLocalSearchParams<{ owner?: string }>()
  const season = seasonalOccasion()
  const [occasion, setOccasion] = useState<Occasion>(season === 'sonstiges' ? 'geburtstag' : season === 'nikolaus' ? 'weihnachten' : season)
  const [ownerId, setOwnerId] = useState<Id | null>(params.owner ?? user?.id ?? null)
  const [title, setTitle] = useState('')
  const [dateInput, setDateInput] = useState<string | null>(null)
  const [circleIds, setCircleIds] = useState<Id[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { data } = useLoad(async () => {
    const [circles, children] = await Promise.all([
      fetchCircles(),
      user && !user.istKind ? fetchChildren(user.id) : Promise.resolve([] as User[]),
    ])
    return { circles, children }
  }, String(user?.id))

  const owners: User[] = useMemo(() => (user ? [user, ...(data?.children ?? [])] : []), [user, data])
  const owner = owners.find((o) => sameId(o.id, ownerId)) ?? user

  // Kreise: standardmäßig alle teilen – der häufigste Fall, ein Tipp weniger.
  const selected: Id[] = circleIds ?? data?.circles.map((c) => c.id) ?? []
  // Datum folgt dem Anlass, solange niemand es von Hand geändert hat.
  const date = dateInput ?? formatDate(defaultEventDate(occasion, new Date(), owner?.geburtstag)) ?? ''

  const toggle = (id: Id) => setCircleIds(selected.some((c) => sameId(c, id)) ? selected.filter((c) => !sameId(c, id)) : [...selected, id])

  const submit = async () => {
    const eventDate = date.trim() ? parseDate(date) : null
    if (date.trim() && !eventDate) return setError('Bitte das Datum so schreiben: 24.12.2026')
    setBusy(true)
    setError(null)
    try {
      const doc = await createList({
        occasion,
        ...(title.trim() ? { title: title.trim() } : {}),
        ...(eventDate ? { eventDate } : {}),
        ...(owner && !sameId(owner.id, user?.id) ? { owner: owner.id } : {}),
        circles: selected,
      })
      cue('success')
      router.replace(`/zettel/${doc.id}`)
    } catch (e) {
      cue('error')
      setError(e instanceof Error ? e.message : 'Fehler')
      setBusy(false)
    }
  }

  return (
    <Screen
      occasion={occasion}
      back
      title={t('meine.neu')}
      footer={<Button label={t('speichern')} icon={themes[occasion].emoji} onPress={() => void submit()} loading={busy} sound={null} />}>
      <Note style={{ gap: space.lg }}>
        {owners.length > 1 ? (
          <View style={{ gap: space.sm }}>
            <Txt variant="label" color={paper.inkSoft}>
              Für wen?
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }} accessibilityRole="radiogroup">
              {owners.map((o) => {
                const on = sameId(o.id, owner?.id)
                return (
                  <Tap key={String(o.id)} onPress={() => setOwnerId(o.id)} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={o.name} style={{ alignItems: 'center', gap: 4, width: 76 }}>
                    <Avatar avatarKey={o.avatarKey} name={o.name} size={56} ring={on ? themes[occasion].gold : 'rgba(0,0,0,0.08)'} />
                    <Txt variant="small" numberOfLines={1} style={{ fontFamily: on ? 'AtkinsonHyperlegible_700Bold' : undefined }}>
                      {sameId(o.id, user?.id) ? 'Ich' : o.name}
                    </Txt>
                  </Tap>
                )
              })}
            </View>
          </View>
        ) : null}

        <View style={{ gap: space.sm }}>
          <Txt variant="label" color={paper.inkSoft}>
            Anlass
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {occasionOrder.map((key) => (
              <Chip key={key} label={themes[key].label} icon={themes[key].emoji} selected={occasion === key} onPress={() => setOccasion(key)} />
            ))}
          </View>
        </View>

        <Field label="Name des Zettels" value={title} onChangeText={setTitle} placeholder={`${themes[occasion].label} ${new Date().getFullYear()}`} hint="Darf leer bleiben." maxLength={80} />

        <Field
          label="Wann ist es so weit?"
          value={date}
          onChangeText={setDateInput}
          placeholder="TT.MM.JJJJ"
          keyboardType="numbers-and-punctuation"
          hint="Für den Countdown. Darf leer bleiben."
        />

        <View style={{ gap: space.sm }}>
          <Txt variant="label" color={paper.inkSoft}>
            Wer darf den Zettel sehen?
          </Txt>
          {data && data.circles.length === 0 ? (
            <Txt variant="small" color={paper.inkSoft}>
              Noch kein Kreis. Der Zettel bleibt privat, bis du ihn für einen Kreis freigibst.
            </Txt>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {data?.circles.map((c) => (
                <Chip key={String(c.id)} label={c.name} icon={c.emoji ?? '🏡'} selected={selected.some((x) => sameId(x, c.id))} onPress={() => toggle(c.id)} />
              ))}
            </View>
          )}
        </View>

        {error ? (
          <Txt variant="small" color={paper.danger} accessibilityRole="alert">
            {error}
          </Txt>
        ) : null}
      </Note>
    </Screen>
  )
}
