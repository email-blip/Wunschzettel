import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useRef, useState } from 'react'
import { AppState, Platform, StyleSheet, Text, View } from 'react-native'
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { confirm } from '../lib/confirm'
import { useLock } from '../lib/lock'
import { useSession } from '../lib/session'
import { cue } from '../lib/sound'
import { seasonalOccasion, space, themeFor } from '../lib/theme'
import { Avatar, Button, ThemeProvider, Txt } from './ui'

/** Sichtschutz: Im App-Umschalter des iPhones sind bei aktiver Sperre keine Wünsche zu sehen. */
export function PrivacyCover() {
  const { enabled } = useLock()
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    if (Platform.OS === 'web') return
    const sub = AppState.addEventListener('change', (s) => setHidden(s !== 'active'))
    return () => sub.remove()
  }, [])
  if (!enabled || !hidden) return null
  const theme = themeFor(seasonalOccasion())
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 999, alignItems: 'center', justifyContent: 'center' }]} pointerEvents="none">
      <LinearGradient colors={[...theme.sky]} style={StyleSheet.absoluteFill} />
      <Text style={{ fontSize: 72 }} allowFontScaling={false}>
        🤫
      </Text>
    </View>
  )
}

/** Liegt über der ganzen App, solange sie gesperrt ist. Fragt Face ID automatisch einmal ab. */
export function LockScreen() {
  const { locked, unlock, biometry } = useLock()
  const { user, logout } = useSession()
  const insets = useSafeAreaInsets()
  const theme = themeFor(seasonalOccasion())
  const [failed, setFailed] = useState(false)
  const tried = useRef(false)

  const attempt = async () => {
    setFailed(false)
    const ok = await unlock()
    if (ok) cue('open')
    else setFailed(true)
  }

  useEffect(() => {
    if (!locked) {
      tried.current = false
      return
    }
    if (tried.current) return
    tried.current = true
    const id = setTimeout(() => void attempt(), 350)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked])

  if (!locked) return null

  const onLogout = async () => {
    if (await confirm('Abmelden?', 'Du kannst dich danach mit E-Mail und Passwort neu anmelden.', 'Abmelden', false)) await logout()
  }

  return (
    <ThemeProvider value={theme}>
      <Animated.View entering={FadeIn.duration(120)} exiting={FadeOut.duration(220)} style={[StyleSheet.absoluteFill, { zIndex: 1000 }]} accessibilityViewIsModal>
        <LinearGradient colors={[...theme.sky]} style={StyleSheet.absoluteFill} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg, paddingHorizontal: space.xl }}>
          <Text style={{ fontSize: 64 }} allowFontScaling={false} accessibilityElementsHidden importantForAccessibility="no">
            🔐
          </Text>
          {user ? <Avatar avatarKey={user.avatarKey} name={user.name} size={72} ring={theme.gold} /> : null}
          <Txt variant="title" color={theme.onSky} center accessibilityRole="header">
            {user ? `Hallo ${user.name}!` : 'Wunschwichtel'}
          </Txt>
          <Txt color={theme.onSkySoft} center accessibilityLiveRegion="polite">
            {failed ? 'Das hat nicht geklappt. Versuch es nochmal.' : 'Geheime Wünsche bleiben geheim.'}
          </Txt>
        </View>
        <View style={{ paddingHorizontal: space.lg, paddingBottom: insets.bottom + space.lg, gap: space.sm }}>
          <Button label={`Mit ${biometry.label} entsperren`} icon="🔓" sound={null} onPress={() => void attempt()} />
          <Button label="Abmelden" variant="ghost" small onPress={() => void onLogout()} />
        </View>
      </Animated.View>
    </ThemeProvider>
  )
}
