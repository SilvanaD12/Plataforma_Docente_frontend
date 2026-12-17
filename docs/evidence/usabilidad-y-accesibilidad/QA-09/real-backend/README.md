# QA-09 — Revalidación con backend real

## Alcance y entorno

Levantamiento de la observación del profesor sobre la prueba de accesibilidad realizada previamente con respuestas simuladas. Esta ejecución local del **16/12/2026 (America/Lima)** utiliza la API real en `http://127.0.0.1:8010`, frontend Vite en `http://localhost:5199`, SQLite temporal y `LLM_PROVIDER=rules`. No se evaluó Gemini ni producción. Chromium 159.0.8154.6 en Windows, viewport 1280 × 720, axe-core 4.14.0. Referencia frontend de partida: `f80eb95` más los cambios de esta rama.

Script: [e2e/real/accessibility.spec.ts](../../../../../e2e/real/accessibility.spec.ts). Tags: `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`. El criterio automatizado bloquea violaciones serias o críticas; los resultados `incomplete` se conservan.

La prueba crea una cuenta sintética, un curso y una unidad, procesa un material, interpreta una solicitud, planifica y genera una pregunta mediante reglas, revisa y aprueba el recurso, y navega por teclado hasta descargar el Moodle XML. Comprueba foco visible, extensión/nombre y presencia de `<quiz`, así como la vista Mis descargas.

## Resultados del reporte v4

| Vista | Reglas aprobadas | Violaciones | Reglas incomplete |
| --- | ---: | ---: | ---: |
| Inicio de sesión | 22 | 0 | 0 |
| Mis cursos | 15 | 0 | 0 |
| Material con documento procesado | 21 | 0 | 0 |
| Generación con chat interpretado | 26 | 0 | 1 |
| Vista previa de planificación | 30 | 0 | 0 |
| Revisión con un recurso pendiente | 27 | 0 | 2 |
| Exportación | 20 | 0 | 0 |
| Mis descargas | 18 | 0 | 0 |
| **Total (resultados regla-vista)** | **179** | **0** | **3** |

Una prueba aprobada, cero fallidas, cero omitidas; ocho escaneos. Duración de la prueba: 12,063 s; duración total del reporte: 14,133 s (redondeada).

- [axe-results.json](axe-results.json): ocho adjuntos de axe extraídos del reporte v4, con el correo sintético sustituido por un marcador genérico. No se incluye el HTML completo del reporte ni sus pasos de creación de credenciales.
- [contrast-results.json](contrast-results.json): los dos adjuntos originales de contraste complementario.
- [regression.md](regression.md): resultados de las pruebas generales y compilación, verificados mediante las capturas de consola.
- SHA-256 del ZIP fuente `QA09_reporte_v4.zip`: `9f1858cc60c45de838a9e2913d24015d66959f32d40d2d415bcc05e79bf6ccc6`.

## Revisión de las observaciones

| Observación | Hallazgo y tratamiento |
| --- | --- |
| `aria-prohibited-attr` | Se cambió el párrafo que contenía el resumen de estados por un grupo con nombre accesible (`div role="group"`). La regla dejó de aparecer como incomplete. |
| `label-content-name-mismatch` | Se incorporaron las letras visibles B, I, U y S al inicio de los nombres accesibles de los cuatro botones, conservando su descripción en español. La correspondencia se verificó en el HTML de axe; la herramienta aún no decide automáticamente la regla. No se probó control por voz ni lector de pantalla. |
| `color-contrast` (Generación) | Los dos campos presentan contraste de colores computados de 21:1 frente a 4.5:1. Axe señala un campo parcialmente oculto y otro vacío. La medición no determina el contraste de un placeholder ni la visibilidad del control oculto. |
| `color-contrast` (Revisión) | Los cinco indicadores tienen relaciones 14.923:1, 7.859:1, 16.404:1, 14.923:1 y 14.923:1, superiores a 3:1 (umbral utilizado para indicadores gráficos). |

La comprobación complementaria analiza colores computados y fondos sólidos de los ancestros; no certifica todo WCAG ni sustituye una inspección visual, de texto de ayuda o de tecnología asistiva. No se reclasifican los resultados `incomplete` como pases automáticos.

## Reproducción

Con la API local iniciada y las dependencias instaladas, desde PowerShell en la raíz del frontend:

```powershell
$env:VITE_API_URL = "http://127.0.0.1:8010"
$env:PLAYWRIGHT_HTML_OPEN = "never"
$env:PLAYWRIGHT_HTML_OUTPUT_DIR = "playwright-report-qa09-v4"
npx.cmd playwright test --project=real-backend e2e/real/accessibility.spec.ts --workers=1 --reporter=list,html
npx.cmd playwright show-report playwright-report-qa09-v4
```

Para las otras dos pruebas E2E del proyecto real, configurar también `BACKEND_REPO_DIR` y `BACKEND_PYTHON` según el README del frontend. Usar una base de pruebas y no producción.

La evidencia histórica del 04/12/2026 permanece en el [directorio QA-09](../README.md); la ejecución presente no la sobrescribe.
