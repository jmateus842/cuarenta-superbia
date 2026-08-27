import type { Event, P } from './types.ts';
import { DEFAULT_MODS, newPartida } from './rules.ts';
import type { Mods } from './rules.ts';
import { greedyPolicy } from './policies.ts';
import { playPartida } from './game.ts';

// Cada boss es un Mods. Aca se mide que le hace al jugador antes de meterlo
// al juego. La columna que importa es "puntos del jugador por partida":
// eso es contra lo que se escala el objetivo del ante.

type Boss = { id: string; name: string; blurb: string; mods: Partial<Mods> };

const BOSSES: Boss[] = [
  { id: 'base', name: '(sin boss)', blurb: 'juego base', mods: {} },

  { id: 'mesa-corta', name: 'La Mesa Corta', blurb: 'las escaleras se paran despues de una carta', mods: { escaleraMax: 1 } },
  { id: 'mesa-muerta', name: 'La Mesa Muerta', blurb: 'no hay escaleras', mods: { escaleraMax: 0 } },
  { id: 'tacano', name: 'El Tacano', blurb: 'el conteo pide 26 cartas en vez de 20', mods: { cartasFloor: 26 } },
  { id: 'sin-conteo', name: 'El Que No Cuenta', blurb: 'el conteo no paga nada', mods: { cartasOff: true } },
  { id: 'sin-limpia', name: 'El Que No Limpia', blurb: 'las limpias no valen', mods: { limpiaPoints: 0 } },
  { id: 'rencoroso', name: 'El Rencoroso', blurb: 'las caidas del rival siempre pagan doble', mods: { forceDouble: [false, true] } },
  { id: 'casa-vieja', name: 'La Casa Vieja', blurb: 'la regla de los 30 te aplica desde 20', mods: { suppressAt: [20, 30] } },
  { id: 'sordo', name: 'El Sordo', blurb: 'tus caidas valen 1 en vez de 2', mods: { caidaPoints: 1 } },
  { id: 'mudo', name: 'El Mudo', blurb: 'las caidas no valen nada', mods: { caidaPoints: 0 } },
  { id: 'hambriento', name: 'El Hambriento', blurb: 'el conteo pide 30 cartas', mods: { cartasFloor: 30 } },
  { id: 'combo', name: 'El Ultimo', blurb: 'sin escaleras y el conteo pide 26', mods: { escaleraMax: 0, cartasFloor: 26 } },
];

function run(mods: Mods, runs: number) {
  let pts: [number, number] = [0, 0];
  const by: Record<string, number> = { caida: 0, limpia: 0, ronda: 0, cartas: 0 };
  let cards0 = 0;

  for (let seed = 0; seed < runs; seed++) {
    const { state, events } = playPartida(newPartida(seed, 0), [greedyPolicy, greedyPolicy], { mods });
    for (const e of events) {
      if ('points' in e && 'by' in e) {
        pts[e.by as P] += e.points;
        if (e.by === 0) by[e.type] = (by[e.type] ?? 0) + e.points;
      }
    }
    cards0 += state.captured[0].length;
  }
  return { p0: pts[0] / runs, p1: pts[1] / runs, by, cards0: cards0 / runs, runs };
}

const RUNS = 5000;
const base = run(DEFAULT_MODS, RUNS);

console.log('\nefecto de cada boss sobre el jugador (5000 partidas, greedy vs greedy)\n');
console.log(
  'boss'.padEnd(22) +
    'pts jugador'.padStart(12) +
    'vs base'.padStart(10) +
    'pts rival'.padStart(11) +
    'cartas'.padStart(9) +
    '   caida/limpia/ronda/conteo',
);
console.log('-'.repeat(95));

for (const b of BOSSES) {
  const r = run({ ...DEFAULT_MODS, ...b.mods }, RUNS);
  const delta = ((100 * (r.p0 - base.p0)) / base.p0).toFixed(0);
  const split = ['caida', 'limpia', 'ronda', 'cartas']
    .map((k) => (r.by[k] / RUNS).toFixed(1))
    .join(' / ');
  console.log(
    b.name.padEnd(22) +
      r.p0.toFixed(2).padStart(12) +
      `${Number(delta) > 0 ? '+' : ''}${delta}%`.padStart(10) +
      r.p1.toFixed(2).padStart(11) +
      r.cards0.toFixed(1).padStart(9) +
      '   ' + split,
  );
}
console.log('\nel objetivo de un ante se escala contra "pts jugador".');
