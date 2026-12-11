# Pruebas de Revisión y Exportación en el frontend (REV-01)

## Corrida del 11/12/2026

Nueva ejecución de las dos pruebas de Playwright con backend real (`e2e/real/`), después de actualizarlas a la interfaz
actual. Rama `test/fix-real-backend-e2e`, sobre `main` en `dc30a66`, con los cambios de las dos pruebas todavía sin
commit. No se cambió código de la aplicación.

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
