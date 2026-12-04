/** Eingebaute Avatare: Figur + Hintergrundfarbe. Kein Foto nötig – wichtig für Kinderprofile. */
export const AVATARS = {
  elch: { emoji: '🦌', bg: '#C98B4A' },
  fuchs: { emoji: '🦊', bg: '#E8763A' },
  eule: { emoji: '🦉', bg: '#7A5C8E' },
  pinguin: { emoji: '🐧', bg: '#3D6E9E' },
  baer: { emoji: '🐻', bg: '#9A6B4B' },
  hase: { emoji: '🐰', bg: '#D98BA6' },
  igel: { emoji: '🦔', bg: '#8C7A5B' },
  katze: { emoji: '🐱', bg: '#E0A53C' },
  hund: { emoji: '🐶', bg: '#B8834F' },
  drache: { emoji: '🐲', bg: '#3F9A6B' },
  einhorn: { emoji: '🦄', bg: '#B08AD9' },
  stern: { emoji: '⭐', bg: '#2F5E8C' },
  wichtel: { emoji: '🧝', bg: '#2E7D4F' },
  schneemann: { emoji: '⛄', bg: '#5B8FB0' },
  rakete: { emoji: '🚀', bg: '#4B4BA8' },
  robo: { emoji: '🤖', bg: '#5E7480' },
} as const

export type AvatarKey = keyof typeof AVATARS
export const avatarKeys = Object.keys(AVATARS) as AvatarKey[]

export function avatarFor(key: string | null | undefined, fallbackSeed = '') {
  if (key && key in AVATARS) return AVATARS[key as AvatarKey]
  // Stabiler Ersatz aus dem Namen, damit jede Person "ihre" Figur behält.
  let h = 0
  for (let i = 0; i < fallbackSeed.length; i++) h = (h * 31 + fallbackSeed.charCodeAt(i)) >>> 0
  return AVATARS[avatarKeys[h % avatarKeys.length]]
}

export const randomAvatar = (): AvatarKey => avatarKeys[Math.floor(Math.random() * avatarKeys.length)]
