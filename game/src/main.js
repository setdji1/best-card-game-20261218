// Ember & Tide — input, turn flow and event animation wiring.
import { newGame, playCard, endTurn } from './engine.js';
import { render, showPlayed, showTitle, showRules, showEnd, hideOverlay, floatText, sparks } from './render.js';
import { stageShot } from './shots.js';
import { sfx, setSound, soundOn } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261218;
let state = newGame(seed);
let banner = 'Your turn — play cards, then End Turn.';
let busy = false;
let started = false;

function draw() {
  render(state, { banner, busy, onPlay: handlePlay });
}

function narrate(events) {
  for (const e of events) {
    if (e.type === 'damage' && e.amount > 0) {
      const onOpp = e.target === 'opp';
      floatText(`-${e.amount} ♥`, onOpp ? '#ff8a5c' : '#ff5c7a', onOpp ? 62 : 38, onOpp ? 16 : 68);
      sparks(onOpp ? '#ff6b35' : '#ff5c7a', onOpp ? 60 : 40, onOpp ? 18 : 70);
      sfx.hit();
      document.getElementById(onOpp ? 'opponent-card' : 'player-zone').classList.add('shake');
      setTimeout(() => document.querySelectorAll('.shake').forEach((el) => el.classList.remove('shake')), 450);
    }
    if (e.type === 'resonance') { banner = '✦ RESONANCE! +3 power!'; sfx.resonance(); }
    if (e.type === 'counter') { banner = `Countered the intent — +${e.amount} Guard!`; sfx.guard(); }
    if (e.type === 'heal' && e.amount > 0) sfx.heal();
    if (e.type === 'guard') sfx.guard();
  }
}

function afterEvents(events) {
  showPlayed(events);
  narrate(events);
  draw();
  if (state.winner) {
    busy = true;
    setTimeout(() => {
      if (state.winner === 'you') { sfx.win(); sparks('#f2c14e', 50, 40, 42); } else sfx.loss();
      showEnd(state, restart);
      draw();
    }, 900);
  }
}

function handlePlay(uid) {
  if (busy || !started || state.winner) return;
  const events = playCard(state, uid);
  if (!events.length) return;
  sfx.play();
  banner = state.energy > 0 ? 'Nice. Keep going, or End Turn.' : 'Out of energy — End Turn when ready.';
  afterEvents(events);
}

function handleEndTurn() {
  if (busy || !started || state.winner || state.turn !== 'you') return;
  busy = true;
  banner = 'The Keeper answers…';
  draw();
  setTimeout(() => {
    const events = endTurn(state);
    busy = false;
    if (!state.winner) banner = `Round ${state.round} — your turn. Read the intent, then strike.`;
    afterEvents(events);
  }, 650);
}

function restart() {
  state = newGame((Math.random() * 1e9) | 0);
  banner = 'A fresh duel. Your turn — play cards, then End Turn.';
  busy = false;
  started = true;
  hideOverlay();
  showPlayed([]);
  draw();
}

function start() {
  started = true;
  hideOverlay();
  draw();
}

document.getElementById('end-turn').addEventListener('click', handleEndTurn);
document.getElementById('restart-btn').addEventListener('click', restart);
document.getElementById('help-btn').addEventListener('click', () => showRules(() => { hideOverlay(); draw(); }));
document.getElementById('sound-btn').addEventListener('click', (e) => {
  setSound(!soundOn());
  e.currentTarget.textContent = soundOn() ? '♪ Sound on' : '♪ Sound off';
});
document.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '7') {
    const card = state.you.hand[Number(e.key) - 1];
    if (card) handlePlay(card.uid);
  } else if (e.key === 'Enter' || e.key === 'e' || e.key === 'E' || e.key === ' ') {
    e.preventDefault();
    if (!started) start(); else handleEndTurn();
  } else if (e.key === 'r' || e.key === 'R') restart();
  else if (e.key === 'h' || e.key === 'H') showRules(() => { hideOverlay(); draw(); });
  else if (e.key === 'm' || e.key === 'M') document.getElementById('sound-btn').click();
});

// Boot: a ?shot= scene for screenshots, otherwise the title screen over a live table.
const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, seed);
  state = staged.state;
  banner = staged.banner;
  started = staged.screen !== 'title';
  draw();
  if (staged.events) showPlayed(staged.events);
  if (staged.screen === 'title') showTitle(start);
  if (staged.screen === 'end') { busy = true; draw(); showEnd(state, restart); }
} else {
  draw();
  showTitle(start);
}
