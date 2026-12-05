import * as LocalAuthentication from 'expo-local-authentication'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AppState, Platform } from 'react-native'
import { getItem, setItem } from './storage'

/**
 * App-Sperre mit Face ID / Touch ID (Rückfall: Geräte-Code).
 * Die Anmeldung selbst bleibt sicher im iPhone-Schlüsselbund gespeichert – die Sperre sorgt dafür,
 * dass nur die Besitzerin des Geräts die App öffnet. Sperrt beim Start und nach einer Pause im Hintergrund.
 */
const KEY = 'wz.lock.v1'
/** Kurzer Wechsel zu einer anderen App (Shop-Link ansehen, Foto wählen) soll nicht sofort sperren. */
const GRACE_MS = 60_000

type Saved = { enabled: boolean; asked: boolean }

export type Biometry = { available: boolean; label: string }

export async function getBiometry(): Promise<Biometry> {
  if (Platform.OS === 'web') return { available: false, label: 'Face ID' }
  try {
    const level = await LocalAuthentication.getEnrolledLevelAsync()
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync()
    const face = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)
    const finger = types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)
    return {
      available: level !== LocalAuthentication.SecurityLevel.NONE,
      label: face ? 'Face ID' : finger ? 'Touch ID' : 'Geräte-Code',
    }
  } catch {
    return { available: false, label: 'Face ID' }
  }
}

/** Fragt Face ID ab. `true` nur bei Erfolg. */
export async function authenticate(reason: string): Promise<boolean> {
  if (Platform.OS === 'web') return true
  try {
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: reason,
      cancelLabel: 'Abbrechen',
      fallbackLabel: 'Code eingeben',
      disableDeviceFallback: false,
    })
    return res.success
  } catch {
    return false
  }
}

type Ctx = {
  ready: boolean
  biometry: Biometry
  enabled: boolean
  /** Wurde schon einmal gefragt, ob die Sperre eingeschaltet werden soll? */
  asked: boolean
  locked: boolean
  setEnabled: (next: boolean) => Promise<boolean>
  markAsked: () => void
  unlock: () => Promise<boolean>
}

const LockContext = createContext<Ctx | null>(null)

export function LockProvider({ children, active }: { children: ReactNode; active: boolean }) {
  const [ready, setReady] = useState(false)
  const [saved, setSaved] = useState<Saved>({ enabled: false, asked: false })
  const [biometry, setBiometry] = useState<Biometry>({ available: false, label: 'Face ID' })
  const [locked, setLocked] = useState(false)
  const leftAt = useRef<number | null>(null)
  const prompting = useRef(false)

  useEffect(() => {
    let alive = true
    void (async () => {
      const [raw, bio] = await Promise.all([getItem(KEY), getBiometry()])
      let next: Saved = { enabled: false, asked: false }
      try {
        if (raw) next = { ...next, ...(JSON.parse(raw) as Partial<Saved>) }
      } catch {
        /* Standard behalten */
      }
      if (!alive) return
      setBiometry(bio)
      setSaved(next)
      // Beim Kaltstart sofort sperren – noch bevor Inhalte sichtbar werden.
      setLocked(next.enabled && bio.available)
      setReady(true)
    })()
    return () => {
      alive = false
    }
  }, [])

  const enabled = saved.enabled && biometry.available

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') leftAt.current = Date.now()
      if (state === 'active') {
        // Der Face-ID-Dialog selbst schickt die App kurz in „inactive“ – das zählt nicht.
        const away = leftAt.current ? Date.now() - leftAt.current : 0
        leftAt.current = null
        if (enabled && away > GRACE_MS && !prompting.current) setLocked(true)
      }
    })
    return () => sub.remove()
  }, [enabled])

  const persist = useCallback((next: Saved) => {
    setSaved(next)
    void setItem(KEY, JSON.stringify(next))
  }, [])

  const value = useMemo<Ctx>(() => {
    const guarded = async (reason: string) => {
      prompting.current = true
      try {
        return await authenticate(reason)
      } finally {
        prompting.current = false
      }
    }
    return {
      ready,
      biometry,
      enabled,
      asked: saved.asked,
      locked: locked && enabled && active,
      setEnabled: async (next) => {
        // Ein- UND Ausschalten nur nach Bestätigung – sonst könnte jeder die Sperre abstellen.
        if (!biometry.available) return false
        const ok = await guarded(next ? 'Sperre einschalten' : 'Sperre ausschalten')
        if (ok) persist({ enabled: next, asked: true })
        return ok
      },
      markAsked: () => persist({ ...saved, asked: true }),
      unlock: async () => {
        const ok = await guarded('Wunschwichtel entsperren')
        if (ok) setLocked(false)
        return ok
      },
    }
  }, [ready, biometry, enabled, saved, locked, active, persist])

  return <LockContext.Provider value={value}>{children}</LockContext.Provider>
}

export function useLock(): Ctx {
  const ctx = useContext(LockContext)
  if (!ctx) throw new Error('useLock außerhalb des LockProvider')
  return ctx
}
