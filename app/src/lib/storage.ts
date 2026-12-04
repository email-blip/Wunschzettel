import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

/**
 * Schlüssel-Wert-Speicher: iOS-Schlüsselbund (SecureStore) auf dem Gerät,
 * localStorage in der Web-Vorschau (nur Entwicklung).
 */
export async function getItem(key: string): Promise<string | null> {
  try {
    if (Platform.OS === 'web') return globalThis.localStorage?.getItem(key) ?? null
    return await SecureStore.getItemAsync(key)
  } catch {
    return null
  }
}

export async function setItem(key: string, value: string): Promise<void> {
  try {
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(key, value)
    else await SecureStore.setItemAsync(key, value)
  } catch {
    /* Speicher nicht verfügbar – App läuft ohne Persistenz weiter */
  }
}

export async function removeItem(key: string): Promise<void> {
  try {
    if (Platform.OS === 'web') globalThis.localStorage?.removeItem(key)
    else await SecureStore.deleteItemAsync(key)
  } catch {
    /* ignorieren */
  }
}
