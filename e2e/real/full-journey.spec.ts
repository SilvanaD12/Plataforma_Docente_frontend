/**
 * Recorrido completo del docente, con errores provocados a propósito.
 *
 * Una sola corrida produce:
 *   - el video del end-to-end (playwright.config: video 'on' en real-backend);
 *   - las 31 capturas numeradas del documento de caja negra;
 *   - docs/evidence/e2e/full-journey/capturas/indice.csv (fecha, commit, respuesta HTTP, nota);
 *   - docs/evidence/e2e/full-journey/descargas/ (los archivos exportados);
 *   - docs/evidence/e2e/full-journey/pasos-no-alcanzados.md (lo que no se pudo provocar, y por qué).
 *
 * Correr contra el BACKEND REAL (arrancado con backend/arrancar-backend.ps1):
 *   npx playwright test e2e/real/full-journey.spec.ts --project=real-backend --workers=1
 *
 * Los casos de error que la interfaz no deja alcanzar NO detienen la corrida:
 * se capturan igual, con una nota amarilla que lo dice, y quedan listados en
 * pasos-no-alcanzados.md. El camino principal (registro → curso → material →
 * plan → generación → revisión → exportación) sí detiene la prueba si falla.
 *
 * La numeración es la del catálogo docs/evidence/README-capturas.md; algunas
 * se toman fuera de orden (se explica en cada una), el número no cambia.
 */

