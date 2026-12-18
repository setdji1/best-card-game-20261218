// Pure duel rules for Ember & Tide — no DOM, so node can unit-test every rule.
import { buildDeck, makeRng, suitBeats, suitsResonate } from './cards.js';

export const MAX_HP = 26;
export const HAND_SIZE = 5;
export const RESONANCE_BONUS = 3;
export const COUNTER_GUARD = 4;

function fighter(rng) {
  return { hp: MAX_HP, shield: 0, deck: buildDeck(rng), hand: [], discard: [] };
}

export function newGame(seed = Date.now()) {
  const rng = makeRng(seed);
  const state = {
    seed, rng, round: 1, turn: 'you', energy: 3, maxEnergy: 3,
    you: fighter(rng), opp: fighter(rng),
    playedThisTurn: [], resonanceUsed: false, counterUsed: false,
    intent: null, log: [], winner: null, cardsPlayed: { you: 0, opp: 0 },
  };
  draw(state.you, HAND_SIZE, rng);
  draw(state.opp, HAND_SIZE, rng);
  state.intent = chooseIntent(state);
  return state;
}

export function draw(f, n, rng) {
  for (let i = 0; i < n; i++) {
    if (f.deck.length === 0) {
      if (f.discard.length === 0) return;
      f.deck = f.discard.splice(0);
      for (let k = f.deck.length - 1; k > 0; k--) {
        const j = Math.floor(rng() * (k + 1));
        [f.deck[k], f.deck[j]] = [f.deck[j], f.deck[k]];
      }
    }
    if (f.hand.length < 7) f.hand.push(f.deck.pop());
    else f.discard.push(f.deck.pop());
  }
}

export function damage(target, amount) {
  const blocked = Math.min(target.shield, amount);
  target.shield -= blocked;
  const dealt = amount - blocked;
  target.hp = Math.max(0, target.hp - dealt);
  return { blocked, dealt };
}

// The Keeper telegraphs one card: its suit and power are public, so you can counter it.
export function chooseIntent(state) {
  const strikes = state.opp.hand.filter((c) => c.kind === 'strike' || c.kind === 'drain');
  const pool = strikes.length ? strikes : state.opp.hand;
  if (!pool.length) return null;
  const card = pool.reduce((a, b) => (b.power > a.power ? b : a));
  return { suit: card.suit, power: card.power, name: card.name, uid: card.uid };
}

export function canPlay(state, card) {
  return state.turn === 'you' && !state.winner && card.cost <= state.energy;
}

/** Play one of your cards. Returns events for the renderer to animate. */
export function playCard(state, uid) {
  const idx = state.you.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return [];
  const card = state.you.hand[idx];
  if (!canPlay(state, card)) return [];
  state.you.hand.splice(idx, 1);
  state.energy -= card.cost;
  state.cardsPlayed.you++;
  const events = [{ type: 'played', who: 'you', card }];

  // Resonance: second card resonating with an earlier one this turn hits harder.
  let bonus = 0;
  if (!state.resonanceUsed && state.playedThisTurn.some((c) => suitsResonate(c.suit, card.suit))) {
    bonus = RESONANCE_BONUS;
    state.resonanceUsed = true;
    events.push({ type: 'resonance', card });
  }
  // Counter: beating the telegraphed intent suit earns Guard, once per turn.
  if (!state.counterUsed && state.intent && suitBeats(card.suit, state.intent.suit)) {
    state.counterUsed = true;
    state.you.shield += COUNTER_GUARD;
    events.push({ type: 'counter', amount: COUNTER_GUARD, card });
  }
  applyEffect(state, 'you', card, bonus, events);
  state.playedThisTurn.push(card);
  state.you.discard.push(card);
  checkWinner(state, events);
  return events;
}

