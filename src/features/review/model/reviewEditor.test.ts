import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../shared/api/httpClient';
import {
  parsePlanWarning,
  parseStaleDocuments,
  type DistractorDecision,
  type Resource,
} from './resource';
import {
  CONFLICT_MESSAGE,
  PLAN_EVIDENCE_STALE_MESSAGE,
  RESET_NOTICE,
  RETRY_NEEDS_SAVE,
  afterApprovalSuccess,
  afterSaveFailure,
  afterRetrySuccess,
  afterSaveSuccess,
  approvalHint,
  canApprove,
  canDiscard,
  canEdit,
  canRetry,
  canRestore,
  canSave,
  distractorProblem,
  editDraft,
  editOption,
  isDirty,
  reloadLatest,
  retryHint,
  startEditing,
  startRequest,
  withStatus,
} from './reviewEditor';
import { reviewBody } from '../api/reviewApi';

function resource(overrides: Partial<Resource> = {}): Resource {
  return {
    id: 'rec-1', unitId: 'unidad-1', outcomeId: null, stage: 'evaluate', type: 'item_opcion_multiple',
    title: 'TCP o UDP', body: '¿Qué protocolo confirma la entrega?', bodyHtml: null, format: 'text', structure: null, media: null,
    options: [
      { id: 'a', text: 'TCP', isCorrect: true, feedback: '', sourceFragmentIds: [], decision: 'pendiente', discardReason: null, edited: false },
      { id: 'b', text: 'UDP', isCorrect: false, feedback: '', sourceFragmentIds: [], decision: 'pendiente', discardReason: null, edited: false },
    ],
    citations: [], status: 'pendiente', edited: false, discardReason: null, createdAt: '2026-11-08T15:00:00+00:00',
    updatedAt: null, decidedAt: null, evidence: [], version: 2, verification: null, approvalBlockers: [],
    ...overrides,
  };
}

describe('edición de un recurso', () => {
  it('editar el texto marca el borrador como editado sin tocar lo guardado', () => {
    const state = editDraft(startEditing(resource()), { body: 'Nuevo enunciado.' });
    expect(state.draft.body).toBe('Nuevo enunciado.');
    expect(state.draft.edited).toBe(true);
    expect(state.saved.body).toBe('¿Qué protocolo confirma la entrega?');
    expect(isDirty(state)).toBe(true);
    expect(isDirty(startEditing(resource()))).toBe(false);
  });

  it('cambiar el texto de una alternativa la marca como editada; cambiar solo la decisión no', () => {
    const decided = editOption(startEditing(resource()), 'b', { decision: 'aceptado' });
    expect(decided.draft.options?.[1]).toMatchObject({ decision: 'aceptado', edited: false });
    const rewritten = editOption(decided, 'b', { text: 'IP' });
    expect(rewritten.draft.options?.[1]).toMatchObject({ text: 'IP', edited: true });
  });

  it('aprobar o descartar cambia el estado del borrador', () => {
    expect(withStatus(resource(), 'aprobado')).toMatchObject({ status: 'aprobado', discardReason: null });
    expect(withStatus(resource(), 'descartado', 'sin_sentido')).toMatchObject({ status: 'descartado', discardReason: 'sin_sentido' });
  });
});

