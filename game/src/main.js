// EMBERCROWN entry point: screens, match flow, rival turn pacing, particles, feats
// and records. Rules live in engine.js, the rival brain in ai.js, drawing in render.js.

import { CARD_BY_ID, CARDS, PLAYER_DECK, RIVALS } from './cards.js';
import {
  attackWith, burnCard, canPlay, createMatch, defOf, drainEvents, endTurn,
  legalTargets, needsTarget, playCard,
} from './engine.js';
import { chooseIntent, rivalStep } from './ai.js';
import { boardRect, drawScene, handRect, LAYOUT, rectCenter, VIEW_H, VIEW_W } from './render.js';
import { attachInput } from './input.js';
import { isMuted, sfx, startAmbience, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(`embercrown.${key}`);
    return raw === null ? fallback : JSON.parse(raw);
  } catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(`embercrown.${key}`, JSON.stringify(value)); } catch { /* private mode */ }
}

const view = {
  screen: 'title', state: null, mode: 'ladder', rivalIndex: 0,
  unlocked: Math.min(RIVALS.length - 1, load('unlocked', 0)),
  feats: load('feats', []),
  records: load('records', { wins: 0, bestWave: 0, ignites: 0 }),
  draftAdds: load('draftAdds', []),
  draft: [], newFeats: [], wave: 1, score: 0, endlessHp: 30,
  hover: null, hits: [], selectedUid: null, burnMode: false, help: false,
  message: null, intentUid: null, intentName: null,
  targeting: null, anims: [], rings: [], hiddenUids: new Set(), inputLock: 0,
  particles: [], floaters: [], banner: null, shake: 0, time: 0, muted: isMuted(),
};
let rivalTimer = 0;
let endTimer = 0;
let matchCounted = false;

function announce(text) { if (status) status.textContent = text; }

function awardFeat(id) {
  if (view.feats.includes(id)) return;
  view.feats.push(id);
  view.newFeats.push(id);
  save('feats', view.feats);
  sfx.feat();
}

function burst(x, y, color, count = 22, speed = 190) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    view.particles.push({
      x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 60,
      r: 2 + Math.random() * 3.4, color, age: 0, life: 0.55 + Math.random() * 0.6,
    });
  }
}

function floater(text, x, y, color, size = 27) {
  view.floaters.push({ text, x, y, color, size, age: 0, life: 1.15 });
}

function banner(text, sub, color) {
  view.banner = { text, sub, color, age: 0, life: 1.5 };
}

const HERO_POS = { player: { x: 128, y: 600 }, rival: { x: 128, y: 92 } };
const BOARD_POS = { player: { x: 640, y: 452 }, rival: { x: 640, y: 262 } };
const METER_POS = { x: 640, y: 345 };

// Where every visible card sits right now, so an action's events can be
// turned into physical motion from the card's old rect to its new one.
function snapshotRects() {
  const snap = { hand: { player: new Map(), rival: new Map() }, board: { player: new Map(), rival: new Map() } };
  const state = view.state;
  if (!state) return snap;
  for (const side of ['player', 'rival']) {
    const hero = side === 'player' ? state.player : state.rivalHero;
    hero.hand.forEach((inst, i) => snap.hand[side].set(inst.uid, handRect(side, i, hero.hand.length)));
    hero.board.forEach((inst, i) => snap.board[side].set(inst.uid, boardRect(side, i)));
  }
  return snap;
}

function currentRect(side, uid) {
  const state = view.state;
  const hero = side === 'player' ? state.player : state.rivalHero;
  const handIndex = hero.hand.findIndex((c) => c.uid === uid);
  if (handIndex >= 0) return handRect(side, handIndex, hero.hand.length);
  const boardIndex = hero.board.findIndex((c) => c.uid === uid);
  if (boardIndex >= 0) return boardRect(side, boardIndex);
  return null;
}

function targetPoint(target, snap) {
  if (!target) return METER_POS;
  if (target.uid === 'hero') return rectCenter(LAYOUT.hero[target.side]);
  const rect = currentRect(target.side, target.uid)
    || snap.board[target.side].get(target.uid);
  return rect ? rectCenter(rect) : METER_POS;
}

