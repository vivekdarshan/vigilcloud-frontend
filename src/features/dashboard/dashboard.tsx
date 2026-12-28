'use client'

import { Cloud, Plus } from 'lucide-react'
import Link from 'next/link'
import { useAccounts, useAssetSummary, useDashboard } from '@/lib/api/queries'
import { useCan } from '@/lib/api/session'
import { type AssetSummary, type DashboardSummary } from '@/lib/api/types'
import { SEVERITIES, ago, typeLabel } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState, LoadError, PageHeading } from '@/components/common/page'
import { AccountTable } from '../accounts/account-list'

export function Dashboard() {
  const summary = useDashboard()
  const assets = useAssetSummary()
  const accounts = useAccounts()
  const canConnect = useCan('accounts:manage')
  const failed = [summary, assets, accounts].find((q) => q.isError)

  if (failed?.error)
    return (
      <LoadError
        error={failed.error}
        retry={() => [summary, assets, accounts].forEach((q) => q.refetch())}
      />
    )
  if (!summary.data || !assets.data || !accounts.data)
    return (
      <div className='space-y-4' aria-busy='true'>
        <Skeleton className='h-9 w-48' />
        <Skeleton className='h-28 w-full' />
        <Skeleton className='h-72 w-full' />
      </div>
    )

  if (!accounts.data.total)
    return (
      <>
        <PageHeading title='Dashboard' />
        <Card>
          <EmptyState
            icon={Cloud}
            title='Connect your first cloud account'
            description='We use a read-only role to find your resources and check their security settings. It takes about five minutes.'
          >
            {canConnect && (
              <Button asChild>
                <Link href='/accounts/connect'>
                  <Plus /> Connect AWS account
                </Link>
              </Button>
            )}
          </EmptyState>
        </Card>
      </>
    )

  const open = Object.values(summary.data.openFindings).reduce(
    (a, b) => a + b,
    0
  )
  return (
    <>
      <PageHeading
        title='Dashboard'
        description={
          summary.data.lastScanAt
            ? `Last scan ${ago(summary.data.lastScanAt)}`
            : 'No scan has finished yet'
        }
      />
      <div className='mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4'>
        <Stat
          label='Posture score'
          value={summary.data.score ?? '–'}
          detail={
            summary.data.score === null ? 'After the first scan' : 'Out of 100'
          }
        />
        <Stat
          label='Assets'
          value={assets.data.total}
          href='/assets'
          detail={`In ${assets.data.regions.filter((r) => r !== 'global').length} regions`}
        />
        <Stat
          label='Publicly exposed'
          value={assets.data.exposed}
          href='/assets?exposed=true'
          detail='Confirmed or likely'
        />
        <Stat
          label='Open findings'
          value={open}
          href='/findings'
          detail={`${summary.data.openFindings.critical} critical`}
        />
      </div>
      <div className='mb-4 grid gap-4 lg:grid-cols-3'>
        <AssetTypes summary={assets.data} />
        <OpenFindings counts={summary.data.openFindings} />
      </div>
      <AccountTable accounts={accounts.data.items} />
    </>
  )
}

function Stat({
  label,
  value,
  detail,
  href,
}: {
  label: string
  value: number | string
  detail: string
  href?: string
}) {
  const card = (
    <Card
      className={cn(
        'h-full gap-1 p-5',
        href && 'hover:bg-muted/50 transition-colors'
      )}
    >
      <p className='text-muted-foreground text-sm'>{label}</p>
      <p className='text-3xl font-semibold'>{value.toLocaleString()}</p>
      <p className='text-muted-foreground text-xs'>{detail}</p>
    </Card>
  )
  return href ? <Link href={href}>{card}</Link> : card
}

function AssetTypes({ summary }: { summary: AssetSummary }) {
  const largest = Math.max(1, ...summary.types.map((t) => t.count))
  return (
    <Card className='lg:col-span-2'>
      <CardHeader>
        <CardTitle>Assets by type</CardTitle>
        <CardDescription>Choose a type to see its assets.</CardDescription>
      </CardHeader>
      <CardContent>
        {summary.types.length === 0 && (
          <p className='text-muted-foreground text-sm'>
            Nothing discovered yet.
          </p>
        )}
        <ul className='space-y-1'>
          {summary.types.map((t) => (
            <li key={t.normalizedType}>
              <Link
                href={`/assets?type=${encodeURIComponent(t.normalizedType)}`}
                title={`${t.count} found, ${t.exposed} publicly exposed`}
                className='hover:bg-muted/60 -mx-2 grid grid-cols-[8.5rem_1fr_3rem] items-center gap-3 rounded-md px-2 py-1.5 text-sm'
              >
                <span className='truncate'>{typeLabel(t.normalizedType)}</span>
                <span aria-hidden>
                  <span
                    className='bg-bar block h-3 min-w-1 rounded-e-sm'
                    style={{ width: `${(t.count / largest) * 100}%` }}
                  />
                </span>
                <span className='text-end tabular-nums'>
                  {t.count.toLocaleString()}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

function OpenFindings({
  counts,
}: {
  counts: DashboardSummary['openFindings']
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Open findings</CardTitle>
        <CardDescription>By severity, across every account.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className='space-y-1 text-sm'>
          {SEVERITIES.map((s) => (
            <li key={s.key}>
              <Link
                href={`/findings?severity=${s.key}`}
                className='hover:bg-muted/60 -mx-2 flex items-center gap-2 rounded-md px-2 py-1.5'
              >
                <span
                  className={cn('size-2.5 rounded-full', s.dot)}
                  aria-hidden
                />
                {s.label}
                <span className='ms-auto font-medium tabular-nums'>
                  {counts[s.key]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
