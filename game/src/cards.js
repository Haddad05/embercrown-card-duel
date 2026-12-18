// The card pool, the five rivals, the three modes and the twelve feats of EMBERCROWN.
// Every number the title screen brags about is counted from these tables, never typed twice.

export const ELEMENTS = {
  ember: { name: 'Ember', color: '#ff4a1f', dark: '#8f2413', shape: 'flame', beats: 'thorn' },
  tide: { name: 'Tide', color: '#14b8ff', dark: '#145a86', shape: 'drop', beats: 'ember' },
  thorn: { name: 'Thorn', color: '#2fe05c', dark: '#1e6b34', shape: 'leaf', beats: 'tide' },
  storm: { name: 'Storm', color: '#b06bff', dark: '#56308f', shape: 'bolt', beats: null },
};
export const ELEMENT_ORDER = ['ember', 'tide', 'thorn', 'storm'];

// fx kinds the engine understands: dmg (best enemy), hero (enemy hero), all (every enemy
// creature), heal, draw, shield, buff (strongest ally), buffAll, freeze (strongest enemy
// creature skips its next attack), mana, siphon (damage the enemy hero and heal as much).
// A creature may carry a battlecry fx; a spell is only its fx. guard = must be attacked first.
export const CARDS = [
  // ---- Ember: burn fast, finish faster ----
  { id: 'cinder-imp', name: 'Cinder Imp', el: 'ember', cost: 1, type: 'creature', atk: 2, hp: 1, art: 'imp', text: 'Battlecry: 1 to the enemy hero.', fx: { kind: 'hero', n: 1 } },
  { id: 'ash-hound', name: 'Ash Hound', el: 'ember', cost: 2, type: 'creature', atk: 3, hp: 2, art: 'hound', text: 'A nose for smoke and weakness.' },
  { id: 'kindle-sprite', name: 'Kindle Sprite', el: 'ember', cost: 2, type: 'creature', atk: 2, hp: 3, art: 'sprite', text: 'Battlecry: gain 1 mana this turn.', fx: { kind: 'mana', n: 1 } },
  { id: 'ember-knight', name: 'Ember Knight', el: 'ember', cost: 3, type: 'creature', atk: 3, hp: 4, art: 'knight', guard: true, text: 'Guard. The gate burns, so it holds.' },
  { id: 'pyre-dancer', name: 'Pyre Dancer', el: 'ember', cost: 3, type: 'creature', atk: 4, hp: 3, art: 'dancer', text: 'Battlecry: deal 2 to an enemy.', fx: { kind: 'dmg', n: 2 } },
  { id: 'magma-golem', name: 'Magma Golem', el: 'ember', cost: 5, type: 'creature', atk: 5, hp: 7, art: 'golem', guard: true, text: 'Guard. Slow, patient, molten.' },
  { id: 'phoenix-ash', name: 'Phoenix of Ash', el: 'ember', cost: 6, type: 'creature', atk: 6, hp: 5, art: 'phoenix', text: 'Battlecry: 3 to the enemy hero.', fx: { kind: 'hero', n: 3 } },
  { id: 'spark-bolt', name: 'Spark Bolt', el: 'ember', cost: 1, type: 'spell', art: 'bolt-spell', text: 'Deal 2 damage to an enemy.', fx: { kind: 'dmg', n: 2 } },
  { id: 'wildfire', name: 'Wildfire', el: 'ember', cost: 4, type: 'spell', art: 'wildfire', text: 'Deal 2 to every enemy.', fx: { kind: 'all', n: 2 } },
  // ---- Tide: stall, draw, drown the chain ----
  { id: 'puddle-pixie', name: 'Puddle Pixie', el: 'tide', cost: 1, type: 'creature', atk: 1, hp: 3, art: 'pixie', text: 'Battlecry: draw a card.', fx: { kind: 'draw', n: 1 } },
  { id: 'reef-turtle', name: 'Reef Turtle', el: 'tide', cost: 2, type: 'creature', atk: 1, hp: 6, art: 'turtle', guard: true, text: 'Guard. A reef with opinions.' },
  { id: 'mist-serpent', name: 'Mist Serpent', el: 'tide', cost: 3, type: 'creature', atk: 3, hp: 4, art: 'serpent', text: 'Battlecry: freeze an enemy.', fx: { kind: 'freeze', n: 1 } },
  { id: 'tide-caller', name: 'Tide Caller', el: 'tide', cost: 3, type: 'creature', atk: 2, hp: 4, art: 'caller', text: 'Battlecry: gain 4 shield.', fx: { kind: 'shield', n: 4 } },
  { id: 'harbor-warden', name: 'Harbor Warden', el: 'tide', cost: 4, type: 'creature', atk: 3, hp: 6, art: 'warden', guard: true, text: 'Guard. Battlecry: heal your hero 3.', fx: { kind: 'heal', n: 3 } },
  { id: 'abyss-whale', name: 'Abyss Whale', el: 'tide', cost: 6, type: 'creature', atk: 6, hp: 8, art: 'whale', text: 'Battlecry: draw 2 cards.', fx: { kind: 'draw', n: 2 } },
  { id: 'cold-snap', name: 'Cold Snap', el: 'tide', cost: 2, type: 'spell', art: 'snap', text: 'Freeze an enemy. Draw a card.', fx: { kind: 'freezeDraw', n: 1 } },
  { id: 'undertow', name: 'Undertow', el: 'tide', cost: 3, type: 'spell', art: 'undertow', text: 'Deal 3 damage to an enemy.', fx: { kind: 'dmg', n: 3 } },
  { id: 'second-wind', name: 'Second Wind', el: 'tide', cost: 2, type: 'spell', art: 'wind', text: 'Heal your hero 5. Draw a card.', fx: { kind: 'healDraw', n: 5 } },
  // ---- Thorn: grow, mend, outlast ----
  { id: 'seedling', name: 'Brave Seedling', el: 'thorn', cost: 1, type: 'creature', atk: 1, hp: 2, art: 'seedling', text: 'Battlecry: heal your hero 2.', fx: { kind: 'heal', n: 2 } },
  { id: 'briar-fox', name: 'Briar Fox', el: 'thorn', cost: 2, type: 'creature', atk: 3, hp: 3, art: 'fox', text: 'Knows every path through the hedge.' },
  { id: 'moss-bear', name: 'Moss Bear', el: 'thorn', cost: 3, type: 'creature', atk: 3, hp: 5, art: 'bear', guard: true, text: 'Guard. Mostly moss, partly bear.' },
  { id: 'thorn-druid', name: 'Thorn Druid', el: 'thorn', cost: 3, type: 'creature', atk: 2, hp: 4, art: 'druid', text: 'Battlecry: an ally gains +2/+2.', fx: { kind: 'buff', n: 2 } },
  { id: 'canopy-stag', name: 'Canopy Stag', el: 'thorn', cost: 4, type: 'creature', atk: 4, hp: 5, art: 'stag', text: 'Battlecry: gain 3 shield.', fx: { kind: 'shield', n: 3 } },
  { id: 'elder-treant', name: 'Elder Treant', el: 'thorn', cost: 6, type: 'creature', atk: 5, hp: 9, art: 'treant', guard: true, text: 'Guard. Battlecry: heal your hero 4.', fx: { kind: 'heal', n: 4 } },
  { id: 'overgrowth', name: 'Overgrowth', el: 'thorn', cost: 3, type: 'spell', art: 'growth', text: 'All your creatures gain +1/+1.', fx: { kind: 'buffAll', n: 1 } },
  { id: 'sap-balm', name: 'Sap Balm', el: 'thorn', cost: 1, type: 'spell', art: 'balm', text: 'Heal your hero 4.', fx: { kind: 'heal', n: 4 } },
  { id: 'root-snare', name: 'Root Snare', el: 'thorn', cost: 2, type: 'spell', art: 'snare', text: 'Deal 2 to an enemy. Gain 2 shield.', fx: { kind: 'dmgShield', n: 2 } },
  // ---- Storm: wild chain glue and sudden endings ----
  { id: 'static-moth', name: 'Static Moth', el: 'storm', cost: 1, type: 'creature', atk: 2, hp: 2, art: 'moth', text: 'Storm is wild: extends any chain.' },
  { id: 'gale-rider', name: 'Gale Rider', el: 'storm', cost: 3, type: 'creature', atk: 4, hp: 3, art: 'rider', text: 'Battlecry: draw a card.', fx: { kind: 'draw', n: 1 } },
  { id: 'thunder-roc', name: 'Thunder Roc', el: 'storm', cost: 5, type: 'creature', atk: 6, hp: 5, art: 'roc', text: 'Battlecry: 2 to every enemy.', fx: { kind: 'all', n: 2 } },
  { id: 'volt-jester', name: 'Volt Jester', el: 'storm', cost: 2, type: 'creature', atk: 2, hp: 3, art: 'jester', text: 'Battlecry: gain 1 mana this turn.', fx: { kind: 'mana', n: 1 } },
  { id: 'sky-leviathan', name: 'Sky Leviathan', el: 'storm', cost: 7, type: 'creature', atk: 8, hp: 8, art: 'leviathan', text: 'The weather, given a grudge.' },
  { id: 'chain-lightning', name: 'Chain Lightning', el: 'storm', cost: 3, type: 'spell', art: 'lightning', text: 'Deal 3 damage to an enemy.', fx: { kind: 'dmg', n: 3 } },
  { id: 'static-surge', name: 'Static Surge', el: 'storm', cost: 1, type: 'spell', art: 'surge', text: 'Gain 2 mana this turn. Draw a card.', fx: { kind: 'manaDraw', n: 2 } },
  { id: 'tempest', name: 'Tempest', el: 'storm', cost: 5, type: 'spell', art: 'tempest', text: 'Deal 3 to every enemy.', fx: { kind: 'all', n: 3 } },
  { id: 'soul-drain', name: 'Soul Drain', el: 'storm', cost: 3, type: 'spell', art: 'drain', text: '3 to the enemy hero. Heal 3.', fx: { kind: 'siphon', n: 3 } },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// The five ladder rivals. ai weights steer the opponent brain in ai.js; rule is their house rule.
export const RIVALS = [
  { id: 'pippa', name: 'Pippa the Spark-Tender', title: 'Keeper of the First Flame', el: 'ember', hp: 26, skill: 1,
    rule: 'Starts with 2 shield.', startShield: 2, taunt: 'Careful — sparks bite.', portrait: { skin: '#f2c49b', hair: '#ff7a45', crown: 'flame', robe: '#7a2a18' },
    ai: { aggro: 0.7, control: 0.3, chain: 0.8 }, deck: ['cinder-imp', 'cinder-imp', 'ash-hound', 'ash-hound', 'kindle-sprite', 'spark-bolt', 'spark-bolt', 'ember-knight', 'pyre-dancer', 'static-moth', 'briar-fox', 'wildfire', 'magma-golem', 'phoenix-ash', 'kindle-sprite', 'pyre-dancer', 'ash-hound', 'spark-bolt', 'ember-knight', 'volt-jester'] },
  { id: 'brine', name: 'Old Man Brine', title: 'The Drowned Cartographer', el: 'tide', hp: 30, skill: 2,
    rule: 'Draws an extra card on his first turn.', extraDraw: 1, taunt: 'The tide always collects.', portrait: { skin: '#d9b48f', hair: '#cfd8dc', crown: 'wave', robe: '#17456b' },
    ai: { aggro: 0.3, control: 0.9, chain: 0.6 }, deck: ['puddle-pixie', 'puddle-pixie', 'reef-turtle', 'reef-turtle', 'mist-serpent', 'tide-caller', 'cold-snap', 'undertow', 'undertow', 'harbor-warden', 'second-wind', 'abyss-whale', 'mist-serpent', 'tide-caller', 'cold-snap', 'seedling', 'sap-balm', 'harbor-warden', 'undertow', 'static-moth'] },
  { id: 'thistle', name: 'Sister Thistle', title: 'Abbess of the Green Deep', el: 'thorn', hp: 22, skill: 3,
    rule: 'Heals 1 at the start of her turn.', regen: 1, taunt: 'Everything you burn, I regrow.', portrait: { skin: '#e8b98d', hair: '#2e7d46', crown: 'antler', robe: '#1e4d2c' },
    ai: { aggro: 0.4, control: 0.8, chain: 0.7 }, deck: ['seedling', 'seedling', 'briar-fox', 'briar-fox', 'moss-bear', 'moss-bear', 'thorn-druid', 'thorn-druid', 'canopy-stag', 'overgrowth', 'sap-balm', 'sap-balm', 'root-snare', 'elder-treant', 'briar-fox', 'canopy-stag', 'puddle-pixie', 'second-wind', 'briar-fox', 'thorn-druid'] },
  { id: 'vex', name: 'Vex Stormcaller', title: 'The Laughing Tempest', el: 'storm', hp: 30, skill: 4,
    rule: 'Her counter-breaks deal +1 damage. Starts with 2 shield.', counterBonus: 1, startShield: 2, taunt: 'Hold still. This will be loud.', portrait: { skin: '#c98d64', hair: '#b78cff', crown: 'bolt', robe: '#3c2066' },
    ai: { aggro: 0.9, control: 0.4, chain: 1.0 }, deck: ['static-moth', 'static-moth', 'volt-jester', 'volt-jester', 'gale-rider', 'gale-rider', 'chain-lightning', 'chain-lightning', 'static-surge', 'soul-drain', 'thunder-roc', 'tempest', 'sky-leviathan', 'cinder-imp', 'spark-bolt', 'pyre-dancer', 'gale-rider', 'chain-lightning', 'volt-jester', 'static-surge'] },
  { id: 'sovereign', name: 'The Ashen Sovereign', title: 'Last Holder of the Embercrown', el: 'ember', hp: 35, skill: 5,
    rule: 'Their Ignites deal +2 damage. Starts with 4 shield.', startShield: 4, igniteBonus: 2, taunt: 'The crown remembers every fire.', portrait: { skin: '#b8a89a', hair: '#3a3436', crown: 'crown', robe: '#26202a' },
    ai: { aggro: 0.8, control: 0.8, chain: 1.0 }, deck: ['cinder-imp', 'ash-hound', 'kindle-sprite', 'ember-knight', 'pyre-dancer', 'wildfire', 'magma-golem', 'phoenix-ash', 'static-moth', 'volt-jester', 'gale-rider', 'chain-lightning', 'soul-drain', 'thunder-roc', 'tempest', 'mist-serpent', 'undertow', 'moss-bear', 'canopy-stag', 'sky-leviathan'] },
];

export const MODES = [
  { id: 'ladder', name: 'LADDER OF ASHES', blurb: 'Beat 5 rivals in order. Draft a card after each win.' },
  { id: 'quick', name: 'QUICK DUEL', blurb: 'One duel against a rival of your unlocked tier.' },
  { id: 'endless', name: 'ENDLESS ASHES', blurb: 'Survive wave after wave. Heal 8 between waves. Score chases glory.' },
];

export const FEATS = [
  { id: 'first-win', name: 'First Ember', text: 'Win a duel.' },
  { id: 'ignite', name: 'Kindling', text: 'Ignite a chain of 3.' },
  { id: 'triple-ignite', name: 'Bonfire', text: 'Ignite 3 times in one duel.' },
  { id: 'counter', name: 'Cold Water', text: 'Counter-break an enemy chain.' },
  { id: 'beat-pippa', name: 'Spark Snuffed', text: 'Beat Pippa the Spark-Tender.' },
  { id: 'beat-brine', name: 'Tide Turned', text: 'Beat Old Man Brine.' },
  { id: 'beat-thistle', name: 'Hedge Cut', text: 'Beat Sister Thistle.' },
  { id: 'beat-vex', name: 'Storm Silenced', text: 'Beat Vex Stormcaller.' },
  { id: 'beat-sovereign', name: 'Embercrown', text: 'Beat the Ashen Sovereign.' },
  { id: 'endless-5', name: 'Ash Walker', text: 'Reach wave 5 of Endless Ashes.' },
  { id: 'flawless', name: 'Unburnt', text: 'Win a duel at full health.' },
  { id: 'comeback', name: 'From the Ashes', text: 'Win after falling to 5 health or less.' },
];

// The player's starter deck: a little of every element so chains and counters are always live.
export const PLAYER_DECK = [
  'cinder-imp', 'ash-hound', 'kindle-sprite', 'ember-knight', 'pyre-dancer', 'spark-bolt', 'wildfire',
  'puddle-pixie', 'reef-turtle', 'mist-serpent', 'tide-caller', 'undertow', 'undertow',
  'briar-fox', 'briar-fox', 'moss-bear', 'thorn-druid', 'canopy-stag', 'overgrowth', 'harbor-warden',
  'static-moth', 'volt-jester', 'gale-rider', 'chain-lightning', 'static-surge', 'soul-drain',
];

export const COUNTS = {
  cards: CARDS.length,
  creatures: CARDS.filter((c) => c.type === 'creature').length,
  spells: CARDS.filter((c) => c.type === 'spell').length,
  rivals: RIVALS.length,
  modes: MODES.length,
  feats: FEATS.length,
};
