import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { api, authRequest } from './client'
import {
  type Alert,
  type Asset,
  type AssetSnapshot,
  type AssetSummary,
  type AuditCategory,
  type AuditEntry,
  type AwsOnboardingSetup,
  type CloudAccount,
  type ComplianceFramework,
  type ConnectAwsAccountInput,
  type ConnectAwsAccountResult,
  type ConnectionTestResult,
  type DashboardSummary,
  type Finding,
  type FindingStatus,
  type Invitation,
  type InvitationCreated,
  type InvitationInfo,
  type InviteInput,
  type Member,
  type Page,
  type Role,
  type RoleKey,
  type ScanRun,
  type SummaryReport,
  type UpdateFindingStatusInput,
} from './types'

const get =
  <T>(path: string, params?: Parameters<typeof api>[1]) =>
  () =>
    api<T>(path, params)

export const useDashboard = () =>
  useQuery({
    queryKey: ['dashboard'],
    queryFn: get<DashboardSummary>('/dashboard/summary'),
  })

export const useSummaryReport = () =>
  useQuery({
    queryKey: ['reports', 'summary'],
    queryFn: get<SummaryReport>('/reports/summary'),
  })

export const useAccounts = () =>
  useQuery({
    queryKey: ['accounts'],
    queryFn: get<Page<CloudAccount>>('/cloud-accounts', {
      params: { limit: 500 },
    }),
  })

export const useAccount = (id: string) =>
  useQuery({
    queryKey: ['accounts', id],
    queryFn: get<CloudAccount>(`/cloud-accounts/${id}`),
  })

export const useAccountScans = (id: string) =>
  useQuery({
    queryKey: ['accounts', id, 'scans'],
    queryFn: get<Page<ScanRun>>(`/cloud-accounts/${id}/scans`, {
      params: { limit: 10 },
    }),
  })

/** Queued and running scans. Checks often only while there are some. */
export const useActiveScans = () =>
  useQuery({
    queryKey: ['active-scans'],
    queryFn: get<Page<ScanRun>>('/scans', { params: { active: true } }),
    refetchInterval: (query) =>
      query.state.data?.items.length ? 2_000 : 15_000,
  })

export type AssetFilters = {
  search?: string
  type?: string
  region?: string
  accountId?: string
  exposed?: boolean
}

export const ASSETS_PER_PAGE = 25

export const useAssets = (filters: AssetFilters, page: number) =>
  useQuery({
    queryKey: ['assets', filters, page],
    queryFn: get<Page<Asset>>('/assets', {
      params: {
        ...filters,
        exposed: filters.exposed || undefined,
        limit: ASSETS_PER_PAGE,
        offset: (page - 1) * ASSETS_PER_PAGE,
      },
    }),
    placeholderData: keepPreviousData,
  })

export const useAssetSummary = () =>
  useQuery({
    queryKey: ['assets', 'summary'],
    queryFn: get<AssetSummary>('/assets/summary'),
  })

export const useAsset = (id: string) =>
  useQuery({
    queryKey: ['assets', id],
    queryFn: get<Asset>(`/assets/${id}`),
  })

export const useAssetHistory = (id: string) =>
  useQuery({
    queryKey: ['assets', id, 'history'],
    queryFn: get<Page<AssetSnapshot>>(`/assets/${id}/history`, {
      params: { limit: 20 },
    }),
  })

/** What every open-finding count in the product includes. */
export const OPEN_STATUSES: FindingStatus[] = ['open', 'in_progress']

export type FindingFilters = {
  status?: FindingStatus[]
  severity?: string
  accountId?: string
  assetId?: string
  search?: string
  control?: string
}

export const FINDINGS_PER_PAGE = 25

/** Worst first, then newest. */
export const useFindings = (filters: FindingFilters, page = 1) =>
  useQuery({
    queryKey: ['findings', filters, page],
    queryFn: get<Page<Finding>>('/findings', {
      params: {
        ...filters,
        limit: FINDINGS_PER_PAGE,
        offset: (page - 1) * FINDINGS_PER_PAGE,
      },
    }),
    placeholderData: keepPreviousData,
  })

export const useFinding = (id: string) =>
  useQuery({
    queryKey: ['findings', id],
    queryFn: get<Finding>(`/findings/${id}`),
  })

export function useUpdateFindingStatus(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdateFindingStatusInput) =>
      api<Finding>(`/findings/${id}/status`, { method: 'PATCH', body }),
    // Also after an error: a scan may have resolved it in the meantime
    onSettled: () => {
      // Every open-finding count depends on the status
      for (const key of [
        'findings',
        'assets',
        'accounts',
        'dashboard',
        'compliance',
      ])
        client.invalidateQueries({ queryKey: [key] })
    },
  })
}

export const useCompliance = () =>
  useQuery({
    queryKey: ['compliance'],
    queryFn: get<ComplianceFramework>('/compliance'),
  })

export const ALERTS_PER_PAGE = 25

/** Newest first. */
export const useAlerts = (unread: boolean, page: number) =>
  useQuery({
    queryKey: ['alerts', { unread }, page],
    queryFn: get<Page<Alert>>('/alerts', {
      params: {
        unread: unread || undefined,
        limit: ALERTS_PER_PAGE,
        offset: (page - 1) * ALERTS_PER_PAGE,
      },
    }),
    placeholderData: keepPreviousData,
  })

