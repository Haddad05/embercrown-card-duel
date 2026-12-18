// EMBERCROWN rules engine: pure state, no DOM, no rendering. The browser animates the
// events this file emits; the headless autotest plays whole duels through the same calls.
//
// The signature mechanic is the KINDLING CHAIN: one shared chain sits between the two
// duelists. Playing a card of the chain's element extends it (Storm is wild and extends
// any chain). Reaching 3 IGNITES: 3 damage to the enemy hero and draw a card. Playing
// the element that beats the chain's element (Ember burns Thorn, Thorn drinks Tide,
// Tide douses Ember) COUNTER-BREAKS it for 2 damage. Leaving the chain at 2 hands your
// opponent the Ignite — unless they would rather counter it. Every card is a decision.

import { CARD_BY_ID, ELEMENTS, PLAYER_DECK } from './cards.js';

export const BOARD_MAX = 4;
export const HAND_MAX = 7;
export const MANA_MAX = 8;
export const IGNITE_AT = 3;

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let nextUid = 1;
export function makeInstance(defId) {
  const def = CARD_BY_ID[defId];
  return {
    uid: nextUid++, defId, atk: def.atk || 0, hp: def.hp || 0, maxHp: def.hp || 0,
    guard: !!def.guard, frozen: false, ready: false, sick: true,
  };
}
export const defOf = (inst) => CARD_BY_ID[inst.defId];