describe('cuándo se ofrece aprobar', () => {
  /** Un ítem con la clave y tres distractores, con las decisiones indicadas. */
  const item = (decisions: DistractorDecision[], overrides: Partial<Resource> = {}) => resource({
    options: [
      resource().options![0],
      ...decisions.map((decision, index) => ({
        id: `d${index}`, text: `Distractor ${index}`, isCorrect: false, feedback: '', sourceFragmentIds: [],
        decision, discardReason: null, edited: false,
      })),
    ],
    ...overrides,
  });

  it('1 aceptado y 2 por decidir: no se ofrece aprobar', () => {
    const state = startEditing(item(['aceptado', 'pendiente', 'pendiente']));
    expect(distractorProblem(state.draft)).toBe('Decide los 2 distractores pendientes para poder aprobar.');
    expect(canApprove(state)).toBe(false);
  });

  it('1 aceptado y 2 descartados: no se ofrece aprobar', () => {
    const state = startEditing(item(['aceptado', 'descartado', 'descartado']));
    expect(distractorProblem(state.draft)).toBe('Acepta al menos 2 distractores para poder aprobar.');
    expect(canApprove(state)).toBe(false);
  });

  it('2 aceptados: se ofrece aprobar', () => {
    const state = startEditing(item(['aceptado', 'aceptado', 'descartado']));
    expect(distractorProblem(state.draft)).toBeNull();
    expect(canApprove(state)).toBe(true);
  });

  it('el aviso junto al botón cambia a medida que el docente decide', () => {
    let state = startEditing(item(['pendiente', 'pendiente', 'pendiente']));
    expect(approvalHint(state)).toBe('Decide los 3 distractores pendientes para poder aprobar.');
    state = editOption(state, 'd0', { decision: 'aceptado' });
    state = editOption(state, 'd1', { decision: 'descartado' });
    expect(approvalHint(state)).toBe('Decide el distractor pendiente para poder aprobar.');
    state = editOption(state, 'd2', { decision: 'descartado' });
    expect(approvalHint(state)).toBe('Acepta al menos 2 distractores para poder aprobar.');
    state = editOption(state, 'd2', { decision: 'aceptado' });
    expect(approvalHint(state)).toBeNull();
    expect(canApprove(state)).toBe(true);
  });

  it('sin cambios, además hace falta que el servidor no informe bloqueos', () => {
    expect(canApprove(startEditing(item(['aceptado', 'aceptado', 'descartado'], { approvalBlockers: ['El respaldo es insuficiente.'] })))).toBe(false);
  });

  it('con cambios sin guardar se puede intentar: el servidor verifica la versión editada antes de aprobar', () => {
    const base = item(['aceptado', 'aceptado', 'descartado'], { approvalBlockers: ['El respaldo es insuficiente.'] });
    expect(canApprove(editDraft(startEditing(base), { body: 'Corregido.' }))).toBe(true);
  });

  it('un recurso sin alternativas no tiene regla de distractores', () => {
    expect(distractorProblem(resource({ options: null }))).toBeNull();
    expect(canApprove(startEditing(resource({ options: null })))).toBe(true);
  });

  it('un recurso aprobado sin cambios no se puede volver a aprobar', () => {
    const state = startEditing(resource({ status: 'aprobado', options: null }));
    expect(canApprove(state)).toBe(false);
    expect(canApprove(editDraft(state, { body: 'Contenido actualizado.' }))).toBe(true);
  });

  it('durante un conflicto de versión no se aprueba', () => {
    const state = afterSaveFailure(startEditing(resource()), new ApiError(409, 'Conflicto.', 'VERSION_CONFLICT'));
    expect(canApprove(state)).toBe(false);
  });
});

describe('resultado de aprobar', () => {
  it('confirma la aprobación cuando el servidor devuelve el recurso aprobado', () => {
    const state = startRequest(startEditing(resource()));
    const approved = resource({ status: 'aprobado', version: 3 });
    expect(afterApprovalSuccess(state, approved)).toMatchObject({
      saved: approved,
      notice: 'Recurso aprobado.',
      pending: false,
    });
  });

  it('conserva el aviso de vuelta a revisión si el servidor devuelve el recurso pendiente', () => {
    const state = startRequest(startEditing(resource({ status: 'aprobado' })));
    const pending = resource({ status: 'pendiente', reviewReset: true });
    expect(afterApprovalSuccess(state, pending).notice).toBe(RESET_NOTICE);
  });
});

