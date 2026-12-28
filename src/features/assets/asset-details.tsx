'use client'

import Link from 'next/link'
import {
  useAccount,
  useAsset,
  OPEN_STATUSES,
  useFindings,
  useAssetHistory,
} from '@/lib/api/queries'
import { type Asset, type AssetSnapshot } from '@/lib/api/types'
import { ago, fullDate, humanize, typeLabel } from '@/lib/labels'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ExposureBadge, SeverityBadge } from '@/components/common/badges'
import { LoadError, PageHeading } from '@/components/common/page'
import { SettingsList } from '@/components/common/settings-list'

type Configuration = Asset['configuration']

export function AssetDetails({ id }: { id: string }) {
  const asset = useAsset(id)
  if (asset.isError)
    return <LoadError error={asset.error} retry={asset.refetch} />
  if (!asset.data) return <Skeleton className='h-72 w-full' />
  const a = asset.data
  return (
    <>
      <PageHeading
        title={a.name}
        description={
          <span className='font-mono text-xs break-all'>
            {a.resourceType} · {a.resourceId}
          </span>
        }
      >
        {a.lifecycle !== 'active' && (
          <Badge variant='secondary'>
            {a.lifecycle === 'deleted' ? 'Deleted' : 'No longer scanned'}
          </Badge>
        )}
      </PageHeading>
      <div className='grid items-start gap-4 lg:grid-cols-3'>
        <div className='space-y-4 lg:col-span-2'>
          <Findings id={id} />
          <Card>
            <CardHeader>
              <CardTitle>Configuration</CardTitle>
              <CardDescription>
                As of the last scan, {ago(a.lastSeenAt)}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SettingsList settings={a.configuration} />
            </CardContent>
          </Card>
        </div>
        <div className='space-y-4'>
          <Overview asset={a} />
          <History id={id} />
        </div>
      </div>
    </>
  )
}

function Overview({ asset: a }: { asset: Asset }) {
  const account = useAccount(a.accountId).data
  const tags = Object.entries(a.tags)
  return (
    <Card>
      <CardHeader>
        <CardTitle>Overview</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className='[&_dt]:text-muted-foreground grid grid-cols-[6rem_1fr] gap-y-3 text-sm'>
          <dt>Exposure</dt>
          <dd>
            <ExposureBadge exposure={a.exposure} />
          </dd>
          <dt>Type</dt>
          <dd>{typeLabel(a.normalizedType)}</dd>
          <dt>Account</dt>
          <dd>
            <Link
              href={`/accounts/${a.accountId}`}
              className='underline underline-offset-4'
            >
              {account?.name ?? 'View account'}
            </Link>
          </dd>
          <dt>Region</dt>
          <dd>{a.region}</dd>
          <dt>First seen</dt>
          <dd>{fullDate(a.firstSeenAt)}</dd>
          <dt>Tags</dt>
          <dd className='flex min-w-0 flex-wrap gap-1'>
            {tags.length
              ? tags.map(([key, value]) => (
                  <Badge
                    key={key}
                    variant='secondary'
                    className='max-w-full whitespace-normal'
                  >
                    {value ? `${key}: ${value}` : key}
                  </Badge>
                ))
              : 'None'}
          </dd>
        </dl>
      </CardContent>
    </Card>
  )
}

function Findings({ id }: { id: string }) {
  const findings = useFindings({ assetId: id, status: OPEN_STATUSES })
  const open = findings.data?.items
  return (
    <Card>
      <CardHeader>
        <CardTitle>Open findings</CardTitle>
      </CardHeader>
      <CardContent className='space-y-5 text-sm'>
        {findings.isError ? (
          <LoadError error={findings.error} retry={findings.refetch} />
        ) : !open ? (
          <Skeleton className='h-16 w-full' />
        ) : open.length === 0 ? (
          <p className='text-muted-foreground'>
            No open findings from the checks we run so far.
          </p>
        ) : (
          open.map((f) => (
            <article key={f.id} className='space-y-1.5'>
              <div className='flex flex-wrap items-center gap-2'>
                <SeverityBadge severity={f.severity} />
                <h3 className='font-medium'>
                  <Link href={`/findings/${f.id}`} className='hover:underline'>
                    {f.title}
                  </Link>
                </h3>
              </div>
              <p>{f.description}</p>
              <p className='text-muted-foreground'>
                <span className='font-medium'>How to fix it:</span>{' '}
                {f.remediation.summary}
              </p>
            </article>
          ))
        )}
      </CardContent>
    </Card>
  )
}

/** Names of the settings that differ between two snapshots. */
function changedSettings(now: Configuration, before: Configuration) {
  return [...new Set([...Object.keys(now), ...Object.keys(before)])].filter(
    (key) => JSON.stringify(now[key]) !== JSON.stringify(before[key])
  )
}

function describe(
  snapshot: AssetSnapshot,
  before: AssetSnapshot | undefined,
  isFirst: boolean
) {
  if (!before) return isFirst ? 'First seen' : 'Earlier change'
  const settings = changedSettings(
    snapshot.configuration,
    before.configuration
  ).map(humanize)
  if (JSON.stringify(snapshot.tags) !== JSON.stringify(before.tags))
    settings.push('Tags')
  return `Changed: ${settings.join(', ')}`
}

function History({ id }: { id: string }) {
  const history = useAssetHistory(id)
  const items = history.data?.items ?? []
  return (
    <Card>
      <CardHeader>
        <CardTitle>Configuration history</CardTitle>
      </CardHeader>
      <CardContent className='text-sm'>
        {history.isError && (
          <LoadError error={history.error} retry={history.refetch} />
        )}
        <ol className='space-y-3'>
          {items.map((snapshot, i) => (
            <li key={snapshot.id}>
              <p>
                {describe(
                  snapshot,
                  items[i + 1],
                  items.length === history.data?.total
                )}
              </p>
              <p className='text-muted-foreground text-xs'>
                {fullDate(snapshot.capturedAt)}
              </p>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  )
}
