# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: real\moodle-export.spec.ts >> de la cuenta nueva a la descarga del Moodle XML, validado con el validador del backend
- Location: e2e\real\moodle-export.spec.ts:37:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Aprobado', { exact: true })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('Aprobado', { exact: true }) with timeout 5000ms
  - waiting for getByText('Aprobado', { exact: true })

```

```yaml
- complementary "Cuenta docente":
  - paragraph: Plataforma Docente
  - navigation "Navegación docente":
    - link "Mis cursos":
      - /url: /courses
    - link "Mis descargas":
      - /url: /downloads
  - strong: Prueba TA-002
  - text: ta002-1796870361810@example.com
  - button "Cerrar sesión"
- main:
  - navigation "Ruta de la unidad":
    - link "Mis cursos":
      - /url: /courses
    - link "Redes TA-002":
      - /url: /courses/curso-d77ac758-883e-492e-a72c-6bd9116162c3
  - paragraph: Unidad 1
  - heading "Capa de transporte" [level=1]
  - navigation "Secciones de la unidad":
    - link "Resumen":
      - /url: /courses/curso-d77ac758-883e-492e-a72c-6bd9116162c3/units/unidad-0a317ad7-6583-4eab-89d9-fbf10d513635
    - link "Material":
      - /url: /courses/curso-d77ac758-883e-492e-a72c-6bd9116162c3/units/unidad-0a317ad7-6583-4eab-89d9-fbf10d513635/material
    - link "Generación":
      - /url: /courses/curso-d77ac758-883e-492e-a72c-6bd9116162c3/units/unidad-0a317ad7-6583-4eab-89d9-fbf10d513635/generation
    - link "Revisión":
      - /url: /courses/curso-d77ac758-883e-492e-a72c-6bd9116162c3/units/unidad-0a317ad7-6583-4eab-89d9-fbf10d513635/review
    - link "Exportación":
      - /url: /courses/curso-d77ac758-883e-492e-a72c-6bd9116162c3/units/unidad-0a317ad7-6583-4eab-89d9-fbf10d513635/export
  - heading "Revisión" [level=2]
  - paragraph: Pendientes (0) · Aprobados (1) · Descartados (0)
  - status:
    - paragraph:
      - text: Todo revisado. Ya puedes ir a
      - link "Exportación":
        - /url: /courses/curso-d77ac758-883e-492e-a72c-6bd9116162c3/units/unidad-0a317ad7-6583-4eab-89d9-fbf10d513635/export
      - text: .
  - region "Pendientes de revisión 0":
    - heading "Pendientes de revisión 0" [level=3]:
      - button "Pendientes de revisión 0" [expanded]
    - paragraph: No hay recursos pendientes.
  - region "Aprobados 1":
    - heading "Aprobados 1" [level=3]:
      - button "Aprobados 1"
    - button "Abrir todo"
    - button "Cerrar todo"
  - region "Descartados 0":
    - heading "Descartados 0" [level=3]:
      - button "Descartados 0"
