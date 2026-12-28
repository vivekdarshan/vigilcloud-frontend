'use client'

import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { APP_CONFIG } from '@/config/app'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Radar,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { useAwsSetup, useConnectAws, useStartScan } from '@/lib/api/queries'
import { AWS_REGIONS, ENVIRONMENT_LABELS } from '@/lib/aws'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { LoadError, PageHeading } from '@/components/common/page'
import { AccessStep } from './access-step'
import { type ConnectFormValues, STEPS, connectSchema } from './connect-schema'
import { ConnectionChecks } from './connection-checks'

export function ConnectAccount() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const setup = useAwsSetup()
  const connect = useConnectAws()
  const startScan = useStartScan()
  const form = useForm<ConnectFormValues>({
    resolver: zodResolver(connectSchema),
    defaultValues: {
      name: '',
      accountId: '',
      environment: 'production',
      scanAllRegions: true,
      regions: [],
      roleArn: '',
    },
    mode: 'onTouched',
  })
  const current = STEPS[step] ?? STEPS[0]
  const connected = connect.data?.ok ? connect.data.account : null

  async function next() {
    if (!(await form.trigger([...current.fields]))) return
    if (current.id === 'access') {
      if (!setup.data) return
      const values = connectSchema.parse(form.getValues())
      connect.mutate({
        ...values,
        regions: values.scanAllRegions ? [] : values.regions,
        setupId: setup.data.setupId,
      })
    }
    setStep((s) => s + 1)
  }

  function scan(id: string) {
    startScan.mutate(id, {
      onSuccess: () => router.push(`/accounts/${id}`),
      onError: (e) => toast.error(e.message),
    })
  }

  if (setup.isError)
    return <LoadError error={setup.error} retry={setup.refetch} />
  return (
    <div className='mx-auto max-w-3xl'>
      <PageHeading
        title='Connect an AWS account'
        description={`${APP_CONFIG.name} only ever gets read-only access.`}
      />
      <ol className='mb-4 flex gap-6 text-sm'>
        {STEPS.map((s, i) => (
          <li
            key={s.id}
            aria-current={i === step ? 'step' : undefined}
            className={cn(
              'text-muted-foreground',
              i === step && 'text-foreground font-medium'
            )}
          >
            {i + 1}. {s.title}
          </li>
        ))}
      </ol>
      <Form {...form}>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            next()
          }}
        >
          <Card>
            <CardHeader>
              <CardTitle>{current.title}</CardTitle>
            </CardHeader>
            <CardContent>
              {current.id === 'details' && <DetailsStep form={form} />}
              {current.id === 'access' &&
                (setup.data ? (
                  <AccessStep form={form} setup={setup.data} />
                ) : (
                  <Skeleton className='h-64 w-full' />
                ))}
              {current.id === 'verify' && (
                <div className='space-y-6'>
                  <ConnectionChecks
                    running={connect.isPending}
                    checks={connect.data?.checks}
                  />
                  {connected && (
                    <Alert>
                      <CheckCircle2 className='text-success' />
                      <AlertTitle>{connected.name} is connected</AlertTitle>
                      <AlertDescription>
                        Run the first scan to discover its resources. After
                        that, it&apos;s scanned every day.
                      </AlertDescription>
                    </Alert>
                  )}
                  {(connect.isError || connect.data?.ok === false) && (
                    <Alert variant='destructive'>
                      <AlertTriangle />
                      <AlertTitle>Not connected</AlertTitle>
                      <AlertDescription>
                        {connect.error?.message ??
                          'Fix the failed check above, then try again. Nothing has been saved.'}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}
            </CardContent>
            <CardFooter className='justify-between'>
              {connected ? (
                <>
                  <Button asChild variant='outline'>
                    <Link href={`/accounts/${connected.id}`}>View account</Link>
                  </Button>
                  <Button
                    type='button'
                    disabled={startScan.isPending}
                    onClick={() => scan(connected.id)}
                  >
                    <Radar /> Run first scan
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    type='button'
                    variant='outline'
                    disabled={step === 0 || connect.isPending}
                    onClick={() => setStep((s) => s - 1)}
                  >
                    <ArrowLeft /> Back
                  </Button>
                  {current.id !== 'verify' && (
                    <Button
                      type='submit'
                      disabled={current.id === 'access' && !setup.data}
                    >
                      {current.id === 'access' ? 'Test connection' : 'Continue'}{' '}
                      <ArrowRight />
                    </Button>
                  )}
                </>
              )}
            </CardFooter>
          </Card>
        </form>
      </Form>
    </div>
  )
}

function DetailsStep({
  form,
}: {
  form: ReturnType<typeof useForm<ConnectFormValues>>
}) {
  const scanAll = useWatch({ control: form.control, name: 'scanAllRegions' })
  return (
    <div className='space-y-6'>
      <div className='grid items-start gap-6 sm:grid-cols-2'>
        <FormField
          control={form.control}
          name='name'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Display name</FormLabel>
              <FormControl>
                <Input placeholder='e.g. Production' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='accountId'
          render={({ field }) => (
            <FormItem>
              <FormLabel>AWS account ID</FormLabel>
              <FormControl>
                <Input
                  placeholder='123456789012'
                  inputMode='numeric'
                  autoComplete='off'
                  maxLength={12}
                  className='font-mono'
                  {...field}
                />
              </FormControl>
              <FormDescription>
                12 digits, shown in the AWS console&apos;s account menu.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <FormField
        control={form.control}
        name='environment'
        render={({ field }) => (
          <FormItem>
            <FormLabel>Environment</FormLabel>
            <Select value={field.value} onValueChange={field.onChange}>
              <FormControl>
                <SelectTrigger className='w-full sm:w-60'>
                  <SelectValue />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {Object.entries(ENVIRONMENT_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormItem>
        )}
      />
      <fieldset className='space-y-3'>
        <legend className='text-sm font-medium'>Regions to scan</legend>
        <FormField
          control={form.control}
          name='scanAllRegions'
          render={({ field }) => (
            <FormItem className='flex items-center gap-2'>
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(v) => field.onChange(v === true)}
                />
              </FormControl>
              <FormLabel className='font-normal'>
                Every region enabled in the account
              </FormLabel>
            </FormItem>
          )}
        />
        {!scanAll && (
          <FormField
            control={form.control}
            name='regions'
            render={({ field }) => (
              <FormItem>
                <div className='grid gap-2 sm:grid-cols-2'>
                  {AWS_REGIONS.map((r) => (
                    <label
                      key={r.code}
                      className='flex items-center gap-2 text-sm'
                    >
                      <Checkbox
                        checked={field.value.includes(r.code)}
                        onCheckedChange={(checked) =>
                          field.onChange(
                            checked === true
                              ? [...field.value, r.code]
                              : field.value.filter((c) => c !== r.code)
                          )
                        }
                      />
                      {r.name}
                    </label>
                  ))}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        <p className='text-muted-foreground text-sm'>
          Global services such as IAM and S3 are always scanned.
        </p>
      </fieldset>
    </div>
  )
}
