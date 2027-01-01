'use client'

import { AlertTriangle } from 'lucide-react'
import { useSummaryReport } from '@/lib/api/queries'
import { type SummaryReport as Report } from '@/lib/api/types'
import { SEVERITIES, fullDate } from '@/lib/labels'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import { SeverityBadge } from '@/components/common/badges'
import { LoadError } from '@/components/common/page'
import { Figures, ReportPage, ReportSection, ReportTable } from './report-page'

const COVERAGE: Record<Report['accounts'][number]['coverage'], string> = {
  complete: 'Complete',
  partial: 'Some data missing',
  failed: 'Last scan failed',
  not_scanned: 'Not scanned yet',
  connection_lost: 'Connection lost',
}

const EFFORT = { minutes: 'Minutes', hours: 'Hours', days: 'Days' }

const plural = (count: number, one: string, many: string) =>
  `${count.toLocaleString()} ${count === 1 ? one : many}`

export function SummaryReport() {
  const report = useSummaryReport()
  if (report.isError)
    return <LoadError error={report.error} retry={report.refetch} />
  if (!report.data) return <Skeleton className='h-[40rem] w-full' />
  const r = report.data
  const { score, scoreDelta, openFindings, lastScanAt } = r.overview
  const open = Object.values(openFindings).reduce((a, b) => a + b, 0)
  const incomplete = r.accounts.filter((a) => a.coverage !== 'complete').length

  return (
    <ReportPage title='Security summary' {...r}>
      {!lastScanAt ? (
        <p className='text-sm'>
          There is nothing to report yet. Results appear after the first scan of
          a connected cloud account.
        </p>
      ) : (
        <>
          <ReportSection title='Where we stand'>
            <p className='mb-4 text-sm'>{headline(r)}</p>
            <Figures
              items={[
                {
                  label: 'Posture score',
                  value: score ?? '–',
                  detail: `Out of 100${scoreDelta ? `, ${scoreDelta > 0 ? 'up' : 'down'} ${Math.abs(scoreDelta)}` : ', no change'}`,
                },
                {
                  label: 'Open findings',
                  value: open,
                  detail: `${openFindings.critical} critical, ${openFindings.high} high`,
                },
                {
                  label: 'Publicly exposed',
                  value: r.overview.exposedAssets,
                  detail: `Of ${plural(r.overview.totalAssets, 'asset', 'assets')}`,
                },
                {
                  label: 'CIS controls passed',
                  value: r.compliance.passed,
                  detail: `${r.compliance.failed} failed, ${r.compliance.notAssessed} not assessed`,
                },
              ]}
            />
            {incomplete > 0 && (
              <Alert className='mt-4 break-inside-avoid'>
                <AlertTriangle />
                <AlertTitle>This report is incomplete</AlertTitle>
                <AlertDescription>
                  {incomplete === 1
                    ? 'One account wasn’t fully checked.'
                    : `${incomplete} accounts weren’t fully checked.`}{' '}
                  See Cloud accounts below.
                </AlertDescription>
              </Alert>
            )}
          </ReportSection>

          <ReportSection title={`The last ${r.periodDays} days`}>
            <p className='mb-4 text-sm'>
              {plural(r.newFindings, 'new finding', 'new findings')} and{' '}
              {plural(r.closedFindings, 'closed finding', 'closed findings')}.
              Connecting an account or adding checks also brings new findings.
            </p>
            <Trend trend={r.trend} />
          </ReportSection>

          <ReportSection
            title='What to fix first'
            description={
              r.totalIssues > r.topIssues.length
                ? `The ${r.topIssues.length} most serious of ${r.totalIssues} kinds of problem.`
                : undefined
            }
          >
            {r.topIssues.length === 0 ? (
              <p className='text-sm'>No open findings.</p>
            ) : (
              <ReportTable
                head={[
                  { label: 'Severity' },
                  { label: 'Problem' },
                  { label: 'Findings', number: true },
                  { label: 'Time to fix' },
                ]}
              >
                {r.topIssues.map((i) => (
                  <tr key={i.ruleId}>
                    <td>
                      <SeverityBadge severity={i.severity} />
                    </td>
                    <td className='min-w-60'>
                      <p className='font-medium'>{i.title}</p>
                      <p className='text-muted-foreground'>{i.whyItMatters}</p>
                      <p>{i.fixSummary}</p>
                    </td>
                    <td className='text-end tabular-nums'>
                      {i.findings.toLocaleString()}
                      {i.findingsAtSeverity < i.findings && (
                        <span className='text-muted-foreground block text-xs whitespace-nowrap'>
                          {i.findingsAtSeverity} {i.severity}
                        </span>
                      )}
                    </td>
                    <td>{i.effort ? EFFORT[i.effort] : '–'}</td>
                  </tr>
                ))}
              </ReportTable>
            )}
            {r.suppressedFindings > 0 && (
              <p className='text-muted-foreground mt-3 text-sm'>
                {plural(r.suppressedFindings, 'finding', 'findings')} marked as
                accepted or intentional{' '}
                {r.suppressedFindings === 1 ? 'isn’t' : 'aren’t'} counted here.
              </p>
            )}
          </ReportSection>

          <ReportSection title='Cloud accounts'>
            <ReportTable
              head={[
                { label: 'Account' },
                ...SEVERITIES.map((s) => ({
                  label: s.label,
                  number: true,
                })),
                { label: 'Last scan' },
                { label: 'Checked' },
              ]}
            >
              {r.accounts.map((a) => (
                <tr key={a.id}>
                  <td className='min-w-32 break-words'>
                    <p className='font-medium'>{a.name}</p>
                    <p className='text-muted-foreground text-xs'>
                      {a.providerAccountId}
                    </p>
                  </td>
                  {SEVERITIES.map((s) => (
                    <td key={s.key} className='text-end tabular-nums'>
                      {a.lastScanAt ? a.openFindings[s.key] : '–'}
                    </td>
                  ))}
                  <td>{a.lastScanAt ? fullDate(a.lastScanAt) : 'Never'}</td>
                  <td>{COVERAGE[a.coverage]}</td>
                </tr>
              ))}
            </ReportTable>
          </ReportSection>
        </>
      )}
    </ReportPage>
  )
}

