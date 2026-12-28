'use client'

import { AlertTriangle, Loader2, PlugZap, Radar, Unplug } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  useAccount,
  useAccountScans,
  useActiveScans,
  useDisconnectAccount,
  useStartScan,
  useTestConnection,
} from '@/lib/api/queries'
import { useCan } from '@/lib/api/session'
import { type CloudAccount, type ScanRun } from '@/lib/api/types'
import { ENVIRONMENT_LABELS } from '@/lib/aws'
import { PROVIDER_LABELS, ago, fullDate, humanize } from '@/lib/labels'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { AccountStatusBadge, ScanStatusBadge } from '@/components/common/badges'
import { LoadError, PageHeading } from '@/components/common/page'
import { ConnectionChecks } from './connection-checks'

export function AccountDetails({ id }: { id: string }) {
  const account = useAccount(id)
  const scans = useAccountScans(id)
  const active = useActiveScans().data?.items.find((s) => s.accountId === id)
  const startScan = useStartScan()
  const test = useTestConnection(id)
  const canManage = useCan('accounts:manage')
  const canScan = useCan('scans:run')

  if (account.isError)
    return <LoadError error={account.error} retry={account.refetch} />
  if (!account.data) return <Skeleton className='h-72 w-full' />
  const a = account.data
  return (
    <>
      <PageHeading
        title={a.name}
        description={`${PROVIDER_LABELS[a.provider]} · ${a.externalId} · ${ENVIRONMENT_LABELS[a.environment]}`}
      >
        {canScan && (
          <Button
            disabled={
              a.status !== 'connected' || !!active || startScan.isPending
            }
            onClick={() =>
              startScan.mutate(id, { onError: (e) => toast.error(e.message) })
            }
          >
            <Radar /> Scan now
          </Button>
        )}
        {canManage && <Disconnect account={a} />}
      </PageHeading>

      {a.status === 'error' && (
        <Alert variant='destructive' className='mb-4'>
          <AlertTriangle />
          <AlertTitle>Connection lost</AlertTitle>
          <AlertDescription>{a.statusMessage}</AlertDescription>
        </Alert>
      )}
      {active && <ScanProgress scan={active} />}

      <div className='mb-4 grid gap-4 lg:grid-cols-2'>
        <Card>
          <CardHeader>
            <CardTitle>Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className='[&_dt]:text-muted-foreground grid grid-cols-[8rem_1fr] gap-y-3 text-sm'>
              <dt>Status</dt>
              <dd>
                <AccountStatusBadge status={a.status} />
              </dd>
              <dt>Assets</dt>
              <dd>
                <Link
                  href={`/assets?accountId=${id}`}
                  className='underline underline-offset-4'
                >
                  {a.assetCount}
                </Link>
              </dd>
              <dt>Open findings</dt>
              <dd>
                <Link
                  href={`/findings?accountId=${id}`}
                  className='underline underline-offset-4'
                >
                  {a.openFindingCount}
                </Link>
              </dd>
              <dt>Regions</dt>
              <dd>
                {a.scanAllRegions
                  ? `All enabled (${a.regions.length})`
                  : a.regions.join(', ')}
              </dd>
              <dt>Last scan</dt>
              <dd>{ago(a.lastScanAt)}</dd>
              <dt>Connected</dt>
              <dd>{fullDate(a.connectedAt)}</dd>
              <dt>Role</dt>
              <dd className='font-mono text-xs break-all'>
                {a.connection.roleArn}
              </dd>
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Connection</CardTitle>
            <CardDescription>
              Tested {ago(a.connection.lastCheckedAt)}
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-4'>
            <ConnectionChecks
              running={test.isPending}
              checks={a.connection.checks}
            />
            {canManage && (
              <Button
                variant='outline'
                size='sm'
                disabled={test.isPending}
                onClick={() =>
                  test.mutate(undefined, {
                    onError: (e) => toast.error(e.message),
                  })
                }
              >
                <PlugZap /> Test again
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className='gap-0 overflow-hidden pb-0'>
        <CardHeader className='pb-4'>
          <CardTitle>Recent scans</CardTitle>
        </CardHeader>
        {scans.isError ? (
          <CardContent className='pb-6'>
            <LoadError error={scans.error} retry={scans.refetch} />
          </CardContent>
        ) : scans.data?.items.length ? (
          <ScanTable scans={scans.data.items} />
        ) : (
          <CardContent className='text-muted-foreground pb-6 text-sm'>
            {scans.data ? 'This account has not been scanned yet.' : 'Loading…'}
          </CardContent>
        )}
      </Card>
    </>
  )
}

function ScanProgress({ scan }: { scan: ScanRun }) {
  const { phase, percent, resourcesDiscovered, stalled } = scan.progress
  return (
    <Card className='mb-4 gap-3 p-5'>
      <div className='flex items-center gap-2 text-sm'>
        <Loader2 className='size-4 animate-spin' aria-hidden />
        <span className='font-medium'>
          {phase === 'queued' ? 'Waiting for a scanner' : humanize(phase)}
        </span>
        <span className='text-muted-foreground ms-auto tabular-nums'>
          {resourcesDiscovered !== null &&
            `${resourcesDiscovered} resources · `}
          {percent}%
        </span>
      </div>
      <div
        role='progressbar'
        aria-label='Scan progress'
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className='bg-muted h-2 overflow-hidden rounded-full'
      >
        <div
          className='bg-bar h-full transition-[width]'
          style={{ width: `${percent}%` }}
        />
      </div>
      {stalled && (
        <p className='text-muted-foreground text-xs'>
          The scanner stopped responding. Another one will take over shortly.
        </p>
      )}
    </Card>
  )
}

function ScanTable({ scans }: { scans: ScanRun[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className='ps-6'>Started</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Trigger</TableHead>
          <TableHead className='text-end'>Assets</TableHead>
          <TableHead className='pe-6 text-end'>Findings</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {scans.map((s) => (
          <TableRow key={s.id}>
            <TableCell className='ps-6'>{fullDate(s.startedAt)}</TableCell>
            <TableCell className='whitespace-normal'>
              <ScanStatusBadge status={s.status} />
              {s.error && (
                <p className='text-muted-foreground mt-1 text-xs'>{s.error}</p>
              )}
            </TableCell>
            <TableCell>{humanize(s.trigger)}</TableCell>
            <TableCell className='text-end tabular-nums'>
              {s.assetsScanned ?? '–'}
            </TableCell>
            <TableCell className='pe-6 text-end tabular-nums'>
              {s.findingsFound ?? '–'}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function Disconnect({ account }: { account: CloudAccount }) {
  const router = useRouter()
  const disconnect = useDisconnectAccount()
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant='outline'>
          <Unplug /> Disconnect
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Disconnect {account.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently deletes its {account.assetCount} assets, their
            history, findings and scans. The audit log is kept. Delete the IAM
            role in AWS yourself.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() =>
              disconnect.mutate(account.id, {
                onSuccess: () => {
                  toast.success(`${account.name} disconnected`)
                  router.replace('/accounts')
                },
                onError: (e) => toast.error(e.message),
              })
            }
          >
            Disconnect
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
