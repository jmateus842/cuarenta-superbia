# Estado del proyecto

Actualizado: 2026-08-28

- **Prioridad actual:** la UI del navegador. El motor quedo completo: existen
  `policies.ts`, `game.ts`, `sim.ts` y `analyze.ts`, `npm run typecheck` da
  limpio y los numeros medidos se reproducen con `npm run sim` y
  `npm run bosses`.
- **Destino:** juego de navegador en mateusgaribaldi.com (Astro + isla Svelte).
  El motor se importa tal cual y sigue puro. La UI ya no esta prohibida.
- **Bloqueos:** ninguno. `npm test` da 15 en verde y `npm run typecheck` limpio.
- **Abierto:**
  - El vector 11 esta escrito estructural: corre una partida con seed fija y
    verifica invariantes en las 40 jugadas, pero **no afirma ningun puntaje**.
    El numero dorado que pide el spec se agrega cuando haya un resultado
    revisado a mano.
  - La regla de los 30 quedo inerte con ante = partida. Hay que reimplementarla
    contra el meter de perros o descartarla. Ver `docs/bosses.md`.
  - Tres huecos del spec sin cerrar, marcados con comentario en el codigo:
    doble cruce de 40 en el conteo, doble ronda que cruza 40, y si la cadena
    de caida se corta al repartir.
  - Ventaja posicional de 38% para el que juega segundo. Decidir si se
    compensa alternando lider entre manos o si se deja como perilla de
    dificultad.
  - Que se hace con `rules/self-improvement.md` y `rules/init-files-logic.md`.
- **Deuda tecnica:**
  - `greedyPolicy` simula `play` por cada carta legal: simple y a prueba de
    desincronizarse del arbitro, pero O(cartas) simulaciones por jugada. Un
    rival que busque mas de una jugada va a necesitar evaluar puntos sin
    simular.
  - Los seeds consecutivos del sim salen ligeramente correlacionados de
    `mulberry32` (la semilla entra cruda a `rng`), asi que el promedio cambia
    un ~1% segun la ventana de seeds. No toca la correccion, pero acota la
    precision de las mediciones. Si se necesita mas precision, mezclar la
    semilla en `deck.ts:rng` antes de usarla.
  - `docs/bosses.md` esta medido contra `greedyPolicy`, que juega mal. Hay
    que volver a medir cuando existan rivales decentes.
  - `rules/self-improvement.md` quedo commiteado y es material de otro
    proyecto: habla de React y de un `AICONTEXT.md` que no existe. Lo util
    de ese archivo ya vive en `.claude/commands/reflect.md`.

---

# Bitacora

Una entrada por sesion, arriba de las viejas. Cortas. `git log` ya guarda el
detalle de que cambio, asi que aca va **por que** cambio y **que se decidio**.

Si una sesion no decidio nada, no escribas entrada.

## 2026-08-28 (Sesion 05) - El motor queda completo y medible

### Que se decidio

- `greedyPolicy` elige simulando `play` para cada carta legal y se queda con la
  que maximiza puntos inmediatos, desempatando por cartas capturadas. Asi no
  duplica la logica de escalera: la policy razona, el arbitro resuelve.
- `game.ts` saca `playPartida` (una partida, 40 jugadas) y `playJuego`
  (partidas encadenadas hasta cruzar 40). El loop no decide reglas.
- Los numeros de `CLAUDE.md` y `docs/bosses.md` quedan reproducidos con
  `npm run sim` y `npm run bosses`. Deltas de ruido, menos de 1%. Las tablas
  se sincronizaron a los valores del run actual.

### Siguiente

1. La UI: isla Svelte en el sitio Astro que consuma `Event[]`. El motor esta
   listo para que la UI lo importe tal cual.

---

## 2026-08-28 (Sesion 04) - La UI deja de estar prohibida

### Que se decidio

- Se levanta la regla de "nada de UI todavia": el juego de navegador es un
  objetivo real, no una hipotesis.
- Stack: el sitio Astro de mateusgaribaldi.com con una isla Svelte. Sin
  proyecto Vite aparte y sin backend. El motor se importa tal cual y sigue
  puro y sin dependencias de ejecucion.
- La prioridad no cambia: `policies.ts` y `game.ts` son la misma pieza que
  falta para que el navegador sea jugable. Cambia el destino, no el orden.

---

## 2026-08-27 (Sesion 03) - El motor arranca: 15 tests en verde

### Que se decidio

- `src/types.ts` es la seccion 12 del spec, no una reinvencion, con **tres
  desviaciones marcadas en el archivo** que el arbitro obliga: `winner`, que
  el spec no lista pero `rules.ts` lee y escribe; `mano` como `number` porque
  `newPartida` arranca en 0 y `deal` suma; y tres eventos de log (`play`,
  `deal`, `abandoned`) que el arbitro emite y la seccion 12 no lista.
