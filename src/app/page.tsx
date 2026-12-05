import { session } from '@/server/auth';
import { readAtlas } from '@/server/db';
import { project } from '@/server/experience';
import { Front } from '@/ui/front';
import { Envelope } from '@/ui/envelope';

export const dynamic = 'force-dynamic';
export default async function Home() {
  let visit = null;
  try {
    const subject = await session('visitor');
    if (subject) {
      const state = await readAtlas();
      if (state.invitation?.id === subject) visit = project(state);
    }
  } catch { return <Envelope headline="La central está fuera de línea." message="Conserva tu invitación y vuelve a intentarlo en un momento." />; }
  if (visit) return <Front initial={visit} />;
  return <Envelope headline="Una carta te espera." message="Abre el enlace privado que te entregó tu compañero de expedición." />;
}
