import { AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold } from '@expo-google-fonts/atkinson-hyperlegible'
import { Baloo2_600SemiBold, Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { LockScreen, PrivacyCover } from '../components/LockScreen'
import { LockProvider, useLock } from '../lib/lock'
import { SessionProvider, useSession } from '../lib/session'

void SplashScreen.preventAutoHideAsync().catch(() => undefined)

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
        <Stack.Screen name="kind/neu" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack.Protected>
    </Stack>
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
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#0B2622' }}>
      <SafeAreaProvider>
        <SessionProvider>
          <Locked>
            <Routes />
          </Locked>
        </SessionProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
