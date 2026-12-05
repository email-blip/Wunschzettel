import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import './site.css'

export const metadata: Metadata = {
  title: 'Wunschwichtel',
  description: 'Wunschzettel für die ganze Familie – geheim reservieren, nichts doppelt schenken.',
  robots: { index: false, follow: false },
}

export const viewport: Viewport = { themeColor: '#123A31', width: 'device-width', initialScale: 1 }

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de">
      <body>
        <a className="skip" href="#inhalt">
          Zum Inhalt springen
        </a>
        <main id="inhalt" className="stage">
          {children}
        </main>
      </body>
    </html>
  )
}
