import { APP_CONFIG } from '@/config/app'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from './providers'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: { default: APP_CONFIG.name, template: `%s · ${APP_CONFIG.name}` },
  description:
    'Cloud security posture management for AWS, Azure and Google Cloud.',
  icons: { icon: '/images/favicon.svg' },
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // next-themes sets the class before React starts
    <html lang='en' className={inter.variable} suppressHydrationWarning>
      <body className='font-sans antialiased'>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
