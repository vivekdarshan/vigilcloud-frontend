import { Suspense } from 'react'
import type { Metadata } from 'next'
import { Compliance } from '@/features/compliance/compliance'

export const metadata: Metadata = { title: 'Compliance' }

export default function Page() {
  return (
    // The filter is read from the URL, which is only known in the browser
    <Suspense>
      <Compliance />
    </Suspense>
  )
}
