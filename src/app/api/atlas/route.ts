import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { authenticate, clientKey, cookieName, cookieOptions, createSession, dropSession, sameOrigin, session } from '@/server/auth';
import { act, activeNumber, AtlasError, grant, issueCode, project, queue, type ParticipantAction } from '@/server/experience';
import { allowRate, editAtlas, query, readAtlas } from '@/server/db';
import { digest, equal, token } from '@/server/security';
import { id, memorySchema, missionSchema, profileSchema, tripSchema } from '@/server/schemas';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;
const participant = z.enum(['open', 'start', 'help', 'fallback', 'code', 'answer', 'skipPhysical', 'preferences', 'pack', 'reveal', 'memory', 'compass']);
const bodySchema = z.object({ action: z.string().max(40), id: id.optional(), value: z.string().max(8000).optional(),
  flag: z.boolean().optional(), position: z.number().int().positive().optional(), data: z.unknown().optional() });
type Body = z.infer<typeof bodySchema>;
const response = (data: unknown, status = 200) => NextResponse.json(data, {
  status, headers: { 'Cache-Control': 'private, no-store' },
});
function processNotifications() {
  after(async () => {
    try { await (await import('@/server/notifications')).dispatch(2); }
    catch { console.error('Atlas: cola de notificaciones no disponible.'); }
  });
}
function handle(error: unknown) {
  if (error instanceof AtlasError) return response({ error: error.message }, error.status);
  if (error instanceof z.ZodError || error instanceof SyntaxError) return response({ error: 'Revisa los datos del formulario. ' + (error instanceof z.ZodError ? error.issues[0]?.path.join(' / ') : '') }, 400);
  console.error('Atlas request failed', error instanceof Error ? error.name : 'Error');
  return response({ error: 'La expedición no pudo conectar. Intenta de nuevo en un momento.' }, 503);
}
export async function GET() {
  try {
    const subject = await session('visitor');
    if (!subject) throw new AtlasError('Vuelve a abrir tu invitación privada.', 401);
    const state = await readAtlas();
    if (state.invitation?.id !== subject) throw new AtlasError('Esta invitación fue revocada.', 401);
    return response(project(state));
  } catch (error) { return handle(error); }
}
export async function POST(request: Request) {
  try {
    if (!sameOrigin(request)) throw new AtlasError('Origen de la solicitud inválido.', 403);
    const text = await request.text();
    if (text.length > 250000) throw new AtlasError('El formulario es demasiado largo.', 413);
    const input = bodySchema.parse(JSON.parse(text));
    if (input.action === 'exchange') {
      if (!await allowRate('exchange-' + clientKey(request), 25, 600)) throw new AtlasError('Espera unos minutos antes de intentar de nuevo.', 429);
      const state = await readAtlas();
      if (!state.invitation || !input.value || !/^[\w-]{43}$/.test(input.value) || !equal(state.invitation.hash, digest(input.value))) {
        throw new AtlasError('Esta invitación no está disponible. Pídele un enlace nuevo a tu compañero.', 401);
      }
      const result = response({ ok: true });
      result.cookies.set(cookieName('visitor'), await createSession('visitor', state.invitation.id), cookieOptions('visitor'));
      return result;
    }
    if (input.action === 'login') {
      if (!await allowRate('login-' + clientKey(request), 10, 600)) throw new AtlasError('Espera unos minutos antes de intentar de nuevo.', 429);
      const data = z.object({ email: z.email(), password: z.string().min(1).max(512) }).parse(input.data);
      const user = await authenticate(data.email, data.password);
      if (!user) throw new AtlasError('Revisa el correo y la contraseña.', 401);
      const result = response({ ok: true });
      result.cookies.set(cookieName('admin'), await createSession('admin', user), cookieOptions('admin'));
      return result;
    }
    const action = participant.safeParse(input.action);
    if (action.success) {
      const subject = await session('visitor');
      if (!subject) throw new AtlasError('Vuelve a abrir tu invitación privada.', 401);
      if (['answer', 'skipPhysical'].includes(action.data) && !input.position) {
        throw new AtlasError('Identifica la pista que estás resolviendo.');
      }
      if (['answer', 'code'].includes(action.data) &&
          !await allowRate([action.data, subject, input.id].join('-'), action.data === 'code' ? 8 : 35, 300)) {
        throw new AtlasError('La central necesita una pausa breve. Intenta de nuevo en unos minutos.', 429);
      }
      const result = await editAtlas(state => {
        if (state.invitation?.id !== subject) throw new AtlasError('Esta invitación fue revocada.', 401);
        act(state, action.data as ParticipantAction, input);
        return project(state);
      });
      processNotifications();
      return response(result);
    }
    if (!await session('admin')) throw new AtlasError('Ingresa como administrador.', 401);
    if (input.action === 'logout') {
      await dropSession('admin');
      const result = response({ ok: true });
      result.cookies.delete(cookieName('admin'));
      return result;
    }
    const result = await adminAction(input, request);
    if (input.action !== 'preview') processNotifications();
    return response(result);
  } catch (error) { return handle(error); }
}

