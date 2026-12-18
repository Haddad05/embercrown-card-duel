// Screenshot scenes behind ?shot=cover|title|win|loss. Each stages a real duel through
// the engine (real cards, real boards, real chain state) so the frame is exactly what
// the game itself renders — the cover is a mid-duel table with both hands face up,
// the chain one match from Igniting, and every counter-play tagged.

import { CARD_BY_ID, RIVALS } from './cards.js';
import { createMatch, defOf, makeInstance } from './engine.js';
import { boardRect, rectCenter } from './render.js';

function placed(defId, mods = {}) {
  const inst = makeInstance(defId);
  Object.assign(inst, { sick: false, ready: true }, mods);
  return inst;
}

function coverDuel(view) {
  const rival = RIVALS[4];
  const state = createMatch({ rival, mode: 'ladder', seed: 20261218 });
  state.turn = 6;
  state.active = 'player';
  state.player.hp = 24; state.player.shield = 3; state.player.mana = 6; state.player.maxMana = 6;
  state.rivalHero.hp = 19; state.rivalHero.shield = 2; state.rivalHero.mana = 5; state.rivalHero.maxMana = 5;
  state.chain = { el: 'ember', count: 2, lastSide: 'player' };
  state.player.board = [
    placed('ember-knight'),
    placed('briar-fox', { hp: 2 }),
    placed('mist-serpent', { frozen: true, ready: false }),
  ];
  state.rivalHero.board = [
    placed('magma-golem', { hp: 5 }),
    placed('gale-rider'),
    placed('volt-jester', { hp: 1 }),
  ];
  state.player.hand = ['pyre-dancer', 'undertow', 'canopy-stag', 'spark-bolt', 'chain-lightning'].map((id) => makeInstance(id));
  state.rivalHero.hand = ['thunder-roc', 'soul-drain', 'static-moth', 'wildfire'].map((id) => makeInstance(id));
  state.log = [
    'The Ashen Sovereign — Their Ignites deal +2 damage.',
    'You play Ember Knight. Chain 1.',
    'The Ashen Sovereign plays Magma Golem. Chain 2!',
    'Chain 2 — one more Ember (or Storm) Ignites!',
    'Briar Fox trades with Volt Jester.',
    'Your turn 6.',
  ];
  state.stats.ignites.player = 1;
  view.screen = 'battle';
  view.state = state;
  view.rivalIndex = 4;
  view.mode = 'ladder';
  view.intentUid = state.rivalHero.hand[1].uid;
  view.intentName = 'Soul Drain';
  view.message = null; // the chain meter and card tags already tell this story
  view.selectedUid = null;
  // The living moment: Pyre Dancer is mid-flight from the hand to the empty
  // board slot, about to Ignite the Ember x2 chain. Both hands, both boards
  // and both life totals stay fully readable around it.
  const pyre = state.player.hand[0];
  state.player.hand = state.player.hand.slice(1);
  view.anims = [{
    kind: 'fly', def: defOf(pyre), inst: pyre,
    from: { x: 368, y: 532, w: 128, h: 168 },
    to: boardRect('player', 3),
    age: 0.14, dur: 0.48, tilt: 0.1, arc: 58,
    tag: 'IGNITES!', tagColor: '#b23c12', hideUid: null,
  }];
  view.hiddenUids = new Set();
  // Sparks bursting off the hot chain meter, ring expanding.
  view.particles = [];
  for (let i = 0; i < 22; i++) {
    view.particles.push({
      x: 480 + ((i * 61) % 340), y: 322 - ((i * 37) % 52),
      vx: 0, vy: 0, r: 1.8 + (i % 4), color: i % 2 ? '#ff8a4d' : '#ffd76a',
      age: 0.2, life: 0.8,
    });
  }
  view.floaters = [];
  view.rings = [{ x: 640, y: 345, color: '#ff8a4d', age: 0.34, life: 0.7 }];
  return view;
}

function titleScene(view) {
  view.screen = 'title';
  view.unlocked = 2;
  view.feats = ['first-win', 'ignite', 'counter', 'beat-pippa', 'beat-brine'];
  view.records = { wins: 7, bestWave: 4, ignites: 19 };
  return view;
}

function winScene(view) {
  const rival = RIVALS[2];
  const state = createMatch({ rival, mode: 'ladder', seed: 4242 });
  state.turn = 9;
  state.player.hp = 21; state.player.mana = 4; state.player.maxMana = 7;
  state.rivalHero.hp = 0;
  state.over = 'player';
  state.player.board = [placed('canopy-stag'), placed('ember-knight', { hp: 2 })];
  state.rivalHero.board = [placed('moss-bear', { hp: 1 })];
  state.player.hand = ['spark-bolt', 'second-wind', 'gale-rider'].map((id) => makeInstance(id));
  state.rivalHero.hand = ['sap-balm', 'elder-treant'].map((id) => makeInstance(id));
  state.stats.ignites.player = 2;
  state.stats.counters.player = 1;
  state.stats.cardsPlayed = 14;
  state.log = ['IGNITE! The Ember chain bursts for 3 and draws a card.', 'Victory! The Embercrown glows for you.'];
  view.screen = 'win';
  view.state = state;
  view.rivalIndex = 2;
  view.mode = 'ladder';
  view.draft = [CARD_BY_ID['phoenix-ash'], CARD_BY_ID['abyss-whale'], CARD_BY_ID['sky-leviathan']];
  view.newFeats = ['beat-thistle'];
  view.intentUid = null;
  view.intentName = null;
  return view;
}

function lossScene(view) {
  const rival = RIVALS[3];
  const state = createMatch({ rival, mode: 'ladder', seed: 777 });
  state.turn = 8;
  state.player.hp = 0;
  state.rivalHero.hp = 14;
  state.over = 'rival';
  state.player.board = [placed('reef-turtle', { hp: 2 })];
  state.rivalHero.board = [placed('thunder-roc'), placed('gale-rider', { hp: 1 })];
  state.player.hand = ['sap-balm', 'seedling'].map((id) => makeInstance(id));
  state.rivalHero.hand = ['tempest', 'static-surge', 'soul-drain'].map((id) => makeInstance(id));
  state.stats.ignites.player = 1;
  state.stats.counters.player = 2;
  state.stats.cardsPlayed = 11;
  state.log = ['Thunder Roc strikes You, the Kindler for 6.', 'Defeat. The ember dies... this time.'];
  view.screen = 'loss';
  view.state = state;
  view.rivalIndex = 3;
  view.mode = 'ladder';
  view.draft = [];
  view.newFeats = [];
  view.intentUid = null;
  view.intentName = null;
  return view;
}

export function stageShot(name, view) {
  view.time = 12.5;
  view.hover = null;
  view.particles = [];
  view.floaters = [];
  view.banner = null;
  view.shake = 0;
  view.burnMode = false;
  view.help = false;
  view.message = null;
  view.targeting = null;
  view.anims = [];
  view.rings = [];
  view.hiddenUids = new Set();
  view.inputLock = 0;
  if (name === 'title') return titleScene(view);
  if (name === 'win') return winScene(view);
  if (name === 'loss') return lossScene(view);
  return coverDuel(view);
}
