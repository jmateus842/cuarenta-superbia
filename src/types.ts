// Tipos del juego base.
//
// Esto es la seccion 12 de docs/cuarenta-rules-spec.md. Si algo de aca no
// coincide con esa seccion, gana el spec. Las tres desviaciones que hay
// estan marcadas con DESVIACION y explicadas: salen de lo que rules.ts
// realmente usa, no de un gusto.

// El rank es un INDICE en RANK_ORDER (ver deck.ts), nunca el valor facial.
// A=0 2=1 3=2 4=3 5=4 6=5 7=6 J=7 Q=8 K=9.
// De ahi salen las dos reglas raras de la escalera: el 7 y la J son
// adyacentes porque los 8, 9 y 10 no existen en este mazo, y la corrida se
// corta en la K porque no hay indice 10.
export type Rank = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type Suit = 'oros' | 'copas' | 'espadas' | 'bastos';

// El id es unico y sobrevive toda la partida. Es para poder rastrear una
// carta fisica cuando aparece un bug de puntaje: rank mas palo deja de ser
// unico apenas se agregue una carta al mazo.
export type Card = { rank: Rank; suit: Suit; id: string };

// 0 es el jugador, 1 el rival.
export type P = 0 | 1;

export type State = {
  hands: [Card[], Card[]];
  table: Card[]; // invariante: nunca dos cartas del mismo rank
  stock: Card[];
  captured: [Card[], Card[]];
  score: [number, number];
  toPlay: P;
  // La caida solo dispara si esta carta sigue en la mesa. Una carta que
  // capturo algo ya no esta y no se le puede caer encima.
  lastPlayed: { card: Card; by: P } | null;
  rondaRanks: [Rank[], Rank[]]; // por mano, alimenta la regla del doble
  // DESVIACION: el spec dice mano: 1|2|3|4, pero newPartida arranca en 0
  // (todavia sin repartir) y deal hace mano + 1. Ver rules.ts:50 y rules.ts:76.
  mano: number;
  // DESVIACION: el spec no lista winner, pero el arbitro lo lee y lo escribe.
  // Ver rules.ts:51, 109, 236, 246 y 248.
  winner: P | null;
};

export type Event =
  // Eventos que pagan puntos. Son los de la seccion 11 del spec.
  | { type: 'caida'; by: P; card: Card; points: number; doubled: boolean }
  | { type: 'limpia'; by: P; points: number; doubled: boolean }
  | { type: 'ronda'; by: P; rank: Rank; count: 3 | 4; points: number }
  | { type: 'cartas'; by: P; count: number; points: number; suppressed: boolean }
  // La escalera NO paga en el juego base. Se emite igual para poder medir su
  // frecuencia, y porque la capa Balatro la va a querer puntuar.
  | { type: 'escalera'; by: P; cards: Card[] }
  | { type: 'capture'; by: P; cards: Card[] }
  | { type: 'win'; by: P; at: 'midPartida' | 'count' }
  // DESVIACION: estos tres no estan en la seccion 12, pero el arbitro los
  // emite. Son log, no puntaje. Ver rules.ts:117, rules.ts:84 y rules.ts:215.
  | { type: 'play'; by: P; card: Card }
  | { type: 'deal'; mano: number }
  | { type: 'abandoned'; cards: Card[] };
