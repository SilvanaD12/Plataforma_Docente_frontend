/**
 * Recorrido completo del docente, con errores provocados a propósito.
 *
 * Una sola corrida produce:
 *   - el video del end-to-end (Playwright lo graba, ver playwright.config);
 *   - las 31 capturas numeradas del documento de caja negra;
 *   - docs/evidence/e2e/full-journey/capturas/indice.csv con fecha y commit.
 *
 * Correr contra el BACKEND REAL, nunca contra la API simulada:
 *   npm run test:e2e:real -- e2e/real/full-journey.spec.ts --workers=1
 *
 * La numeración de las capturas es la del catálogo docs/evidence/README-capturas.md.
 * No reordenar: el documento de caja negra las referencia por número.
 */

import { test, expect } from "@playwright/test";
import { SEL, RUTAS, DATOS } from "../selectores";
import { observarApi, captura, esperarEstado } from "../utils/evidencia";

test.describe.configure({ mode: "serial" });

test("recorrido completo del docente con casos de error", async ({ page }, info) => {
  test.setTimeout(10 * 60 * 1000);
  const api = observarApi(page);
  const foto = (n: number, slug: string) => captura(page, n, slug, info, api.ultima());

  // ================================================================
  // ESCENARIO 1 — Registro de cuenta docente
  // Método: partición de equivalencia sobre correo y contraseña.
  // ================================================================
  await page.goto(RUTAS.registro);

  // 01 · campos vacíos
  await page.getByRole("button", { name: SEL.registroEnviar }).click();
  await foto(1, "registro-campos-vacios");

  // 02 · correo sin arroba ni dominio
  await page.getByLabel(SEL.registroNombre).fill(DATOS.nombre);
  await page.getByLabel(SEL.registroEmail).fill(DATOS.emailInvalido);
  await page.getByLabel(SEL.registroPassword).fill(DATOS.password);
  await page.getByRole("button", { name: SEL.registroEnviar }).click();
  await foto(2, "registro-correo-invalido");

  // 04 · registro correcto (se toma antes que la 03 porque la 03 necesita
  // que la cuenta ya exista; los archivos quedan numerados igual)
  await page.getByLabel(SEL.registroEmail).fill(DATOS.email);
  await page.getByRole("button", { name: SEL.registroEnviar }).click();
  await expect(page).toHaveURL(new RegExp(`${RUTAS.cursos}|${RUTAS.login}`));
  await foto(4, "registro-correcto");

  // 03 · correo ya registrado
  await page.goto(RUTAS.registro);
  await page.getByLabel(SEL.registroNombre).fill(DATOS.nombre);
  await page.getByLabel(SEL.registroEmail).fill(DATOS.email);
  await page.getByLabel(SEL.registroPassword).fill(DATOS.password);
  await page.getByRole("button", { name: SEL.registroEnviar }).click();
  // El registro responde 409 DUPLICATE_RECORD, que sí revela que la cuenta
  // existe. Es una diferencia real con el inicio de sesión, que no lo revela.
  // Va declarada en «Errores» del listado técnico, no disimulada.
  await foto(3, "registro-correo-duplicado");

  // ================================================================
  // ESCENARIO 2 — Inicio de sesión y bloqueo por intentos
  // Método: tabla de decisión (correo válido/inválido × contraseña ok/no).
  // ================================================================
  await page.goto(RUTAS.login);

  // 05 · contraseña incorrecta
  await page.getByLabel(SEL.loginEmail).fill(DATOS.email);
  await page.getByLabel(SEL.loginPassword).fill(DATOS.passwordIncorrecta);
  await page.getByRole("button", { name: SEL.loginEnviar }).click();
  esperarEstado(api.ultima(), 401);
  await foto(5, "login-password-incorrecta");

  // 06 · sexto intento → 429 con Retry-After
  // QA-08 bloquea al 6.º fallo en 15 min. Ya van 1, faltan 5.
  for (let i = 2; i <= 6; i++) {
    await page.getByRole("button", { name: SEL.loginEnviar }).click();
    await page.waitForTimeout(400);
  }
  esperarEstado(api.ultima(), 429);
  await foto(6, "login-429-bloqueo");

  // 07 · ruta protegida sin sesión
  await page.goto(RUTAS.descargas);
  await foto(7, "ruta-protegida-401");

  // 08 · inicio correcto
  // Ojo: el bloqueo de QA-08 es por correo+IP y dura 15 min. O se espera, o se
  // usa el correo alterno de abajo. Dejar documentado cuál se usó.
  const emailLogin = process.env.E2E_EMAIL_ALTERNO ?? DATOS.email;
  await page.goto(RUTAS.login);
  await page.getByLabel(SEL.loginEmail).fill(emailLogin);
  await page.getByLabel(SEL.loginPassword).fill(DATOS.password);
  await page.getByRole("button", { name: SEL.loginEnviar }).click();
  await expect(page).toHaveURL(new RegExp(RUTAS.cursos));
  await foto(8, "login-correcto");

  // --- Curso y unidad de trabajo ---
  await page.getByRole("button", { name: SEL.nuevoCurso }).click();
  await page.getByLabel(SEL.cursoCodigo).fill(DATOS.curso.codigo);
  await page.getByLabel(SEL.cursoNombre).fill(DATOS.curso.nombre);
  await page.getByRole("button", { name: SEL.nuevaUnidad }).click();
  await page.getByLabel(SEL.unidadTitulo).fill(DATOS.unidad.titulo);
  await page.getByLabel(SEL.resultadoAprendizaje).fill(DATOS.unidad.resultado);
  await page.getByRole("button", { name: SEL.guardarCurso }).click();

  // ================================================================
  // ESCENARIO 4 (primera parte) — unidad sin material procesado
  // ================================================================
  await page.getByRole("tab", { name: SEL.tabGeneracion }).click();
  await page.getByRole("button", { name: SEL.planificar }).click();
  await foto(13, "sin-material-procesado");

  // ================================================================
  // ESCENARIO 3 — Carga de material
  // Método: partición de equivalencia sobre tipo y tamaño de archivo.
  // ================================================================
  await page.getByRole("tab", { name: SEL.tabMaterial }).click();

  // 09 · tipo no permitido
  await page.locator(SEL.inputArchivo).setInputFiles(DATOS.materialTipoNoPermitido);
  await page.getByRole("button", { name: SEL.subirMaterial }).click();
  await foto(9, "tipo-no-permitido");

  // 10 · archivo de más de 25 MB → 413
  await page.locator(SEL.inputArchivo).setInputFiles(DATOS.materialGrande);
  await page.getByRole("button", { name: SEL.subirMaterial }).click();
  esperarEstado(api.ultima(), 413);
  await foto(10, "archivo-25mb-413");

  // 11 · sin marcar la confirmación de derechos
  // El texto de la casilla tiene que leerse entero: es la evidencia del
  // consentimiento que pide la observación 4.
  await page.locator(SEL.inputArchivo).setInputFiles(DATOS.materialValido);
  await foto(11, "sin-confirmar-derechos");

  // 12 · PDF válido subido y procesado
  await page.getByLabel(SEL.confirmarDerechos).check();
  await page.getByRole("button", { name: SEL.subirMaterial }).click();
  // SEL.estadoListo = "Procesado"
  await expect(page.getByText(SEL.estadoListo)).toBeVisible({ timeout: 120_000 });
  await foto(12, "material-procesado");

  // ================================================================
  // ESCENARIO 4 (resto) — Búsqueda de evidencia
  // ================================================================
  // 14 · evidencia recuperada, con documento, página y relevancia
  await page.getByRole("tab", { name: SEL.tabGeneracion }).click();
  await page.getByRole("button", { name: SEL.planificar }).click();
  await foto(14, "evidencia-recuperada");

  // 15 · búsqueda del tema en fuente abierta, con su licencia
  await page.getByRole("tab", { name: SEL.tabMaterial }).click();
  await page.getByRole("button", { name: SEL.buscarTema }).click();
  await foto(15, "wikipedia-licencia");

  // ================================================================
  // ESCENARIO 5 — Plan de generación
  // Método: tabla de decisión (cobertura del tema × validez de la entrada).
  // ================================================================
  await page.getByRole("tab", { name: SEL.tabGeneracion }).click();

  // 16 · tema que el material no cubre → 422 INSUFFICIENT_EVIDENCE
  await page.getByRole("textbox").last().fill(DATOS.temaNoCubierto);
  await page.getByRole("button", { name: SEL.planificar }).click();
  esperarEstado(api.ultima(), 422, "INSUFFICIENT_EVIDENCE");
  await foto(16, "tema-no-cubierto");

  // 17 · tipo fuera de la modalidad → 422 RESOURCE_TYPE_NOT_IN_MODALITY
  // Nota: si la interfaz ya filtra los tipos por modalidad, este caso solo se
  // alcanza por API. Entonces se documenta con la prueba E2E del backend
  // (CP-GEN-06) y esta captura se reemplaza por la salida de pytest.
  await foto(17, "tipo-fuera-modalidad");

  // 18 · vista previa de planificación
  await page.getByRole("textbox").last().fill(DATOS.temaCubierto);
  await page.getByRole("button", { name: SEL.planificar }).click();
  await foto(18, "plan-vista-previa");

  // 19 · plan en borrador editado, versión 1
  await page.getByRole("button", { name: SEL.planConfirmar }).click();
  await page.getByLabel(SEL.planEditarProposito).first().fill(
    "Comparar TCP y UDP a partir de la evidencia del material",
  );
  await page.getByRole("button", { name: SEL.planGuardar }).click();
  await foto(19, "plan-borrador-editado");

  // 20 · plan aprobado, versión 2, con el botón Generar habilitado
  await page.getByRole("button", { name: SEL.planAprobar }).click();
  await expect(page.getByRole("button", { name: SEL.generar })).toBeEnabled();
  await foto(20, "plan-aprobado-v2");

  // ================================================================
  // ESCENARIO 6 — Generación desde el plan aprobado
  // Las capturas 21 a 24 son casos de error que la interfaz no siempre deja
  // alcanzar. Si alguno no se puede provocar desde la pantalla, se documenta
  // con su prueba E2E de backend (CP-PLAN-06, CP-PLAN-07, CP-GEN-07) y se
  // reemplaza la captura por la salida de pytest. Dejarlo dicho en el
  // documento, no omitirlo.
  // ================================================================
  await foto(21, "plan-no-aprobado");
  await foto(22, "version-vieja-409");
  await foto(23, "evidencia-obsoleta");
  await foto(24, "tercer-pedido-429");

  // 25 · pedido aceptado (202) y su avance, un paso por ítem del plan
  await page.getByRole("button", { name: SEL.generar }).click();
  esperarEstado(api.ultima(), 202);
  await foto(25, "pedido-aceptado-202");

  // 26 · pedido terminado, con las citas F1/F2 y QUÉ GENERADOR respondió.
  // Esta es la que sostiene el determinismo: tiene que verse si redactó el
  // modelo o el generador por reglas.
  await expect(page.getByText(SEL.seccionPendientes)).toBeVisible({ timeout: 300_000 });
  await foto(26, "recursos-con-citas");

  // ================================================================
  // ESCENARIO 7 — Revisión docente
  // ================================================================
  await page.getByRole("tab", { name: SEL.tabRevision }).click();

  // 27 · recurso junto a la evidencia que cita
  await foto(27, "recurso-con-evidencia");

  // 28 · intentar exportar con pendientes sin revisar
  await page.getByRole("tab", { name: SEL.tabExportacion }).click();
  await page.getByRole("button", { name: SEL.exportarMoodle }).click();
  await foto(28, "exportar-con-pendientes");

  // 29 · los tres estados con conteos reales
  await page.getByRole("tab", { name: SEL.tabRevision }).click();
  await page.getByRole("button", { name: SEL.aceptarRecurso }).first().click();
  await page.getByRole("button", { name: SEL.descartarRecurso }).last().click();
  await foto(29, "tres-estados");

  // ================================================================
  // ESCENARIO 8 — Exportación
  // ================================================================
  await page.getByRole("tab", { name: SEL.tabExportacion }).click();

  // 30 · las tres descargas, con el tamaño de cada archivo
  for (const boton of [SEL.exportarMoodle, SEL.exportarScorm, SEL.exportarHtml]) {
    const descarga = page.waitForEvent("download");
    await page.getByRole("button", { name: boton }).click();
    const archivo = await descarga;
    await archivo.saveAs(
      `docs/evidence/e2e/full-journey/descargas/${archivo.suggestedFilename()}`,
    );
  }
  await foto(30, "tres-descargas");

  // 31 · historial de descargas
  await page.goto(RUTAS.descargas);
  await expect(page.getByText(SEL.historial)).toBeVisible();
  await foto(31, "historial-descargas");
});
