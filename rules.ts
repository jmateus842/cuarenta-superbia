import type { Card, Event, P, Rank, State } from './types.ts';
import { makeDeck, rng, shuffle } from './deck.ts';

export const TARGET = 40; // puntos para ganar el juego
export const CARTAS_FLOOR = 20; // menos de esto no cuenta nada
export const CARTAS_SUPPRESS_AT = 30; // con 30+ no te dan puntos por conteo

// ---------------------------------------------------------------------------
// Modificadores. Es como se implementan los bosses.
// El juego base es DEFAULT_MODS. Todo lo de abajo son perillas, no ramas
// nuevas de logica, para que un boss sea una linea y no un if regado.
// Los campos con [P, P] son por jugador: indice 0 el jugador, 1 el rival.
// ---------------------------------------------------------------------------

export type Mods = {
  escaleraMax: number;              // cuantas cartas extra puede jalar una escalera
  caidaPoints: number;
  limpiaPoints: number;
  cartasFloor: number;              // piso de cartas para cobrar el conteo
  cartasOff: boolean;               // el conteo no paga nada
  suppressAt: [number, number];     // umbral que anula el conteo, por jugador
  forceDouble: [boolean, boolean];  // sus caidas siempre pagan doble
};

export const DEFAULT_MODS: Mods = {
  escaleraMax: Infinity,
  caidaPoints: 2,
  limpiaPoints: 2,
  cartasFloor: CARTAS_FLOOR,
  cartasOff: false,
  suppressAt: [CARTAS_SUPPRESS_AT, CARTAS_SUPPRESS_AT],
  forceDouble: [false, false],
};

// ---------------------------------------------------------------------------
// Estado inicial
// ---------------------------------------------------------------------------

export function newPartida(seed: number, firstToPlay: P = 0): State {
  const deck = shuffle(makeDeck(), rng(seed));
  return {
    hands: [[], []],
    table: [],
    stock: deck,
    captured: [[], []],
    score: [0, 0],
    toPlay: firstToPlay,
    lastPlayed: null,
    rondaRanks: [[], []],
    mano: 0,
    winner: null,
  };
}

// Continua el juego con otra partida, arrastrando el marcador.
export function nextPartida(prev: State, seed: number, firstToPlay: P): State {
  const s = newPartida(seed, firstToPlay);
  s.score = [prev.score[0], prev.score[1]];
  return s;
}

// ---------------------------------------------------------------------------
// Repartir
// ---------------------------------------------------------------------------

export function deal(state: State, mods: Mods = DEFAULT_MODS): { state: State; events: Event[] } {
  if (state.stock.length < 10) throw new Error('no alcanza el mazo para repartir');

  const stock = state.stock.slice();
  const hands: [Card[], Card[]] = [stock.splice(0, 5), stock.splice(0, 5)];

  const next: State = {
    ...state,
    hands,
    stock,
    mano: state.mano + 1,
    // la cadena de caida se corta al repartir. no hay caida en la primera
    // carta de una mano.
    lastPlayed: null,
    rondaRanks: [[], []],
    score: [state.score[0], state.score[1]],
  };

  const events: Event[] = [{ type: 'deal', mano: next.mano }];

  // Rondas. Se cantan solas y se anotan de una.
  for (const p of [0, 1] as P[]) {
    const counts = new Map<Rank, number>();
    for (const c of hands[p]) counts.set(c.rank, (counts.get(c.rank) ?? 0) + 1);

    for (const [rank, n] of counts) {
      if (n < 3) continue;
      const points = n === 4 ? 4 : 2; // el cuarenta paga 4 y no acumula con la ronda
      next.rondaRanks[p].push(rank);
      next.score[p] += points;
      events.push({ type: 'ronda', by: p, rank, count: n as 3 | 4, points });
    }
  }

  checkWin(next, events, 'midPartida');
  return { state: next, events };
}

// ---------------------------------------------------------------------------
// El arbitro. Esta es toda la maquina.
// ---------------------------------------------------------------------------

