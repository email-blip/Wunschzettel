import { router } from 'expo-router'
import { useEffect } from 'react'
import { Text, View } from 'react-native'
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import { Screen } from '../../components/Screen'
import { Button, Note, Txt, useTheme } from '../../components/ui'
import { space } from '../../lib/theme'

/** Der schwebende Wunschzettel mit Siegel – das Erkennungszeichen der App. */
function Hero() {
  const theme = useTheme()
  const reduced = useReducedMotion()
  const float = useSharedValue(0)
  useEffect(() => {
    if (reduced) return
    float.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
    )
  }, [float, reduced])
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: -10 * float.value }, { rotate: `${-4 + float.value * 3}deg` }],
  }))
  return (
    <Animated.View style={[{ alignSelf: 'center', marginVertical: space.xl }, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Note style={{ width: 210, paddingVertical: space.xl, gap: 10 }}>
        <Txt variant="heading" center>
          Lieber Weihnachtsmann,
        </Txt>
        {[0.92, 0.7, 0.84, 0.5].map((w, i) => (
          <View key={i} style={{ height: 7, borderRadius: 4, width: `${w * 100}%`, backgroundColor: '#E6D8BE' }} />
        ))}
        <View
          style={{
            position: 'absolute',
            right: -16,
            bottom: -16,
            width: 62,
            height: 62,
            borderRadius: 31,
            backgroundColor: theme.accent,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 3,
            borderColor: '#8F1F1C',
            transform: [{ rotate: '14deg' }],
          }}>
          <Text style={{ fontSize: 28, color: theme.gold }} allowFontScaling={false}>
            ★
          </Text>
        </View>
      </Note>
    </Animated.View>
  )
}

export default function Welcome() {
  return (
    <Screen
      occasion="weihnachten"
      footer={
        <>
          <Button label="Los geht's" icon="✨" sound="open" onPress={() => router.push('/registrieren')} />
          <Button label="Ich habe schon ein Konto" variant="ghost" onPress={() => router.push('/anmelden')} />
        </>
      }>
      <Animated.View entering={FadeInDown.duration(500)}>
        <Txt variant="display" color="#FBF3E4" style={{ marginTop: space.xl }} accessibilityRole="header">
          Wunschwichtel
        </Txt>
        <Txt color="#B9D3C6" style={{ marginTop: 4 }}>
          Für die ganze Familie. Von ganz klein bis ganz weise.
        </Txt>
      </Animated.View>
      <Hero />
      <Animated.View entering={FadeInDown.delay(250).duration(500)} style={{ gap: space.md }}>
        {[
          ['🎁', 'Wünsche mit Foto und Link zum Laden'],
          ['🤫', 'Heimlich reservieren, nichts doppelt schenken'],
          ['👨‍👩‍👧‍👦', 'Ein Kreis für Familie, einer für Freunde'],
        ].map(([icon, text]) => (
          <View key={text} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Text style={{ fontSize: 26 }} allowFontScaling={false}>
              {icon}
            </Text>
            <Txt color="#FBF3E4" style={{ flex: 1 }}>
              {text}
            </Txt>
          </View>
        ))}
      </Animated.View>
    </Screen>
  )
}
