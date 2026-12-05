import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { router, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { ActivityIndicator, Platform, Text, View } from 'react-native'
import { FlyAway } from '../../components/Celebrate'
import { Screen } from '../../components/Screen'
import { Button, Chip, Field, Note, Tap, Txt } from '../../components/ui'
import { uploadImage, type PickedImage } from '../../lib/api'
import { createWish, fetchList, linkPreview, useLoad } from '../../lib/data'
import { formatPrice, hostOf, looksLikeUrl, normalizeUrl, parsePrice } from '../../lib/format'
import { useSession } from '../../lib/session'
import { getPendingShare, setPendingShare } from '../../lib/share'
import { cue } from '../../lib/sound'
import { paper, radius, space, themeFor } from '../../lib/theme'
import { useT } from '../../lib/tone'
import { asDoc, type LinkPreview, type User } from '../../lib/types'

const MAX_PHOTOS = 3

export default function NewWish() {
  const t = useT()
  const { user } = useSession()
  const params = useLocalSearchParams<{ list: string; kind?: string; shared?: string }>()
  const secret = params.kind === 'vorschlag'
  const { data: list } = useLoad(() => fetchList(params.list), `${params.list}-${user?.id}`)
  const theme = themeFor(list?.occasion)
  const ownerName = asDoc<User>(list?.owner)?.name ?? ''

  // Aus dem Teilen-Menü: Link, Name und Bilder sind schon da – der Mensch prüft nur noch.
  const [shared] = useState(() => (params.shared === '1' ? getPendingShare() : null))
  const [title, setTitle] = useState(shared?.title ?? '')
  const [description, setDescription] = useState('')
  const [link, setLink] = useState(shared?.url ?? '')
  const [preview, setPreview] = useState<LinkPreview | null>(null)
  const [previewBusy, setPreviewBusy] = useState(false)
  const [store, setStore] = useState('')
  const [price, setPrice] = useState('')
  const [priority, setPriority] = useState(2)
  const [photos, setPhotos] = useState<PickedImage[]>(shared?.images.slice(0, MAX_PHOTOS) ?? [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [flying, setFlying] = useState(false)
  const lastChecked = useRef('')

  const checkLink = async () => {
    const url = normalizeUrl(link)
    if (!looksLikeUrl(url) || url === lastChecked.current) return
    lastChecked.current = url
    setPreviewBusy(true)
    try {
      const p = await linkPreview(url)
      setPreview(p)
      // Leere Felder aus dem Shop vorbelegen – nie etwas überschreiben.
      if (!title.trim() && p.title) setTitle(p.title.slice(0, 120))
      if (!price.trim() && p.price) setPrice(String(p.price).replace('.', ','))
    } catch {
      setPreview(null)
    } finally {
      setPreviewBusy(false)
    }
  }

  // Geteilter Link: Vorschau gleich holen, damit Shop, Bild und Preis ohne Tippen dastehen.
  const checkShared = useEffectEvent(() => void checkLink())
  useEffect(() => {
    if (!shared?.url) return
    const id = setTimeout(checkShared, 0)
    return () => clearTimeout(id)
  }, [shared])

  const pick = async (camera: boolean) => {
    setError(null)
    try {
      if (camera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync()
        if (!perm.granted) return setError('Ohne Kamera-Erlaubnis geht kein Foto. Du kannst sie in den Einstellungen erlauben.')
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7, allowsEditing: false }
      const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync({ ...opts, allowsMultipleSelection: true, selectionLimit: MAX_PHOTOS - photos.length })
      if (res.canceled) return
      const picked = res.assets.map((a) => ({ uri: a.uri, mimeType: a.mimeType, fileName: a.fileName, file: (a as { file?: File }).file ?? null }))
      setPhotos((cur) => [...cur, ...picked].slice(0, MAX_PHOTOS))
    } catch {
      setError('Das Foto konnte nicht geladen werden.')
    }
  }

  const submit = async () => {
    if (title.trim().length < 2) return setError('Was ist der Wunsch? Bitte einen Namen eintragen.')
    const url = link.trim() ? normalizeUrl(link) : ''
    if (url && !looksLikeUrl(url)) return setError('Der Link sieht nicht richtig aus.')
    setBusy(true)
    setError(null)
    try {
      const uploaded = []
      for (const p of photos) uploaded.push((await uploadImage(p, title.trim())).id)
      await createWish({
        wishlist: Number.isNaN(Number(params.list)) ? params.list : Number(params.list),
        title: title.trim(),
        description: description.trim() || undefined,
        photos: uploaded,
        links: url ? [{ url, shop: preview?.shop ?? hostOf(url), image: preview?.image ?? undefined, label: preview?.title?.slice(0, 120) ?? undefined }] : [],
        store: store.trim() || undefined,
        price: parsePrice(price) ?? undefined,
        priority,
        kind: secret ? 'vorschlag' : 'wunsch',
      })
      if (shared) setPendingShare(null)
      cue(secret ? 'secret' : 'send')
      setFlying(true)
    } catch (e) {
      cue('error')
      setError(e instanceof Error ? e.message : 'Fehler')
      setBusy(false)
    }
  }

  const done = useCallback(() => {
    setFlying(false)
    if (router.canGoBack()) router.back()
    else router.replace(`/zettel/${params.list}`)
  }, [params.list])

  return (
    <View style={{ flex: 1 }}>
      <Screen
        occasion={list?.occasion}
        back
        title={secret ? t('wunsch.idee.titel', { name: ownerName }) : t('wunsch.neu.titel')}
        subtitle={secret ? t('zettel.geheimHinweis', { name: ownerName }) : undefined}
        footer={
          <Button
            label={secret ? t('wunsch.idee.senden') : t('wunsch.senden')}
            icon={secret ? '🤫' : '📮'}
            onPress={() => void submit()}
            loading={busy}
            sound={null}
          />
        }>
        <Note style={{ gap: space.lg }}>
          <Field label={t('wunsch.feld.titel')} value={title} onChangeText={setTitle} placeholder={t('wunsch.feld.titel.ph')} maxLength={120} autoFocus={Platform.OS !== 'web' && !shared} />

          {/* Fotos */}
          <View style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {photos.map((p, i) => (
                <Tap key={p.uri} onPress={() => setPhotos((cur) => cur.filter((_, j) => j !== i))} accessibilityLabel={`Foto ${i + 1} entfernen`}>
                  <Image source={{ uri: p.uri }} style={{ width: 88, height: 88, borderRadius: radius.md }} contentFit="cover" />
                  <View style={{ position: 'absolute', top: -6, right: -6, width: 26, height: 26, borderRadius: 13, backgroundColor: paper.ink, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#fff', fontSize: 14, lineHeight: 16 }} allowFontScaling={false}>
                      ×
                    </Text>
                  </View>
                </Tap>
              ))}
            </View>
            {photos.length < MAX_PHOTOS ? (
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                {Platform.OS !== 'web' ? <Button label={t('wunsch.foto')} icon="📷" variant="paper" small style={{ flex: 1 }} onPress={() => void pick(true)} /> : null}
                <Button label={t('wunsch.fotoWahl')} icon="🖼️" variant="paper" small style={{ flex: 1 }} onPress={() => void pick(false)} />
              </View>
            ) : null}
          </View>

          <Field label={t('wunsch.feld.text')} value={description} onChangeText={setDescription} placeholder={t('wunsch.feld.text.ph')} multiline maxLength={1000} />

          {/* Link mit Vorschau */}
          <View style={{ gap: space.sm }}>
            <Field
              label={t('wunsch.feld.link')}
              value={link}
              onChangeText={(v) => {
                setLink(v)
                if (preview) setPreview(null)
              }}
              onBlur={() => void checkLink()}
              onSubmitEditing={() => void checkLink()}
              placeholder="https://…"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              textContentType="URL"
            />
            {previewBusy ? (
              <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
                <ActivityIndicator color={theme.accent} />
                <Txt variant="small" color={paper.inkSoft}>
                  {t('wunsch.linkLaden')}
                </Txt>
              </View>
            ) : preview && (preview.title || preview.image) ? (
              <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center', backgroundColor: paper.raised, borderRadius: radius.md, borderWidth: 1.5, borderColor: paper.line, padding: space.sm }}>
                {preview.image ? <Image source={{ uri: preview.image }} style={{ width: 60, height: 60, borderRadius: radius.sm }} contentFit="cover" /> : null}
                <View style={{ flex: 1 }}>
                  <Txt variant="small" numberOfLines={2} style={{ fontFamily: 'AtkinsonHyperlegible_700Bold' }}>
                    {preview.title ?? preview.shop}
                  </Txt>
                  <Txt variant="small" color={paper.inkSoft} numberOfLines={1}>
                    {[preview.shop, formatPrice(preview.price)].filter(Boolean).join(' · ')}
                  </Txt>
                </View>
              </View>
            ) : null}
          </View>

          <Field label={t('wunsch.feld.laden')} value={store} onChangeText={setStore} placeholder="z. B. Spielwaren Müller, Marktplatz" maxLength={120} />
          <Field label={t('wunsch.feld.preis')} value={price} onChangeText={setPrice} placeholder="z. B. 25" keyboardType="decimal-pad" maxLength={10} />

          {secret ? null : (
            <View style={{ gap: space.sm }}>
              <Txt variant="label" color={paper.inkSoft}>
                {t('wunsch.feld.prio')}
              </Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                {([1, 2, 3] as const).map((p) => (
                  <Chip key={p} label={t(`wunsch.prio.${p}`)} icon={'♥'.repeat(p)} selected={priority === p} onPress={() => setPriority(p)} />
                ))}
              </View>
            </View>
          )}

          {error ? (
            <Txt variant="small" color={paper.danger} accessibilityRole="alert">
              {error}
            </Txt>
          ) : null}
        </Note>
      </Screen>
      <FlyAway
        visible={flying}
        emoji={secret ? '🤫' : '📜'}
        stampText={secret ? 'GEHEIM' : 'ZUGESTELLT'}
        message={secret ? t('wunsch.idee.gesendet', { name: ownerName }) : t('wunsch.gesendet')}
        onDone={done}
      />
    </View>
  )
}
