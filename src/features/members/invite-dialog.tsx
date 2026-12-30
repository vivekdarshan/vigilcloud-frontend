'use client'

import { type FormEvent } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { useInvite, useRoles } from '@/lib/api/queries'
import { useCan } from '@/lib/api/session'
import { type InvitationCreated, type RoleKey } from '@/lib/api/types'
import { fullDate } from '@/lib/labels'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CopyField } from '@/components/common/copy-button'

type InviteDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function InviteDialog({ open, onOpenChange }: InviteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <InviteSteps />
      </DialogContent>
    </Dialog>
  )
}

/** Unmounted when the dialog closes, which also forgets the secret link. */
function InviteSteps() {
  const invite = useInvite()
  if (invite.data) return <ShareLink invitation={invite.data} />

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    invite.mutate({
      email: String(form.get('email')),
      role: form.get('role') as RoleKey,
    })
  }
  return (
    <form onSubmit={submit} className='space-y-5'>
      <DialogHeader>
        <DialogTitle>Invite someone</DialogTitle>
        <DialogDescription>
          You&apos;ll get a link to send them. We don&apos;t send an email.
        </DialogDescription>
      </DialogHeader>
      {invite.isError && (
        <Alert variant='destructive'>
          <AlertTriangle />
          <AlertDescription>{invite.error.message}</AlertDescription>
        </Alert>
      )}
      <div className='space-y-2'>
        <Label htmlFor='invite-email'>Work email</Label>
        <Input
          id='invite-email'
          name='email'
          type='email'
          autoComplete='off'
          required
        />
      </div>
      <RoleChoice />
      <DialogFooter>
        <Button type='submit' disabled={invite.isPending}>
          {invite.isPending && <Loader2 className='animate-spin' />}
          Create link
        </Button>
      </DialogFooter>
    </form>
  )
}

function RoleChoice() {
  const roles = useRoles()
  const canManageOwners = useCan('owners:manage')
  if (roles.isError)
    return <p className='text-destructive text-sm'>{roles.error.message}</p>
  return (
    <fieldset className='space-y-2'>
      <legend className='mb-2 text-sm font-medium'>Role</legend>
      {roles.data
        ?.filter((r) => r.key !== 'owner' || canManageOwners)
        .map((r) => (
          <label
            key={r.key}
            className='hover:bg-muted/50 flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm'
          >
            <input
              type='radio'
              name='role'
              value={r.key}
              required
              className='accent-primary mt-1'
            />
            <span>
              <span className='block font-medium'>{r.name}</span>
              <span className='text-muted-foreground text-xs'>
                {r.description}
              </span>
            </span>
          </label>
        ))}
    </fieldset>
  )
}

function ShareLink({ invitation }: { invitation: InvitationCreated }) {
  return (
    <div className='min-w-0 space-y-5'>
      <DialogHeader>
        <DialogTitle>Send this link</DialogTitle>
        <DialogDescription>
          Send it privately to {invitation.email}. Anyone who has it can join
          until {fullDate(invitation.expiresAt)}, and it works once. You
          can&apos;t see it again after closing this.
        </DialogDescription>
      </DialogHeader>
      <CopyField
        label='Invitation link'
        value={`${window.location.origin}/join#${invitation.token}`}
      />
      <DialogFooter>
        <DialogClose asChild>
          <Button>Done</Button>
        </DialogClose>
      </DialogFooter>
    </div>
  )
}
