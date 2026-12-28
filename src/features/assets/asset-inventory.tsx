'use client'

import { Boxes } from 'lucide-react'
import Link from 'next/link'
import {
  ASSETS_PER_PAGE,
  useAccounts,
  useAssetSummary,
  useAssets,
} from '@/lib/api/queries'
import { ago, typeLabel } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ExposureBadge } from '@/components/common/badges'
import {
  Filter,
  Pager,
  SearchBox,
  useUrlFilters,
} from '@/components/common/list-controls'
import { EmptyState, LoadError, PageHeading } from '@/components/common/page'

/** Filters live in the URL, so a view can be bookmarked or shared. */
export function AssetInventory() {
  const { value, page, set, clear } = useUrlFilters()
  const filters = {
    search: value('search'),
    type: value('type'),
    region: value('region'),
    accountId: value('accountId'),
    exposed: value('exposed') === 'true',
  }
  const filtered = Object.values(filters).some(Boolean)

  const assets = useAssets(filters, page)
  const summary = useAssetSummary().data
  const accounts = useAccounts().data?.items ?? []
  const accountName = (id: string) =>
    accounts.find((a) => a.id === id)?.name ?? '–'

  return (
    <>
      <PageHeading
        title='Assets'
        description='Every resource found in your cloud accounts.'
      />
      <div className='mb-4 flex flex-wrap items-center gap-2'>
        <SearchBox
          label='Search by name or ID'
          key={filters.search}
          value={filters.search}
          onChange={(search) => set({ search })}
        />
        <Filter
          label='Type'
          value={filters.type}
          onChange={(type) => set({ type })}
          options={(summary?.types ?? []).map((t) => [
            t.normalizedType,
            typeLabel(t.normalizedType),
          ])}
        />
        <Filter
          label='Region'
          value={filters.region}
          onChange={(region) => set({ region })}
          options={(summary?.regions ?? []).map((r) => [r, r])}
        />
        {accounts.length > 1 && (
          <Filter
            label='Account'
            value={filters.accountId}
            onChange={(accountId) => set({ accountId })}
            options={accounts.map((a) => [a.id, a.name])}
          />
        )}
        <label className='flex items-center gap-2 px-1 text-sm'>
          <Checkbox
            checked={filters.exposed}
            onCheckedChange={(v) => set({ exposed: v === true ? 'true' : '' })}
          />
          Publicly exposed
        </label>
        {filtered && (
          <Button variant='ghost' size='sm' onClick={clear}>
            Clear filters
          </Button>
        )}
      </div>

      {assets.isError ? (
        <LoadError error={assets.error} retry={assets.refetch} />
      ) : !assets.data ? (
        <Skeleton className='h-96 w-full' />
      ) : (
        <Card
          className={cn(
            'gap-0 overflow-hidden py-0',
            assets.isPlaceholderData && 'opacity-60'
          )}
        >
          {assets.data.items.length === 0 ? (
            <EmptyState
              icon={Boxes}
              title={filtered ? 'No assets match' : 'No assets yet'}
              description={
                filtered
                  ? 'Try removing a filter.'
                  : 'Assets appear here after the first scan of a connected account.'
              }
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='ps-6'>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead>Region</TableHead>
                  <TableHead>Exposure</TableHead>
                  <TableHead className='text-end'>Findings</TableHead>
                  <TableHead className='pe-6'>Last seen</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assets.data.items.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className='max-w-64 ps-6'>
                      <Link
                        href={`/assets/${a.id}`}
                        title={a.name}
                        className='block truncate font-medium hover:underline'
                      >
                        {a.name}
                      </Link>
                      {a.resourceId !== a.name && (
                        <p
                          className='text-muted-foreground truncate font-mono text-xs'
                          title={a.resourceId}
                        >
                          {a.resourceId}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>{typeLabel(a.normalizedType)}</TableCell>
                    <TableCell>{accountName(a.accountId)}</TableCell>
                    <TableCell>{a.region}</TableCell>
                    <TableCell>
                      <ExposureBadge exposure={a.exposure} />
                    </TableCell>
                    <TableCell className='text-end tabular-nums'>
                      {a.openFindingCount}
                    </TableCell>
                    <TableCell className='text-muted-foreground pe-6'>
                      {ago(a.lastSeenAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <Pager
            page={page}
            pageSize={ASSETS_PER_PAGE}
            total={assets.data.total}
            noun='asset'
            onChange={(page) => set({ page: String(page) })}
          />
        </Card>
      )}
    </>
  )
}