function spawnFly({ def, inst, from, to, dur = 0.45, delay = 0, flip = false, fade = false, arc = 42, hideUid = null }) {
  if (!from || !to) return;
  view.anims.push({
    kind: 'fly', def, inst, from, to, age: -delay, dur, flip, fade, arc,
    tilt: (Math.random() - 0.5) * 0.14, hideUid,
  });
  if (hideUid !== null) view.hiddenUids.add(hideUid);
}

let drawStagger = 0;
function spawnEventAnims(event, snap) {
  const state = view.state;
  if (event.kind === 'play') {
    const def = CARD_BY_ID[event.defId];
    const from = snap.hand[event.side].get(event.uid);
    const hero = event.side === 'player' ? state.player : state.rivalHero;
    const inst = hero.board.find((c) => c.uid === event.uid)
      || { uid: event.uid, defId: event.defId, atk: def.atk || 0, hp: def.hp || 0, maxHp: def.hp || 0, frozen: false };
    if (def.type === 'creature') {
      // Slide from the hand into its board slot with a snap on landing.
      spawnFly({
        def, inst, from, to: currentRect(event.side, event.uid),
        dur: 0.48, flip: event.side === 'rival', hideUid: event.uid,
      });
    } else {
      // A spell hurls itself at its chosen target (or the chain meter).
      const point = targetPoint(event.target, snap);
      spawnFly({
        def, inst, from,
        to: { x: point.x - 44, y: point.y - 60, w: 88, h: 120 },
        dur: 0.42, flip: event.side === 'rival', fade: true, arc: 64,
      });
    }
  } else if (event.kind === 'draw') {
    const to = currentRect(event.side, event.uid);
    const def = CARD_BY_ID[event.defId];
    spawnFly({
      def, inst: { uid: event.uid, defId: event.defId, atk: def.atk || 0, hp: def.hp || 0, maxHp: def.hp || 0, frozen: false },
      from: LAYOUT.deck[event.side], to, dur: 0.42, delay: drawStagger * 0.12,
      flip: event.side === 'player', hideUid: event.uid,
    });
    drawStagger += 1;
  } else if (event.kind === 'burn') {
    const def = CARD_BY_ID[event.defId];
    spawnFly({
      def, inst: { uid: event.uid, defId: event.defId, atk: def.atk || 0, hp: def.hp || 0, maxHp: def.hp || 0, frozen: false },
      from: snap.hand[event.side].get(event.uid),
      to: { x: 596, y: 250, w: 88, h: 120 }, dur: 0.5, fade: true, arc: 70,
    });
  } else if (event.kind === 'attack') {
    const from = snap.board[event.side].get(event.uid);
    const foeSide = event.side === 'player' ? 'rival' : 'player';
    const to = event.targetUid === 'hero'
      ? rectCenter(LAYOUT.hero[foeSide])
      : targetPoint({ side: foeSide, uid: event.targetUid }, snap);
    const hero = event.side === 'player' ? state.player : state.rivalHero;
    const inst = hero.board.find((c) => c.uid === event.uid)
      || { uid: event.uid, defId: 'ash-hound', atk: 0, hp: 1, maxHp: 1, frozen: false };
    if (from) {
      view.anims.push({
        kind: 'lunge', def: defOf(inst), inst, from, to,
        age: 0, dur: 0.52, tilt: event.side === 'player' ? -0.07 : 0.07,
        hideUid: event.uid, impacted: false,
      });
      view.hiddenUids.add(event.uid);
    }
  }
}

