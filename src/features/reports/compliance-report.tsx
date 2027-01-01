'use client'

import { useAccounts, useCompliance } from '@/lib/api/queries'
import { useSession } from '@/lib/api/session'
import { fullDate } from '@/lib/labels'
import { Skeleton } from '@/components/ui/skeleton'
import { LoadError } from '@/components/common/page'
import { CONTROL_STATUSES } from '../compliance/compliance'
import { Figures, ReportPage, ReportSection, ReportTable } from './report-page'

export function ComplianceReport() {
  const user = useSession((s) => s.user)
  const compliance = useCompliance()
  const accounts = useAccounts()
  const failed = [compliance, accounts].find((q) => q.isError)
  if (failed?.error)
    return (
      <LoadError
        error={failed.error}
        retry={() => [compliance, accounts].forEach((q) => q.refetch())}
      />
    )
  if (!compliance.data || !accounts.data || !user)
    return <Skeleton className='h-[40rem] w-full' />
  const { name, version, sections, controls, evaluatedAt } = compliance.data
  const total = accounts.data.total

  return (
    <ReportPage
      title={`${name} ${version}`}
      organization={user.organization}
      generatedAt={new Date(compliance.dataUpdatedAt).toISOString()}
      generatedBy={user.name}
    >
      {!evaluatedAt ? (
        <p className='text-sm'>
          There is nothing to report yet. Results appear after the first scan of
          a connected cloud account.
        </p>
      ) : (
        <>
          <ReportSection title='Results'>
            <Figures
              items={CONTROL_STATUSES.map(({ key, label, hint }) => ({
                label,
                value: controls.filter((c) => c.status === key).length,
                detail: hint,
              }))}
            />
            <p className='mt-4 text-sm'>
              A control passes only if it was checked in every account and no
              finding is open. These results help you prepare for an audit. They
              aren&apos;t a certification.
            </p>
          </ReportSection>

          <ReportSection title='Accounts covered'>
            <ReportTable
              head={[
                { label: 'Account' },
                { label: 'AWS account ID' },
                { label: 'Last scan' },
              ]}
            >
              {accounts.data.items.map((a) => (
                <tr key={a.id}>
                  <td className='font-medium break-words'>{a.name}</td>
                  <td className='tabular-nums'>{a.externalId}</td>
                  <td>{a.lastScanAt ? fullDate(a.lastScanAt) : 'Never'}</td>
                </tr>
              ))}
            </ReportTable>
          </ReportSection>

          {sections.map((section) => (
            <ReportSection
              key={section.id}
              title={`${section.id}. ${section.title}`}
            >
              <ReportTable
                head={[
                  { label: 'Control' },
                  { label: 'Requirement' },
                  { label: 'Level', number: true },
                  { label: 'Result' },
                ]}
              >
                {controls
                  .filter((c) => c.sectionId === section.id)
                  .map((c) => {
                    const status = CONTROL_STATUSES.find(
                      (s) => s.key === c.status
                    )!
                    const Icon = status.icon
                    return (
                      <tr key={c.controlId}>
                        <td className='tabular-nums'>{c.controlId}</td>
                        <td className='min-w-60'>{c.title}</td>
                        <td className='text-end tabular-nums'>{c.level}</td>
                        <td className='w-44'>
                          <span className='flex items-center gap-1.5 font-medium'>
                            <Icon
                              className={`size-4 shrink-0 ${status.color}`}
                              aria-hidden
                            />
                            {status.label}
                          </span>
                          {/* Suppressing a finding can turn a control to Passed */}
                          {[
                            c.failingFindingIds.length &&
                              `${c.failingFindingIds.length} open`,
                            c.exceptionFindingIds.length &&
                              `${c.exceptionFindingIds.length} suppressed`,
                            c.assessment === 'automated' &&
                              `Checked in ${c.assessedAccountIds.length} of ${total} ${total === 1 ? 'account' : 'accounts'}`,
                          ]
                            .filter((line) => typeof line === 'string')
                            .map((line) => (
                              <span
                                key={line}
                                className='text-muted-foreground block text-xs'
                              >
                                {line}
                              </span>
                            ))}
                        </td>
                      </tr>
                    )
                  })}
              </ReportTable>
            </ReportSection>
          ))}
        </>
      )}
    </ReportPage>
  )
}
