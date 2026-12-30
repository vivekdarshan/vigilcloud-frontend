import { useState } from 'react'
import { toast } from 'sonner'
import { switchOrganization } from '@/lib/api/client'
import { useSession } from '@/lib/api/session'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

/** The current organisation. People who belong to several can switch. */
export function OrganizationName() {
  const user = useSession((s) => s.user)
  const [switching, setSwitching] = useState(false)
  if (!user) return null
  if (user.memberships.length < 2)
    return (
      <span className='truncate text-sm font-medium'>{user.organization}</span>
    )

  async function change(tenantId: string) {
    setSwitching(true)
    try {
      await switchOrganization(tenantId)
    } catch (error) {
      toast.error((error as Error).message)
      setSwitching(false)
    }
  }
  return (
    <Select value={user.tenantId} onValueChange={change} disabled={switching}>
      <SelectTrigger aria-label='Organisation' className='min-w-0'>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {user.memberships.map((m) => (
          <SelectItem key={m.tenantId} value={m.tenantId}>
            {m.organization}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
