import { dispatch, refreshReceipts } from '@/server/notifications';
import { equal } from '@/server/security';
import { query } from '@/server/db';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !equal(request.headers.get('authorization') || '', 'Bearer ' + secret)) {
    return new Response(null, { status: 401 });
  }
  await dispatch(4);
  await refreshReceipts();
  await query('delete from atlas.sessions where expires_at <= now()');
  await query("delete from atlas.rate_windows where started_at < now() - interval '1 day'");
  return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
}
