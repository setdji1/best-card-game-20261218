// Card catalogue: four suits told apart by colour and shape, never text alone.
// Ember (triangle) beats Leaf (leaf), Leaf beats Tide (wave), Tide beats Ember.
// Star is wild: it counters any intent and resonates with any suit.
export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', beats: 'leaf' },
  leaf: { name: 'Leaf', glyph: '❧', beats: 'tide' },
  tide: { name: 'Tide', glyph: '≈', beats: 'ember' },
  star: { name: 'Star', glyph: '★', beats: null },
};

export function suitBeats(a, b) {
  if (!a || !b) return false;
  if (a === 'star') return true;
  return SUITS[a].beats === b;
}

export function suitsResonate(a, b) {
  return a === b || a === 'star' || b === 'star';
}

// kind: strike (damage), guard (shield), mend (heal), draw, surge (energy), drain (damage+heal)
export const CARD_DEFS = [
  { id: 'cinder-jab', name: 'Cinder Jab', suit: 'ember', cost: 1, kind: 'strike', power: 4, text: 'Deal 4 damage.' },
  { id: 'flare-arc', name: 'Flare Arc', suit: 'ember', cost: 2, kind: 'strike', power: 7, text: 'Deal 7 damage.' },
  { id: 'pyre-oath', name: 'Pyre Oath', suit: 'ember', cost: 3, kind: 'drain', power: 6, text: 'Deal 6, mend 3.' },
  { id: 'ember-ward', name: 'Ember Ward', suit: 'ember', cost: 1, kind: 'guard', power: 5, text: 'Gain 5 Guard.' },
  { id: 'tide-lash', name: 'Tide Lash', suit: 'tide', cost: 1, kind: 'strike', power: 4, text: 'Deal 4 damage.' },
  { id: 'undertow', name: 'Undertow', suit: 'tide', cost: 2, kind: 'draw', power: 2, text: 'Draw 2 cards.' },
  { id: 'breaker-wave', name: 'Breaker Wave', suit: 'tide', cost: 3, kind: 'strike', power: 9, text: 'Deal 9 damage.' },
  { id: 'foam-aegis', name: 'Foam Aegis', suit: 'tide', cost: 2, kind: 'guard', power: 8, text: 'Gain 8 Guard.' },
  { id: 'thorn-volley', name: 'Thorn Volley', suit: 'leaf', cost: 2, kind: 'strike', power: 6, text: 'Deal 6 damage.' },
  { id: 'sap-siphon', name: 'Sap Siphon', suit: 'leaf', cost: 2, kind: 'drain', power: 4, text: 'Deal 4, mend 4.' },
  { id: 'grove-heart', name: 'Grove Heart', suit: 'leaf', cost: 2, kind: 'mend', power: 7, text: 'Mend 7 health.' },
  { id: 'barkskin', name: 'Barkskin', suit: 'leaf', cost: 1, kind: 'guard', power: 5, text: 'Gain 5 Guard.' },
  { id: 'starfall', name: 'Starfall', suit: 'star', cost: 4, kind: 'strike', power: 12, text: 'Deal 12 damage.' },
  { id: 'lucky-comet', name: 'Lucky Comet', suit: 'star', cost: 1, kind: 'surge', power: 2, text: 'Gain 2 energy.' },
  { id: 'moonlit-pact', name: 'Moonlit Pact', suit: 'star', cost: 2, kind: 'draw', power: 3, text: 'Draw 3 cards.' },
  { id: 'nova-veil', name: 'Nova Veil', suit: 'star', cost: 2, kind: 'guard', power: 7, text: 'Gain 7 Guard.' },
];

const RECIPE = [
  'cinder-jab', 'cinder-jab', 'flare-arc', 'pyre-oath', 'ember-ward', 'ember-ward',
  'tide-lash', 'tide-lash', 'undertow', 'breaker-wave', 'foam-aegis', 'foam-aegis',
  'thorn-volley', 'thorn-volley', 'sap-siphon', 'grove-heart', 'barkskin', 'barkskin',
  'starfall', 'lucky-comet', 'moonlit-pact', 'nova-veil', 'flare-arc', 'breaker-wave',
];

let uid = 0;
export function buildDeck(rng) {
  const byId = Object.fromEntries(CARD_DEFS.map((d) => [d.id, d]));
  const deck = RECIPE.map((id) => ({ ...byId[id], uid: ++uid }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
