import type { Card, Rank, Suit } from './types.ts';

// El orden manda: el rank de una carta es su indice en este array, nunca su
// valor facial. Los 8, 9 y 10 estan fuera del mazo de Cuarenta, asi que el 7
// y la J quedan pegados y una escalera pasa de uno al otro sin hueco.
// Si algun dia vuelven los 8, esto es un insert en el array y toda la logica
// de escalera sigue funcionando sin tocarse.
export const RANK_ORDER = ['A', '2', '3', '4', '5', '6', '7', 'J', 'Q', 'K'] as const;

export type Etiqueta = (typeof RANK_ORDER)[number];

export const PALOS: readonly Suit[] = ['oros', 'copas', 'espadas', 'bastos'];

// 4 palos por 10 ranks. Siempre 40 cartas, que es lo que exige la invariante
// 2 de assertInvariants.
export function makeDeck(): Card[] {
  const cartas: Card[] = [];
  for (const palo of PALOS) {
    for (let i = 0; i < RANK_ORDER.length; i++) {
      cartas.push({ rank: i as Rank, suit: palo, id: `${RANK_ORDER[i]}-${palo}` });
    }
  }
  return cartas;
}

// mulberry32. Determinista, 32 bits de estado, sin dependencias.
// Mismo seed, misma secuencia: de eso viven las simulaciones y cualquier
// regresion con seed fija.
export function rng(seed: number): () => number {
  let estado = seed >>> 0;
  return function siguiente(): number {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fisher-Yates hacia atras, sobre una copia. El arbitro es inmutable y el
// mazo tambien.
// Ojo con el sesgo: el indice sale de (i + 1), no de i. Con i el reparto
// deja de ser uniforme y ninguna medicion posterior vale.
export function shuffle(cartas: Card[], azar: () => number): Card[] {
  const salida = cartas.slice();
  for (let i = salida.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    const guardada = salida[i];
    salida[i] = salida[j];
    salida[j] = guardada;
  }
  return salida;
}
