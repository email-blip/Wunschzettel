import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio'
import * as Haptics from 'expo-haptics'
import { Platform } from 'react-native'
import { getItem, setItem } from './storage'

/**
 * Zentrales Ton- und Haptik-System (Vorbild: Hofhelden `sound.ts`).
 *  - EIN Schalter für Töne + Vibration, gespeichert auf dem Gerät.
 *  - Töne respektieren den Stumm-Schalter des iPhones (playsInSilentMode: false).
 *  - Player werden beim ersten Gebrauch erzeugt und wiederverwendet.
 */
const SOURCES = {
  tap: require('../../assets/sounds/tap.wav'),
  open: require('../../assets/sounds/open.wav'),
  send: require('../../assets/sounds/send.wav'),
  success: require('../../assets/sounds/success.wav'),
  secret: require('../../assets/sounds/secret.wav'),
  error: require('../../assets/sounds/error.wav'),
  join: require('../../assets/sounds/join.wav'),
} as const

export type SoundName = keyof typeof SOURCES

const KEY = 'wz.sound.v1'
const players = new Map<SoundName, AudioPlayer>()
let enabled = true
let volume = 0.7
let configured = false
const listeners = new Set<() => void>()

void (async () => {
  const raw = await getItem(KEY)
  if (!raw) return
  try {
    const saved = JSON.parse(raw) as { enabled?: boolean; volume?: number }
    if (typeof saved.enabled === 'boolean') enabled = saved.enabled
    if (typeof saved.volume === 'number') volume = Math.max(0, Math.min(1, saved.volume))
    listeners.forEach((l) => l())
  } catch {
    /* Standardwerte behalten */
  }
})()

const save = () => void setItem(KEY, JSON.stringify({ enabled, volume }))

export const soundEnabled = () => enabled
export const soundVolume = () => volume

export function setSoundEnabled(next: boolean) {
  enabled = next
  save()
  listeners.forEach((l) => l())
}

export function setSoundVolume(next: number) {
  volume = Math.max(0, Math.min(1, next))
  save()
  listeners.forEach((l) => l())
}

/** Für useSyncExternalStore. */
export function subscribeSound(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function playSound(name: SoundName) {
  if (!enabled || volume <= 0) return
  try {
    if (!configured) {
      configured = true
      void setAudioModeAsync({ playsInSilentMode: false }).catch(() => undefined)
    }
    let player = players.get(name)
    if (!player) {
      player = createAudioPlayer(SOURCES[name])
      players.set(name, player)
    }
    player.volume = volume
    void player.seekTo(0)
    player.play()
  } catch {
    /* Ton ist Zugabe – ein Fehler darf nie eine Aktion blockieren */
  }
}

type HapticKind = 'light' | 'medium' | 'success' | 'warning' | 'error' | 'select'

export function haptic(kind: HapticKind = 'light') {
  if (!enabled || Platform.OS === 'web') return
  try {
    if (kind === 'select') void Haptics.selectionAsync()
    else if (kind === 'success') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    else if (kind === 'warning') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
    else if (kind === 'error') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
    else
      void Haptics.impactAsync(
        kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light,
      )
  } catch {
    /* ignorieren */
  }
}

const HAPTIC_FOR: Record<SoundName, HapticKind> = {
  tap: 'light',
  open: 'select',
  send: 'medium',
  success: 'success',
  secret: 'medium',
  error: 'error',
  join: 'success',
}

/** Ton + passende Haptik in einem Aufruf. */
export function cue(name: SoundName) {
  playSound(name)
  haptic(HAPTIC_FOR[name])
}