function processEvents(snap = snapshotRects()) {
  drawStagger = 0;
  const state = view.state;
  if (!state) return;
  for (const event of drainEvents(state)) {
    spawnEventAnims(event, snap);
    const heroPos = HERO_POS[event.side] || { x: 640, y: 360 };
    const boardPos = BOARD_POS[event.side] || { x: 640, y: 360 };
    switch (event.kind) {
      case 'play': sfx.play(); burst(boardPos.x, boardPos.y, '#ffd76a', 10, 120); break;
      case 'draw': if (event.side === 'player') sfx.draw(); break;
      case 'burn': sfx.burn(); burst(640, 600, '#b78cff', 16, 130); break;
      case 'chain': sfx.chain(event.count); floater(`CHAIN ${event.count}`, 640, 306, '#ffb35c', 24); break;
      case 'counter':
        sfx.counter();
        banner('COUNTER-BREAK!', 'The chain shatters for 2 damage', '#7fd4ff');
        burst(METER_POS.x, METER_POS.y, '#7fd4ff', 34, 260);
        view.rings.push({ x: METER_POS.x, y: METER_POS.y, color: '#7fd4ff', age: 0, life: 0.65 });
        if (event.side === 'player') awardFeat('counter');
        break;
      case 'ignite':
        sfx.ignite();
        banner('IGNITE!', event.side === 'player' ? '3 damage and draw a card' : 'The rival chain bursts!', '#ff8a4d');
        burst(METER_POS.x, METER_POS.y, '#ff8a4d', 52, 340);
        burst(METER_POS.x, METER_POS.y, '#ffd76a', 26, 210);
        view.rings.push({ x: METER_POS.x, y: METER_POS.y, color: '#ff8a4d', age: 0, life: 0.7 });
        view.rings.push({ x: METER_POS.x, y: METER_POS.y, color: '#ffd76a', age: -0.12, life: 0.7 });
        view.shake = Math.max(view.shake, 0.7);
        if (event.side === 'player') {
          awardFeat('ignite');
          view.records.ignites += 1;
          save('records', view.records);
          if (state.stats.ignites.player >= 3) awardFeat('triple-ignite');
        }
        break;
      case 'attack': sfx.attack(); break;
      case 'heroDamage':
        if (event.amount > 0) {
          sfx.hurt();
          floater(`-${event.amount}`, heroPos.x + 60, heroPos.y, event.side === 'player' ? '#ff6b7a' : '#ffd76a', 30);
          burst(heroPos.x + 40, heroPos.y, '#ff5a3c', 14, 150);
          if (event.side === 'player') view.shake = Math.max(view.shake, 0.45);
        }
        if (event.blocked > 0) floater(`shield -${event.blocked}`, heroPos.x + 60, heroPos.y - 34, '#7fd4ff', 19);
        break;
      case 'creatureDamage': burst(boardPos.x, boardPos.y, '#ff9d7a', 8, 110); break;
      case 'creatureDeath': sfx.death(); burst(boardPos.x, boardPos.y, '#cbb8d8', 20, 170); break;
      case 'heal': sfx.heal(); floater(`+${event.amount} HP`, heroPos.x + 60, heroPos.y, '#7dffb0', 24); break;
      case 'shield': sfx.shield(); floater(`+${event.amount} shield`, heroPos.x + 60, heroPos.y - 30, '#7fd4ff', 20); break;
      case 'freeze': sfx.freeze(); floater('FROZEN', boardPos.x, boardPos.y - 60, '#bfe9ff', 24); break;
      case 'buff': case 'buffAll': floater('POWER UP', boardPos.x, boardPos.y - 60, '#ffd76a', 22); break;
      case 'turn': if (event.side === 'player') { sfx.turn(); banner('YOUR TURN', '', '#ffd76a'); view.banner.life = 0.9; } break;
      case 'over': break;
      default: break;
    }
  }
  updateIntent();
  if (state.over && !matchCounted) {
    matchCounted = true;
    endTimer = 1.15;
  }
}

function updateIntent() {
  const state = view.state;
  if (!state || state.over) { view.intentUid = null; view.intentName = null; return; }
  const intent = chooseIntent(state);
  view.intentUid = intent ? intent.uid : null;
  view.intentName = intent ? defOf(intent).name : null;
}

function playerDeck() {
  return [...PLAYER_DECK, ...view.draftAdds.slice(-8)];
}

