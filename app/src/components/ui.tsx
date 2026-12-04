import { createContext, useContext, useState, type ReactNode } from 'react'
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { avatarFor } from '../lib/avatars'
import { useSession } from '../lib/session'
import { cue, type SoundName } from '../lib/sound'
import { fonts, paper, radius, space, themes, TOUCH, type OccasionTheme } from '../lib/theme'
import { scaleFor } from '../lib/tone'

// ── Anlass-Farbwelt für den aktuellen Bildschirm ──
const ThemeContext = createContext<OccasionTheme>(themes.weihnachten)
export const ThemeProvider = ThemeContext.Provider
export const useTheme = () => useContext(ThemeContext)

// ── Text ──
type Variant = 'display' | 'title' | 'heading' | 'body' | 'bodyBold' | 'small' | 'label'
const SIZES: Record<Variant, { size: number; line: number; font: string }> = {
  display: { size: 36, line: 40, font: fonts.display },
  title: { size: 27, line: 32, font: fonts.display },
  heading: { size: 20, line: 26, font: fonts.displayMedium },
  body: { size: 17, line: 25, font: fonts.body },
  bodyBold: { size: 17, line: 25, font: fonts.bodyBold },
  small: { size: 14.5, line: 20, font: fonts.body },
  label: { size: 13, line: 17, font: fonts.bodyBold },
}

type TxtProps = TextProps & { variant?: Variant; color?: string; center?: boolean }

export function Txt({ variant = 'body', color, center, style, ...rest }: TxtProps) {
  const { tone } = useSession()
  const s = SIZES[variant]
  const k = scaleFor(tone)
  const base: TextStyle = {
    fontFamily: s.font,
    fontSize: s.size * k,
    lineHeight: s.line * k,
    color: color ?? paper.ink,
    textAlign: center ? 'center' : undefined,
    letterSpacing: variant === 'label' ? 0.6 : variant === 'display' ? -0.4 : 0,
    textTransform: variant === 'label' ? 'uppercase' : undefined,
  }
  return <Text maxFontSizeMultiplier={1.5} {...rest} style={[base, style]} />
}

// ── Tippfläche mit Feder-Feedback ──
const AnimatedPressable = Animated.createAnimatedComponent(Pressable)

type TapProps = PressableProps & {
  sound?: SoundName | null
  style?: StyleProp<ViewStyle>
  children: ReactNode
  /** Wie tief der Knopf einsinkt (px) */
  sink?: number
}

export function Tap({ sound = 'tap', onPress, style, children, sink = 0, disabled, ...rest }: TapProps) {
  const pressed = useSharedValue(0)
  const anim = useAnimatedStyle(() => ({
    transform: [{ translateY: pressed.value * sink }, { scale: 1 - pressed.value * 0.035 }],
  }))
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      disabled={disabled}
      onPressIn={() => {
        pressed.value = withTiming(1, { duration: 70 })
      }}
      onPressOut={() => {
        pressed.value = withSpring(0, { damping: 14, stiffness: 320 })
      }}
      onPress={(e) => {
        if (sound) cue(sound)
        onPress?.(e)
      }}
      style={[anim, style, disabled ? { opacity: 0.5 } : null]}>
      {children}
    </AnimatedPressable>
  )
}

// ── Knopf: Siegellack-Optik mit „Kante“ nach unten ──
type ButtonProps = {
  label: string
  onPress?: () => void
  variant?: 'primary' | 'paper' | 'ghost' | 'danger'
  icon?: string
  loading?: boolean
  disabled?: boolean
  sound?: SoundName | null
  small?: boolean
  style?: StyleProp<ViewStyle>
  accessibilityHint?: string
}

