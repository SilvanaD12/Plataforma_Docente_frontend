# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: real\generation-chat.spec.ts >> T072: interpreta, edita, planifica y genera un solo pedido en la unidad activa
- Location: e2e\real\generation-chat.spec.ts:11:1

# Error details

```
Error: expect(locator).toBeChecked() failed

Locator: getByRole('radio', { name: 'Glosario', exact: true })
Expected: checked
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeChecked" getByRole('radio', { name: 'Glosario', exact: true }) with timeout 5000ms
  - waiting for getByRole('radio', { name: 'Glosario', exact: true })

```

```yaml
- complementary "Cuenta docente":
  - paragraph: Plataforma Docente
  - navigation "Navegación docente":
    - link "Mis cursos":
      - /url: /courses
    - link "Mis descargas":
      - /url: /downloads
  - strong: Prueba T072
  - text: t072-51832a79-4f82-439d-bcb6-edbdfab21d65@example.com
  - button "Cerrar sesión"
- main:
  - navigation "Ruta de la unidad":
    - link "Mis cursos":
      - /url: /courses
    - link "Redes T072":
      - /url: /courses/curso-996dd5e3-1bb2-4195-8bf4-31b91625d03b
  - paragraph: Unidad 1
  - heading "TCP/IP" [level=1]
  - navigation "Secciones de la unidad":
    - link "Resumen":
      - /url: /courses/curso-996dd5e3-1bb2-4195-8bf4-31b91625d03b/units/unidad-3f0667f1-9232-4d05-919d-95c88ccb3911
    - link "Material":
      - /url: /courses/curso-996dd5e3-1bb2-4195-8bf4-31b91625d03b/units/unidad-3f0667f1-9232-4d05-919d-95c88ccb3911/material
    - link "Generación":
      - /url: /courses/curso-996dd5e3-1bb2-4195-8bf4-31b91625d03b/units/unidad-3f0667f1-9232-4d05-919d-95c88ccb3911/generation
    - link "Revisión":
      - /url: /courses/curso-996dd5e3-1bb2-4195-8bf4-31b91625d03b/units/unidad-3f0667f1-9232-4d05-919d-95c88ccb3911/review
    - link "Exportación":
      - /url: /courses/curso-996dd5e3-1bb2-4195-8bf4-31b91625d03b/units/unidad-3f0667f1-9232-4d05-919d-95c88ccb3911/export
  - paragraph: Planifica los recursos de «TCP/IP» de Redes T072 a partir del material procesado de la unidad. Revisa y aprueba el plan, y después genera desde él. Lo generado pasa a Revisión.
  - form "Chat de Generación":
    - heading "Chat de Generación" [level=2]
    - paragraph: "Unidad activa: TCP/IP"
    - text: ¿Qué recursos quieres generar?
    - textbox "¿Qué recursos quieres generar?": Para TCP/IP, quiero dos glosarios
    - button "Interpretar"
    - status:
      - list:
        - listitem: Glosario · Explicar
  - form "Nueva generación":
    - heading "Nueva generación" [level=2]
    - group "Modo":
      - text: Modo
      - radio "Recurso individual Un solo tipo de recurso." [checked]
      - text: Recurso individual Un solo tipo de recurso.
      - radio "Secuencia de recursos Hasta 8 tipos, generados en orden de Enganchar a Evaluar."
      - text: Secuencia de recursos Hasta 8 tipos, generados en orden de Enganchar a Evaluar.
    - text: Modalidad
    - combobox "Modalidad":
      - option "Textual" [selected]
      - option "Gamificado"
      - option "Multimedia"
      - option "Kinestésico"
    - group "Tipo de recurso":
      - text: Tipo de recurso Elige un tipo de recurso.
      - group: Enganchar (0)
      - group: Explorar (0)
      - group: Explicar (1)
      - group: Elaborar (0)
      - group: Evaluar (0)
    - text: Cantidad por tipo
    - combobox "Cantidad por tipo La misma cantidad para cada tipo elegido.":
      - option "1"
      - option "2" [selected]
      - option "3"
      - option "4"
      - option "5"
    - text: La misma cantidad para cada tipo elegido.
    - group "Contexto":
      - text: Contexto Resultado de aprendizaje (opcional)
      - combobox "Resultado de aprendizaje (opcional)" [disabled]:
        - option "La unidad no tiene resultados registrados" [selected]
      - text: Audiencia (opcional)
      - textbox "Audiencia (opcional)"
      - text: Competencia (opcional)
      - textbox "Competencia (opcional)"
      - text: Instrucciones (opcional)
      - textbox "Instrucciones (opcional)"
    - paragraph: «Planificar» arma un plan con el propósito, los conceptos y los fragmentos de cada recurso. Después lo revisas, lo apruebas y generas desde el plan.
    - button "Planificar"
```

