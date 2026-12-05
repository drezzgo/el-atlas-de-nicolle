import { cipherInstructions, cipherNames, encode, matches, reference } from '../domain/ciphers.ts';
import type { Atlas, EventKind, Mission, Visit, VisitMission } from '../domain/model.ts';
import { codeHash, equal, newCode, token } from './security.ts';

export class AtlasError extends Error {
  readonly status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}
export function access(state: Atlas, mission: Mission, now: Date) {
  const progress = state.progress[mission.id];
  if (progress?.completed) return 'complete';
  if (mission.archived || mission.pending) return 'sealed';
  if (progress) return progress.helpAt && !progress.manualAt ? 'help' : 'active';
  if (Date.parse(mission.opens) > +now || mission.previous.some(id => !state.progress[id]?.completed)) return 'sealed';
  return 'available';
}
export function activeNumber(state: Atlas) {
  return state.profile.whatsapp || process.env.WHATSAPP_NUMBER || '';
}
const stepFormat = (kind: Mission['steps'][number]['kind']) => kind === 'morse' ? 'morse'
  : ['gato', 'cruces'].includes(kind) ? 'glyph' : 'text';
export function project(state: Atlas, now = new Date()): Visit {
  const { title, name, signature, headline, dedication, date, number, photo } = state.profile;
  const base: Visit = { revision: state.revision ?? 0, profile: { title, name, signature, headline, dedication, date, number, photo: state.opened ? photo : '' },
    serverTime: now.toISOString(), notices: state.notices, sound: state.sound, packed: [],
    missions: [], stamps: [], achievements: [] };
  if (!state.opened) return base;
  base.opened = state.opened;
  base.initial = state.profile.initial;
  base.stamps = state.missions.flatMap(mission => state.stamps[mission.id] ? [state.stamps[mission.id]] : []);
  if (state.stamps.memoria) base.stamps.push(state.stamps.memoria);
  base.achievements = Object.values(state.achievements).sort((first, second) => first.at.localeCompare(second.at));
  base.compass = state.achievements.brujula?.dedication;
  base.missions = state.missions.filter(mission => !mission.archived || state.progress[mission.id]?.completed).map(mission => {
    const status = access(state, mission, now);
    const entry: VisitMission = { id: status === 'sealed' ? 'sellada-' + state.missions.indexOf(mission) : mission.id,
      opens: mission.opens, status };
    if (status === 'sealed') return entry;
    const progress = state.progress[mission.id];
    Object.assign(entry, { title: mission.title, scene: mission.scene });
    if (status === 'available') return entry;
    entry.received = progress.started;
    if (status === 'complete') return { ...entry, letter: mission.letter, reward: state.stamps[mission.id]?.reward,
      dedication: state.stamps[mission.id]?.dedication, solved: progress.solved };
    const step = mission.steps[progress.step];
    const showManual = !mission.help.required || !!progress.manualAt;
    const isPhysical = step.kind === 'actividad';
    const contact = activeNumber(state);
    const format = stepFormat(step.kind);
    return {
      ...entry, letter: mission.letter, requested: !!progress.helpAt,
      fallbackAt: mission.help.fallback === null ? null : new Date(Date.parse(progress.started) + mission.help.fallback * 60000).toISOString(),
      assistance: (mission.help.required || isPhysical) ? {
        intro: mission.help.intro, joke: mission.help.joke, action: mission.help.action,
        url: /^\d{8,15}$/.test(contact) ? 'https://wa.me/' + contact + '?text=' + encodeURIComponent(mission.help.joke) : undefined,
        reply: progress.manualAt ? mission.help.reply : undefined,
      } : undefined,
      step: { position: progress.step + 1, total: mission.steps.length, prompt: step.prompt,
        encoded: isPhysical ? '' : encode(step.kind, step.source), format, physical: isPhysical,
        confirmed: !!progress.confirmed?.includes(String(progress.step)),
        manual: showManual ? { name: cipherNames[step.kind], description: cipherInstructions[step.kind],
          hint: step.hint, table: reference(step.kind), example: reference(step.kind)[0]?.[1] ?? '' } : undefined },
    };
  });
  const completedFinal = state.missions.find(m => m.isFinal && state.progress[m.id]?.completed);
  if (completedFinal) {
    base.finalDedication = state.stamps[completedFinal.id]?.dedication;
    base.trip = state.trip.published ? state.trip : null;
    base.packed = state.packed;
    if (state.memory.published) base.memory = state.memory;
  }
  return base;
}

