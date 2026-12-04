import { router } from 'expo-router'
import { useState, useSyncExternalStore } from 'react'
import { Linking, Switch, View } from 'react-native'
import { SectionTitle } from '../../components/cards'
import { AvatarPicker, TonePicker } from '../../components/pickers'
import { Screen } from '../../components/Screen'
import { Avatar, Button, ErrorNote, Note, Tap, Txt } from '../../components/ui'
import { API_URL } from '../../lib/api'
import { confirm } from '../../lib/confirm'
import { fetchChildren, useLoad } from '../../lib/data'
import { authenticate, useLock } from '../../lib/lock'
import { useSession } from '../../lib/session'
import { cue, setSoundEnabled, soundEnabled, subscribeSound } from '../../lib/sound'
import { paper, seasonalOccasion, space, themeFor } from '../../lib/theme'
import { useT } from '../../lib/tone'
import { sameId, type Tone, type User } from '../../lib/types'

export default function ProfileTab() {
  const t = useT()
  const { user, profiles, switchTo, addChildSession, updateMe, logout, deleteAccount } = useSession()
  const theme = themeFor(seasonalOccasion())
  const lock = useLock()
  const sounds = useSyncExternalStore(subscribeSound, soundEnabled, soundEnabled)
  const [editAvatar, setEditAvatar] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const parent = profiles.find((p) => !p.user.istKind)?.user ?? null
  const isChild = Boolean(user?.istKind)
  const { data: children } = useLoad<User[]>(() => (parent ? fetchChildren(parent.id) : Promise.resolve([])), `${user?.id}-${profiles.length}`)

  if (!user) return null

  // Alle Profile dieses Geräts: Erwachsener zuerst, dann seine Kinder.
  // (Im Kindermodus liefert der Server die Geschwister nicht – dann zählen die gespeicherten Profile.)
  const kids: User[] = [...(children ?? [])]
  for (const p of profiles) if (p.user.istKind && !kids.some((k) => sameId(k.id, p.user.id))) kids.push(p.user)
  const people: User[] = [...(parent ? [parent] : []), ...kids]

  const guard = async (fn: () => Promise<void>) => {
    setError(null)
    try {
      await fn()
    } catch (e) {
      cue('error')
      setError(e instanceof Error ? e.message : 'Fehler')
    }
  }

  const choose = (person: User) =>
    guard(async () => {
      if (sameId(person.id, user.id)) return
      // Kindersicherung: aus dem Kindermodus zurück zu einem Erwachsenen nur mit Face ID / Geräte-Code.
      if (user.istKind && !person.istKind && lock.biometry.available) {
        if (!(await authenticate(`Zu ${person.name} wechseln`))) return
      }
      setBusyId(String(person.id))
      try {
        if (!profiles.some((p) => sameId(p.user.id, person.id))) await addChildSession(person.id)
        switchTo(person.id)
        cue('join')
      } finally {
        setBusyId(null)
      }
    })

  const onLogout = async () => {
    if (await confirm('Abmelden?', 'Alle Profile auf diesem Gerät werden abgemeldet.', 'Abmelden', false)) await logout()
  }

  const onDelete = async () => {
    const ok = await confirm(
      'Konto wirklich löschen?',
      'Dein Konto, alle Kinderprofile, Wunschzettel, Wünsche, Fotos und Reservierungen werden endgültig gelöscht. Das lässt sich nicht rückgängig machen.',
      'Endgültig löschen',
    )
    if (ok) await guard(deleteAccount)
  }

  return (
    <Screen title={t('profil.titel')}>
      <Note style={{ alignItems: 'center', gap: space.md }}>
        <Tap onPress={() => setEditAvatar((v) => !v)} accessibilityLabel="Figur ändern">
          <Avatar avatarKey={user.avatarKey} name={user.name} size={92} ring={theme.gold} />
        </Tap>
        <Txt variant="title" center>
          {user.name}
        </Txt>
        {editAvatar ? (
          <AvatarPicker
            value={user.avatarKey ?? ''}
            onChange={(avatarKey) => {
              setEditAvatar(false)
              void guard(() => updateMe({ avatarKey }))
            }}
          />
        ) : null}
      </Note>

      {error ? (
        <View style={{ marginTop: space.md }}>
          <ErrorNote message={error} />
        </View>
      ) : null}

      {people.length > 1 || !isChild ? (
        <>
          <SectionTitle color={theme.onSkySoft}>{t('profil.wechseln')}</SectionTitle>
          <Note style={{ gap: space.sm }}>
            {people.map((person) => {
              const active = sameId(person.id, user.id)
              return (
                <Tap
                  key={String(person.id)}
                  onPress={() => void choose(person)}
                  disabled={busyId != null}
                  accessibilityLabel={`Zu ${person.name} wechseln`}
                  accessibilityState={{ selected: active }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.md,
                    padding: space.sm,
                    borderRadius: 16,
                    backgroundColor: active ? '#FBE7B5' : 'transparent',
                  }}>
                  <Avatar avatarKey={person.avatarKey} name={person.name} size={46} />
                  <Txt variant="bodyBold" style={{ flex: 1 }} numberOfLines={1}>
                    {person.name}
                  </Txt>
                  <Txt variant="small" color={paper.inkSoft}>
                    {active ? '✓' : busyId === String(person.id) ? '…' : person.istKind ? 'Kind' : ''}
                  </Txt>
                </Tap>
              )
            })}
            {isChild ? null : <Button label={t('profil.kindNeu')} icon="🧸" variant="paper" small sound="open" onPress={() => router.push('/kind/neu')} />}
          </Note>
        </>
      ) : null}

      <SectionTitle color={theme.onSkySoft}>{t('profil.ton')}</SectionTitle>
      <Note>
        <TonePicker value={user.tone} onChange={(tone: Tone) => void guard(() => updateMe({ tone }))} />
      </Note>

      <SectionTitle color={theme.onSkySoft}>{t('profil.toene')}</SectionTitle>
      <Note style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Txt style={{ flex: 1 }}>{sounds ? '🔔 An' : '🔕 Aus'}</Txt>
        <Switch
          value={sounds}
          onValueChange={(v) => {
            setSoundEnabled(v)
            if (v) cue('success')
          }}
          trackColor={{ true: theme.accent, false: paper.line }}
          accessibilityLabel={t('profil.toene')}
        />
      </Note>

      {isChild || !lock.biometry.available ? null : (
        <>
          <SectionTitle color={theme.onSkySoft}>Sicherheit</SectionTitle>
          <Note style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Txt style={{ flex: 1 }}>🔐 Mit {lock.biometry.label} sperren</Txt>
              <Switch
                value={lock.enabled}
                onValueChange={(v) => void lock.setEnabled(v).then((ok) => ok && cue('success'))}
                trackColor={{ true: theme.accent, false: paper.line }}
                accessibilityLabel={`App mit ${lock.biometry.label} sperren`}
              />
            </View>
            <Txt variant="small" color={paper.inkSoft}>
              Beim Öffnen der App und beim Wechsel aus einem Kinderprofil zurück zu dir.
            </Txt>
          </Note>
        </>
      )}

      {isChild ? null : (
        <View style={{ gap: space.sm, marginTop: space.xl }}>
          <Button label="Konto & Sicherheit" icon="🔑" variant="ghost" sound="open" onPress={() => router.push('/konto')} />
          <Button label="Datenschutz" variant="ghost" small onPress={() => void Linking.openURL(`${API_URL}/datenschutz`)} />
          <Button label={t('profil.abmelden')} variant="ghost" onPress={() => void onLogout()} />
          <Button label={t('profil.loeschen')} variant="danger" small onPress={() => void onDelete()} />
        </View>
      )}
    </Screen>
  )
}