function startMatch(mode, rivalIndex) {
  view.mode = mode;
  view.rivalIndex = rivalIndex;
  view.newFeats = [];
  view.draft = [];
  view.selectedUid = null;
  view.burnMode = false;
  view.message = null;
  matchCounted = false;
  endTimer = 0;
  rivalTimer = 0;
  let rival = RIVALS[rivalIndex];
  let playerHp = 30;
  if (mode === 'endless') {
    rival = { ...rival, hp: rival.hp + (view.wave - 1) * 4, name: `${rival.name} · Wave ${view.wave}` };
    playerHp = view.endlessHp;
  }
  const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
  view.state = createMatch({ rival, mode, seed, playerDeck: playerDeck(), playerHp, wave: view.wave });
  view.screen = 'battle';
  view.targeting = null;
  view.anims = [];
  view.rings = [];
  view.hiddenUids = new Set();
  banner('DUEL!', `${rival.name} — ${rival.title}`, '#ffb35c');
  announce(`Duel against ${rival.name}. Your turn.`);
  sfx.flip();
  // The opening deal: cards fly one by one from each deck into both hands,
  // flipping open as they land. Input waits for the deal to settle.
  let dealDelay = 0.15;
  for (let i = 0; i < 4; i++) {
    for (const side of ['player', 'rival']) {
      const hero = side === 'player' ? view.state.player : view.state.rivalHero;
      const inst = hero.hand[i];
      if (!inst) continue;
      spawnFly({
        def: defOf(inst), inst,
        from: LAYOUT.deck[side], to: handRect(side, i, hero.hand.length),
        dur: 0.44, delay: dealDelay, flip: true, arc: 56, hideUid: inst.uid,
      });
      dealDelay += 0.11;
    }
  }
  view.inputLock = dealDelay + 0.3;
  updateIntent();
}

function finishMatch() {
  const state = view.state;
  const won = state.over === 'player';
  if (won) {
    sfx.win();
    burst(640, 300, '#ffb35c', 70, 380);
    burst(420, 380, '#ffd76a', 40, 280);
    burst(860, 380, '#ff8a4d', 40, 280);
    view.records.wins += 1;
    awardFeat('first-win');
    awardFeat(`beat-${RIVALS[view.rivalIndex].id}`);
    if (state.player.hp >= state.player.maxHp) awardFeat('flawless');
    if (state.stats.lowestPlayerHp <= 5) awardFeat('comeback');
    if (view.mode === 'ladder' && view.rivalIndex >= view.unlocked && view.rivalIndex < RIVALS.length - 1) {
      view.unlocked = view.rivalIndex + 1;
      save('unlocked', view.unlocked);
    }
    if (view.mode === 'endless') {
      view.score += 100 * view.wave + state.player.hp * 5 + state.stats.ignites.player * 25;
      view.records.bestWave = Math.max(view.records.bestWave, view.wave);
      if (view.wave >= 5) awardFeat('endless-5');
      view.endlessHp = Math.min(30, state.player.hp + 8);
    }
    save('records', view.records);
    if (view.mode === 'ladder') {
      const pool = [...CARDS];
      view.draft = [];
      for (let i = 0; i < 3; i++) {
        const pick = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
        view.draft.push(pick);
      }
    }
    view.screen = 'win';
    announce('Victory.');
  } else {
    sfx.lose();
    if (view.mode === 'endless') {
      view.records.bestWave = Math.max(view.records.bestWave, view.wave);
      save('records', view.records);
    }
    view.screen = 'loss';
    announce('Defeat.');
  }
}

function cancelTargeting() {
  if (!view.targeting) return;
  view.targeting = null;
  view.message = null;
  sfx.click();
}

function confirmTarget(target) {
  const state = view.state;
  const targeting = view.targeting;
  if (!targeting) return;
  view.targeting = null;
  view.message = null;
  view.selectedUid = null;
  const snap = snapshotRects();
  if (playCard(state, 'player', targeting.handIndex, target)) {
    processEvents(snap);
  } else {
    view.message = 'That target is no longer legal.';
    sfx.click();
  }
}

