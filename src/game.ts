// El loop. Pega las dos cosas: la policy elige, el arbitro resuelve. Aca no
// se decide nada sobre las reglas, solo se recorre una partida de punta a
// punta y se juntan los eventos en orden.

import type { Event, State } from './types.ts';
import type { Mods } from './rules.ts';
import { DEFAULT_MODS, countCards, deal, newPartida, nextPartida, play } from './rules.ts';
import type { Policy } from './policies.ts';

export type PartidaOpts = { mods?: Mods };

// Una partida completa: reparte, deja jugar y cierra con el conteo. Devuelve
// el estado final y todos los eventos, en orden, para que el sim, los bosses
// y la UI lean exactamente lo mismo. Si alguien gana a mitad de partida,
// corta ahi y no hay conteo.
export function playPartida(
  initial: State,
  policies: [Policy, Policy],
  opts: PartidaOpts = {},
): { state: State; events: Event[] } {
  const mods = opts.mods ?? DEFAULT_MODS;
  let state = initial;
  const events: Event[] = [];

  for (let mano = 0; mano < 4; mano++) {
    const repartido = deal(state, mods);
    state = repartido.state;
    events.push(...repartido.events);
    if (state.winner !== null) return { state, events };

    // Cinco cartas por cabeza, diez jugadas por mano.
    for (let jugada = 0; jugada < 10; jugada++) {
      const carta = policies[state.toPlay](state, mods);
      const resuelto = play(state, carta, mods);
      state = resuelto.state;
      events.push(...resuelto.events);
      if (state.winner !== null) return { state, events };
    }
  }

  const conteo = countCards(state, mods);
  state = conteo.state;
  events.push(...conteo.events);
  return { state, events };
}

// Un juego completo: partidas encadenadas hasta que alguien cruza 40. Cada
// partida nueva sale de un seed distinto para no repetir el mismo reparto.
// El tope de 100 es un seguro contra el hueco del empate exacto en 40
// (rules.ts:244): si el juego no se resuelve, cortamos y no colgamos.
export function playJuego(
  seed: number,
  policies: [Policy, Policy],
  opts: PartidaOpts = {},
): { state: State; events: Event[]; partidas: number } {
  let state = newPartida(seed, 0);
  const events: Event[] = [];
  let partidas = 0;

  while (state.winner === null && partidas < 100) {
    partidas++;
    const r = playPartida(state, policies, opts);
    state = r.state;
    events.push(...r.events);
    if (state.winner === null) state = nextPartida(state, seed + partidas, 0);
  }

  return { state, events, partidas };
}
