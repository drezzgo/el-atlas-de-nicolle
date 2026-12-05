import 'server-only';
import { cookies } from 'next/headers';
import { createClient } from '@supabase/supabase-js';
import { local, query } from './db';
import { digest, equal, token } from './security';

export type Role = 'visitor' | 'admin';
export const cookieName = (role: Role) => role === 'admin' ? 'atlas_admin' : 'atlas_visit';
const ttl = { visitor: 3600 * 24 * 180, admin: 3600 * 12 };
export const cookieOptions = (role: Role) => ({
  httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const,
  path: '/', maxAge: ttl[role],
});
export async function session(role: Role) {
  const value = (await cookies()).get(cookieName(role))?.value;
  if (!value || !/^[a-zA-Z0-9_-]{43}$/.test(value)) return null;
  const [record] = await query<{ subject: string }>('select subject from atlas.sessions where token_hash = $1 and role = $2 and expires_at > now()', [digest(value), role]);
  if (role === 'admin' && record?.subject !== (local() ? 'local-admin' : process.env.ADMIN_USER_ID)) return null;
  return record?.subject ?? null;
}
export async function createSession(role: Role, subject: string) {
  const value = token();
  await query("insert into atlas.sessions values ($1, $2, $3, now() + make_interval(secs => $4))",
    [digest(value), subject, role, ttl[role]]);
  return value;
}
export async function dropSession(role: Role) {
  const value = (await cookies()).get(cookieName(role))?.value;
  if (value) await query('delete from atlas.sessions where token_hash = $1 and role = $2', [digest(value), role]);
}
export function supabase(key = process.env.SUPABASE_PUBLISHABLE_KEY) {
  if (!process.env.SUPABASE_URL || !key) throw new Error('Supabase sin configurar');
  return createClient(process.env.SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}
export async function authenticate(email: string, password: string) {
  if (local()) {
    const configured = process.env.ATLAS_LOCAL_PASSWORD;
    return configured && equal(configured, password) ? 'local-admin' : null;
  }
  const { data, error } = await supabase().auth.signInWithPassword({ email, password });
  return !error && data.user?.id === process.env.ADMIN_USER_ID ? data.user?.id ?? null : null;
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  const expected = process.env.APP_ORIGIN || new URL(request.url).origin;
  return origin === expected && request.headers.get('sec-fetch-site') !== 'cross-site';
}
export function clientKey(request: Request) {
  return digest((request.headers.get('x-vercel-forwarded-for') || 'local').split(',')[0].trim());
}
