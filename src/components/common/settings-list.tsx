import { humanize } from '@/lib/labels'

/** 'kind' only tells the rules how to read the rest. */
export function SettingsList({
  settings,
}: {
  settings: Record<string, unknown>
}) {
  return (
    <dl className='divide-y text-sm'>
      {Object.entries(settings)
        .filter(([key]) => key !== 'kind')
        .map(([key, value]) => (
          <div key={key} className='grid gap-1 py-2 sm:grid-cols-[12rem_1fr]'>
            <dt className='text-muted-foreground'>{humanize(key)}</dt>
            <dd className='min-w-0 break-words'>
              <Value value={value} />
            </dd>
          </div>
        ))}
    </dl>
  )
}

function Value({ value }: { value: unknown }) {
  // null means the scan couldn't read it, which isn't the same as "off"
  if (value === null || value === undefined)
    return <span className='text-muted-foreground'>Not available</span>
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (Array.isArray(value) && value.length === 0) return 'None'
  if (Array.isArray(value) && value.every((v) => typeof v !== 'object'))
    return value.join(', ')
  if (typeof value === 'object')
    return (
      <pre className='bg-muted/50 max-h-64 overflow-auto rounded-md p-3 font-mono text-xs'>
        {JSON.stringify(value, null, 2)}
      </pre>
    )
  return String(value)
}
