import { postgresAdapter } from '@payloadcms/db-postgres'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { de } from '@payloadcms/translations/languages/de'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Circles } from './collections/Circles'
import { Media } from './collections/Media'
import { Memberships } from './collections/Memberships'
import { PushTokens } from './collections/PushTokens'
import { Reservations } from './collections/Reservations'
import { Users } from './collections/Users'
import { Wishes } from './collections/Wishes'
import { Wishlists } from './collections/Wishlists'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

/**
 * DB-Adapter umschaltbar (Haus-Standard wie Hofhelden):
 *  - PRODUKTION  -> Postgres, wenn DATABASE_URI mit "postgres" beginnt.
 *  - ENTWICKLUNG -> SQLite-Datei als Fallback (kein Docker/Postgres nötig).
 */
const databaseUri = process.env.DATABASE_URI || ''
const usePostgres = databaseUri.startsWith('postgres')

const db = usePostgres
  ? postgresAdapter({
      pool: { connectionString: databaseUri },
      push: process.env.DB_PUSH !== 'false',
    })
  : sqliteAdapter({ client: { url: databaseUri || 'file:./wunschzettel-dev.db' } })

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: '· Wunschzettel' },
  },
  i18n: { fallbackLanguage: 'de', supportedLanguages: { de } },
  collections: [Users, Circles, Memberships, Wishlists, Wishes, Reservations, Media, PushTokens],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db,
  sharp,
  // Die App ist ein nativer Client (kein Browser-Origin); CSRF-Schutz betrifft nur Cookie-Sitzungen (Admin).
  cors: '*',
  plugins: [],
})
