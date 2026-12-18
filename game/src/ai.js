// The rival brain. It plays one visible action at a time so the table can animate each
// choice, and it telegraphs its intent: the card it most wants to play next is shown to
// the player, so the opponent can be read and countered instead of merely endured.

import { ELEMENTS } from './cards.js';
import { attackWith, burnCard, canPlay, chainEffect, defOf, endTurn, heroOf, legalAttackTargets, legalTargets, needsTarget, playCard } from './engine.js';

// How much a card is worth playing right now, chain consequences included.
export function scorePlay(state, side, handIndex) {
  const hero = heroOf(state, side);
  const foe = heroOf(state, side === 'player' ? 'rival' : 'player');
  const inst = hero.hand[handIndex];
  if (!inst) return -Infinity;
  const def = defOf(inst);
  const personality = side === 'rival' ? state.rival.ai : { aggro: 0.6, control: 0.6, chain: 0.8 };
  let score = 0;
  if (def.type === 'creature') {
    score += def.atk * 1.15 + def.hp * 0.9 + (def.guard ? 1.6 : 0);
    if (foe.board.length >= 2 && def.guard) score += 1.5 * personality.control;
  }
  const fx = def.fx;
  if (fx) {
    const foeThreat = foe.board.reduce((sum, c) => sum + c.atk, 0);
    switch (fx.kind) {
      case 'hero': score += fx.n * (1.2 + personality.aggro); break;
      case 'dmg': case 'dmgShield': score += foe.board.length ? fx.n * 1.5 : fx.n * 0.8; break;
      case 'all': score += foe.board.length * fx.n * 1.4; break;
      case 'heal': case 'healDraw': score += (hero.hp < hero.maxHp - 3 ? fx.n * 0.9 : fx.n * 0.25); break;
      case 'draw': score += fx.n * 2.2; break;
      case 'shield': score += fx.n * (0.7 + personality.control * 0.5); break;
      case 'buff': score += hero.board.length ? fx.n * 1.8 : 0.5; break;
      case 'buffAll': score += hero.board.length * fx.n * 1.9; break;
      case 'freeze': case 'freezeDraw': score += foeThreat > 0 ? 3.4 : 0.6; break;
      case 'mana': case 'manaDraw': score += 1.8; break;
      case 'siphon': score += fx.n * 1.9; break;
      default: break;
    }
  }
  const effect = chainEffect(state, def);
  if (effect === 'ignite') score += 7 * personality.chain + (foe.hp + foe.shield <= 3 ? 50 : 0);
  else if (effect === 'extend') score += 2.4 * personality.chain;
  else if (effect === 'counter') score += 4.5 * personality.chain;
  else if (state.chain.count === 2 && state.chain.lastSide !== side) score -= 1.2; // do not gift a fresh chain cheaply
  score -= def.cost * 0.35;
  // Holding a counter for the player's next chain is sometimes worth more than playing it.
  if (effect === 'start' && ELEMENTS[def.el].beats && state.chain.count === 0) score -= 0.4;
  return score;
}

function bestPlayIndex(state, side) {
  const hero = heroOf(state, side);
  let best = -1;
  let bestScore = 1.1; // below this, holding the card beats playing it
  hero.hand.forEach((inst, i) => {
    if (!canPlay(state, side, i)) return;
    const score = scorePlay(state, side, i);
    if (score > bestScore) { bestScore = score; best = i; }
  });
  return best;
}

// The card the rival is visibly planning: best score among what next turn's mana affords.
export function chooseIntent(state) {
  const hero = state.rivalHero;
  const nextMana = Math.min(8, hero.maxMana + 1);
  let best = null;
  let bestScore = -Infinity;
  hero.hand.forEach((inst, i) => {
    const def = defOf(inst);
    if (def.cost > nextMana) return;
    if (def.type === 'creature' && hero.board.length >= 4) return;
    const score = scorePlay(state, 'rival', i);
    if (score > bestScore) { bestScore = score; best = inst; }
  });
  return best;
}