```

# Test source

```ts
  1   | import { execFileSync } from 'node:child_process';
  2   | import { randomUUID } from 'node:crypto';
  3   | import { existsSync, readFileSync } from 'node:fs';
  4   | import path from 'node:path';
  5   | import { expect, test } from '@playwright/test';
  6   | 
  7   | /**
  8   |  * TA-002 con backend real (solo en local, no en CI): crear cuenta → curso y unidad → subir y procesar material →
  9   |  * planificar un ítem de opción múltiple, aprobar el plan y generarlo con el generador por reglas → aprobarlo en
  10  |  * Revisión → descargar el Moodle XML desde la interfaz y validarlo con el validador del backend
  11  |  * (backend/tests/support/moodle_xml_validator.py).
  12  |  *
  13  |  * Variables de entorno (ver README, «Pruebas»):
  14  |  * - VITE_API_URL: URL del backend local (si no se define, el proxy de Vite usa http://127.0.0.1:8000).
  15  |  * - BACKEND_REPO_DIR: carpeta del repositorio Plataforma_Docente_backend. Sin ella, la prueba se salta.
  16  |  * - BACKEND_PYTHON: ejecutable de Python para el validador (por defecto, `python`).
  17  |  */
  18  | 
  19  | const backendRepo = process.env.BACKEND_REPO_DIR;
  20  | const validator = backendRepo && path.join(backendRepo, 'backend', 'tests', 'support', 'moodle_xml_validator.py');
  21  | const python = process.env.BACKEND_PYTHON ?? 'python';
  22  | const apiBase = (process.env.VITE_API_URL ?? '').replace(/\/$/, '');
  23  | 
  24  | const MATERIAL = [
  25  |   'Unidad 1: Protocolos de transporte',
  26  |   '',
  27  |   'El protocolo TCP es orientado a la conexión y garantiza una entrega confiable de los datos. ' +
  28  |     'El protocolo UDP no establece conexión ni confirma la entrega; por eso es más rápido.',
  29  |   '',
  30  |   'El protocolo IP se encarga del direccionamiento y del enrutamiento de los paquetes. ' +
  31  |     'El enrutador es el dispositivo que decide el camino de cada paquete hasta su destino. ' +
  32  |     'La encapsulación es el proceso por el cual cada capa agrega su propio encabezado a los datos.',
  33  | ].join('\n');
  34  | 
  35  | test.skip(!backendRepo, 'Define BACKEND_REPO_DIR con la ruta de Plataforma_Docente_backend para validar el Moodle XML.');
  36  | 
  37  | test('de la cuenta nueva a la descarga del Moodle XML, validado con el validador del backend', async ({ page, baseURL }, testInfo) => {
  38  |   expect(existsSync(validator!), `No se encontró el validador en ${validator}`).toBe(true);
  39  |   // Con VITE_API_URL se consulta el backend directo; sin ella, a través del proxy de Vite.
  40  |   const probe = apiBase ? `${apiBase}/health` : `${baseURL}/api/v1/resource-types`;
  41  |   const health = await page.request.get(probe).catch(() => null);
  42  |   expect(health?.ok(), `El backend local no responde en ${probe}. Ver README, «Pruebas».`).toBe(true);
  43  | 
  44  |   // Cuenta nueva con contraseña generada al momento (no se muestra).
  45  |   const email = `ta002-${Date.now()}@example.com`;
  46  |   await page.goto('/registro');
  47  |   await page.getByLabel('Nombre y apellido').fill('Prueba TA-002');
  48  |   await page.getByLabel('Correo electrónico').fill(email);
  49  |   const password = randomUUID();
  50  |   await page.getByLabel('Contraseña', { exact: true }).fill(password);
  51  |   await page.getByLabel('Repite la contraseña').fill(password);
  52  |   await page.getByRole('button', { name: 'Crear cuenta' }).click();
  53  |   await expect(page.getByRole('heading', { level: 1, name: 'Mis cursos' })).toBeVisible();
  54  | 
  55  |   // Curso con una unidad y un resultado de aprendizaje.
  56  |   await page.getByRole('link', { name: 'Nuevo curso' }).click();
  57  |   await page.getByLabel('Código', { exact: true }).fill('TA002');
  58  |   await page.getByLabel('Nombre del curso').fill('Redes TA-002');
  59  |   await page.getByLabel('Periodo').fill('2026-II');
  60  |   await page.getByLabel('Título de la unidad').fill('Capa de transporte');
  61  |   await page.getByRole('button', { name: 'Añadir resultado', exact: true }).click();
  62  |   await page.getByLabel('Código del resultado 1 (opcional)', { exact: true }).fill('RA1');
  63  |   await page.getByLabel('Resultado de aprendizaje 1', { exact: true }).fill('Distingue TCP y UDP');
  64  |   await page.getByRole('button', { name: 'Guardar curso' }).click();
  65  |   await page.goto('/courses');
  66  |   await page.getByRole('link', { name: 'Entrar al curso' }).click();
  67  |   await page.getByRole('link', { name: 'Abrir unidad' }).click();
  68  |   const tabs = page.getByRole('navigation', { name: 'Secciones de la unidad' });
  69  | 
  70  |   // Material: subir y procesar.
  71  |   await tabs.getByRole('link', { name: 'Material' }).click();
  72  |   await page.locator('#material-file-input').setInputFiles({
  73  |     name: 'protocolos.txt', mimeType: 'text/plain', buffer: Buffer.from(MATERIAL, 'utf-8'),
  74  |   });
  75  |   await page.getByRole('checkbox', { name: /Distingue TCP y UDP/ }).check();
  76  |   await page.getByRole('button', { name: 'Subir material' }).click();
  77  |   await page.getByRole('button', { name: 'Procesar' }).click();
  78  |   await expect(page.getByText('procesado', { exact: true })).toBeVisible({ timeout: 60_000 });
  79  | 
  80  |   // Generación: plan de un ítem de opción múltiple, aprobado, y generación desde el plan (LLM_PROVIDER=rules).
  81  |   await tabs.getByRole('link', { name: 'Generación' }).click();
  82  |   await page.getByRole('radio', { name: /Recurso individual/ }).check();
  83  |   await page.locator('summary').filter({ hasText: 'Evaluar' }).click();
  84  |   await page.getByRole('radio', { name: 'Preguntas de opción múltiple' }).check();
  85  |   await page.getByRole('button', { name: 'Planificar', exact: true }).click();
  86  |   await page.getByRole('button', { name: 'Confirmar y planificar' }).click();
  87  |   await expect(page.getByRole('heading', { name: 'Plan de generación' })).toBeVisible({ timeout: 60_000 });
  88  |   await page.getByRole('button', { name: 'Aprobar plan' }).click();
  89  |   await page.getByRole('button', { name: 'Generar', exact: true }).click();
  90  |   await page.getByRole('link', { name: 'Ir a Revisión' }).click({ timeout: 120_000 });
  91  | 
  92  |   // Revisión: aceptar los distractores y aprobar.
  93  |   await expect(page.getByText('Pendiente de revisión')).toBeVisible();
  94  |   const correct = await page.getByLabel('Texto de la respuesta correcta').inputValue();
  95  |   const title = await page.getByLabel('Título').first().inputValue();
  96  |   for (const decision of await page.getByLabel('Decisión sobre el distractor').all()) {
  97  |     await decision.selectOption({ label: 'Aceptar' });
  98  |   }
  99  |   await page.getByRole('button', { name: 'Aprobar' }).click();
> 100 |   await expect(page.getByText('Aprobado', { exact: true })).toBeVisible();
      |                                                             ^ Error: expect(locator).toBeVisible() failed
  101 | 
  102 |   // Exportación: descargar el Moodle XML desde la interfaz.
  103 |   await tabs.getByRole('link', { name: 'Exportación' }).click();
  104 |   const downloading = page.waitForEvent('download');
  105 |   await page.getByRole('button', { name: 'Descargar .xml' }).click();
  106 |   const download = await downloading;
  107 |   const file = testInfo.outputPath(download.suggestedFilename());
  108 |   await download.saveAs(file);
  109 |   expect(download.suggestedFilename()).toMatch(/moodle\.xml$/);
  110 | 
  111 |   // Validación con el validador del backend, en modo aislado.
  112 |   const result = execFileSync(python, ['-I', validator!, file], { encoding: 'utf-8' });
  113 |   expect(result).toContain('OK');
  114 | 
  115 |   // La pregunta aprobada está en el archivo, con fraction="100" en la respuesta correcta.
  116 |   const xml = readFileSync(file, 'utf-8');
  117 |   expect(xml).toContain(title);
  118 |   const answers = [...xml.matchAll(/<answer fraction="(\d+(?:\.\d+)?)"[^>]*>\s*<text><!\[CDATA\[(.*?)\]\]><\/text>/gs)];
  119 |   const right = answers.filter(([, fraction]) => Number(fraction) === 100).map(([, , text]) => text.replace(/<[^>]+>/g, '').trim());
  120 |   expect(right).toEqual([correct.trim()]);
  121 | });
  122 | 
```