function applyEffect(state, who, card, bonus, events) {
  const me = state[who];
  const foe = who === 'you' ? state.opp : state.you;
  const power = card.power + (card.kind === 'strike' || card.kind === 'drain' || card.kind === 'guard' ? bonus : 0);
  if (card.kind === 'strike' || card.kind === 'drain') {
    const r = damage(foe, power);
    events.push({ type: 'damage', who, target: who === 'you' ? 'opp' : 'you', amount: r.dealt, blocked: r.blocked, card });
  }
  if (card.kind === 'drain') {
    const healed = Math.min(MAX_HP - me.hp, Math.ceil(card.power / 2) + (card.id === 'sap-siphon' ? 2 : 0));
    me.hp += healed;
    events.push({ type: 'heal', who, amount: healed, card });
  }
  if (card.kind === 'guard') {
    me.shield += power;
    events.push({ type: 'guard', who, amount: power, card });
  }
  if (card.kind === 'mend') {
    const healed = Math.min(MAX_HP - me.hp, card.power + bonus);
    me.hp += healed;
    events.push({ type: 'heal', who, amount: healed, card });
  }
  if (card.kind === 'draw') {
    draw(me, card.power, state.rng);
    events.push({ type: 'draw', who, amount: card.power, card });
  }
  if (card.kind === 'surge') {
    if (who === 'you') state.energy += card.power;
    events.push({ type: 'surge', who, amount: card.power, card });
  }
}

function checkWinner(state, events) {
  if (state.winner) return;
  if (state.opp.hp <= 0) state.winner = 'you';
  else if (state.you.hp <= 0) state.winner = 'opp';
  if (state.winner) events.push({ type: 'gameover', winner: state.winner });
}

/** End your turn: the Keeper plays a readable, greedy-but-fair turn, then a new round begins. */
export function endTurn(state) {
  if (state.winner || state.turn !== 'you') return [];
  const events = [{ type: 'turn', who: 'opp' }];
  state.turn = 'opp';
  state.opp.shield = Math.floor(state.opp.shield / 2); // guard fades between turns
  let energy = Math.min(3 + Math.floor(state.round / 2), 6);
  const played = [];
  // Keeper logic you can read: heal when hurt, guard when you threaten, else strike hard.
  while (true) {
    const affordable = state.opp.hand.filter((c) => c.cost <= energy);
    if (!affordable.length) break;
    const pick = pickKeeperCard(state, affordable);
    if (!pick) break;
    state.opp.hand.splice(state.opp.hand.indexOf(pick), 1);
    energy -= pick.cost;
    state.cardsPlayed.opp++;
    let bonus = 0;
    if (played.some((c) => suitsResonate(c.suit, pick.suit)) && !played.resonanceDone) {
      bonus = RESONANCE_BONUS; played.resonanceDone = true;
      events.push({ type: 'resonance', card: pick, who: 'opp' });
    }
    events.push({ type: 'played', who: 'opp', card: pick });
    applyEffect(state, 'opp', pick, bonus, events);
    played.push(pick);
    state.opp.discard.push(pick);
    checkWinner(state, events);
    if (state.winner) return events;
  }
  draw(state.opp, Math.max(0, HAND_SIZE - state.opp.hand.length), state.rng);
  state.round++;
  state.turn = 'you';
  state.you.shield = Math.floor(state.you.shield / 2);
  state.maxEnergy = Math.min(3 + Math.floor((state.round - 1) / 2), 6);
  state.energy = state.maxEnergy;
  state.playedThisTurn = [];
  state.resonanceUsed = false;
  state.counterUsed = false;
  draw(state.you, Math.max(0, HAND_SIZE - state.you.hand.length), state.rng);
  state.intent = chooseIntent(state);
  events.push({ type: 'turn', who: 'you', round: state.round });
  return events;
}

function pickKeeperCard(state, affordable) {
  const by = (kind) => affordable.filter((c) => c.kind === kind).sort((a, b) => b.power - a.power)[0];
  if (state.opp.hp <= 9 && (by('mend') || by('drain'))) return by('mend') || by('drain');
  if (state.you.hp <= 8 && by('strike')) return by('strike'); // goes for the finish
  if (state.opp.shield === 0 && state.round > 1 && by('guard') && state.rng() < 0.55) return by('guard');
  return by('strike') || by('drain') || by('draw') || by('guard') || by('mend') || by('surge') || null;
}

export function scoreLine(state) {
  return `Round ${state.round} · You ${state.you.hp} ♥ — Keeper ${state.opp.hp} ♥ · cards played ${state.cardsPlayed.you}–${state.cardsPlayed.opp}`;
}
