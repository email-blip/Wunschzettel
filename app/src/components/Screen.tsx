import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { space, themeFor, seasonalOccasion } from '../lib/theme'
import { Particles } from './Particles'
import { Tap, ThemeProvider, Txt } from './ui'

type Props = {
  children: ReactNode
  /** Anlass bestimmt Farbwelt + Partikel. Ohne Angabe: Jahreszeit. */
  occasion?: string | null
  title?: string
  subtitle?: string
  back?: boolean
  right?: ReactNode
  scroll?: boolean
  refreshing?: boolean
  onRefresh?: () => void
  /** Fest am unteren Rand (z. B. Haupt-Knopf) */
  footer?: ReactNode
  particles?: boolean
}

/** Bühne jedes Bildschirms: Himmel-Verlauf, fallende Partikel, Kopfzeile, sichere Ränder. */
export function Screen({ children, occasion, title, subtitle, back, right, scroll = true, refreshing, onRefresh, footer, particles = true }: Props) {
  const theme = themeFor(occasion ?? seasonalOccasion())
  const insets = useSafeAreaInsets()

  const header =
    title || back || right ? (
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md, marginBottom: space.lg }}>
        {back ? (
          <Tap
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            accessibilityLabel="Zurück"
            hitSlop={8}
            style={styles.round}>
            <Text style={{ fontSize: 22, color: theme.onSky, marginTop: -2 }} allowFontScaling={false}>
              ‹
            </Text>
          </Tap>
        ) : null}
        <View style={{ flex: 1, gap: 2 }}>
          {title ? (
            <Txt variant="title" color={theme.onSky} accessibilityRole="header">
              {title}
            </Txt>
          ) : null}
          {subtitle ? <Txt color={theme.onSkySoft}>{subtitle}</Txt> : null}
        </View>
        {right}
      </View>
    ) : null

  const padding = {
    paddingTop: insets.top + space.md,
    paddingHorizontal: space.lg,
    paddingBottom: (footer ? space.lg : insets.bottom + space.xl) + space.lg,
  }

  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <LinearGradient colors={[...theme.sky]} style={StyleSheet.absoluteFill} />
      {particles ? <Particles glyphs={theme.particles} color={theme.onSky} /> : null}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={padding}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={
              onRefresh ? <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} tintColor={theme.onSky} /> : undefined
            }>
            {header}
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, padding]}>
            {header}
            {children}
          </View>
        )}
        {footer ? (
          <View style={{ paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: insets.bottom + space.md, gap: space.sm }}>
            {footer}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </ThemeProvider>
  )
}

const styles = StyleSheet.create({
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
})
