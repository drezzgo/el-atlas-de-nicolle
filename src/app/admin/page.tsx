import { session } from '@/server/auth';
import { readAtlas } from '@/server/db';
import { Admin, AdminLogin } from '@/ui/admin';

export const dynamic = 'force-dynamic';
export default async function AdminPage() {
  if (!await session('admin')) return <AdminLogin />;
  const state = await readAtlas();
  return <Admin content={{
    profile: state.profile, missions: state.missions, trip: state.trip, memory: state.memory,
    invited: !!state.invitation, opened: state.opened,
    progress: Object.fromEntries(Object.entries(state.progress).map(([key, progress]) => [key, {
      ...progress, code: undefined, codeExpires: progress.code?.expires,
    }])),
    stamps: Object.values(state.stamps), achievements: Object.values(state.achievements),
    outbox: Object.values(state.outbox).reverse().slice(0, 60),
  }} />;
}
