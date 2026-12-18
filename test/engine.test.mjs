// Node unit tests for the pure engine: node test/engine.test.mjs
import assert from 'node:assert';
import { newGame, playCard, endTurn, canPlay, damage, MAX_HP } from '../game/src/engine.js';
import { suitBeats, suitsResonate, CARD_DEFS } from '../game/src/cards.js';
import { stageShot } from '../game/src/shots.js';

assert.equal(suitBeats('ember', 'leaf'), true);
assert.equal(suitBeats('leaf', 'tide'), true);
assert.equal(suitBeats('tide', 'ember'), true);
assert.equal(suitBeats('ember', 'tide'), false);
assert.equal(suitBeats('star', 'ember'), true);
assert.equal(suitsResonate('star', 'leaf'), true);
assert.equal(suitsResonate('ember', 'tide'), false);
assert.ok(CARD_DEFS.length >= 16);

const s = newGame(42);
assert.equal(s.you.hp, MAX_HP);
assert.equal(s.you.hand.length, 5);
assert.equal(s.opp.hand.length, 5);
assert.ok(s.intent && s.intent.suit, 'intent telegraphed');
assert.equal(s.energy, 3);

// Shield absorbs before health.
const dummy = { hp: 10, shield: 3 };
assert.deepEqual(damage(dummy, 5), { blocked: 3, dealt: 2 });
assert.equal(dummy.hp, 8);

// Playing an unaffordable / unknown card is a no-op.
assert.deepEqual(playCard(s, 999999), []);

// A full autopilot duel always terminates with a winner.
for (const seed of [1, 7, 99, 20261218]) {
  const g = newGame(seed);
  let rounds = 0;
  while (!g.winner && rounds++ < 60) {
    let guard = 0;
    while (!g.winner && guard++ < 12) {
      const playable = g.you.hand.filter((c) => canPlay(g, c));
      if (!playable.length) break;
      playCard(g, playable.sort((a, b) => b.power - a.power)[0].uid);
    }
    if (!g.winner) endTurn(g);
    assert.ok(g.you.hand.length <= 7 && g.opp.hand.length <= 7);
    assert.ok(g.you.hp >= 0 && g.opp.hp >= 0);
  }
  assert.ok(g.winner, `seed ${seed} produced a winner in ${rounds} rounds`);
}

// Screenshot scenes stage the promised screens.
assert.equal(stageShot('title', 5).screen, 'title');
assert.equal(stageShot('play', 20261218).screen, 'play');
assert.equal(stageShot('win', 20261218).state.winner, 'you');
assert.equal(stageShot('loss', 20261218).state.winner, 'opp');

console.log('engine.test.mjs: all assertions passed');
