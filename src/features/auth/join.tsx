'use client'

import { useState, useSyncExternalStore } from 'react'
import { Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useInvitationInfo } from '@/lib/api/queries'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { LoadError } from '@/components/common/page'
import { AuthCard } from './auth-card'

function onHashChange(callback: () => void) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

/**
 * The secret is in the part of the link after #, which browsers don't send to
 * servers, so it stays out of access logs.
 */
const useToken = () =>
  useSyncExternalStore(
    onHashChange,
    () => window.location.hash.slice(1),
    () => null // not known while rendering on the server
  )

export function Join() {
  const token = useToken()
  const [hasAccount, setHasAccount] = useState(false)
  const invitation = useInvitationInfo(token ?? '')

  if (token === '' || (invitation.error as { status?: number })?.status === 404)
    return (
      <Card className='w-full max-w-sm'>
        <CardHeader>
          <CardTitle>
            <h1>This invitation doesn&apos;t work</h1>
          </CardTitle>
          <CardDescription>
            It may have expired, been cancelled or been used already. Ask the
            person who invited you for a new link.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild variant='outline'>
            <Link href='/sign-in'>Go to sign in</Link>
          </Button>
        </CardFooter>
      </Card>
    )
  if (invitation.isError)
    return <LoadError error={invitation.error} retry={invitation.refetch} />
  if (!token || !invitation.data)
    return (
      <Loader2
        className='text-muted-foreground animate-spin'
        aria-label='Loading'
      />
    )

  const { email, organization } = invitation.data
  return (
    <AuthCard
      key={String(hasAccount)}
      title={`Join ${organization}`}
      description={
        hasAccount
          ? 'Enter the password you already use here.'
          : 'Choose your name and a password.'
      }
      path='/auth/invitations/accept'
      extra={{ token }}
      submit='Join'
      fields={[
        {
          name: 'email',
          label: 'Email',
          type: 'email',
          autoComplete: 'username',
          defaultValue: email,
          disabled: true, // so it isn't sent: the invitation decides it
        },
        ...(hasAccount
          ? [
              {
                name: 'password',
                label: 'Password',
                type: 'password',
                autoComplete: 'current-password',
              },
            ]
          : [
              {
                name: 'fullName',
                label: 'Your name',
                autoComplete: 'name',
                maxLength: 100,
              },
              {
                name: 'password',
                label: 'Password',
                type: 'password',
                autoComplete: 'new-password',
                minLength: 12,
                maxLength: 128,
                hint: 'At least 12 characters.',
              },
            ]),
      ]}
      footer={
        <button
          type='button'
          className='text-foreground underline underline-offset-4'
          onClick={() => setHasAccount(!hasAccount)}
        >
          {hasAccount
            ? "I don't have an account yet"
            : 'I already have an account'}
        </button>
      }
    />
  )
}
