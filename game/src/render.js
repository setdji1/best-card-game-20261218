// DOM rendering: hands, health, intent, energy, overlays and floating effects.
import { SUITS } from './cards.js';
import { MAX_HP, canPlay, scoreLine } from './engine.js';

const $ = (id) => document.getElementById(id);
const KIND_LABEL = { strike: 'STRIKE', guard: 'GUARD', mend: 'MEND', draw: 'DRAW', surge: 'SURGE', drain: 'DRAIN' };

export function cardEl(card, index, playable, onPlay) {
  const suit = SUITS[card.suit];
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `card suit-${card.suit}${playable ? ' playable' : ''}`;
  el.disabled = !playable;
  el.setAttribute('aria-label', `${card.name}, ${suit.name}, cost ${card.cost}. ${card.text}`);
  el.innerHTML = `<span class="cost">${card.cost}</span><span class="key">${index + 1}</span>
    <div class="suit">${suit.glyph}</div><h3>${card.name}</h3>
    <div class="kind">${suit.name.toUpperCase()} · ${KIND_LABEL[card.kind]}</div>
    <p>${card.text}</p><div class="power">${suit.glyph} ${card.power}</div>`;
  el.addEventListener('click', () => onPlay(card.uid));
  return el;
}

export function render(state, { banner, onPlay, busy }) {
  $('round-pill').textContent = `Round ${state.round} · ${state.turn === 'you' ? 'Your turn' : "Keeper's turn"}`;
  $('opp-hp').textContent = state.opp.hp;
  $('you-hp').textContent = state.you.hp;
  $('opp-hp-fill').style.width = `${(state.opp.hp / MAX_HP) * 100}%`;
  $('you-hp-fill').style.width = `${(state.you.hp / MAX_HP) * 100}%`;
  $('opp-shield').textContent = `🛡 ${state.opp.shield}`;
  $('you-shield').textContent = `🛡 ${state.you.shield}`;
  $('opp-deck').textContent = state.opp.deck.length;
  $('you-deck').textContent = state.you.deck.length;
  const intent = state.intent;
  $('intent').textContent = intent
    ? `⚠ Intent: ${SUITS[intent.suit].glyph} ${SUITS[intent.suit].name} strike for ${intent.power} — counter it for +4 Guard`
    : 'Intent: the Keeper is gathering strength…';
  $('banner').textContent = banner;

  const oppHand = $('opp-hand');
  oppHand.innerHTML = '';
  state.opp.hand.forEach((c, i) => {
    const back = document.createElement('div');
    back.className = 'card-back';
    back.style.setProperty('--tilt', `${(i - (state.opp.hand.length - 1) / 2) * 4}deg`);
    back.textContent = '✦';
    oppHand.appendChild(back);
  });

  const energy = $('energy');
  energy.innerHTML = '';
  for (let i = 0; i < Math.max(state.maxEnergy, state.energy); i++) {
    const orb = document.createElement('span');
    orb.className = `orb${i < state.energy ? ' on' : ''}`;
    orb.textContent = '◆';
    energy.appendChild(orb);
  }
  const energyLabel = document.createElement('span');
  energyLabel.textContent = `${state.energy} energy`;
  energy.appendChild(energyLabel);

  const hand = $('your-hand');
  hand.innerHTML = '';
  state.you.hand.forEach((card, i) => {
    hand.appendChild(cardEl(card, i, !busy && canPlay(state, card), onPlay));
  });
  $('end-turn').disabled = busy || state.turn !== 'you' || !!state.winner;

  const pips = $('combo-pips').children;
  pips[0].className = state.playedThisTurn.length >= 1 ? 'on' : '';
  pips[1].className = state.resonanceUsed ? 'on' : '';
  $('combo-text').textContent = state.resonanceUsed
    ? 'Resonance spent (+3 landed)'
    : state.playedThisTurn.length
      ? `match ${SUITS[state.playedThisTurn[0].suit].glyph} for +3`
      : 'same suit ×2 = +3 power';
}

