import type { Metadata } from 'next'
import { FindingDetails } from '@/features/findings/finding-details'

export const metadata: Metadata = { title: 'Finding' }

export default async function Page({
  params,
}: PageProps<'/findings/[findingId]'>) {
  return <FindingDetails id={(await params).findingId} />
}
