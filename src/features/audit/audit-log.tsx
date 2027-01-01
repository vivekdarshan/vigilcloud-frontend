'use client'

import { useState } from 'react'
import { ScrollText } from 'lucide-react'
import Link from 'next/link'
import { AUDIT_ENTRIES_PER_PAGE, useAuditLog } from '@/lib/api/queries'
import { type AuditCategory, type AuditEntry } from '@/lib/api/types'
import { ago, auditActionLabel, fullDate } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
  Filter,
  Pager,
  SearchBox,
  useUrlFilters,
} from '@/components/common/list-controls'
import { EmptyState, LoadError, PageHeading } from '@/components/common/page'
import { SettingsList } from '@/components/common/settings-list'

const CATEGORIES: [AuditCategory, string][] = [
  ['sign_in', 'Sign-ins'],
  ['members', 'Members and organisation'],
  ['accounts', 'Cloud accounts'],
  ['scans', 'Scans'],
  ['findings', 'Findings'],
  ['reports', 'Report downloads'],
]

const PERIODS: [string, string][] = [
  ['1', 'Last 24 hours'],
  ['7', 'Last 7 days'],
  ['30', 'Last 30 days'],
  ['90', 'Last 90 days'],
]

/** Where a target can be opened. Members have no page of their own. */
const TARGET_PATHS: Record<string, string> = {
  cloud_account: '/accounts',
  finding: '/findings',
}

export function AuditLog() {
  const { value, page, set, clear } = useUrlFilters()
  const category = CATEGORIES.find(([key]) => key === value('category'))?.[0]
  const days = PERIODS.find(([key]) => key === value('days'))?.[0] ?? ''
  const actor = value('actor')
  const filtered = Boolean(category || days || actor)
  const entries = useAuditLog({ category, days, actor }, page)
  const [shown, setShown] = useState<AuditEntry | null>(null)

  return (
    <>
      <PageHeading
        title='Audit log'
        description="What people and scans did in your organisation, newest first. Entries can't be changed or deleted."
      />
      <div className='mb-4 flex flex-wrap items-center gap-2'>
        <SearchBox
          key={actor}
          label='Search by person'
          value={actor}
          onChange={(actor) => set({ actor })}
        />
        <Filter
          label='Activity'
          value={category ?? ''}
          onChange={(category) => set({ category })}
          options={CATEGORIES}
        />
        <Filter
          label='Period'
          anyLabel='Any time'
          value={days}
          onChange={(days) => set({ days })}
          options={PERIODS}
        />
        {filtered && (
          <Button variant='ghost' size='sm' onClick={clear}>
            Clear filters
          </Button>
        )}
      </div>

      {entries.isError ? (
        <LoadError error={entries.error} retry={entries.refetch} />
      ) : !entries.data ? (
        <Skeleton className='h-96 w-full' />
      ) : (
        <Card
          className={cn(
            'gap-0 overflow-hidden py-0',
            entries.isPlaceholderData && 'opacity-60'
          )}
        >
          {entries.data.items.length === 0 ? (
            <EmptyState
              icon={ScrollText}
              title={filtered ? 'No activity matches' : 'No activity yet'}
              description={
                filtered
                  ? 'Try removing a filter.'
                  : 'Sign-ins, scans and changes will appear here.'
              }
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='ps-6'>When</TableHead>
                  <TableHead>Who</TableHead>
                  <TableHead>What</TableHead>
                  <TableHead className='pe-6'>
                    <span className='sr-only'>Details</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.data.items.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell
                      className='text-muted-foreground ps-6'
                      title={ago(entry.createdAt)}
                    >
                      {fullDate(entry.createdAt)}
                    </TableCell>
                    <TableCell className='max-w-48'>
                      <p className='truncate' title={entry.actorName}>
                        {entry.actorName}
                      </p>
                      {entry.ip && (
                        <p className='text-muted-foreground text-xs'>
                          {entry.ip}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className='max-w-80'>
                      <p className='font-medium'>
                        {auditActionLabel(entry.action)}
                      </p>
                      <Target entry={entry} />
                    </TableCell>
                    <TableCell className='pe-6 text-end'>
                      <Button
                        variant='ghost'
                        size='sm'
                        aria-label={`Details of ${auditActionLabel(entry.action)}, ${fullDate(entry.createdAt)}`}
                        onClick={() => setShown(entry)}
                      >
                        Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <Pager
            page={page}
            pageSize={AUDIT_ENTRIES_PER_PAGE}
            total={entries.data.total}
            noun='event'
            onChange={(page) => set({ page: String(page) })}
          />
        </Card>
      )}
      <EntryDialog entry={shown} onClose={() => setShown(null)} />
    </>
  )
}

function Target({ entry }: { entry: AuditEntry }) {
  if (!entry.targetName) return null
  const path = entry.targetType && TARGET_PATHS[entry.targetType]
  const style = 'text-muted-foreground block truncate text-xs'
  if (path && entry.targetExists)
    return (
      <Link
        href={`${path}/${entry.targetId}`}
        title={entry.targetName}
        className={cn(style, 'hover:underline')}
      >
        {entry.targetName}
      </Link>
    )
  return (
    <p className={style} title={entry.targetName}>
      {entry.targetName}
    </p>
  )
}

/** Leaves out empty values, and the name because it's already in "about". */
function entryDetails(entry: AuditEntry): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries({
      about: entry.targetName ?? entry.targetId,
      ipAddress: entry.ip,
      ...entry.details,
      event: entry.action,
    }).filter(([key, value]) => key !== 'name' && value !== null)
  )
}

function EntryDialog({
  entry,
  onClose,
}: {
  entry: AuditEntry | null
  onClose: () => void
}) {
  return (
    <Dialog open={entry !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='max-h-[85svh] overflow-y-auto sm:max-w-lg'>
        {entry && (
          <>
            <DialogHeader>
              <DialogTitle>{auditActionLabel(entry.action)}</DialogTitle>
              <DialogDescription>
                {entry.actorName}, {fullDate(entry.createdAt)}
              </DialogDescription>
            </DialogHeader>
            <SettingsList settings={entryDetails(entry)} />
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
