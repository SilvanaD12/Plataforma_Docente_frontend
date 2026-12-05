# QA-09 Accesibilidad del frontend

## Script y criterio

[e2e/accessibility.spec.ts](../../../../e2e/accessibility.spec.ts) analiza ocho vistas con axe y las etiquetas `wcag2a`, `wcag2aa`, `wcag21a` y `wcag21aa`. La prueba falla si encuentra infracciones serias o críticas. El segundo caso verifica la navegación por teclado, el foco visible y la descarga de Moodle XML.

## Entorno

Ejecución del 4 de diciembre de 2026, sobre el código base `389e3e662be11562f933af62b22d0878dd19f9c0` con la instrumentación de reporte de este cambio. Debian 13 (x86_64), Node.js 24.22.3, npm 11.19.1, Playwright 1.65.1, @axe-core/playwright 4.14.0 y Chromium 158.0.8127.0 (headless). Vite se ejecutó localmente y Playwright simuló las respuestas del backend.

## Cómo reproducir

Desde la raíz del frontend, en Bash:

```bash
set -o pipefail
npm ci
npx playwright install chromium
QA09_ATTACH_AXE=1 PLAYWRIGHT_PORT=5259 PLAYWRIGHT_JSON_OUTPUT_FILE=test-results/qa09-playwright.json \
  npx playwright test e2e/accessibility.spec.ts --project=chromium --workers=1 --reporter=list,json \
  2>&1 | tee docs/evidence/usabilidad-y-accesibilidad/QA-09/playwright.txt &&
node docs/evidence/usabilidad-y-accesibilidad/QA-09/extract-axe.mjs test-results/qa09-playwright.json
```

La corrida adjunta usó `QA09_CHROMIUM_PATH` para indicar el ejecutable local de Chromium. Con el Chromium que instala Playwright, esa variable se deja sin definir. El comando guarda la salida de consola en `playwright.txt`. El reporte JSON intermedio queda en `test-results/`, que está excluido de Git.

## Resultado y archivos

- [axe-results.json](axe-results.json) conserva el resultado completo de axe por vista, incluidos los resultados que requieren revisión manual. Se ejecutaron ocho escaneos con **0 infracciones serias o críticas**.
- [playwright.txt](playwright.txt) contiene la salida del recorrido. **2 pruebas aprobadas**, incluida la navegación por teclado.
- [extract-axe.mjs](extract-axe.mjs) extrae los adjuntos de axe del reporte JSON de Playwright y conserva el contenido de cada análisis.

## Resultados que requieren revisión manual

Axe registró cero infracciones de cualquier nivel en los ocho escaneos y cuatro resultados `incomplete`. Esta categoría indica que la comprobación automática no pudo decidir el resultado.

| Vista | Regla de axe | Qué queda por comprobar |
| --- | --- | --- |
| Generación | `color-contrast` | Medir el contraste del texto y del texto de ayuda o marcador en los dos campos de texto que señaló axe. |
| Revisión | `color-contrast` | Revisar el contraste de los indicadores de expansión visibles en secciones, tarjetas y citas, según su función en la interfaz. |
| Revisión | `label-content-name-mismatch` | Verificar el nombre accesible frente a las abreviaturas B, I, U y S. Los botones tienen nombres descriptivos en español, pero queda por comprobar cómo se reconocen con tecnologías de asistencia, incluido el control por voz. |
| Revisión | `aria-prohibited-attr` | Revisar la validez del `aria-label` en `.review-summary-bar` y cómo se anuncia el resumen en el lector de pantalla. |

La evidencia refleja las vistas y estados cubiertos por estas pruebas automatizadas.