describe('resultado de guardar', () => {
  it('al guardar se toma la versión nueva del servidor', () => {
    const state = afterSaveSuccess(editDraft(startEditing(resource()), { title: 'Otro' }), resource({ title: 'Otro', version: 3 }));
    expect(state.saved.version).toBe(3);
    expect(state.draft).toEqual(state.saved);
    expect(state).toMatchObject({ notice: null, error: null, conflict: false });
  });

  it('avisa si un recurso aprobado volvió a revisión por cambiar su contenido (REV-C1)', () => {
    const state = afterSaveSuccess(startEditing(resource({ status: 'aprobado' })), resource({ status: 'pendiente', reviewReset: true }));
    expect(state.notice).toBe(RESET_NOTICE);
  });

  it('un conflicto de versión conserva lo escrito y pide recargar (REV-C14)', () => {
    const edited = editDraft(startEditing(resource()), { body: 'Lo que escribí.' });
    const state = afterSaveFailure(edited, new ApiError(409, 'El recurso cambió en otra pestaña.', 'VERSION_CONFLICT'));
    expect(state.conflict).toBe(true);
    expect(state.error).toBe(CONFLICT_MESSAGE);
    expect(state.draft.body).toBe('Lo que escribí.');
    expect(canSave(state)).toBe(false);
  });

  it('una aprobación bloqueada muestra el motivo del servidor y conserva lo escrito', () => {
    const edited = editDraft(startEditing(resource()), { body: 'Lo que escribí.' });
    const state = afterSaveFailure(edited, new ApiError(409, 'El respaldo es insuficiente: sin respaldo.', 'APPROVAL_BLOCKED'));
    expect(state).toMatchObject({ conflict: false, error: 'El respaldo es insuficiente: sin respaldo.' });
    expect(state.draft.body).toBe('Lo que escribí.');
    expect(canSave(state)).toBe(true);
  });

  it('otro error muestra un mensaje y conserva lo escrito', () => {
    const state = afterSaveFailure(editDraft(startEditing(resource()), { title: 'Otro' }), new Error('red'));
    expect(state.error).toBe('No se pudo conectar con el servidor. Inténtalo de nuevo.');
    expect(state.draft.title).toBe('Otro');
  });

  it('recargar después del conflicto toma la versión vigente y descarta el borrador', () => {
    const conflicted = afterSaveFailure(
      editDraft(startEditing(resource()), { body: 'Lo que escribí.' }),
      new ApiError(409, 'Conflicto.', 'VERSION_CONFLICT'),
    );
    const state = reloadLatest(conflicted, resource({ body: 'Versión de la otra pestaña.', version: 5 }));
    expect(state.draft).toEqual(state.saved);
    expect(state.saved).toMatchObject({ body: 'Versión de la otra pestaña.', version: 5 });
    expect(state).toMatchObject({ conflict: false, error: null });
  });
});

describe('mientras una solicitud está en curso', () => {
  it('no se edita ni se vuelve a guardar o aprobar hasta que responda el servidor', () => {
    const state = startRequest(editDraft(startEditing(resource()), { title: 'Antes de guardar' }));
    expect(state.pending).toBe(true);
    expect(canEdit(state)).toBe(false);
    expect(canSave(state)).toBe(false);
    expect(canApprove({ ...state, draft: { ...state.draft, options: null } })).toBe(false);
  });

  it('lo que se intente escribir durante la solicitud no cambia el borrador', () => {
    const state = startRequest(editDraft(startEditing(resource()), { title: 'Antes de guardar' }));
    expect(editDraft(state, { title: 'Escrito durante el guardado' })).toBe(state);
    expect(editOption(state, 'b', { decision: 'aceptado' })).toBe(state);
  });

  it('al responder, bien o mal, se vuelve a poder editar', () => {
    const pending = startRequest(editDraft(startEditing(resource()), { title: 'Otro' }));
    expect(canEdit(afterSaveSuccess(pending, resource({ title: 'Otro', version: 3 })))).toBe(true);
    expect(canEdit(afterSaveFailure(pending, new Error('red')))).toBe(true);
    expect(canEdit(reloadLatest(pending, resource({ version: 5 })))).toBe(true);
  });
});