export type AuditFilters = {
  category?: AuditCategory
  days?: string
  actor?: string
}

export const AUDIT_ENTRIES_PER_PAGE = 25

/** Newest first. */
export const useAuditLog = (filters: AuditFilters, page: number) =>
  useQuery({
    queryKey: ['audit-log', filters, page],
    queryFn: get<Page<AuditEntry>>('/audit-logs', {
      params: {
        ...filters,
        limit: AUDIT_ENTRIES_PER_PAGE,
        offset: (page - 1) * AUDIT_ENTRIES_PER_PAGE,
      },
    }),
    placeholderData: keepPreviousData,
  })

export const useUnreadAlertCount = () =>
  useQuery({
    queryKey: ['alerts', 'unread-count'],
    queryFn: get<Page<Alert>>('/alerts', {
      params: { unread: true, limit: 1 },
    }),
    select: (page) => page.total,
    refetchInterval: 60_000,
  })

/** Marks alerts as read for this person only. */
export function useMarkAlertsRead() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (ids: string[] | 'all') =>
      api<void>('/alerts/read', { method: 'POST', body: { ids } }),
    onSettled: () => client.invalidateQueries({ queryKey: ['alerts'] }),
  })
}

export const useAwsSetup = () =>
  useQuery({
    queryKey: ['aws-setup'],
    queryFn: () =>
      api<AwsOnboardingSetup>('/cloud-accounts/aws/setup', { method: 'POST' }),
    staleTime: Infinity,
    gcTime: 0, // a fresh external ID for every visit
    refetchOnWindowFocus: false,
    retry: false,
  })

export function useConnectAws() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: ConnectAwsAccountInput) =>
      api<ConnectAwsAccountResult>('/cloud-accounts/aws', {
        method: 'POST',
        body,
      }),
    onSuccess: (result) => {
      if (!result.ok) return
      client.invalidateQueries({ queryKey: ['accounts'] })
      client.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useTestConnection(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () =>
      api<ConnectionTestResult>(`/cloud-accounts/${id}/test-connection`, {
        method: 'POST',
      }),
    onSettled: () => client.invalidateQueries({ queryKey: ['accounts'] }),
  })
}

export function useStartScan() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (accountId: string) =>
      api<ScanRun>(`/cloud-accounts/${accountId}/scans`, { method: 'POST' }),
    onSuccess: (_, accountId) => {
      client.invalidateQueries({ queryKey: ['active-scans'] })
      client.invalidateQueries({ queryKey: ['accounts', accountId, 'scans'] })
    },
  })
}

export function useDisconnectAccount() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      api<void>(`/cloud-accounts/${id}`, { method: 'DELETE' }),
    onSuccess: (_, id) => {
      for (const key of [
        'accounts',
        'assets',
        'findings',
        'dashboard',
        'compliance',
        'active-scans',
      ])
        client.invalidateQueries({
          queryKey: [key],
          // The deleted account's own page is still open for a moment
          predicate: (query) => !query.queryKey.includes(id),
        })
    },
  })
}

export const MEMBERS_PER_PAGE = 50

export const useMembers = (page: number) =>
  useQuery({
    queryKey: ['members', page],
    queryFn: get<Page<Member>>('/members', {
      params: {
        limit: MEMBERS_PER_PAGE,
        offset: (page - 1) * MEMBERS_PER_PAGE,
      },
    }),
    placeholderData: keepPreviousData,
  })

export const useRoles = () =>
  useQuery({
    queryKey: ['roles'],
    queryFn: get<Role[]>('/roles'),
    staleTime: Infinity,
  })

export const useInvitations = () =>
  useQuery({
    queryKey: ['invitations'],
    queryFn: get<Invitation[]>('/invitations'),
  })

export function useChangeRole() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: RoleKey }) =>
      api<void>(`/members/${id}`, { method: 'PATCH', body: { role } }),
    onSettled: () => client.invalidateQueries({ queryKey: ['members'] }),
  })
}

export function useRemoveMember() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      api<void>(`/members/${id}`, { method: 'DELETE' }),
    onSettled: () => client.invalidateQueries({ queryKey: ['members'] }),
  })
}

export function useInvite() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: InviteInput) =>
      api<InvitationCreated>('/invitations', { method: 'POST', body }),
    onSettled: () => client.invalidateQueries({ queryKey: ['invitations'] }),
    gcTime: 0, // the result holds the secret link
  })
}

export function useCancelInvitation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      api<void>(`/invitations/${id}`, { method: 'DELETE' }),
    onSettled: () => client.invalidateQueries({ queryKey: ['invitations'] }),
  })
}

/** Who an invitation link is for. Works without being signed in. */
export const useInvitationInfo = (token: string) =>
  useQuery({
    queryKey: ['invitation', token],
    queryFn: () =>
      authRequest<InvitationInfo>('/auth/invitations/lookup', { token }),
    enabled: Boolean(token),
    staleTime: Infinity,
    retry: false,
  })