async function adminAction(input: Body, request: Request) {
  if (input.action === 'preview') {
    const { date, scenario } = z.object({ date: z.iso.datetime(), scenario: z.enum(['sealed', 'available', 'active', 'help', 'manual', 'complete']) }).parse(input.data);
    const snapshot = await readAtlas();
    const dateTime = new Date(date);
    snapshot.notices = false;
    snapshot.opened = date;
    snapshot.progress = {};
    snapshot.stamps = {};
    snapshot.achievements = {};
    delete snapshot.revealed;
    if (scenario !== 'sealed') {
      for (const mission of snapshot.missions.filter(mission => !mission.archived && !mission.pending)) {
        if (Date.parse(mission.opens) > +dateTime || mission.previous.some(previous => !snapshot.progress[previous]?.completed)) continue;
        if (scenario === 'complete' || (input.id && input.id !== mission.id)) {
          snapshot.progress[mission.id] = { started: date, completed: date, step: mission.steps.length, manualAt: date };
          snapshot.stamps[mission.id] = { title: mission.title, art: mission.scene, at: date, dedication: mission.dedication, reward: mission.reward };
          continue;
        }
        if (scenario !== 'available') snapshot.progress[mission.id] = { started: date, step: 0,
          helpAt: scenario === 'help' ? date : undefined, manualAt: scenario === 'manual' ? date : undefined };
        break;
      }
    }
    return project(snapshot, dateTime);
  }
  if (input.action === 'purgeExpired') {
    await query("delete from atlas.sessions where expires_at <= now()");
    await query("delete from atlas.rate_windows where started_at < now() - interval '1 day'");
    return { ok: true };
  }
  return editAtlas(state => {
    const now = new Date();
    const mission = state.missions.find(m => m.id === input.id);
    const progress = mission && state.progress[mission.id];
    switch (input.action) {
      case 'invite': {
        const value = token();
        state.invitation = { id: token(), hash: digest(value) };
        for (const item of Object.values(state.progress)) delete item.code;
        return { link: (process.env.APP_ORIGIN || new URL(request.url).origin) + '/entrada#' + value };
      }
      case 'revoke':
        state.invitation = null;
        for (const item of Object.values(state.progress)) delete item.code;
        break;
      case 'profile': state.profile = profileSchema.parse(input.data); break;
      case 'trip': state.trip = tripSchema.parse(input.data); break;
      case 'saveMemory': state.memory = memorySchema.parse(input.data); break;
      case 'saveMission': {
        const item = missionSchema.parse(input.data);
        if (item.id === 'memoria' || item.previous.includes(item.id)) throw new AtlasError('El identificador de misión no está disponible.');
        if (item.previous.some(previous => !state.missions.some(m => m.id === previous))) throw new AtlasError('Hay un requisito desconocido.');
        if (state.progress[item.id] && !state.progress[item.id].completed && item.steps.length <= state.progress[item.id].step) {
          throw new AtlasError('Conserva el paso que la exploradora está resolviendo.');
        }
        const index = state.missions.findIndex(m => m.id === item.id);
        if (index < 0) state.missions.push(item);
        else state.missions[index] = item;
        const links = new Map(state.missions.map(m => [m.id, m.previous]));
        function hasCycle(key: string, chain: Set<string>): boolean {
          return chain.has(key) || (links.get(key) ?? []).some(previous => hasCycle(previous, new Set([...chain, key])));
        }
        if (hasCycle(item.id, new Set())) throw new AtlasError('Los requisitos forman un ciclo.');
        break;
      }
      case 'move': {
        if (!mission) throw new AtlasError('Misión desconocida.');
        const index = state.missions.indexOf(mission), target = index + (input.flag ? -1 : 1);
        if (target >= 0 && target < state.missions.length) {
          [state.missions[index], state.missions[target]] = [state.missions[target], state.missions[index]];
        }
        break;
      }
      case 'issue': {
        if (!mission) throw new AtlasError('Misión desconocida.');
        const code = issueCode(state, mission.id);
        return { code, message: 'La central tiene tu contraseña: ' + code + '. Escríbela en la correspondencia para abrir la ayuda.' };
      }
      case 'approve':
      case 'revokeHelp':
      case 'confirmPhysical': {
        if (!progress || progress.completed || !mission) throw new AtlasError('La solicitud ya no está activa.');
        delete progress.code;
        if (input.action === 'revokeHelp') {
          delete progress.manualAt;
          break;
        }
        if (input.action === 'confirmPhysical') {
          if (mission.steps[progress.step]?.kind !== 'actividad') throw new AtlasError('Este paso no es una actividad física.');
          (progress.confirmed ??= []).push(String(progress.step));
        }
        progress.manualAt ??= now.toISOString();
        queue(state, 'manual', mission.id + '-manual', 'Manual abierto en «' + mission.title + '».', now);
        break;
      }
      case 'grant': {
        const { title, dedication } = z.object({ title: z.string().min(1).max(160), dedication: z.string().max(8000) }).parse(input.data);
        grant(state, digest(title).slice(0, 24), title, dedication, now);
        break;
      }
      case 'testNotification':
        queue(state, 'test', 'test-' + token(), 'Este es un aviso de prueba del atlas.', now);
        break;
      case 'retry': {
        const event = state.outbox[input.id || ''];
        if (!event || event.status !== 'error') throw new AtlasError('El envío todavía no se puede reintentar.');
        if (event.uncertain && !input.flag) {
          throw new AtlasError('Confirma que verificaste el registro de Twilio antes de reintentar.');
        }
        event.status = 'queued';
        event.available = +now;
        break;
      }
      case 'reset':
        if (input.value !== 'RESTABLECER') throw new AtlasError('Escribe RESTABLECER para confirmar.');
        delete state.opened;
        delete state.revealed;
        state.progress = {}; state.stamps = {}; state.achievements = {}; state.packed = [];
        state.outbox = Object.fromEntries(Object.entries(state.outbox).filter(([, value]) => value.status === 'sent'));
        state.generation++;
        break;
      default: throw new AtlasError('Acción desconocida.', 404);
    }
    return { ok: true, whatsappConfigured: !!activeNumber(state) };
  });
}
