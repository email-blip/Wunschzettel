import { AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold } from '@expo-google-fonts/atkinson-hyperlegible'
import { Baloo2_600SemiBold, Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2'
import { useFonts } from 'expo-font'
import { router, Stack } from 'expo-router'
import { ShareIntentProvider, useShareIntentContext } from 'expo-share-intent'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { LockScreen, PrivacyCover } from '../components/LockScreen'
import { LockProvider, useLock } from '../lib/lock'
import { SessionProvider, useSession } from '../lib/session'
import { getPendingShare, parseShare, setPendingShare, subscribeShare, type SharedWish } from '../lib/share'

void SplashScreen.preventAutoHideAsync().catch(() => undefined)

/**
 * Nimmt entgegen, was aus dem Teilen-Menü kommt, und öffnet den Bildschirm „Teilen“ –
 * aber erst, wenn jemand angemeldet und die App entsperrt ist. Bis dahin wartet der Fund.
 */
function ShareCatcher({ ready }: { ready: boolean }) {
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext()
  const pending = useSyncExternalStore(subscribeShare, getPendingShare, getPendingShare)
  // Nur was frisch aus dem Teilen-Menü kommt, öffnet den Bildschirm – genau einmal.
  const toShow = useRef<SharedWish | null>(null)

  useEffect(() => {
    if (!hasShareIntent) return
    const parsed = parseShare(shareIntent)
    resetShareIntent()
    if (!parsed) return
    toShow.current = parsed
    setPendingShare(parsed)
  }, [hasShareIntent, shareIntent, resetShareIntent])

  useEffect(() => {
    if (!ready || !pending || toShow.current !== pending) return
    toShow.current = null
    router.push('/teilen')
  }, [ready, pending])

  return null
}

function Routes() {
  const { ready, user } = useSession()
  const lock = useLock()
  const [fontsLoaded, fontError] = useFonts({
    Baloo2_600SemiBold,
    Baloo2_800ExtraBold,
    AtkinsonHyperlegible_400Regular,
    AtkinsonHyperlegible_700Bold,
  })
  const booted = ready && lock.ready && (fontsLoaded || Boolean(fontError))

  useEffect(() => {
    if (booted) void SplashScreen.hideAsync().catch(() => undefined)
  }, [booted])

  if (!booted) return null
  const signedIn = Boolean(user)

  return (
    <>
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: '#0B2622' } }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="zettel/neu" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="zettel/[id]" />
        <Stack.Screen name="wunsch/neu" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="wunsch/[id]" />
        <Stack.Screen name="kreis/neu" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="kreis/beitreten" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="kreis/[id]" />
        <Stack.Screen name="beitreten" />
        <Stack.Screen name="konto" />
        <Stack.Screen name="teilen" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="kind/neu" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack.Protected>
    </Stack>
    <ShareCatcher ready={signedIn && !lock.locked} />
    <PrivacyCover />
    <LockScreen />
    </>
  )
}

/** Die Sperre gilt nur, solange jemand angemeldet ist. */
function Locked({ children }: { children: React.ReactNode }) {
  const { user } = useSession()
  return <LockProvider active={Boolean(user)}>{children}</LockProvider>
}

export default function RootLayout() {
  return (
    <ShareIntentProvider options={{ resetOnBackground: false }}>
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#0B2622' }}>
      <SafeAreaProvider>
        <SessionProvider>
          <Locked>
            <Routes />
          </Locked>
        </SessionProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
    </ShareIntentProvider>
  )
}
