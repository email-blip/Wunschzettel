import { router } from 'expo-router'
import { ActivityIndicator, View } from 'react-native'
import { ListCard } from '../../components/cards'
import { Screen } from '../../components/Screen'
import { Button, Empty, ErrorNote, Txt } from '../../components/ui'
import { fetchCircles, fetchLists, useLoad } from '../../lib/data'
import { useSession } from '../../lib/session'
import { seasonalOccasion, space, themeFor } from '../../lib/theme'
import { festiveLine, useT } from '../../lib/tone'
import { sameId } from '../../lib/types'

/** Schenken: die Zettel der anderen. Hier wird heimlich geplant. */
export default function Give() {
  const t = useT()
  const { user, tone } = useSession()
  const theme = themeFor(seasonalOccasion())
  const { data, loading, refreshing, error, refresh, reload } = useLoad(
    async () => {
      const [lists, circles] = await Promise.all([fetchLists(), fetchCircles()])
      return { lists: lists.filter((l) => !sameId(l.owner, user?.id)), circles }
    },
    String(user?.id),
  )

  return (
    <Screen title={t('schenken.titel')} subtitle={t('schenken.unter')} refreshing={refreshing} onRefresh={refresh}>
      <View
        style={{
          borderRadius: 18,
          borderWidth: 1.5,
          borderColor: 'rgba(255,255,255,0.22)',
          borderStyle: 'dashed',
          padding: space.md,
          marginBottom: space.lg,
          flexDirection: 'row',
          gap: space.sm,
          alignItems: 'center',
        }}>
        <Txt style={{ fontSize: 22 }}>{theme.emoji}</Txt>
        <Txt variant="small" color={theme.onSky} style={{ flex: 1 }}>
          {festiveLine(tone)}
        </Txt>
      </View>

      {loading ? <ActivityIndicator color={theme.onSky} style={{ marginTop: space.xxl }} accessibilityLabel={t('laden')} /> : null}
      {error && !data ? <ErrorNote message={error} onRetry={reload} retryLabel={t('nochmal')} /> : null}

      {data && data.lists.length === 0 ? (
        data.circles.length === 0 ? (
          <Empty emoji="🏡" title={t('kreise.leer.titel')} text={t('schenken.keinKreis')}>
            {user?.istKind ? null : (
              <>
                <Button label={t('kreise.neu')} icon="✨" onPress={() => router.push('/kreis/neu')} />
                <Button label={t('kreise.beitreten')} variant="ghost" onPress={() => router.push('/kreis/beitreten')} />
              </>
            )}
          </Empty>
        ) : (
          <Empty emoji="📭" title={t('schenken.leer.titel')} text={t('schenken.leer.text')} />
        )
      ) : null}

      <View style={{ gap: space.md }}>
        {data?.lists.map((list, i) => (
          <ListCard key={String(list.id)} list={list} index={i} onPress={() => router.push(`/zettel/${list.id}`)} />
        ))}
      </View>
    </Screen>
  )
}
