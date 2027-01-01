'use client'

import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { APP_CONFIG } from '@/config/app'
import {
  Bell,
  Boxes,
  ClipboardCheck,
  Cloud,
  FileText,
  LayoutDashboard,
  Loader2,
  LogOut,
  Moon,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { authRequest, refreshSession } from '@/lib/api/client'
import { useActiveScans, useUnreadAlertCount } from '@/lib/api/queries'
import { useSession } from '@/lib/api/session'
import { Button } from '@/components/ui/button'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar'
import { LoadError } from '@/components/common/page'
import { OrganizationName } from './organization-name'

const NAVIGATION: {
  href: string
  label: string
  icon: typeof Users
  permission?: string
}[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/findings', label: 'Findings', icon: ShieldAlert },
  { href: '/alerts', label: 'Alerts', icon: Bell },
  { href: '/compliance', label: 'Compliance', icon: ClipboardCheck },
  { href: '/reports', label: 'Reports', icon: FileText },
  { href: '/accounts', label: 'Cloud accounts', icon: Cloud },
  { href: '/assets', label: 'Assets', icon: Boxes },
  {
    href: '/members',
    label: 'Members',
    icon: Users,
    permission: 'members:read',
  },
  {
    href: '/audit-log',
    label: 'Audit log',
    icon: ScrollText,
    permission: 'audit:read',
  },
]

/** Restores the session after a reload, or sends people to sign in. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const status = useSession((s) => s.status)
  const router = useRouter()
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    if (status === 'unknown' && !error) refreshSession().catch(setError)
    if (status === 'signed-out') router.replace('/sign-in')
  }, [status, error, router])

  if (error && status === 'unknown')
    return (
      <main className='mx-auto max-w-md p-8'>
        <LoadError error={error} retry={() => setError(null)} />
      </main>
    )
  if (status !== 'signed-in')
    return (
      <div className='flex min-h-svh items-center justify-center'>
        <Loader2
          className='text-muted-foreground animate-spin'
          aria-label='Loading'
        />
      </div>
    )
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className='min-w-0'>
        <header className='bg-background sticky top-0 z-10 flex h-14 items-center gap-3 border-b px-4 print:hidden'>
          <SidebarTrigger />
          <OrganizationName />
          <div className='ms-auto flex items-center gap-3'>
            <ScanIndicator />
            <ThemeButton />
          </div>
        </header>
        <div className='mx-auto w-full max-w-6xl p-4 sm:p-6 print:max-w-none print:p-0'>
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}

function ThemeButton() {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <Button
      variant='ghost'
      size='icon'
      aria-label='Switch between light and dark'
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
    >
      <Sun className='dark:hidden' />
      <Moon className='hidden dark:block' />
    </Button>
  )
}

/** Shows running scans on every page, and reloads data when one finishes. */
function ScanIndicator() {
  const client = useQueryClient()
  const { data } = useActiveScans()
  const count = data?.items.length ?? 0
  const previous = useRef(0)

  useEffect(() => {
    if (count < previous.current) {
      for (const key of [
        'dashboard',
        'accounts',
        'assets',
        'findings',
        'compliance',
        'reports',
        'alerts',
      ])
        client.invalidateQueries({ queryKey: [key] })
    }
    previous.current = count
  }, [count, client])

  if (!count) return null
  return (
    <span
      role='status'
      className='text-muted-foreground flex items-center gap-2 text-sm'
    >
      <Loader2 className='size-4 animate-spin' aria-hidden />
      {count === 1 ? '1 scan in progress' : `${count} scans in progress`}
    </span>
  )
}

function UnreadAlerts() {
  const { data: count } = useUnreadAlertCount()
  if (!count) return null
  return (
    <SidebarMenuBadge>
      {count > 99 ? '99+' : count}
      <span className='sr-only'> unread</span>
    </SidebarMenuBadge>
  )
}

function AppSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const client = useQueryClient()
  const { setOpenMobile } = useSidebar()
  const user = useSession((s) => s.user)

  async function signOut() {
    try {
      await authRequest('/auth/logout')
    } catch (error) {
      toast.error(`You're still signed in. ${(error as Error).message}`)
      return
    }
    client.clear() // the next person must not see this one's data
    useSession.getState().end()
    router.replace('/sign-in')
  }

  return (
    <Sidebar>
      <SidebarHeader className='h-14 flex-row items-center gap-2 border-b px-4 font-semibold'>
        <ShieldCheck className='size-5' aria-hidden /> {APP_CONFIG.name}
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <nav aria-label='Main'>
            <SidebarMenu>
              {NAVIGATION.filter(
                ({ permission }) =>
                  !permission || user?.permissions.includes(permission)
              ).map(({ href, label, icon: Icon }) => {
                const active = pathname.startsWith(href)
                return (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton asChild isActive={active}>
                      <Link
                        href={href}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => setOpenMobile(false)}
                      >
                        <Icon /> {label}
                      </Link>
                    </SidebarMenuButton>
                    {href === '/alerts' && <UnreadAlerts />}
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </nav>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className='border-t p-3'>
        <div className='flex items-center gap-2'>
          <div className='min-w-0 flex-1 text-sm'>
            <p className='truncate font-medium'>{user?.name}</p>
            <p className='text-muted-foreground truncate text-xs'>
              {user?.email}
            </p>
          </div>
          <Button
            variant='ghost'
            size='icon'
            aria-label='Sign out'
            onClick={signOut}
          >
            <LogOut />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}
