# Los ocho bosses

Todo lo de aca esta medido, no estimado. Corre `npm run bosses` para
reproducirlo. 5000 partidas por fila, greedy contra greedy.

Cada boss es un objeto `Mods`. No hay logica nueva en `rules.ts`, solo
perillas. Agregar un boss es una linea.

---

## Lo que hay que saber antes de leer la tabla

### El segundo tiene ventaja y es grande

| quien lidera | P0 | P1 |
|---|---|---|
| lidera P0 | 9.22 | **12.82** |
| lidera P1 | **12.74** | 9.27 |

El que juega segundo saca 3.5 puntos mas por partida, un 38% mas. Es
posicional y no depende de la policy: el lider tiene que exponer una carta
a ciegas y le da al otro la primera chance de caida.

Dos consecuencias.

1. **Es un confusor en toda la tabla de abajo.** El rival juega segundo en la
   simulacion, asi que parte de "el rival anota mas" es posicion, no boss.
2. **Es tu perilla de dificultad mas barata.** "El rival siempre lidera" es un
   boss facil. "Vos siempre lideras" es uno dificil. Sin tocar ninguna regla.

Si no quieres que la posicion decida el ante, alterna quien lidera entre las
4 manos de una partida en vez de por partida.

### Hay dos tipos de boss, no uno

- **De puntos.** Te bajan a vos. Suben el objetivo del ante en la practica.
- **De reloj.** Suben al rival. Acercan la condicion de derrota.

Un boss que hace las dos cosas es un boss de ante 8.

---

## La tabla

Base: el jugador saca **9.32** puntos por partida, el rival **12.55**.

| # | boss | mods | pts jugador | vs base | pts rival | tipo |
|---|---|---|---|---|---|---|
| 1 | **La Mesa Corta** | `escaleraMax: 1` | 8.42 | -10% | 12.47 | puntos, suave |
| 2 | **El Que No Limpia** | `limpiaPoints: 0` | 7.40 | -21% | 9.38 | puntos |
| 3 | **El Sordo** | `caidaPoints: 1` | 7.36 | -21% | 9.40 | puntos |
| 4 | **El Tacano** | `cartasFloor: 26` | 6.58 | -29% | 10.17 | puntos |
| 5 | **El Que No Cuenta** | `cartasOff: true` | 6.22 | -33% | 9.86 | puntos |
| 6 | **La Mesa Muerta** | `escaleraMax: 0` | 6.10 | -35% | **19.66** | los dos |
| 7 | **El Rencoroso** | `forceDouble: [false,true]` | 9.28 | -0% | **19.69** | reloj puro |
| 8 | **El Ultimo** | `escaleraMax: 0, cartasFloor: 26` | 3.39 | **-64%** | 14.90 | los dos |

### Notas por boss

**1. La Mesa Corta.** Yo predije que matar escaleras destrozaba el conteo.
Falso: las cartas capturadas apenas se mueven, de 18.6 a 18.2. La escalera no
cambia el reparto de cartas, solo cuantas quedan botadas en la mesa. Sirve
como ante 1 justamente porque muerde poco.

**2 y 3 pagan casi lo mismo pero se juegan distinto.** Sin limpias no cambia
lo que jugas, solo cobras menos. Con las caidas a la mitad cambia toda tu
prioridad de descarte. Poné el 2 antes por eso.

**4 y 5 son casi el mismo boss.** Con el piso en 26 el conteo paga 0.4 en vez
de 3.1, o sea que ya casi lo apagaste. Si querés que se sientan distintos,
subí el 4 a un piso de 22 y medí de nuevo.

**6. La Mesa Muerta.** Sin escaleras la mesa se tapona y las limpias caen a
cero solas. No lo diseñe asi, salio de la cascada. El rival sube a 19.66, que
es casi todo ventaja posicional amplificada.

**7. El Rencoroso.** El unico boss de reloj puro. Te deja los puntos intactos
y casi te dobla al rival. Va al ante 7 porque para entonces ya tenés motor y
lo que te falta es tiempo, que es exactamente lo que te quita.

**8. El Ultimo.** -64% al jugador. Sin motor de jokers es inganable, que es
justo lo que tiene que ser un ante 8.

---

## El umbral de derrota

El rival anota 12.55 por partida de base y 19.7 con El Rencoroso. Un umbral
de derrota alrededor de **20** casi nunca dispara sin boss y dispara seguido
con boss. Ese es el rango a tunear.

---

## Bosses descartados por medicion

**La Casa Vieja** (`suppressAt: [20, 30]`): -0%. **No hace absolutamente nada.**

La razon importa mas que el boss. La regla de los 30 solo puede prender si el
jugador ya lleva 30 puntos acumulados, y con **ante = partida** todo el mundo
arranca cada ante en cero. La regla mejor del juego base queda muerta en la
estructura roguelike.

Dos salidas. O el marcador del jugador se arrastra entre antes, y volves a
tener el problema de varianza que resolvimos usando la partida como unidad.
O reimplementas la regla contra el meter de perros del ante en vez de contra
el marcador de Cuarenta, que es lo que yo haria.

**El Mudo** (`caidaPoints: 0`): -43% al jugador pero -50% al rival. Castiga
mas al rival que a vos. Un boss que te ayuda no es un boss.

---

## Que falta medir

Todo lo de arriba es contra `greedyPolicy`, que no sabe jugar bien. Cuando
existan rivales de verdad hay que volver a correr esto, porque un boss que
castiga a un jugador tonto puede no tocar a uno bueno.
