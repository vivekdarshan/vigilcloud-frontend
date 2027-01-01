'use client'

import { useState } from 'react'
import { ClipboardCheck, Download, FileText, ShieldAlert } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import { download } from '@/lib/api/client'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { PageHeading } from '@/components/common/page'

export function Reports() {
  return (
    <>
      <PageHeading
        title='Reports'
        description='Share your security status with people outside VigilCloud.'
      />
      <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-3'>
        <ReportCard
          icon={FileText}
          title='Security summary'
          description='For managers: where you stand, what changed in the last 30 days, and what to fix first.'
        >
          <OpenReport href='/reports/summary' name='security summary' />
        </ReportCard>
        <ReportCard
          icon={ClipboardCheck}
          title='CIS compliance'
          description='For audits: the result of every CIS AWS control, with the accounts it covers.'
        >
          <OpenReport href='/reports/compliance' name='CIS compliance report' />
          <DownloadCsv name='compliance' label='CIS compliance' />
        </ReportCard>
        <ReportCard
          icon={ShieldAlert}
          title='Findings'
          description='For your own analysis: every finding that isn’t resolved, with its resource and how to fix it.'
        >
          <DownloadCsv name='findings' label='findings' />
        </ReportCard>
      </div>
      <p className='text-muted-foreground mt-4 text-sm'>
        To get a PDF, open a report and choose Print or save as PDF. CSV files
        open in Excel and Google Sheets.
      </p>
    </>
  )
}

function ReportCard({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof FileText
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className='flex items-center gap-2'>
            <Icon className='size-4' aria-hidden /> {title}
          </h2>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className='mt-auto flex flex-wrap gap-2'>
        {children}
      </CardContent>
    </Card>
  )
}

function OpenReport({ href, name }: { href: string; name: string }) {
  return (
    <Button asChild size='sm'>
      <Link href={href} aria-label={`Open the ${name}`}>
        Open report
      </Link>
    </Button>
  )
}

function DownloadCsv({
  name,
  label,
}: {
  name: 'compliance' | 'findings'
  label: string
}) {
  const [busy, setBusy] = useState(false)
  async function start() {
    setBusy(true)
    try {
      const day = new Date().toLocaleDateString('sv') // 2027-01-31
      await download(`/reports/${name}.csv`, `vigilcloud-${name}-${day}.csv`)
    } catch (error) {
      toast.error((error as Error).message)
    }
    setBusy(false)
  }
  return (
    <Button
      variant='outline'
      size='sm'
      disabled={busy}
      onClick={start}
      aria-label={`Download ${label} as CSV`}
    >
      <Download /> {busy ? 'Preparing…' : 'Download CSV'}
    </Button>
  )
}
