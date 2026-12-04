import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import { SectionTitle, statusOf, useCountdown, WishCard } from '../../components/cards'
import { Screen } from '../../components/Screen'
import { Avatar, Button, Chip, Empty, ErrorNote, Note, Txt } from '../../components/ui'
import { confirm } from '../../lib/confirm'
import { deleteList, fetchCircles, fetchList, fetchReservations, fetchWishes, updateList, useLoad } from '../../lib/data'
import { formatDate } from '../../lib/format'
import { useSession } from '../../lib/session'
import { cue } from '../../lib/sound'
import { fonts, paper, space, themeFor } from '../../lib/theme'
import { useT } from '../../lib/tone'
import { asDoc, idOf, sameId, type Id, type User } from '../../lib/types'

export default function ListDetail() {
  const t = useT()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { user } = useSession()
  const countdownOf = useCountdown()
  const [actionError, setActionError] = useState<string | null>(null)

  const { data, loading, refreshing, error, refresh, reload } = useLoad(async () => {
    const [list, wishes, reservations, circles] = await Promise.all([fetchList(id), fetchWishes(id), fetchReservations(id), fetchCircles()])
    return { list, wishes, reservations, circles }
  }, `${id}-${user?.id}`)

  const list = data?.list
  const theme = themeFor(list?.occasion)
  const owner = asDoc<User>(list?.owner)
  const isOwner = sameId(list?.owner, user?.id)
  const isManager = !isOwner && sameId(owner?.managedBy, user?.id)
  const canEdit = isOwner || isManager
  const wishes = data?.wishes.filter((w) => w.kind === 'wunsch') ?? []
  const ideas = data?.wishes.filter((w) => w.kind === 'vorschlag') ?? []
  const countdown = countdownOf(list?.eventDate)
  const shared = (list?.circles ?? []).map((c) => idOf(c)).filter((x): x is Id => x != null)

  const toggleCircle = async (circleId: Id) => {
    if (!list) return
    setActionError(null)
    const next = shared.some((c) => sameId(c, circleId)) ? shared.filter((c) => !sameId(c, circleId)) : [...shared, circleId]
    try {
      await updateList(list.id, { circles: next })
      cue('success')
      await reload()
    } catch (e) {
      cue('error')
      setActionError(e instanceof Error ? e.message : 'Fehler')
    }
  }

  const remove = async () => {
    if (!list) return
    if (!(await confirm('Zettel löschen?', `„${list.title}“ und alle Wünsche darauf werden gelöscht.`, 'Löschen'))) return
    try {
      await deleteList(list.id)
      router.back()
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Fehler')
    }
  }

  const addWish = (kind: 'wunsch' | 'vorschlag') => router.push({ pathname: '/wunsch/neu', params: { list: String(id), kind } })

  return (
    <Screen
      occasion={list?.occasion}
      back
      title={list?.title ?? ' '}
      subtitle={owner && !isOwner ? `von ${owner.name}` : undefined}
      right={owner && !isOwner ? <Avatar avatarKey={owner.avatarKey} name={owner.name} size={46} ring={theme.gold} /> : undefined}
      refreshing={refreshing}
      onRefresh={refresh}
      footer={
        list ? (
          isOwner ? (
            <Button label={t('zettel.wunschNeu')} icon="✍️" sound="open" onPress={() => addWish('wunsch')} />
          ) : isManager ? (
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <Button label={t('zettel.wunschNeu')} icon="✍️" style={{ flex: 1 }} sound="open" onPress={() => addWish('wunsch')} />
              <Button label={t('zettel.ideeNeu')} icon="🤫" variant="ghost" style={{ flex: 1 }} sound="secret" onPress={() => addWish('vorschlag')} />
            </View>
          ) : (
            <Button label={t('zettel.ideeNeu')} icon="🤫" sound="secret" onPress={() => addWish('vorschlag')} />
          )
        ) : undefined
      }>
      {loading ? <ActivityIndicator color={theme.onSky} style={{ marginTop: space.xxl }} accessibilityLabel={t('laden')} /> : null}
      {error && !data ? <ErrorNote message={error} onRetry={reload} retryLabel={t('nochmal')} /> : null}

      {list ? (
        <>
          {/* Countdown-Stempel + Geheimhaltungs-Hinweis */}
          <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center', marginBottom: space.lg }}>
            {countdown ? (
              <View
                accessible
                accessibilityLabel={countdown}
                style={{ borderWidth: 3, borderColor: theme.gold, borderStyle: 'dashed', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, transform: [{ rotate: '-4deg' }] }}>
                <Text allowFontScaling={false} style={{ fontFamily: fonts.display, fontSize: 17, color: theme.gold, textAlign: 'center' }}>
                  {theme.emoji} {countdown}
                </Text>
                {list.eventDate ? (
                  <Text allowFontScaling={false} style={{ fontFamily: fonts.body, fontSize: 12, color: theme.onSkySoft, textAlign: 'center' }}>
                    {formatDate(list.eventDate)}
                  </Text>
                ) : null}
              </View>
            ) : null}
            <Txt variant="small" color={theme.onSkySoft} style={{ flex: 1 }}>
              {isOwner ? t('zettel.eigenHinweis') : t('zettel.geheimHinweis', { name: owner?.name ?? '' })}
            </Txt>
          </View>

          {actionError ? <ErrorNote message={actionError} /> : null}

          {wishes.length === 0 && ideas.length === 0 ? (
            <Empty emoji={isOwner ? '🪶' : '🤔'} title={isOwner ? t('zettel.leer.eigen') : t('zettel.leer.fremd', { name: owner?.name ?? '' })} />
          ) : null}

          {wishes.length > 0 ? (
            <View style={{ gap: space.md }}>
              {wishes.map((w, i) => (
                <WishCard
                  key={String(w.id)}
                  wish={w}
                  index={i}
                  status={isOwner ? null : statusOf(w.id, data!.reservations, user?.id)}
                  onPress={() => router.push(`/wunsch/${w.id}`)}
                />
              ))}
            </View>
          ) : null}

          {!isOwner && ideas.length > 0 ? (
            <>
              <SectionTitle color={theme.onSkySoft}>{`🤫 ${t('zettel.ideen')}`}</SectionTitle>
              <View style={{ gap: space.md }}>
                {ideas.map((w, i) => (
                  <WishCard key={String(w.id)} wish={w} index={i} status={statusOf(w.id, data!.reservations, user?.id)} onPress={() => router.push(`/wunsch/${w.id}`)} />
                ))}
              </View>
            </>
          ) : null}

          {canEdit ? (
            <>
              <SectionTitle color={theme.onSkySoft}>Freigegeben für</SectionTitle>
              <Note style={{ gap: space.md }}>
                {data!.circles.length === 0 ? (
                  <Txt variant="small" color={paper.inkSoft}>
                    Noch kein Kreis. Gründe einen unter „{t('tab.kreise')}“, dann kannst du den Zettel teilen.
                  </Txt>
                ) : (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                    {data!.circles.map((c) => (
                      <Chip key={String(c.id)} label={c.name} icon={c.emoji ?? '🏡'} selected={shared.some((x) => sameId(x, c.id))} onPress={() => void toggleCircle(c.id)} />
                    ))}
                  </View>
                )}
                <Button label="Zettel löschen" variant="danger" small onPress={() => void remove()} />
              </Note>
            </>
          ) : null}
        </>
      ) : null}
    </Screen>
  )
}
