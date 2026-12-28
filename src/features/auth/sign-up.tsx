import Link from 'next/link'
import { AuthCard } from './auth-card'

export function SignUp() {
  return (
    <AuthCard
      title='Create an organisation'
      description="You'll be its owner. You can invite colleagues later."
      path='/auth/register'
      submit='Create organisation'
      fields={[
        {
          name: 'organization',
          label: 'Organisation',
          autoComplete: 'organization',
          minLength: 2,
          maxLength: 100,
        },
        {
          name: 'fullName',
          label: 'Your name',
          autoComplete: 'name',
          maxLength: 100,
        },
        {
          name: 'email',
          label: 'Work email',
          type: 'email',
          autoComplete: 'username',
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
      ]}
      footer={
        <p>
          Already have an account?{' '}
          <Link
            href='/sign-in'
            className='text-foreground underline underline-offset-4'
          >
            Sign in
          </Link>
        </p>
      }
    />
  )
}
