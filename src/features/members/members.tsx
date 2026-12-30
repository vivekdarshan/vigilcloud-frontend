'use client'

import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import {
  MEMBERS_PER_PAGE,
  useCancelInvitation,
  useChangeRole,
  useInvitations,
  useMembers,
  useRemoveMember,
  useRoles,
} from '@/lib/api/queries'
import { useCan, useSession } from '@/lib/api/session'
import { type Member, type RoleKey } from '@/lib/api/types'
import { ago, fullDate } from '@/lib/labels'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Pager } from '@/components/common/list-controls'
import { LoadError, PageHeading } from '@/components/common/page'
import { InviteDialog } from './invite-dialog'

export function Members() {
  const canManage = useCan('members:manage')
  const [inviting, setInviting] = useState(false)
  return (
    <>
      <PageHeading
        title='Members'
        description='The people in your organisation, and what each of them can do.'
      >
        {canManage && (
          <Button onClick={() => setInviting(true)}>
            <UserPlus /> Invite someone
          </Button>
        )}
      </PageHeading>
      <div className='space-y-6'>
        <MemberTable />
        {canManage && <PendingInvitations />}
        <RoleGuide />
      </div>
      <InviteDialog open={inviting} onOpenChange={setInviting} />
    </>
  )
}

function MemberTable() {
  const [page, setPage] = useState(1)
  const [removing, setRemoving] = useState<Member | null>(null)
  const members = useMembers(page)
  const roles = useRoles().data ?? []
  const changeRole = useChangeRole()
  const remove = useRemoveMember()
  const me = useSession((s) => s.user)
  const canManage = useCan('members:manage')
  const canManageOwners = useCan('owners:manage')

  if (members.isError)
    return <LoadError error={members.error} retry={members.refetch} />
  if (!members.data) return <Skeleton className='h-64 w-full' />

  const roleName = (key: RoleKey) =>
    roles.find((r) => r.key === key)?.name ?? key
  // Your own role is left to someone else, so nobody locks themselves out
  const canChange = (m: Member) =>
    canManage && m.userId !== me?.id && (m.role !== 'owner' || canManageOwners)

  return (
    <Card className='gap-0 overflow-hidden py-0'>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className='ps-6'>Name</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Joined</TableHead>
            {canManage && (
              <TableHead className='pe-6'>
                <span className='sr-only'>Actions</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.data.items.map((m) => (
            <TableRow key={m.id}>
              <TableCell className='max-w-72 ps-6'>
                <p className='flex items-center gap-2 font-medium'>
                  <span className='truncate'>{m.name}</span>
                  {m.userId === me?.id && (
                    <Badge variant='secondary'>You</Badge>
                  )}
                </p>
                <p className='text-muted-foreground truncate text-xs'>
                  {m.email}
                </p>
              </TableCell>
              <TableCell>
                {canChange(m) ? (
                  <Select
                    value={m.role}
                    disabled={changeRole.isPending}
                    onValueChange={(role) =>
                      changeRole.mutate(
                        { id: m.id, role: role as RoleKey },
                        {
                          onSuccess: () =>
                            toast.success(
                              `${m.name} is now ${roleName(role as RoleKey)}`
                            ),
                          onError: (e) => toast.error(e.message),
                        }
                      )
                    }
                  >
                    <SelectTrigger aria-label={`Role of ${m.name}`}>
                      <SelectValue>{roleName(m.role)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {roles
                        .filter((r) => r.key !== 'owner' || canManageOwners)
                        .map((r) => (
                          <SelectItem key={r.key} value={r.key}>
                            {r.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                ) : (
                  roleName(m.role)
                )}
              </TableCell>
              <TableCell
                className='text-muted-foreground'
                title={fullDate(m.joinedAt)}
              >
                {ago(m.joinedAt)}
              </TableCell>
              {canManage && (
                <TableCell className='pe-6 text-end'>
                  {canChange(m) && (
                    <Button
                      variant='ghost'
                      size='sm'
                      aria-label={`Remove ${m.name}`}
                      onClick={() => setRemoving(m)}
                    >
                      Remove
                    </Button>
                  )}
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Pager
        page={page}
        pageSize={MEMBERS_PER_PAGE}
        total={members.data.total}
        noun='member'
        onChange={setPage}
      />
      <AlertDialog
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              They lose access to {me?.organization} straight away. To come
              back, they need a new invitation.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                removing &&
                remove.mutate(removing.id, {
                  onSuccess: () => {
                    toast.success(`${removing.name} removed`)
                    setPage(1) // this page may be gone now
                  },
                  onError: (e) => toast.error(e.message),
                })
              }
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}

function PendingInvitations() {
  const invitations = useInvitations()
  const roles = useRoles().data ?? []
  const cancel = useCancelInvitation()
  if (invitations.isError)
    return <LoadError error={invitations.error} retry={invitations.refetch} />
  if (!invitations.data?.length) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Waiting to join</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className='divide-y'>
          {invitations.data.map((i) => (
            <li
              key={i.id}
              className='flex flex-wrap items-center justify-between gap-2 py-3 text-sm'
            >
              <div className='min-w-0'>
                <p className='font-medium break-all'>{i.email}</p>
                <p className='text-muted-foreground text-xs'>
                  {roles.find((r) => r.key === i.role)?.name ?? i.role}. The
                  link expires {ago(i.expiresAt)}.
                </p>
              </div>
              <Button
                variant='ghost'
                size='sm'
                aria-label={`Cancel the invitation for ${i.email}`}
                disabled={cancel.isPending}
                onClick={() =>
                  cancel.mutate(i.id, {
                    onSuccess: () => toast.success('Invitation cancelled'),
                    onError: (e) => toast.error(e.message),
                  })
                }
              >
                Cancel invitation
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

function RoleGuide() {
  const roles = useRoles()
  if (!roles.data) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>What each role can do</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <dl className='grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]'>
          {roles.data.map((r) => (
            <div key={r.key} className='contents'>
              <dt className='font-medium'>{r.name}</dt>
              <dd className='text-muted-foreground'>{r.description}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}
