import { useFocusEffect } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { api, query } from './api'
import type { Circle, Id, LinkPreview, Membership, Paged, Reservation, User, Wish, Wishlist } from './types'

// ── Lesen ──
export const fetchCircles = () => api<Paged<Circle>>(`/api/circles${query({ limit: 100, depth: 0, sort: 'name' })}`).then((r) => r.docs)

export const fetchCircle = (id: Id) => api<Circle>(`/api/circles/${id}${query({ depth: 0 })}`)

export const fetchMembers = (circleId: Id) =>
  api<Paged<Membership>>(
    `/api/memberships${query({ where: { circle: { equals: circleId } }, depth: 1, limit: 300 })}`,
  ).then((r) => r.docs)

export const fetchLists = () =>
  api<Paged<Wishlist>>(
    `/api/wishlists${query({ where: { status: { equals: 'aktiv' } }, depth: 1, limit: 200, sort: 'eventDate' })}`,
  ).then((r) => r.docs)

export const fetchList = (id: Id) => api<Wishlist>(`/api/wishlists/${id}${query({ depth: 1 })}`)

export const fetchWishes = (listId: Id) =>
  api<Paged<Wish>>(
    `/api/wishes${query({ where: { wishlist: { equals: listId } }, depth: 1, limit: 300, sort: '-priority' })}`,
  ).then((r) => r.docs)

export const fetchWish = (id: Id) => api<Wish>(`/api/wishes/${id}${query({ depth: 1 })}`)

/** Liefert für den Wünschenden selbst immer eine leere Liste – das erzwingt der Server. */
export const fetchReservations = (listId: Id) =>
  api<Paged<Reservation>>(
    `/api/reservations${query({ where: { wishlist: { equals: listId } }, depth: 1, limit: 500 })}`,
  ).then((r) => r.docs)

export const fetchChildren = (parentId: Id) =>
  api<Paged<User>>(`/api/users${query({ where: { managedBy: { equals: parentId } }, depth: 0, limit: 50 })}`).then(
    (r) => r.docs,
  )

// ── Schreiben ──
export const createCircle = (data: { name: string; emoji: string }) =>
  api<{ doc: Circle }>('/api/circles', { body: data }).then((r) => r.doc)

export const joinCircle = (code: string, kinderIds: Id[] = []) =>
  api<{ doc: Circle; joined: boolean }>('/api/circles/beitreten', { body: { code, kinderIds } })

export const renewCode = (circleId: Id) =>
  api<{ inviteCode: string }>(`/api/circles/${circleId}/code-erneuern`, { method: 'POST' })

export const addChildToCircle = (circleId: Id, userId: Id) =>
  api<{ added: boolean }>(`/api/circles/${circleId}/mitglied-hinzufuegen`, { body: { userId } })

export const leaveCircle = (membershipId: Id) => api(`/api/memberships/${membershipId}`, { method: 'DELETE' })

export const createChild = (data: { name: string; tone: string; avatarKey: string; circleIds: Id[] }) =>
  api<{ doc: User }>('/api/users/kind-anlegen', { body: data }).then((r) => r.doc)

export const createList = (data: Partial<Wishlist> & { owner?: Id; circles: Id[] }) =>
  api<{ doc: Wishlist }>('/api/wishlists', { body: data }).then((r) => r.doc)

export const updateList = (id: Id, data: Record<string, unknown>) =>
  api<{ doc: Wishlist }>(`/api/wishlists/${id}`, { method: 'PATCH', body: data }).then((r) => r.doc)

export const deleteList = (id: Id) => api(`/api/wishlists/${id}`, { method: 'DELETE' })

export const createWish = (data: Record<string, unknown>) => api<{ doc: Wish }>('/api/wishes', { body: data }).then((r) => r.doc)

export const deleteWish = (id: Id) => api(`/api/wishes/${id}`, { method: 'DELETE' })

export const reserve = (wishId: Id, anteil?: number | null, note?: string) =>
  api<{ doc: Reservation }>('/api/reservations', {
    body: { wish: wishId, ...(anteil ? { anteil } : {}), ...(note ? { note } : {}) },
  }).then((r) => r.doc)

export const updateReservation = (id: Id, data: Record<string, unknown>) =>
  api<{ doc: Reservation }>(`/api/reservations/${id}`, { method: 'PATCH', body: data }).then((r) => r.doc)

export const cancelReservation = (id: Id) => api(`/api/reservations/${id}`, { method: 'DELETE' })

export const linkPreview = (url: string) =>
  api<{ preview: LinkPreview }>('/api/wishes/link-vorschau', { body: { url } }).then((r) => r.preview)

export const registerPushToken = (token: string, platform: string) =>
  api('/api/push-tokens', { body: { token, platform } })

// ── Lade-Hook: lädt beim Betreten des Bildschirms und auf Wunsch neu ──
type LoadState<T> = { data: T | null; loading: boolean; refreshing: boolean; error: string | null }

export function useLoad<T>(loader: () => Promise<T>, key: string) {
  const [state, setState] = useState<LoadState<T>>({ data: null, loading: true, refreshing: false, error: null })
  const loaderRef = useRef(loader)
  loaderRef.current = loader
  const run = useRef(0)

  const load = useCallback(async (mode: 'initial' | 'refresh' | 'silent' = 'silent') => {
    const id = ++run.current
    setState((s) => ({ ...s, loading: mode === 'initial' && s.data == null, refreshing: mode === 'refresh', error: null }))
    try {
      const data = await loaderRef.current()
      if (id === run.current) setState({ data, loading: false, refreshing: false, error: null })
    } catch (e) {
      if (id === run.current) {
        setState((s) => ({ ...s, loading: false, refreshing: false, error: e instanceof Error ? e.message : 'Fehler' }))
      }
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      void load('initial')
      // key: bei Profil-/Parameterwechsel neu laden
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [load, key]),
  )

  return { ...state, reload: () => load('silent'), refresh: () => load('refresh') }
}
