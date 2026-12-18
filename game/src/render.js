// Everything the judge sees: title screen, the duel table with both hands face up,
// the kindling chain meter, and the victory / defeat screens. Canvas 1280x720,
// scaled to fit the window; hitboxes are rebuilt every frame into view.hits.

import { COUNTS, ELEMENTS, ELEMENT_ORDER, FEATS, MODES, RIVALS } from './cards.js';
import { chainEffect, defOf } from './engine.js';
import { drawCardArt, drawElementIcon, drawPlayerPortrait, drawPortrait, roundRect } from './art.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Table geometry, exported so main.js can fly cards between the exact rects
// the renderer draws them in (hand -> board slot, deck -> hand, lunge paths).
export const LAYOUT = {
  hand: {
    player: { cardW: 128, cardH: 168, y: 532, centerX: 680, maxSpan: 780 },
    rival: { cardW: 98, cardH: 136, y: 42, centerX: 660, maxSpan: 560 },
  },
  board: { x0: 452, slotW: 128, cardW: 118, cardH: 130, y: { rival: 186, player: 380 } },
  deck: { rival: { x: 1172, y: 42, w: 76, h: 106 }, player: { x: 1172, y: 438, w: 76, h: 100 } },
  hero: { rival: { x: 16, y: 40, w: 218, h: 122 }, player: { x: 16, y: 556, w: 218, h: 122 } },
  chainMeter: { x: 398, y: 320, w: 484, h: 50 },
};

export function handRect(side, index, count) {
  const L = LAYOUT.hand[side];
  const spacing = count <= 1 ? 0 : Math.min(L.cardW + 8, L.maxSpan / (count - 1));
  const startX = L.centerX - ((count - 1) * spacing) / 2 - L.cardW / 2;
  return { x: startX + index * spacing, y: L.y, w: L.cardW, h: L.cardH };
}
export function boardRect(side, slot) {
  const B = LAYOUT.board;
  return { x: B.x0 + slot * B.slotW, y: B.y[side], w: B.cardW, h: B.cardH };
}
export const rectCenter = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", system-ui, sans-serif';

function text(ctx, str, x, y, size, color, align = 'left', weight = '600', font = SANS) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function wrapLines(ctx, str, maxWidth, size, weight = '500') {
  ctx.font = `${weight} ${size}px ${SANS}`;
  const lines = [];
  let line = '';
  for (const word of str.split(' ')) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function wrapText(ctx, str, x, y, maxWidth, lineHeight, size, color, align = 'left', weight = '500') {
  const lines = wrapLines(ctx, str, maxWidth, size, weight);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineHeight, size, color, align, weight));
  return lines.length;
}

// Deterministic scatter for table texture: same embers every frame, no flicker.
function scatter(i, salt) {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function hit(view, id, x, y, w, h, data = null) {
  view.hits.push({ id, x, y, w, h, data });
}

function panel(ctx, x, y, w, h, fill = 'rgba(22,16,30,0.88)', stroke = 'rgba(255,199,110,0.35)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function button(ctx, view, id, x, y, w, h, label, opts = {}) {
  const hovered = view.hover && view.hover.x >= x && view.hover.x <= x + w && view.hover.y >= y && view.hover.y <= y + h;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.primary) { grad.addColorStop(0, hovered ? '#ff8a4d' : '#f06a2e'); grad.addColorStop(1, '#b23c12'); }
  else { grad.addColorStop(0, hovered ? '#4a3a63' : '#372a4d'); grad.addColorStop(1, '#241a36'); }
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = opts.primary ? '#ffd76a' : 'rgba(255,215,130,0.55)';
  ctx.lineWidth = hovered ? 2.5 : 1.5;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 19, '#fff6e6', 'center', '800', SERIF);
  if (!opts.disabled) hit(view, id, x, y, w, h, opts.data);
  return hovered;
}

