import { type components, type operations } from './schema'

// Generated from the API. After changing it, run: pnpm api:types
type Schemas = components['schemas']

export type Session = Schemas['SessionOut']
export type CurrentUser = Schemas['CurrentUser']
export type Member = Schemas['MemberOut']
export type Role = Schemas['RoleOut']
export type RoleKey = Role['key']
export type InviteInput = Schemas['InviteInput']
export type Invitation = Schemas['InvitationOut']
export type InvitationCreated = Schemas['InvitationCreated']
export type InvitationInfo = Schemas['InvitationInfo']
export type CloudAccount = Schemas['CloudAccountOut']
export type CloudProvider = CloudAccount['provider']
export type AccountEnvironment = CloudAccount['environment']
export type ConnectionCheck = Schemas['ConnectionCheck']
export type ConnectionCheckStatus = ConnectionCheck['status']
export type AwsOnboardingSetup = Schemas['AwsOnboardingSetup']
export type ConnectAwsAccountInput = Schemas['ConnectAwsAccountInput']
export type ConnectAwsAccountResult = Schemas['ConnectAwsAccountResult']
export type ConnectionTestResult = Schemas['ConnectionTestResult']
export type ScanRun = Schemas['ScanRunOut']
export type Asset = Schemas['AssetOut']
export type AssetCategory = Asset['category']
export type AssetSummary = Schemas['AssetSummary']
export type AssetSnapshot = Schemas['AssetSnapshot']
export type Finding = Schemas['FindingOut']
export type FindingStatus = Finding['status']
export type FindingEvent = Schemas['FindingEventOut']
export type UpdateFindingStatusInput = Schemas['UpdateFindingStatusInput']
export type SuppressionReason = NonNullable<FindingEvent['reason']>
export type Severity = Finding['severity']
export type Exposure = Asset['exposure']
export type ComplianceControl = Schemas['ComplianceControl']
export type ComplianceFramework = Schemas['ComplianceFramework']
export type Alert = Schemas['AlertOut']
export type AuditEntry = Schemas['AuditLogOut']
export type AuditCategory = NonNullable<
  NonNullable<operations['list_audit_logs']['parameters']['query']>['category']
>
export type SummaryReport = Schemas['SummaryReport']
export type DashboardSummary = Schemas['DashboardSummary']

export type Page<T> = {
  items: T[]
  total: number
  limit: number
  offset: number
}