function playerPlayCard(index) {
  const state = view.state;
  if (!state || view.screen !== 'battle' || state.active !== 'player' || state.over) return;
  if (view.inputLock > 0) return;
  if (view.targeting) {
    // Clicking the aiming card again (or another card) re-aims or cancels.
    if (view.targeting.handIndex === index) { cancelTargeting(); return; }
    view.targeting = null;
  }
  if (view.burnMode) {
    const snap = snapshotRects();
    if (burnCard(state, 'player', index)) {
      view.burnMode = false;
      view.message = null;
      processEvents(snap);
    }
    return;
  }
  if (!canPlay(state, 'player', index)) {
    const def = state.player.hand[index] ? defOf(state.player.hand[index]) : null;
    view.message = def && def.type === 'creature' && state.player.board.length >= 4
      ? 'Your board is full (4 creatures).'
      : def ? `Not enough mana for ${def.name} (cost ${def.cost}).` : null;
    sfx.click();
    return;
  }
  const def = defOf(state.player.hand[index]);
  const targets = needsTarget(def) ? legalTargets(state, 'player', def) : [];
  if (targets.length > 0) {
    // Aimed effect: raise the card, light every legal target, wait for the
    // click (or Tab/arrows + Enter). Esc or right-click cancels.
    view.targeting = { handIndex: index, defId: def.id, targets, cursor: 0 };
    view.selectedUid = null;
    view.message = `Choose a target for ${def.name} — Tab cycles, Enter casts, Esc cancels.`;
    announce(`Choose a target for ${def.name}.`);
    sfx.target();
    return;
  }
  view.message = null;
  view.selectedUid = null;
  const snap = snapshotRects();
  playCard(state, 'player', index);
  processEvents(snap);
}

function playerAttackTarget(targetUid) {
  const state = view.state;
  if (view.selectedUid === null) return;
  const snap = snapshotRects();
  if (attackWith(state, 'player', view.selectedUid, targetUid)) {
    view.selectedUid = null;
    view.message = null;
    processEvents(snap);
  } else {
    view.message = 'A Guard must be attacked first!';
    sfx.click();
  }
}

function onClick(hit) {
  startAmbience();
  if (view.targeting) {
    const target = hit && (hit.id === 'rivalCreature' ? { side: 'rival', uid: hit.data }
      : hit.id === 'ownCreature' ? { side: 'player', uid: hit.data }
        : hit.id === 'rivalHero' ? { side: 'rival', uid: 'hero' }
          : hit.id === 'playerHero' ? { side: 'player', uid: 'hero' } : null);
    if (target && view.targeting.targets
      .some((t) => t.side === target.side && t.uid === target.uid)) {
      confirmTarget(target);
      return;
    }
    if (hit && hit.id === 'handCard') { playerPlayCard(hit.data); return; }
    cancelTargeting();
    return;
  }
  if (!hit) { view.selectedUid = null; return; }
  const state = view.state;
  switch (hit.id) {
    case 'mute': view.muted = toggleMute(); break;
    case 'help': view.help = true; sfx.click(); break;
    case 'closeHelp': view.help = false; sfx.click(); break;
    case 'mode':
      sfx.click();
      if (hit.data === 'endless') { view.wave = 1; view.score = 0; view.endlessHp = 30; startMatch('endless', 0); }
      else if (hit.data === 'quick') startMatch('quick', Math.floor(Math.random() * (view.unlocked + 1)));
      else startMatch('ladder', view.unlocked);
      break;
    case 'rival': sfx.click(); startMatch('ladder', hit.data); break;
    case 'handCard': playerPlayCard(hit.data); break;
    case 'ownCreature': {
      if (!state || state.active !== 'player' || state.over) break;
      const inst = state.player.board.find((c) => c.uid === hit.data);
      if (inst && inst.ready && !inst.frozen) {
        view.selectedUid = view.selectedUid === hit.data ? null : hit.data;
        view.message = view.selectedUid ? `${defOf(inst).name} ready — choose a target.` : null;
        sfx.click();
      } else if (inst) {
        view.message = inst.frozen ? `${defOf(inst).name} is frozen.` : `${defOf(inst).name} cannot attack yet.`;
      }
      break;
    }
    case 'rivalCreature': playerAttackTarget(hit.data); break;
    case 'rivalHero': if (view.selectedUid !== null) playerAttackTarget('hero'); break;
    case 'burnToggle':
      view.burnMode = !view.burnMode;
      view.message = view.burnMode ? 'Pick a card to burn for +1 mana.' : null;
      sfx.click();
      break;
    case 'endTurn':
      if (state && state.active === 'player' && !state.over && view.inputLock <= 0) {
        view.selectedUid = null;
        view.burnMode = false;
        view.message = null;
        const snap = snapshotRects();
        endTurn(state, 'player');
        rivalTimer = 0.85;
        processEvents(snap);
      }
      break;
    case 'draft': {
      const def = view.draft[hit.data];
      if (def) {
        view.draftAdds.push(def.id);
        save('draftAdds', view.draftAdds);
        floater(`${def.name} added to your deck`, 640, 240, '#ffd76a', 24);
        sfx.feat();
      }
      view.draft = [];
      break;
    }
    case 'skipDraft': view.draft = []; sfx.click(); break;
    case 'nextRival': startMatch('ladder', Math.min(RIVALS.length - 1, view.rivalIndex + 1)); break;
    case 'nextWave':
      view.wave += 1;
      startMatch('endless', Math.min(RIVALS.length - 1, view.wave - 1));
      break;
    case 'rematch': case 'retry':
      if (view.mode === 'endless') { view.wave = 1; view.score = 0; view.endlessHp = 30; startMatch('endless', 0); }
      else startMatch(view.mode, view.rivalIndex);
      break;
    case 'title': view.screen = 'title'; view.state = null; sfx.click(); break;
    default: break;
  }
}

