'use client'

import { type FormEvent, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { authRequest } from '@/lib/api/client'
import { useSession } from '@/lib/api/session'
import { type Session } from '@/lib/api/types'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Field = {
  name: string
  label: string
  hint?: string
} & React.ComponentProps<'input'>

type AuthCardProps = {
  title: string
  description: string
  path: '/auth/login' | '/auth/register' | '/auth/invitations/accept'
  /** Sent along with the fields */
  extra?: Record<string, string>
  fields: Field[]
  submit: string
  footer: React.ReactNode
}

export function AuthCard({
  title,
  description,
  path,
  extra,
  fields,
  submit,
  footer,
}: AuthCardProps) {
  const router = useRouter()
  const client = useQueryClient()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const body = { ...Object.fromEntries(form), ...extra }
    setBusy(true)
    setError('')
    try {
      const session = await authRequest<Session>(path, body)
      client.clear()
      useSession.getState().start(session)
      router.replace('/dashboard')
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <Card className='w-full max-w-sm'>
      <CardHeader>
        <CardTitle>
          <h1>{title}</h1>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {/* method: if scripts haven't loaded, a password must not go in the URL */}
        <form onSubmit={onSubmit} method='post' className='space-y-4'>
          {error && (
            <Alert variant='destructive'>
              <AlertTriangle />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {fields.map(({ label, hint, ...input }) => (
            <div key={input.name} className='space-y-2'>
              <Label htmlFor={input.name}>{label}</Label>
              <Input
                id={input.name}
                required
                aria-describedby={hint ? `${input.name}-hint` : undefined}
                {...input}
              />
              {hint && (
                <p
                  id={`${input.name}-hint`}
                  className='text-muted-foreground text-xs'
                >
                  {hint}
                </p>
              )}
            </div>
          ))}
          <Button type='submit' className='w-full' disabled={busy}>
            {busy && <Loader2 className='animate-spin' />}
            {submit}
          </Button>
        </form>
      </CardContent>
      <CardFooter className='text-muted-foreground justify-center text-sm'>
        {footer}
      </CardFooter>
    </Card>
  )
}
