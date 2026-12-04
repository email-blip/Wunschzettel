import { Image } from 'expo-image'
import { Text, View } from 'react-native'
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated'
import { mediaSource } from '../lib/api'
import { daysUntil, formatPrice, hostOf } from '../lib/format'
import { fonts, paper, radius, space, themeFor } from '../lib/theme'
import { useT } from '../lib/tone'
import { asDoc, sameId, type Id, type Reservation, type User, type Wish, type Wishlist } from '../lib/types'
import { Avatar, Note, Tag, Tap, Txt } from './ui'

/** Gestaffeltes Einblenden von Listen-Karten (aus bei „Bewegung reduzieren“). */
export function Rise({ index = 0, children }: { index?: number; children: React.ReactNode }) {
  const reduced = useReducedMotion()
  if (reduced) return <View>{children}</View>
  return <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 55).duration(380)}>{children}</Animated.View>
}

export function useCountdown() {
  const t = useT()
  return (iso?: string | null): string | null => {
    const n = daysUntil(iso)
    if (n == null || n < 0) return null
    if (n === 0) return t('zettel.heute')
    if (n === 1) return t('zettel.morgen')
    return t('zettel.tage', { n })
  }
}

/** Ein Wunschzettel als Briefumschlag mit Anlass-Stempel. */
export function ListCard({ list, onPress, showOwner = true, index = 0 }: { list: Wishlist; onPress: () => void; showOwner?: boolean; index?: number }) {
  const theme = themeFor(list.occasion)
  const owner = asDoc<User>(list.owner)
  const countdown = useCountdown()(list.eventDate)
  return (
    <Rise index={index}>
      <Tap onPress={onPress} sound="open" accessibilityLabel={`${list.title}${owner ? `, von ${owner.name}` : ''}${countdown ? `, ${countdown}` : ''}`}>
        <Note style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingRight: space.md }} tilt={index % 2 ? 0.6 : -0.6}>
          {showOwner && owner ? <Avatar avatarKey={owner.avatarKey} name={owner.name} size={52} ring={theme.accent} /> : null}
          <View style={{ flex: 1, gap: 2 }}>
            {showOwner && owner ? (
              <Txt variant="label" color={paper.inkSoft} numberOfLines={1}>
                {owner.name}
              </Txt>
            ) : null}
            <Txt variant="heading" numberOfLines={2}>
              {list.title}
            </Txt>
            {countdown ? <Tag label={countdown} tone="gold" icon="⏳" /> : null}
          </View>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              width: 58,
              height: 66,
              borderRadius: 8,
              backgroundColor: theme.sky[1],
              borderWidth: 3,
              borderColor: paper.raised,
              borderStyle: 'dashed',
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ rotate: '5deg' }],
            }}>
            <Text style={{ fontSize: 28 }} allowFontScaling={false}>
              {theme.emoji}
            </Text>
          </View>
        </Note>
      </Tap>
    </Rise>
  )
}

export type WishStatus =
  | { kind: 'frei' }
  | { kind: 'meins'; bought: boolean; reservation: Reservation }
  | { kind: 'vergeben'; name: string; bought: boolean }
  | { kind: 'zusammen'; count: number; mine: Reservation | null }

/** Fasst die Reservierungen eines Wunsches zusammen – aus Sicht des Schenkenden. */
export function statusOf(wishId: Id, reservations: Reservation[], meId: Id | undefined): WishStatus {
  const rs = reservations.filter((r) => sameId(r.wish, wishId))
  if (!rs.length) return { kind: 'frei' }
  const mine = rs.find((r) => sameId(r.user, meId)) ?? null
  const shared = rs.every((r) => r.anteil != null && r.anteil > 0)
  if (shared) return { kind: 'zusammen', count: rs.length, mine }
  if (mine) return { kind: 'meins', bought: mine.status === 'gekauft', reservation: mine }
  const first = rs[0]
  return { kind: 'vergeben', name: asDoc<User>(first.user)?.name ?? 'Jemand', bought: first.status === 'gekauft' }
}

export function StatusTag({ status }: { status: WishStatus }) {
  const t = useT()
  if (status.kind === 'frei') return <Tag label={t('res.frei')} tone="green" icon="🎁" />
  if (status.kind === 'meins') return <Tag label={status.bought ? t('res.gekauft') : t('res.meins')} tone="gold" icon={status.bought ? '✅' : '🤫'} />
  if (status.kind === 'zusammen') return <Tag label={t('res.zusammen', { n: status.count })} tone="gold" icon="🤝" />
  return <Tag label={status.bought ? t('res.gekauft') : t('res.vergeben', { name: status.name })} tone="neutral" icon={status.bought ? '✅' : '🔒'} />
}

const HEARTS = ['', '♥', '♥♥', '♥♥♥']

export function WishCard({ wish, onPress, status, index = 0 }: { wish: Wish; onPress: () => void; status?: WishStatus | null; index?: number }) {
  const photo = wish.photos?.[0]
  const src = mediaSource(photo, 'thumb') ?? (wish.links?.find((l) => l.image)?.image ? { uri: wish.links.find((l) => l.image)!.image as string } : null)
  const price = formatPrice(wish.price)
  const shop = wish.links?.[0] ? (wish.links[0].shop ?? hostOf(wish.links[0].url)) : wish.store
  const secret = wish.kind === 'vorschlag'
  const taken = status && (status.kind === 'vergeben' || (status.kind === 'meins' && status.bought))
  return (
    <Rise index={index}>
      <Tap onPress={onPress} sound="open" accessibilityLabel={`${wish.title}${price ? `, ${price}` : ''}`}>
        <Note style={{ flexDirection: 'row', gap: space.md, padding: space.md, opacity: taken ? 0.82 : 1 }}>
          <View style={{ width: 84, height: 84, borderRadius: radius.md, backgroundColor: '#EFE4CF', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            {src ? (
              <Image source={src} style={{ width: 84, height: 84 }} contentFit="cover" transition={200} accessibilityIgnoresInvertColors />
            ) : (
              <Text style={{ fontSize: 36 }} allowFontScaling={false}>
                {secret ? '🤫' : '🎁'}
              </Text>
            )}
          </View>
          <View style={{ flex: 1, gap: 4, justifyContent: 'center' }}>
            <Txt variant="bodyBold" numberOfLines={2} style={{ fontFamily: fonts.displayMedium, fontSize: 18 }}>
              {wish.title}
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              {price ? <Txt variant="small" color={paper.inkSoft} style={{ fontFamily: fonts.bodyBold }}>{price}</Txt> : null}
              {shop ? (
                <Txt variant="small" color={paper.inkSoft} numberOfLines={1} style={{ flexShrink: 1 }}>
                  {price ? '· ' : ''}
                  {shop}
                </Txt>
              ) : null}
              {wish.priority && wish.priority > 1 ? (
                <Text style={{ color: '#C8302C', fontSize: 13 }} accessibilityLabel={`Priorität ${wish.priority} von 3`}>
                  {HEARTS[wish.priority]}
                </Text>
              ) : null}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {secret ? <Tag label="Geheime Idee" tone="secret" icon="🤫" /> : null}
              {status ? <StatusTag status={status} /> : null}
            </View>
          </View>
        </Note>
      </Tap>
    </Rise>
  )
}

/** Abschnitts-Überschrift direkt auf dem Himmel. */
export function SectionTitle({ children, color }: { children: string; color: string }) {
  return (
    <Txt variant="label" color={color} style={{ marginTop: space.xl, marginBottom: space.sm }} accessibilityRole="header">
      {children}
    </Txt>
  )
}
