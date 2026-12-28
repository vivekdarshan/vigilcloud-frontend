import Link from 'next/link'
import { AuthCard } from './auth-card'

export function SignIn() {
  return (
    <AuthCard
      title='Sign in'
      description='Use your work email and password.'
      path='/auth/login'
      submit='Sign in'
      fields={[
        {
          name: 'email',
          label: 'Email',
          type: 'email',
          autoComplete: 'username',
        },
        {
          name: 'password',
          label: 'Password',
          type: 'password',
          autoComplete: 'current-password',
        },
      ]}
      footer={
        <p>
          New here?{' '}
          <Link
            href='/sign-up'
            className='text-foreground underline underline-offset-4'
          >
            Create an organisation
          </Link>
        </p>
      }
    />
  )
}