export function Button({ label, onPress, variant = 'primary', icon, loading, disabled, sound, small, style, accessibilityHint }: ButtonProps) {
  const theme = useTheme()
  const { tone } = useSession()
  const k = scaleFor(tone)
  const palette = {
    primary: { bg: theme.accent, fg: theme.onAccent, edge: shade(theme.accent, -0.28), border: 'transparent' },
    paper: { bg: paper.raised, fg: paper.ink, edge: paper.line, border: paper.line },
    ghost: { bg: 'rgba(255,255,255,0.10)', fg: theme.onSky, edge: 'transparent', border: 'rgba(255,255,255,0.28)' },
    danger: { bg: paper.raised, fg: paper.danger, edge: paper.line, border: paper.line },
  }[variant]
  const height = (small ? 44 : TOUCH) * (small ? 1 : k)
  const hasEdge = variant !== 'ghost'
  return (
    <Tap
      onPress={loading ? undefined : onPress}
      disabled={disabled || loading}
      sound={sound}
      sink={hasEdge ? 3 : 0}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: Boolean(disabled || loading), busy: Boolean(loading) }}
      style={[{ borderRadius: radius.pill, backgroundColor: palette.edge, paddingBottom: hasEdge ? 4 : 0 }, style]}>
      <View
        style={{
          minHeight: height,
          borderRadius: radius.pill,
          backgroundColor: palette.bg,
          borderWidth: variant === 'primary' ? 0 : 1.5,
          borderColor: palette.border,
          paddingHorizontal: small ? space.lg : space.xl,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: space.sm,
        }}>
        {loading ? (
          <ActivityIndicator color={palette.fg} />
        ) : (
          <>
            {icon ? <Text style={{ fontSize: (small ? 16 : 19) * k }}>{icon}</Text> : null}
            <Txt variant={small ? 'label' : 'bodyBold'} color={palette.fg} numberOfLines={1} style={small ? { textTransform: 'none', fontSize: 15 * k } : null}>
              {label}
            </Txt>
          </>
        )}
      </View>
    </Tap>
  )
}

