import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { ListCard, SectionTitle } from '../components/cards'
import { Screen } from '../components/Screen'
import { Button, Empty, ErrorNote, Note, Txt } from '../components/ui'
import { fetchLists, linkPreview, useLoad } from '../lib/data'
import { formatPrice, hostOf } from '../lib/format'
import { useSession } from '../lib/session'
import { getPendingShare, parseShare, setPendingShare, subscribeShare } from '../lib/share'
import { paper, radius, seasonalOccasion, space, themeFor } from '../lib/theme'
import { useT } from '../lib/tone'
import { asDoc, sameId, type LinkPreview, type User, type Wishlist } from '../lib/types'

/** Ziel für etwas, das aus eBay, Amazon, Safari, Fotos … geteilt wurde: Zettel aussuchen, dann Wunsch prüfen. */
export default function ShareTarget() {
  const t = useT()
  const { user } = useSession()
  const theme = themeFor(seasonalOccasion())
  const pending = useSyncExternalStore(subscribeShare, getPendingShare, getPendingShare)
  // Auch per Link erreichbar: wunschzettel://teilen?url=…&titel=…
  const params = useLocalSearchParams<{ url?: string; titel?: string }>()
  const fromLink = useMemo(() => parseShare({ webUrl: params.url ?? null, text: params.titel ?? null }), [params.url, params.titel])
  const shared = pending ?? fromLink
  const [preview, setPreview] = useState<LinkPreview | null>(null)

  const { data, loading, error, reload } = useLoad(async () => {
    const lists = (await fetchLists()).filter((l) => l.status !== 'archiviert')
    const own = lists.filter((l) => sameId(l.owner, user?.id))
    const kids = lists.filter((l) => sameId(asDoc<User>(l.owner)?.managedBy, user?.id))
    const others = lists.filter((l) => !own.includes(l) && !kids.includes(l))
    return { own, kids, others }
  }, String(user?.id))

  // Vorschau nur zur Orientierung; scheitert sie (Shop blockt), bleibt der Link trotzdem erhalten.
  const url = shared?.url ?? null
  useEffect(() => {
    if (!url) return
    let alive = true
    linkPreview(url)
      .then((p) => alive && setPreview(p))
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [url])

  const cancel = () => {
    setPendingShare(null)
    if (router.canGoBack()) router.back()
    else router.replace('/')
  }

  const choose = (list: Wishlist, secret: boolean) => {
    setPendingShare(shared)
    router.replace({ pathname: '/wunsch/neu', params: { list: String(list.id), shared: '1', ...(secret ? { kind: 'vorschlag' } : {}) } })
  }

  if (!shared) {
    return (
      <Screen back title={t('teilen.titel')}>
        <Empty emoji="📭" title="Nichts zum Aufschreiben" text="Teile ein Produkt oder ein Bild aus einer anderen App mit dem Wunschwichtel." />
      </Screen>
    )
  }

  const title = shared.title || preview?.title || (url ? hostOf(url) : t('teilen.bild'))
  const thumb = shared.images[0]?.uri ?? preview?.image ?? null
  const empty = data && data.own.length + data.kids.length + data.others.length === 0

  const section = (label: string, lists: Wishlist[], secret: boolean, showOwner: boolean) =>
    lists.length === 0 ? null : (
      <>
        <SectionTitle color={theme.onSkySoft}>{label}</SectionTitle>
        <View style={{ gap: space.md }}>
          {lists.map((list, i) => (
            <ListCard key={String(list.id)} list={list} index={i} showOwner={showOwner} onPress={() => choose(list, secret)} />
          ))}
        </View>
      </>
    )

  return (
    <Screen title={t('teilen.titel')} subtitle={t('teilen.unter')} footer={<Button label={t('teilen.verwerfen')} variant="ghost" onPress={cancel} />}>
      <Note style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }} tilt={-0.6}>
        {thumb ? (
          <Image source={{ uri: thumb }} style={{ width: 72, height: 72, borderRadius: radius.md, backgroundColor: paper.line }} contentFit="cover" accessibilityIgnoresInvertColors />
        ) : null}
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="bodyBold" numberOfLines={3}>
            {title}
          </Txt>
          <Txt variant="small" color={paper.inkSoft} numberOfLines={1}>
            {[url ? (preview?.shop ?? hostOf(url)) : null, formatPrice(preview?.price), shared.images.length > 1 ? `${shared.images.length} Bilder` : null].filter(Boolean).join(' · ')}
          </Txt>
        </View>
      </Note>

      {loading ? <ActivityIndicator color={theme.onSky} style={{ marginTop: space.xxl }} accessibilityLabel={t('laden')} /> : null}
      {error && !data ? (
        <View style={{ marginTop: space.md }}>
          <ErrorNote message={error} onRetry={reload} retryLabel={t('nochmal')} />
        </View>
      ) : null}

      {empty ? (
        <Empty emoji="📜" title={t('teilen.leer.titel')} text={t('teilen.leer.text')}>
          <Button label={t('meine.neu')} icon="✍️" sound="open" onPress={() => router.push('/zettel/neu')} />
        </Empty>
      ) : null}

      {data ? (
        <>
          {section(t('teilen.meine'), data.own, false, false)}
          {section(t('teilen.kinder'), data.kids, false, true)}
          {section(t('teilen.andere'), data.others, true, true)}
        </>
      ) : null}
    </Screen>
  )
}
