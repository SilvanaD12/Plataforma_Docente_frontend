/**
 * Selectores del recorrido completo.
 *
 * AJUSTAR ESTE ARCHIVO ANTES DE CORRER. Es el único que depende de cómo está
 * escrito el frontend hoy. El resto del script no se toca.
 *
 * Para cada entrada, si el componente ya tiene data-testid usa ese; si no,
 * deja el texto visible. Playwright acepta los dos.
 */

export const RUTAS = {
  registro: "/registro",
  login: "/login",
  cursos: "/cursos",
  unidad: (cursoId: string, unidadId: string) =>
    `/cursos/${cursoId}/unidades/${unidadId}`,
  descargas: "/descargas",
};

export const SEL = {
  // --- Registro e inicio de sesión ---
  registroNombre: "Nombre",
  registroEmail: "Correo",
  registroPassword: "Contraseña",
  registroEnviar: "Crear cuenta",

  loginEmail: "Correo",
  loginPassword: "Contraseña",
  loginEnviar: "Iniciar sesión",

  // --- Cursos y unidades ---
  nuevoCurso: "Nuevo curso",
  cursoCodigo: "Código",
  cursoNombre: "Nombre del curso",
  guardarCurso: "Guardar curso",
  nuevaUnidad: "Añadir unidad",
  unidadTitulo: "Título de la unidad",
  resultadoAprendizaje: "Resultado de aprendizaje",

  // --- Pestañas de la unidad ---
  tabResumen: "Resumen",
  tabMaterial: "Material",
  tabGeneracion: "Generación",
  tabRevision: "Revisión",
  tabExportacion: "Exportación",

  // --- Material ---
  inputArchivo: 'input[type="file"]',
  confirmarDerechos: "Confirmo que tengo derecho de uso",
  subirMaterial: "Subir material",
  estadoListo: "Procesado",   // la interfaz muestra "Procesado", no "Listo para generar"
  buscarTema: "Buscar el tema",

  // --- Plan de generación ---
  planificar: "Planificar",
  planTipoRecurso: "Tipo de recurso",
  planCantidad: "Cantidad",
  planConfirmar: "Confirmar plan",
  planEditarProposito: "Propósito",
  planGuardar: "Guardar cambios",
  planAprobar: "Aprobar plan",
  generar: "Generar",

  // --- Revisión ---
  seccionPendientes: "Pendientes de revisión",
  seccionAprobados: "Aprobados",
  seccionDescartados: "Descartados",
  aceptarRecurso: "Aceptar",
  descartarRecurso: "Descartar",

  // --- Exportación ---
  exportarMoodle: "Moodle XML",
  exportarScorm: "SCORM",
  exportarHtml: "HTML",
  historial: "Historial de descargas",
};

/**
 * Datos de prueba. Fijos a propósito: el profesor reejecuta y compara, así que
 * dos corridas tienen que producir el mismo recorrido.
 *
 * RUN_ID solo cambia el correo para no chocar con la cuenta de la corrida
 * anterior. Déjalo fijo si limpias la base entre corridas.
 */
export const DATOS = {
  runId: process.env.RUN_ID ?? "e2e01",
  get email() {
    return `docente.${this.runId}@plataformadocente.test`;
  },
  emailInvalido: "docente-sin-arroba",
  password: "Pl4taforma!Docente",
  passwordIncorrecta: "contrasena-que-no-es",
  nombre: "Docente de prueba",

  curso: { codigo: "RED-101", nombre: "Redes de computadoras" },
  unidad: { titulo: "Capa de transporte", resultado: "Explica el funcionamiento de TCP y UDP" },

  // El material y el tema salen del corpus de evaluación, que ya está versionado.
  materialValido: "backend/evaluation/corpus_t067/protocolos_tcp_udp.pdf",
  materialTipoNoPermitido: "e2e/fixtures/imagen.jpg",
  materialGrande: "e2e/fixtures/mayor-de-25mb.pdf",

  temaCubierto: "diferencias entre TCP y UDP",
  temaNoCubierto: "llaves primarias en bases de datos relacionales",
};
