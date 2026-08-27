# Cuarenta 1v1 — Rules Spec v2

Closed spec. Everything below is decided unless marked `ASSUMED`.

Terminology used throughout:
- **mano** — one deal of 5 cards to each player
- **partida** — one full pass through all 40 cards, 4 manos, ending in the card count
- **juego** — repeated partidas until someone reaches 40 points

---

## 1. Deck

40 cards. Standard deck with 8s, 9s and 10s removed.

Rank order: `A 2 3 4 5 6 7 J Q K`

- 7 and J are adjacent. There is no gap.
- K does **not** wrap to A. Runs stop at K.

*Engine note.* Rank is an index into `RANK_ORDER`, never a face value. Re-adding 8s later is an array insert and every escalera rule keeps working untouched.

## 2. Setup

- Table starts empty.
- 5 cards to each player. 30 remain in the stock.
- Coin toss decides who plays first.
- After both hands empty, deal 5 more each. 4 manos per partida, all 40 cards used.

*Note.* Going second is stronger, since you get the first caída chance and the leader must expose a card blind. "Rival always leads" is a free boss modifier later.

## 3. Turn

Players alternate. You must play exactly one card. Passing is not allowed.

## 4. Capture

**Match capture.** If your card matches the rank of a card on the table, you capture both. Mandatory and automatic.

**Escalera.** After a match capture, continue taking cards in ascending consecutive rank from the captured rank while each next rank is present. Stop at the first gap. Stop at K.

Escalera requires a match capture first. You cannot start a run on a rank you did not just capture.

Ascending only. Mandatory.

*Engine note.* Implement escalera depth as a parameter and have every base policy pass "run fully." Costs nothing now, and the joker layer will want to invert this ("score mult for every card you leave behind").

## 5. Caída — 2 points

You score caída when the card you capture is the same card your opponent played on the **immediately preceding turn**.

It fires only if their card survived on the table. A card that captured something is gone and cannot be caído.

No caída on the first play of a mano.

Caída does not replace the capture. You caer, you take both cards, and you run the escalera normally.

**Caídas are created by your opponent's failures.** Their card only stays on the table when it captures nothing. Playing a capturing card is therefore a defensive act. This is the tactical core of the game.

## 6. Limpia — 2 points

You score limpia when your play clears every card from the table.

- Counts when the table held only one card.
- Does not count if the table was already empty.
- Stacks with caída. One play can score 4.

## 7. Ronda

| Hand | Points |
|---|---|
| Three of a kind | 2 |
| Four of a kind | 4 |

- Counts on any of the 4 manos, not just the opening deal.
- Automatic. The game declares it, so it is public information.
- Scores **immediately on the deal**.
- Four of a kind pays 4 only. It does not also pay the ronda.

**The doubling rule.** If your opponent scores a caída on one of your ronda cards, everything that play scores for them is doubled. Caída alone pays 4. Caída plus limpia pays 8.

You keep your own 2 points regardless.

Two consequences:

1. **Four of a kind is immune.** No card exists to caer on you. The ronda-to-cuarenta ladder is safety as well as points.
2. **The rule is self-limiting.** With three of a rank, the opponent holds at most one. Spending it on you removes both cards from play, so a ronda can be punished at most once, and only if the fourth card is in their hand rather than still in the stock.

## 8. Cartas — end of partida

Let `n` be your captured card count.

```
n < 20        -> 0 points
n >= 20       -> 6 + ceil((n - 20) / 2)
```

| n | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | ... | 40 |
|---|---|---|---|---|---|---|---|---|---|---|
| pts | 0 | 6 | 7 | 7 | 8 | 8 | 9 | 9 | ... | 16 |

Cards abandoned on the table at the end of a partida go to nobody. The two counts do not necessarily sum to 40, so both players can fall short of 20 and score nothing.

`ASSUMED` An exact 20/20 split pays both players 6.

**The 30 rule.** A player at 30 or more points when the count happens scores no cartas at all. Evaluated per player at counting time.

## 9. Winning

First to 40 wins.

A player reaching 40 mid-partida wins immediately. Cartas can also be the winning points.

`ASSUMED` Reaching 40 ends the partida instantly, not at the end of the current mano.
`ASSUMED` A juego is a single race to 40.

---

## 10. Consequences worth coding against

These follow from the rules above. Assert them.

**The table never holds two cards of the same rank.** Capture is mandatory and automatic, so a duplicate is impossible. Run this assertion after every play. It will catch engine bugs immediately. Any future joker that lets you decline a capture breaks this and every assumption built on it.

**Caída is a strict subset of match capture.** Never a parallel event.

**Scoring can be actively harmful near 30.** At 29 going into the count, one caída costs roughly 8 net points. You cannot refuse a caída, but you choose what to play, so avoiding one is a real decision. A ronda dealt at 29 forces you over the line with no choice at all.

**Every juego has three acts.** Below 30 cartas dominates and volume wins. Near 30 there is a threshold to time. Above 30 only 2-point events count.

**Pacing risk.** Once both players pass 30, every remaining point comes in 2s from rare events. Measure how long that endgame runs.

---

## 11. Scoring events

| Event | Base | Fires |
|---|---|---|
| `caida` | 2 | on play |
| `limpia` | 2 | on play |
| `ronda_3` | 2 | on deal |
| `ronda_4` | 4 | on deal |
| `cartas` | formula | end of partida, suppressed at 30+ |

