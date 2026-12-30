import type { Metadata } from 'next'
import { Join } from '@/features/auth/join'

export const metadata: Metadata = { title: 'Join an organisation' }

export default function Page() {
  return <Join />
}
