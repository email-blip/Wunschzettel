import { router } from 'expo-router'
import { ActivityIndicator, View } from 'react-native'
import { ListCard, SectionTitle } from '../../components/cards'
import { Screen } from '../../components/Screen'
import { Button, Empty, ErrorNote } from '../../components/ui'
import { fetchLists, useLoad } from '../../lib/data'
import { useSession } from '../../lib/session'
import { seasonalOccasion, space, themeFor } from '../../lib/theme'
import { useT } from '../../lib/tone'
import { asDoc, sameId, type User } from '../../lib/types'

/** Meine Zettel – und, für Eltern, die Zettel der eigenen Kinder. */
export default function Mine() {
  const t = useT()
  const { user } = useSession()
  const theme = themeFor(seasonalOccasion())
  const { data, loading, refreshing, error, refresh, reload } = useLoad(async () => {
    const lists = await fetchLists()
    return {
      own: lists.filter((l) => sameId(l.owner, user?.id)),
      kids: lists.filter((l) => sameId(asDoc<User>(l.owner)?.managedBy, user?.id)),
    }
  }, String(user?.id))

  return (
    <Screen
      title={t('meine.titel')}
      subtitle={t('meine.unter')}
      refreshing={refreshing}
      onRefresh={refresh}
      footer={<Button label={t('meine.neu')} icon="✍️" sound="open" onPress={() => router.push('/zettel/neu')} />}>
      {loading ? <ActivityIndicator color={theme.onSky} style={{ marginTop: space.xxl }} accessibilityLabel={t('laden')} /> : null}
      {error && !data ? <ErrorNote message={error} onRetry={reload} retryLabel={t('nochmal')} /> : null}
      {data && data.own.length === 0 ? <Empty emoji="📜" title={t('meine.leer.titel')} text={t('meine.leer.text')} /> : null}

      <View style={{ gap: space.md }}>
        {data?.own.map((list, i) => (
          <ListCard key={String(list.id)} list={list} index={i} showOwner={false} onPress={() => router.push(`/zettel/${list.id}`)} />
        ))}
      </View>

      {data && data.kids.length > 0 ? (
        <>
          <SectionTitle color={theme.onSkySoft}>{t('meine.kinder')}</SectionTitle>
          <View style={{ gap: space.md }}>
            {data.kids.map((list, i) => (
              <ListCard key={String(list.id)} list={list} index={i} onPress={() => router.push(`/zettel/${list.id}`)} />
            ))}
          </View>
        </>
      ) : null}
    </Screen>
  )
}