`escalera` is **not** a scoring event in the base game. Emit it as a non-scoring log entry so the simulation can measure its frequency. It becomes scorable only in the Balatro layer.

---

## 12. State

```ts
type Rank = 0|1|2|3|4|5|6|7|8|9;        // index into RANK_ORDER
type Suit = 'oros'|'copas'|'espadas'|'bastos';
type Card = { rank: Rank; suit: Suit; id: string };
type P = 0 | 1;

type State = {
  hands:    [Card[], Card[]];
  table:    Card[];                      // invariant: no duplicate ranks
  stock:    Card[];
  captured: [Card[], Card[]];
  score:    [number, number];
  toPlay:   P;
  lastPlayed: { card: Card; by: P } | null;   // caida fires only if card.id is still in table
  rondaRanks: [Rank[], Rank[]];               // per mano, drives the doubling rule
  mano: 1 | 2 | 3 | 4;
};

type Event =
  | { type:'caida';    by:P; card:Card; points:number; doubled:boolean }
  | { type:'limpia';   by:P; points:number; doubled:boolean }
  | { type:'ronda';    by:P; rank:Rank; count:3|4; points:number }
  | { type:'escalera'; by:P; cards:Card[] }               // no points
  | { type:'capture';  by:P; cards:Card[] }
  | { type:'cartas';   by:P; count:number; points:number; suppressed:boolean }
  | { type:'win';      by:P; at:'midPartida'|'count' };
```

Keep `id` on every card. You will need to trace one physical card through a partida when a scoring bug shows up, and rank plus suit stops being unique the moment you start adding cards.

---

## 13. Test vectors

Write these before the engine.

1. **Basic caída.** Table empty. Opponent leads a 5. You play a 5.
   → caída 2, capture both, table empty, limpia 2. Total 4.

2. **Escalera through the gap.** Table `6 7 J Q`, the 6 is opponent's last play. You play a 6.
   → caída 2, capture both 6s, escalera takes 7, J, Q. Table empty, limpia 2. Total 4 points, 5 cards.

3. **Escalera stops at a gap.** Table `2 3 5`, the 2 is opponent's last play. You play a 2.
   → take 2, 2, 3. The 5 stays. Caída 2, no limpia.

4. **Escalera stops at K.** Table `Q K A`. You capture the Q.
   → take Q, Q, K. The A stays. No wrap.

5. **Caída on a vanished card.** Table holds your 4. Opponent plays a 4 and captures it. You play your third 4.
   → no caída, no capture, your 4 sits on the table.

6. **Lead card.** You lead the first play of a mano. → no caída, no limpia.

7. **Ronda doubled.** You are dealt three 7s, ronda 2 to you immediately. You play a 7, it does not capture. Opponent plays the fourth 7 and clears the table.
   → they score caída 4 plus limpia 4 = 8. You keep your 2.

8. **Ronda cannot be punished twice.** Continue from 7. You play your second 7.
   → no 7 remains in play, no caída possible.

9. **The 30 trap.** You are at 29 entering the count with 28 cards.
   → 6 + ceil(8/2) = 10 points, final 39.
   Same partida, you scored one caída first, so you are at 31.
   → cartas suppressed, final 31. The caída cost 8 net points.

10. **Abandoned cards.** Stock empty, both hands empty, 3 cards on the table, split 19/18.
    → nobody scores cartas.

11. **Full partida regression.** Fixed seed played to a known final score. Add once the engine runs.

---

## 14. Variants dropped from the base game

Two lists. The first is real forks in how Cuarenta gets played, phrased so you
can recognise them rather than recall them. The second is invented.

Boss modifiers do not have to be authentic. Balatro's bosses are made up and
nobody minds. Authenticity is a bonus.

### 14a. Real forks, where this spec picked a side

Tick any you have actually seen someone play. Leave the rest.

| # | The other way of playing it | Spec section |
|---|---|---|
| 1 | Escalera runs downward too, not only up | 4 |
| 2 | K wraps around to A, so runs continue | 1 |
| 3 | Ronda only counts on the opening deal | 7 |
| 4 | Ronda must be sung out loud or it does not count | 7 |
| 5 | The count threshold is 19, not 20 | 8 |
| 6 | An odd count rounds the other way | 8 |
| 7 | Cards left on the table go to whoever captured last | 8 |
| 8 | You cannot win on the count, the last point must be a caida or limpia | 9 |
| 9 | Capturing the table's only card is not a limpia | 6 |
| 10 | No 30 rule at all, the count always pays | 8 |

Number 10 is already a known variant, since the base spec includes the 30 rule
by preference rather than necessity. The simulation says it suppresses about
one count in seven, so removing it is a real difficulty change and not a
cosmetic one.

### 14b. Invented modifiers

Design these against the measured frequencies rather than by feel. Every entry
below is a one-line change to `rules.ts` and can be simulated in under a minute.

Baseline for a player in one partida, greedy against greedy:

| source | share of points |
|---|---|
| caida | 47% |
| limpia | 23% |
| cartas | 27% |
| ronda | 3% |

Escalera fires 4.44 times a partida and pulls 6.63 extra cards while scoring
nothing directly. It is the most frequent mechanic in the game and the most
invisible, which makes it the best thing to attack.

See `docs/bosses.md` for the tuned set of eight.
