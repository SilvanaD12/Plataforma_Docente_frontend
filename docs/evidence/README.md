# Evidencia por tipo de prueba

La evidencia de ejecución del frontend se agrupa por tipo de prueba, igual que en el backend. Cada carpeta de atributo (`QA-XX`) conserva su contenido tal como se registró: README, logs, informes y resultados.

El atributo y el responsable salen de la tabla consolidada del informe final de atributos de calidad del backend (`specs/005-atributos-calidad/report.md`). El índice del resto de la evidencia, la del backend, está en [Plataforma_Docente_backend/docs/evidence](https://github.com/SilvanaD12/Plataforma_Docente_backend/tree/main/docs/evidence).

| Tipo de prueba | Carpetas | Atributo ISO/IEC 25010 | Responsable |
| --- | --- | --- | --- |
| Usabilidad y accesibilidad | [QA-09](usabilidad-y-accesibilidad/QA-09/), [QA-10](usabilidad-y-accesibilidad/QA-10/), [QA-14](usabilidad-y-accesibilidad/QA-14/) | Usabilidad / Accesibilidad (QA-09); Eficiencia de desempeño y Seguridad (QA-10); Usabilidad / Eficiencia de desempeño (QA-14) | Silvana (QA-09, QA-10 y QA-14) |
| Pruebas funcionales de Revisión y Exportación | [revision-exportacion](revision-exportacion/) | Adecuación funcional (casos CP-REV; la tabla está en el backend) | Juan |

## Rutas dentro de logs y resultados

Los logs crudos y los resultados (`axe-results.json`, `playwright.txt`, `build.txt`, `npm-audit.json` y los demás) no se modificaron al reorganizar las carpetas: son registros de lo que se ejecutó. Si alguno menciona una ruta `docs/evidence/<ID>/…`, es la ruta de la ejecución original. La ruta actual es `docs/evidence/<tipo>/<ID>/…`.
