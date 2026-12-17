import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

async function scan(page: Page, screen: string) {
  await test.step(`Axe: ${screen}`, async () => {
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    await test.info().attach(`axe: ${screen}`, {
      body: JSON.stringify(results, null, 2),
      contentType: 'application/json',
    });

    const contrastTargets = results.incomplete
      .filter(({ id }) => id === 'color-contrast')
      .flatMap(({ nodes }) => nodes.map(({ target }) => target))
      .flatMap((target) =>
        target.length === 1 && typeof target[0] === 'string'
          ? [target[0]]
          : [],
      );

    if (contrastTargets.length > 0) {
      const contrastEvidence = await page.evaluate((selectors) => {
        type RGBA = [number, number, number, number];

        function parseColor(value: string): RGBA | null {
          if (!/^rgba?\(/.test(value)) return null;
          const parts = value.match(/[\d.]+/g)?.map(Number);
          if (!parts || parts.length < 3) return null;
          return [parts[0], parts[1], parts[2], parts[3] ?? 1];
        }

        function blend(fg: RGBA, bg: RGBA): RGBA {
          return [
            fg[0] * fg[3] + bg[0] * (1 - fg[3]),
            fg[1] * fg[3] + bg[1] * (1 - fg[3]),
            fg[2] * fg[3] + bg[2] * (1 - fg[3]),
            1,
          ];
        }

        function luminance(color: RGBA) {
          const [r, g, b] = color.slice(0, 3).map((channel) => {
            const s = channel / 255;
            return s <= 0.04045
              ? s / 12.92
              : Math.pow((s + 0.055) / 1.055, 2.4);
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        }

        return selectors.map((selector) => {
          const element = document.querySelector(selector);
          if (!element) {
            return { selector, status: 'not-found' };
          }

          const style = getComputedStyle(element);
          const foreground = parseColor(style.color);
          const ancestors: Element[] = [];

          for (let node: Element | null = element; node; node = node.parentElement) {
            ancestors.unshift(node);
          }

          let background: RGBA = [255, 255, 255, 1];

          for (const node of ancestors) {
            const current = getComputedStyle(node);
            const color = parseColor(current.backgroundColor);

            if (!color || current.backgroundImage !== 'none' || Number(current.opacity) !== 1) {
              return { selector, status: 'manual-review-required' };
            }

            background = blend(color, background);
          }

          if (!foreground) {
            return { selector, status: 'manual-review-required' };
          }

          const effectiveColor = blend(foreground, background);
          const l1 = luminance(effectiveColor);
          const l2 = luminance(background);
          const ratio = (Math.max(l1, l2) + 0.05) /
            (Math.min(l1, l2) + 0.05);

          const threshold = element.matches(
            '.review-section__chevron, .resource-card__chevron, .citation-list__chevron'
          ) ? 3 : 4.5;

          return {
            selector,
            foreground: effectiveColor,
            background,
            fontSize: style.fontSize,
            contrastRatio: Number(ratio.toFixed(3)),
            threshold,
            meetsThreshold: ratio >= threshold,
            status: 'computed-colors',
          };
        });
      }, contrastTargets);

      await test.info().attach(`Contraste complementario: ${screen}`, {
        body: JSON.stringify(contrastEvidence, null, 2),
        contentType: 'application/json',
      });
    }

    const blocking = results.violations
      .filter(({ impact }) => impact === 'serious' || impact === 'critical')
      .map(({ id, impact, nodes }) => ({
        id,
        impact,
        elements: nodes.map(({ target }) => target.join(' ')),
      }));

    expect.soft(blocking, `Violaciones serias o críticas en ${screen}`).toEqual([]);
  });
}

async function tabTo(page: Page, control: Locator, label: string) {
  await expect(control).toBeVisible();
  for (let step = 0; step < 30; step++) {
    await page.keyboard.press('Tab');
    if (await control.evaluate((element) => element === document.activeElement)) {
      await expect(control, label).toBeFocused();
      await expect(control, label).toBeInViewport();
      const visibleFocus = await control.evaluate((element) => {
        const style = getComputedStyle(element);
        return element.matches(':focus-visible')
          && style.outlineStyle !== 'none'
          && Number.parseFloat(style.outlineWidth) > 0
          && style.outlineColor !== 'rgba(0, 0, 0, 0)';
      });
      expect(visibleFocus, `Foco visible en ${label}`).toBe(true);
      return;
    }
  }
  throw new Error(`No se alcanzó con Tab: ${label}`);
}

const MATERIAL = [
  'Unidad 1: Protocolos de transporte',
  '',
  'El protocolo TCP es orientado a la conexión y garantiza una entrega confiable de los datos. ' +
    'El protocolo UDP no establece conexión ni confirma la entrega; por eso es más rápido.',
  '',
  'El protocolo IP se encarga del direccionamiento y del enrutamiento de los paquetes. ' +
    'El enrutador es el dispositivo que decide el camino de cada paquete hasta su destino. ' +
    'La encapsulación es el proceso por el cual cada capa agrega su propio encabezado a los datos.',
].join('\n');

test('QA-09 con backend real: ocho escaneos de axe y descarga por teclado', async ({ browser, page, baseURL }, testInfo) => {
  const apiUrl = new URL(process.env.VITE_API_URL ?? 'http://127.0.0.1:8000');
  expect(['127.0.0.1', 'localhost']).toContain(apiUrl.hostname);
  expect((await page.request.get(new URL('/health', apiUrl).href)).ok()).toBe(true);
  if (!baseURL) throw new Error('Playwright requiere una baseURL del frontend.');

  await page.goto('/login');
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible();
  await scan(page, 'Inicio de sesión');

  // Cuenta nueva con contraseña generada al momento (no se muestra).
  const email = `qa09-${randomUUID()}@example.com`;
  await page.goto('/registro');
  await page.getByLabel('Nombre y apellido').fill('Prueba QA-09');
  await page.getByLabel('Correo electrónico').fill(email);
  const password = randomUUID();
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByLabel('Repite la contraseña').fill(password);
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Mis cursos' })).toBeVisible();

  // Curso con una unidad y un resultado de aprendizaje.
  await page.getByRole('link', { name: 'Nuevo curso' }).click();
  await page.getByLabel('Código', { exact: true }).fill('TA002');
  await page.getByLabel('Nombre del curso').fill('Redes TA-002');
  await page.getByLabel('Periodo').fill('2026-II');
  await page.getByLabel('Título de la unidad').fill('Capa de transporte');
  await page.getByRole('button', { name: 'Añadir resultado', exact: true }).click();
  await page.getByLabel('Código del resultado 1 (opcional)', { exact: true }).fill('RA1');
  await page.getByLabel('Resultado de aprendizaje 1', { exact: true }).fill('Distingue TCP y UDP');
  await page.getByRole('button', { name: 'Guardar curso' }).click();
  await page.goto('/courses');
  await expect(page.getByRole('link', { name: 'Entrar al curso' })).toBeVisible();
  await scan(page, 'Mis cursos');
  await page.getByRole('link', { name: 'Entrar al curso' }).click();
  await page.getByRole('link', { name: 'Abrir unidad' }).click();
  const tabs = page.getByRole('navigation', { name: 'Secciones de la unidad' });

  // Material: subir y procesar.
  await tabs.getByRole('link', { name: 'Material' }).click();
  await page.locator('#material-file-input').setInputFiles({
    name: 'protocolos.txt', mimeType: 'text/plain', buffer: Buffer.from(MATERIAL, 'utf-8'),
  });
  await page.getByRole('checkbox', { name: /Distingue TCP y UDP/ }).check();
  await page.getByRole('button', { name: 'Subir material' }).click();
  await page.getByRole('button', { name: 'Procesar' }).click();
  await expect(page.getByText('procesado', { exact: true })).toBeVisible({ timeout: 60_000 });

  await scan(page, 'Material con documento procesado');

  // Generación: plan de un ítem de opción múltiple, aprobado, y generación desde el plan (LLM_PROVIDER=rules).
  await tabs.getByRole('link', { name: 'Generación' }).click();
  const chat = page.getByRole('form', { name: 'Chat de Generación' });
  await chat.getByRole('textbox').fill('Quiero una pregunta de opción múltiple');
  await chat.getByRole('button', { name: 'Interpretar' }).click();
  await page.locator('summary').filter({ hasText: 'Evaluar (1)' }).click();
  await expect(page.getByRole('radio', { name: 'Preguntas de opción múltiple' })).toBeChecked();
  await scan(page, 'Generación con chat interpretado');
  await page.getByRole('button', { name: 'Planificar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Revisa lo que vas a planificar' })).toBeVisible();
  await scan(page, 'Vista previa de planificación');
  await page.getByRole('button', { name: 'Confirmar y planificar' }).click();
  await expect(page.getByRole('heading', { name: 'Plan de generación' })).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Aprobar plan' }).click();
  await page.getByRole('button', { name: 'Generar', exact: true }).click();
  await page.getByRole('link', { name: 'Ir a Revisión' }).click({ timeout: 120_000 });

  // Revisión: aceptar los distractores y aprobar.
  await expect(page.getByText('Pendiente de revisión')).toBeVisible();
  await expect(page.getByLabel('Título').first()).toBeEditable();
  await scan(page, 'Revisión con un recurso pendiente');
  for (const decision of await page.getByLabel('Decisión sobre el distractor').all()) {
    await decision.selectOption({ label: 'Aceptar' });
  }
  await page.getByRole('button', { name: 'Aprobar' }).click();
  // REV-P5: el recurso aprobado pasa a la sección «Aprobados», plegada por defecto.
  await expect(page.getByLabel('Resumen de recursos por estado'))
    .toHaveText('Pendientes (0) · Aprobados (1) · Descartados (0)');
  const approved = page.getByRole('region', { name: /Aprobados/ });
  const approvedToggle = approved.getByRole('button', { name: /Aprobados/ });
  await expect(approvedToggle).toHaveAttribute('aria-expanded', 'false');
  await approvedToggle.click();
  await expect(approvedToggle).toHaveAttribute('aria-expanded', 'true');
  await approved.getByRole('button', { name: 'Abrir todo' }).click();
  await expect(approved.getByRole('status').filter({ hasText: /^Aprobado/ })).toBeVisible();

  const keyboardContext = await browser.newContext({ baseURL, acceptDownloads: true });
  try {
    const keyboard = await keyboardContext.newPage();
    await keyboard.goto('/login');
    await tabTo(keyboard, keyboard.getByLabel('Correo electrónico'), 'Correo electrónico');
    await keyboard.keyboard.type(email);
    await tabTo(keyboard, keyboard.getByLabel('Contraseña'), 'Contraseña');
    await keyboard.keyboard.type(password);
    await tabTo(keyboard, keyboard.getByRole('button', { name: 'Iniciar sesión' }), 'Iniciar sesión');
    await keyboard.keyboard.press('Enter');

    for (const name of ['Entrar al curso', 'Abrir unidad', 'Exportación']) {
      await tabTo(keyboard, keyboard.getByRole('link', { name, exact: true }), name);
      await keyboard.keyboard.press('Enter');
    }
    const xmlButton = keyboard.getByRole('button', { name: 'Descargar .xml' });
    await expect(xmlButton).toBeEnabled();
    await scan(keyboard, 'Exportación');
    await tabTo(keyboard, xmlButton, 'Descargar .xml');
    const downloading = keyboard.waitForEvent('download');
    await keyboard.keyboard.press('Enter');
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(/moodle\.xml$/);
    const file = testInfo.outputPath(download.suggestedFilename());
    await download.saveAs(file);
    expect(await readFile(file, 'utf8')).toContain('<quiz');

    await keyboard.goto('/downloads');
    await expect(keyboard.getByRole('heading', { name: 'Mis descargas' })).toBeVisible();
    await scan(keyboard, 'Mis descargas');
  } finally {
    await keyboardContext.close();
  }
});
