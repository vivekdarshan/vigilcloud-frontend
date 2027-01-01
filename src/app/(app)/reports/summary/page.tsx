import type { Metadata } from 'next'
import { SummaryReport } from '@/features/reports/summary-report'

export const metadata: Metadata = { title: 'Security summary' }

export default function Page() {
  return <SummaryReport />
}
