'use client'

import {
  CheckCircle2,
  CircleDashed,
  ClipboardCheck,
  Hand,
  XCircle,
} from 'lucide-react'
import Link from 'next/link'
import { useCompliance } from '@/lib/api/queries'
import { type ComplianceControl } from '@/lib/api/types'
import { ago } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useUrlFilters } from '@/components/common/list-controls'
import { EmptyState, LoadError, PageHeading } from '@/components/common/page'

type Status = ComplianceControl['status']

export const CONTROL_STATUSES: {
  key: Status
  label: string
  hint: string
  icon: typeof CheckCircle2
  color: string
}[] = [
  {
    key: 'fail',
    label: 'Failed',
    hint: 'At least one open finding',
    icon: XCircle,
    color: 'text-severity-critical',
  },
  {
    key: 'pass',
    label: 'Passed',
    hint: 'Checked in every account',
    icon: CheckCircle2,
    color: 'text-success',
  },
  {
    key: 'not_assessed',
    label: 'Not assessed',
    hint: 'No check yet, or data was missing',
    icon: CircleDashed,
    color: 'text-muted-foreground',
  },
  {
    key: 'manual',
    label: 'Manual',
    hint: 'You need to review these yourself',
    icon: Hand,
    color: 'text-muted-foreground',
  },
]

export function Compliance() {
  const compliance = useCompliance()
  const { value, set } = useUrlFilters()
  const selected = CONTROL_STATUSES.find((s) => s.key === value('status'))?.key

  if (compliance.isError)
    return <LoadError error={compliance.error} retry={compliance.refetch} />
  if (!compliance.data) return <Skeleton className='h-96 w-full' />
  const { name, version, sections, controls, evaluatedAt } = compliance.data
  if (!evaluatedAt)
    return (
      <>
        <PageHeading title='Compliance' />
        <Card>
          <EmptyState
            icon={ClipboardCheck}
            title='No results yet'
            description={`Results for the ${name} appear after the first scan of a connected account.`}
          />
        </Card>
      </>
    )

  const shown = controls.filter((c) => !selected || c.status === selected)
  return (
    <>
      <PageHeading
        title='Compliance'
        description={`${name} ${version}, across all your accounts. Last scan ${ago(evaluatedAt)}.`}
      />
      <div className='mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4'>
        {CONTROL_STATUSES.map(({ key, label, hint, icon: Icon, color }) => (
          <button
            key={key}
            type='button'
            aria-pressed={selected === key}
            onClick={() => set({ status: selected === key ? '' : key })}
            className={cn(
              'bg-card hover:bg-muted/50 focus-visible:ring-ring rounded-xl border p-5 text-start shadow-sm transition-colors outline-none focus-visible:ring-2',
              selected === key && 'border-foreground'
            )}
          >
            <span className='text-muted-foreground flex items-center gap-1.5 text-sm'>
              <Icon className={cn('size-4', color)} aria-hidden />
              {label}
            </span>
            <span className='block text-3xl font-semibold'>
              {controls.filter((c) => c.status === key).length}
            </span>
            <span className='text-muted-foreground block text-xs'>{hint}</span>
          </button>
        ))}
      </div>
      <p className='text-muted-foreground mb-4 text-sm'>
        These results help you prepare for an audit. They aren&apos;t a
        certification.
      </p>
      <div className='space-y-4'>
        {sections.map((section) => {
          const items = shown.filter((c) => c.sectionId === section.id)
          if (!items.length) return null
          return (
            <Card key={section.id}>
              <CardHeader>
                <CardTitle>
                  <h2>
                    {section.id}. {section.title}
                  </h2>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className='divide-y'>
                  {items.map((control) => (
                    <Control key={control.controlId} control={control} />
                  ))}
                </ul>
              </CardContent>
            </Card>
          )
        })}
      </div>
      {shown.length === 0 && (
        <Card>
          <EmptyState
            icon={ClipboardCheck}
            title='No controls have this status'
            description='Choose the selected box again to see every control.'
          />
        </Card>
      )}
    </>
  )
}

function Control({ control: c }: { control: ComplianceControl }) {
  const status = CONTROL_STATUSES.find((s) => s.key === c.status)
  const Icon = status?.icon ?? CircleDashed
  const failing = c.failingFindingIds.length
  const suppressed = c.exceptionFindingIds.length
  return (
    <li className='grid gap-x-4 gap-y-1 py-3 text-sm sm:grid-cols-[3rem_1fr_auto]'>
      <span className='text-muted-foreground tabular-nums'>{c.controlId}</span>
      <div className='min-w-0'>
        <h3 className='font-medium'>{c.title}</h3>
        <p className='text-muted-foreground'>
          {c.description} Level {c.level}.
        </p>
      </div>
      <div className='flex flex-wrap items-center gap-x-3 gap-y-1 sm:flex-col sm:items-end'>
        <Badge variant='outline'>
          <Icon className={status?.color} />
          {status?.label}
        </Badge>
        {failing > 0 && (
          <Link
            href={`/findings?control=${c.controlId}`}
            className='underline underline-offset-4'
          >
            {failing === 1 ? '1 finding' : `${failing} findings`}
          </Link>
        )}
        {/* Suppressing a finding can turn a control to Passed, so say so */}
        {suppressed > 0 && (
          <Link
            href={`/findings?control=${c.controlId}&status=suppressed`}
            className='text-muted-foreground underline underline-offset-4'
          >
            {suppressed} suppressed
          </Link>
        )}
      </div>
    </li>
  )
}
