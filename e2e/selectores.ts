/**
 * Selectores y datos del recorrido completo (full-journey.spec.ts).
 *
 * Los textos salen del código del frontend (src/features/...), no de una
 * suposición: son las etiquetas y botones que ve el docente. Si la interfaz
 * cambia un texto, se corrige aquí y el script no se toca.
 */
import path from "node:path";

export const RUTAS = {
  registro: "/registro",
  login: "/login",
  cursos: "/courses",
  descargas: "/downloads",
};

export const SEL = {
  // --- Registro e inicio de sesión (features/auth/pages/AuthPage.tsx) ---
  registroNombre: "Nombre y apellido",
  registroEmail: "Correo electrónico",
  registroPassword: "Contraseña", // se usa con { exact: true }
  registroConfirmacion: "Repite la contraseña",
  registroEnviar: "Crear cuenta",
  loginEmail: "Correo electrónico",
  loginPassword: "Contraseña",
  loginEnviar: "Iniciar sesión",
  misCursos: "Mis cursos",
  cerrarSesion: ".sidebar__logout", // app/TeacherWorkspace.tsx

  // --- Cursos y unidades (features/courses) ---
  nuevoCurso: "Nuevo curso",
  cursoCodigo: "Código", // con { exact: true }
  cursoNombre: "Nombre del curso",
  cursoPeriodo: "Periodo",
  unidadTitulo: "Título de la unidad",
  anadirResultado: "Añadir resultado",
  resultadoCodigo: "Código del resultado 1 (opcional)",
  resultadoTexto: "Resultado de aprendizaje 1",
  guardarCurso: "Guardar curso",
  entrarCurso: "Entrar al curso",
  abrirUnidad: "Abrir unidad",
  navUnidad: "Secciones de la unidad",

  // --- Pestañas de la unidad (features/units/pages/UnitLayout.tsx) ---
  tabMaterial: "Material",
  tabGeneracion: "Generación",
  tabRevision: "Revisión",
  tabExportacion: "Exportación",

  // --- Material (features/materials) ---
  inputArchivo: "#material-file-input",
  consentimiento: "Autorizo el procesamiento de este material para la generación de recursos.",
  subirMaterial: "Subir material",
  procesar: "Procesar",
  estadoProcesado: "procesado",
  terminosBusqueda: "Términos de búsqueda",
  buscarEvidencias: "Buscar evidencias",
  importarFuenteAbierta: "Importar de fuente abierta",
  temaFuenteAbierta: "Tema o concepto",
  importar: "Importar",

  // --- Generación y plan (features/generation) ---
  modoIndividual: /Recurso individual/,
  modoSecuencia: /Secuencia de recursos/,
  grupoExplicar: "Explicar",
  tipoGlosario: "Glosario",
  grupoEvaluar: "Evaluar",
  tipoOpcionMultiple: "Preguntas de opción múltiple",
  planificar: "Planificar",
  vistaPrevia: "Revisa lo que vas a planificar",
  confirmarPlan: "Confirmar y planificar",
  planTitulo: "Plan de generación",
  planProposito: "Propósito",
  planGuardar: "Guardar cambios",
  planAprobar: "Aprobar plan",
  volverFormulario: "Volver al formulario",
  generar: "Generar",
  irRevision: "Ir a Revisión",

  // --- Revisión (features/review) ---
  seccionPendientes: "Pendientes de revisión",
  resumenEstados: "Resumen de recursos por estado",
  decisionDistractor: "Decisión sobre el distractor",
  tarjetaRecurso: "article.resource-card",
  respuestaCorrecta: "Texto de la respuesta correcta",
  aprobar: "Aprobar",
  descartar: "Descartar",

  // --- Exportación (features/export) ---
  descargarMoodle: "Descargar .xml",
  descargarScorm: "Descargar .zip",
  descargarDocumento: "Descargar .html",
  misDescargas: "Mis descargas",
};

/**
 * Datos de prueba.
 *
 * RUN_ID distingue cada corrida: las cuentas quedan guardadas en la base, así
 * que dos corridas no pueden registrar el mismo correo. Por defecto es la fecha
 * y hora (aaaammddhhmm). Para repetir una corrida exacta, fíjalo:
 *   $env:RUN_ID="202612171800"
 */
const RUN = process.env.RUN_ID ?? new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
const BACKEND = process.env.BACKEND_REPO_DIR ?? path.resolve("..", "Plataforma_Docente_backend");

export const DATOS = {
  runId: RUN,
  email: `docente.${RUN}@plataformadocente.test`,
  // Correo aparte para provocar el bloqueo por intentos (5 fallos → 429).
  // El bloqueo es por correo + IP, así que la cuenta real queda libre.
  emailBloqueo: `bloqueo.${RUN}@plataformadocente.test`,
  emailInvalido: "docente-sin-arroba",
  password: "Pl4taforma!Docente",
  passwordIncorrecta: "contrasena-que-no-es",
  nombre: "Docente de prueba",

  curso: { codigo: "RED-101", nombre: "Redes de computadoras", periodo: "2026-II" },
  unidad: {
    titulo: "Capa de transporte",
    resultadoCodigo: "RA1",
    resultado: "Explica el funcionamiento de TCP y UDP",
  },

  // Material del corpus de evaluación, versionado en el repositorio del backend.
  materialValido: path.join(BACKEND, "backend", "evaluation", "corpus_t067", "protocolos_tcp_udp.pdf"),

  temaCubierto: "diferencias entre TCP y UDP",
  temaNoCubierto: "llaves primarias en bases de datos relacionales",
  temaFuenteAbierta: "Protocolo de control de transmisión",
};
