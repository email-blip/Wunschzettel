import { getShareExtensionKey } from 'expo-share-intent'

/**
 * Öffnet das Teilen-Menü die App (wunschzettel://dataUrl=…), ist das keine Route.
 * Wir landen auf der Startseite; der ShareCatcher im Layout führt von dort zum Bildschirm „Teilen“.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (path.includes(`dataUrl=${getShareExtensionKey()}`)) return '/'
    return path
  } catch {
    return '/'
  }
}
