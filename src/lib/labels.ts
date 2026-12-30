import { formatDistanceToNow } from 'date-fns'
import {
  type CloudAccount,
  type Exposure,
  type FindingStatus,
  type ScanRun,
  type Severity,
  type SuppressionReason,
} from './api/types'

export const PROVIDER_LABELS = {
  aws: 'AWS',
  azure: 'Azure',
  gcp: 'Google Cloud',
}

const TYPE_LABELS: Record<string, string> = {
  'compute.instance': 'Virtual machines',
  'storage.bucket': 'Storage buckets',
  'storage.volume': 'Disks',
  'database.instance': 'Databases',
  'network.firewall': 'Security groups',
  'identity.user': 'Users',
  'identity.role': 'Roles',
  'identity.account': 'Accounts',
  'logging.audit_trail': 'Audit trails',
  'identity.policy': 'IAM policies',
  'identity.encryption_key': 'Encryption keys',
  'storage.file_system': 'File systems',
  'network.vpc': 'Networks',
  'network.acl': 'Network ACLs',
}
export const typeLabel = (type: string) => TYPE_LABELS[type] ?? type

export const SEVERITIES: { key: Severity; label: string; dot: string }[] = [
  { key: 'critical', label: 'Critical', dot: 'bg-severity-critical' },
  { key: 'high', label: 'High', dot: 'bg-severity-high' },
  { key: 'medium', label: 'Medium', dot: 'bg-severity-medium' },
  { key: 'low', label: 'Low', dot: 'bg-severity-low' },
  { key: 'informational', label: 'Info', dot: 'bg-muted-foreground' },
]

export const FINDING_STATUS: Record<FindingStatus, string> = {
  open: 'Open',
  in_progress: 'In progress',
  suppressed: 'Suppressed',
  resolved: 'Resolved',
}

export const SUPPRESSION_REASONS: Record<
  SuppressionReason,
  { label: string; hint: string }
> = {
  intentional: {
    label: 'Intentional',
    hint: "It's meant to be set up this way.",
  },
  accepted_risk: {
    label: 'Accepted risk',
    hint: 'We know about it and have decided to live with it.',
  },
  false_positive: {
    label: 'False positive',
    hint: 'The check is wrong about this resource.',
  },
}

export const EXPOSURE_LABELS: Record<Exposure, string> = {
  confirmed: 'Public',
  likely: 'Likely public',
  potential: 'Unsafe setting',
  unknown: 'Unknown',
  none: 'Not public',
}

export const ACCOUNT_STATUS: Record<CloudAccount['status'], string> = {
  connected: 'Connected',
  pending: 'Pending',
  error: 'Connection lost',
  disconnected: 'Disconnected',
}

export const SCAN_STATUS: Record<ScanRun['status'], string> = {
  queued: 'Queued',
  running: 'Running',
  succeeded: 'Completed',
  partial: 'Partly completed',
  failed: 'Failed',
}

export const ago = (date: string | null) =>
  date ? formatDistanceToNow(new Date(date), { addSuffix: true }) : 'Never'

export const fullDate = (date: string) =>
  new Date(date).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

/** "securityGroupIds" -> "Security group ids" */
export const humanize = (key: string) => {
  const words = key.replace(/([a-z\d])([A-Z])/g, '$1 $2').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}
