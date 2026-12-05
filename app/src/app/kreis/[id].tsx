import * as Clipboard from 'expo-clipboard'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, Share, Text, View } from 'react-native'
import { SectionTitle } from '../../components/cards'
import { Screen } from '../../components/Screen'
import { Avatar, Button, Chip, ErrorNote, Note, Tag, Txt } from '../../components/ui'
import { API_URL } from '../../lib/api'
import { confirm } from '../../lib/confirm'
import { addChildToCircle, fetchChildren, fetchCircle, fetchMembers, leaveCircle, renewCode, useLoad } from '../../lib/data'
import { formatCode } from '../../lib/format'
import { useSession } from '../../lib/session'
import { cue } from '../../lib/sound'
import { fonts, paper, seasonalOccasion, space, themeFor } from '../../lib/theme'
import { useT } from '../../lib/tone'
import { asDoc, sameId, type User } from '../../lib/types'

export default function CircleDetail() {
  const t = useT()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { user } = useSession()
  const theme = themeFor(seasonalOccasion())
  const [copied, setCopied] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const { data, loading, error, refreshing, refresh, reload } = useLoad(async () => {
    const [circle, members, children] = await Promise.all([
      fetchCircle(id),
      fetchMembers(id),
      user && !user.istKind ? fetchChildren(user.id) : Promise.resolve([] as User[]),
    ])
    return { circle, members, children }
  }, `${id}-${user?.id}`)

  const circle = data?.circle
  const me = data?.members.find((m) => sameId(m.user, user?.id))
  const isAdmin = me?.role === 'admin'
  const missingKids = data?.children.filter((c) => !data.members.some((m) => sameId(m.user, c.id))) ?? []
  const code = circle?.inviteCode ?? ''
  const inviteText = circle
    ? `${circle.emoji ?? '🎁'} Komm in unseren Wunschwichtel-Kreis „${circle.name}“!\nCode: ${formatCode(code)}\n${API_URL}/einladung/${code}`
    : ''

  const run = async (fn: () => Promise<unknown>) => {
    setActionError(null)
    try {
      await fn()
      await reload()
    } catch (e) {
      cue('error')
      setActionError(e instanceof Error ? e.message : 'Fehler')
    }
  }

  const copy = async () => {
    await Clipboard.setStringAsync(formatCode(code))
    cue('success')
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const renew = async () => {
    if (await confirm('Neuen Code erzeugen?', 'Der alte Code funktioniert danach nicht mehr. Wer schon dabei ist, bleibt dabei.', 'Neuer Code', false)) await run(() => renewCode(id))
  }

  const leave = async () => {
    if (!me || !circle) return
    if (!(await confirm('Kreis verlassen?', `Du siehst die Zettel aus „${circle.name}“ dann nicht mehr.`, 'Verlassen'))) return
    try {
      await leaveCircle(me.id)
      router.back()
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Fehler')
    }
  }

  return (
    <Screen back title={circle ? `${circle.emoji ?? '🏡'} ${circle.name}` : ' '} refreshing={refreshing} onRefresh={refresh}>
      {loading ? <ActivityIndicator color={theme.onSky} style={{ marginTop: space.xxl }} accessibilityLabel={t('laden')} /> : null}
      {error && !data ? <ErrorNote message={error} onRetry={reload} retryLabel={t('nochmal')} /> : null}

      {circle ? (
        <>
          {code && !user?.istKind ? (
            <Note style={{ gap: space.md, alignItems: 'center' }} tilt={-0.8}>
              <Txt variant="label" color={paper.inkSoft}>
                {t('kreis.code')}
              </Txt>
              <Text
                selectable
                allowFontScaling={false}
                accessibilityLabel={`Einladungscode ${code.split('').join(' ')}`}
                style={{ fontFamily: fonts.display, fontSize: 38, letterSpacing: 5, color: paper.ink }}>
                {formatCode(code)}
              </Text>
              <Txt variant="small" color={paper.inkSoft} center>
                {t('kreis.codeHinweis')}
              </Txt>
              <View style={{ flexDirection: 'row', gap: space.sm, alignSelf: 'stretch' }}>
                <Button label={t('kreis.teilen')} icon="💌" style={{ flex: 1 }} onPress={() => void Share.share({ message: inviteText }).catch(() => undefined)} />
                <Button label={copied ? 'Kopiert ✓' : 'Kopieren'} variant="paper" style={{ flex: 1 }} sound={null} onPress={() => void copy()} />
              </View>
              {isAdmin ? <Button label="Neuen Code erzeugen" variant="paper" small onPress={() => void renew()} /> : null}
            </Note>
          ) : null}

          {actionError ? (
            <View style={{ marginTop: space.md }}>
              <ErrorNote message={actionError} />
            </View>
          ) : null}

          <SectionTitle color={theme.onSkySoft}>{`Mitglieder (${data!.members.length})`}</SectionTitle>
          <Note style={{ gap: space.md }}>
            {data!.members.map((m) => {
              const u = asDoc<User>(m.user)
              return (
                <View key={String(m.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                  <Avatar avatarKey={u?.avatarKey} name={u?.name} size={44} />
                  <Txt variant="bodyBold" style={{ flex: 1 }} numberOfLines={1}>
                    {u?.name ?? '…'}
                    {sameId(m.user, user?.id) ? ' (du)' : ''}
                  </Txt>
                  {m.role === 'admin' ? <Tag label="Gründer" tone="gold" icon="⭐" /> : u?.istKind ? <Tag label="Kind" icon="🧸" /> : null}
                </View>
              )
            })}
          </Note>

          {missingKids.length > 0 ? (
            <>
              <SectionTitle color={theme.onSkySoft}>Kind in den Kreis holen</SectionTitle>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                {missingKids.map((c) => (
                  <Chip key={String(c.id)} label={`+ ${c.name}`} icon="🧸" onSky onPress={() => void run(() => addChildToCircle(id, c.id)).then(() => cue('join'))} />
                ))}
              </View>
            </>
          ) : null}

          {me && !user?.istKind ? (
            <View style={{ marginTop: space.xl }}>
              <Button label="Kreis verlassen" variant="ghost" small onPress={() => void leave()} />
            </View>
          ) : null}
        </>
      ) : null}
    </Screen>
  )
}