describe('texto con formato (bodyHtml)', () => {
  const formatted = () => resource({ bodyHtml: '<p><strong>¿Qué protocolo</strong> confirma la entrega?</p>' });

  it('al cambiar el cuerpo no se envía el HTML viejo, para que el servidor use el cuerpo nuevo', () => {
    const state = editDraft(startEditing(formatted()), { body: 'Nuevo enunciado.' });
    expect(state.draft.bodyHtml).toBeNull();
    expect(reviewBody(state.draft).bodyHtml).toBeNull();
  });

  it('un cambio de texto sin bodyHtml deja draft.bodyHtml === null', () => {
    const state = editDraft(startEditing(formatted()), { body: 'Nuevo enunciado.' });
    expect(state.draft.bodyHtml).toBeNull();
  });

  it('si no cambia el cuerpo, se conserva el formato', () => {
    const state = editDraft(startEditing(formatted()), { title: 'Otro título' });
    expect(reviewBody(state.draft).bodyHtml).toBe('<p><strong>¿Qué protocolo</strong> confirma la entrega?</p>');
  });

  it('si el docente vuelve al texto original, recupera el formato guardado', () => {
    const changed = editDraft(startEditing(formatted()), { body: 'Nuevo enunciado.' });
    const reverted = editDraft(changed, { body: '¿Qué protocolo confirma la entrega?' });
    expect(reverted.draft.bodyHtml).toBe(formatted().bodyHtml);
  });

  it('REV-P1: si el texto plano no cambia pero se envía nuevo bodyHtml, conserva el body guardado y actualiza bodyHtml', () => {
    const initial = formatted();
    const newHtml = '<p><em>¿Qué protocolo</em> confirma la entrega?</p>';
    const state = editDraft(startEditing(initial), {
      body: '¿Qué protocolo confirma la entrega?',
      bodyHtml: newHtml,
    });
    expect(state.draft.body).toBe(initial.body);
    expect(state.draft.bodyHtml).toBe(newHtml);
    expect(isDirty(state)).toBe(true);
  });

  it('REV-P1: si cambia el texto plano junto con nuevo bodyHtml, actualiza ambos', () => {
    const initial = formatted();
    const newText = 'Nuevo texto de pregunta.';
    const newHtml = '<p><strong>Nuevo texto</strong> de pregunta.</p>';
    const state = editDraft(startEditing(initial), {
      body: newText,
      bodyHtml: newHtml,
    });
    expect(state.draft.body).toBe(newText);
    expect(state.draft.bodyHtml).toBe(newHtml);
    expect(isDirty(state)).toBe(true);
  });

  it('F3: conserva el body guardado aunque difiera en espacios colapsados o espacios finales', () => {
    const initial = resource({ body: 'Hola  mundo \n\nfin' });
    const state = editDraft(startEditing(initial), {
      body: 'Hola mundo\n\nfin',
      bodyHtml: '<p><strong>Hola mundo</strong></p><p>fin</p>',
    });
    expect(state.draft.body).toBe(initial.body);
    expect(state.draft.bodyHtml).toBe('<p><strong>Hola mundo</strong></p><p>fin</p>');
  });
});

describe('«Reintentar comprobación» con cambios sin guardar', () => {
  const pending = { status: 'pending', reason: 'No se pudo comprobar.', fingerprint: 'sha256:a', verifiedVersion: 2,
    evidenceThreshold: 0.6, ruleVersion: 1, checkedAt: '2026-11-08T15:00:00+00:00', retryAvailable: true, summary: {} } as const;
  const withPending = () => resource({ options: null, verification: pending });

  it('sin cambios se ofrece el reintento, sin aviso', () => {
    const state = startEditing(withPending());
    expect(canRetry(state)).toBe(true);
    expect(retryHint(state)).toBeNull();
  });

  it('con cambios queda desactivado y avisa que hay que guardar', () => {
    const state = editDraft(startEditing(withPending()), { body: 'Texto nuevo sin guardar.' });
    expect(canRetry(state)).toBe(false);
    expect(retryHint(state)).toBe(RETRY_NEEDS_SAVE);
    expect(RETRY_NEEDS_SAVE).toBe('Guarda los cambios para comprobar el texto nuevo.');
  });

  it('mientras hay una solicitud en curso no se reintenta', () => {
    expect(canRetry(startRequest(startEditing(withPending())))).toBe(false);
  });

  it('si el reintento termina mientras hay cambios, el borrador no se reemplaza', () => {
    const edited = startRequest(editDraft(startEditing(withPending()), { body: 'Texto nuevo sin guardar.' }));
    const checked = withPending();
    checked.verification = { ...pending, status: 'current', reason: null, retryAvailable: false };
    const state = afterRetrySuccess(edited, checked);
    expect(state.draft.body).toBe('Texto nuevo sin guardar.');
    expect(state.saved.verification?.status).toBe('current');
    expect(state.pending).toBe(false);
    expect(isDirty(state)).toBe(true);
  });

  it('sin cambios, el reintento toma el recurso del servidor como al guardar', () => {
    const checked = withPending();
    checked.verification = { ...pending, status: 'current', reason: null, retryAvailable: false };
    const state = afterRetrySuccess(startRequest(startEditing(withPending())), checked);
    expect(state.draft).toEqual(checked);
    expect(isDirty(state)).toBe(false);
  });
});

