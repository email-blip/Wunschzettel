import { useEffect, useMemo } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'

/** Kleiner deterministischer Zufall, damit die Flocken zwischen Renders nicht springen. */
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

type Flake = { glyph: string; x: number; size: number; duration: number; delay: number; drift: number; opacity: number; spin: number }

function Particle({ flake, height, color }: { flake: Flake; height: number; color: string }) {
  const progress = useSharedValue(0)
  useEffect(() => {
    progress.value = withDelay(
      flake.delay,
      withRepeat(withTiming(1, { duration: flake.duration, easing: Easing.linear }), -1, false),
    )
  }, [flake.delay, flake.duration, progress])

  const style = useAnimatedStyle(() => {
    const p = progress.value
    return {
      opacity: flake.opacity * Math.min(1, p * 8) * Math.min(1, (1 - p) * 6),
      transform: [
        { translateY: -30 + p * (height + 60) },
        { translateX: Math.sin(p * Math.PI * 2 + flake.spin) * flake.drift },
        { rotate: `${p * flake.spin * 120}deg` },
      ],
    }
  })

  return (
    <Animated.Text allowFontScaling={false} style={[{ position: 'absolute', left: flake.x, top: 0, fontSize: flake.size, color }, style]}>
      {flake.glyph}
    </Animated.Text>
  )
}

/**
 * Was vom Himmel fällt: Schnee an Weihnachten, Konfetti am Geburtstag, Blüten an Ostern.
 * Rein dekorativ (für Screenreader unsichtbar). Bei „Bewegung reduzieren“ steht alles still.
 */
export function Particles({ glyphs, color, count = 16 }: { glyphs: readonly string[]; color: string; count?: number }) {
  const { width, height } = useWindowDimensions()
  const reduced = useReducedMotion()
  const flakes = useMemo<Flake[]>(() => {
    const rnd = seeded(glyphs.join('').length * 97 + count)
    return Array.from({ length: count }, (_, i) => ({
      glyph: glyphs[i % glyphs.length],
      x: rnd() * (width - 16),
      size: 9 + rnd() * 13,
      duration: 9000 + rnd() * 9000,
      delay: rnd() * 9000,
      drift: 8 + rnd() * 22,
      opacity: 0.25 + rnd() * 0.5,
      spin: rnd() * 2 - 1,
    }))
  }, [glyphs, count, width])

  if (reduced) {
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {flakes.slice(0, 8).map((f, i) => (
          <Animated.Text
            key={i}
            allowFontScaling={false}
            style={{ position: 'absolute', left: f.x, top: (height * (i + 1)) / 10, fontSize: f.size, color, opacity: f.opacity * 0.6 }}>
            {f.glyph}
          </Animated.Text>
        ))}
      </View>
    )
  }

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {flakes.map((f, i) => (
        <Particle key={i} flake={f} height={height} color={color} />
      ))}
    </View>
  )
}