function chooseAttack(state, side) {
  const me = heroOf(state, side);
  const foe = heroOf(state, side === 'player' ? 'rival' : 'player');
  const personality = side === 'rival' ? state.rival.ai : { aggro: 0.6, control: 0.6, chain: 0.8 };
  const targets = legalAttackTargets(state, side);
  const ready = me.board.filter((c) => c.ready && !c.frozen && c.atk > 0);
  if (ready.length === 0) return null;
  const faceDamage = ready.reduce((sum, c) => sum + c.atk, 0);
  const canGoFace = targets.includes('hero');
  for (const attacker of ready) {
    // Lethal first, always.
    if (canGoFace && faceDamage >= foe.hp + foe.shield) return { attackerUid: attacker.uid, targetUid: 'hero' };
    // Favourable trades: kill something bigger and live, or kill a guard cheaply.
    let bestTrade = null;
    let bestValue = 0;
    for (const targetUid of targets) {
      if (targetUid === 'hero') continue;
      const defender = foe.board.find((c) => c.uid === targetUid);
      const kills = attacker.atk >= defender.hp;
      const survives = defender.atk < attacker.hp;
      let value = 0;
      if (kills && survives) value = defender.atk + defender.hp + 2;
      else if (kills && defender.atk >= attacker.atk + 2) value = defender.atk - attacker.atk + 1;
      else if (kills && defender.guard) value = 2.5;
      value *= 0.6 + personality.control;
      if (value > bestValue) { bestValue = value; bestTrade = targetUid; }
    }
    if (bestTrade !== null && bestValue >= 2.2) return { attackerUid: attacker.uid, targetUid: bestTrade };
    if (canGoFace && (personality.aggro > 0.55 || foe.board.length === 0)) {
      return { attackerUid: attacker.uid, targetUid: 'hero' };
    }
    // Otherwise clear the most dangerous thing we can kill, or hit face if nothing stands.
    const killable = targets
      .filter((t) => t !== 'hero')
      .map((t) => foe.board.find((c) => c.uid === t))
      .filter((d) => attacker.atk >= d.hp)
      .sort((a, b) => b.atk - a.atk)[0];
    if (killable) return { attackerUid: attacker.uid, targetUid: killable.uid };
    if (canGoFace) return { attackerUid: attacker.uid, targetUid: 'hero' };
    const guard = foe.board.find((c) => targets.includes(c.uid));
    if (guard) return { attackerUid: attacker.uid, targetUid: guard.uid };
  }
  return null;
}


// Where an aimed effect lands when the brain plays it: finish the most
// dangerous creature it can kill, freeze the biggest attacker, buff the
// creature most likely to swing next. Damage goes face only for lethal or
// when the enemy board is empty.
export function chooseTarget(state, side, def) {
  if (!needsTarget(def)) return null;
  const targets = legalTargets(state, side, def);
  if (targets.length === 0) return null;
  const foeSide = side === 'player' ? 'rival' : 'player';
  const foe = heroOf(state, foeSide);
  const me = heroOf(state, side);
  const kind = def.fx.kind;
  if (kind === 'buff') {
    const ally = [...me.board].sort((a, b) => (b.atk + (b.guard ? 2 : 0)) - (a.atk + (a.guard ? 2 : 0)))[0];
    return ally ? { side, uid: ally.uid } : null;
  }
  if (kind === 'freeze' || kind === 'freezeDraw') {
    const victim = [...foe.board].filter((c) => !c.frozen).sort((a, b) => b.atk - a.atk)[0];
    return victim ? { side: foeSide, uid: victim.uid } : null;
  }
  const n = def.fx.n;
  if (foe.hp + foe.shield <= n) return { side: foeSide, uid: 'hero' };
  const killable = foe.board.filter((c) => c.hp <= n)
    .sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp))[0];
  if (killable) return { side: foeSide, uid: killable.uid };
  const biggest = [...foe.board].sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp))[0];
  return biggest ? { side: foeSide, uid: biggest.uid } : { side: foeSide, uid: 'hero' };
}

// One rival action, applied to the state. Returns a description, or null when the turn ends.
// The browser calls this on a timer; the autotest calls it in a loop.
export function rivalStep(state) {
  if (state.over || state.active !== 'rival') return null;
  const hero = state.rivalHero;
  // Burn the least useful card when it unlocks a much better play.
  if (!hero.burnedThisTurn && hero.hand.length >= 3) {
    const locked = hero.hand.findIndex((inst, i) => !canPlay(state, 'rival', i)
      && defOf(inst).cost === hero.mana + 1 && scorePlay(state, 'rival', i) > 6);
    if (locked >= 0) {
      const fodder = hero.hand
        .map((inst, i) => ({ i, score: scorePlay(state, 'rival', i) }))
        .filter(({ i }) => i !== locked)
        .sort((a, b) => a.score - b.score)[0];
      if (fodder && burnCard(state, 'rival', fodder.i)) return { type: 'burn' };
    }
  }
  const playIndex = bestPlayIndex(state, 'rival');
  if (playIndex >= 0) {
    const def = defOf(hero.hand[playIndex]);
    playCard(state, 'rival', playIndex, chooseTarget(state, 'rival', def));
    return { type: 'play', defId: def.id };
  }
  const attack = chooseAttack(state, 'rival');
  if (attack) {
    attackWith(state, 'rival', attack.attackerUid, attack.targetUid);
    return { type: 'attack', ...attack };
  }
  endTurn(state, 'rival');
  return { type: 'end' };
}

// A decent autopilot for the player side, used by the autotest and the screenshot staging.
export function autopilotStep(state) {
  if (state.over || state.active !== 'player') return null;
  const playIndex = bestPlayIndex(state, 'player');
  if (playIndex >= 0) {
    const def = defOf(state.player.hand[playIndex]);
    playCard(state, 'player', playIndex, chooseTarget(state, 'player', def));
    return { type: 'play', defId: def.id };
  }
  const attack = chooseAttack(state, 'player');
  if (attack) {
    attackWith(state, 'player', attack.attackerUid, attack.targetUid);
    return { type: 'attack', ...attack };
  }
  endTurn(state, 'player');
  return { type: 'end' };
}
