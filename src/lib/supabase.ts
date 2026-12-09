const url = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
const storageKey = 'spendpulse.session'

export type Session = { access_token: string; refresh_token: string; expires_at?: number; user: { id: string; email?: string } }
export type ExpenseRow = { id: string; user_id: string; name: string; category: string; amount: number; spent_on: string; created_at: string }

export const supabaseConfigured = Boolean(url && anonKey)

function headers(token?: string) {
  if (!url || !anonKey) throw new Error('Add your Supabase URL and anon key to the .env file first.')
  return { apikey: anonKey, ...(token ? { Authorization: `Bearer ${token}` } : {}) }
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const response = await fetch(`${url}${path}`, { ...options, headers: { ...headers(token), ...options.headers } })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.msg || body.message || body.error_description || body.error || 'Something went wrong. Please try again.')
  return body as T
}

export function getStoredSession(): Session | null {
  try { return JSON.parse(localStorage.getItem(storageKey) || 'null') as Session | null } catch { return null }
}

export function saveSession(session: Session | null) {
  if (session) localStorage.setItem(storageKey, JSON.stringify(session))
  else localStorage.removeItem(storageKey)
}

function withExpiry(session: Session & { expires_in?: number; expires_at?: number }) {
  return { ...session, expires_at: session.expires_at || Math.floor(Date.now() / 1000) + (session.expires_in || 3600) } as Session
}

export async function signUp(email: string, password: string) {
  return withExpiry(await request<Session & { expires_in?: number }>('/auth/v1/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }))
}

export async function signIn(email: string, password: string) {
  return withExpiry(await request<Session & { expires_in?: number }>('/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }))
}

export async function sendPasswordReset(email: string) {
  const redirect = encodeURIComponent(`${window.location.origin}/`)
  await request(`/auth/v1/recover?redirect_to=${redirect}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) })
}

export async function updatePassword(token: string, password: string) {
  return request<{ id: string; email?: string }>('/auth/v1/user', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) }, token)
}

export async function refreshSession(session: Session) {
  const renewed = withExpiry(await request<Session & { expires_in?: number }>('/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: session.refresh_token }) }))
  saveSession(renewed)
  return renewed
}

export async function signOut(session: Session) {
  try { await request('/auth/v1/logout', { method: 'POST' }, session.access_token) } finally { saveSession(null) }
}

export async function getExpenses(session: Session) {
  return request<ExpenseRow[]>('/rest/v1/expenses?select=id,user_id,name,category,amount,spent_on,created_at&order=spent_on.desc,created_at.desc', {}, session.access_token)
}

export async function createExpense(session: Session, expense: Pick<ExpenseRow, 'name' | 'category' | 'amount' | 'spent_on'>) {
  const rows = await request<ExpenseRow[]>('/rest/v1/expenses?select=id,user_id,name,category,amount,spent_on,created_at', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ ...expense, user_id: session.user.id }) }, session.access_token)
  return rows[0]
}
