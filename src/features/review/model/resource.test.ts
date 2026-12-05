import { describe, expect, it } from 'vitest';
import {
  RESOURCE_DISCARD_REASONS,
  discardReasonLabel,
  formatApprovalDate,
  resourceTypeLabel,
  resourceTypeName,
  reviewStatusLabel,
  stageLabel,
  VERIFICATION_LABELS,
  verificationAction,
  verificationLabel,
  type VerificationResult,
} from './resource';

function verification(overrides: Partial<VerificationResult> = {}): VerificationResult {
  return {
    status: 'current',
    reason: null,
    fingerprint: 'sha256:' + 'a'.repeat(64),
    verifiedVersion: 2,
    evidenceThreshold: 0.6,
    ruleVersion: 1,
    checkedAt: '2026-11-08T15:00:00+00:00',
    retryAvailable: false,
    summary: {},
    ...overrides,
  };
}

describe('estado de revisión', () => {
  it('muestra en español el estado de revisión del recurso', () => {
    expect(reviewStatusLabel('pendiente')).toBe('Pendiente de revisión');
    expect(reviewStatusLabel('aprobado')).toBe('Aprobado');
    expect(reviewStatusLabel('descartado')).toBe('Descartado');
  });
});

describe('estado de verificación', () => {
  it('muestra en español los tres estados técnicos del contrato', () => {
    expect(VERIFICATION_LABELS).toEqual({ current: 'Vigente', insufficient: 'Insuficiente', pending: 'Pendiente' });
    expect(verificationLabel(verification({ status: 'insufficient' }))).toBe('Insuficiente');
  });

  it('un recurso todavía sin verificar se muestra como pendiente de comprobar', () => {
    expect(verificationLabel(null)).toBe('Sin comprobar');
  });

  it('ofrece reintentar solo si la comprobación está pendiente y la copia está completa (REV-C3)', () => {
    expect(verificationAction(verification({ status: 'pending', retryAvailable: true }))).toBe('retry');
  });

  it('sin copia completa no ofrece reintentar: indica regenerar el recurso (REV-C3, REV-C11)', () => {
    expect(verificationAction(verification({ status: 'pending', retryAvailable: false }))).toBe('regenerate');
  });

  it('un respaldo insuficiente se corrige editando el texto o regenerando, no reintentando', () => {
    expect(verificationAction(verification({ status: 'insufficient', reason: 'Sin respaldo.' }))).toBe('edit-or-regenerate');
  });

  it('una verificación vigente o ausente no pide ninguna acción', () => {
    expect(verificationAction(verification())).toBeNull();
    expect(verificationAction(null)).toBeNull();
  });
});

describe('motivos para descartar un recurso', () => {
  it('ofrece solo los motivos que aplican a un recurso, sin «regenerado»', () => {
    expect(RESOURCE_DISCARD_REASONS.map(({ value }) => value)).toEqual(['sin_sentido', 'duplicado', 'fuera_de_unidad', 'otro']);
  });

  it('nombra el motivo guardado, incluido el que pone el servidor al regenerar', () => {
    expect(discardReasonLabel('fuera_de_unidad')).toBe('No corresponde a la unidad');
    expect(discardReasonLabel('regenerado')).toBe('Reemplazado por uno regenerado');
    expect(discardReasonLabel(null)).toBeNull();
  });
});

describe('etiquetas y fecha de aprobación', () => {
  it('traduce etapas y tipos de recurso y respeta desconocidos', () => {
    expect(stageLabel('engage')).toBe('Enganchar');
    expect(stageLabel('evaluate')).toBe('Evaluar');
    expect(stageLabel('custom')).toBe('custom');
    expect(resourceTypeLabel('glosario')).toBe('Glosario');
    expect(resourceTypeLabel('item_opcion_multiple')).toBe('Pregunta de opción múltiple');
    expect(resourceTypeLabel('tipo_nuevo')).toBe('tipo_nuevo');
  });

  it('resuelve el nombre desde el catálogo, luego desde el mapa fijo y como último recurso humaniza el identificador', () => {
    const catalog = [
      { id: 'resumen_ideas_clave', name: 'Resumen de ideas clave' },
      { id: 'audio_detonante', name: 'Cápsula de audio detonante' },
    ];
    expect(resourceTypeName('resumen_ideas_clave', catalog)).toBe('Resumen de ideas clave');
    expect(resourceTypeName('audio_detonante', catalog)).toBe('Cápsula de audio detonante');
    expect(resourceTypeName('glosario')).toBe('Glosario');
    expect(resourceTypeName('item_opcion_multiple', [])).toBe('Pregunta de opción múltiple');
    expect(resourceTypeName('resumen_ideas_clave', [])).toBe('Resumen ideas clave');
    expect(resourceTypeName('tipo_desconocido__extra')).toBe('Tipo desconocido extra');
  });

  it('formatea decidedAt cuando es una fecha válida y devuelve null si falta o es inválida', () => {
    expect(formatApprovalDate('2026-11-25T13:30:00+00:00')).toBeTruthy();
    expect(formatApprovalDate(null)).toBeNull();
    expect(formatApprovalDate('no-es-fecha')).toBeNull();
  });
});
