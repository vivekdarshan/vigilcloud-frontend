import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  CircleDot,
  BellOff,
  PlayCircle,
  CircleHelp,
  Globe,
  Loader2,
  XCircle,
} from 'lucide-react'
import {
  type CloudAccount,
  type Exposure,
  type FindingStatus,
  type ScanRun,
  type Severity,
} from '@/lib/api/types'
import {
  ACCOUNT_STATUS,
  EXPOSURE_LABELS,
  FINDING_STATUS,
  SCAN_STATUS,
  SEVERITIES,
} from '@/lib/labels'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'

// Each badge has text beside its colour, so meaning never relies on colour

export function SeverityBadge({ severity }: { severity: Severity }) {
  const meta = SEVERITIES.find((s) => s.key === severity)
  return (
    <Badge variant='outline'>
      <span className={cn('size-2 rounded-full', meta?.dot)} aria-hidden />
      {meta?.label}
    </Badge>
  )
}

export function FindingStatusBadge({ status }: { status: FindingStatus }) {
  const icons = {
    open: <CircleDot />,
    in_progress: <PlayCircle />,
    suppressed: <BellOff />,
    resolved: <CheckCircle2 className='text-success' />,
  }
  return (
    <Badge variant='outline'>
      {icons[status]}
      {FINDING_STATUS[status]}
    </Badge>
  )
}

export function ExposureBadge({ exposure }: { exposure: Exposure }) {
  if (exposure === 'none')
    return (
      <span className='text-muted-foreground text-sm'>
        {EXPOSURE_LABELS.none}
      </span>
    )
  const icons = {
    confirmed: <Globe className='text-severity-critical' />,
    likely: <Globe className='text-severity-high' />,
    potential: <AlertTriangle className='text-severity-high' />,
    unknown: <CircleHelp />,
  }
  return (
    <Badge variant='outline'>
      {icons[exposure]}
      {EXPOSURE_LABELS[exposure]}
    </Badge>
  )
}

export function AccountStatusBadge({
  status,
}: {
  status: CloudAccount['status']
}) {
  return (
    <Badge variant='outline'>
      {status === 'connected' ? (
        <CheckCircle2 className='text-success' />
      ) : status === 'error' ? (
        <XCircle className='text-severity-critical' />
      ) : (
        <CircleDashed />
      )}
      {ACCOUNT_STATUS[status]}
    </Badge>
  )
}

export function ScanStatusBadge({ status }: { status: ScanRun['status'] }) {
  const icons = {
    queued: <CircleDashed />,
    running: <Loader2 className='animate-spin' />,
    succeeded: <CheckCircle2 className='text-success' />,
    partial: <AlertTriangle className='text-severity-high' />,
    failed: <XCircle className='text-severity-critical' />,
  }
  return (
    <Badge variant='outline'>
      {icons[status]}
      {SCAN_STATUS[status]}
    </Badge>
  )
}
