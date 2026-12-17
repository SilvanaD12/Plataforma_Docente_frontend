/**
 * Utilidades de evidencia.
 *
 * Resuelven las dos reglas que el profesor pidió y que Playwright no da solo:
 *   - que en toda captura de un caso de error se vea el código HTTP;
 *   - que cada captura quede numerada, fechada y con el commit a la vista.
 *
 * No hay que tocar este archivo.
 */

import { Page, TestInfo, expect } from "@playwright/test";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const CARPETA_CAPTURAS = "docs/evidence/e2e/full-journey/capturas";

let commitCache: string | null = null;
function commit(): string {
  if (commitCache === null) {
    try {
      commitCache = execSync("git rev-parse --short HEAD").toString().trim();
    } catch {
      commitCache = "sin-git";
    }
  }
  return commitCache;
}

type Respuesta = { metodo: string; ruta: string; estado: number; codigo?: string };

/**
 * Engancha la página y guarda la última respuesta de la API. Llamar una vez
 * por test, antes de navegar.
 */
export function observarApi(page: Page): { ultima: () => Respuesta | null } {
  let ultima: Respuesta | null = null;

  page.on("response", async (res) => {
    const url = res.url();
    if (!url.includes("/api/v1") && !url.endsWith("/health")) return;
    let codigo: string | undefined;
    if (res.status() >= 400) {
      try {
        const cuerpo = await res.json();
        codigo = cuerpo?.error?.code ?? cuerpo?.detail?.code;
      } catch {
        /* respuesta sin cuerpo JSON */
      }
    }
    ultima = {
      metodo: res.request().method(),
      ruta: new URL(url).pathname,
      estado: res.status(),
      codigo,
    };
  });

  return { ultima: () => ultima };
}

/**
 * Dibuja una franja sobre la página con la última respuesta de la API, el
 * commit y la fecha, y toma la captura. La franja se quita después, así que no
 * estorba a los pasos siguientes.
 */
export async function captura(
  page: Page,
  numero: number,
  slug: string,
  info: TestInfo,
  respuesta: Respuesta | null,
) {
  const nn = String(numero).padStart(2, "0");
  const nombre = `${nn}-${slug}.png`;
  const entorno = new URL(page.url()).host;
  const fecha = new Date().toLocaleString("es-PE", { timeZone: "America/Lima" });

  const linea = respuesta
    ? `${respuesta.metodo} ${respuesta.ruta} → ${respuesta.estado}${respuesta.codigo ? " " + respuesta.codigo : ""}`
    : "sin llamada a la API en este paso";

  await page.evaluate(
    ([texto, pie]) => {
      const d = document.createElement("div");
      d.id = "__evidencia__";
      d.style.cssText =
        "position:fixed;top:0;left:0;right:0;z-index:2147483647;" +
        "background:#111;color:#fff;font:13px/1.5 monospace;padding:6px 12px;" +
        "display:flex;justify-content:space-between;gap:24px;";
      d.innerHTML = `<span>${texto}</span><span>${pie}</span>`;
      document.body.appendChild(d);
    },
    [linea, `commit ${commit()} · ${entorno} · ${fecha}`],
  );

  const destino = path.join(CARPETA_CAPTURAS, nombre);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  await page.screenshot({ path: destino, fullPage: true });

  await page.evaluate(() => document.getElementById("__evidencia__")?.remove());

  // Queda también adjunta al reporte HTML de Playwright.
  await info.attach(nombre, { path: destino, contentType: "image/png" });

  registrar(nn, slug, linea, entorno, fecha);
}

const INDICE = path.join(CARPETA_CAPTURAS, "indice.csv");
function registrar(nn: string, slug: string, linea: string, entorno: string, fecha: string) {
  fs.mkdirSync(path.dirname(INDICE), { recursive: true });
  if (!fs.existsSync(INDICE)) {
    fs.writeFileSync(INDICE, "captura,slug,respuesta,entorno,fecha,commit\n");
  }
  const fila = [`${nn}-${slug}.png`, slug, linea, entorno, fecha, commit()]
    .map((c) => `"${String(c).replace(/"/g, '""')}"`)
    .join(",");
  fs.appendFileSync(INDICE, fila + "\n");
}

/** Comprueba el código HTTP de la última respuesta de la API. */
export function esperarEstado(respuesta: Respuesta | null, estado: number, codigo?: string) {
  expect(respuesta, "no se registró ninguna respuesta de la API").not.toBeNull();
  expect(respuesta!.estado).toBe(estado);
  if (codigo) expect(respuesta!.codigo).toBe(codigo);
}