export function queue(state: Atlas, kind: EventKind, key: string, text: string, now: Date) {
  if (kind !== 'test' && (!state.notices || !state.profile.eventKinds.includes(kind))) return;
  const configured = state.profile.channels;
  const channels: ('email' | 'whatsapp')[] = configured === 'both' ? ['email', 'whatsapp']
    : configured === 'auto' ? [process.env.TWILIO_CONTENT_SID ? 'whatsapp' : 'email'] : [configured];
  for (const channel of channels) {
    const id = [state.generation, key, channel].join('-');
    state.outbox[id] ??= { id, kind, text, channel, attempts: 0, status: 'queued', available: +now, generation: state.generation };
  }
}

export type ParticipantAction = 'open' | 'start' | 'help' | 'fallback' | 'code' | 'answer' |
  'skipPhysical' | 'preferences' | 'pack' | 'reveal' | 'memory' | 'compass';

export function act(state: Atlas, action: ParticipantAction, input: { id?: string; value?: string; flag?: boolean; position?: number }, now = new Date()) {
  const at = now.toISOString();
  if (action === 'open') {
    if (!state.opened) queue(state, 'letter', 'carta', 'Tu exploradora abrió su carta de cumpleaños.', now);
    state.opened ??= at;
    return;
  }
  if (action === 'preferences') {
    if (input.id === 'sound') state.sound = !!input.flag;
    if (input.id === 'notices') {
      state.notices = !!input.flag;
      if (!state.notices) {
        for (const item of Object.values(state.outbox)) {
          if (item.kind !== 'test' && ['queued', 'error'].includes(item.status)) item.status = 'cancelled';
        }
      }
    }
    return;
  }
  if (!state.opened) throw new AtlasError('Abre primero la carta.');
  if (action === 'compass') {
    grant(state, 'brujula', 'Mi persona favorita', state.profile.compass, now);
    return;
  }
  if (['pack', 'reveal', 'memory'].includes(action)) {
    const hasFinal = state.missions.some(m => m.isFinal && state.progress[m.id]?.completed);
    if (!hasFinal) throw new AtlasError('Todavía queda camino por recorrer.', 403);
    if (action === 'reveal' && state.trip.published && !state.revealed) {
      state.revealed = at;
      queue(state, 'reveal', 'revelacion', 'Tu exploradora descubrió el itinerario.', now);
    }
    if (action === 'pack' && state.trip.published && state.trip.gear.includes(input.value ?? '')) {
      state.packed = state.packed.filter(item => item !== input.value);
      if (input.flag) state.packed.push(input.value!);
    }
    if (action === 'memory' && state.memory.published) {
      state.stamps.memoria ??= { title: state.memory.title, art: 'memory', dedication: state.memory.dedication, at };
    }
    return;
  }
  const mission = state.missions.find(m => m.id === input.id);
  if (!mission || access(state, mission, now) === 'sealed') throw new AtlasError('Esta correspondencia sigue sellada.', 403);
  const progress = state.progress[mission.id];
  if (progress?.completed) return;
  if (action === 'start') {
    state.progress[mission.id] ??= { started: at, step: 0 };
    return;
  }
  if (!progress) throw new AtlasError('Abre la correspondencia para continuar.');
  const step = mission.steps[progress.step];
  if (action === 'help') {
    if (!progress.helpAt) queue(state, 'help', mission.id + '-help', 'Tu exploradora pidió ayuda en «' + mission.title + '».', now);
    progress.helpAt ??= at;
    return;
  }
  if (action === 'fallback' || action === 'code') {
    const activityNeedsConfirmation = step.kind === 'actividad' && !progress.confirmed?.includes(String(progress.step));
    if (progress.manualAt && (action === 'fallback' || !activityNeedsConfirmation)) return;
    if (action === 'fallback' && (mission.help.fallback === null || +now < Date.parse(progress.started) + mission.help.fallback * 60000)) {
      throw new AtlasError('La ayuda automática todavía no está disponible.');
    }
    if (action === 'code') {
      verifyCode(state, mission.id, input.value || '', +now);
      delete progress.code;
      if (activityNeedsConfirmation) (progress.confirmed ??= []).push(String(progress.step));
    }
    progress.manualAt ??= at;
    queue(state, 'manual', mission.id + '-manual', 'Manual abierto en «' + mission.title + '».', now);
    return;
  }
  if (input.position !== undefined && input.position !== progress.step + 1) return;
  if (action === 'skipPhysical' && step.kind !== 'actividad') throw new AtlasError('Este reto requiere una respuesta.');
  if (action === 'answer') {
    if (mission.help.required && !progress.manualAt) throw new AtlasError('Necesitas abrir el manual primero.', 403);
    const answers = ['acrostico', 'acertijo', 'recuerdo', 'actividad'].includes(step.kind) ? step.answers : [step.source, ...step.answers];
    if (!(step.kind === 'actividad' && progress.confirmed?.includes(String(progress.step))) && !matches(input.value || '', answers)) {
      throw new AtlasError('La central todavía no reconoce ese mensaje. Puedes intentarlo otra vez.', 422);
    }
    if (step.kind !== 'actividad') (progress.solved ??= []).push({ encoded: encode(step.kind, step.source), format: stepFormat(step.kind) });
  }
  delete progress.code;
  progress.step++;
  if (progress.step < mission.steps.length) {
    queue(state, 'step', mission.id + '-step-' + progress.step, 'Pista ' + progress.step + ' resuelta en «' + mission.title + '».', now);
    return;
  }
  progress.completed = at;
  state.stamps[mission.id] ??= { title: mission.title, art: mission.scene, dedication: mission.dedication, at, reward: mission.reward };
  queue(state, 'mission', mission.id + '-stamp', 'Nueva estampa conseguida: «' + mission.title + '».', now);
  if (mission.achievement) grant(state, mission.id, mission.achievement, 'La central dejó constancia de tu buen trabajo.', now);
}

