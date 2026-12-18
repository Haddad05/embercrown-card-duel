# EMBERCROWN — Kindling Chain Duels: build the chain or break it — 36 cards, 5 rivals, 3 modes, 12 feats

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Haddad05/embercrown-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Haddad05/embercrown-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

**One shared chain. Match its element to build it, reach 3 to IGNITE — or counter-break it before your rival does.**

EMBERCROWN is a complete card-duel game for the make.fun bounty
[Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000):
**36 unique cards** (24 creatures, 12 spells), **5 rivals** on the Ladder of Ashes,
**3 modes** (Ladder, Quick Duel, Endless Ashes) and **12 feats**.

## The kindling chain

A single chain sits between the two duelists. Every card you play feeds it:

- Play the chain's element (Storm is wild and extends any chain) to build it.
- At **3** the chain **IGNITES**: 3 damage to the enemy hero and draw a card.
- Play the element that beats it — Ember burns Thorn, Thorn drinks Tide, Tide
  douses Ember — to **counter-break** the chain for 2 damage.
- Leave the chain at 2 and your rival may ignite it on their turn. Every card is
  a decision: build, break, or bait.

Around the chain: mana that grows each turn, **burn a card for +1 mana** once a
turn, Guard creatures that must be attacked first, freeze, shields, buffs, a
rival hand that is **face up with its intent telegraphed** so the opponent can be
read and countered, a card draft after every ladder win, medals, feats and
records that persist between visits.

## Play

No build step and no network: serve `game/` with any static server, or

```sh
node serve.ts   # then open the printed address
```

Click a glowing card to play it. Damage, freeze and buff effects are **aimed**:
the card rises, every legal target lights up, and you click the victim (or the
enemy hero) — `Tab`/arrows cycle targets, `Enter` casts, `Esc`/right-click
cancels. Click a READY creature, then a target, to attack. Cards physically
fly from hand to board, flip open from the rival's telegraphed intent, lunge
into attacks, and the opening hands are dealt card by card from the decks.
Keys: `1`-`7` play a card, `B` burn mode, `Space` end turn, `M` mute.

## Structure

- `game/src/cards.js` — the 36-card pool, 5 rivals, 3 modes, 12 feats
- `game/src/engine.js` — pure rules: chain, ignite, counter, combat, fatigue
- `game/src/ai.js` — the rival brain and its telegraphed intent
- `game/src/art.js` — all art drawn in code: sigils, card scenes, portraits
- `game/src/render.js` — title screen, duel table, victory/defeat screens
- `game/src/audio.js` — synthesised flips, chimes, ignite booms, ember pad
- `game/src/input.js` — mouse and keyboard into table coordinates
- `game/src/shots.js` — the staged screenshot scenes (`?shot=cover|title|win|loss`)
- `game/src/main.js` — screens, match flow, particles, feats and records

Hand in with `node main.ts` (writes `game/`, `screenshots/` and `dossier.json`
to `/output`, or to `MAKEFUN_OUTPUT_DIR` outside the grader).

MIT licensed — see [LICENSE](LICENSE).
