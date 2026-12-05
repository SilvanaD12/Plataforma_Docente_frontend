# QA-10 Presupuesto de JavaScript y auditoría de dependencias

## Scripts y criterios

El script [check-initial-bundle.mjs](../../../../scripts/check-initial-bundle.mjs) lee el manifiesto de Vite, suma el tamaño gzip del JavaScript de las entradas y sus importaciones estáticas y verifica el límite de **menos de 200.000 bytes**. La segunda comprobación ejecuta `npm audit --audit-level=high`, con fallo si npm reporta vulnerabilidades altas o críticas.

## Entorno

Ejecución del 4 de diciembre de 2026. Frontend en `389e3e662be11562f933af62b22d0878dd19f9c0`, Debian 13 (x86_64), Node.js 24.22.3, npm 11.19.1 y Vite 6.4.6. Se instalaron las dependencias del `package-lock.json` con `npm ci`. La auditoría consultó el registro de npm durante la ejecución.

## Cómo reproducir

Desde la raíz del frontend, en Bash:

```bash
npm ci
npm run build > docs/evidence/usabilidad-y-accesibilidad/QA-10/build.txt 2>&1
npm run check:bundle > docs/evidence/usabilidad-y-accesibilidad/QA-10/check-bundle.txt 2>&1
npm audit --audit-level=high --json > docs/evidence/usabilidad-y-accesibilidad/QA-10/npm-audit.json
printf '%s\n' "$?" > docs/evidence/usabilidad-y-accesibilidad/QA-10/npm-audit-exit-code.txt
```

El resultado de la auditoría puede cambiar conforme se publiquen avisos de seguridad. El presupuesto comprueba el tamaño inicial del build.

## Resultado y archivos

- [build.txt](build.txt) contiene la salida de la compilación de producción, que terminó correctamente.
- [check-bundle.txt](check-bundle.txt) registra **70.184 bytes gzip** de JavaScript inicial. Cumple el límite de 200.000 bytes.
- [npm-audit.json](npm-audit.json) contiene la respuesta completa de npm, con **0 vulnerabilidades altas, 0 críticas y 0 en total** en esta ejecución.
- [npm-audit-exit-code.txt](npm-audit-exit-code.txt) registra el código de salida **0**.
