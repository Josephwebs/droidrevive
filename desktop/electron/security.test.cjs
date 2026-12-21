'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { buildArgs } = require('./security.cjs');

test('solo crea comandos permitidos', () => {
  assert.deepEqual(buildArgs('status'), ['connect']);
  assert.throws(() => buildArgs('shell', { command: 'rm -rf' }), /no permitida/);
});

test('valida código y grupos', () => {
  assert.deepEqual(buildArgs('pair_auto', { code: '123456' }), ['connect', '--auto', '--code', '123456']);
  assert.throws(() => buildArgs('pair_auto', { code: '123' }), /6 dígitos/);
  assert.throws(() => buildArgs('improve_preview', { groups: 'sistema', animations: '0' }), /grupos inválidos/);
});

test('aplicar queda ligado a confirmación y plan exacto', () => {
  const planId = 'a'.repeat(64);
  assert.deepEqual(
    buildArgs('improve_apply', { groups: 'clima,extras', animations: '0.5', confirmation: 'MEJORAR', planId }),
    ['improve', '--groups', 'clima,extras', '--animations', '0.5', '--yes', '--plan-id', planId],
  );
  assert.throws(() => buildArgs('improve_apply', { groups: 'clima', confirmation: 'MEJORAR', planId: 'x' }), /identificador/);
});

test('rollback exige confirmación exacta', () => {
  assert.deepEqual(buildArgs('rollback', { confirmation: 'REVERTIR' }), ['rollback', '--yes']);
  assert.throws(() => buildArgs('rollback', { confirmation: 'sí' }), /Confirmación incorrecta/);
});
