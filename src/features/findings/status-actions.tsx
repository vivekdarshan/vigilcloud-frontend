'use client'

import { type FormEvent, useState } from 'react'
import { BellOff, Loader2, PlayCircle, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { useUpdateFindingStatus } from '@/lib/api/queries'
import { useCan } from '@/lib/api/session'
import {
  type Finding,
  type SuppressionReason,
  type UpdateFindingStatusInput,
} from '@/lib/api/types'
import { SUPPRESSION_REASONS } from '@/lib/labels'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const DONE = {
  in_progress: 'Marked as in progress',
  open: 'Moved back to open',
  suppressed: 'Finding suppressed',
}

/** People can't resolve a finding: only a scan can, once the problem is gone. */
export function StatusActions({ finding }: { finding: Finding }) {
  const [suppressing, setSuppressing] = useState(false)
  const update = useUpdateFindingStatus(finding.id)
  const canManage = useCan('findings:manage')
  if (finding.status === 'resolved' || !canManage) return null

  const change = (input: UpdateFindingStatusInput) =>
    update.mutate(input, {
      onSuccess: () => {
        toast.success(DONE[input.status])
        setSuppressing(false)
      },
      onError: (e) => toast.error(e.message),
    })

  return (
    <>
      {finding.status === 'open' ? (
        <Button
          disabled={update.isPending}
          onClick={() => change({ status: 'in_progress' })}
        >
          <PlayCircle /> Start fixing
        </Button>
      ) : (
        <Button
          variant='outline'
          disabled={update.isPending}
          onClick={() => change({ status: 'open' })}
        >
          <RotateCcw /> Move back to open
        </Button>
      )}
      {finding.status !== 'suppressed' && (
        <Button
          variant='outline'
          disabled={update.isPending}
          onClick={() => setSuppressing(true)}
        >
          <BellOff /> Suppress
        </Button>
      )}
      <Dialog open={suppressing} onOpenChange={setSuppressing}>
        <DialogContent className='sm:max-w-md'>
          <SuppressForm pending={update.isPending} onSubmit={change} />
        </DialogContent>
      </Dialog>
    </>
  )
}

function SuppressForm({
  pending,
  onSubmit,
}: {
  pending: boolean
  onSubmit: (input: UpdateFindingStatusInput) => void
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    onSubmit({
      status: 'suppressed',
      reason: form.get('reason') as SuppressionReason,
      note: String(form.get('note')),
    })
  }
  return (
    <form onSubmit={submit} className='space-y-5'>
      <DialogHeader>
        <DialogTitle>Suppress this finding?</DialogTitle>
        <DialogDescription>
          It stops counting as open. It comes back if a scan sees it get worse,
          or if someone reopens it.
        </DialogDescription>
      </DialogHeader>
      <fieldset className='space-y-2'>
        <legend className='mb-2 text-sm font-medium'>Reason</legend>
        {Object.entries(SUPPRESSION_REASONS).map(([value, { label, hint }]) => (
          <label
            key={value}
            className='hover:bg-muted/50 flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm'
          >
            <input
              type='radio'
              name='reason'
              value={value}
              required
              className='accent-primary mt-1'
            />
            <span>
              <span className='block font-medium'>{label}</span>
              <span className='text-muted-foreground text-xs'>{hint}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className='space-y-2'>
        <Label htmlFor='note'>Note (optional)</Label>
        <Textarea
          id='note'
          name='note'
          maxLength={2000}
          placeholder='e.g. This bucket only hosts the public website.'
        />
      </div>
      <DialogFooter>
        <Button type='submit' disabled={pending}>
          {pending && <Loader2 className='animate-spin' />}
          Suppress finding
        </Button>
      </DialogFooter>
    </form>
  )
}
