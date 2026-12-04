import { useEffect, useMemo } from 'react'
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { fonts, paper } from '../lib/theme'
import { useTheme } from './ui'

// ── Funken-Explosion (Reservierung geglückt, Kreis beigetreten …) ──
function Spark({ angle, distance, glyph, color, delay, size }: { angle: number; distance: number; glyph: string; color: string; delay: number; size: number }) {
  const p = useSharedValue(0)
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) }))
  }, [delay, p])
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.1, 0.7, 1], [0, 1, 1, 0]),
    transform: [
      { translateX: Math.cos(angle) * distance * p.value },
      { translateY: Math.sin(angle) * distance * p.value + 90 * p.value * p.value },
      { rotate: `${p.value * 260}deg` },
      { scale: interpolate(p.value, [0, 0.2, 1], [0.3, 1.15, 0.7]) },
    ],
  }))
  return (
    <Animated.Text allowFontScaling={false} style={[{ position: 'absolute', fontSize: size, color }, style]}>
      {glyph}
    </Animated.Text>
  )
}

export function Burst({ trigger, glyphs = ['★', '✦', '●', '♥'] }: { trigger: number; glyphs?: string[] }) {
  const theme = useTheme()
  const reduced = useReducedMotion()
  const sparks = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        angle: (i / 22) * Math.PI * 2 + (i % 3) * 0.2,
        distance: 90 + ((i * 37) % 110),
        glyph: glyphs[i % glyphs.length],
        color: [theme.gold, theme.accent, '#FFFFFF', theme.onSkySoft][i % 4],
        delay: (i % 5) * 30,
        size: 14 + ((i * 7) % 14),
      })),
    [glyphs, theme],
  )
  if (!trigger || reduced) return null
  return (
    <View key={trigger} pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', zIndex: 50 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {sparks.map((s, i) => (
        <Spark key={i} {...s} />
      ))}
    </View>
  )
}

// ── „Ab zum Nordpol!“ – der Zettel faltet sich, fliegt davon, der Stempel knallt drauf ──
type FlyProps = { visible: boolean; emoji?: string; stampText: string; message: string; onDone: () => void }

export function FlyAway({ visible, emoji = '📜', stampText, message, onDone }: FlyProps) {
  const theme = useTheme()
  const reduced = useReducedMotion()
  const { height } = useWindowDimensions()
  const fly = useSharedValue(0)
  const stamp = useSharedValue(0)
  const fade = useSharedValue(0)

  useEffect(() => {
    if (!visible) {
      fly.value = 0
      stamp.value = 0
      fade.value = 0
      return
    }
    fade.value = withTiming(1, { duration: 180 })
    if (reduced) {
      stamp.value = withTiming(1, { duration: 200 })
      fade.value = withDelay(1400, withTiming(0, { duration: 200 }, (done) => done && runOnJS(onDone)()))
      return
    }
    fly.value = withSequence(
      withTiming(0.18, { duration: 260, easing: Easing.out(Easing.back(2)) }),
      withDelay(120, withTiming(1, { duration: 760, easing: Easing.in(Easing.cubic) })),
    )
    stamp.value = withDelay(1050, withSpring(1, { damping: 9, stiffness: 180, mass: 0.9 }))
    fade.value = withDelay(2350, withTiming(0, { duration: 260 }, (done) => done && runOnJS(onDone)()))
  }, [visible, reduced, fly, stamp, fade, onDone])

  const overlay = useAnimatedStyle(() => ({ opacity: fade.value }))
  const paperStyle = useAnimatedStyle(() => ({
    opacity: interpolate(fly.value, [0, 0.85, 1], [1, 1, 0]),
    transform: [
      { translateY: interpolate(fly.value, [0, 0.18, 1], [0, 14, -height * 0.72]) },
      { translateX: interpolate(fly.value, [0, 0.18, 0.6, 1], [0, 0, 46, -30]) },
      { rotate: `${interpolate(fly.value, [0, 0.18, 1], [0, -8, 34])}deg` },
      { scale: interpolate(fly.value, [0, 0.18, 1], [1, 1.12, 0.25]) },
    ],
  }))
  const stampStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, stamp.value * 2),
    transform: [{ scale: interpolate(stamp.value, [0, 1], [2.6, 1]) }, { rotate: '-9deg' }],
  }))

  if (!visible) return null
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(8,22,19,0.86)', alignItems: 'center', justifyContent: 'center', zIndex: 100 }, overlay]}
      accessibilityViewIsModal
      accessibilityLiveRegion="assertive"
      accessibilityLabel={message}>
      {reduced ? null : (
        <Animated.View style={[{ position: 'absolute' }, paperStyle]}>
          <Text style={{ fontSize: 110 }} allowFontScaling={false}>
            {emoji}
          </Text>
        </Animated.View>
      )}
      <Animated.View style={[{ alignItems: 'center', gap: 18 }, stampStyle]}>
        <View style={{ borderWidth: 5, borderColor: theme.gold, borderRadius: 18, paddingHorizontal: 22, paddingVertical: 10, borderStyle: 'dashed' }}>
          <Text allowFontScaling={false} style={{ fontFamily: fonts.display, fontSize: 30, color: theme.gold, letterSpacing: 3 }}>
            {stampText}
          </Text>
        </View>
        <Text maxFontSizeMultiplier={1.4} style={{ fontFamily: fonts.displayMedium, fontSize: 20, color: paper.base, textAlign: 'center', paddingHorizontal: 32 }}>
          {message}
        </Text>
      </Animated.View>
    </Animated.View>
  )
}
