# CLAUDE.md

Motor de Cuarenta 1v1 y, encima, una capa roguelike estilo Balatro.
Proyecto de una sola persona. Node 22, TypeScript sin build, cero dependencias.

## Regla numero uno

`docs/cuarenta-rules-spec.md` manda. `src/rules.ts` lo implementa.

Si una regla del juego base te parece rara, **no la cambies**. Preguntame.
El spec salio de una conversacion larga con el dueno del proyecto sobre como
se juega Cuarenta de verdad en Ecuador. No es un borrador y no lo estas
mejorando.

Si te pido cambiar una regla: primero el spec, despues un vector de prueba
nuevo, despues el codigo. En ese orden.

## Regla numero dos

**Nunca edites un test para que pase.** Si un test falla, el codigo esta mal.

Los 11 vectores de `test/rules.test.ts` son el contrato del juego base.
Podes agregar tests. No podes aflojar los que hay.

Antes de decir que terminaste, corre `npm test` y pegame la salida.

## Comandos

```
npm test        # 15 tests, todos deben pasar
npm run typecheck  # tsc --noEmit
```

Ya cableados en `package.json`:

```
npm run sim     # frecuencias sobre 10k partidas
npm run analyze # distribuciones: brecha, reloj, cambios de lider
npm run bosses  # efecto medido de cada modificador de boss
```

## Como esta armado

Lo unico que importa entender:

```
play(state, card) -> { state, events }
```

Funcion pura. El arbitro nunca elige carta. Las policies eligen, el arbitro
resuelve, el loop pega las dos cosas.

| archivo | rol | quien lo toca |
|---|---|---|
| `src/rules.ts` | el arbitro | casi nadie. es el contrato |
| `src/types.ts` | tipos | se extiende, no se reescribe |
| `src/policies.ts` | los cerebros / rivales | aca se trabaja seguido |
| `src/game.ts` | el loop | rara vez |
| `src/sim.ts`, `src/analyze.ts` | medicion | aca se trabaja seguido |

## Bosses

Un boss es un objeto `Mods` (definido en `rules.ts`), no logica nueva.
Agregar uno es una linea en `src/bosses.ts`. El set tuneado y los numeros
medidos estan en `docs/bosses.md`.

Si agregas un boss, corre `npm run bosses` y mete la fila en esa tabla.
Nunca estimes el efecto: medilo.

Ojo con la ventaja posicional. El que juega segundo saca 38% mas puntos, asi
que cualquier asimetria que veas entre jugador y rival puede ser posicion y
no boss.

## Invariantes

Corre `assertInvariants(state)` con `{ check: true }` mientras desarrollas.

1. La mesa nunca tiene dos cartas del mismo rank. Sale gratis de que la
   captura es obligatoria y automatica.
2. Siempre hay 40 cartas entre manos, mesa, mazo y capturadas.

Si vas a escribir algo que permita declinar una captura, avisa primero:
rompe la invariante 1 y todo lo que se apoya en ella.

## La capa Balatro va colgada de `Event`

`rules.ts` **no cambia** para soportar jokers. Los eventos ya salen del
arbitro con todo lo que hace falta. La capa nueva los lee y los convierte
en chips y mult.

Estructura decidida:

- **Ante = una partida.** Siempre exactamente 40 jugadas, varianza cero.
- **El reloj es el mazo**, no el marcador del rival.
- **El objetivo son perros.** Una partida le da a un jugador ~11 puntos base,
  asi que el ante 1 pide ~11 y de ahi escala.
- **El marcador del rival es la condicion de derrota.** Cada boss tiene un
  umbral. Si lo cruza antes de que se acabe el mazo, perdiste el ante.

## Numeros medidos (no los adivines otra vez)

Con dos policies greedy, por partida:

| evento | frecuencia | % de los puntos |
|---|---|---|
| escalera | 4.47 (6.67 cartas extra) | 0%, no da puntos |
| caida | 5.10 | 47% |
| limpia | 2.59 | 24% |
| cartas | 1 por jugador | 27% |
| ronda | 0.31 | 3% |
| caida doblada | 0.04 | casi nunca aparece |

Turnos por partida: siempre 40. Turnos por juego a 40 puntos: 130 de media,
sd 32.

Si cambias una regla, vuelve a correr `npm run sim` y actualiza esta tabla.

## Formato de respuesta cuando te pregunto por el estado

Cuando pregunto "donde estamos" o "que sigue", contesta con esta forma y nada
mas. Recomendacion, no auditoria del proyecto.

- **Donde estamos:** 2 a 4 bullets
- **Que sigue:** 1 a 3 acciones ordenadas, un solo camino recomendado
- **Abrir o revisar:** archivos o comandos exactos, solo si sirven ya
- **Ojo con:** 1 o 2 riesgos o contradicciones, solo si vienen al caso

Antes de contestar leete el bloque de estado de `PROGRESS.md` y la ultima
entrada de la bitacora. Agrega plazos o listas largas de prioridades solo si
te los pido.

## Comandos manuales

- `/plan` — analiza y planifica sin escribir codigo
- `/reflect` — propone mejoras a este archivo a partir de la sesion

## Estilo

- Comentarios y nombres de variables en espanol, ortografia completa.
- Sin em-dash.
- Sin dependencias nuevas sin preguntar. En runtime el proyecto corre con
  node pelado y quiero que siga asi: cero dependencias de ejecucion, node
  corre los `.ts` sin build. En dev hay dos, y son solo para tipos:
  `typescript` y `@types/node`.
- Funciones puras donde se pueda. El arbitro no tiene estado escondido.
- La UI esta permitida y va en una capa aparte del motor. `src/` sigue puro
  y sin dependencias de ejecucion; la UI lo importa tal cual, no lo toca.
  El juego de navegador es el sitio Astro (mateusgaribaldi.com): una isla
  Svelte que consume `Event[]` y lo anima. Todo estatico, sin backend ni
  cookies.

## Al cerrar una sesion

Si se decidio algo, agrega una entrada corta arriba de la bitacora de
`PROGRESS.md` y actualiza el bloque de estado. Si no se decidio nada, no
escribas entrada: `git log` ya guarda que cambio.

## Huecos del spec abiertos

Marcados en el codigo con comentario. No los cierres por tu cuenta.

- Si los dos jugadores cruzan 40 en el mismo conteo, hoy gana el de mas
  puntos y el empate exacto queda sin ganador.
- La cadena de caida se corta al repartir, aunque la mesa venga con cartas
  de la mano anterior.
- Seccion 14 del spec (variantes regionales para bosses) esta vacia.
