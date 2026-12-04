import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  resolve: {
    alias: {
      '@payload-config': path.resolve('src/payload.config.ts'),
      '@': path.resolve('src'),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.{test,spec}.ts'],
    env: {
      DATABASE_URI: 'file:./wunschzettel-test.db',
      PAYLOAD_SECRET: 'test-secret-not-for-production',
    },
    testTimeout: 30000,
    hookTimeout: 60000,
    // Integrationstests teilen sich EINE SQLite-Datei -> seriell (sonst SQLITE_BUSY).
    fileParallelism: false,
  },
})
