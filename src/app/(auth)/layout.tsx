import { APP_CONFIG } from '@/config/app'
import { ShieldCheck } from 'lucide-react'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <main className='flex min-h-svh flex-col items-center justify-center gap-6 p-4'>
      <div className='flex items-center gap-2 text-lg font-semibold'>
        <ShieldCheck aria-hidden /> {APP_CONFIG.name}
      </div>
      {children}
    </main>
  )
}
