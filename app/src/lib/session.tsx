import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, setAuthToken, setUnauthorizedHandler } from './api'
import { getItem, removeItem, setItem } from './storage'
import type { Id, Tone, User } from './types'
import { sameId } from './types'

/**
 * Sitzungen auf diesem Gerät. Ein Gerät kann mehrere Profile halten (Elternteil + Kinderprofile):
 * das Elternteil meldet sich an, die Kinder werden über „kind-sitzung“ dazugeholt –
 * dann genügt ein Tipp zum Wechseln, ohne dass ein Kind je ein Passwort braucht.
 */
export type Profile = { token: string; user: User }

type State = { ready: boolean; profiles: Profile[]; activeId: Id | null }

type Ctx = {
  ready: boolean
  user: User | null
  tone: Tone
  profiles: Profile[]
  login: (email: string, password: string) => Promise<void>
  register: (input: { name: string; email: string; password: string; tone: Tone; avatarKey: string }) => Promise<void>
  addChildSession: (childId: Id) => Promise<void>
  switchTo: (userId: Id) => void
  refreshMe: () => Promise<void>
  updateMe: (patch: Partial<Pick<User, 'name' | 'tone' | 'avatarKey' | 'geburtstag'>>) => Promise<void>
  changePassword: (current: string, next: string) => Promise<void>
  logout: () => Promise<void>
  deleteAccount: () => Promise<void>
}

const KEY = 'wz.session.v1'
const SessionContext = createContext<Ctx | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ ready: false, profiles: [], activeId: null })

  const persist = useCallback((next: State) => {
    const active = next.profiles.find((p) => sameId(p.user.id, next.activeId)) ?? null
    setAuthToken(active?.token ?? null)
    setState(next)
    void setItem(KEY, JSON.stringify({ profiles: next.profiles, activeId: next.activeId }))
  }, [])

  useEffect(() => {
    let alive = true
    void (async () => {
      const raw = await getItem(KEY)
      let profiles: Profile[] = []
      let activeId: Id | null = null
      try {
        const parsed = raw ? (JSON.parse(raw) as { profiles?: Profile[]; activeId?: Id }) : null
        profiles = parsed?.profiles ?? []
        activeId = parsed?.activeId ?? profiles[0]?.user.id ?? null
      } catch {
        profiles = []
      }
      const active = profiles.find((p) => sameId(p.user.id, activeId)) ?? profiles[0] ?? null
      setAuthToken(active?.token ?? null)
      if (alive) setState({ ready: true, profiles, activeId: active?.user.id ?? null })
    })()
    return () => {
      alive = false
    }
  }, [])

  // Abgelaufene Anmeldung: betroffenes Profil entfernen; ist es das Hauptkonto, zurück zur Anmeldung.
  useEffect(() => {
    setUnauthorizedHandler((token) => {
      setState((cur) => {
        const hit = cur.profiles.find((p) => p.token === token)
        if (!hit) return cur
        const profiles = hit.user.istKind ? cur.profiles.filter((p) => p !== hit) : []
        const activeId = profiles.some((p) => sameId(p.user.id, cur.activeId)) ? cur.activeId : (profiles[0]?.user.id ?? null)
        setAuthToken(profiles.find((p) => sameId(p.user.id, activeId))?.token ?? null)
        void setItem(KEY, JSON.stringify({ profiles, activeId }))
        return { ready: true, profiles, activeId }
      })
    })
    return () => setUnauthorizedHandler(null)
  }, [])

  const upsert = useCallback(
    (profile: Profile, makeActive: boolean, base: State): State => {
      const rest = base.profiles.filter((p) => !sameId(p.user.id, profile.user.id))
      return { ready: true, profiles: [...rest, profile], activeId: makeActive ? profile.user.id : base.activeId }
    },
    [],
  )

  const value = useMemo<Ctx>(() => {
    const active = state.profiles.find((p) => sameId(p.user.id, state.activeId)) ?? null

    const login: Ctx['login'] = async (email, password) => {
      const res = await api<{ token: string; user: User }>('/api/users/login', {
        body: { email: email.trim().toLowerCase(), password },
        token: null,
      })
      // Neues Hauptkonto ersetzt alle bisherigen Profile dieses Geräts.
      persist({ ready: true, profiles: [{ token: res.token, user: res.user }], activeId: res.user.id })
    }

    const register: Ctx['register'] = async (input) => {
      await api('/api/users', {
        body: { ...input, email: input.email.trim().toLowerCase(), name: input.name.trim() },
        token: null,
      })
      await login(input.email, input.password)
    }

    const addChildSession: Ctx['addChildSession'] = async (childId) => {
      // Immer mit dem Token des verwaltenden Elternteils anfragen.
      const parent = state.profiles.find((p) => !p.user.istKind) ?? active
      const res = await api<{ token: string; user: User }>(`/api/users/${childId}/kind-sitzung`, {
        method: 'POST',
        token: parent?.token ?? null,
      })
      persist(upsert({ token: res.token, user: res.user }, false, state))
    }

    const switchTo: Ctx['switchTo'] = (userId) => {
      if (state.profiles.some((p) => sameId(p.user.id, userId))) persist({ ...state, activeId: userId })
    }

    const refreshMe: Ctx['refreshMe'] = async () => {
      if (!active) return
      try {
        const res = await api<{ user: User | null }>('/api/users/me')
        if (res.user) persist(upsert({ token: active.token, user: res.user }, false, state))
        else persist({ ...state, profiles: state.profiles.filter((p) => p !== active), activeId: null })
      } catch {
        /* offline – mit gespeichertem Profil weiterarbeiten */
      }
    }

    const updateMe: Ctx['updateMe'] = async (patch) => {
      if (!active) return
      const res = await api<{ doc: User }>(`/api/users/${active.user.id}`, { method: 'PATCH', body: patch })
      persist(upsert({ token: active.token, user: { ...active.user, ...res.doc } }, false, state))
    }

    const changePassword: Ctx['changePassword'] = async (current, next) => {
      if (!active?.user.email) throw new Error('Für dieses Profil gibt es kein Passwort.')
      // Erst das alte Passwort prüfen – wie bei jeder App üblich.
      try {
        await api('/api/users/login', { body: { email: active.user.email, password: current }, token: null })
      } catch {
        throw new Error('Das bisherige Passwort stimmt nicht.')
      }
      await api(`/api/users/${active.user.id}`, { method: 'PATCH', body: { password: next } })
      // Frische Anmeldung holen, damit dieses Gerät angemeldet bleibt.
      const res = await api<{ token: string; user: User }>('/api/users/login', { body: { email: active.user.email, password: next }, token: null })
      persist(upsert({ token: res.token, user: res.user }, false, state))
    }

    const logout: Ctx['logout'] = async () => {
      setAuthToken(null)
      setState({ ready: true, profiles: [], activeId: null })
      await removeItem(KEY)
    }

    const deleteAccount: Ctx['deleteAccount'] = async () => {
      const parent = state.profiles.find((p) => !p.user.istKind)
      if (!parent) return
      await api(`/api/users/${parent.user.id}`, { method: 'DELETE', token: parent.token })
      await logout()
    }

    return {
      ready: state.ready,
      user: active?.user ?? null,
      tone: active?.user.tone ?? 'erwachsen',
      profiles: state.profiles,
      login,
      register,
      addChildSession,
      switchTo,
      refreshMe,
      updateMe,
      changePassword,
      logout,
      deleteAccount,
    }
  }, [state, persist, upsert])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): Ctx {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession außerhalb des SessionProvider')
  return ctx
}