- El rank es indice en `RANK_ORDER` y nunca valor facial, como pide la seccion
  1. De ahi salen gratis las dos reglas raras de la escalera: el 7 y la J son
  adyacentes, y la corrida se corta en la K porque no hay indice 10.
- **Entran dos dependencias de desarrollo**, `typescript` y `@types/node`,
  con `npm run typecheck`. El runtime sigue siendo node pelado: cero
  dependencias de ejecucion, sin build. Sin esto los tipos no los verificaba
  nadie, porque node borra los tipos y sigue.
- **El vector 11 se escribio estructural, no dorado.** Verifica las 40
  jugadas y los invariantes con seed fija, sin congelar ningun puntaje.
  Congelar un numero sin revisarlo seria convertir un bug en contrato.
- Los scripts `sim`, `analyze` y `bosses` **no** se declararon en
  `package.json`. Un script que revienta al invocarlo es peor que uno ausente.

### Que se aprendio

- El arbitro estaba bien. Los 11 vectores del spec pasaron en la primera
  corrida, sin tocar una linea de `rules.ts`.
- `node --test test/` no funciona: trata el directorio como modulo. El
  descubrimiento por patron con `node --test` pelado si.
- El piso real de node es 22.18, no 22.6. Antes de esa version el type
  stripping pide `--experimental-strip-types`, un flag que en node 24 ya no
  existe.

### Siguiente

1. `src/policies.ts` y `src/game.ts`. Cierran los dos errores de typecheck y
   destraban `bosses.ts`.
2. `src/sim.ts`, para poder confirmar o corregir los numeros medidos de
   `CLAUDE.md` y `docs/bosses.md`, que hoy siguen sin ser reproducibles.

---

## 2026-08-27 (Sesion 02) - El repo entra en git y se limpian reglas ajenas

### Que se decidio

- El proyecto esta a medio construir y la bitacora no lo decia. El arbitro
  (`src/rules.ts`) esta completo, pero faltan `types.ts`, `deck.ts`,
  `policies.ts`, `game.ts`, `sim.ts`, `analyze.ts`, `test/` y `package.json`.
  Nada corre. La prioridad anterior asumia una base que no existe, asi que
  baja dos escalones.
- El proyecto entra en git. Dos commits: uno de punto cero con lo que habia,
  y otro de solo movimientos a `src/` y `docs/`, para que las rutas que
  `CLAUDE.md` ya daba por ciertas lo sean.
- Los templates de bitacora se reescribieron en espanol y contra la forma
  real de este archivo. Se les sacaron las secciones de implementacion y de
  testing: `git log` guarda que cambio, aca va por que cambio.
- `/plan` y `/reflect` pasan a `.claude/commands/`, la unica ruta que Claude
  Code lee. Gana la version escrita por el dueno, no la que propuso Claude.
- Se borraron dos reglas heredadas de otros proyectos:
  `initial-context-protocol.md`, un prompt de Windsurf que describia otro
  proyecto y otro perfil de usuario, y `nocode.md`, absorbido por `/plan`.

### Siguiente

1. El andamio, en orden: `src/types.ts`, `src/deck.ts`, `package.json` y
   `test/rules.test.ts` con los 11 vectores sacados del spec.
2. `src/policies.ts` y `src/game.ts`, que es lo que `src/bosses.ts` espera
   para poder correr.

---

## 2026-08-27 (Sesion 01) - Motor base y bosses medidos

### Que se decidio

- Spec del juego base cerrado con las reglas de casa del dueno. Ver
  `docs/cuarenta-rules-spec.md`.
- **Ante = una partida**, no un juego a 40. Una partida son siempre
  exactamente 40 jugadas, varianza cero. Un juego son 132 de media con sd 31.
- El reloj es el mazo. El marcador del rival es la condicion de derrota, no
  el reloj.
- Los bosses son objetos `Mods`, no logica nueva en `rules.ts`.

### Que se midio

- Reparto de puntos con greedy: caida 47%, limpia 23%, conteo 27%, ronda 3%.
- El que juega segundo saca 38% mas puntos. Es posicional.
- Matar escaleras casi no toca el conteo. Las cartas capturadas pasan de 18.6
  a 18.2, porque la escalera cambia cuantas cartas quedan botadas, no como se
  reparten.
- La regla de los 30 mide efecto cero con ante = partida.

### Siguiente

1. Rivales legibles en `policies.ts`.
2. Capa de puntaje colgada de `Event[]`. `rules.ts` no cambia.
