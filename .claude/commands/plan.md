---
description: Analiza y planifica sin escribir codigo
---

No escribas ni edites codigo en este turno. Solo analiza y planifica.

Contexto de la tarea: $ARGUMENTS

Entrega, en este orden:

1. **Que entiendo que hay que hacer.** Una o dos frases. Si es ambiguo,
   decilo aca en vez de elegir por tu cuenta.

2. **Archivos que hay que leer antes de tocar nada.** Lista con una linea
   cada uno explicando por que. Ordenados por importancia. Si algo esta en
   `docs/`, casi siempre va primero.

3. **Los pasos, en logica general.** Sin codigo, sin nombres de funciones
   inventados. El razonamiento, no la implementacion.

4. **Que se puede romper.** Especialmente las invariantes de `CLAUDE.md` y
   cualquier vector de `test/rules.test.ts` que dependa de lo que vas a
   cambiar. Si un cambio toca `src/rules.ts`, decilo fuerte.

5. **Como se verifica.** Que comando corro y que numero deberia moverse.
   Si el cambio afecta frecuencias, es `npm run sim` o `npm run bosses`,
   no solo `npm test`.

Al final: una pregunta, si hay una que de verdad cambie el plan. Ninguna si
no la hay. No pidas permiso para empezar, yo te digo cuando.
