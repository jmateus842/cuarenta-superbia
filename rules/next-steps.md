# Que sigue

**Regla ejecutable.** Cuando se invoca (`@rules/next-steps.md`), hace el
trabajo ahora. No resumas este archivo.

## Ejecutar

1. Leer el bloque de estado de `PROGRESS.md` (arriba de todo, ~25 lineas).
2. Leer la ultima entrada de la bitacora. Si esa entrada menciona algo sin
   cerrar, leer solo lo que nombra.
3. Deducir donde esta el proyecto: que quedo hecho, que esta en curso, que
   esta bloqueado. Mencionar contradicciones solo si cambian la accion.
4. Contestar con el formato de respuesta de `CLAUDE.md`.

Todo en un solo turno. No pidas que se adjunte otra regla.

## Orden de prioridad

1. Destrabar lo que bloquea al resto.
2. Medir antes de decidir. Si la recomendacion depende de un numero que no
   esta medido, la accion es correr el comando que lo mide.
3. No romper el contrato: `docs/cuarenta-rules-spec.md` y los tests de
   `test/rules.test.ts` mandan. Ver las reglas uno y dos de `CLAUDE.md`.
4. Cerrar deuda tecnica solo cuando ya tiene un disparador anotado en el
   bloque de estado.

Los huecos del spec no se cierran por cuenta propia. Si el siguiente paso
choca con uno, la accion es preguntar, no elegir.