# Test source

```ts
  1   | /// <reference types="node" />
  2   | import { randomUUID } from 'node:crypto';
  3   | import { expect, test } from '@playwright/test';
  4   | 
  5   | const MATERIAL = [
  6   |   'TCP establece una conexión y confirma la entrega de los datos.',
  7   |   'UDP envía datagramas sin establecer una conexión ni confirmar la entrega.',
  8   |   'IP identifica el destino de los paquetes y permite encaminarlos entre redes.',
  9   | ].join('\n\n');
  10  | 
  11  | test('T072: interpreta, edita, planifica y genera un solo pedido en la unidad activa', async ({ page, baseURL }) => {
  12  |   const apiBase = (process.env.VITE_API_URL || baseURL || '').replace(/\/$/, '');
  13  |   const requestsUrl = `${apiBase}/api/v1/generation-requests`;
  14  | 
  15  |   // Una cuenta nueva aísla los pedidos de esta ejecución.
  16  |   await page.goto('/registro');
  17  |   const password = randomUUID();
  18  |   await page.getByLabel('Nombre y apellido').fill('Prueba T072');
  19  |   await page.getByLabel('Correo electrónico').fill(`t072-${randomUUID()}@example.com`);
  20  |   await page.getByLabel('Contraseña', { exact: true }).fill(password);
  21  |   await page.getByLabel('Repite la contraseña').fill(password);
  22  | 
  23  |   const registering = page.waitForResponse((response) =>
  24  |     new URL(response.url()).pathname === '/api/v1/accounts'
  25  |       && response.request().method() === 'POST',
  26  |   );
  27  |   await page.getByRole('button', { name: 'Crear cuenta' }).click();
  28  | 
  29  |   const account = await registering;
  30  |   expect(account.status()).toBe(201);
  31  |   const { token } = await account.json();
  32  |   const headers = { Authorization: `Bearer ${token}` };
  33  | 
  34  |   const courseResponse = await page.request.post(`${apiBase}/api/v1/courses`, {
  35  |     headers,
  36  |     data: {
  37  |       code: 'T072',
  38  |       name: 'Redes T072',
  39  |       term: '2026-II',
  40  |       units: [{ title: 'TCP/IP' }, { title: 'UDP' }],
  41  |     },
  42  |   });
  43  |   expect(courseResponse.status()).toBe(201);
  44  |   const course = await courseResponse.json();
  45  |   const [tcp, udp] = course.units;
  46  |   const unitPath = `/courses/${course.id}/units/${tcp.id}`;
  47  | 
  48  |   await page.goto(`${unitPath}/material`);
  49  |   await page.locator('#material-file-input').setInputFiles({
  50  |     name: 'protocolos.txt',
  51  |     mimeType: 'text/plain',
  52  |     buffer: Buffer.from(MATERIAL, 'utf-8'),
  53  |   });
  54  |   await page.getByRole('button', { name: 'Subir material' }).click();
  55  |   await page.getByRole('button', { name: 'Procesar' }).click();
  56  |   await expect(page.getByText('procesado', { exact: true })).toBeVisible({ timeout: 60_000 });
  57  | 
  58  |   await page.getByRole('link', { name: 'Generación', exact: true }).click();
  59  |   const chat = page.getByRole('form', { name: 'Chat de Generación' });
  60  |   const input = chat.getByRole('textbox');
  61  |   const interpret = chat.getByRole('button', { name: 'Interpretar' });
  62  | 
  63  |   await input.fill('Quiero un recurso para la etapa Explorar');
  64  |   await interpret.click();
  65  |   await expect(chat.getByText('Elige un tipo de recurso para la etapa indicada.', { exact: false }))
  66  |     .toBeVisible();
  67  | 
  68  |   await input.fill('Para UDP, quiero un glosario');
  69  |   await interpret.click();
  70  |   await expect(chat.getByText('Unidad sugerida: UDP.', { exact: false })).toBeVisible();
  71  |   await expect(chat.getByText('Unidad activa: TCP/IP', { exact: true })).toBeVisible();
  72  |   await expect(page).toHaveURL(`${baseURL}${unitPath}/generation`);
  73  | 
  74  |   await input.fill('Para TCP/IP, quiero dos glosarios');
  75  |   await interpret.click();
> 76  |   await expect(page.getByRole('radio', { name: 'Glosario', exact: true })).toBeChecked();
      |                                                                            ^ Error: expect(locator).toBeChecked() failed
  77  | 
  78  |   const quantity = page.locator('select[name="quantity"]');
  79  |   await expect(quantity).toHaveValue('2');
  80  |   await quantity.selectOption('1');
  81  | 
  82  |   // GEN-P3: se planifica, se aprueba el plan y se genera desde él.
  83  |   await page.getByRole('button', { name: 'Planificar', exact: true }).click();
  84  |   await expect(page.getByRole('heading', { name: 'Revisa lo que vas a planificar' })).toBeVisible();
  85  |   await expect(page.getByText('Total: 1 recurso', { exact: true })).toBeVisible();
  86  | 
  87  |   async function listRequests(unitId: string) {
  88  |     const response = await page.request.get(requestsUrl, {
  89  |       headers,
  90  |       params: { unitId, active: 'false' },
  91  |     });
  92  |     expect(response.status()).toBe(200);
  93  |     return response.json();
  94  |   }
  95  | 
  96  |   const planning = page.waitForResponse((response) =>
  97  |     new URL(response.url()).pathname === '/api/v1/generation-plans'
  98  |       && response.request().method() === 'POST',
  99  |   );
  100 |   await page.getByRole('button', { name: 'Confirmar y planificar' }).click();
  101 |   const planned = await planning;
  102 |   expect(planned.status()).toBe(201);
  103 |   const plan = await planned.json();
  104 |   expect(plan).toMatchObject({ unitId: tcp.id, status: 'draft', inputs: { resourceTypes: [{ type: 'glosario', quantity: 1 }] } });
  105 | 
  106 |   await expect(page.getByRole('heading', { name: 'Plan de generación' })).toBeVisible();
  107 |   const generate = page.getByRole('button', { name: 'Generar', exact: true });
  108 |   await expect(generate).toBeDisabled();
  109 |   await page.getByRole('button', { name: 'Aprobar plan' }).click();
  110 |   await expect(generate).toBeEnabled();
  111 | 
  112 |   expect(await listRequests(tcp.id)).toHaveLength(0);
  113 | 
  114 |   const creating = page.waitForResponse((response) =>
  115 |     new URL(response.url()).pathname === '/api/v1/generation-requests'
  116 |       && response.request().method() === 'POST',
  117 |   );
  118 |   await generate.click();
  119 | 
  120 |   const created = await creating;
  121 |   expect(created.request().postDataJSON()).toEqual({ planId: plan.id, planVersion: plan.version });
  122 |   expect(created.status()).toBe(202);
  123 |   const order = await created.json();
  124 |   expect(order).toMatchObject({
  125 |     unitId: tcp.id,
  126 |     planId: plan.id,
  127 |     parameters: { resourceTypes: ['glosario'] },
  128 |   });
  129 | 
  130 |   const requests = await listRequests(tcp.id);
  131 |   expect(requests).toHaveLength(1);
  132 |   expect(requests[0]).toMatchObject({ id: order.id });
  133 |   expect(await listRequests(udp.id)).toHaveLength(0);
  134 | });
  135 | 
```