/** Farbe aufhellen (+) oder abdunkeln (−). */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.replace('#', ''), 16)
  const ch = (v: number) => {
    const out = amount < 0 ? v * (1 + amount) : v + (255 - v) * amount
    return Math.max(0, Math.min(255, Math.round(out)))
  }
  const r = ch((n >> 16) & 255)
  const g = ch((n >> 8) & 255)
  const b = ch(n & 255)
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`
}

// ── Papierkarte ──
export function Note({ children, style, tilt = 0 }: { children: ReactNode; style?: StyleProp<ViewStyle>; tilt?: number }) {
  return (
    <View style={[styles.note, tilt ? { transform: [{ rotate: `${tilt}deg` }] } : null, style]}>{children}</View>
  )
}

// ── Eingabefeld ──
type FieldProps = TextInputProps & { label: string; hint?: string; error?: string | null; onSky?: boolean }

export function Field({ label, hint, error, onSky, style, ...rest }: FieldProps) {
  const theme = useTheme()
  const { tone } = useSession()
  const [focused, setFocused] = useState(false)
  const k = scaleFor(tone)
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="label" color={onSky ? theme.onSkySoft : paper.inkSoft}>
        {label}
      </Txt>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={hint}
        placeholderTextColor="#A39686"
        maxFontSizeMultiplier={1.4}
        {...rest}
        onFocus={(e) => {
          setFocused(true)
          rest.onFocus?.(e)
        }}
        onBlur={(e) => {
          setFocused(false)
          rest.onBlur?.(e)
        }}
        style={[
          styles.input,
          {
            fontSize: 17 * k,
            minHeight: rest.multiline ? 96 : TOUCH * k,
            textAlignVertical: rest.multiline ? 'top' : 'center',
            borderColor: error ? paper.danger : focused ? theme.gold : paper.line,
            borderWidth: focused || error ? 2.5 : 1.5,
          },
          style,
        ]}
      />
      {error ? (
        <Txt variant="small" color={onSky ? '#FFD0CB' : paper.danger} accessibilityLiveRegion="polite">
          {error}
        </Txt>
      ) : hint ? (
        <Txt variant="small" color={onSky ? theme.onSkySoft : paper.inkSoft}>
          {hint}
        </Txt>
      ) : null}
    </View>
  )
}

// ── Auswahl-Chip ──
export function Chip({ label, selected, onPress, icon, onSky }: { label: string; selected?: boolean; onPress?: () => void; icon?: string; onSky?: boolean }) {
  const theme = useTheme()
  const bg = selected ? theme.gold : onSky ? 'rgba(255,255,255,0.10)' : paper.raised
  const fg = selected ? '#2A211B' : onSky ? theme.onSky : paper.ink
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(selected) }}
      accessibilityLabel={label}
      style={{
        minHeight: 44,
        paddingHorizontal: space.lg,
        borderRadius: radius.pill,
        backgroundColor: bg,
        borderWidth: 1.5,
        borderColor: selected ? theme.gold : onSky ? 'rgba(255,255,255,0.28)' : paper.line,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
      }}>
      {icon ? <Text style={{ fontSize: 17 }}>{icon}</Text> : null}
      <Txt variant="small" color={fg} style={{ fontFamily: fonts.bodyBold }}>
        {label}
      </Txt>
    </Tap>
  )
}

// ── Avatar ──
export function Avatar({ avatarKey, name, size = 48, ring }: { avatarKey?: string | null; name?: string; size?: number; ring?: string }) {
  const a = avatarFor(avatarKey, name ?? '')
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={name ? `Avatar von ${name}` : 'Avatar'}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: a.bg,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: ring ? 3 : 2,
        borderColor: ring ?? 'rgba(255,255,255,0.85)',
      }}>
      <Text style={{ fontSize: size * 0.52 }} allowFontScaling={false}>
        {a.emoji}
      </Text>
    </View>
  )
}

// ── Kleine Marke (Status) ──
export function Tag({ label, tone = 'neutral', icon }: { label: string; tone?: 'neutral' | 'gold' | 'green' | 'red' | 'secret'; icon?: string }) {
  const c = {
    neutral: { bg: '#EFE4CF', fg: paper.inkSoft },
    gold: { bg: '#FBE7B5', fg: '#6A4A00' },
    green: { bg: '#D7EEDD', fg: '#1E5E38' },
    red: { bg: '#F8D9D5', fg: '#8F1F1C' },
    secret: { bg: '#2A211B', fg: '#FBE7B5' },
  }[tone]
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: c.bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 }}>
      {icon ? <Text style={{ fontSize: 12 }}>{icon}</Text> : null}
      <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fonts.bodyBold, fontSize: 12.5, color: c.fg }}>
        {label}
      </Text>
    </View>
  )
}

// ── Leerzustand ──
export function Empty({ emoji, title, text, children }: { emoji: string; title: string; text?: string; children?: ReactNode }) {
  const theme = useTheme()
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.xxl, paddingHorizontal: space.lg, gap: space.sm }}>
      <Text style={{ fontSize: 64 }} accessibilityElementsHidden importantForAccessibility="no">
        {emoji}
      </Text>
      <Txt variant="heading" color={theme.onSky} center>
        {title}
      </Txt>
      {text ? (
        <Txt color={theme.onSkySoft} center>
          {text}
        </Txt>
      ) : null}
      {children ? <View style={{ marginTop: space.md, alignSelf: 'stretch', gap: space.md }}>{children}</View> : null}
    </View>
  )
}

/** Fehlermeldung auf Papier – mit erneutem Versuch. */
export function ErrorNote({ message, onRetry, retryLabel }: { message: string; onRetry?: () => void; retryLabel?: string }) {
  return (
    <Note style={{ gap: space.md }}>
      <Txt accessibilityRole="alert">{message}</Txt>
      {onRetry ? <Button label={retryLabel ?? 'Nochmal'} variant="paper" small onPress={onRetry} /> : null}
    </Note>
  )
}

const styles = StyleSheet.create({
  note: {
    backgroundColor: paper.base,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: 1,
    borderColor: '#FFFDF6',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  input: {
    backgroundColor: paper.raised,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    color: paper.ink,
    fontFamily: fonts.body,
  },
})
