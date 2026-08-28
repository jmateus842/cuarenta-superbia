// Los vectores de la seccion 13 de docs/cuarenta-rules-spec.md.
//
// Estos tests son el contrato del juego base. Se pueden agregar, no aflojar.
// Si uno falla, el bug esta en rules.ts, no aca.

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  assertInvariants,
  cartasPoints,
  countCards,
  deal,
  legalMoves,
  newPartida,
  play,
} from '../src/rules.ts';
import { makeDeck, PALOS, RANK_ORDER, rng, shuffle } from '../src/deck.ts';
import type { Etiqueta } from '../src/deck.ts';
import type { Card, Event, P, Rank, State, Suit } from '../src/types.ts';

// ---------------------------------------------------------------------------
// Herramientas de montaje
// ---------------------------------------------------------------------------

const MAZO = makeDeck();

// Saca una carta concreta del mazo. A proposito no fabrica el id a mano: el
// formato vive en deck.ts y el test no lo duplica. Como Etiqueta es una union
// de literales, un typo aca es error de tipos y no un test que pasa de gusto.
function carta(etiqueta: Etiqueta, palo: Suit): Card {
  const rank = RANK_ORDER.indexOf(etiqueta) as Rank;
  const encontrada = MAZO.find((c) => c.rank === rank && c.suit === palo);
  if (!encontrada) throw new Error(`no existe la carta ${etiqueta} de ${palo}`);
  return encontrada;
}

function ranks(cartas: Card[]): Rank[] {
  return cartas.map((c) => c.rank);
}

function ids(cartas: Card[]): string[] {
  return cartas.map((c) => c.id);
}

type Montaje = {
  hands?: [Card[], Card[]];
  table?: Card[];
  captured?: [Card[], Card[]];
  score?: [number, number];
  toPlay?: P;
  lastPlayed?: { card: Card; by: P } | null;
  rondaRanks?: [Rank[], Rank[]];
  mano?: number;
  stock?: Card[];
};

// Arma un estado sintetico y, si no se le dice otra cosa, rellena el mazo con
// todas las cartas que el vector no uso.
//
// Esa es la gracia: el total da 40 por construccion, asi que assertInvariants
// se puede correr en todos los vectores y no solo en la partida completa.
function mkState(montaje: Montaje = {}): State {
  const hands = montaje.hands ?? [[], []];
  const table = montaje.table ?? [];
  const captured = montaje.captured ?? [[], []];

  const usadas = new Set<string>();
  for (const c of [...hands[0], ...hands[1], ...table, ...captured[0], ...captured[1]]) {
    if (usadas.has(c.id)) throw new Error(`carta repetida en el montaje: ${c.id}`);
    usadas.add(c.id);
  }

  const estado: State = {
    hands: [hands[0].slice(), hands[1].slice()],
    table: table.slice(),
    stock: (montaje.stock ?? MAZO.filter((c) => !usadas.has(c.id))).slice(),
    captured: [captured[0].slice(), captured[1].slice()],
    score: montaje.score ?? [0, 0],
    toPlay: montaje.toPlay ?? 0,
    lastPlayed: montaje.lastPlayed ?? null,
    rondaRanks: montaje.rondaRanks ?? [[], []],
    mano: montaje.mano ?? 1,
    winner: null,
  };

  // Si el montaje quedo mal armado quiero enterarme aca y no en la asercion.
  assertInvariants(estado);
  return estado;
}

function evento<T extends Event['type']>(
  events: Event[],
  tipo: T,
): Extract<Event, { type: T }> | undefined {
  return events.find((e): e is Extract<Event, { type: T }> => e.type === tipo);
}

// Igual que evento, pero revienta si falta. Sirve para no arrastrar undefined
// por toda la asercion.
function exigir<T extends Event['type']>(events: Event[], tipo: T): Extract<Event, { type: T }> {
  const encontrado = evento(events, tipo);
  if (!encontrado) throw new Error(`falta el evento ${tipo}`);
  return encontrado;
}

