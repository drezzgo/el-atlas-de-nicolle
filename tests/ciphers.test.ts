import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decode, encode, matches, reference } from '../src/domain/ciphers.ts';

test('Cenit Polar respeta las parejas y genera la segunda instrucción', () => {
  assert.equal(encode('cenit', 'TU REGALO NO TERMINA HOY'), 'RU TOGINE LE ROTMALI HEY');
  assert.equal(encode('cenit', 'ELIGE UN ABRIGO'), 'ONAGO UL IBTAGE');
});

for (const kind of ['cenit', 'morse', 'murcielago', 'cruces', 'azza', 'gato', 'cesar', 'invertidas', 'compuesto'] as const) {
  test(`${kind} recupera letras, texto separado y Ñ`, () => {
    assert.equal(decode(kind, encode(kind, 'El cañón está aquí.')), 'EL CAÑON ESTA AQUI');
    for (const [letter, symbol] of reference(kind)) assert.equal(encode(kind, letter), symbol);
  });
}

test('las variantes requieren igualdad de toda la respuesta', () => {
  assert.equal(matches(' ¡Sólo  tú! ', ['SOLO TU']), true);
  assert.equal(matches('S O L O T U', ['SOLO TU']), true);
  assert.equal(matches('solo', ['SOLO TU']), false);
  assert.equal(matches('CANON', ['CAÑON']), false);
});
