import { Suspense } from 'react'
import type { Metadata } from 'next'
import { FindingList } from '@/features/findings/finding-list'

export const metadata: Metadata = { title: 'Findings' }

export default function Page() {
  return (
    // The filters are read from the URL, which is only known in the browser
    <Suspense>
      <FindingList />
    </Suspense>
  )
}
