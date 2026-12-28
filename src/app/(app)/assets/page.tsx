import { Suspense } from 'react'
import type { Metadata } from 'next'
import { AssetInventory } from '@/features/assets/asset-inventory'

export const metadata: Metadata = { title: 'Assets' }

export default function Page() {
  return (
    // The filters are read from the URL, which is only known in the browser
    <Suspense>
      <AssetInventory />
    </Suspense>
  )
}
