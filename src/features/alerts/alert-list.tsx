'use client'

import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  TriangleAlert,
} from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import {
  ALERTS_PER_PAGE,
  useAlerts,
  useMarkAlertsRead,
} from '@/lib/api/queries'
import { type Alert } from '@/lib/api/types'
import { ago, fullDate } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { SeverityBadge } from '@/components/common/badges'
import { Filter, Pager, useUrlFilters } from '@/components/common/list-controls'
import { EmptyState, LoadError, PageHeading } from '@/components/common/page'

const ICONS: Record<Alert['type'], typeof Bell> = {
  new_finding: ShieldAlert,
  finding_resolved: CheckCircle2,
  connection_failed: TriangleAlert,
  scan_failed: TriangleAlert,
  remediation_failed: TriangleAlert,
  remediation_pending: Bell,
}

/** Where to look into an alert. Its finding or account may be gone by now. */
function destination(alert: Alert) {
  if (alert.findingId) return `/findings/${alert.findingId}`
  if (!alert.accountId) return null
  return alert.type === 'new_finding'
    ? `/findings?accountId=${alert.accountId}`
    : `/accounts/${alert.accountId}`
}

export function AlertList() {
  const { value, page, set } = useUrlFilters()
  const unreadOnly = value('show') === 'unread'
  const alerts = useAlerts(unreadOnly, page)
  const markRead = useMarkAlertsRead()
  const read = (ids: string[] | 'all') =>
    markRead.mutate(ids, { onError: (e) => toast.error(e.message) })

  return (
    <>
      <PageHeading
        title='Alerts'
        description='New critical and high findings, fixed ones, and scans that failed.'
      >
        <Button
          variant='outline'
          disabled={markRead.isPending || !alerts.data?.total}
          onClick={() => read('all')}
        >
          {markRead.isPending ? (
            <Loader2 className='animate-spin' />
          ) : (
            <CheckCheck />
          )}
          Mark all as read
        </Button>
      </PageHeading>
      <div className='mb-4'>
        <Filter
          label='Show'
          anyLabel='All alerts'
          value={unreadOnly ? 'unread' : ''}
          onChange={(show) => set({ show })}
          options={[['unread', 'Unread only']]}
        />
      </div>

      {alerts.isError ? (
        <LoadError error={alerts.error} retry={alerts.refetch} />
      ) : !alerts.data ? (
        <Skeleton className='h-96 w-full' />
      ) : (
        <Card
          className={cn(
            'gap-0 overflow-hidden py-0',
            alerts.isPlaceholderData && 'opacity-60'
          )}
        >
          {alerts.data.items.length === 0 ? (
            <EmptyState
              icon={Bell}
              title={unreadOnly ? 'No unread alerts' : 'No alerts yet'}
              description='You get an alert when a scan finds something serious, or when a scan fails.'
            />
          ) : (
            <ul className='divide-y'>
              {alerts.data.items.map((alert) => (
                <AlertRow
                  key={alert.id}
                  alert={alert}
                  onRead={() => read([alert.id])}
                />
              ))}
            </ul>
          )}
          <Pager
            page={page}
            pageSize={ALERTS_PER_PAGE}
            total={alerts.data.total}
            noun='alert'
            onChange={(page) => set({ page: String(page) })}
          />
        </Card>
      )}
    </>
  )
}

function AlertRow({ alert, onRead }: { alert: Alert; onRead: () => void }) {
  const Icon = ICONS[alert.type]
  const href = destination(alert)
  return (
    <li className={cn('flex gap-3 px-6 py-4', !alert.read && 'bg-muted/50')}>
      <Icon
        className='text-muted-foreground mt-0.5 size-4 shrink-0'
        aria-hidden
      />
      <div className='min-w-0 flex-1 text-sm'>
        <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
          <h2 className={cn('break-words', !alert.read && 'font-semibold')}>
            {href ? (
              <Link
                href={href}
                className='hover:underline'
                onClick={() => !alert.read && onRead()}
              >
                {alert.title}
              </Link>
            ) : (
              alert.title
            )}
          </h2>
          {alert.severity && <SeverityBadge severity={alert.severity} />}
          {!alert.read && <span className='sr-only'>Unread</span>}
        </div>
        <p className='text-muted-foreground break-words'>{alert.message}</p>
        <p
          className='text-muted-foreground mt-1 text-xs'
          title={fullDate(alert.createdAt)}
        >
          {ago(alert.createdAt)}
        </p>
      </div>
      {!alert.read && (
        <Button variant='ghost' size='sm' onClick={onRead}>
          Mark as read
        </Button>
      )}
    </li>
  )
}
