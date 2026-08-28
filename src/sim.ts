// Medicion pura: frecuencias de cada evento sobre muchas partidas, y cuantos
// turnos dura un juego a 40. No cambia ninguna regla, solo cuenta. De aca
// salen los numeros de la tabla de CLAUDE.md y de docs/bosses.md.

import { DEFAULT_MODS, newPartida } from './rules.ts';
import { greedyPolicy } from './policies.ts';
import { playJuego, playPartida } from './game.ts';
import type { P } from './types.ts';

const PARTIDAS = 10_000;
const JUEGOS = 2_000;

type Frecuencias = {
  escalera: number;
  escaleraCartas: number;
  caida: number;
  caidaDoblada: number;
  limpia: number;
  ronda: number;
  cartas: number;
  caidaPuntos: number;
  limpiaPuntos: number;
  rondaPuntos: number;
  cartasPuntos: number;
  puntos: [number, number];
};

const CERO: Frecuencias = {
  escalera: 0,
  escaleraCartas: 0,
  caida: 0,
  caidaDoblada: 0,
  limpia: 0,
  ronda: 0,
  cartas: 0,
  caidaPuntos: 0,
  limpiaPuntos: 0,
  rondaPuntos: 0,
  cartasPuntos: 0,
  puntos: [0, 0],
};

function medirPartida(seed: number, lider: P): Frecuencias {
  const { state, events } = playPartida(newPartida(seed, lider), [greedyPolicy, greedyPolicy], {
    mods: DEFAULT_MODS,
  });

  const f: Frecuencias = { ...CERO, puntos: [state.score[0], state.score[1]] };

  for (const e of events) {
    switch (e.type) {
      case 'escalera':
        f.escalera++;
        f.escaleraCartas += e.cards.length;
        break;
      case 'caida':
        f.caida++;
        if (e.doubled) f.caidaDoblada++;
        f.caidaPuntos += e.points;
        break;
      case 'limpia':
        f.limpia++;
        f.limpiaPuntos += e.points;
        break;
      case 'ronda':
        f.ronda++;
        f.rondaPuntos += e.points;
        break;
      case 'cartas':
        f.cartas++;
        f.cartasPuntos += e.points;
        break;
      default:
        break;
    }
  }

  return f;
}

function sumar(a: Frecuencias, b: Frecuencias): Frecuencias {
  return {
    escalera: a.escalera + b.escalera,
    escaleraCartas: a.escaleraCartas + b.escaleraCartas,
    caida: a.caida + b.caida,
    caidaDoblada: a.caidaDoblada + b.caidaDoblada,
    limpia: a.limpia + b.limpia,
    ronda: a.ronda + b.ronda,
    cartas: a.cartas + b.cartas,
    caidaPuntos: a.caidaPuntos + b.caidaPuntos,
    limpiaPuntos: a.limpiaPuntos + b.limpiaPuntos,
    rondaPuntos: a.rondaPuntos + b.rondaPuntos,
    cartasPuntos: a.cartasPuntos + b.cartasPuntos,
    puntos: [a.puntos[0] + b.puntos[0], a.puntos[1] + b.puntos[1]],
  };
}

function medirTurnosDeJuego(seed: number): number {
  const { events } = playJuego(seed, [greedyPolicy, greedyPolicy], { mods: DEFAULT_MODS });
  return events.filter((e) => e.type === 'play').length;
}

function media(lista: number[]): number {
  return lista.reduce((a, b) => a + b, 0) / lista.length;
}

function desvio(lista: number[]): number {
  const m = media(lista);
  const varianza = lista.reduce((a, b) => a + (b - m) * (b - m), 0) / lista.length;
  return Math.sqrt(varianza);
}

function pct(puntos: number, total: number): number {
  return total === 0 ? 0 : (100 * puntos) / total;
}

// ---------------------------------------------------------------------------
// Frecuencias por partida, greedy contra greedy, P0 lidera.
// ---------------------------------------------------------------------------

let acumulado = { ...CERO };
for (let seed = 0; seed < PARTIDAS; seed++) {
  acumulado = sumar(acumulado, medirPartida(seed, 0));
}

const n = PARTIDAS;
const puntosTotales =
  acumulado.caidaPuntos + acumulado.limpiaPuntos + acumulado.rondaPuntos + acumulado.cartasPuntos;

console.log(`\nfrecuencias por partida (${n} partidas, greedy vs greedy, P0 lidera)\n`);
console.log(
  'evento'.padEnd(16) + 'frecuencia'.padStart(11) + 'puntos'.padStart(9) + '% del total'.padStart(12),
);
console.log('-'.repeat(50));
console.log(
  'escalera'.padEnd(16) +
    (acumulado.escalera / n).toFixed(2).padStart(11) +
    '0'.padStart(9) +
    '0%'.padStart(12) +
    `   (${(acumulado.escaleraCartas / n).toFixed(2)} cartas extra)`,
);
console.log(
  'caida'.padEnd(16) +
    (acumulado.caida / n).toFixed(2).padStart(11) +
    (acumulado.caidaPuntos / n).toFixed(1).padStart(9) +
    `${pct(acumulado.caidaPuntos, puntosTotales).toFixed(0)}%`.padStart(12),
);
console.log(
  'limpia'.padEnd(16) +
    (acumulado.limpia / n).toFixed(2).padStart(11) +
    (acumulado.limpiaPuntos / n).toFixed(1).padStart(9) +
    `${pct(acumulado.limpiaPuntos, puntosTotales).toFixed(0)}%`.padStart(12),
);
console.log(
  'cartas'.padEnd(16) +
    (acumulado.cartas / n).toFixed(2).padStart(11) +
    (acumulado.cartasPuntos / n).toFixed(1).padStart(9) +
    `${pct(acumulado.cartasPuntos, puntosTotales).toFixed(0)}%`.padStart(12),
);
console.log(
  'ronda'.padEnd(16) +
    (acumulado.ronda / n).toFixed(2).padStart(11) +
    (acumulado.rondaPuntos / n).toFixed(1).padStart(9) +
    `${pct(acumulado.rondaPuntos, puntosTotales).toFixed(0)}%`.padStart(12),
);
console.log(
  'caida doblada'.padEnd(16) + (acumulado.caidaDoblada / n).toFixed(2).padStart(11),
);
console.log(
  `\npuntos por jugador: P0 ${(acumulado.puntos[0] / n).toFixed(2)}, P1 ${(acumulado.puntos[1] / n).toFixed(2)}`,
);

// ---------------------------------------------------------------------------
// Turnos por juego a 40.
// ---------------------------------------------------------------------------

const turnos: number[] = [];
for (let seed = 0; seed < JUEGOS; seed++) {
  turnos.push(medirTurnosDeJuego(seed));
}
console.log(
  `\nturnos por juego a 40 (${JUEGOS} juegos): media ${media(turnos).toFixed(0)}, sd ${desvio(turnos).toFixed(0)}`,
);
console.log('turnos por partida: siempre 40, varianza cero\n');
