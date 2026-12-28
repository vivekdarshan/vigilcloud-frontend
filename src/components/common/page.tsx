import { type LucideIcon, AlertTriangle } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

export function PageHeading({
  title,
  description,
  children,
}: {
  title: string
  description?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <div className='mb-6 flex flex-wrap items-start justify-between gap-3'>
      <div className='min-w-0'>
        <h1 className='text-2xl font-semibold tracking-tight break-words'>
          {title}
        </h1>
        {description && (
          <div className='text-muted-foreground mt-1 text-sm'>
            {description}
          </div>
        )}
      </div>
      {children && <div className='flex flex-wrap gap-2'>{children}</div>}
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon
  title: string
  description: string
  children?: React.ReactNode
}) {
  return (
    <div className='flex flex-col items-center gap-2 px-6 py-14 text-center'>
      <Icon className='text-muted-foreground size-8' aria-hidden />
      <h2 className='font-medium'>{title}</h2>
      <p className='text-muted-foreground max-w-md text-sm'>{description}</p>
      {children && <div className='mt-3'>{children}</div>}
    </div>
  )
}

export function LoadError({
  error,
  retry,
}: {
  error: Error
  retry: () => void
}) {
  return (
    <Alert variant='destructive'>
      <AlertTriangle />
      <AlertTitle>Couldn&apos;t load this</AlertTitle>
      <AlertDescription>
        <p>{error.message}</p>
        <Button variant='outline' size='sm' className='mt-2' onClick={retry}>
          Try again
        </Button>
      </AlertDescription>
    </Alert>
  )
}
