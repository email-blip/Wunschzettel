import { router } from 'expo-router'
import { ActivityIndicator, Text, View } from 'react-native'
import { Rise } from '../../components/cards'
import { Screen } from '../../components/Screen'
import { Button, Empty, ErrorNote, Note, Tap, Txt } from '../../components/ui'
import { fetchCircles, useLoad } from '../../lib/data'
import { useSession } from '../../lib/session'
import { paper, seasonalOccasion, space, themeFor } from '../../lib/theme'
import { useT } from '../../lib/tone'

export default function Circles() {
  const t = useT()
  const { user } = useSession()
  const theme = themeFor(seasonalOccasion())
  const { data, loading, refreshing, error, refresh, reload } = useLoad(fetchCircles, String(user?.id))
  const isChild = Boolean(user?.istKind)

  return (
    <Screen
      title={t('kreise.titel')}
      subtitle={t('kreise.unter')}
      refreshing={refreshing}
      onRefresh={refresh}
      footer={
        isChild ? undefined : (
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button label={t('kreise.neu')} icon="✨" style={{ flex: 1 }} sound="open" onPress={() => router.push('/kreis/neu')} />
            <Button label={t('kreise.beitreten')} variant="ghost" style={{ flex: 1 }} sound="open" onPress={() => router.push('/kreis/beitreten')} />
          </View>
        )
      }>
      {loading ? <ActivityIndicator color={theme.onSky} style={{ marginTop: space.xxl }} accessibilityLabel={t('laden')} /> : null}
      {error && !data ? <ErrorNote message={error} onRetry={reload} retryLabel={t('nochmal')} /> : null}
      {data && data.length === 0 ? <Empty emoji="🏡" title={t('kreise.leer.titel')} text={t('kreise.leer.text')} /> : null}

      <View style={{ gap: space.md }}>
        {data?.map((circle, i) => (
          <Rise key={String(circle.id)} index={i}>
            <Tap onPress={() => router.push(`/kreis/${circle.id}`)} sound="open" accessibilityLabel={`Kreis ${circle.name}`}>
              <Note style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: '#EFE4CF', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 30 }} allowFontScaling={false}>
                    {circle.emoji || '🏡'}
                  </Text>
                </View>
                <Txt variant="heading" style={{ flex: 1 }} numberOfLines={2}>
                  {circle.name}
                </Txt>
                <Txt color={paper.inkSoft} style={{ fontSize: 24 }}>
                  ›
                </Txt>
              </Note>
            </Tap>
          </Rise>
        ))}
      </View>
    </Screen>
  )
}
