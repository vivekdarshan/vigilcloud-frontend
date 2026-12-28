'use client'

import { ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import {
  FINDINGS_PER_PAGE,
  OPEN_STATUSES,
  useAccounts,
  useFindings,
} from '@/lib/api/queries'
import { type FindingStatus } from '@/lib/api/types'
import { FINDING_STATUS, SEVERITIES, ago } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  ExposureBadge,
  FindingStatusBadge,
  SeverityBadge,
} from '@/components/common/badges'
import {
  Filter,
  Pager,
  SearchBox,
  useUrlFilters,
} from '@/components/common/list-controls'
import { EmptyState, LoadError, PageHeading } from '@/components/common/page'

const STATUSES = Object.entries(FINDING_STATUS) as [FindingStatus, string][]

export function FindingList() {
  const { value, page, set, clear } = useUrlFilters()
  const status = STATUSES.find(([key]) => key === value('status'))?.[0]
  const severity =
    SEVERITIES.find((s) => s.key === value('severity'))?.key ?? ''
  const search = value('search')
  const accountId = value('accountId')
  const control = value('control')
  const filtered = Boolean(status || severity || search || accountId || control)

  const findings = useFindings(
    {
      status: status ? [status] : OPEN_STATUSES,
      severity,
      search,
      accountId,
      control,
    },
    page
  )
  const accounts = useAccounts().data?.items ?? []
  const accountName = (id: string) =>
    accounts.find((a) => a.id === id)?.name ?? '–'

  return (
    <>
      <PageHeading
        title='Findings'
        description='Security problems found by your scans, most severe first.'
      />
      <div className='mb-4 flex flex-wrap items-center gap-2'>
        <SearchBox
          key={search}
          label='Search by title or resource'
          value={search}
          onChange={(search) => set({ search })}
        />
        <Filter
          label='Status'
          anyLabel='Open and in progress'
          value={status ?? ''}
          onChange={(status) => set({ status })}
          options={STATUSES}
        />
        <Filter
          label='Severity'
          value={severity}
          onChange={(severity) => set({ severity })}
          options={SEVERITIES.map((s) => [s.key, s.label])}
        />
        {(accounts.length > 1 || accountId) && (
          <Filter
            label='Account'
            value={accountId}
            onChange={(accountId) => set({ accountId })}
            options={accounts.map((a) => [a.id, a.name])}
          />
        )}
        {control && <Badge variant='secondary'>CIS AWS {control}</Badge>}
        {filtered && (
          <Button variant='ghost' size='sm' onClick={clear}>
            Clear filters
          </Button>
        )}
      </div>

      {findings.isError ? (
        <LoadError error={findings.error} retry={findings.refetch} />
      ) : !findings.data ? (
        <Skeleton className='h-96 w-full' />
      ) : (
        <Card
          className={cn(
            'gap-0 overflow-hidden py-0',
            findings.isPlaceholderData && 'opacity-60'
          )}
        >
          {findings.data.items.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title={filtered ? 'No findings match' : 'No open findings'}
              description={
                filtered
                  ? 'Try removing a filter.'
                  : 'Problems found by the next scan will appear here.'
              }
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='ps-6'>Severity</TableHead>
                  <TableHead>Finding</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead>Exposure</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className='pe-6'>First seen</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {findings.data.items.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell className='ps-6'>
                      <SeverityBadge severity={f.severity} />
                    </TableCell>
                    <TableCell className='max-w-80'>
                      <Link
                        href={`/findings/${f.id}`}
                        title={f.title}
                        className='block truncate font-medium hover:underline'
                      >
                        {f.title}
                      </Link>
                      <p
                        className='text-muted-foreground truncate text-xs'
                        title={f.resourceName}
                      >
                        {f.resourceName} · {f.region}
                      </p>
                    </TableCell>
                    <TableCell>{accountName(f.accountId)}</TableCell>
                    <TableCell>
                      <ExposureBadge exposure={f.exposure} />
                    </TableCell>
                    <TableCell>
                      <FindingStatusBadge status={f.status} />
                    </TableCell>
                    <TableCell className='text-muted-foreground pe-6'>
                      {ago(f.firstSeenAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <Pager
            page={page}
            pageSize={FINDINGS_PER_PAGE}
            total={findings.data.total}
            noun='finding'
            onChange={(page) => set({ page: String(page) })}
          />
        </Card>
      )}
    </>
  )
}
