// Distribuciones para tunear la capa Balatro: la brecha entre jugador y
// rival, el reloj (el marcador del rival, que es la condicion de derrota) y
// cuantas veces cambia el lider en una partida. Todo greedy contra greedy.

import { DEFAULT_MODS, newPartida } from './rules.ts';
import { greedyPolicy } from './policies.ts';
import { playPartida } from './game.ts';

const PARTIDAS = 10_000;
const UMBRALES = [14, 16, 18, 20, 22, 24];

function media(vals: number[]): number {
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function desvio(vals: number[]): number {
  const m = media(vals);
  return Math.sqrt(vals.reduce((a, b) => a + (b - m) * (b - m), 0) / vals.length);
}

function percentil(vals: number[], p: number): number {
  const orden = vals.slice().sort((a, b) => a - b);
  const idx = Math.min(orden.length - 1, Math.floor((p / 100) * orden.length));
  return orden[idx];
}

function resumen(nombre: string, vals: number[], unidad = ''): string {
  return (
    nombre.padEnd(18) +
    `media ${media(vals).toFixed(2)}${unidad}`.padStart(14) +
    `sd ${desvio(vals).toFixed(2)}${unidad}`.padStart(12) +
    `p50 ${percentil(vals, 50).toFixed(1)}${unidad}`.padStart(12) +
    `p90 ${percentil(vals, 90).toFixed(1)}${unidad}`.padStart(12) +
    `max ${Math.max(...vals).toFixed(1)}${unidad}`.padStart(12)
  );
}

function medirPartida(seed: number) {
  const { events } = playPartida(newPartida(seed, 0), [greedyPolicy, greedyPolicy], {
    mods: DEFAULT_MODS,
  });

  let s0 = 0;
  let s1 = 0;
  let turno = 0;
  let cambios = 0;
  let signoAnterior = 0;
  const cruce: Record<number, number> = {}; // umbral -> primer turno en que lo cruza P1

  for (const e of events) {
    if (e.type === 'play') turno++;
    if ('by' in e && 'points' in e) {
      if (e.by === 0) s0 += e.points;
      else s1 += e.points;

      const signo = Math.sign(s0 - s1);
      if (signoAnterior !== 0 && signo !== 0 && signo !== signoAnterior) cambios++;
      if (signo !== 0) signoAnterior = signo;

      for (const u of UMBRALES) {
        if (cruce[u] === undefined && s1 >= u) cruce[u] = turno;
      }
    }
  }

  return { brecha: s0 - s1, reloj: s1, cambios, cruce };
}

const brechas: number[] = [];
const relojes: number[] = [];
const cambios: number[] = [];
const cruces: Record<number, number[]> = {};
for (const u of UMBRALES) cruces[u] = [];

for (let seed = 0; seed < PARTIDAS; seed++) {
  const r = medirPartida(seed);
  brechas.push(r.brecha);
  relojes.push(r.reloj);
  cambios.push(r.cambios);
  for (const u of UMBRALES) if (r.cruce[u] !== undefined) cruces[u].push(r.cruce[u]);
}

console.log(`\ndistribuciones por partida (${PARTIDAS} partidas, greedy vs greedy, P0 es el jugador)\n`);
console.log('brecha = P0 - P1 al final. reloj = marcador del rival al final.\n');
console.log(resumen('brecha', brechas));
console.log(resumen('reloj (rival)', relojes));
console.log(resumen('cambios de lider', cambios));

console.log('\ncuando el rival cruza cada umbral (condicion de derrota)\n');
console.log('umbral'.padEnd(10) + 'lo cruza'.padStart(10) + 'turno medio'.padStart(13) + 'turno p90'.padStart(11));
for (const u of UMBRALES) {
  const lista = cruces[u];
  const cruza = (100 * lista.length) / PARTIDAS;
  console.log(
    String(u).padEnd(10) +
      `${cruza.toFixed(1)}%`.padStart(10) +
      (lista.length ? media(lista).toFixed(1) : '-').padStart(13) +
      (lista.length ? percentil(lista, 90).toFixed(1) : '-').padStart(11),
  );
}
console.log('');