export function play(state: State, played: Card, mods: Mods = DEFAULT_MODS): { state: State; events: Event[] } {
  if (state.winner !== null) throw new Error('el juego ya termino');

  const me = state.toPlay;
  const opp = (1 - me) as P;

  const idx = state.hands[me].findIndex((c) => c.id === played.id);
  if (idx < 0) throw new Error(`${played.id} no esta en la mano de ${me}`);

  const events: Event[] = [{ type: 'play', by: me, card: played }];

  const hands: [Card[], Card[]] = [state.hands[0].slice(), state.hands[1].slice()];
  hands[me].splice(idx, 1);

  const table = state.table.slice();
  const captured: [Card[], Card[]] = [state.captured[0].slice(), state.captured[1].slice()];
  const score: [number, number] = [state.score[0], state.score[1]];

  const tableWasNonEmpty = table.length > 0;

  // Por la invariante hay a lo mucho un match posible.
  const matchIdx = table.findIndex((c) => c.rank === played.rank);

  let doubled = false;

  if (matchIdx < 0) {
    table.push(played);
  } else {
    const matched = table[matchIdx];
    table.splice(matchIdx, 1);
    const taken: Card[] = [played, matched];

    // Escalera: solo hacia arriba, consecutiva, se para en el primer hueco.
    // El tope de RANK_ORDER es la K, asi que no hay vuelta a la A gratis.
    const run: Card[] = [];
    let next = matched.rank + 1;
    while (next <= 9 && run.length < mods.escaleraMax) {
      const i = table.findIndex((c) => c.rank === next);
      if (i < 0) break;
      run.push(table[i]);
      table.splice(i, 1);
      next++;
    }
    taken.push(...run);
    captured[me].push(...taken);

    events.push({ type: 'capture', by: me, cards: taken });
    if (run.length > 0) events.push({ type: 'escalera', by: me, cards: run });

    // Caida. La carta que capturaste ES la que el rival jugo la vuelta pasada.
    // Un solo check alcanza: si la carta del rival hubiera capturado algo, no
    // estaria en la mesa y matched nunca podria ser ella.
    const isCaida =
      state.lastPlayed !== null &&
      state.lastPlayed.by === opp &&
      state.lastPlayed.card.id === matched.id;

    if (isCaida) {
      // Si le caes encima de una carta de su ronda, todo lo que anotes
      // en esta jugada va al doble.
      doubled = mods.forceDouble[me] || state.rondaRanks[opp].includes(matched.rank);
      const points = mods.caidaPoints * (doubled ? 2 : 1);
      score[me] += points;
      events.push({ type: 'caida', by: me, card: matched, points, doubled });
    }
  }

  // Limpia. No cuenta si la mesa ya estaba vacia antes de tu jugada.
  if (tableWasNonEmpty && table.length === 0) {
    const points = mods.limpiaPoints * (doubled ? 2 : 1);
    score[me] += points;
    events.push({ type: 'limpia', by: me, points, doubled });
  }

  const next: State = {
    ...state,
    hands,
    table,
    captured,
    score,
    toPlay: opp,
    lastPlayed: { card: played, by: me },
  };

  checkWin(next, events, 'midPartida');
  return { state: next, events };
}

// ---------------------------------------------------------------------------
// Conteo de cartas al cierre de la partida
// ---------------------------------------------------------------------------

export function cartasPoints(n: number, floor: number = CARTAS_FLOOR): number {
  if (n < floor) return 0;
  return 6 + Math.ceil((n - floor) / 2);
}

export function isPartidaOver(state: State): boolean {
  return state.stock.length === 0 && state.hands[0].length === 0 && state.hands[1].length === 0;
}

export function countCards(state: State, mods: Mods = DEFAULT_MODS): { state: State; events: Event[] } {
  const events: Event[] = [];
  const score: [number, number] = [state.score[0], state.score[1]];

  if (state.table.length > 0) {
    // Las cartas que quedan botadas no son de nadie.
    events.push({ type: 'abandoned', cards: state.table.slice() });
  }

  for (const p of [0, 1] as P[]) {
    const count = state.captured[p].length;
    const suppressed = mods.cartasOff || state.score[p] >= mods.suppressAt[p];
    const points = suppressed ? 0 : cartasPoints(count, mods.cartasFloor);
    score[p] += points;
    events.push({ type: 'cartas', by: p, count, points, suppressed });
  }

  const next: State = { ...state, score };
  checkWin(next, events, 'count');
  return { state: next, events };
}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

function checkWin(s: State, events: Event[], at: 'midPartida' | 'count'): void {
  if (s.winner !== null) return;
  const a = s.score[0] >= TARGET;
  const b = s.score[1] >= TARGET;
  if (!a && !b) return;

  // OJO: hueco del spec. Si los dos cruzan 40 en el mismo conteo, aqui gana
  // el que tenga mas puntos. Empate exacto se queda sin ganador y el juego
  // sigue a otra partida. Decidilo vos y cambia esto.
  if (a && b) {
    if (s.score[0] === s.score[1]) return;
    s.winner = s.score[0] > s.score[1] ? 0 : 1;
  } else {
    s.winner = a ? 0 : 1;
  }
  events.push({ type: 'win', by: s.winner, at });
}

// Corre esto despues de cada jugada mientras desarrollas. Te va a cachar
// los bugs antes de que se vuelvan misteriosos.
export function assertInvariants(s: State): void {
  const ranks = s.table.map((c) => c.rank);
  if (new Set(ranks).size !== ranks.length) {
    throw new Error('invariante rota: dos cartas del mismo rank en la mesa');
  }
  const total =
    s.hands[0].length +
    s.hands[1].length +
    s.table.length +
    s.stock.length +
    s.captured[0].length +
    s.captured[1].length;
  if (total !== 40) throw new Error(`invariante rota: hay ${total} cartas, no 40`);
}

export function legalMoves(state: State): Card[] {
  return state.hands[state.toPlay];
}
