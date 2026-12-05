import { test } from 'node:test';
import assert from 'node:assert/strict';
import { atlasRequestSchema } from '../src/server/schemas.ts';

test('reintentar acepta los identificadores reales de envíos y respaldos', () => {
  const ids = [
    '1-test-P5P_PzRKbNhxPCTd7Jopl-M0MLoaxR_SHQ3x8JXyci4-email',
    '2-test-P5P_PzRKbNhxPCTd7Jopl-M0MLoaxR_SHQ3x8JXyci4-whatsapp-respaldo',
    '3-' + 'a'.repeat(71) + '-step-12-email',
  ];
  for (const id of ids) assert.equal(atlasRequestSchema.parse({ action: 'retry', id }).id, id);
});

test('los reintentos rechazan identificadores ajenos al registro', () => {
  for (const id of [undefined, '__proto__', 'constructor', '1-test/email', '1-' + 'a'.repeat(160) + '-email']) {
    assert.equal(atlasRequestSchema.safeParse({ action: 'retry', id }).success, false);
  }
});

test('la validación de los identificadores de misión sigue siendo específica', () => {
  assert.equal(atlasRequestSchema.safeParse({ action: 'start', id: 'la-primera-carta' }).success, true);
  assert.equal(atlasRequestSchema.safeParse({ action: 'start', id: 'La_primera' }).success, false);
  assert.equal(atlasRequestSchema.safeParse({ action: 'login', data: {} }).success, true);
});