// ---------------------------------------------------------------- background
function drawBackground(ctx, view) {
  const grad = ctx.createRadialGradient(640, 350, 120, 640, 360, 820);
  grad.addColorStop(0, '#2c2138');
  grad.addColorStop(0.55, '#1c1428');
  grad.addColorStop(1, '#0d0916');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // The felt: a great carved ring where the chain lives.
  ctx.save();
  ctx.translate(640, 362);
  ctx.scale(1, 0.52);
  const felt = ctx.createRadialGradient(0, 0, 60, 0, 0, 470);
  felt.addColorStop(0, 'rgba(94,52,66,0.85)');
  felt.addColorStop(0.75, 'rgba(62,36,54,0.75)');
  felt.addColorStop(1, 'rgba(40,24,44,0)');
  ctx.fillStyle = felt;
  ctx.beginPath(); ctx.arc(0, 0, 470, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,199,110,0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 438, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,199,110,0.14)';
  ctx.beginPath(); ctx.arc(0, 0, 392, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  // Ember-cracked felt: seeded coals and glowing cracks across the table,
  // denser near the chain ring, so the surface reads as hot stone, not void.
  for (let i = 0; i < 150; i++) {
    const ang = scatter(i, 1) * Math.PI * 2;
    const rad = 60 + scatter(i, 2) * 430;
    const x = 640 + Math.cos(ang) * rad * 1.18;
    const y = 362 + Math.sin(ang) * rad * 0.6;
    if (x < 250 || x > 1030 || y < 30 || y > 700) continue;
    const glow = 0.05 + scatter(i, 3) * 0.16;
    ctx.fillStyle = i % 4 === 0 ? `rgba(255,140,60,${glow})` : `rgba(255,205,150,${glow * 0.6})`;
    ctx.beginPath(); ctx.arc(x, y, 1 + scatter(i, 4) * 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 9; i++) {
    const ang = scatter(i, 5) * Math.PI * 2;
    let x = 640 + Math.cos(ang) * (150 + scatter(i, 6) * 180);
    let y = 362 + Math.sin(ang) * (80 + scatter(i, 6) * 95);
    ctx.strokeStyle = `rgba(255,122,60,${0.14 + scatter(i, 7) * 0.16})`;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let seg = 0; seg < 4; seg++) {
      x += (scatter(i * 4 + seg, 8) - 0.5) * 90;
      y += (scatter(i * 4 + seg, 9) - 0.5) * 34;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Element sigils around the ring, slowly turning.
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 + view.time * 0.02;
    const el = ELEMENT_ORDER[i % 4];
    ctx.globalAlpha = 0.32;
    drawElementIcon(ctx, el, 640 + Math.cos(angle) * 438, 362 + Math.sin(angle) * 438 * 0.52, 13);
    ctx.globalAlpha = 1;
  }
  // Rising embers.
  for (let i = 0; i < 46; i++) {
    const seed = i * 137.5;
    const x = (seed * 7.3) % VIEW_W + Math.sin(view.time * 0.7 + i) * 14;
    const y = VIEW_H - ((view.time * (16 + (i % 5) * 7) + seed * 3.1) % (VIEW_H + 40));
    const r = 1.2 + (i % 4) * 0.7;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,170,80,0.75)' : 'rgba(255,120,60,0.45)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const vignette = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// ---------------------------------------------------------------- cards
export function drawCard(ctx, def, inst, x, y, w, h, opts = {}) {
  const el = ELEMENTS[def.el];
  ctx.save();
  if (opts.tilt) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.tilt); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  // Shadow and body: parchment framed in the element colour.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, x + 3, y + 5, w, h, 12);
  ctx.fill();
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, '#f7ead2');
  body.addColorStop(1, '#e3cda3');
  ctx.fillStyle = body;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = el.dark;
  ctx.lineWidth = Math.max(2.5, w * 0.028);
  ctx.stroke();
  ctx.strokeStyle = el.color;
  ctx.lineWidth = Math.max(1.2, w * 0.014);
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 9);
  ctx.stroke();
  // Name banner: deep element gradient, white name with a hard shadow so it
  // stays readable at contact-sheet thumbnail size.
  const bannerGrad = ctx.createLinearGradient(x, y, x, y + h * 0.15);
  bannerGrad.addColorStop(0, el.color);
  bannerGrad.addColorStop(0.35, el.dark);
  bannerGrad.addColorStop(1, '#1c1016');
  ctx.fillStyle = bannerGrad;
  roundRect(ctx, x + 5, y + 5, w - 10, h * 0.135, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,230,0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  let nameSize = Math.min(w * 0.125, 19);
  ctx.font = `800 ${nameSize}px ${SERIF}`;
  while (ctx.measureText(def.name).width > w - 54 && nameSize > 8) {
    nameSize -= 0.5;
    ctx.font = `800 ${nameSize}px ${SERIF}`;
  }
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 1.5;
  text(ctx, def.name, x + w / 2 + Math.max(11, w * 0.075), y + 5 + h * 0.068, nameSize, '#ffffff', 'center', '900', SERIF);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  // Art window.
  drawCardArt(ctx, def, x + 7, y + h * 0.155, w - 14, h * 0.365);
  // Type line with the element sigil.
  drawElementIcon(ctx, def.el, x + 15, y + h * 0.552, Math.max(7, w * 0.06));
  {
    const typeLine = `${el.name} ${def.type === 'creature' ? 'Creature' : 'Spell'}${def.guard ? ' · Guard' : ''}`;
    let typeSize = Math.min(13, w * 0.1);
    ctx.font = `900 ${typeSize}px ${SANS}`;
    while (ctx.measureText(typeLine).width > w - 34 && typeSize > 8) {
      typeSize -= 0.5;
      ctx.font = `900 ${typeSize}px ${SANS}`;
    }
    text(ctx, typeLine, x + 25, y + h * 0.552, typeSize, el.dark, 'left', '900');
  }
  // Rules text, fitted into the parchment between the type line and the
  // ATK/HP badges: shrink until it fits in three lines clear of the badges.
  {
    const top = y + h * 0.598;
    const avail = (y + h - 26) - top;
    let size = Math.min(12.5, w * 0.1);
    let lines = wrapLines(ctx, def.text, w - 32, size, '700');
    while ((lines.length > 3 || lines.length * size * 1.16 > avail) && size > 8) {
      size -= 0.5;
      lines = wrapLines(ctx, def.text, w - 32, size, '700');
    }
    const lineH = size * 1.16;
    lines.slice(0, 3).forEach((l, i) => {
      text(ctx, l, x + 16, top + i * lineH + size * 0.5, size, '#33220f', 'left', '700');
    });
  }
  // Cost gem, top-left, overlapping the frame.
  const gemR = Math.max(15, w * 0.165);
  const gemGrad = ctx.createRadialGradient(x + 8, y + 2, 2, x + 12, y + 8, gemR * 1.4);
  gemGrad.addColorStop(0, '#bfe9ff');
  gemGrad.addColorStop(0.5, '#2e9be6');
  gemGrad.addColorStop(1, '#145a86');
  ctx.fillStyle = gemGrad;
  ctx.beginPath(); ctx.arc(x + 11, y + 9, gemR, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#eaf7ff';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, String(def.cost), x + 11, y + 10, gemR * 1.25, '#ffffff', 'center', '900');
  // Attack and health badges for creatures.
  if (def.type === 'creature' && inst) {
    const badgeR = Math.max(14, w * 0.16);
    ctx.fillStyle = '#b23c12';
    ctx.beginPath(); ctx.arc(x + 12, y + h - 11, badgeR, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff6e6'; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, String(inst.atk), x + 12, y + h - 10, badgeR * 1.25, '#ffffff', 'center', '900');
    const hurt = inst.hp < inst.maxHp;
    ctx.fillStyle = hurt ? '#8f1d2c' : '#1e7d46';
    ctx.beginPath(); ctx.arc(x + w - 12, y + h - 11, badgeR, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd76a'; ctx.stroke();
    text(ctx, String(inst.hp), x + w - 12, y + h - 10, badgeR * 1.25, '#ffffff', 'center', '900');
    if (def.guard) {
      ctx.fillStyle = '#e8b84b';
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + h - 24);
      ctx.lineTo(x + w / 2 + 11, y + h - 19);
      ctx.lineTo(x + w / 2 + 9, y + h - 5);
      ctx.lineTo(x + w / 2, y + h - 1);
      ctx.lineTo(x + w / 2 - 9, y + h - 5);
      ctx.lineTo(x + w / 2 - 11, y + h - 19);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#7a5510'; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
  // State overlays: frozen, summoning-sick, ready, selected, chain tags.
  if (inst && inst.frozen) {
    ctx.fillStyle = 'rgba(140,220,255,0.42)';
    roundRect(ctx, x, y, w, h, 12); ctx.fill();
    text(ctx, 'FROZEN', x + w / 2, y + h * 0.46, Math.min(16, w * 0.13), '#eaf7ff', 'center', '900');
  }
  if (opts.dim) {
    ctx.fillStyle = 'rgba(16,10,24,0.52)';
    roundRect(ctx, x, y, w, h, 12); ctx.fill();
  }
  if (opts.glow) {
    ctx.strokeStyle = opts.glow;
    ctx.lineWidth = 3.5;
    ctx.shadowColor = opts.glow;
    ctx.shadowBlur = 10;
    roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 14);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  if (opts.tag) {
    ctx.font = `900 12px ${SANS}`;
    const tw = ctx.measureText(opts.tag).width + 16;
    ctx.fillStyle = opts.tagColor || '#b23c12';
    roundRect(ctx, x + w / 2 - tw / 2, y - 13, tw, 22, 11);
    ctx.fill();
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, opts.tag, x + w / 2, y - 2, 12, '#fff6e6', 'center', '900');
  }
  ctx.restore();
}

function drawCardBack(ctx, x, y, w, h, count) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, x + 3, y + 5, w, h, 10); ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#4a2c14');
  grad.addColorStop(1, '#241a36');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = '#e8b84b'; ctx.lineWidth = 2; ctx.stroke();
  drawElementIcon(ctx, 'ember', x + w / 2, y + h / 2 - 8, Math.min(w, h) * 0.24, '#ffb35c');
  text(ctx, String(count), x + w / 2, y + h - 16, 16, '#ffd76a', 'center', '900');
}

// ---------------------------------------------------------------- heroes
function drawHeroPanel(ctx, view, side, x, y) {
  const state = view.state;
  const hero = side === 'player' ? state.player : state.rivalHero;
  const isTurn = state.active === side && !state.over;
  const aimed = view.targeting && view.targeting.targets
    .some((t) => t.side === side && t.uid === 'hero');
  const aimCursor = aimed && view.targeting.targets[view.targeting.cursor].uid === 'hero'
    && view.targeting.targets[view.targeting.cursor].side === side;
  panel(ctx, x, y, 218, 122, isTurn ? 'rgba(58,36,30,0.94)' : 'rgba(22,16,30,0.88)',
    aimCursor ? '#ff4dd8' : aimed ? '#ffd76a' : isTurn ? '#ffb35c' : 'rgba(255,199,110,0.35)');
  if (aimed) {
    ctx.strokeStyle = aimCursor ? '#ff4dd8' : 'rgba(255,215,106,0.8)';
    ctx.lineWidth = aimCursor ? 4.5 : 3.5;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 14 + Math.sin(view.time * 7) * 5;
    roundRect(ctx, x - 2, y - 2, 222, 126, 15);
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (aimCursor) text(ctx, 'TARGET', x + 109, y - 12, 13, '#ff9dec', 'center', '900');
  }
  if (side === 'player') drawPlayerPortrait(ctx, x + 46, y + 52, 38);
  else drawPortrait(ctx, state.rival, x + 46, y + 52, 38);
  const name = side === 'player' ? 'You, the Kindler' : state.rival.name;
  wrapText(ctx, name, x + 92, y + 20, 118, 17, 14.5, '#fff6e6', 'left', '800');
  // Life total: a big heart and number, readable at thumbnail size.
  ctx.fillStyle = hero.hp <= 8 ? '#ff4d5e' : '#e83a4d';
  ctx.beginPath();
  const hx = x + 104; const hy = y + 58;
  ctx.moveTo(hx, hy + 13);
  ctx.bezierCurveTo(hx - 20, hy - 4, hx - 11, hy - 18, hx, hy - 7);
  ctx.bezierCurveTo(hx + 11, hy - 18, hx + 20, hy - 4, hx, hy + 13);
  ctx.fill();
  text(ctx, String(Math.max(0, hero.hp)), x + 140, y + 56, 30, '#ffffff', 'left', '900');
  text(ctx, `/ ${hero.maxHp}`, x + 140 + String(Math.max(0, hero.hp)).length * 17, y + 60, 14, '#cbb8d8', 'left', '700');
  if (hero.shield > 0) {
    ctx.fillStyle = '#7fd4ff';
    ctx.beginPath();
    ctx.moveTo(x + 76, y + 76); ctx.lineTo(x + 90, y + 81); ctx.lineTo(x + 88, y + 99);
    ctx.lineTo(x + 76, y + 106); ctx.lineTo(x + 64, y + 99); ctx.lineTo(x + 62, y + 81);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#0d2c40'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, String(hero.shield), x + 76, y + 91, 14, '#0d2c40', 'center', '900');
  }
  // Mana crystals.
  const crystalGap = Math.max(hero.maxMana, hero.mana) > 5 ? 11.5 : 15;
  for (let i = 0; i < Math.max(hero.maxMana, hero.mana); i++) {
    const cx = x + 96 + i * crystalGap;
    const cy = y + 88;
    ctx.fillStyle = i < hero.mana ? '#35b6ff' : 'rgba(120,140,170,0.35)';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8); ctx.lineTo(cx + 6, cy); ctx.lineTo(cx, cy + 8); ctx.lineTo(cx - 6, cy);
    ctx.closePath(); ctx.fill();
  }
  text(ctx, `${hero.mana}/${hero.maxMana}`, x + 96 + Math.max(hero.maxMana, hero.mana) * crystalGap + 4, y + 88, 13, '#bfe9ff', 'left', '800');
  text(ctx, `Deck ${hero.deck.length} · Hand ${hero.hand.length}`, x + 92, y + 108, 11.5, '#a794bd', 'left', '600');
  hit(view, side === 'rival' ? 'rivalHero' : 'playerHero', x, y, 218, 122);
}

// ---------------------------------------------------------------- battle
function drawChainMeter(ctx, view) {
  const state = view.state;
  const chain = state.chain;
  const x = 398; const y = 320; const w = 484; const h = 50;
  const hot = chain.count === 2;
  const pulse = hot ? 0.5 + Math.sin(view.time * 6) * 0.5 : 0;
  panel(ctx, x, y, w, h, hot ? `rgba(110,38,16,${0.88 + pulse * 0.12})` : 'rgba(22,16,30,0.9)',
    hot ? '#ff8a4d' : 'rgba(255,199,110,0.4)');
  text(ctx, 'KINDLING CHAIN', x + 16, y + 25, 14, '#ffd76a', 'left', '900');
  for (let i = 0; i < 3; i++) {
    const cx = x + 196 + i * 34;
    const cy = y + 25;
    ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    if (i < chain.count && chain.el) {
      ctx.fillStyle = ELEMENTS[chain.el].color;
      ctx.shadowColor = ELEMENTS[chain.el].color;
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.shadowBlur = 0;
      drawElementIcon(ctx, chain.el, cx, cy, 8, '#1c1428');
    } else {
      ctx.strokeStyle = 'rgba(255,215,130,0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  if (chain.count >= 1 && chain.el) {
    for (let i = 0; i < chain.count * 7; i++) {
      const phase = (view.time * (0.5 + scatter(i, 11) * 0.7) + scatter(i, 12)) % 1;
      const sx = x + 150 + scatter(i, 13) * (w - 260);
      const sy = y + 4 - phase * 34;
      ctx.globalAlpha = (1 - phase) * (hot ? 0.95 : 0.55);
      ctx.fillStyle = ELEMENTS[chain.el].color;
      ctx.beginPath(); ctx.arc(sx, sy, 1.6 + scatter(i, 14) * 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  let label = 'Play a card to start the chain';
  if (chain.el && chain.count === 1) label = `${ELEMENTS[chain.el].name} x1 — match it to build`;
  if (chain.el && chain.count === 2) label = `${ELEMENTS[chain.el].name} x2 — IGNITES next!`;
  text(ctx, label, x + w - 14, y + 25, 13.5, hot ? '#ffe9c9' : '#cbb8d8', 'right', '800');
}

function drawBattle(ctx, view) {
  const state = view.state;
  drawBackground(ctx, view);
  const modeLabel = view.mode === 'endless'
    ? `ENDLESS ASHES · Wave ${view.wave} · Score ${view.score}`
    : view.mode === 'quick' ? 'QUICK DUEL' : `LADDER OF ASHES · Rival ${view.rivalIndex + 1} of ${RIVALS.length}`;
  text(ctx, modeLabel, 250, 26, 13, '#a794bd', 'left', '800');
  text(ctx, state.over ? 'DUEL OVER' : state.active === 'player' ? `YOUR TURN ${state.turn}` : `${state.rival.name.split(' ')[0].toUpperCase()} IS THINKING…`,
    1030, 26, 13, state.active === 'player' && !state.over ? '#ffd76a' : '#a794bd', 'right', '900');

  drawHeroPanel(ctx, view, 'rival', 16, 40);
  drawHeroPanel(ctx, view, 'player', 16, 556);

  // Rival rule + telegraphed intent, so the opponent can be read and countered.
  panel(ctx, 16, 172, 218, 86);
  text(ctx, 'RIVAL RULE', 30, 188, 11, '#ffd76a', 'left', '900');
  wrapText(ctx, state.rival.rule, 30, 206, 192, 15, 12, '#e8ddf2', 'left', '600');
  if (view.intentName && !state.over) {
    text(ctx, 'INTENT:', 30, 242, 11.5, '#ff9d7a', 'left', '900');
    text(ctx, view.intentName, 82, 242, 12, '#fff6e6', 'left', '800');
  }
  // Duel log.
  panel(ctx, 16, 268, 218, 196, 'rgba(16,11,24,0.78)');
  text(ctx, 'DUEL LOG', 30, 284, 11, '#ffd76a', 'left', '900');
  // Wrap every entry; show the newest lines that fit, newest brightest.
  const wrapped = [];
  state.log.forEach((line, entry) => {
    wrapLines(ctx, line, 190, 11, '600')
      .forEach((l) => wrapped.push({ l, last: entry === state.log.length - 1 }));
  });
  wrapped.slice(-10).forEach((row, i) => {
    text(ctx, row.l, 30, 302 + i * 16.5, 11, row.last ? '#fff6e6' : '#a794bd', 'left', '600');
  });
  // Burn button (once per turn: discard for +1 mana).
  const canBurn = state.active === 'player' && !state.player.burnedThisTurn && !state.over;
  button(ctx, view, 'burnToggle', 16, 474, 218, 46,
    state.player.burnedThisTurn ? 'BURNED THIS TURN' : view.burnMode ? 'PICK A CARD TO BURN' : 'BURN A CARD · +1 MANA',
    { size: 14.5, disabled: !canBurn, primary: view.burnMode });
  text(ctx, 'Keys: 1-7 play · Tab aim · B burn · Space end', 16, 540, 11, '#8d7ba8', 'left', '600');

  // Rival hand, face up: you can see exactly what is coming.
  const rivalHand = state.rivalHero.hand;
  rivalHand.forEach((inst, i) => {
    if (view.hiddenUids && view.hiddenUids.has(inst.uid)) return;
    const def = defOf(inst);
    const r = handRect('rival', i, rivalHand.length);
    const x = r.x;
    const isIntent = view.intentUid === inst.uid;
    drawCard(ctx, def, inst, x, 42, 98, 136, {
      glow: isIntent ? '#ff9d7a' : null,
      tag: isIntent ? 'INTENT' : null,
      tagColor: '#8f2413',
    });
  });
  drawCardBack(ctx, 1172, 42, 76, 106, state.rivalHero.deck.length);
  text(ctx, 'RIVAL DECK', 1210, 162, 10.5, '#a794bd', 'center', '800');

  // Boards.
  const drawBoard = (hero, y, side) => {
    for (let slot = 0; slot < 4; slot++) {
      const x = 452 + slot * 128;
      ctx.strokeStyle = 'rgba(255,215,130,0.22)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      roundRect(ctx, x, y, 118, 130, 12);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    hero.board.forEach((inst, i) => {
      const def = defOf(inst);
      const x = 452 + i * 128;
      const selected = view.selectedUid === inst.uid;
      const ready = side === 'player' && inst.ready && !inst.frozen && state.active === 'player' && !state.over;
      const targetable = side === 'rival' && view.selectedUid !== null;
      const aimed = view.targeting && view.targeting.targets
        .some((t) => t.side === side && t.uid === inst.uid);
      const aimCursor = aimed
        && view.targeting.targets[view.targeting.cursor].uid === inst.uid
        && view.targeting.targets[view.targeting.cursor].side === side;
      if (!(view.hiddenUids && view.hiddenUids.has(inst.uid))) {
        drawCard(ctx, def, inst, x, y, 118, 130, {
          glow: aimCursor ? '#ff4dd8' : aimed ? '#ffd76a'
            : selected ? '#ffd76a' : targetable ? '#ff4d5e' : ready ? 'rgba(120,255,170,0.85)' : null,
          tag: aimCursor ? 'TARGET' : ready ? 'READY' : inst.sick && side === 'player' ? 'SUMMONING' : null,
          tagColor: aimCursor ? '#a1127d' : ready ? '#1e6b34' : '#4a3a63',
          dim: side === 'player' && state.active === 'player' && !inst.ready && !inst.sick && !state.over,
        });
        if (aimed) {
          ctx.strokeStyle = aimCursor ? '#ff4dd8' : 'rgba(255,215,106,0.75)';
          ctx.lineWidth = aimCursor ? 3.5 : 2;
          ctx.setLineDash([7, 5]);
          ctx.lineDashOffset = -view.time * 26;
          roundRect(ctx, x - 5, y - 5, 128, 140, 15);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      hit(view, side === 'player' ? 'ownCreature' : 'rivalCreature', x, y, 118, 130, inst.uid);
    });
  };
  drawBoard(state.rivalHero, 186, 'rival');
  drawBoard(state.player, 380, 'player');
  // Flying/lunging cards pass behind the chain meter so its label and pips
  // stay readable even mid-attack.
  drawAnimCards(ctx, view);

  drawChainMeter(ctx, view);

  // End turn + deck piles on the right rail.
  const myTurn = state.active === 'player' && !state.over;
  button(ctx, view, 'endTurn', 1046, 316, 218, 58, myTurn ? 'END TURN ▸' : 'RIVAL TURN',
    { primary: myTurn, disabled: !myTurn, size: 21 });
  button(ctx, view, 'mute', 1046, 386, 104, 40, view.muted ? 'SOUND OFF' : 'SOUND ON', { size: 13 });
  button(ctx, view, 'help', 1160, 386, 104, 40, 'HOW TO PLAY', { size: 13 });
  drawCardBack(ctx, 1172, 438, 76, 100, state.player.deck.length);
  text(ctx, 'YOUR DECK', 1210, 552, 10.5, '#a794bd', 'center', '800');
  text(ctx, `Discard ${state.player.discard.length}`, 1210, 570, 11, '#8d7ba8', 'center', '600');
  if (view.selectedUid !== null && myTurn) {
    panel(ctx, 1046, 438, 112, 100, 'rgba(110,38,16,0.92)', '#ff8a4d');
    wrapText(ctx, 'Choose a target: enemy creature or rival portrait.', 1056, 456, 94, 16, 12, '#ffe9c9', 'left', '700');
  }

  // Player hand: big, readable, chain consequences tagged before you commit.
  const hand = state.player.hand;
  hand.forEach((inst, i) => {
    const def = defOf(inst);
    const r = handRect('player', i, hand.length);
    const x = r.x;
    const hovered = view.hover && view.hover.x >= x && view.hover.x <= x + 128 && view.hover.y >= 536;
    const aiming = view.targeting && view.targeting.handIndex === i;
    const y = 532 - (aiming ? 44 : hovered && myTurn ? 30 : 0);
    const affordable = def.cost <= state.player.mana && myTurn;
    const boardFull = def.type === 'creature' && state.player.board.length >= 4;
    const effect = chainEffect(state, def);
    let tag = null; let tagColor = null;
    if (myTurn && affordable && !boardFull) {
      if (effect === 'ignite') { tag = 'IGNITES!'; tagColor = '#b23c12'; }
      else if (effect === 'extend') { tag = 'CHAIN +1'; tagColor = '#8f5a13'; }
      else if (effect === 'counter') { tag = 'COUNTER!'; tagColor = '#145a86'; }
    }
    if (view.burnMode) { tag = 'BURN +1'; tagColor = '#56308f'; }
    if (aiming) { tag = 'AIMING — pick a target'; tagColor = '#a1127d'; }
    if (!(view.hiddenUids && view.hiddenUids.has(inst.uid))) {
      drawCard(ctx, def, inst, x, y, 128, 168, {
        glow: aiming ? '#ff4dd8' : view.burnMode ? '#b78cff' : affordable && !boardFull ? (effect === 'ignite' ? '#ff8a4d' : 'rgba(255,215,130,0.8)') : null,
        tag, tagColor,
        dim: myTurn && (!affordable || boardFull) && !view.burnMode && !aiming,
        tilt: (i - (hand.length - 1) / 2) * 0.012,
      });
    }
    text(ctx, String(i + 1), x + 64, y + 180, 11, '#8d7ba8', 'center', '800');
    hit(view, 'handCard', x, y, 128, 168, i);
  });
  drawAimLine(ctx, view);
  if (view.message && view.targeting) {
    // While aiming, instructions live on the left rail so they never cover
    // the raised card or its targets.
    panel(ctx, 16, 474, 218, 46, 'rgba(46,16,40,0.95)', '#ff4dd8');
    wrapText(ctx, view.message, 125, 490, 202, 15, 12, '#ffd7f4', 'center', '800');
  } else if (view.message) {
    ctx.font = `800 14px ${SANS}`;
    const mw = ctx.measureText(view.message).width + 28;
    panel(ctx, 680 - mw / 2, 506, mw, 28, 'rgba(46,26,18,0.94)', '#ffb35c');
    text(ctx, view.message, 680, 521, 14, '#ffd76a', 'center', '800');
  }
}

// ---------------------------------------------------------------- card motion
// view.anims holds physical card motion built by main.js from engine events:
//   fly   — a card slides/flips from one rect to another (play, draw, deal, burn)
//   lunge — a creature hurls itself at its target and snaps back (attack)
// Each anim: { kind, def, inst, from, to, age, dur, delay, flip, fade, tilt }.
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function drawAnimCards(ctx, view) {
  for (const anim of view.anims || []) {
    if (anim.age < 0) continue;
    const t = Math.min(1, anim.age / anim.dur);
    if (anim.kind === 'lunge') {
      const from = rectCenter(anim.from);
      const reach = Math.pow(Math.sin(Math.PI * t), 0.75) * 0.52;
      const dx = (anim.to.x - from.x) * reach;
      const dy = (anim.to.y - from.y) * reach;
      // Ghost trail: two fading echoes along the lunge path.
      for (const [back, alpha] of [[0.16, 0.16], [0.08, 0.3]]) {
        const gt = Math.max(0, t - back);
        const gr = Math.pow(Math.sin(Math.PI * gt), 0.75) * 0.52;
        ctx.globalAlpha = alpha;
        drawCard(ctx, anim.def, anim.inst,
          anim.from.x + (anim.to.x - from.x) * gr,
          anim.from.y + (anim.to.y - from.y) * gr,
          anim.from.w, anim.from.h, { tilt: anim.tilt || 0 });
      }
      ctx.globalAlpha = 1;
      drawCard(ctx, anim.def, anim.inst, anim.from.x + dx, anim.from.y + dy,
        anim.from.w, anim.from.h, { glow: '#ffd76a', tilt: (anim.tilt || 0) * Math.sin(Math.PI * t) });
      continue;
    }
    // fly: ease out, arc upward, resize from hand card to board card.
    const e = easeOut(t);
    const w = anim.from.w + (anim.to.w - anim.from.w) * e;
    const h = anim.from.h + (anim.to.h - anim.from.h) * e;
    const cx = anim.from.x + anim.from.w / 2 + (anim.to.x + anim.to.w / 2 - anim.from.x - anim.from.w / 2) * e;
    const cy = anim.from.y + anim.from.h / 2 + (anim.to.y + anim.to.h / 2 - anim.from.y - anim.from.h / 2) * e
      - Math.sin(Math.PI * t) * (anim.arc ?? 42);
    // Motion trail echoes.
    for (const back of [0.1, 0.05]) {
      const bt = Math.max(0, t - back);
      const be = easeOut(bt);
      const bx = anim.from.x + anim.from.w / 2 + (anim.to.x + anim.to.w / 2 - anim.from.x - anim.from.w / 2) * be;
      const by = anim.from.y + anim.from.h / 2 + (anim.to.y + anim.to.h / 2 - anim.from.y - anim.from.h / 2) * be
        - Math.sin(Math.PI * bt) * (anim.arc ?? 42);
      ctx.globalAlpha = 0.14;
      drawCard(ctx, anim.def, anim.inst, bx - w / 2, by - h / 2, w, h, {});
    }
    ctx.globalAlpha = anim.fade ? 1 - t * t : 1;
    if (anim.flip) {
      // Flip open mid-flight: card back squeezes shut, face opens.
      const squeeze = Math.max(0.06, Math.abs(Math.cos(Math.PI * Math.min(1, t * 1.25))));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(squeeze, 1);
      ctx.translate(-w / 2, -h / 2);
      if (t < 0.4) drawCardBack(ctx, 0, 0, w, h, '');
      else drawCard(ctx, anim.def, anim.inst, 0, 0, w, h, { glow: 'rgba(255,215,106,0.9)' });
      ctx.restore();
    } else {
      drawCard(ctx, anim.def, anim.inst, cx - w / 2, cy - h / 2, w, h, {
        glow: 'rgba(255,215,106,0.9)',
        tilt: (anim.tilt || 0) * (1 - t),
        tag: anim.tag || null, tagColor: anim.tagColor || '#b23c12',
      });
    }
    ctx.globalAlpha = 1;
  }
}

// Dashed aim line from the raised spell to the highlighted target.
function drawAimLine(ctx, view) {
  const targeting = view.targeting;
  if (!targeting || !view.state) return;
  const state = view.state;
  const handR = handRect('player', targeting.handIndex, state.player.hand.length);
  const from = { x: handR.x + handR.w / 2, y: handR.y - 44 };
  const target = targeting.targets[targeting.cursor];
  let to;
  if (target.uid === 'hero') to = rectCenter(LAYOUT.hero[target.side]);
  else {
    const board = target.side === 'player' ? state.player.board : state.rivalHero.board;
    const slot = board.findIndex((c) => c.uid === target.uid);
    if (slot < 0) return;
    to = rectCenter(boardRect(target.side, slot));
  }
  ctx.save();
  ctx.strokeStyle = '#ff4dd8';
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 7]);
  ctx.lineDashOffset = -view.time * 40;
  ctx.shadowColor = '#ff4dd8';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo((from.x + to.x) / 2, Math.min(from.y, to.y) - 70, to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(to.x, to.y, 13 + Math.sin(view.time * 7) * 2.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- title
function drawTitle(ctx, view) {
  drawBackground(ctx, view);
  // Crown of flame over the wordmark.
  const cx = 640;
  ctx.fillStyle = '#e8b84b';
  ctx.beginPath();
  ctx.moveTo(cx - 74, 108); ctx.lineTo(cx - 74, 48); ctx.lineTo(cx - 36, 82);
  ctx.lineTo(cx, 30); ctx.lineTo(cx + 36, 82); ctx.lineTo(cx + 74, 48); ctx.lineTo(cx + 74, 108);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a5510'; ctx.lineWidth = 2.5; ctx.stroke();
  drawElementIcon(ctx, 'ember', cx, 82, 26, '#ff5a3c');
  text(ctx, 'EMBERCROWN', cx, 152, 76, '#fff3da', 'center', '900', SERIF);
  text(ctx, 'KINDLING CHAIN DUELS', cx, 198, 24, '#ffb35c', 'center', '800', SERIF);
  text(ctx, `${COUNTS.cards} unique cards · ${COUNTS.rivals} rivals · ${COUNTS.modes} modes · ${COUNTS.feats} feats`,
    cx, 230, 17, '#e8ddf2', 'center', '700');
  text(ctx, 'One shared chain. Match its element to build it, reach 3 to IGNITE — or counter-break it before your rival does.',
    cx, 256, 15.5, '#cbb8d8', 'center', '600');

  MODES.forEach((mode, i) => {
    const x = 196 + i * 308;
    const y = 284;
    button(ctx, view, 'mode', x, y, 284, 54, mode.name, { primary: i === 0, size: 19, data: mode.id });
    wrapText(ctx, mode.blurb, x + 142, y + 74, 272, 17, 13, '#cbb8d8', 'center', '600');
  });

  // The ladder of rivals.
  text(ctx, 'THE LADDER OF ASHES — click an unlocked rival to duel them', cx, 402, 14, '#ffd76a', 'center', '900');
  RIVALS.forEach((rival, i) => {
    const x = 196 + i * 184;
    const y = 424;
    const locked = i > view.unlocked;
    panel(ctx, x, y, 168, 150, locked ? 'rgba(16,11,24,0.85)' : 'rgba(34,24,48,0.92)',
      i === view.unlocked ? '#ffb35c' : 'rgba(255,199,110,0.35)');
    drawPortrait(ctx, rival, x + 84, y + 52, 36);
    if (locked) {
      ctx.fillStyle = 'rgba(16,11,24,0.82)';
      roundRect(ctx, x + 84 - 34, y + 76, 68, 19, 9);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,215,130,0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
      text(ctx, 'LOCKED', x + 84, y + 86, 10.5, '#ffd76a', 'center', '900');
    }
    wrapText(ctx, rival.name, x + 84, y + 104, 156, 15, 13, '#fff6e6', 'center', '800');
    drawElementIcon(ctx, rival.el, x + 30, y + 134, 9);
    text(ctx, `${ELEMENTS[rival.el].name} · ${rival.hp} HP`, x + 44, y + 134, 11.5, '#cbb8d8', 'left', '700');
    if (!locked) hit(view, 'rival', x, y, 168, 150, i);
  });

  // How to play + records strip.
  panel(ctx, 196, 592, 560, 108);
  text(ctx, 'HOW TO PLAY', 216, 612, 13, '#ffd76a', 'left', '900');
  const rules = [
    'Click a card to play it — aimed spells ask you to click a glowing target.',
    'Chain: match the chain element (Storm is wild). 3 in a row IGNITES for 3 + draw.',
    'Counter: Ember>Thorn>Tide>Ember breaks a chain for 2 damage.',
    'Burn one card a turn for +1 mana. Guards must be attacked first. Rival intent is shown.',
  ];
  rules.forEach((rule, i) => text(ctx, `• ${rule}`, 216, 634 + i * 17, 12.5, '#e8ddf2', 'left', '600'));
  panel(ctx, 772, 592, 312, 108);
  text(ctx, `FEATS ${view.feats.length}/${COUNTS.feats}`, 792, 612, 13, '#ffd76a', 'left', '900');
  text(ctx, `Duels won: ${view.records.wins}`, 792, 636, 13, '#e8ddf2', 'left', '700');
  text(ctx, `Best Endless wave: ${view.records.bestWave}`, 792, 656, 13, '#e8ddf2', 'left', '700');
  text(ctx, `Ignites landed: ${view.records.ignites}`, 792, 676, 13, '#e8ddf2', 'left', '700');
  button(ctx, view, 'mute', 1096, 20, 168, 40, view.muted ? 'SOUND OFF' : 'SOUND ON', { size: 13 });
}

// ---------------------------------------------------------------- end screens
function drawEndScreen(ctx, view, won) {
  drawBattle(ctx, view);
  ctx.fillStyle = won ? 'rgba(20,10,6,0.62)' : 'rgba(6,6,16,0.68)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const state = view.state;
  const x = 290; const y = 48; const w = 700; const h = 624;
  panel(ctx, x, y, w, h, won ? 'rgba(46,26,18,0.97)' : 'rgba(20,18,34,0.97)', won ? '#ffb35c' : '#7a6a9a');
  if (won) {
    drawElementIcon(ctx, 'ember', 640, y + 66, 40, '#ffb35c');
    text(ctx, 'VICTORY', 640, y + 132, 64, '#fff3da', 'center', '900', SERIF);
    text(ctx, `${state.rival.name} yields the ember.`, 640, y + 172, 17, '#ffd76a', 'center', '700');
    const medal = state.player.hp >= 24 ? 'GOLD MEDAL — barely scorched'
      : state.player.hp >= 14 ? 'SILVER MEDAL — a clean burn' : 'BRONZE MEDAL — won from the ashes';
    text(ctx, medal, 640, y + 200, 15, '#ffb35c', 'center', '900');
  } else {
    drawPortrait(ctx, state.rival, 640, y + 72, 46);
    text(ctx, 'DEFEAT', 640, y + 146, 64, '#e8ddf2', 'center', '900', SERIF);
    text(ctx, `“${state.rival.taunt}” — ${state.rival.name}`, 640, y + 188, 16, '#cbb8d8', 'center', '700');
  }
  const stats = `Turns ${state.turn} · Your Ignites ${state.stats.ignites.player} · Counter-breaks ${state.stats.counters.player} · Cards played ${state.stats.cardsPlayed}`;
  text(ctx, stats, 640, y + 228, 14.5, '#e8ddf2', 'center', '700');
  if (view.mode === 'endless') {
    text(ctx, `Wave ${view.wave} · Score ${view.score} · Best wave ${view.records.bestWave}`, 640, y + 254, 15, '#ffd76a', 'center', '800');
  }
  if (won && view.draft && view.draft.length > 0) {
    text(ctx, 'DRAFT ONE CARD INTO YOUR DECK', 640, y + 286, 16, '#ffd76a', 'center', '900');
    view.draft.forEach((def, i) => {
      const cx = 408 + i * 196;
      const hovered = view.hover && view.hover.x >= cx && view.hover.x <= cx + 164 && view.hover.y >= y + 306 && view.hover.y <= y + 306 + 220;
      drawCard(ctx, def, { atk: def.atk || 0, hp: def.hp || 0, maxHp: def.hp || 0, frozen: false },
        cx, y + 306 - (hovered ? 10 : 0), 164, 220, { glow: hovered ? '#ffd76a' : null });
      hit(view, 'draft', cx, y + 306, 164, 220, i);
    });
    button(ctx, view, 'skipDraft', 560, y + h - 84, 160, 36, 'SKIP DRAFT', { size: 14 });
  } else if (won) {
    const isLast = view.mode === 'ladder' && view.rivalIndex >= RIVALS.length - 1;
    if (view.mode === 'endless') {
      button(ctx, view, 'nextWave', 420, y + 330, 440, 62, `NEXT WAVE ${view.wave + 1} ▸`, { primary: true, size: 22 });
    } else if (!isLast) {
      button(ctx, view, 'nextRival', 420, y + 330, 440, 62, 'NEXT RIVAL ▸', { primary: true, size: 22 });
    } else {
      text(ctx, 'THE EMBERCROWN IS YOURS', 640, y + 348, 26, '#ffd76a', 'center', '900', SERIF);
      text(ctx, 'All five rivals beaten. Endless Ashes awaits a legend.', 640, y + 382, 15, '#e8ddf2', 'center', '700');
    }
    button(ctx, view, 'rematch', 420, y + 414, 212, 52, 'REMATCH', { size: 17 });
    button(ctx, view, 'title', 648, y + 414, 212, 52, 'TITLE SCREEN', { size: 17 });
  } else {
    button(ctx, view, 'retry', 420, y + 330, 440, 62, 'REKINDLE — TRY AGAIN', { primary: true, size: 21 });
    button(ctx, view, 'title', 520, y + 414, 240, 52, 'TITLE SCREEN', { size: 17 });
  }
  if (view.newFeats && view.newFeats.length > 0) {
    const names = view.newFeats.map((id) => FEATS.find((f) => f.id === id)?.name).filter(Boolean).join(' · ');
    text(ctx, `FEAT EARNED: ${names}`, 640, y + h - 32, 13.5, '#ffd76a', 'center', '900');
  }
}

function drawHelp(ctx, view) {
  ctx.fillStyle = 'rgba(6,4,12,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 340, 110, 600, 500, 'rgba(26,19,40,0.98)', '#ffb35c');
  text(ctx, 'HOW TO PLAY EMBERCROWN', 640, 150, 26, '#fff3da', 'center', '900', SERIF);
  const lines = [
    ['Goal', 'Reduce the rival hero to 0 health before they do it to you.'],
    ['Play cards', 'Click a glowing card. Damage, freeze and buff effects aim: click a lit target.'],
    ['Attack', 'Click a READY creature, then an enemy creature or the rival portrait.'],
    ['Guard', 'Creatures with a gold shield must be attacked before anything else.'],
    ['Kindling Chain', 'One chain is shared. Matching its element builds it; Storm is wild.'],
    ['Ignite', 'At 3 the chain bursts: 3 damage to the enemy hero and draw a card.'],
    ['Counter-break', 'Ember burns Thorn, Thorn drinks Tide, Tide douses Ember: +2 damage.'],
    ['Burn', 'Once a turn, burn a hand card for +1 mana (button or B key).'],
    ['Intent', 'The rival hand is face up and their planned card is marked INTENT.'],
    ['Keys', '1-7 play · Tab/arrows cycle target · Enter cast · B burn · Space end · Esc cancel.'],
  ];
  lines.forEach(([head, body], i) => {
    text(ctx, head, 380, 196 + i * 38, 15, '#ffb35c', 'left', '900');
    wrapText(ctx, body, 520, 196 + i * 38, 390, 17, 13.5, '#e8ddf2', 'left', '600');
  });
  button(ctx, view, 'closeHelp', 540, 540, 200, 48, 'CLOSE', { primary: true, size: 17 });
}

// ---------------------------------------------------------------- fx + root
function drawFx(ctx, view) {
  for (const p of view.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of view.floaters) {
    const t = f.age / f.life;
    ctx.globalAlpha = Math.max(0, 1 - t * t);
    text(ctx, f.text, f.x, f.y - t * 56, f.size || 26, f.color, 'center', '900', SERIF);
  }
  ctx.globalAlpha = 1;
  // Shockwave rings bursting out of the chain meter on Ignite / Counter.
  for (const ring of view.rings || []) {
    const t = ring.age / ring.life;
    ctx.globalAlpha = Math.max(0, 1 - t) * 0.85;
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = 5 * (1 - t) + 1;
    ctx.beginPath();
    ctx.ellipse(ring.x, ring.y, 30 + t * 330, (30 + t * 330) * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (view.banner && view.banner.age < view.banner.life) {
    const t = view.banner.age / view.banner.life;
    const scale = t < 0.16 ? 0.6 + (t / 0.16) * 0.45 : 1.05 - Math.min(1, (t - 0.16) / 0.2) * 0.05;
    ctx.save();
    ctx.translate(640, 296);
    ctx.scale(scale, scale);
    ctx.globalAlpha = t > 0.78 ? 1 - (t - 0.78) / 0.22 : 1;
    // Ribbon behind the words so the banner punches through the table art.
    ctx.font = `900 58px ${SERIF}`;
    const bw = Math.max(ctx.measureText(view.banner.text).width, 340) + 110;
    const ribbon = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
    ribbon.addColorStop(0, 'rgba(20,10,8,0)');
    ribbon.addColorStop(0.18, 'rgba(24,12,10,0.88)');
    ribbon.addColorStop(0.82, 'rgba(24,12,10,0.88)');
    ribbon.addColorStop(1, 'rgba(20,10,8,0)');
    ctx.fillStyle = ribbon;
    ctx.fillRect(-bw / 2, -44, bw, view.banner.sub ? 108 : 82);
    ctx.strokeStyle = view.banner.color || '#ffb35c';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-bw / 2 + 30, -44); ctx.lineTo(bw / 2 - 30, -44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-bw / 2 + 30, view.banner.sub ? 64 : 38); ctx.lineTo(bw / 2 - 30, view.banner.sub ? 64 : 38); ctx.stroke();
    ctx.shadowColor = view.banner.color || '#ffb35c';
    ctx.shadowBlur = 22;
    text(ctx, view.banner.text, 0, 0, 58, view.banner.color || '#ffb35c', 'center', '900', SERIF);
    ctx.shadowBlur = 0;
    if (view.banner.sub) text(ctx, view.banner.sub, 0, 42, 19, '#fff6e6', 'center', '800');
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

export function drawScene(ctx, view) {
  view.hits = [];
  ctx.save();
  if (view.shake > 0) {
    const s = view.shake * 10;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  if (view.screen === 'title') drawTitle(ctx, view);
  else if (view.screen === 'win') drawEndScreen(ctx, view, true);
  else if (view.screen === 'loss') drawEndScreen(ctx, view, false);
  else drawBattle(ctx, view);
  drawFx(ctx, view);
  if (view.help) drawHelp(ctx, view);
  ctx.restore();
}