import { test, expect, Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { SEL, RUTAS, DATOS } from "../selectores";
import { observarApi, captura, CARPETA_CAPTURAS, Respuesta } from "../utils/evidencia";

const DESCARGAS = "docs/evidence/e2e/full-journey/descargas";
const PENDIENTES = "docs/evidence/e2e/full-journey/pasos-no-alcanzados.md";

function esperarRespuesta(page: Page, ruta: RegExp, metodo: string, timeout = 120_000) {
  return page.waitForResponse(
    (r) => ruta.test(new URL(r.url()).pathname) && r.request().method() === metodo,
    { timeout },
  );
}

async function textoAlerta(page: Page): Promise<string> {
  const alerta = page.getByRole("alert").first();
  return (await alerta.isVisible().catch(() => false)) ? (await alerta.innerText()).trim() : "";
}

test.describe.configure({ mode: "serial" });
// Ninguna acción espera indefinidamente: si un elemento no aparece en 30 s, la prueba lo dice.
test.use({ actionTimeout: 30_000, navigationTimeout: 60_000, locale: "es-PE", timezoneId: "America/Lima" });

test("recorrido completo del docente con casos de error", async ({ page }, info) => {
  test.setTimeout(25 * 60 * 1000);

  // Cada corrida empieza con carpetas limpias: las capturas y el índice son de esta corrida.
  for (const carpeta of [CARPETA_CAPTURAS, DESCARGAS]) {
    fs.rmSync(carpeta, { recursive: true, force: true });
    fs.mkdirSync(carpeta, { recursive: true });
  }
  fs.writeFileSync(
    PENDIENTES,
    `# Pasos no alcanzados en la corrida ${DATOS.runId}\n\n` +
      "Casos que la interfaz no dejó provocar. Se documentan con la prueba de backend indicada.\n\n",
  );
  expect(
    fs.existsSync(DATOS.materialValido),
    `No encuentro el material ${DATOS.materialValido}. Define $env:BACKEND_REPO_DIR con la carpeta Plataforma_Docente_backend.`,
  ).toBe(true);

  // Errores del navegador (si la app se rompe, aquí queda el porqué).
  const CONSOLA = "docs/evidence/e2e/full-journey/consola-navegador.log";
  fs.writeFileSync(CONSOLA, "");
  page.on("pageerror", (e) => fs.appendFileSync(CONSOLA, `[pageerror] ${page.url()} :: ${e.message}\n`));
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") fs.appendFileSync(CONSOLA, `[${m.type()}] ${page.url()} :: ${m.text()}\n`);
  });

  const api = observarApi(page);
  const foto = (n: number, slug: string, nota?: string) => captura(page, n, slug, info, api.ultima(), nota);
  const fotoCon = (n: number, slug: string, r: Respuesta | null, nota?: string) =>
    captura(page, n, slug, info, r, nota);
  const pendiente = (n: number, slug: string, texto: string) =>
    fs.appendFileSync(PENDIENTES, `- **${String(n).padStart(2, "0")}-${slug}**: ${texto}\n`);

  /** Paso que puede no alcanzarse desde la interfaz: captura igual y lo deja anotado. */
  async function intentar(n: number, slug: string, motivo: string, paso: () => Promise<string | void>) {
    try {
      const nota = await paso();
      await foto(n, slug, nota || undefined);
    } catch (e) {
      const msg = (e instanceof Error ? e.message : String(e)).split("\n")[0].slice(0, 180);
      pendiente(n, slug, `${motivo} (detalle técnico: ${msg})`);
      await foto(n, slug, `NO SE PUDO PROVOCAR EN ESTA CORRIDA. ${motivo}`).catch(() => undefined);
    }
  }

  // Último plan que devolvió la API (id y versión), para el caso de versión vieja.
  const planActual: { id?: string; version?: number } = {};
  page.on("response", async (r) => {
    if (!/\/api\/v1\/generation-plans/.test(r.url()) || r.request().method() === "GET" || !r.ok()) return;
    try {
      const j = await r.json();
      if (j?.id && typeof j.version === "number") {
        planActual.id = j.id;
        planActual.version = j.version;
      }
    } catch {
      /* sin cuerpo */
    }
  });

  // ================================================================
  // ESCENARIO 1 — Registro de cuenta docente
  // Partición de equivalencia sobre correo y contraseña.
  // ================================================================
  await page.goto(RUTAS.registro);

  // 01 · campos vacíos: el navegador bloquea el envío (atributo required).
  await page.getByRole("button", { name: SEL.registroEnviar, exact: true }).click();
  const msgVacio = await page.getByLabel(SEL.registroNombre).evaluate((el) => (el as HTMLInputElement).validationMessage);
  await foto(1, "registro-campos-vacios", `El navegador bloquea el envío, no llega a la API. Mensaje: «${msgVacio}»`);

  // 02 · correo sin arroba ni dominio (type="email").
  await page.getByLabel(SEL.registroNombre).fill(DATOS.nombre);
  await page.getByLabel(SEL.registroEmail).fill(DATOS.emailInvalido);
  await page.getByLabel(SEL.registroPassword, { exact: true }).fill(DATOS.password);
  await page.getByLabel(SEL.registroConfirmacion).fill(DATOS.password);
  await page.getByRole("button", { name: SEL.registroEnviar, exact: true }).click();
  const msgCorreo = await page.getByLabel(SEL.registroEmail).evaluate((el) => (el as HTMLInputElement).validationMessage);
  await foto(2, "registro-correo-invalido", `Validación del correo en el navegador: «${msgCorreo}»`);

  // 04 · registro correcto (antes que la 03, que necesita la cuenta creada).
  await page.getByLabel(SEL.registroEmail).fill(DATOS.email);
  const alta = esperarRespuesta(page, /^\/api\/v1\/accounts$/, "POST");
  await page.getByRole("button", { name: SEL.registroEnviar, exact: true }).click();
  expect((await alta).status()).toBe(201);
  await expect(page.getByRole("heading", { level: 1, name: SEL.misCursos })).toBeVisible();
  await foto(4, "registro-correcto", `Cuenta creada: ${DATOS.email}`);

  // 03 · correo ya registrado → 409 DUPLICATE_RECORD.
  await page.locator(SEL.cerrarSesion).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto(RUTAS.registro);
  await page.getByLabel(SEL.registroNombre).fill(DATOS.nombre);
  await page.getByLabel(SEL.registroEmail).fill(DATOS.email);
  await page.getByLabel(SEL.registroPassword, { exact: true }).fill(DATOS.password);
  await page.getByLabel(SEL.registroConfirmacion).fill(DATOS.password);
  const duplicado = esperarRespuesta(page, /^\/api\/v1\/accounts$/, "POST");
  await page.getByRole("button", { name: SEL.registroEnviar, exact: true }).click();
  const rDuplicado = await duplicado;
  expect(rDuplicado.status()).toBe(409);
  const codigoDuplicado = (await rDuplicado.json().catch(() => ({})))?.error?.code ?? "";
  await expect(page.getByRole("alert")).toBeVisible();
  await foto(
    3,
    "registro-correo-duplicado",
    `El registro responde 409 ${codigoDuplicado}: así revela que el correo ya existe, mientras el inicio de sesión no lo revela. Declarado en «Errores». Alerta: «${await textoAlerta(page)}»`,
  );

  // ================================================================
  // ESCENARIO 2 — Inicio de sesión y bloqueo por intentos
  // Tabla de decisión: correo registrado/no × contraseña correcta/no.
  // ================================================================
  await page.goto(RUTAS.login);

  // 05 · contraseña incorrecta → 401.
  await page.getByLabel(SEL.loginEmail).fill(DATOS.email);
  await page.getByLabel(SEL.loginPassword, { exact: true }).fill(DATOS.passwordIncorrecta);
  const fallo = esperarRespuesta(page, /^\/api\/v1\/sessions$/, "POST");
  await page.getByRole("button", { name: SEL.loginEnviar, exact: true }).click();
  expect((await fallo).status()).toBe(401);
  await expect(page.getByRole("alert")).toBeVisible();
  await foto(5, "login-password-incorrecta", `Alerta mostrada: «${await textoAlerta(page)}»`);

  // 06 · bloqueo: 5 fallos en 15 min → el 6.º intento responde 429.
  // Se usa otro correo: el bloqueo es por correo + IP y así la cuenta real queda libre.
  await page.getByLabel(SEL.loginEmail).fill(DATOS.emailBloqueo);
  let ultimoEstado = 0;
  for (let intento = 1; intento <= 7 && ultimoEstado !== 429; intento++) {
    const r = esperarRespuesta(page, /^\/api\/v1\/sessions$/, "POST");
    await page.getByRole("button", { name: SEL.loginEnviar, exact: true }).click();
    ultimoEstado = (await r).status();
  }
  expect(ultimoEstado).toBe(429);
  await foto(6, "login-429-bloqueo", `Bloqueo tras 5 intentos fallidos con ${DATOS.emailBloqueo}. Alerta: «${await textoAlerta(page)}»`);

  // 07 · ruta protegida sin sesión.
  await page.goto(RUTAS.descargas);
  await expect(page).toHaveURL(/\/login/);
  const sinToken = await page.request.get("/api/v1/courses");
  await fotoCon(
    7,
    "ruta-protegida-401",
    { metodo: "GET", ruta: "/api/v1/courses", estado: sinToken.status() },
    "Sin sesión: /downloads redirige a /login y la API responde 401 a una consulta sin token.",
  );
  expect(sinToken.status()).toBe(401);

  // 08 · inicio correcto.
  await page.getByLabel(SEL.loginEmail).fill(DATOS.email);
  await page.getByLabel(SEL.loginPassword, { exact: true }).fill(DATOS.password);
  const entrada = esperarRespuesta(page, /^\/api\/v1\/sessions$/, "POST");
  await page.getByRole("button", { name: SEL.loginEnviar, exact: true }).click();
  const rEntrada = await entrada;
  expect(rEntrada.status()).toBe(200);
  const token: string = (await rEntrada.json()).token;
  await expect(page.getByRole("heading", { level: 1, name: SEL.misCursos })).toBeVisible();
  await foto(8, "login-correcto", `Sesión iniciada como ${DATOS.email}`);

  // --- Curso con una unidad y un resultado de aprendizaje ---
  await page.getByRole("link", { name: SEL.nuevoCurso }).click();
  await page.getByLabel(SEL.cursoCodigo, { exact: true }).fill(DATOS.curso.codigo);
  await page.getByLabel(SEL.cursoNombre).fill(DATOS.curso.nombre);
  await page.getByLabel(SEL.cursoPeriodo).fill(DATOS.curso.periodo);
  await page.getByLabel(SEL.unidadTitulo).fill(DATOS.unidad.titulo);
  await page.getByRole("button", { name: SEL.anadirResultado, exact: true }).click();
  await page.getByLabel(SEL.resultadoCodigo, { exact: true }).fill(DATOS.unidad.resultadoCodigo);
  await page.getByLabel(SEL.resultadoTexto, { exact: true }).fill(DATOS.unidad.resultado);
  const curso = esperarRespuesta(page, /^\/api\/v1\/courses$/, "POST");
  await page.getByRole("button", { name: SEL.guardarCurso }).click();
  expect((await curso).status()).toBe(201);
  await page.goto(RUTAS.cursos);
  await page.getByRole("link", { name: SEL.entrarCurso }).click();
  await page.getByRole("link", { name: SEL.abrirUnidad }).click();
  await expect(page.getByRole("heading", { level: 1, name: DATOS.unidad.titulo })).toBeVisible();
  const urlUnidad = page.url().replace(/\/$/, "");
  await expect(page.getByRole("navigation", { name: SEL.navUnidad })).toBeVisible();

  /**
   * Abre una sección de la unidad por su URL y espera su encabezado. Si la
   * página queda en blanco (Vite recargando dependencias o un error de la app),
   * recarga una vez; el porqué queda en consola-navegador.log.
   */
  const ENCABEZADO: Record<string, RegExp> = {
    material: /Material y Evidencia/,
    generation: /Nueva generación|Plan de generación|Generación individual|Secuencia de recursos/,
    review: /^Revisión$/,
    export: /^Exportación$/,
  };
  async function irA(seccion: "material" | "generation" | "review" | "export") {
    for (let intento = 1; intento <= 2; intento++) {
      await page.goto(`${urlUnidad}/${seccion}`);
      const ok = await page
        .getByRole("heading", { name: ENCABEZADO[seccion] })
        .first()
        .waitFor({ state: "visible", timeout: 30_000 })
        .then(() => true)
        .catch(() => false);
      if (ok) return;
      fs.appendFileSync(CONSOLA, `[irA] ${seccion}: sin encabezado en el intento ${intento}\n`);
    }
    throw new Error(`La sección «${seccion}» no cargó (ver consola-navegador.log)`);
  }

  // ================================================================
  // ESCENARIO 4 (primera parte) — unidad sin material procesado
  // ================================================================
  await intentar(13, "sin-material-procesado", "La pestaña Generación no mostró un aviso de material sin procesar", async () => {
    await irA("generation");
    return "Unidad sin material procesado: no hay evidencia que citar todavía.";
  });

  // ================================================================
  // ESCENARIO 3 — Carga de material
  // Partición de equivalencia sobre tipo y tamaño de archivo.
  // ================================================================
  await irA("material");
  const archivo = page.locator(SEL.inputArchivo);

  // 09 · tipo no permitido.
  await archivo.setInputFiles({
    name: "imagen.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]),
  });
  await expect(page.getByRole("alert").filter({ hasText: "Formato no admitido" })).toBeVisible();
  await fotoCon(9, "tipo-no-permitido", null, `Validación en el navegador, el archivo no se envía a la API. Alerta: «${await textoAlerta(page)}»`);

  // 10 · más de 25 MB.
  await archivo.setInputFiles({
    name: "mayor-de-25mb.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.alloc(26 * 1024 * 1024, 0x20),
  });
  await expect(page.getByRole("alert").filter({ hasText: "25 MB" })).toBeVisible();
  await fotoCon(
    10,
    "archivo-25mb-413",
    null,
    "El navegador lo rechaza antes de enviarlo. Si llega a la API, responde 413 (PayloadSizeLimitMiddleware, prueba QA-16).",
  );

  // 11 · sin autorizar el uso del material.
  await archivo.setInputFiles(DATOS.materialValido);
  await page.getByRole("checkbox", { name: new RegExp(DATOS.unidad.resultado) }).check();
  await page.getByRole("checkbox", { name: SEL.consentimiento }).uncheck();
  await page.getByRole("button", { name: SEL.subirMaterial }).click();
  await expect(page.getByRole("alert").filter({ hasText: "autorizar" })).toBeVisible();
  await fotoCon(11, "sin-confirmar-derechos", null, `Casilla de autorización desmarcada. Alerta: «${await textoAlerta(page)}»`);

  // 12 · PDF válido subido y procesado.
  await page.getByRole("checkbox", { name: SEL.consentimiento }).check();
  await page.getByRole("button", { name: SEL.subirMaterial }).click();
  await page.getByRole("button", { name: SEL.procesar, exact: true }).click({ timeout: 60_000 });
  await expect(page.getByText(SEL.estadoProcesado, { exact: true })).toBeVisible({ timeout: 180_000 });
  await foto(12, "material-procesado", "protocolos_tcp_udp.pdf (corpus de evaluación) subido y procesado.");

  // ================================================================
  // ESCENARIO 4 — Búsqueda de evidencia
  // ================================================================
  await intentar(14, "evidencia-recuperada", "La búsqueda de evidencia no devolvió resultados", async () => {
    await page.getByLabel(SEL.terminosBusqueda).fill(DATOS.temaCubierto);
    await page.getByRole("button", { name: SEL.buscarEvidencias }).click();
    await expect(page.getByText(/Resultados encontrados/)).toBeVisible({ timeout: 60_000 });
    return `Búsqueda «${DATOS.temaCubierto}»: fragmentos con su ubicación y el modo de recuperación (híbrido RRF o léxico BM25).`;
  });

  // ================================================================
  // ESCENARIO 5 — Plan de generación
  // Tabla de decisión: cobertura del tema × validez de la entrada.
  // ================================================================
  await irA("generation");

  const elegirOpcionMultiple = async () => {
    await page.getByRole("radio", { name: SEL.modoIndividual }).check();
    await page
      .locator("summary")
      .filter({ hasText: SEL.grupoEvaluar })
      .first()
      .evaluate((s) => {
        const d = s.parentElement as HTMLDetailsElement | null;
        if (d && !d.open) d.open = true;
      });
    await page.getByRole("radio", { name: SEL.tipoOpcionMultiple }).check();
  };

  // 16 · tema que el material no cubre.
  await intentar(16, "tema-no-cubierto", "No se pudo pedir un plan sobre un tema que el material no cubre", async () => {
    await elegirOpcionMultiple();
    await page.locator('textarea[name="instructions"]').fill(`Tema: ${DATOS.temaNoCubierto}`);
    await page.getByRole("button", { name: SEL.planificar, exact: true }).click();
    const pedido = esperarRespuesta(page, /^\/api\/v1\/generation-plans$/, "POST");
    await page.getByRole("button", { name: SEL.confirmarPlan }).click();
    const r = await pedido;
    await page.waitForTimeout(1500);
    const nota =
      r.status() >= 400
        ? `Tema fuera del material: la API rechaza el plan (${r.status()}). «${await textoAlerta(page)}»`
        : `La API aceptó el plan (${r.status()}): las instrucciones no bastan para que falte evidencia, porque la unidad sí tiene material. El 422 INSUFFICIENT_EVIDENCE se cubre con la prueba de backend CP-PLAN.`;
    if (r.status() < 400) pendiente(16, "tema-no-cubierto", "La API aceptó el plan; el 422 INSUFFICIENT_EVIDENCE se documenta con la prueba de backend.");
    return nota;
  });
  // Deja el formulario limpio para el plan real.
  if (await page.getByRole("button", { name: SEL.volverFormulario }).isVisible().catch(() => false)) {
    await page.getByRole("button", { name: SEL.volverFormulario }).click();
  }
  if (await page.getByRole("button", { name: "Volver a editar" }).isVisible().catch(() => false)) {
    await page.getByRole("button", { name: "Volver a editar" }).click();
  }

  // 17 · tipo fuera de la modalidad: la interfaz no deja elegirlo.
  {
    const opciones = await page.locator('select[name="modality"] option').allInnerTexts();
    pendiente(17, "tipo-fuera-modalidad", "La interfaz solo ofrece tipos compatibles con la modalidad; el 422 RESOURCE_TYPE_NOT_IN_MODALITY se cubre con la prueba de backend CP-GEN-06.");
    await fotoCon(
      17,
      "tipo-fuera-modalidad",
      null,
      `La interfaz filtra los tipos por modalidad (${opciones.join(", ")}): un tipo fuera de modalidad no se puede elegir. El 422 RESOURCE_TYPE_NOT_IN_MODALITY se cubre con CP-GEN-06.`,
    );
  }

  // 18 · vista previa de planificación (secuencia: glosario + pregunta de opción múltiple).
  await irA("generation");
  // Si el paso 16 dejó un plan en borrador, la página lo reabre: se vuelve al formulario.
  if (await page.getByRole("button", { name: SEL.volverFormulario }).isVisible().catch(() => false)) {
    await page.getByRole("button", { name: SEL.volverFormulario }).click();
  }
  // Dos tipos distintos (un glosario y una pregunta de opción múltiple): con dos
  // preguntas del mismo tipo, la segunda se rechaza por repetida y no queda nada
  // que descartar en Revisión.
  await page.getByRole("radio", { name: SEL.modoSecuencia }).check();
  for (const grupo of [SEL.grupoExplicar, SEL.grupoEvaluar]) {
    await page
      .locator("summary")
      .filter({ hasText: grupo })
      .first()
      .evaluate((el) => {
        const d = el.parentElement as HTMLDetailsElement | null;
        if (d && !d.open) d.open = true;
      });
  }
  await page
    .getByRole("checkbox", { name: SEL.tipoGlosario, exact: true })
    .check({ timeout: 10_000 })
    .catch(() => pendiente(18, "plan-vista-previa", "No se encontró el tipo «Glosario»: el plan lleva solo la pregunta de opción múltiple."));
  await page.getByRole("checkbox", { name: SEL.tipoOpcionMultiple, exact: true }).check();
  await page.locator('textarea[name="instructions"]').fill("");
  await page.locator('select[name="quantity"]').selectOption("1");
  await page.getByRole("button", { name: SEL.planificar, exact: true }).click();
  await expect(page.getByRole("heading", { name: SEL.vistaPrevia })).toBeVisible();
  await foto(18, "plan-vista-previa", "Vista previa antes de crear el plan: secuencia con un glosario y una pregunta de opción múltiple.");

  // 19 · plan en borrador, editado y guardado.
  const creacion = esperarRespuesta(page, /^\/api\/v1\/generation-plans$/, "POST");
  await page.getByRole("button", { name: SEL.confirmarPlan }).click();
  expect((await creacion).status()).toBe(201);
  await expect(page.getByRole("heading", { name: SEL.planTitulo })).toBeVisible({ timeout: 60_000 });
  await intentar(19, "plan-borrador-editado", "No se pudo editar y guardar el propósito del plan", async () => {
    await page.getByLabel(SEL.planProposito).first().fill("Comparar TCP y UDP a partir de la evidencia del material");
    const guardado = page.waitForResponse(
      (r) => /^\/api\/v1\/generation-plans\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() !== "GET",
      { timeout: 60_000 },
    );
    await page.getByRole("button", { name: SEL.planGuardar, exact: true }).click();
    const rGuardado = await guardado;
    await expect(page.getByText("Guardando…")).toBeHidden({ timeout: 30_000 });
    const version = (await rGuardado.json().catch(() => ({})))?.version ?? planActual.version ?? "?";
    return `Plan en borrador con el propósito editado y guardado (${rGuardado.request().method()} → ${rGuardado.status()}, versión ${version}).`;
  });

  // 21 · plan no aprobado: Generar está deshabilitado (se toma aquí, antes de aprobar).
  await expect(page.getByRole("button", { name: SEL.generar, exact: true })).toBeDisabled();
  await foto(21, "plan-no-aprobado", "Plan sin aprobar: el botón Generar está deshabilitado. Por API, CP-PLAN-06.");

  // 20 · plan aprobado, con Generar habilitado.
  await page.getByRole("button", { name: SEL.planAprobar }).click();
  await expect(page.getByRole("button", { name: SEL.generar, exact: true })).toBeEnabled({ timeout: 30_000 });
  await foto(20, "plan-aprobado-v2", `Plan aprobado (versión ${planActual.version ?? "?"}): Generar habilitado.`);
  const planAprobado = { ...planActual };

  // ================================================================
  // ESCENARIO 6 — Generación desde el plan aprobado
  // ================================================================
  // 22 · versión vieja del plan → la API rechaza el pedido (enviado por API con la sesión del docente, ANTES de generar: el plan aún no está usado).
  try {
    if (!planAprobado.id || planAprobado.version === undefined) throw new Error("no se registró el plan");
    const r = await page.request.post("/api/v1/generation-requests", {
      headers: { Authorization: `Bearer ${token}`, "Idempotency-Key": `e2e-${DATOS.runId}-version-vieja` },
      data: { planId: planAprobado.id, planVersion: planAprobado.version - 1 },
    });
    let codigo: string | undefined;
    try {
      codigo = (await r.json())?.error?.code;
    } catch {
      /* sin cuerpo */
    }
    if (r.status() < 400) pendiente(22, "version-vieja-409", `La API aceptó un pedido con versión vieja (${r.status()}): revisar.`);
    await fotoCon(
      22,
      "version-vieja-409",
      { metodo: "POST", ruta: "/api/v1/generation-requests", estado: r.status(), codigo },
      `Pedido con la versión ${planAprobado.version - 1} de un plan que va en la ${planAprobado.version}. Enviado por API con la sesión del docente.`,
    );
  } catch (e) {
    pendiente(22, "version-vieja-409", `No se pudo enviar el pedido con versión vieja: ${(e as Error).message.split("\n")[0]}`);
    await foto(22, "version-vieja-409", "NO SE PUDO PROVOCAR EN ESTA CORRIDA. Se cubre con la prueba de backend CP-PLAN-07.");
  }

  // 25 · pedido aceptado (202).
  const pedidoGen = esperarRespuesta(page, /^\/api\/v1\/generation-requests$/, "POST");
  await page.getByRole("button", { name: SEL.generar, exact: true }).click();
  expect((await pedidoGen).status()).toBe(202);
  await foto(25, "pedido-aceptado-202", "Pedido de generación aceptado; avanza un paso por ítem del plan.");

  // 26 · pedido terminado: recursos enviados a Revisión.
  await expect(page.getByRole("link", { name: SEL.irRevision })).toBeVisible({ timeout: 300_000 });
  await foto(26, "recursos-con-citas", "Generado con LLM_PROVIDER=rules y temperatura 0: generador por reglas, corrida reproducible.");

  // 23 y 24 · no alcanzables desde la interfaz.
  pendiente(23, "evidencia-obsoleta", "Requiere cambiar el material después de aprobar el plan; se cubre con la prueba de backend CP-PLAN-07.");
  await foto(23, "evidencia-obsoleta", "No alcanzable desde la interfaz en un solo recorrido: se documenta con la prueba de backend CP-PLAN-07.");
  pendiente(24, "tercer-pedido-429", "Requiere tres pedidos activos a la vez; se cubre con la prueba de backend CP-GEN-07.");
  await foto(24, "tercer-pedido-429", "No alcanzable desde la interfaz (un pedido por plan): se documenta con la prueba de backend CP-GEN-07.");

  // ================================================================
  // ESCENARIO 7 — Revisión docente
  // ================================================================
  await page.getByRole("link", { name: SEL.irRevision }).click();
  await expect(page.getByText(SEL.seccionPendientes)).toBeVisible({ timeout: 60_000 });

  // 27 · recurso junto a la evidencia que cita.
  await foto(27, "recurso-con-evidencia", "Recursos pendientes con las citas al material (F1/F2).");

  // 28 · exportar con recursos sin aprobar.
  await intentar(28, "exportar-con-pendientes", "La exportación con pendientes no mostró aviso", async () => {
    await irA("export");
    await page.getByRole("button", { name: SEL.descargarMoodle }).click();
    await expect(page.getByRole("alert")).toBeVisible({ timeout: 30_000 });
    return `Sin recursos aprobados no se exporta. Aviso: «${await textoAlerta(page)}»`;
  });

  // 29 · los tres estados con conteos reales: se descarta el recurso que no es
  // pregunta y se aprueba la pregunta de opción múltiple (la que exporta a Moodle XML).
  await irA("review");
  await expect(page.getByText(SEL.seccionPendientes)).toBeVisible({ timeout: 60_000 });
  const resumen = page.getByLabel(SEL.resumenEstados);
  const tarjetas = page.locator(SEL.tarjetaRecurso);
  let notaEstados = "";
  try {
    const otra = tarjetas.filter({ hasNot: page.getByLabel(SEL.respuestaCorrecta) }).first();
    await otra.getByRole("button", { name: SEL.descartar, exact: true }).click();
    await expect(resumen).toContainText("Descartados (1)", { timeout: 30_000 });
  } catch (e) {
    notaEstados = " Solo se generó un recurso pasable a Revisión: no hubo otro que descartar.";
    pendiente(29, "tres-estados", `No hubo un segundo recurso para descartar (${(e as Error).message.split("\n")[0]})`);
  }
  const pregunta = tarjetas.filter({ has: page.getByLabel(SEL.respuestaCorrecta) }).first();
  for (const decision of await pregunta.getByLabel(SEL.decisionDistractor).all()) {
    await decision.selectOption({ label: "Aceptar" });
  }
  await pregunta.getByRole("button", { name: SEL.aprobar, exact: true }).click();
  await expect(resumen).toContainText("Aprobados (1)", { timeout: 30_000 });
  await foto(29, "tres-estados", `Conteo por estado: ${(await resumen.innerText()).trim()}.${notaEstados}`);

  // ================================================================
  // ESCENARIO 8 — Exportación
  // ================================================================
  await irA("export");
  const archivos: string[] = [];
  for (const boton of [SEL.descargarMoodle, SEL.descargarScorm, SEL.descargarDocumento]) {
    try {
      const descarga = page.waitForEvent("download", { timeout: 60_000 });
      await page.getByRole("button", { name: boton }).click();
      const d = await descarga;
      const destino = path.join(DESCARGAS, d.suggestedFilename());
      await d.saveAs(destino);
      archivos.push(`${d.suggestedFilename()} (${(fs.statSync(destino).size / 1024).toFixed(1)} KB)`);
    } catch (e) {
      pendiente(30, "tres-descargas", `No se descargó «${boton}»: ${(e as Error).message.split("\n")[0]}`);
    }
  }
  expect(archivos.length, "no se descargó ningún formato").toBeGreaterThan(0);
  await foto(30, "tres-descargas", `Descargados: ${archivos.join(" · ")}`);

  // 31 · historial de descargas.
  await page.goto(RUTAS.descargas);
  await expect(page.getByRole("heading", { level: 1, name: SEL.misDescargas })).toBeVisible();
  await expect(page.getByText(/Cargando tu historial/)).toBeHidden({ timeout: 30_000 });
  await expect(page.getByRole("columnheader", { name: "Formato" })).toBeVisible({ timeout: 30_000 });
  await foto(31, "historial-descargas", "Historial del docente con fecha, formato, archivo, curso y unidad.");

  // 15 · fuente abierta, AL FINAL a propósito: Wikipedia cambia con el tiempo y,
  // si se importara antes, alteraría la evidencia de la generación y la corrida
  // dejaría de ser reproducible.
  await intentar(15, "wikipedia-licencia", "No se pudo importar el tema desde la fuente abierta", async () => {
    await irA("material");
    await page.getByRole("button", { name: SEL.importarFuenteAbierta }).click();
    await page.getByLabel(SEL.temaFuenteAbierta).fill(DATOS.temaFuenteAbierta);
    await page.getByRole("button", { name: SEL.importar, exact: true }).click();
    await expect(page.getByRole("heading", { name: SEL.importarFuenteAbierta })).toBeHidden({ timeout: 90_000 });
    await page.waitForTimeout(1500);
    return "Artículo importado de Wikipedia en español (licencia CC BY-SA 4.0). Se hace al final para no alterar la generación.";
  });
});
