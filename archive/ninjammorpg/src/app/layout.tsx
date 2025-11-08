import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Toaster } from '@/components/ui/toaster'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Ninja MMORPG - Domínios em Guerra',
  description: 'Um MMORPG épico com sistema de geopolítica, combates estratégicos, torneios e transformações espirituais. Junte-se à guerra entre domínios!',
  keywords: 'MMORPG, ninja, domínios, guerra, torneios, espíritos, transformações, geopolítica',
  authors: [{ name: 'Ninja MMORPG Team' }],
  viewport: 'width=device-width, initial-scale=1',
  themeColor: '#000000',
  openGraph: {
    title: 'Ninja MMORPG - Domínios em Guerra',
    description: 'Um MMORPG épico com sistema de geopolítica, combates estratégicos, torneios e transformações espirituais.',
    url: 'https://ninja-mmorp.vercel.app',
    siteName: 'Ninja MMORPG',
    images: [
      {
        url: 'https://ninja-mmorp.vercel.app/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Ninja MMORPG',
      },
    ],
    locale: 'pt_BR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ninja MMORPG - Domínios em Guerra',
    description: 'Um MMORPG épico com sistema de geopolítica, combates estratégicos, torneios e transformações espirituais.',
    images: ['https://ninja-mmorp.vercel.app/twitter-image.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR">
      <body className={inter.className}>
        <div className="min-h-screen bg-background">
          {children}
        </div>
        <Toaster />
      </body>
    </html>
  )
}