function cartasDe(events: Event[], jugador: P): Extract<Event, { type: 'cartas' }> {
  const encontrado = events.find(
    (e): e is Extract<Event, { type: 'cartas' }> => e.type === 'cartas' && e.by === jugador,
  );
  if (!encontrado) throw new Error(`falta el evento cartas de ${jugador}`);
  return encontrado;
}

// ---------------------------------------------------------------------------
// Vector 1
// ---------------------------------------------------------------------------

test('vector 1: caida basica', () => {
  const cincoRival = carta('5', 'espadas');
  const cincoMio = carta('5', 'copas');

  const estado = mkState({
    hands: [[cincoMio], []],
    table: [cincoRival],
    lastPlayed: { card: cincoRival, by: 1 },
    toPlay: 0,
  });

  const { state, events } = play(estado, cincoMio);
  assertInvariants(state);

  const caida = exigir(events, 'caida');
  assert.equal(caida.points, 2);
  assert.equal(caida.doubled, false);
  assert.equal(caida.card.id, cincoRival.id);

  assert.equal(exigir(events, 'limpia').points, 2);

  assert.deepEqual(state.table, []);
  assert.deepEqual(state.score, [4, 0]);
  assert.deepEqual(ids(state.captured[0]).sort(), [cincoMio.id, cincoRival.id].sort());
});

// ---------------------------------------------------------------------------
// Vector 2
// ---------------------------------------------------------------------------

test('vector 2: la escalera cruza el hueco del 8, 9 y 10', () => {
  const seisRival = carta('6', 'espadas');
  const seisMio = carta('6', 'copas');
  const siete = carta('7', 'oros');
  const jota = carta('J', 'bastos');
  const reina = carta('Q', 'oros');

  const estado = mkState({
    hands: [[seisMio], []],
    table: [seisRival, siete, jota, reina],
    lastPlayed: { card: seisRival, by: 1 },
    toPlay: 0,
  });

  const { state, events } = play(estado, seisMio);
  assertInvariants(state);

  assert.equal(exigir(events, 'caida').points, 2);
  assert.equal(exigir(events, 'limpia').points, 2);

  // El 7 y la J son adyacentes porque el rank es indice, no valor facial.
  assert.deepEqual(ids(exigir(events, 'escalera').cards), [siete.id, jota.id, reina.id]);

  assert.deepEqual(state.table, []);
  assert.deepEqual(state.score, [4, 0]);
  assert.equal(state.captured[0].length, 5);
});

// ---------------------------------------------------------------------------
// Vector 3
// ---------------------------------------------------------------------------

test('vector 3: la escalera se corta en el primer hueco', () => {
  const dosRival = carta('2', 'espadas');
  const dosMio = carta('2', 'copas');
  const tres = carta('3', 'oros');
  const cinco = carta('5', 'bastos');

  const estado = mkState({
    hands: [[dosMio], []],
    table: [dosRival, tres, cinco],
    lastPlayed: { card: dosRival, by: 1 },
    toPlay: 0,
  });

  const { state, events } = play(estado, dosMio);
  assertInvariants(state);

  assert.equal(exigir(events, 'caida').points, 2);
  // Falta el 4, asi que la corrida se para y el 5 se queda en la mesa.
  assert.deepEqual(ids(exigir(events, 'escalera').cards), [tres.id]);
  assert.equal(evento(events, 'limpia'), undefined, 'la mesa no quedo vacia');

  assert.deepEqual(ids(state.table), [cinco.id]);
  assert.deepEqual(ids(state.captured[0]).sort(), [dosMio.id, dosRival.id, tres.id].sort());
  assert.deepEqual(state.score, [2, 0]);
});

// ---------------------------------------------------------------------------
// Vector 4
// ---------------------------------------------------------------------------