export function showPlayed(events) {
  const row = $('played-row');
  row.innerHTML = '';
  for (const e of events.filter((x) => x.type === 'played')) {
    const suit = SUITS[e.card.suit];
    const el = document.createElement('div');
    el.className = 'played';
    el.style.borderTop = `6px solid ${{ ember: '#ff6b35', tide: '#2ec4e6', leaf: '#4caf62', star: '#c792ff' }[e.card.suit]}`;
    el.innerHTML = `<b>${suit.glyph} ${e.card.name}</b>${e.who === 'you' ? 'You' : 'Keeper'} · ${e.card.text}`;
    row.appendChild(el);
  }
}

export function floatText(text, color, xPct, yPct) {
  const el = document.createElement('div');
  el.className = 'float';
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${xPct}%`;
  el.style.top = `${yPct}%`;
  $('fx').appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

export function sparks(color, xPct, yPct, n = 16) {
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div');
    el.className = 'spark';
    el.style.background = color;
    el.style.left = `${xPct}%`;
    el.style.top = `${yPct}%`;
    const a = (i / n) * Math.PI * 2;
    el.style.setProperty('--dx', `${Math.cos(a) * (60 + Math.random() * 90)}px`);
    el.style.setProperty('--dy', `${Math.sin(a) * (50 + Math.random() * 80)}px`);
    $('fx').appendChild(el);
    setTimeout(() => el.remove(), 1150);
  }
}

const RULES_HTML = `<div class="rules">
  <div class="rule"><b>◆ Spend energy</b>Play cards from your hand (click or keys 1–7). Energy refills and grows each round.</div>
  <div class="rule"><b>▲≈❧★ Read the intent</b>The Keeper telegraphs its strike. Counter its suit — Ember▸Leaf▸Tide▸Ember, Star wild — for +4 Guard.</div>
  <div class="rule"><b>✦ Resonance</b>Two resonating suits in one turn: the second card gains +3 power. Guard halves each round.</div>
</div>`;

export function showTitle(onStart) {
  const o = $('overlay');
  o.className = 'show';
  o.innerHTML = `<div class="panel">
    <div style="font-size:34px">▲ <span style="color:#2ec4e6">≈</span> <span style="color:#7bd88a">❧</span> <span style="color:#c792ff">★</span></div>
    <h1><span class="e">EMBER</span> &amp; <span class="t">TIDE</span></h1>
    <p class="sub">A lantern card duel against the Keeper of the harbour light.<br>First to dim the other's 26 ♥ wins the night.</p>
    ${RULES_HTML}
    <button class="big-btn" id="start-btn" type="button">⚔ Begin the duel</button>
    <p class="sub" style="font-size:14px">Mouse or keyboard · Enter ends turn · R restarts · M sound · H rules</p>
  </div>`;
  $('start-btn').addEventListener('click', onStart);
}

export function showRules(onClose) {
  const o = $('overlay');
  o.className = 'show';
  o.innerHTML = `<div class="panel"><h1 style="font-size:38px">How to play</h1>
    <p class="sub">You and the Keeper each hold 5 cards and 26 ♥. On your turn, spend energy on strikes, guards, mends, draws and surges, then End Turn. The Keeper then plays the strike it telegraphed — unless you countered its suit for Guard or finished it first. Decks reshuffle from discards; nobody runs out of night.</p>
    ${RULES_HTML}<button class="big-btn" id="close-btn" type="button">Back to the table</button></div>`;
  $('close-btn').addEventListener('click', onClose);
}

export function showEnd(state, onRestart) {
  const won = state.winner === 'you';
  const o = $('overlay');
  o.className = 'show';
  o.innerHTML = `<div class="panel">
    <div style="font-size:44px">${won ? '✦ 🏮 ✦' : '☾'}</div>
    <h1 class="${won ? 'win-title' : 'loss-title'}">${won ? 'THE LIGHT IS YOURS' : 'THE TIDE TAKES YOU'}</h1>
    <p class="sub">${won
      ? 'The Keeper bows, lantern lowered. The harbour glows in your colours tonight.'
      : 'Your lantern gutters out — but the Keeper leaves a match on the table.'}</p>
    <p class="score-line">${scoreLine(state)}</p>
    ${RULES_HTML}
    <button class="big-btn" id="again-btn" type="button">↻ Duel again</button>
  </div>`;
  $('again-btn').addEventListener('click', onRestart);
}

export function hideOverlay() {
  $('overlay').className = '';
  $('overlay').innerHTML = '';
}
