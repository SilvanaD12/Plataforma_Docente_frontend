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

**La corrección de estas dos pruebas se trata en un PR aparte** (rama `test/fix-real-backend-e2e`). Este PR solo
guarda la ejecución del 9 de diciembre con sus dos fallos; en las salidas solo se anonimizaron rutas (ver abajo).

Las dos pruebas se corrigieron en el PR #47: ver la [corrida del 11/12/2026](#corrida-del-11122026), con 2 de 2.

## Corrida del 11/12/2026

Nueva ejecución de las dos pruebas de Playwright con backend real (`e2e/real/`), después de actualizarlas a la interfaz
actual. Rama `test/fix-real-backend-e2e`, sobre `main` en `dc30a66`, con los cambios de las dos pruebas aplicados (después
quedaron en el commit `8df8d44`). No se cambió código de la aplicación.

| Suite | Resultado | Salida |
|---|---|---|
| Playwright, proyecto `real-backend` | **2 de 2 aprobadas** (28,0 s) | [`frontend-playwright-real-backend-20261211-dc30a66.txt`](frontend-playwright-real-backend-20261211-dc30a66.txt), [`.xml`](frontend-playwright-real-backend-20261211-dc30a66.xml) |
| Playwright, proyecto `chromium` (API simulada) | 21 de 21 aprobadas (1,1 min) | No se guardó; solo para comprobar que no se rompió nada |
| Vitest | 432 de 432 aprobadas en 53 archivos | No se guardó; solo para comprobar que no se rompió nada |

Qué cambió en las pruebas:

- `e2e/real/moodle-export.spec.ts`: después de aprobar, comprueba la barra `Pendientes (0) · Aprobados (1) ·
  Descartados (0)`, abre la sección «Aprobados» (plegada por defecto desde REV-P5) y busca el sello «Aprobado» de la
  tarjeta. Después descarga el Moodle XML desde la interfaz, lo valida con el validador del backend
  (`backend/tests/support/moodle_xml_validator.py`) y comprueba que la respuesta correcta tenga `fraction="100"`.
- `e2e/real/generation-chat.spec.ts`: antes de comprobar que el glosario quedó elegido, abre el grupo «Explicar (1)» del
  selector de tipos por etapa, donde está el botón de opción «Glosario».

Entorno: backend local en `http://127.0.0.1:8010` (código de `main`, `ccc8c53`) con SQLite temporal,
`LLM_PROVIDER=rules`, `TOPIC_SEARCH_ENABLED=false`, `CORS_ALLOWED_ORIGINS=http://localhost:5199` y sin claves de IA.
Nada se ejecutó contra producción. No se generaron trazas, porque Playwright solo las guarda cuando una prueba falla,
y las salidas no contienen la contraseña de las cuentas de prueba ni rutas del equipo.

## Anonimización (11/12/2026)

En las salidas `.txt` y `.xml` se reemplazó la ruta local del repositorio en el equipo de la ejecución (que incluía la
unidad y el nombre de carpeta del usuario) por el marcador `<repo-frontend>`, en sus dos formas (`\` y `/`):

- `frontend-vitest-20261209-dc30a66.txt`: la línea `RUN` de Vitest, las pilas de llamadas de una advertencia de React
  Router y la línea final `JUNIT report written to …` (13 reemplazos);
- `frontend-playwright-real-backend-20261209-dc30a66.txt`: las dos líneas `at …spec.ts` de los fallos (2);
- `frontend-vitest-20261209-dc30a66.xml`: las mismas pilas de llamadas (11). Ahí el marcador va escrito
  `&lt;repo-frontend&gt;` para que el XML siga siendo válido. Además, el atributo `hostname` de las suites, que tenía el
  nombre del equipo, pasó a `<equipo>` (53 suites);
- `frontend-playwright-real-backend-20261209-dc30a66.xml`: las dos líneas `at …spec.ts`, dentro de CDATA (2).

Los resultados, los tiempos y el resto del texto no cambiaron. Los dos `.xml` siguen siendo XML válido y conservan sus
conteos: Vitest, 432 pruebas, 0 failures, 0 errors y 0 skipped; Playwright con backend real, 2 pruebas, 2 failures,
0 errors y 0 skipped.

## Cómo repetirlo

En PowerShell. Antes de cada bloque, cambia las variables del principio por las rutas de tu equipo.

```powershell
# Carpeta de este repositorio (Plataforma_Docente_frontend) en tu equipo:
$FrontendDir = "C:\ruta\a\Plataforma_Docente_frontend"
cd $FrontendDir
$out = "docs\evidence\revision-exportacion"
npx vitest run --pool=threads --maxWorkers=2 --reporter=verbose --reporter=junit --outputFile.junit="$out\frontend-vitest-AAAAMMDD-COMMIT.xml" *> "$out\frontend-vitest-AAAAMMDD-COMMIT.txt"

$env:PLAYWRIGHT_JUNIT_OUTPUT_NAME = "$out\frontend-playwright-chromium-AAAAMMDD-COMMIT.xml"
npx playwright test --project=chromium --reporter=list,junit *> "$out\frontend-playwright-chromium-AAAAMMDD-COMMIT.txt"
```

Para `real-backend`, primero se levanta el backend local en otra consola (nunca contra la API publicada):

```powershell
# Carpeta del repositorio Plataforma_Docente_backend en tu equipo:
$BackendDir = "C:\ruta\a\Plataforma_Docente_backend"
# Base SQLite temporal: un archivo nuevo fuera de los repositorios (aquí, en la carpeta temporal de Windows):
$TempDb = "$env:TEMP\rev-real-backend.db"
cd "$BackendDir\backend"
$env:DATABASE_URL = "sqlite:///" + $TempDb.Replace('\', '/')
$env:LLM_PROVIDER = "rules"
$env:TOPIC_SEARCH_ENABLED = "false"
$env:CORS_ALLOWED_ORIGINS = "http://localhost:5199"
.\.venv\Scripts\python.exe -m uvicorn platform5e.main:app --app-dir src --port 8010
```

Y luego, en la consola del frontend:

```powershell
# Las mismas dos carpetas de los bloques anteriores:
$FrontendDir = "C:\ruta\a\Plataforma_Docente_frontend"
$BackendDir = "C:\ruta\a\Plataforma_Docente_backend"
cd $FrontendDir
$out = "docs\evidence\revision-exportacion"
$env:VITE_API_URL = "http://127.0.0.1:8010"
$env:BACKEND_REPO_DIR = $BackendDir                                          # lo usa e2e/real/moodle-export.spec.ts
$env:BACKEND_PYTHON = "$BackendDir\backend\.venv\Scripts\python.exe"         # Python del backend, para validar el XML
$env:PLAYWRIGHT_JUNIT_OUTPUT_NAME = "$out\frontend-playwright-real-backend-AAAAMMDD-COMMIT.xml"
npx playwright test --project=real-backend --reporter=list,junit *> "$out\frontend-playwright-real-backend-AAAAMMDD-COMMIT.txt"
```

Al terminar, se puede borrar el archivo de `$TempDb`.
