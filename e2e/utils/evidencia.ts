/**
 * Utilidades de evidencia.
 *
 * Resuelven las dos reglas que el profesor pidió y que Playwright no da solo:
 *   - que en toda captura de un caso de error se vea el código HTTP;
 *   - que cada captura quede numerada, fechada y con el commit a la vista.
 */

import { Page, TestInfo, expect } from "@playwright/test";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const CARPETA_CAPTURAS = "docs/evidence/e2e/full-journey/capturas";

let commitCache: string | null = null;
export function commit(): string {
  if (commitCache === null) {
    try {
      commitCache = execSync("git rev-parse --short HEAD").toString().trim();
    } catch {
      commitCache = "sin-git";
    }
  }
  return commitCache;
}

export type Respuesta = { metodo: string; ruta: string; estado: number; codigo?: string };

/** Engancha la página y guarda la última respuesta de la API. */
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
 * Dibuja una franja con la última respuesta de la API, el commit y la fecha
 * (y una nota opcional), toma la captura y quita la franja.
 */
export async function captura(
  page: Page,
  numero: number,
  slug: string,
  info: TestInfo,
  respuesta: Respuesta | null,
  nota?: string,
) {
  const nn = String(numero).padStart(2, "0");
  const nombre = `${nn}-${slug}.png`;
  const entorno = new URL(page.url()).host;
  const fecha = new Date().toLocaleString("es-PE", { timeZone: "America/Lima" });

  const linea = respuesta
    ? `${respuesta.metodo} ${respuesta.ruta} → ${respuesta.estado}${respuesta.codigo ? " " + respuesta.codigo : ""}`
    : "sin llamada a la API en este paso";

  // Con la página arriba, la franja fija queda en la parte superior de la captura de página completa.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(
    ([texto, pie, extra]) => {
      const caja = document.createElement("div");
      caja.id = "__evidencia__";
      caja.style.cssText =
        "position:fixed;top:0;left:0;right:0;z-index:2147483647;font:13px/1.5 monospace;";
      const fila = document.createElement("div");
      fila.style.cssText =
        "background:#111;color:#fff;padding:6px 12px;display:flex;justify-content:space-between;gap:24px;";
      const a = document.createElement("span");
      a.textContent = texto;
      const b = document.createElement("span");
      b.textContent = pie;
      fila.append(a, b);
      caja.append(fila);
      if (extra) {
        const n = document.createElement("div");
        n.style.cssText = "background:#fff3c4;color:#222;padding:4px 12px;";
        n.textContent = extra;
        caja.append(n);
      }
      document.body.appendChild(caja);
    },
    [linea, `commit ${commit()} · ${entorno} · ${fecha}`, nota ?? ""] as const,
  );

  const destino = path.join(CARPETA_CAPTURAS, nombre);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  await page.screenshot({ path: destino, fullPage: true });

  await page.evaluate(() => document.getElementById("__evidencia__")?.remove());

  await info.attach(nombre, { path: destino, contentType: "image/png" });

  registrar(nn, slug, linea, entorno, fecha, nota ?? "");
}

const INDICE = path.join(CARPETA_CAPTURAS, "indice.csv");
function registrar(nn: string, slug: string, linea: string, entorno: string, fecha: string, nota: string) {
  fs.mkdirSync(path.dirname(INDICE), { recursive: true });
  if (!fs.existsSync(INDICE)) {
    fs.writeFileSync(INDICE, "\uFEFFcaptura,slug,respuesta,entorno,fecha,commit,nota\n");
  }
  const fila = [`${nn}-${slug}.png`, slug, linea, entorno, fecha, commit(), nota]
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
