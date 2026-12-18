// Screenshot scenes (?shot=title|play|win|loss&seed=N): each plays the real
// rules forward with a simple autopilot, so every frame is a true game state.
import { newGame, playCard, endTurn, canPlay } from './engine.js';

function autopilotTurn(state) {
  let guard = 0;
  while (!state.winner && guard++ < 12) {
    const playable = state.you.hand.filter((c) => canPlay(state, c));
    if (!playable.length) break;
    // Prefer resonating strikes, then any strike, then utility.
    const playedSuits = state.playedThisTurn.map((c) => c.suit);
    const pick = playable.find((c) => c.kind === 'strike' && playedSuits.includes(c.suit))
      || playable.filter((c) => c.kind === 'strike' || c.kind === 'drain').sort((a, b) => b.power - a.power)[0]
      || playable[0];
    playCard(state, pick.uid);
  }
  if (!state.winner) endTurn(state);
}

export function stageShot(name, seed) {
  const state = newGame(seed);
  if (name === 'title') return { state, screen: 'title', banner: 'Your turn — play cards, then End Turn.' };
  if (name === 'play') {
    autopilotTurn(state);
    autopilotTurn(state);
    // Leave a card mid-turn on the table so the arena reads as action.
    const playable = state.you.hand.filter((c) => canPlay(state, c));
    const events = playable.length ? playCard(state, playable[0].uid) : [];
    return { state, screen: 'play', events, banner: 'Resonance is lit — match the suit for +3, or counter the intent!' };
  }
  // win / loss: play whole duels with the autopilot until the wanted ending.
  for (let attempt = 0; attempt < 60; attempt++) {
    const s = newGame(seed + attempt * 7919);
    let rounds = 0;
    while (!s.winner && rounds++ < 40) {
      if (name === 'loss') {
        // A hurried player: dump cheapest cards, never guard.
        let g = 0;
        while (!s.winner && g++ < 10) {
          const cheap = s.you.hand.filter((c) => canPlay(s, c) && c.kind !== 'guard' && c.kind !== 'mend')
            .sort((a, b) => a.cost - b.cost)[0];
          if (!cheap) break;
          playCard(s, cheap.uid);
        }
        if (!s.winner) endTurn(s);
      } else {
        autopilotTurn(s);
      }
    }
    if (s.winner === (name === 'win' ? 'you' : 'opp')) {
      return { state: s, screen: 'end', banner: name === 'win' ? 'The Keeper\'s lantern goes dark!' : 'Your lantern gutters out…' };
    }
  }
  return { state, screen: 'play', banner: 'Your turn — play cards, then End Turn.' };
}
