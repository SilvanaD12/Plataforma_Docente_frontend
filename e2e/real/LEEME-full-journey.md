# Recorrido completo: cómo correrlo

Una corrida produce el video del end-to-end, las 31 capturas del documento de
caja negra y un índice CSV con fecha y commit de cada captura.

## 1. Qué es `playwright.config.ts` y qué hay que tocarle

Es el archivo de configuración de Playwright. Está en la **raíz del repositorio
del frontend**, al lado de `package.json`. Playwright lo lee solo cada vez que
corres una prueba: ahí dentro está contra qué navegador corre, contra qué URL,
y si graba video o no.

Dentro tiene una lista llamada `projects`. Cada «proyecto» es una forma distinta
de correr las mismas pruebas. **Tu repositorio ya tiene uno que se llama `real-backend`.** Lo comprobé en tu
`playwright.config.ts`: existe, tiene `testDir: './e2e/real'` y un timeout de
240 segundos. No hay que crearlo, solo añadirle cuatro líneas.

Por eso el script va en `e2e/real/full-journey.spec.ts` y no en `e2e/`: el
proyecto `chromium` ignora todo lo que esté bajo `real/`, y el proyecto
`real-backend` solo mira esa carpeta.

### Cómo encontrarlo

```
cd <carpeta del frontend>
code playwright.config.ts
```

Si no se abre, búscalo con `dir playwright.config.*` en Windows. Puede llamarse
`.ts` o `.js`; da igual, el cambio es el mismo.

### Qué vas a ver

Busca el bloque `projects: [` y dentro de él la entrada cuyo `name` sea
`"real-backend"`. Se parecerá a esto:

```ts
projects: [
  { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  {
    name: "real-backend",
    use: {
      ...devices["Desktop Chrome"],
      baseURL: "http://localhost:5173",
    },
  },
],
```

### Qué le añades

Dentro de `use:` de **ese** proyecto, pega estas cuatro líneas. No borres lo que
ya está:

```ts
      viewport: { width: 1440, height: 900 },
      video: "on",
      trace: "on",
      launchOptions: { slowMo: 250 },
```

Queda así:

```ts
  {
    name: "real-backend",
    use: {
      ...devices["Desktop Chrome"],
      baseURL: "http://localhost:5173",
      viewport: { width: 1440, height: 900 },
      video: "on",
      trace: "on",
      launchOptions: { slowMo: 250 },
    },
  },
```

Cuida las comas: cada línea termina en coma, y la última antes del `}` también
puede llevarla. Si te equivocas, Playwright te lo dice al arrancar con un error
de sintaxis en esa línea.

### Para qué sirve cada una

| Línea | Qué hace |
| --- | --- |
| `viewport` | Fija el tamaño de la ventana para que las 31 capturas salgan todas iguales |
| `video: "on"` | **Graba la corrida.** De aquí sale el video del end-to-end que falta. No tienes que grabar la pantalla aparte |
| `trace: "on"` | Guarda un registro que te deja ver paso a paso qué pasó si algo falla |
| `slowMo: 250` | Hace que el navegador vaya un cuarto de segundo más lento por acción. Solo afecta al video: sin esto la corrida va tan rápido que no se ve nada |

### Si no encuentras el proyecto `real-backend`

Entonces añade la entrada entera dentro de `projects: [ ... ]`, separada por
coma de la anterior:

```ts
  {
    name: "real-backend",
    use: {
      ...devices["Desktop Chrome"],
      baseURL: process.env.E2E_BASE_URL ?? "http://localhost:5173",
      viewport: { width: 1440, height: 900 },
      video: "on",
      trace: "on",
      screenshot: "off",
      launchOptions: { slowMo: 250 },
    },
  },
```

`screenshot: "off"` está a propósito: las capturas las toma el script con su
numeración, y si Playwright también las toma por su cuenta se mezclan con las
tuyas.

### Cómo compruebas que quedó bien

```
npx playwright test --list --project=real-backend
```

Si lista las pruebas sin error, la configuración está bien escrita. Si da un
error de sintaxis, es una coma.

## 2. Preparar los dos archivos de prueba

```
mkdir -p e2e/fixtures
# una imagen cualquiera, para el caso de tipo no permitido
cp <cualquier>.jpg e2e/fixtures/imagen.jpg
# un PDF de más de 25 MB, para el 413
```

## 3. Ajustar `e2e/selectores.ts`

Es el único archivo que depende de cómo está escrito el frontend hoy. Si un
componente ya tiene `data-testid`, pon ese; si no, deja el texto visible.

## 4. Levantar el backend real

No la API simulada. Las capturas con datos simulados son justamente lo que el
profesor observó.

```
docker compose -f backend/docker-compose.yml up -d --wait db
docker compose -f backend/docker-compose.yml run --rm dbmate up
LLM_TEMPERATURE=0 LLM_MODEL=gemini-3.5-flash-lite uvicorn platform5e.main:app --port 8000
npm run dev   # en el frontend
```

`LLM_TEMPERATURE=0` importa: sin eso dos corridas dan textos distintos y la
concordancia que el profesor mide se cae.

## 5. Correr

```
git rev-parse --short HEAD     # déjalo visible antes de lanzar
npm run test:e2e:real -- e2e/real/full-journey.spec.ts --workers=1
```

## 6. Qué queda y dónde

| Qué | Dónde |
| --- | --- |
| 31 capturas numeradas | `docs/evidence/e2e/full-journey/capturas/` |
| Índice con fecha y commit | `.../capturas/indice.csv` |
| Archivos exportados | `docs/evidence/e2e/full-journey/descargas/` |
| Video `.webm` | `test-results/` → subir a YouTube no listado |
| Reporte HTML | `playwright-report/` |

## Lo que hay que mirar antes de darlo por bueno

**Las capturas 21 a 24 son casos de error que la interfaz quizá no deje
alcanzar.** Plan no aprobado, versión vieja, evidencia obsoleta y tercer pedido
activo se provocan fácil por API, pero si el frontend deshabilita el botón, no
hay pantalla que capturar. Si pasa eso, documenta esos cuatro con la salida de
las pruebas de backend que ya los cubren (CP-PLAN-06, CP-PLAN-07, CP-GEN-07) y
dilo en el documento. Reemplazar la captura por la salida de pytest es
correcto; inventar la pantalla, no.

**La captura 17 tiene el mismo caso.** Si la interfaz ya filtra los tipos por
modalidad, ese error solo existe por API.

**El bloqueo del paso 06 dura 15 minutos.** Después de provocar el 429, el
mismo correo no puede iniciar sesión. O esperas, o corres con
`E2E_EMAIL_ALTERNO` apuntando a una segunda cuenta. Lo que elijas, déjalo
escrito en el documento: el profesor va a repetir la corrida.

**La captura 26 es la más importante de todas.** Tiene que verse qué generador
redactó, el modelo o las reglas. Si la interfaz no lo muestra hoy, hay que
añadir ese aviso antes de correr: sin él no se puede defender el determinismo.
