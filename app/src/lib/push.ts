import Constants from 'expo-constants'
import { useEffect } from 'react'
import { Platform } from 'react-native'
import { registerPushToken } from './data'
import type { Id } from './types'

/**
 * Meldet dieses Gerät für Mitteilungen an (neuer Wunsch, Zuwachs im Kreis).
 * Fragt erst NACH der Anmeldung um Erlaubnis; ein Nein ist in Ordnung und wird nicht erneut gefragt.
 * Ohne EAS-Projekt-ID (lokale Entwicklung, Web) passiert nichts.
 */
export function usePushRegistration(userId: Id | null | undefined) {
  useEffect(() => {
    if (!userId || Platform.OS === 'web') return
    let alive = true
    void (async () => {
      try {
        const projectId =
          (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ??
          (Constants as unknown as { easConfig?: { projectId?: string } }).easConfig?.projectId
        if (!projectId) return
        const Notifications = await import('expo-notifications')
        let perm = await Notifications.getPermissionsAsync()
        if (!perm.granted && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync()
        if (!perm.granted || !alive) return
        const token = await Notifications.getExpoPushTokenAsync({ projectId })
        if (alive && token.data) await registerPushToken(token.data, Platform.OS)
      } catch {
        /* Mitteilungen sind Zugabe – nie die App blockieren */
      }
    })()
    return () => {
      alive = false
    }
  }, [userId])
}