describe('descartar con motivo', () => {
  it('descartar guarda el estado y el motivo elegido', () => {
    const draft = withStatus(startEditing(resource()).draft, 'descartado', 'fuera_de_unidad');
    expect(draft).toMatchObject({ status: 'descartado', discardReason: 'fuera_de_unidad' });
  });

  it('se ofrece en un recurso pendiente o aprobado, no en uno ya descartado', () => {
    expect(canDiscard(startEditing(resource()))).toBe(true);
    expect(canDiscard(startEditing(resource({ status: 'aprobado' })))).toBe(true);
    expect(canDiscard(startEditing(resource({ status: 'descartado', discardReason: 'otro' })))).toBe(false);
  });

  it('no se ofrece con una solicitud en curso ni durante un conflicto de versión', () => {
    expect(canDiscard(startRequest(startEditing(resource())))).toBe(false);
    const conflicted = afterSaveFailure(startEditing(resource()), new ApiError(409, 'Conflicto.', 'VERSION_CONFLICT'));
    expect(canDiscard(conflicted)).toBe(false);
  });

  it('un recurso descartado puede volver a revisión, sin motivo', () => {
    const discarded = startEditing(resource({ status: 'descartado', discardReason: 'otro' }));
    expect(canRestore(discarded)).toBe(true);
    expect(withStatus(discarded.draft, 'pendiente')).toMatchObject({ status: 'pendiente', discardReason: null });
    expect(canRestore(startEditing(resource()))).toBe(false);
    expect(canRestore(startRequest(discarded))).toBe(false);
  });
});

