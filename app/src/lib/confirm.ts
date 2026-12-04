import { Alert, Platform } from 'react-native'

/** Rückfrage vor Unumkehrbarem. Auf dem iPhone ein System-Dialog, im Web window.confirm. */
export function confirm(title: string, message: string, okLabel = 'Ja', destructive = true): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(typeof window !== 'undefined' ? window.confirm(`${title}\n\n${message}`) : false)
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: 'Abbrechen', style: 'cancel', onPress: () => resolve(false) },
        { text: okLabel, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    )
  })
}
