# Regresión del frontend — 16/12/2026

Resultados constatados en las capturas de la terminal, no transcripciones completas de logs.

| Comprobación | Resultado |
| --- | --- |
| Unitarias del editor | 11/11 aprobadas |
| Suite unitaria completa | 432/432 aprobadas; 53/53 archivos; 3.02 s |
| Compilación (`npm.cmd run build`) | Aprobada; Vite 2.03 s |
| Suite E2E con backend real | 3/3 aprobadas; 20.3 s |

La primera ejecución de Vitest con `VITE_API_URL` configurada para el backend real produjo 40 fallos y 392 pases. Al retirar temporalmente esa variable, las 432 pruebas pasaron sin modificaciones adicionales. La variable se restauró después.

## E2E con backend real (suite completa)

- QA-09: ocho escaneos de axe y descarga por teclado — 11.4 s.
- T072: interpreta, edita, planifica y genera un solo pedido — 1.7 s.
- Moodle XML: desde la cuenta nueva a la descarga, validada con el validador del backend — 5.0 s.

Estas ejecuciones son posteriores al reporte individual v4 y se realizaron con el generador por reglas.
