'use client'

import Link from 'next/link'
import { useAccount, useFinding } from '@/lib/api/queries'
import { type Finding, type FindingEvent } from '@/lib/api/types'
import { SUPPRESSION_REASONS, ago, fullDate, humanize } from '@/lib/labels'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ExposureBadge,
  FindingStatusBadge,
  SeverityBadge,
} from '@/components/common/badges'
import { CopyButton } from '@/components/common/copy-button'
import { LoadError, PageHeading } from '@/components/common/page'
import { SettingsList } from '@/components/common/settings-list'
import { StatusActions } from './status-actions'

export function FindingDetails({ id }: { id: string }) {
  const finding = useFinding(id)
  if (finding.isError)
    return <LoadError error={finding.error} retry={finding.refetch} />
  if (!finding.data) return <Skeleton className='h-72 w-full' />
  const f = finding.data
  return (
    <>
      <PageHeading
        title={f.title}
        description={
          <div className='mt-2 flex flex-wrap items-center gap-2'>
            <SeverityBadge severity={f.severity} />
            <FindingStatusBadge status={f.status} />
          </div>
        }
      >
        <StatusActions finding={f} />
      </PageHeading>
      <div className='grid items-start gap-4 lg:grid-cols-3'>
        <div className='min-w-0 space-y-4 lg:col-span-2'>
          <Problem finding={f} />
          <Fix finding={f} />
          <Card>
            <CardHeader>
              <CardTitle>Evidence</CardTitle>
              <CardDescription>
                The settings this result is based on.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SettingsList settings={f.evidence} />
            </CardContent>
          </Card>
        </div>
        <div className='min-w-0 space-y-4'>
          <Overview finding={f} />
          <Activity events={f.history} />
        </div>
      </div>
    </>
  )
}

function Problem({ finding: { description, risk } }: { finding: Finding }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>What&apos;s wrong</CardTitle>
      </CardHeader>
      <CardContent className='space-y-4 text-sm'>
        <p>{description}</p>
        {risk.whyItMatters && (
          <div>
            <h3 className='font-medium'>Why it matters</h3>
            <p className='text-muted-foreground mt-1'>{risk.whyItMatters}</p>
          </div>
        )}
        {risk.attackScenario && (
          <div>
            <h3 className='font-medium'>How it could be attacked</h3>
            <p className='text-muted-foreground mt-1'>{risk.attackScenario}</p>
          </div>
        )}
        {risk.impacts.length > 0 && (
          <div className='flex flex-wrap items-center gap-1'>
            {risk.impacts.map((impact) => (
              <Badge key={impact} variant='secondary'>
                {humanize(impact.replaceAll('_', ' '))}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function Fix({ finding: { remediation } }: { finding: Finding }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>How to fix it</CardTitle>
        {remediation.effort && (
          <CardDescription>Usually takes {remediation.effort}.</CardDescription>
        )}
      </CardHeader>
      <CardContent className='space-y-4 text-sm'>
        <p>{remediation.summary}</p>
        {remediation.steps.length > 0 && (
          <ol className='list-decimal space-y-1.5 ps-5'>
            {remediation.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        )}
        {remediation.cliCommand && (
          <div>
            <h3 className='mb-1 font-medium'>Or with the AWS CLI</h3>
            <div className='bg-muted/50 flex items-start gap-2 rounded-md border p-3'>
              <pre className='min-w-0 flex-1 overflow-x-auto font-mono text-xs'>
                {remediation.cliCommand}
              </pre>
              <CopyButton value={remediation.cliCommand} label='command' />
            </div>
            <p className='text-muted-foreground mt-2 text-xs'>
              Check it before you run it. It changes your account.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function Overview({ finding: f }: { finding: Finding }) {
  const account = useAccount(f.accountId).data
  return (
    <Card>
      <CardHeader>
        <CardTitle>Overview</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className='[&_dt]:text-muted-foreground grid grid-cols-[6rem_1fr] gap-y-3 text-sm [&_dd]:min-w-0 [&_dd]:break-words'>
          <dt>Resource</dt>
          <dd>
            <Link
              href={`/assets/${f.assetId}`}
              className='underline underline-offset-4'
            >
              {f.resourceName}
            </Link>
          </dd>
          <dt>Account</dt>
          <dd>
            <Link
              href={`/accounts/${f.accountId}`}
              className='underline underline-offset-4'
            >
              {account?.name ?? 'View account'}
            </Link>
          </dd>
          <dt>Region</dt>
          <dd>{f.region}</dd>
          <dt>Exposure</dt>
          <dd>
            <ExposureBadge exposure={f.exposure} />
          </dd>
          <dt>Compliance</dt>
          <dd>{f.complianceRefs.join(', ') || 'None'}</dd>
          <dt>First seen</dt>
          <dd>{fullDate(f.firstSeenAt)}</dd>
          <dt>Last seen</dt>
          <dd>{ago(f.lastSeenAt)}</dd>
        </dl>
      </CardContent>
    </Card>
  )
}

function describe(e: FindingEvent, isFirst: boolean) {
  if (e.type === 'detected')
    return isFirst ? 'Found by a scan' : 'Found again by a scan'
  if (e.type === 'resolved_by_scan') return 'Resolved: a scan confirmed the fix'
  if (e.type === 'resource_removed') return 'Resolved: the resource was deleted'
  switch (e.status) {
    case 'in_progress':
      return `${e.by} started fixing it`
    case 'suppressed':
      return `${e.by} suppressed it${e.reason ? ` (${SUPPRESSION_REASONS[e.reason].label.toLowerCase()})` : ''}`
    case 'open':
      return `${e.by} moved it back to open`
    default:
      return 'Closed without confirming a fix'
  }
}

/** Newest first. */
function Activity({ events }: { events: FindingEvent[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <ol className='space-y-3 text-sm'>
          {events
            .map((e, i) => (
              <li key={i}>
                <p>{describe(e, i === 0)}</p>
                {e.note && (
                  <p className='bg-muted/50 my-1 rounded-md px-2 py-1 break-words'>
                    {e.note}
                  </p>
                )}
                <p className='text-muted-foreground text-xs'>
                  {fullDate(e.at)}
                </p>
              </li>
            ))
            .reverse()}
        </ol>
      </CardContent>
    </Card>
  )
}
