// Los cerebros. Reciben el estado y devuelven la carta que juegan.
//
// Aca es donde se trabaja seguido: los rivales y la IA del jugador viven
// aca. Ninguna policy arbitra ni muta el estado. Para decidir, dejan que el
// arbitro les diga que pasaria con cada jugada posible y eligen la que mas
// les conviene. La policy razona, el arbitro resuelve.

import type { Card, State } from './types.ts';
import type { Mods } from './rules.ts';
import { play } from './rules.ts';

export type Policy = (state: State, mods: Mods) => Card;

// El rival de referencia. Maximiza los puntos inmediatos (caida y limpia) y,
// a igualdad de puntos, las cartas que captura para el conteo. No mira hacia
// adelante: no ve la trampa del 30 ni planea el conteo. Juega mal a
// proposito, porque es la linea de base contra la que se miden los bosses y
// los rivales buenos.
export const greedyPolicy: Policy = (state, mods) => {
  const me = state.toPlay;
  const opciones = state.hands[me];

  let mejor = opciones[0];
  let mejorPuntos = -Infinity;
  let mejorCapturadas = -Infinity;

  for (const carta of opciones) {
    const siguiente = play(state, carta, mods).state;
    const puntos = siguiente.score[me] - state.score[me];
    const capturadas = siguiente.captured[me].length - state.captured[me].length;

    if (puntos > mejorPuntos || (puntos === mejorPuntos && capturadas > mejorCapturadas)) {
      mejor = carta;
      mejorPuntos = puntos;
      mejorCapturadas = capturadas;
    }
  }

  return mejor;
};
