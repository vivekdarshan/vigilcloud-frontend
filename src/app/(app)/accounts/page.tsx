import type { Metadata } from 'next'
import { AccountList } from '@/features/accounts/account-list'

export const metadata: Metadata = { title: 'Cloud accounts' }

export default function Page() {
  return <AccountList />
}
