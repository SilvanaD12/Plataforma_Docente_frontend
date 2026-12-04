# QA-09 Accesibilidad del frontend

## Script y criterio

[e2e/accessibility.spec.ts](../../../e2e/accessibility.spec.ts) analiza ocho vistas con axe y las etiquetas `wcag2a`, `wcag2aa`, `wcag21a` y `wcag21aa`. La prueba falla si encuentra infracciones serias o críticas. El segundo caso verifica la navegación por teclado, el foco visible y la descarga de Moodle XML.

## Entorno

Ejecución del 4 de diciembre de 2026, sobre el código base `389e3e662be11562f933af62b22d0878dd19f9c0` con la instrumentación de reporte de este cambio. Debian 13 (x86_64), Node.js 24.22.3, npm 11.19.1, Playwright 1.65.1, @axe-core/playwright 4.14.0 y Chromium 158.0.8127.0 (headless). Vite se ejecutó localmente y Playwright simuló las respuestas del backend.

## Cómo reproducir

Desde la raíz del frontend, en Bash:

```bash
npm ci
npx playwright install chromium
QA09_ATTACH_AXE=1 PLAYWRIGHT_PORT=5259 PLAYWRIGHT_JSON_OUTPUT_FILE=qa09-playwright.json \
  npx playwright test e2e/accessibility.spec.ts --project=chromium --workers=1 --reporter=list,json
node docs/evidence/QA-09/extract-axe.mjs qa09-playwright.json
```

La corrida adjunta usó `QA09_CHROMIUM_PATH` para indicar el ejecutable local de Chromium. Con el Chromium que instala Playwright, esa variable se deja sin definir. Para guardar la salida de consola por separado, se puede redirigir el comando de Playwright a `docs/evidence/QA-09/playwright.txt`.

## Resultado y archivos

- [axe-results.json](axe-results.json) conserva el resultado completo de axe por vista, incluidos los resultados que requieren revisión manual. Se ejecutaron ocho escaneos con **0 infracciones serias o críticas**.
- [playwright.txt](playwright.txt) contiene la salida del recorrido. **2 pruebas aprobadas**, incluida la navegación por teclado.
- [extract-axe.mjs](extract-axe.mjs) extrae los adjuntos de axe del reporte JSON de Playwright y conserva el contenido de cada análisis.

La evidencia refleja las vistas y estados cubiertos por estas pruebas automatizadas.