describe('T014 y F3: validación de modelos y errores de regeneración', () => {
  it('parsePlanWarning acepta los cuatro tipos de aviso y rechaza uno desconocido', () => {
    const overlap = parsePlanWarning({
      kind: 'overlap',
      reason: 'Se cubren conceptos duplicados.',
      developedConcepts: ['TCP', 'UDP'],
      missingOwnConcepts: [],
    });
    expect(overlap).toEqual({
      kind: 'overlap',
      reason: 'Se cubren conceptos duplicados.',
      developedConcepts: ['TCP', 'UDP'],
      missingOwnConcepts: [],
    });

    const missing = parsePlanWarning({
      kind: 'missing_concepts',
      reason: 'Faltan conceptos asignados.',
      developedConcepts: [],
      missingOwnConcepts: ['DNS'],
    });
    expect(missing).toEqual({
      kind: 'missing_concepts',
      reason: 'Faltan conceptos asignados.',
      developedConcepts: [],
      missingOwnConcepts: ['DNS'],
    });

    const misaligned = parsePlanWarning({
      kind: 'outcome_misaligned',
      reason: 'Las oraciones citadas no mencionan el resultado elegido.',
      developedConcepts: [],
      missingOwnConcepts: [],
    });
    expect(misaligned).toMatchObject({ kind: 'outcome_misaligned', reason: 'Las oraciones citadas no mencionan el resultado elegido.' });

    const previous = parsePlanWarning({
      kind: 'previous_unit',
      reason: 'TCP ya se trató en la unidad 1.',
      developedConcepts: ['TCP'],
      missingOwnConcepts: [],
    });
    expect(previous).toEqual({
      kind: 'previous_unit',
      reason: 'TCP ya se trató en la unidad 1.',
      developedConcepts: ['TCP'],
      missingOwnConcepts: [],
    });

    expect(parsePlanWarning({ kind: 'unknown_kind', reason: 'x', developedConcepts: [], missingOwnConcepts: [] })).toBeNull();
    expect(parsePlanWarning({ kind: 'previous_unit', reason: 'x', developedConcepts: [1], missingOwnConcepts: [] })).toBeNull();
    expect(parsePlanWarning(null)).toBeNull();
    expect(parsePlanWarning(undefined)).toBeNull();
    expect(parsePlanWarning({ kind: 'other' })).toBeNull();
    expect(parsePlanWarning({ kind: 'overlap', reason: 123 })).toBeNull();
    expect(parsePlanWarning({ kind: 'overlap', reason: '', developedConcepts: [1] })).toBeNull();
  });

  it('parseStaleDocuments valida documentos y fragmentos faltantes', () => {
    const valid = parseStaleDocuments([
      { documentId: 'doc-1', documentName: 'Apuntes.pdf', missingFragmentIds: ['f1', 'f2'] },
      { documentId: 'doc-2', documentName: 'Guia.pdf', missingFragmentIds: ['f3'] },
    ]);
    expect(valid).toHaveLength(2);
    expect(valid?.[0]).toEqual({
      documentId: 'doc-1',
      documentName: 'Apuntes.pdf',
      missingFragmentIds: ['f1', 'f2'],
    });

    expect(parseStaleDocuments(null)).toBeNull();
    expect(parseStaleDocuments([])).toBeNull();
    expect(parseStaleDocuments('invalido')).toBeNull();
    expect(parseStaleDocuments([{ documentId: 'doc-1' }])).toBeNull();
    expect(parseStaleDocuments([{ documentId: 'doc-1', documentName: 'Doc', missingFragmentIds: [] }])).toBeNull();
  });

  it('afterSaveFailure con PLAN_EVIDENCE_STALE guarda mensaje y documentos desactualizados', () => {
    const errorWithDetails = new ApiError(409, 'Error base', 'PLAN_EVIDENCE_STALE', [
      { documentId: 'doc-1', documentName: 'Redes.pdf', missingFragmentIds: ['f1', 'f2', 'f3'] },
      { documentId: 'doc-2', documentName: 'Sistemas.pdf', missingFragmentIds: ['f4'] },
    ]);
    const state = afterSaveFailure(startEditing(resource()), errorWithDetails);
    expect(state.error).toBe(PLAN_EVIDENCE_STALE_MESSAGE);
    expect(state.staleDocuments).toEqual([
      { documentId: 'doc-1', documentName: 'Redes.pdf', missingFragmentIds: ['f1', 'f2', 'f3'] },
      { documentId: 'doc-2', documentName: 'Sistemas.pdf', missingFragmentIds: ['f4'] },
    ]);
    expect(state.conflict).toBe(false);
    expect(state.pending).toBe(false);
    expect(canEdit(state)).toBe(true);
  });

  it('afterSaveFailure con PLAN_EVIDENCE_STALE y details inválido deja staleDocuments en null', () => {
    const errorWithoutDetails = new ApiError(409, 'Error base', 'PLAN_EVIDENCE_STALE', null);
    const state = afterSaveFailure(startEditing(resource()), errorWithoutDetails);
    expect(state.error).toBe(PLAN_EVIDENCE_STALE_MESSAGE);
    expect(state.staleDocuments).toBeNull();
  });

  it('afterSaveFailure con otro error de API conserva el mensaje original y staleDocuments null', () => {
    const error502 = new ApiError(502, 'Generación no pudo completar el recurso.', 'REGENERATION_FAILED');
    const state = afterSaveFailure(startEditing(resource()), error502);
    expect(state.error).toBe('Generación no pudo completar el recurso.');
    expect(state.staleDocuments).toBeNull();
  });
});