function secret() {
  const value = process.env.HELP_SECRET;
  if (value && value.length >= 32) return value;
  if (process.env.NODE_ENV !== 'production') return 'local-atlas-code-secret-only-for-development';
  throw new AtlasError('El generador de códigos todavía no está configurado.', 503);
}
export function issueCode(state: Atlas, mission: string, now = Date.now()) {
  const progress = state.progress[mission];
  if (!progress || progress.completed || !state.invitation) throw new AtlasError('La solicitud ya no está activa.');
  const code = newCode(), salt = token();
  progress.code = { salt, hash: codeHash(code, salt, state.invitation.id, mission, secret()), expires: now + 24 * 3600000 };
  return code;
}
function verifyCode(state: Atlas, id: string, code: string, now: number) {
  const saved = state.progress[id]?.code;
  if (!saved || !state.invitation || !equal(codeHash(code, saved.salt, state.invitation.id, id, secret()), saved.hash)) {
    throw new AtlasError('Ese código no coincide. Revisa los caracteres.', 422);
  }
  if (saved.expires <= now) throw new AtlasError('Ese código expiró. Puedes pedir uno nuevo.', 422);
}
export function grant(state: Atlas, id: string, title: string, dedication: string, now: Date) {
  if (state.achievements[id]) return;
  const art = id === 'comienzo' ? 'aura' : id === 'senal' ? 'honor' : id === 'brujula' ? 'compass' : 'secret';
  state.achievements[id] = { title, dedication, at: now.toISOString(), art };
  queue(state, 'achievement', id + '-logro', 'Logro descubierto: «' + title + '».', now);
}