function onKey(key) {
  startAmbience();
  if (key === 'm' || key === 'M') { view.muted = toggleMute(); return; }
  if (key === 'Escape') {
    view.help = false; view.burnMode = false; view.selectedUid = null;
    if (view.targeting) cancelTargeting(); else view.message = null;
    return;
  }
  if (view.screen !== 'battle' || !view.state) return;
  if (view.targeting) {
    const targeting = view.targeting;
    if (key === 'Tab' || key === 'ArrowRight' || key === 'ArrowDown') {
      targeting.cursor = (targeting.cursor + 1) % targeting.targets.length;
      sfx.click();
    } else if (key === 'ArrowLeft' || key === 'ArrowUp') {
      targeting.cursor = (targeting.cursor - 1 + targeting.targets.length) % targeting.targets.length;
      sfx.click();
    } else if (key === 'Enter') {
      confirmTarget(targeting.targets[targeting.cursor]);
    } else if (key >= '1' && key <= '7') {
      playerPlayCard(Number(key) - 1);
    }
    return;
  }
  if (key >= '1' && key <= '7') playerPlayCard(Number(key) - 1);
  else if (key === 'b' || key === 'B') onClick({ id: 'burnToggle' });
  else if (key === ' ' || key === 'Enter') { onClick({ id: 'endTurn' }); }
}

attachInput(canvas, view, {
  onClick,
  onKey,
  onCancel: () => { view.selectedUid = null; view.burnMode = false; if (view.targeting) cancelTargeting(); else view.message = null; },
});

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

if (shotMode) stageShot(shotMode, view);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotMode) {
    view.time += dt;
    view.shake = Math.max(0, view.shake - dt * 1.6);
    if (view.banner) view.banner.age += dt;
    view.particles = view.particles.filter((p) => (p.age += dt) < p.life);
    view.particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; });
    view.floaters = view.floaters.filter((f) => (f.age += dt) < f.life);
    view.inputLock = Math.max(0, view.inputLock - dt);
    view.rings = view.rings.filter((r) => (r.age += dt) < r.life);
    view.anims = view.anims.filter((anim) => {
      anim.age += dt;
      if (anim.kind === 'lunge' && !anim.impacted && anim.age / anim.dur >= 0.5) {
        anim.impacted = true;
        sfx.snap();
        burst(anim.to.x, anim.to.y, '#ffd76a', 16, 200);
        view.shake = Math.max(view.shake, 0.28);
      }
      if (anim.age >= anim.dur) {
        if (anim.hideUid !== null && anim.hideUid !== undefined) view.hiddenUids.delete(anim.hideUid);
        if (anim.kind === 'fly' && !anim.fade) sfx.snap();
        return false;
      }
      return true;
    });
    const state = view.state;
    if (state && view.screen === 'battle' && !state.over && state.active === 'rival') {
      rivalTimer -= dt;
      if (rivalTimer <= 0) {
        const snap = snapshotRects();
        rivalStep(state);
        rivalTimer = 0.8;
        processEvents(snap);
      }
    }
    if (endTimer > 0) {
      endTimer -= dt;
      if (endTimer <= 0 && view.state && view.state.over) finishMatch();
    }
  }
  drawScene(ctx, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for the headless autotest and curious players.
window.__embercrown = { view, startMatch, playerPlayCard };