function shuffled(ids, rng) {
  const deck = ids.map(makeInstance);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function makeHero(name, hp, deckIds, rng, startMana) {
  return {
    name, hp, maxHp: hp, shield: 0, mana: startMana, maxMana: startMana,
    deck: shuffled(deckIds, rng), hand: [], board: [], discard: [],
    burnedThisTurn: false, fatigue: 0, turnsTaken: 0,
  };
}

export function createMatch({ rival, mode = 'ladder', seed = 1, playerDeck = PLAYER_DECK, playerHp = 30, wave = 1 }) {
  const rng = makeRng(seed);
  const state = {
    mode, wave, rival, rng, turn: 1, active: 'player', over: null,
    player: makeHero('You, the Kindler', playerHp, playerDeck, rng, 3),
    rivalHero: makeHero(rival.name, rival.hp, rival.deck, rng, rival.startMana || 2),
    chain: { el: null, count: 0, lastSide: null },
    log: [], events: [],
    stats: { ignites: { player: 0, rival: 0 }, counters: { player: 0, rival: 0 }, maxChain: 0, cardsPlayed: 0, lowestPlayerHp: playerHp },
  };
  state.rivalHero.shield = rival.startShield || 0;
  for (let i = 0; i < 4; i++) drawCard(state, 'player', true);
  for (let i = 0; i < 4; i++) drawCard(state, 'rival', true);
  say(state, `${rival.name} — ${rival.rule}`);
  say(state, 'Your turn. Build the chain to 3 to Ignite!');
  return state;
}

export const heroOf = (state, side) => (side === 'player' ? state.player : state.rivalHero);
export const otherSide = (side) => (side === 'player' ? 'rival' : 'player');

function say(state, text) {
  state.log.push(text);
  if (state.log.length > 30) state.log.shift();
}
function emit(state, event) { state.events.push(event); }
export function drainEvents(state) { const e = state.events; state.events = []; return e; }

export function drawCard(state, side, silent = false) {
  const hero = heroOf(state, side);
  if (hero.deck.length === 0) {
    hero.fatigue += 1;
    damageHero(state, side, hero.fatigue, 'fatigue');
    say(state, `${hero.name} draws ash — ${hero.fatigue} fatigue damage.`);
    return null;
  }
  const card = hero.deck.pop();
  if (hero.hand.length >= HAND_MAX) {
    hero.discard.push(card);
    say(state, `${defOf(card).name} burns away — hand is full.`);
    return null;
  }
  hero.hand.push(card);
  if (!silent) emit(state, { kind: 'draw', side, defId: card.defId, uid: card.uid });
  return card;
}

export function damageHero(state, side, amount, source = 'hit') {
  if (amount <= 0 || state.over) return 0;
  const hero = heroOf(state, side);
  const blocked = Math.min(hero.shield, amount);
  hero.shield -= blocked;
  const dealt = amount - blocked;
  hero.hp -= dealt;
  if (side === 'player') state.stats.lowestPlayerHp = Math.min(state.stats.lowestPlayerHp, hero.hp);
  emit(state, { kind: 'heroDamage', side, amount: dealt, blocked, source });
  checkOver(state);
  return dealt;
}

function damageCreature(state, side, inst, amount) {
  inst.hp -= amount;
  emit(state, { kind: 'creatureDamage', side, uid: inst.uid, amount });
  if (inst.hp <= 0) {
    const hero = heroOf(state, side);
    hero.board = hero.board.filter((c) => c !== inst);
    hero.discard.push(inst);
    emit(state, { kind: 'creatureDeath', side, uid: inst.uid, defId: inst.defId });
    say(state, `${defOf(inst).name} is destroyed.`);
  }
}

function strongest(board) {
  return board.reduce((best, c) => (best === null || c.atk + c.hp > best.atk + best.hp ? c : best), null);
}


// ---- chosen targets -------------------------------------------------------
// Damage, freeze and buff effects are aimed by whoever plays the card: the
// player clicks a glowing target, the rival brain picks its own. A target is
// { side, uid } for a creature or { side, uid: 'hero' } for a hero. Effects
// with no legal target (freeze with an empty enemy board) simply fizzle their
// aimed part; damage with no creature may always go to the enemy hero.
const AIMED_AT_ENEMY = ['dmg', 'dmgShield'];
const AIMED_AT_CREATURE = ['freeze', 'freezeDraw'];
const AIMED_AT_ALLY = ['buff'];

export function needsTarget(def) {
  if (!def.fx) return false;
  return AIMED_AT_ENEMY.includes(def.fx.kind)
    || AIMED_AT_CREATURE.includes(def.fx.kind)
    || AIMED_AT_ALLY.includes(def.fx.kind);
}

// Every legal target for this card right now, in reading order (board, then hero).
export function legalTargets(state, side, def) {
  if (!needsTarget(def)) return [];
  const foeSide = otherSide(side);
  if (AIMED_AT_ENEMY.includes(def.fx.kind)) {
    return [...heroOf(state, foeSide).board.map((c) => ({ side: foeSide, uid: c.uid })),
      { side: foeSide, uid: 'hero' }];
  }
  if (AIMED_AT_CREATURE.includes(def.fx.kind)) {
    return heroOf(state, foeSide).board.filter((c) => !c.frozen)
      .map((c) => ({ side: foeSide, uid: c.uid }));
  }
  // Buff: your own creatures already standing (a battlecry cannot buff itself).
  return heroOf(state, side).board.map((c) => ({ side, uid: c.uid }));
}

export function isLegalTarget(state, side, def, target) {
  if (!target) return false;
  return legalTargets(state, side, def)
    .some((t) => t.side === target.side && t.uid === target.uid);
}

function applyFx(state, side, fx, sourceName, target = null) {
  if (!fx) return;
  const me = heroOf(state, side);
  const foeSide = otherSide(side);
  const foe = heroOf(state, foeSide);
  const n = fx.n;
  switch (fx.kind) {
    case 'hero': damageHero(state, foeSide, n, sourceName); break;
    case 'dmg': {
      if (target && target.uid === 'hero') damageHero(state, foeSide, n, sourceName);
      else {
        const victim = (target && foe.board.find((c) => c.uid === target.uid)) || strongest(foe.board);
        if (victim) damageCreature(state, foeSide, victim, n);
        else damageHero(state, foeSide, n, sourceName);
      }
      break;
    }
    case 'all': [...foe.board].forEach((c) => damageCreature(state, foeSide, c, n)); break;
    case 'heal': me.hp = Math.min(me.maxHp, me.hp + n); emit(state, { kind: 'heal', side, amount: n }); break;
    case 'draw': for (let i = 0; i < n; i++) drawCard(state, side); break;
    case 'shield': me.shield += n; emit(state, { kind: 'shield', side, amount: n }); break;
    case 'mana': me.mana = Math.min(10, me.mana + n); emit(state, { kind: 'mana', side, amount: n }); break;
    case 'buff': {
      const ally = (target && me.board.find((c) => c.uid === target.uid)) || strongest(me.board);
      if (ally) { ally.atk += n; ally.hp += n; ally.maxHp += n; emit(state, { kind: 'buff', side, uid: ally.uid, amount: n }); }
      else { me.shield += n; emit(state, { kind: 'shield', side, amount: n }); }
      break;
    }
    case 'buffAll': me.board.forEach((c) => { c.atk += n; c.hp += n; c.maxHp += n; }); emit(state, { kind: 'buffAll', side, amount: n }); break;
    case 'freeze': {
      const victim = (target && foe.board.find((c) => c.uid === target.uid && !c.frozen))
        || strongest(foe.board.filter((c) => !c.frozen));
      if (victim) { victim.frozen = true; victim.ready = false; emit(state, { kind: 'freeze', side: foeSide, uid: victim.uid }); say(state, `${defOf(victim).name} is frozen solid.`); }
      break;
    }
    case 'freezeDraw': applyFx(state, side, { kind: 'freeze', n: 1 }, sourceName, target); drawCard(state, side); break;
    case 'healDraw': applyFx(state, side, { kind: 'heal', n }, sourceName); drawCard(state, side); break;
    case 'manaDraw': applyFx(state, side, { kind: 'mana', n }, sourceName); drawCard(state, side); break;
    case 'dmgShield': applyFx(state, side, { kind: 'dmg', n }, sourceName, target); applyFx(state, side, { kind: 'shield', n }, sourceName); break;
    case 'siphon': damageHero(state, foeSide, n, sourceName); applyFx(state, side, { kind: 'heal', n }, sourceName); break;
    default: break;
  }
}

// What playing this card would do to the shared chain: 'extend' | 'ignite' | 'counter' | 'start'.
export function chainEffect(state, def) {
  const chain = state.chain;
  if (!chain.el || chain.count === 0) return 'start';
  if (def.el === chain.el || def.el === 'storm' || chain.el === 'storm') {
    return chain.count + 1 >= IGNITE_AT ? 'ignite' : 'extend';
  }
  if (ELEMENTS[def.el].beats === chain.el) return 'counter';
  return 'start';
}

function advanceChain(state, side, def) {
  const effect = chainEffect(state, def);
  const chain = state.chain;
  if (effect === 'counter') {
    state.stats.counters[side] += 1;
    say(state, `COUNTER-BREAK! ${ELEMENTS[def.el].name} shatters the ${ELEMENTS[chain.el].name} chain for 2.`);
    emit(state, { kind: 'counter', side, el: def.el });
    state.chain = { el: def.el, count: 1, lastSide: side };
    damageHero(state, otherSide(side), 2 + (side === 'rival' ? (state.rival.counterBonus || 0) : 0), 'counter');
    return effect;
  }
  if (effect === 'start') {
    state.chain = { el: def.el, count: 1, lastSide: side };
    return effect;
  }
  chain.count += 1;
  chain.lastSide = side;
  if (def.el !== 'storm') chain.el = def.el;
  state.stats.maxChain = Math.max(state.stats.maxChain, chain.count);
  if (effect === 'ignite') {
    const bonus = side === 'rival' ? (state.rival.igniteBonus || 0) : 0;
    state.stats.ignites[side] += 1;
    say(state, `IGNITE! The ${ELEMENTS[chain.el].name} chain bursts for ${3 + bonus} and draws a card.`);
    emit(state, { kind: 'ignite', side, el: chain.el });
    state.chain = { el: null, count: 0, lastSide: null };
    damageHero(state, otherSide(side), 3 + bonus, 'ignite');
    if (!state.over) drawCard(state, side);
  } else {
    say(state, `Chain ${chain.count} — one more ${ELEMENTS[chain.el].name} (or Storm) Ignites!`);
    emit(state, { kind: 'chain', side, count: chain.count, el: chain.el });
  }
  return effect;
}

export function canPlay(state, side, handIndex) {
  if (state.over || state.active !== side) return false;
  const hero = heroOf(state, side);
  const inst = hero.hand[handIndex];
  if (!inst) return false;
  const def = defOf(inst);
  if (def.cost > hero.mana) return false;
  if (def.type === 'creature' && hero.board.length >= BOARD_MAX) return false;
  return true;
}

export function playCard(state, side, handIndex, target = null) {
  if (!canPlay(state, side, handIndex)) return null;
  const chosenDef = defOf(heroOf(state, side).hand[handIndex]);
  if (target && !isLegalTarget(state, side, chosenDef, target)) return null;
  const hero = heroOf(state, side);
  const [inst] = hero.hand.splice(handIndex, 1);
  const def = defOf(inst);
  hero.mana -= def.cost;
  state.stats.cardsPlayed += 1;
  emit(state, { kind: 'play', side, defId: def.id, uid: inst.uid, target });
  say(state, `${side === 'player' ? 'You play' : `${state.rival.name} plays`} ${def.name}.`);
  if (def.type === 'creature') {
    inst.sick = true;
    inst.ready = false;
    hero.board.push(inst);
  } else {
    hero.discard.push(inst);
  }
  applyFx(state, side, def.fx, def.name, target);
  if (!state.over) advanceChain(state, side, def);
  checkOver(state);
  return inst;
}

// Burn a card from hand for +1 mana, once per turn: the tempo decision in every hand.
export function burnCard(state, side, handIndex) {
  if (state.over || state.active !== side) return false;
  const hero = heroOf(state, side);
  if (hero.burnedThisTurn || !hero.hand[handIndex]) return false;
  const [inst] = hero.hand.splice(handIndex, 1);
  hero.discard.push(inst);
  hero.burnedThisTurn = true;
  hero.mana = Math.min(10, hero.mana + 1);
  emit(state, { kind: 'burn', side, defId: inst.defId, uid: inst.uid });
  say(state, `${side === 'player' ? 'You burn' : `${state.rival.name} burns`} ${defOf(inst).name} for +1 mana.`);
  return true;
}

export function legalAttackTargets(state, side) {
  const foe = heroOf(state, otherSide(side));
  const guards = foe.board.filter((c) => c.guard);
  return guards.length > 0 ? guards.map((c) => c.uid) : [...foe.board.map((c) => c.uid), 'hero'];
}

// targetUid: a creature uid on the enemy board, or 'hero'.
export function attackWith(state, side, attackerUid, targetUid) {
  if (state.over || state.active !== side) return false;
  const me = heroOf(state, side);
  const foeSide = otherSide(side);
  const foe = heroOf(state, foeSide);
  const attacker = me.board.find((c) => c.uid === attackerUid);
  if (!attacker || !attacker.ready || attacker.frozen || attacker.atk <= 0) return false;
  if (!legalAttackTargets(state, side).includes(targetUid)) return false;
  attacker.ready = false;
  emit(state, { kind: 'attack', side, uid: attackerUid, targetUid });
  if (targetUid === 'hero') {
    say(state, `${defOf(attacker).name} strikes ${foe.name} for ${attacker.atk}.`);
    damageHero(state, foeSide, attacker.atk, defOf(attacker).name);
  } else {
    const defender = foe.board.find((c) => c.uid === targetUid);
    say(state, `${defOf(attacker).name} trades with ${defOf(defender).name}.`);
    const back = defender.atk;
    damageCreature(state, foeSide, defender, attacker.atk);
    if (me.board.includes(attacker)) damageCreature(state, side, attacker, back);
  }
  checkOver(state);
  return true;
}

export function endTurn(state, side) {
  if (state.over || state.active !== side) return false;
  const next = otherSide(side);
  state.active = next;
  if (next === 'player') state.turn += 1;
  const hero = heroOf(state, next);
  hero.turnsTaken += 1;
  hero.burnedThisTurn = false;
  hero.maxMana = Math.min(MANA_MAX, hero.maxMana + 1);
  hero.mana = hero.maxMana;
  hero.board.forEach((c) => {
    if (c.frozen) { c.frozen = false; c.ready = false; }
    else c.ready = true;
    c.sick = false;
  });
  if (next === 'rival' && state.rival.regen) {
    hero.hp = Math.min(hero.maxHp, hero.hp + state.rival.regen);
    say(state, `${state.rival.name} regrows ${state.rival.regen} health.`);
  }
  drawCard(state, next);
  if (next === 'rival' && state.rival.extraDraw && hero.turnsTaken === 1) {
    for (let i = 0; i < state.rival.extraDraw; i++) drawCard(state, next);
  }
  emit(state, { kind: 'turn', side: next });
  say(state, next === 'player' ? `Your turn ${state.turn}.` : `${state.rival.name}'s turn.`);
  checkOver(state);
  return true;
}

function checkOver(state) {
  if (state.over) return;
  if (state.rivalHero.hp <= 0 && state.player.hp <= 0) state.over = 'player';
  else if (state.rivalHero.hp <= 0) state.over = 'player';
  else if (state.player.hp <= 0) state.over = 'rival';
  if (state.over) {
    emit(state, { kind: 'over', winner: state.over });
    say(state, state.over === 'player' ? 'Victory! The Embercrown glows for you.' : 'Defeat. The ember dies... this time.');
  }
}

// A compact fingerprint of the duel, used by the autotest to prove games progress.
export function stateDigest(state) {
  const h = (hero) => `${hero.hp}/${hero.shield}/${hero.mana} hand${hero.hand.length} board${hero.board.length} deck${hero.deck.length}`;
  return `turn ${state.turn} active ${state.active} chain ${state.chain.el || '-'}x${state.chain.count} | P ${h(state.player)} | R ${h(state.rivalHero)} | over ${state.over || '-'}`;
}
