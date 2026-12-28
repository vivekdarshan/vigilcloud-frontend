'use client'

import { Cloud, Plus } from 'lucide-react'
import Link from 'next/link'
import { useAccounts } from '@/lib/api/queries'
import { useCan } from '@/lib/api/session'
import { type CloudAccount } from '@/lib/api/types'
import { ENVIRONMENT_LABELS } from '@/lib/aws'
import { PROVIDER_LABELS, ago } from '@/lib/labels'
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
import { AccountStatusBadge } from '@/components/common/badges'
import { EmptyState, LoadError, PageHeading } from '@/components/common/page'

export function AccountList() {
  const accounts = useAccounts()
  const canConnect = useCan('accounts:manage')
  const connect = canConnect && (
    <Button asChild>
      <Link href='/accounts/connect'>
        <Plus /> Connect account
      </Link>
    </Button>
  )
  return (
    <>
      <PageHeading
        title='Cloud accounts'
        description='Scanned every day, with read-only access.'
      >
        {connect}
      </PageHeading>
      {accounts.isError ? (
        <LoadError error={accounts.error} retry={accounts.refetch} />
      ) : !accounts.data ? (
        <Skeleton className='h-48 w-full' />
      ) : accounts.data.total ? (
        <AccountTable accounts={accounts.data.items} />
      ) : (
        <Card>
          <EmptyState
            icon={Cloud}
            title='No cloud accounts yet'
            description='Connect an AWS account to discover its resources. Azure and Google Cloud are coming later.'
          />
        </Card>
      )}
    </>
  )
}

export function AccountTable({ accounts }: { accounts: CloudAccount[] }) {
  return (
    <Card className='overflow-hidden py-0'>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className='ps-6'>Account</TableHead>
            <TableHead>Environment</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className='text-end'>Assets</TableHead>
            <TableHead className='text-end'>Open findings</TableHead>
            <TableHead className='pe-6'>Last scan</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {accounts.map((a) => (
            <TableRow key={a.id}>
              <TableCell className='ps-6'>
                <Link
                  href={`/accounts/${a.id}`}
                  className='font-medium hover:underline'
                >
                  {a.name}
                </Link>
                <p className='text-muted-foreground text-xs'>
                  {PROVIDER_LABELS[a.provider]} · {a.externalId}
                </p>
              </TableCell>
              <TableCell>{ENVIRONMENT_LABELS[a.environment]}</TableCell>
              <TableCell>
                <AccountStatusBadge status={a.status} />
              </TableCell>
              <TableCell className='text-end tabular-nums'>
                {a.assetCount}
              </TableCell>
              <TableCell className='text-end tabular-nums'>
                {a.openFindingCount}
              </TableCell>
              <TableCell className='text-muted-foreground pe-6'>
                {ago(a.lastScanAt)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  )
}
