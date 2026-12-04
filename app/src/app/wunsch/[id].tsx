import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, Linking, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import { statusOf, StatusTag } from '../../components/cards'
import { Burst } from '../../components/Celebrate'
import { Screen } from '../../components/Screen'
import { Avatar, Button, ErrorNote, Field, Note, Tag, Tap, Txt } from '../../components/ui'
import { mediaSource } from '../../lib/api'
import { confirm } from '../../lib/confirm'
import { cancelReservation, deleteWish, fetchReservations, fetchWish, reserve, updateReservation, useLoad } from '../../lib/data'
import { formatPrice, hostOf, parsePrice } from '../../lib/format'
import { useSession } from '../../lib/session'
import { cue } from '../../lib/sound'
import { paper, radius, space, themeFor } from '../../lib/theme'
import { useT } from '../../lib/tone'
import { asDoc, idOf, sameId, type Reservation, type User, type Wishlist } from '../../lib/types'

export default function WishDetail() {
  const t = useT()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { user } = useSession()
  const { width } = useWindowDimensions()
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [burst, setBurst] = useState(0)
  const [sharing, setSharing] = useState(false)
  const [share, setShare] = useState('')
  const [cheer, setCheer] = useState(false)

  const { data, loading, error, refreshing, refresh, reload } = useLoad(async () => {
    const wish = await fetchWish(id)
    const listId = idOf(wish.wishlist)
    const reservations: Reservation[] = listId != null ? await fetchReservations(listId).catch(() => []) : []
    return { wish, reservations }
  }, `${id}-${user?.id}`)

  const wish = data?.wish
  const list = asDoc<Wishlist>(wish?.wishlist)
  const theme = themeFor(list?.occasion)
  const isOwner = sameId(list?.owner, user?.id)
  const creator = asDoc<User>(wish?.createdBy)
  const canDelete = Boolean(wish) && (sameId(wish?.createdBy, user?.id) || (isOwner && wish?.kind === 'wunsch'))
  const status = wish && !isOwner ? statusOf(wish.id, data!.reservations, user?.id) : null
  const mine = data?.reservations.find((r) => sameId(r.wish, wish?.id) && sameId(r.user, user?.id)) ?? null
  const sharers = data?.reservations.filter((r) => sameId(r.wish, wish?.id) && r.anteil) ?? []
  const sharedSum = sharers.reduce((s, r) => s + (r.anteil ?? 0), 0)
  const photoWidth = Math.min(width - space.lg * 2 - space.lg * 2, 420)

  const act = async (fn: () => Promise<unknown>, celebrate = false) => {
    setBusy(true)
    setActionError(null)
    try {
      await fn()
      if (celebrate) {
        cue('success')
        setBurst((n) => n + 1)
        setCheer(true)
      } else cue('tap')
      await reload()
    } catch (e) {
      cue('error')
      setActionError(e instanceof Error ? e.message : 'Fehler')
    } finally {
      setBusy(false)
    }
  }

  const takeShare = () => {
    const anteil = parsePrice(share)
    if (!anteil) return setActionError('Bitte einen Betrag eintragen, z. B. 20.')
    setSharing(false)
    void act(() => reserve(wish!.id, anteil), true)
  }

  const remove = async () => {
    if (!wish) return
    if (!(await confirm('Wunsch löschen?', `„${wish.title}“ wird vom Zettel genommen.`, 'Löschen'))) return
    try {
      await deleteWish(wish.id)
      router.back()
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Fehler')
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <Screen occasion={list?.occasion} back title={wish?.title ?? ' '} subtitle={list?.title} refreshing={refreshing} onRefresh={refresh}>
        {loading ? <ActivityIndicator color={theme.onSky} style={{ marginTop: space.xxl }} accessibilityLabel={t('laden')} /> : null}
        {error && !data ? <ErrorNote message={error} onRetry={reload} retryLabel={t('nochmal')} /> : null}

        {wish ? (
          <View style={{ gap: space.lg }}>
            <Note style={{ gap: space.md }}>
              {wish.photos && wish.photos.length > 0 ? (
                <ScrollView horizontal pagingEnabled={wish.photos.length > 1} showsHorizontalScrollIndicator={false} style={{ borderRadius: radius.md }}>
                  {wish.photos.map((p, i) => {
                    const src = mediaSource(p, 'full')
                    return src ? (
                      <Image
                        key={i}
                        source={src}
                        style={{ width: photoWidth, height: photoWidth * 0.75, borderRadius: radius.md, marginRight: wish.photos!.length > 1 ? space.sm : 0, backgroundColor: '#EFE4CF' }}
                        contentFit="cover"
                        transition={250}
                        accessibilityLabel={`Foto ${i + 1} von ${wish.title}`}
                      />
                    ) : null
                  })}
                </ScrollView>
              ) : wish.links?.find((l) => l.image) ? (
                <Image source={{ uri: wish.links.find((l) => l.image)!.image as string }} style={{ width: '100%', height: 200, borderRadius: radius.md, backgroundColor: '#EFE4CF' }} contentFit="contain" transition={250} />
              ) : null}

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                {wish.kind === 'vorschlag' ? <Tag label="Geheime Idee" tone="secret" icon="🤫" /> : null}
                {status ? <StatusTag status={status} /> : null}
                {wish.priority && wish.priority > 1 ? <Tag label={t(`wunsch.prio.${wish.priority as 2 | 3}`)} tone="red" icon="♥" /> : null}
              </View>

              {formatPrice(wish.price) ? <Txt variant="title">{formatPrice(wish.price)}</Txt> : null}
              {wish.description ? <Txt>{wish.description}</Txt> : null}
              {wish.store ? (
                <Txt color={paper.inkSoft}>
                  🏪 {wish.store}
                </Txt>
              ) : null}

              {wish.links?.map((l, i) => (
                <Tap
                  key={l.id ?? i}
                  onPress={() => void Linking.openURL(l.url).catch(() => setActionError('Der Link lässt sich nicht öffnen.'))}
                  accessibilityRole="link"
                  accessibilityLabel={`Im Shop ansehen: ${l.shop ?? hostOf(l.url)}`}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 52, paddingHorizontal: space.md, borderRadius: radius.md, borderWidth: 1.5, borderColor: paper.line, backgroundColor: paper.raised }}>
                  <Text style={{ fontSize: 20 }} allowFontScaling={false}>
                    🛒
                  </Text>
                  <Txt variant="bodyBold" style={{ flex: 1 }} numberOfLines={1}>
                    {l.shop ?? hostOf(l.url)}
                  </Txt>
                  <Txt color={paper.inkSoft}>↗</Txt>
                </Tap>
              ))}

              {creator && wish.kind === 'vorschlag' ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <Avatar avatarKey={creator.avatarKey} name={creator.name} size={30} />
                  <Txt variant="small" color={paper.inkSoft}>
                    Idee von {sameId(creator.id, user?.id) ? 'dir' : creator.name}
                  </Txt>
                </View>
              ) : null}
            </Note>

            {actionError ? <ErrorNote message={actionError} /> : null}

            {/* Schenken: nur für andere sichtbar – der Server liefert dem Wünschenden nichts davon. */}
            {status ? (
              <Note style={{ gap: space.md }}>
                {cheer ? (
                  <Txt variant="heading" center accessibilityLiveRegion="polite">
                    {t('res.erfolg')}
                  </Txt>
                ) : null}

                {status.kind === 'zusammen' ? (
                  <View style={{ gap: space.sm }}>
                    <Txt variant="bodyBold">
                      🤝 {t('res.zusammen', { n: status.count })}
                      {formatPrice(sharedSum) ? ` · ${formatPrice(sharedSum)}${formatPrice(wish.price) ? ` von ${formatPrice(wish.price)}` : ''}` : ''}
                    </Txt>
                    {sharers.map((r) => {
                      const u = asDoc<User>(r.user)
                      return (
                        <View key={String(r.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                          <Avatar avatarKey={u?.avatarKey} name={u?.name} size={30} />
                          <Txt variant="small" style={{ flex: 1 }}>
                            {sameId(r.user, user?.id) ? 'Du' : (u?.name ?? 'Jemand')}
                          </Txt>
                          <Txt variant="small" color={paper.inkSoft}>
                            {formatPrice(r.anteil)}
                          </Txt>
                        </View>
                      )
                    })}
                  </View>
                ) : null}

                {status.kind === 'vergeben' ? <Txt center>{status.bought ? `✅ ${t('res.gekauft')}` : `🔒 ${t('res.vergeben', { name: status.name })}`}</Txt> : null}

                {status.kind === 'frei' && !sharing ? (
                  <>
                    <Button label={t('res.nehmen')} icon="🎁" loading={busy} sound={null} onPress={() => void act(() => reserve(wish.id), true)} />
                    <Button label={t('res.teilen')} icon="🤝" variant="paper" disabled={busy} onPress={() => setSharing(true)} />
                  </>
                ) : null}

                {status.kind === 'zusammen' && !mine && !sharing ? <Button label={t('res.teilen')} icon="🤝" disabled={busy} onPress={() => setSharing(true)} /> : null}

                {sharing ? (
                  <View style={{ gap: space.md }}>
                    <Field label={t('res.anteil')} value={share} onChangeText={setShare} keyboardType="decimal-pad" placeholder="z. B. 20" autoFocus maxLength={8} />
                    <View style={{ flexDirection: 'row', gap: space.sm }}>
                      <Button label={t('abbrechen')} variant="paper" style={{ flex: 1 }} onPress={() => setSharing(false)} />
                      <Button label={t('ok')} style={{ flex: 1 }} sound={null} onPress={takeShare} />
                    </View>
                  </View>
                ) : null}

                {mine ? (
                  <>
                    {mine.status !== 'gekauft' ? (
                      <Button label={t('res.gekauftMarkieren')} icon="✅" loading={busy} sound={null} onPress={() => void act(() => updateReservation(mine.id, { status: 'gekauft' }), true)} />
                    ) : null}
                    <Button label={t('res.zurueck')} variant="paper" small disabled={busy} onPress={() => void act(() => cancelReservation(mine.id)).then(() => setCheer(false))} />
                  </>
                ) : null}
              </Note>
            ) : null}

            {isOwner ? (
              <Txt variant="small" color={theme.onSkySoft} center>
                {t('zettel.eigenHinweis')}
              </Txt>
            ) : null}

            {canDelete ? <Button label={t('loeschen')} variant="ghost" small onPress={() => void remove()} /> : null}
          </View>
        ) : null}
      </Screen>
      <Burst trigger={burst} />
    </View>
  )
}
