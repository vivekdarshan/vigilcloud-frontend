import type { Metadata } from 'next'
import { AssetDetails } from '@/features/assets/asset-details'

export const metadata: Metadata = { title: 'Asset' }

export default async function Page({ params }: PageProps<'/assets/[assetId]'>) {
  return <AssetDetails id={(await params).assetId} />
}
