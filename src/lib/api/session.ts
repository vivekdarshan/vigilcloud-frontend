import { create } from 'zustand'
import { type CurrentUser, type Session } from './types'

type SessionState = {
  /** unknown: the page has just loaded and we haven't asked the API yet */
  status: 'unknown' | 'signed-in' | 'signed-out'
  user: CurrentUser | null
  accessToken: string
  start: (session: Session) => void
  end: () => void
}

/**
 * The access token is only ever kept in memory, so injected scripts can't find
 * it in storage. After a reload, the HttpOnly refresh cookie gets a new one.
 */
export const useSession = create<SessionState>()((set) => ({
  status: 'unknown',
  user: null,
  accessToken: '',
  start: ({ user, accessToken }) =>
    set({ status: 'signed-in', user, accessToken }),
  end: () => set({ status: 'signed-out', user: null, accessToken: '' }),
}))

/**
 * Whether to show an action. This only tidies the screen: the API checks every
 * request itself.
 */
export function useCan(permission: string) {
  return useSession((s) => s.user?.permissions.includes(permission) ?? false)
}
