# CP-REV-21 - Flujo completo de revision y exportacion

## Objetivo

Verificar el recorrido docente desde la creacion de una cuenta
hasta la exportacion Moodle XML y la conservacion del historial
despues de eliminar el curso.

## Entorno

- Fecha: 17/12/2026.
- Backend real local.
- Base de datos SQLite de pruebas.
- LLM_PROVIDER=rules.
- Playwright, proyecto real-backend.
- Sin API simulada ni llamadas a Gemini.

## Resultados

| Verificacion | Resultado |
| --- | --- |
| Creacion de cuenta, curso y unidad | Aprobado |
| Procesamiento del material | Aprobado |
| Planificacion y generacion | Aprobado |
| Revision y aprobacion | Aprobado |
| Descarga Moodle XML | Aprobado |
| Validacion con el validador del backend | Aprobado |
| Eliminacion del curso | Aprobado |
| Conservacion del historial | Aprobado |

Resultado de Playwright: 1 passed.
Duracion de la prueba: 17.4 s.
Duracion total: 21.2 s.

## Levantamiento de la observacion

Se mantiene la correccion de los selectores de REV-P5.
Se amplifica la cobertura de moodle-export.spec.ts para verificar
el historial antes y despues de eliminar el curso.

La prueba compara las cinco columnas del registro: fecha, formato,
archivo, curso y unidad. El historial conserva el nombre original
del curso eliminado, de acuerdo con REV-C9 y la prueba API
test_the_history_survives_the_deletion_of_the_course.

## Capturas

1. [Historial antes](capturas/01-historial-antes.png)
2. [Confirmacion de eliminacion](capturas/02-confirmacion-eliminacion.png)
3. [Historial despues](capturas/03-historial-despues.png)

## Conclusion

CP-REV-21 aprobado con backend real.
El registro de exportacion permanece intacto tras eliminar el curso.

## Referencias de codigo
- Frontend base: 566cdc79d4f16a4e61ccf277b482d338a0fb0310
- Backend local: faf58638093ff390090f3fe6a7a07706b092f40a

## Archivo exportado
- [Moodle XML](ta002-unidad-1-moodle.xml)
- SHA-256: A0E965A392BD7C189ABCFFF6929967352C241F503567D8D4B01629D6CB5CA6E5

**Nota:** Las capturas 01 y 03 son idénticas a propósito: el historial no cambia tras eliminar el curso, que es justamente lo que verifica la prueba.
