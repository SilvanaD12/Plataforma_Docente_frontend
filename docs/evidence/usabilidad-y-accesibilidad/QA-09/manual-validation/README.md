# QA-09 - Verificación manual complementaria de accesibilidad

## Datos de ejecución

- Fecha: 18/12/2026.
- Responsable: Silvana Díaz.
- Herramienta: Chrome DevTools.
- Entorno: plataforma desplegada.
- Curso de prueba: Validación CP-REV-08.
- Unidad: TCP/IP.

## Objetivo

Complementar la evaluación automatizada de accesibilidad
mediante la inspección manual de los elementos asociados
a los tres resultados incomplete de axe-core.

## Resultados

| Elemento | Resultado | Estado | Evidencia |
|---|---|---|---|
| Negrita | B - Negrita | Conforme | [Captura 01](capturas/01-accesibilidad-negrita-cursiva.webp) |
| Cursiva | I - Cursiva | Conforme | [Captura 01](capturas/01-accesibilidad-negrita-cursiva.webp) |
| Subrayado | U - Subrayado | Conforme | [Captura 02](capturas/02-accesibilidad-subrayado.webp) |
| Tachado | S - Tachado | Conforme | [Captura 03](capturas/03-accesibilidad-tachado.webp) |
| Chat de generación | 21:1 | Conforme | [Captura 05](capturas/05-contraste-chat-generacion.webp) |
| Instrucciones con texto | 21:1 | Conforme | [Captura 06](capturas/06-contraste-instrucciones.webp) |
| Indicador de pendientes | 14.92:1 | Conforme | [Captura 07](capturas/07-contraste-pendientes-revision.webp) |
| Indicador del recurso | 7.85:1 | Conforme | [Captura 08](capturas/08-contraste-recurso.webp) |
| Indicador de fuentes citadas | 13.53:1 | Conforme | [Captura 09](capturas/09-contraste-fuentes-citadas.webp) |
| Indicador de aprobados | 14.92:1 | Conforme | [Captura 10](capturas/10-contraste-aprobados.webp) |
| Indicador de descartados | 14.92:1 | Conforme | [Captura 11](capturas/11-contraste-descartados.webp) |

Estado del chat previo a la inspección:
[Captura 04](capturas/04-chat-interpretado.webp).

## Criterios de evaluación

- Contraste mínimo para texto normal: 4.5:1.
- Contraste mínimo para indicadores visuales: 3:1.
- Correspondencia entre el texto visible de los botones
  de formato y sus atributos aria-label.
- Indicadores decorativos con aria-hidden="true" y
  botones asociados con aria-expanded.

## Conclusión

Las 11 comprobaciones complementarias resultaron conformes
dentro de los estados inspeccionados.

La evaluación automatizada original conserva sus resultados:
8 escaneos, 179 comprobaciones aprobadas, 0 violaciones
y 3 resultados incomplete.

Esta revisión aporta evidencia adicional sobre dichos
resultados sin modificar el reporte original de axe-core.

## Limitaciones

La comprobación de contraste corresponde a los estados
visibles inspeccionados, incluidos los campos con texto
ingresado. No incluye una evaluación específica del
placeholder ni pruebas con lectores de pantalla o control
por voz.

La evidencia no constituye una certificación integral
de conformidad WCAG.
