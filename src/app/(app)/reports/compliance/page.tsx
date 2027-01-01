import type { Metadata } from 'next'
import { ComplianceReport } from '@/features/reports/compliance-report'

export const metadata: Metadata = { title: 'CIS compliance report' }

export default function Page() {
  return <ComplianceReport />
}
