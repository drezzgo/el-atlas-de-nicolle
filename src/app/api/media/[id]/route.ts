import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { session, supabase } from '@/server/auth';
import { local, readAtlas } from '@/server/db';
import { project } from '@/server/experience';

export const dynamic = 'force-dynamic';
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(id)) return new Response(null, { status: 404 });
  if (!await session('admin')) {
    const visitor = await session('visitor');
    if (!visitor) return new Response(null, { status: 404 });
    const state = await readAtlas();
    if (state.invitation?.id !== visitor) return new Response(null, { status: 404 });
    const info = project(state);
    if (![info.profile.photo, info.trip?.photo, ...(info.memory?.photos ?? [])].includes(id)) return new Response(null, { status: 404 });
  }
  const mime = id.endsWith('.jpg') ? 'image/jpeg' : 'image/' + id.split('.').at(-1);
  const headers = { 'Content-Type': mime, 'Cache-Control': 'private, no-store' };
  if (local()) {
    try { return new Response(new Uint8Array(await readFile(resolve('.atlas-local/media', id))), { headers }); }
    catch { return new Response(null, { status: 404 }); }
  }
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return new Response(null, { status: 404 });
  const { data } = await supabase(key).storage.from('atlas-private').download(id);
  return data ? new Response(data, { headers }) : new Response(null, { status: 404 });
}