test('vector 4: la escalera se corta en la K y no vuelve a la A', () => {
  const reinaMesa = carta('Q', 'espadas');
  const reinaMia = carta('Q', 'copas');
  const rey = carta('K', 'oros');
  const as = carta('A', 'bastos');

  const estado = mkState({
    hands: [[reinaMia], []],
    table: [reinaMesa, rey, as],
    // La ultima del rival es el as, no la reina: asi el vector aisla la
    // escalera y no mide caida de paso.
    lastPlayed: { card: as, by: 1 },
    toPlay: 0,
  });

  const { state, events } = play(estado, reinaMia);
  assertInvariants(state);

  assert.deepEqual(ids(exigir(events, 'escalera').cards), [rey.id]);
  assert.equal(evento(events, 'caida'), undefined);
  assert.equal(evento(events, 'limpia'), undefined);

  assert.deepEqual(ids(state.table), [as.id], 'el as se queda, la K no da la vuelta');
  assert.deepEqual(ids(state.captured[0]).sort(), [reinaMia.id, reinaMesa.id, rey.id].sort());
  assert.deepEqual(state.score, [0, 0]);
});

// ---------------------------------------------------------------------------
// Vector 5
// ---------------------------------------------------------------------------

test('vector 5: no hay caida sobre una carta que ya desaparecio', () => {
  const miCuatroEnMesa = carta('4', 'oros');
  const cuatroRival = carta('4', 'espadas');
  const miTercerCuatro = carta('4', 'copas');

  const estado = mkState({
    hands: [[miTercerCuatro], [cuatroRival]],
    table: [miCuatroEnMesa],
    lastPlayed: { card: miCuatroEnMesa, by: 0 },
    toPlay: 1,
  });

  // El rival me cae encima y se lleva las dos.
  const primera = play(estado, cuatroRival);
  assertInvariants(primera.state);
  assert.equal(exigir(primera.events, 'caida').points, 2);
  assert.deepEqual(primera.state.table, []);

  // Su 4 capturo, o sea que ya no esta en la mesa. Mi tercer 4 no tiene a
  // que caerle.
  const segunda = play(primera.state, miTercerCuatro);
  assertInvariants(segunda.state);

  assert.equal(evento(segunda.events, 'caida'), undefined);
  assert.equal(evento(segunda.events, 'capture'), undefined);
  assert.deepEqual(ids(segunda.state.table), [miTercerCuatro.id]);
  assert.equal(segunda.state.score[0], 0);
});

// ---------------------------------------------------------------------------
// Vector 6
// ---------------------------------------------------------------------------

test('vector 6: la carta de salida no paga caida ni limpia', () => {
  const salida = carta('3', 'oros');

  const estado = mkState({
    hands: [[salida], []],
    table: [],
    lastPlayed: null,
    toPlay: 0,
  });

  const { state, events } = play(estado, salida);
  assertInvariants(state);

  assert.equal(evento(events, 'caida'), undefined);
  assert.equal(evento(events, 'limpia'), undefined, 'la mesa ya estaba vacia');
  assert.deepEqual(ids(state.table), [salida.id]);
  assert.deepEqual(state.score, [0, 0]);
});

// ---------------------------------------------------------------------------
// Vectores 7 y 8, que comparten montaje
// ---------------------------------------------------------------------------

// deal reparte stock[0..4] al jugador 0 y stock[5..9] al 1, asi que apilamos
// tres 7 arriba y el cuarto en la posicion 5. El relleno esta elegido para no
// armar otra ronda sin querer.
function montarRondaDeSietes(): { estado: State; sietes: Card[] } {
  const sietes = PALOS.map((palo) => carta('7', palo));
  const apilado = [
    sietes[0],
    sietes[1],
    sietes[2],
    carta('A', 'oros'),
    carta('2', 'copas'),
    sietes[3],
    carta('3', 'espadas'),
    carta('4', 'bastos'),
    carta('5', 'oros'),
    carta('6', 'copas'),
  ];
  const arriba = new Set(ids(apilado));
  const resto = MAZO.filter((c) => !arriba.has(c.id));

  return { estado: mkState({ stock: [...apilado, ...resto], mano: 0, toPlay: 0 }), sietes };
}

