import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, issueCode, project } from '../src/server/experience.ts';
import { initialAtlas } from '../src/server/seed.ts';
import { newCode } from '../src/server/security.ts';

const start = new Date('2026-12-05T17:00:00Z');
const late = new Date('2026-12-10T17:00:00Z');
function fixture() {
  const state = initialAtlas();
  state.invitation = { id: 'fixture', hash: 'hash' };
  state.profile.channels = 'email';
  act(state, 'open', {}, start);
  return state;
}
test('la vista antes de abrir protege el mapa y la carta', () => {
  const state = initialAtlas();
  assert.deepEqual(project(state, start).missions, []);
  assert.equal(project(state, start).initial, undefined);
});
test('fechas de Bogotá y prerrequisitos se calculan en el servidor', () => {
  const state = fixture();
  assert.equal(project(state, new Date(+start - 1)).missions[0].status, 'sealed');
  assert.equal(project(state, start).missions[0].status, 'available');
  assert.equal(project(state, late).missions[1].status, 'sealed');
  assert.throws(() => act(state, 'start', { id: 'senal' }, late), /sellada/);
});
test('reprogramar conserva una carta iniciada y el sello administrativo la pausa', () => {
  const state = fixture();
  const mission = state.missions[0];
  act(state, 'start', { id: mission.id }, start);
  mission.opens = late.toISOString();
  assert.equal(project(state, start).missions[0].status, 'active');
  mission.pending = true;
  assert.equal(project(state, start).missions[0].status, 'sealed');
  assert.equal(project(state, start).missions[0].letter, undefined);
  mission.pending = false;
  assert.equal(project(state, late).missions[0].step?.position, 1);
});
test('el contenido sellado y la solución no aparecen en la proyección', () => {
  const state = fixture();
  state.trip.destination = 'MARCADOR-ITINERARIO';
  state.trip.published = true;
  act(state, 'start', { id: 'comienzo' }, start);
  const data = JSON.stringify(project(state, start));
  for (const secret of ['La señal', 'MARCADOR-ITINERARIO', 'TU REGALO NO TERMINA HOY', 'Cenit Polar', 'ELIGE UN ABRIGO']) assert.ok(!data.includes(secret));
  assert.ok(data.includes('RU TOGINE LE ROTMALI HEY'));
});
test('asistencia deduplicada, código temporal y manual independiente del reto', () => {
  const state = fixture();
  act(state, 'start', { id: 'comienzo' }, start);
  act(state, 'help', { id: 'comienzo' }, start);
  act(state, 'help', { id: 'comienzo' }, start);
  assert.equal(Object.values(state.outbox).filter(item => item.kind === 'help').length, 1);
  const code = issueCode(state, 'comienzo', +start);
  assert.match(code, /^SCOUT-[A-HJ-NP-Z2-9]{8}$/);
  assert.ok(!JSON.stringify(state).includes(code));
  assert.throws(() => act(state, 'code', { id: 'comienzo', value: 'SCOUT-WRONG' }, start), /no coincide/);
  assert.throws(() => act(state, 'code', { id: 'comienzo', value: code }, late), /expiró/);
  act(state, 'code', { id: 'comienzo', value: code.toLowerCase() }, start);
  assert.equal(project(state, start).missions[0].step?.manual?.name, 'Cenit Polar');
  assert.deepEqual(state.stamps, {});
});
test('la ayuda sin WhatsApp permite avanzar y la estampa se concede solo una vez', () => {
  const state = fixture();
  act(state, 'start', { id: 'comienzo' }, start);
  act(state, 'fallback', { id: 'comienzo' }, start);
  assert.throws(() => act(state, 'answer', { id: 'comienzo', value: 'No' }, start), /no reconoce/);
  act(state, 'answer', { id: 'comienzo', value: 'TU REGALO NO TERMINA HOY' }, start);
  act(state, 'answer', { id: 'comienzo', value: 'ELIGE UN ABRIGO' }, start);
  act(state, 'answer', { id: 'comienzo', value: 'ELIGE UN ABRIGO' }, late);
  assert.equal(project(state, late).stamps.length, 1);
  assert.equal(project(state, late).missions[1].status, 'available');
  assert.equal(Object.values(state.outbox).filter(item => item.kind === 'mission').length, 1);
  assert.equal(project(state, start).achievements[0].title, '+1000 de aura');
});
test('la preferencia de privacidad se puede cambiar antes de abrir y evita nuevos avisos', () => {
  const state = initialAtlas();
  act(state, 'preferences', { id: 'notices', flag: false }, start);
  act(state, 'open', {}, start);
  assert.equal(project(state, start).notices, false);
  assert.deepEqual(state.outbox, {});
});
test('los códigos nuevos no se repiten en una muestra', () => {
  const codes = new Set(Array.from({ length: 100 }, () => newCode()));
  assert.equal(codes.size, 100);
});

test('un código confirma una actividad aunque el manual ya esté abierto', () => {
  const state = fixture();
  const mission = state.missions[0];
  mission.steps = [{ kind: 'actividad', source: '', prompt: 'Practica el nudo', answers: [], hint: '' }];
  act(state, 'start', { id: mission.id }, start);
  act(state, 'fallback', { id: mission.id }, start);
  const code = issueCode(state, mission.id, +start);
  act(state, 'code', { id: mission.id, value: code }, start);
  assert.equal(project(state, start).missions[0].step?.confirmed, true);
  act(state, 'answer', { id: mission.id, position: 1 }, start);
  assert.equal(project(state, start).stamps.length, 1);
});

test('un reintento de omitir un paso físico no omite el siguiente', () => {
  const state = fixture();
  const mission = state.missions[0];
  const activity = { kind: 'actividad', source: '', prompt: 'Practica el nudo', answers: [], hint: '' } as const;
  mission.steps = [{ ...activity, answers: [] }, { ...activity, answers: [] }];
  act(state, 'start', { id: mission.id }, start);
  act(state, 'skipPhysical', { id: mission.id, position: 1 }, start);
  act(state, 'skipPhysical', { id: mission.id, position: 1 }, start);
  assert.equal(project(state, start).missions[0].step?.position, 2);
  assert.equal(project(state, start).stamps.length, 0);
});
