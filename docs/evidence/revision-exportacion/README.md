# Pruebas de Revisión y Exportación en el frontend (REV-01)

Ejecución del 9 de diciembre de 2026 sobre el commit `dc30a66` (`main`), sin cambios locales. La tabla de casos
funcionales CP-REV y el mapeo a cada prueba están en el backend:
[`docs/evidence/revision-exportacion/casos-CP-REV.md`](https://github.com/SilvanaD12/Plataforma_Docente_backend/blob/main/docs/evidence/revision-exportacion/casos-CP-REV.md).

## Resultados

| Suite | Tipo | Resultado | Salida |
|---|---|---|---|
| Vitest (todo el proyecto) | Unitarias del frontend | 432 aprobadas en 53 archivos, 0 fallidas (44,18 s). 211 son de `src/features/export` (23) y `src/features/review` (188) | [`frontend-vitest-20261209-dc30a66.txt`](frontend-vitest-20261209-dc30a66.txt), [`.xml`](frontend-vitest-20261209-dc30a66.xml) |
| Playwright, proyecto `chromium` | E2E de interfaz con API simulada (`mockApi`, `page.route`) | 21 aprobadas, 0 fallidas (1,2 min) | [`frontend-playwright-chromium-20261209-dc30a66.txt`](frontend-playwright-chromium-20261209-dc30a66.txt), [`.xml`](frontend-playwright-chromium-20261209-dc30a66.xml) |
| Playwright, proyecto `real-backend` | E2E de interfaz con el backend real local | **0 de 2: las 2 fallan** (no se corrigieron) | [`frontend-playwright-real-backend-20261209-dc30a66.txt`](frontend-playwright-real-backend-20261209-dc30a66.txt), [`.xml`](frontend-playwright-real-backend-20261209-dc30a66.xml), [`real-backend-fallos/`](real-backend-fallos/) |

### Qué usa cada prueba de Playwright

| Archivo | Backend | Pruebas |
|---|---|---|
| `e2e/review.spec.ts` | API simulada | REV-P5 (secciones, tarjetas, citas, cambios sin guardar) y catálogo de tipos |
| `e2e/demo.spec.ts` | API simulada | Recorrido Material → Generación → Revisión → Exportación; aviso `NO_APPROVED_RESOURCES` |
| `e2e/accessibility.spec.ts` | API simulada | QA-09, incluida la descarga del Moodle XML con teclado |
| `e2e/course-removals.spec.ts`, `course-uniqueness.spec.ts`, `generation-plan.spec.ts`, `unit-overview.spec.ts` | API simulada | Otros módulos (se ejecutaron con el proyecto `chromium`) |
| `e2e/real/moodle-export.spec.ts` | Backend real local | Cuenta nueva → curso → material → plan → generación → aprobación → Moodle XML validado |
| `e2e/real/generation-chat.spec.ts` | Backend real local | T072: chat de Generación, plan y un solo pedido |

Ninguna de las dos pruebas de `e2e/real/` necesita Gemini: el backend corrió con `LLM_PROVIDER=rules`, y la
interpretación del chat es determinista. Las dos se ejecutaron.

### Fallos con backend real

- `moodle-export.spec.ts:100`: `getByText('Aprobado', { exact: true })` no aparece. La página muestra
  `Pendientes (0) · Aprobados (1) · Descartados (0)`: la aprobación se guardó, pero desde REV-P5 la tarjeta pasa a la
  sección «Aprobados», plegada por defecto. No se llegó a descargar ni validar el Moodle XML.
- `generation-chat.spec.ts:76`: no encuentra el botón de opción «Glosario». La página muestra «Glosario · Explicar» y el
  grupo «Explicar (1)»: el chat eligió el glosario, pero el selector ahora agrupa los tipos por etapa.

Diagnóstico probable: las dos pruebas quedaron desfasadas respecto de la interfaz actual. En `real-backend-fallos/`
están el estado de la página (`error-context.md`) y la captura de cada fallo. Las trazas no se copiaron porque
registran la contraseña generada para la cuenta de prueba.

## Cómo repetirlo

En PowerShell, desde la raíz de este repositorio:

```powershell
$out = "docs\evidence\revision-exportacion"
npx vitest run --pool=threads --maxWorkers=2 --reporter=verbose --reporter=junit --outputFile.junit="$out\frontend-vitest-AAAAMMDD-COMMIT.xml" *> "$out\frontend-vitest-AAAAMMDD-COMMIT.txt"

$env:PLAYWRIGHT_JUNIT_OUTPUT_NAME = "$out\frontend-playwright-chromium-AAAAMMDD-COMMIT.xml"
npx playwright test --project=chromium --reporter=list,junit *> "$out\frontend-playwright-chromium-AAAAMMDD-COMMIT.txt"
```

Para `real-backend`, primero se levanta el backend local en otra consola, desde `Plataforma_Docente_backend\backend`
(nunca contra la API publicada):

```powershell
$env:DATABASE_URL = "sqlite:///C:/Temp/ta002.db"
$env:LLM_PROVIDER = "rules"
$env:TOPIC_SEARCH_ENABLED = "false"
$env:CORS_ALLOWED_ORIGINS = "http://localhost:5199"
.\.venv\Scripts\python.exe -m uvicorn platform5e.main:app --app-dir src --port 8010
```

Y luego, en este repositorio:

```powershell
$env:VITE_API_URL = "http://127.0.0.1:8010"
$env:BACKEND_REPO_DIR = "E:\Juan_Ciclo_2026\tallerintegrador\Plataforma_Docente_backend"
$env:BACKEND_PYTHON = "E:\Juan_Ciclo_2026\tallerintegrador\Plataforma_Docente_backend\backend\.venv\Scripts\python.exe"
$env:PLAYWRIGHT_JUNIT_OUTPUT_NAME = "$out\frontend-playwright-real-backend-AAAAMMDD-COMMIT.xml"
npx playwright test --project=real-backend --reporter=list,junit *> "$out\frontend-playwright-real-backend-AAAAMMDD-COMMIT.txt"
```
