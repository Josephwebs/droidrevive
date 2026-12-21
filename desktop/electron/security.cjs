'use strict';

const GROUPS = new Set(['clima', 'gaming', 'meta', 'multimedia', 'conectividad', 'extras', 'google-opcional']);
const SIMPLE_ACTIONS = Object.freeze({
  discover: ['discover'],
  connect_auto: ['connect', '--auto'],
  status: ['connect'],
  scan: ['scan'],
  apps: ['apps'],
  benchmark: ['benchmark'],
  report: ['report'],
});

function planValues(payload) {
  const groups = String(payload.groups ?? '').split(',').map((item) => item.trim()).filter(Boolean);
  if (groups.length === 0 || groups.some((item) => !GROUPS.has(item))) {
    throw new Error('El plan contiene grupos inválidos');
  }
  const animations = String(payload.animations ?? '0.5');
  if (!['0', '0.5', 'keep'].includes(animations)) throw new Error('Modo de animación inválido');
  return [[...new Set(groups)].join(','), animations];
}

function buildArgs(action, payload = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Datos inválidos');
  if (Object.hasOwn(SIMPLE_ACTIONS, action)) return [...SIMPLE_ACTIONS[action]];
  if (action === 'pair_auto') {
    const code = String(payload.code ?? '').trim();
    if (!/^\d{6}$/.test(code)) throw new Error('El código debe tener 6 dígitos');
    return ['connect', '--auto', '--code', code];
  }
  if (action === 'improve_preview' || action === 'improve_apply') {
    const [groups, animations] = planValues(payload);
    const args = ['improve', '--groups', groups, '--animations', animations];
    if (action === 'improve_preview') return [...args, '--dry-run'];
    if (payload.confirmation !== 'MEJORAR') throw new Error('Falta confirmar el plan; no se cambió el teléfono');
    const planId = String(payload.planId ?? '');
    if (!/^[a-f0-9]{64}$/.test(planId)) throw new Error('El plan aprobado no tiene un identificador válido');
    return [...args, '--yes', '--plan-id', planId];
  }
  if (action === 'rollback') {
    if (payload.confirmation !== 'REVERTIR') throw new Error('Confirmación incorrecta; no se cambió el teléfono');
    return ['rollback', '--yes'];
  }
  throw new Error('Acción no permitida');
}

module.exports = { buildArgs };