test('vector 7: la ronda se canta sola y el rival la castiga al doble', () => {
  const { estado, sietes } = montarRondaDeSietes();

  const repartido = deal(estado);
  assertInvariants(repartido.state);

  const ronda = exigir(repartido.events, 'ronda');
  assert.equal(ronda.by, 0);
  assert.equal(ronda.count, 3);
  assert.equal(ronda.points, 2);
  assert.equal(ronda.rank, RANK_ORDER.indexOf('7'));
  assert.deepEqual(repartido.state.score, [2, 0]);

  // Juego un 7 sobre mesa vacia: no captura nada.
  const mia = play(repartido.state, sietes[0]);
  assertInvariants(mia.state);
  assert.equal(evento(mia.events, 'capture'), undefined);
  assert.equal(evento(mia.events, 'limpia'), undefined);

  // El rival juega el cuarto 7. Me cae encima de una carta de mi ronda, asi
  // que todo lo que anota en esa jugada va al doble.
  const suya = play(mia.state, sietes[3]);
  assertInvariants(suya.state);

  const caida = exigir(suya.events, 'caida');
  assert.equal(caida.doubled, true);
  assert.equal(caida.points, 4);
  assert.equal(exigir(suya.events, 'limpia').points, 4);

  // Mis 2 de la ronda no me los saca nadie.
  assert.deepEqual(suya.state.score, [2, 8]);
});

test('vector 8: una ronda no se puede castigar dos veces', () => {
  const { estado, sietes } = montarRondaDeSietes();

  const repartido = deal(estado);
  const mia = play(repartido.state, sietes[0]);
  const suya = play(mia.state, sietes[3]);

  // Ya no queda ningun 7 en juego: el rival gasto el cuarto y se llevo los dos.
  const segunda = play(suya.state, sietes[1]);
  assertInvariants(segunda.state);

  assert.equal(evento(segunda.events, 'caida'), undefined);
  assert.equal(evento(segunda.events, 'capture'), undefined);
  assert.deepEqual(ids(segunda.state.table), [sietes[1].id]);
  assert.deepEqual(segunda.state.score, [2, 8]);
});

// ---------------------------------------------------------------------------
// Vector 9, en sus dos mitades
// ---------------------------------------------------------------------------

// 28 cartas para mi, 12 para el rival, mesa y mazo vacios.
function montarConteo(score: [number, number]): State {
  return mkState({
    hands: [[], []],
    table: [],
    captured: [MAZO.slice(0, 28), MAZO.slice(28)],
    stock: [],
    score,
  });
}

test('vector 9a: en 29 el conteo paga y cierro en 39', () => {
  const { state, events } = countCards(montarConteo([29, 0]));

  const mias = cartasDe(events, 0);
  assert.equal(mias.count, 28);
  assert.equal(mias.suppressed, false);
  assert.equal(mias.points, 10, '6 + ceil(8/2)');
  assert.equal(state.score[0], 39);
  assert.equal(state.winner, null);
});

test('vector 9b: en 31 el conteo no paga nada, la caida costo 8 netos', () => {
  const { state, events } = countCards(montarConteo([31, 0]));

  const mias = cartasDe(events, 0);
  assert.equal(mias.count, 28);
  assert.equal(mias.suppressed, true, 'la regla del 30');
  assert.equal(mias.points, 0);
  assert.equal(state.score[0], 31);
});

// ---------------------------------------------------------------------------
// Vector 10
// ---------------------------------------------------------------------------

test('vector 10: las cartas botadas no son de nadie', () => {
  const mesa = [carta('A', 'oros'), carta('2', 'copas'), carta('3', 'espadas')];
  const enMesa = new Set(ids(mesa));
  const resto = MAZO.filter((c) => !enMesa.has(c.id));

  const estado = mkState({
    hands: [[], []],
    table: mesa,
    captured: [resto.slice(0, 19), resto.slice(19)],
    stock: [],
  });

  const { state, events } = countCards(estado);

  assert.equal(exigir(events, 'abandoned').cards.length, 3);
  // 19 y 18, los dos por debajo del piso de 20. Los conteos no suman 40.
  assert.equal(cartasDe(events, 0).count, 19);
  assert.equal(cartasDe(events, 0).points, 0);
  assert.equal(cartasDe(events, 1).count, 18);
  assert.equal(cartasDe(events, 1).points, 0);
  assert.deepEqual(state.score, [0, 0]);
});