function headline({ overview }: Report) {
  const { critical, high } = overview.openFindings
  if (critical)
    return `${plural(critical, 'critical problem needs', 'critical problems need')} attention now, followed by ${high} rated high.`
  if (high)
    return `Nothing critical is open. ${plural(high, 'problem rated high is', 'problems rated high are')} next.`
  return 'Nothing critical or high is open.'
}

/** One bar a day. The numbers are also in the text, for screen readers. */
function Trend({ trend }: { trend: Report['trend'] }) {
  const days = trend.map((t) => ({ date: t.date, count: t.critical + t.high }))
  const most = Math.max(1, ...days.map((d) => d.count))
  const first = days[0]
  const last = days.at(-1)
  if (!first || !last || first === last) return null
  const day = (date: string) =>
    new Date(`${date}T00:00`).toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
    })
  return (
    <figure className='break-inside-avoid'>
      <figcaption className='mb-2 text-sm font-medium'>
        Open critical and high findings: {first.count} on {day(first.date)},{' '}
        {last.count} on {day(last.date)}
      </figcaption>
      <div className='flex h-28 items-end gap-0.5 border-b' aria-hidden>
        {days.map((d) => (
          <div
            key={d.date}
            title={`${day(d.date)}: ${d.count}`}
            className='flex h-full max-w-8 flex-1 items-end'
          >
            <div
              className='bg-bar w-full rounded-t-sm'
              style={{ height: `${(d.count / most) * 100}%` }}
            />
          </div>
        ))}
      </div>
    </figure>
  )
}
