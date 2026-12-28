import type { Metadata } from 'next'
import { ConnectAccount } from '@/features/accounts/connect-account'

export const metadata: Metadata = { title: 'Connect an account' }

export default function Page() {
  return <ConnectAccount />
}
