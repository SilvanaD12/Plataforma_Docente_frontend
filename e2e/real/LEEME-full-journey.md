# Recorrido completo del docente (`full-journey.spec.ts`)

Una sola corrida contra el **backend real** produce toda la evidencia de la
prueba end-to-end y del documento de caja negra:

| Qué | Dónde |
| --- | --- |
| 31 capturas numeradas (franja con la respuesta HTTP, el commit y la fecha) | `docs/evidence/e2e/full-journey/capturas/` |
| Índice de capturas (respuesta, fecha, commit y nota de cada una) | `docs/evidence/e2e/full-journey/capturas/indice.csv` |
| Archivos exportados (Moodle XML, SCORM 1.2 y HTML) | `docs/evidence/e2e/full-journey/descargas/` |
| Casos que la interfaz no deja provocar, con la prueba de backend que los cubre | `docs/evidence/e2e/full-journey/pasos-no-alcanzados.md` |
| Errores y avisos del navegador | `docs/evidence/e2e/full-journey/consola-navegador.log` |
| Video y traza | `test-results/full-journey-…/video.webm` y `trace.zip` |

La corrida de referencia (17/12/2026, commit `07718cc`, `1 passed`) está
versionada en esa carpeta, con su video en `video-recorrido-completo.webm`.

## Requisitos

1. **Backend** en `http://127.0.0.1:8000`, contra PostgreSQL con la extensión
   `vector` (local o Neon). En Windows, desde `Plataforma_Docente_backend/backend`:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\arrancar-backend.ps1
   ```

   El script carga `backend/.env`, fija `LLM_PROVIDER=rules` y
   `LLM_TEMPERATURE=0` (corrida reproducible), comprueba la conexión a la base
   y arranca uvicorn. El backend **no lee `.env` por su cuenta**: sin
   `DATABASE_URL` en el entorno usa SQLite (`demo.db`) sin avisar.

2. **Frontend** en el puerto 5199, desde esta carpeta:

   ```powershell
   npm run dev -- --port 5199 --strictPort
   ```

3. **Navegadores de Playwright** instalados: `npx playwright install chromium`.

## Correr

Desde `Plataforma_Docente_frontend` (no desde el backend):

```powershell
$env:BACKEND_REPO_DIR="<ruta>\Plataforma_Docente_backend"
npx playwright test e2e/real/full-journey.spec.ts --project=real-backend --workers=1
```

- Tarda de 3 a 8 minutos. Agrega `--headed` para ver el navegador.
- En Windows, **no hagas clic dentro de las terminales** mientras corre: el
  modo de edición rápida («Seleccionar» en el título) congela el proceso.
- `BACKEND_REPO_DIR` apunta al repositorio del backend: de ahí sale el PDF de
  prueba (`backend/evaluation/corpus_t067/protocolos_tcp_udp.pdf`).

## Cómo funciona

- **Cada corrida crea una cuenta nueva** (`docente.<aaaammddhhmm>@plataformadocente.test`)
  y su propio curso, así que dos corridas no chocan. Para repetir una exacta:
  `$env:RUN_ID="202612171800"`.
- El bloqueo por intentos (429) se provoca con **otro correo**
  (`bloqueo.<RUN_ID>@…`): el bloqueo es por correo e IP, y la cuenta de la
  corrida queda libre.
- **Los textos de la interfaz están en `e2e/selectores.ts`**, tomados del código
  de `src/features/`. Si la interfaz cambia un texto, se corrige ahí.
- `e2e/utils/evidencia.ts` dibuja la franja de cada captura y escribe el índice.
- El camino principal (registro → curso → material → plan → generación →
  revisión → exportación) **detiene la prueba si falla**. Los casos de error
  que la interfaz no deja alcanzar **no la detienen**: se capturan con una nota
  amarilla que lo explica y quedan en `pasos-no-alcanzados.md`.
- La importación desde Wikipedia (captura 15) se hace **al final** a propósito:
  su contenido cambia con el tiempo y, antes de generar, alteraría la evidencia.
- Cada corrida borra las capturas y descargas de la anterior.

## Si falla

| Síntoma | Causa | Qué hacer |
| --- | --- | --- |
| `No encuentro el material …` | Falta `BACKEND_REPO_DIR` | Definirla como arriba |
| El login responde 503 «No se pudo guardar ni consultar» | Backend en SQLite | Arrancarlo con `arrancar-backend.ps1` |
| `Executable doesn't exist at …chrome.exe` | Se corrió desde el backend | Correr desde `Plataforma_Docente_frontend` |
| Una sección «no cargó» | Vite recargando o error de la app | Ver `consola-navegador.log` y repetir |
| La prueba no avanza y el título dice «Seleccionar» | Modo de edición rápida | `Esc` en esa terminal |

## Documento de caja negra

`docs/evidence/caja-negra/llenar_caja_negra.py`, en el repositorio del backend,
rellena el documento con las capturas y el índice de una corrida nueva.