// ---------------------------------------------------------------------------
// Vector 11
// ---------------------------------------------------------------------------

test('vector 11: partida completa, invariantes en cada jugada', () => {
  const SEED = 12345;
  let estado = newPartida(SEED, 0);
  assertInvariants(estado);

  let jugadas = 0;

  for (let mano = 1; mano <= 4; mano++) {
    const repartido = deal(estado);
    estado = repartido.state;
    assert.equal(estado.mano, mano);
    assertInvariants(estado);

    // 5 cartas a cada uno, 10 jugadas por mano.
    for (let i = 0; i < 10; i++) {
      const opciones = legalMoves(estado);
      assert.ok(opciones.length > 0, `sin cartas legales en la mano ${mano}, jugada ${i}`);
      // Policy de juguete: siempre la primera. Aca no se mide calidad de
      // juego, se mide que el arbitro no se rompa.
      const resultado = play(estado, opciones[0]);
      estado = resultado.state;
      jugadas++;
      assertInvariants(estado);
    }

    assert.equal(estado.hands[0].length, 0);
    assert.equal(estado.hands[1].length, 0);
  }

  assert.equal(jugadas, 40, 'una partida son siempre 40 jugadas, varianza cero');
  assert.equal(estado.mano, 4);
  assert.equal(estado.stock.length, 0);

  const final = countCards(estado);
  assertInvariants(final.state);

  // A proposito no se afirma ningun puntaje. El vector 11 dorado del spec se
  // agrega cuando el resultado este revisado a mano: congelar un numero sin
  // revisarlo seria convertir un bug en contrato.
  assert.ok(final.state.score[0] >= 0);
  assert.ok(final.state.score[1] >= 0);
});

// ---------------------------------------------------------------------------
// Extras. No son vectores del spec, pero cubren lo que los vectores apoyan.
// ---------------------------------------------------------------------------

test('la tabla de cartas de la seccion 8 del spec', () => {
  assert.equal(cartasPoints(19), 0, 'debajo del piso no cuenta nada');
  assert.equal(cartasPoints(20), 6);
  assert.equal(cartasPoints(21), 7);
  assert.equal(cartasPoints(22), 7);
  assert.equal(cartasPoints(23), 8);
  assert.equal(cartasPoints(24), 8);
  assert.equal(cartasPoints(25), 9);
  assert.equal(cartasPoints(26), 9);
  assert.equal(cartasPoints(40), 16);
});

test('el mazo son 40 cartas sin 8, 9 ni 10', () => {
  const mazo = makeDeck();
  assert.equal(mazo.length, 40);
  assert.equal(new Set(ids(mazo)).size, 40, 'los ids son unicos');

  const etiquetas: readonly string[] = RANK_ORDER;
  assert.equal(etiquetas.length, 10);
  for (const fuera of ['8', '9', '10']) {
    assert.ok(!etiquetas.includes(fuera), `el ${fuera} no va en el mazo de Cuarenta`);
  }

  for (const palo of PALOS) {
    assert.equal(mazo.filter((c) => c.suit === palo).length, 10);
  }

  // De esto depende el vector 2: sin adyacencia no hay escalera que cruce.
  assert.equal(etiquetas.indexOf('J') - etiquetas.indexOf('7'), 1);
  assert.deepEqual(ranks(mazo.filter((c) => c.suit === 'oros')), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test('shuffle es determinista y no toca la entrada', () => {
  const mazo = makeDeck();
  const primera = shuffle(mazo, rng(7));
  const otraVez = shuffle(mazo, rng(7));
  const distinta = shuffle(mazo, rng(8));

  assert.deepEqual(ids(primera), ids(otraVez), 'mismo seed, mismo mazo');
  assert.notDeepEqual(ids(primera), ids(distinta), 'otro seed, otro mazo');
  assert.deepEqual(ids(mazo), ids(makeDeck()), 'la entrada no se muto');
  assert.deepEqual(ids(primera).sort(), ids(mazo).sort(), 'es una permutacion, no una perdida');
});
