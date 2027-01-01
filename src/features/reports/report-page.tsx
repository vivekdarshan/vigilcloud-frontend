'use client'

import { ArrowLeft, Printer } from 'lucide-react'
import Link from 'next/link'
import { fullDate } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

/** A report on screen, laid out so it also prints well. */
export function ReportPage({
  title,
  organization,
  generatedAt,
  generatedBy,
  children,
}: {
  title: string
  organization: string
  generatedAt: string
  generatedBy: string
  children: React.ReactNode
}) {
  return (
    <>
      <div className='mb-4 flex flex-wrap justify-between gap-2 print:hidden'>
        <Button asChild variant='ghost' size='sm'>
          <Link href='/reports'>
            <ArrowLeft /> All reports
          </Link>
        </Button>
        <Button size='sm' onClick={() => window.print()}>
          <Printer /> Print or save as PDF
        </Button>
      </div>
      <article className='bg-card mx-auto max-w-4xl space-y-8 rounded-xl border p-5 shadow-sm sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none'>
        <header className='border-b pb-5'>
          <p className='text-muted-foreground text-sm break-words'>
            {organization}
          </p>
          <h1 className='text-2xl font-semibold tracking-tight'>{title}</h1>
          <p className='text-muted-foreground mt-1 text-sm'>
            Created {fullDate(generatedAt)} by {generatedBy} with VigilCloud
          </p>
        </header>
        {children}
      </article>
    </>
  )
}

export function ReportSection({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <section>
      <div className='mb-3 break-after-avoid'>
        <h2 className='text-lg font-semibold'>{title}</h2>
        {description && (
          <p className='text-muted-foreground text-sm'>{description}</p>
        )}
      </div>
      {children}
    </section>
  )
}

export function Figures({
  items,
}: {
  items: { label: string; value: number | string; detail?: string }[]
}) {
  return (
    <dl className='grid grid-cols-2 gap-3 sm:grid-cols-4 print:grid-cols-4'>
      {items.map(({ label, value, detail }) => (
        <div key={label} className='break-inside-avoid rounded-lg border p-3'>
          <dt className='text-muted-foreground text-xs'>{label}</dt>
          <dd className='text-2xl font-semibold'>{value.toLocaleString()}</dd>
          {detail && (
            <dd className='text-muted-foreground text-xs'>{detail}</dd>
          )}
        </div>
      ))}
    </dl>
  )
}

/** Wraps its text, unlike the app's tables, because paper can't scroll. */
export function ReportTable({
  head,
  children,
}: {
  head: { label: string; number?: boolean }[]
  children: React.ReactNode
}) {
  return (
    <div className='overflow-x-auto print:overflow-visible'>
      <table className='w-full text-sm [&_td]:px-2 [&_td]:py-2 [&_td]:align-top [&_th]:px-2 [&_th]:py-2 [&_th]:align-bottom [&_tr]:break-inside-avoid'>
        <thead className='border-b'>
          <tr>
            {head.map(({ label, number }) => (
              <th
                key={label}
                scope='col'
                className={cn(
                  'font-medium whitespace-nowrap',
                  number ? 'text-end' : 'text-start'
                )}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className='divide-y'>{children}</tbody>
      </table>
    </div>
  )
}
