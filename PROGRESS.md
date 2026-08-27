# Estado del proyecto

Actualizado: 2026-08-27

- **Prioridad actual:** rivales de verdad en `src/policies.ts`. Policies
  legibles con nombre propio, que despues son los bosses. Volver a correr
  `npm run sim` y `npm run bosses` despues de cada una.
- **Bloqueos:** ninguno.
- **Abierto:**
  - La regla de los 30 quedo inerte con ante = partida. Hay que reimplementarla
    contra el meter de perros o descartarla. Ver `docs/bosses.md`.
  - Tres huecos del spec sin cerrar, marcados con comentario en el codigo:
    doble cruce de 40 en el conteo, doble ronda que cruza 40, y si la cadena
    de caida se corta al repartir.
  - Ventaja posicional de 38% para el que juega segundo. Decidir si se
    compensa alternando lider entre manos o si se deja como perilla de
    dificultad.
- **Deuda tecnica:**
  - `captureSize` en `policies.ts` duplica la logica de escalera de
    `rules.ts`. A proposito por ahora (la policy razona, no arbitra), pero si
    aparece una tercera copia hay que sacar un helper.
  - `docs/bosses.md` esta medido contra `greedyPolicy`, que juega mal. Hay
    que volver a medir cuando existan rivales decentes.

---

# Bitacora

Una entrada por sesion, arriba de las viejas. Cortas. `git log` ya guarda el
detalle de que cambio, asi que aca va **por que** cambio y **que se decidio**.

Si una sesion no decidio nada, no escribas entrada.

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
