import { Suspense } from 'react'
import type { Metadata } from 'next'
import { AlertList } from '@/features/alerts/alert-list'

export const metadata: Metadata = { title: 'Alerts' }

export default function Page() {
  return (
    // The filters are read from the URL, which is only known in the browser
    <Suspense>
      <AlertList />
    </Suspense>
  )
}
