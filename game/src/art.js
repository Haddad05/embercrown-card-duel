// All art is drawn in code: element sigils told apart by colour AND shape, a painted
// scene inside every card, and a portrait medallion for each rival. No image files.

import { ELEMENTS } from './cards.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

// The four sigils: flame triangle, water drop, leaf, lightning bolt.
export function drawElementIcon(ctx, el, cx, cy, size, color) {
  const shape = ELEMENTS[el].shape;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color || ELEMENTS[el].color;
  ctx.beginPath();
  if (shape === 'flame') {
    ctx.moveTo(0, -size);
    ctx.bezierCurveTo(size * 0.75, -size * 0.25, size * 0.62, size * 0.55, 0, size * 0.85);
    ctx.bezierCurveTo(-size * 0.62, size * 0.55, -size * 0.75, -size * 0.25, 0, -size);
  } else if (shape === 'drop') {
    ctx.moveTo(0, -size);
    ctx.bezierCurveTo(size * 0.7, -size * 0.1, size * 0.62, size * 0.45, 0, size * 0.85);
    ctx.bezierCurveTo(-size * 0.62, size * 0.45, -size * 0.7, -size * 0.1, 0, -size);
  } else if (shape === 'leaf') {
    ctx.moveTo(-size * 0.7, size * 0.8);
    ctx.bezierCurveTo(-size * 0.75, -size * 0.5, size * 0.3, -size * 0.95, size * 0.8, -size * 0.8);
    ctx.bezierCurveTo(size * 0.75, size * 0.45, -size * 0.1, size * 0.85, -size * 0.7, size * 0.8);
  } else {
    ctx.moveTo(size * 0.35, -size);
    ctx.lineTo(-size * 0.55, size * 0.15);
    ctx.lineTo(-size * 0.02, size * 0.15);
    ctx.lineTo(-size * 0.35, size);
    ctx.lineTo(size * 0.55, -size * 0.15);
    ctx.lineTo(size * 0.02, -size * 0.15);
    ctx.closePath();
  }
  ctx.fill();
  if (shape === 'leaf') {
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = Math.max(1, size * 0.12);
    ctx.beginPath();
    ctx.moveTo(-size * 0.55, size * 0.65);
    ctx.quadraticCurveTo(0, 0, size * 0.6, -size * 0.6);
    ctx.stroke();
  }
  ctx.restore();
}

function skyGradient(ctx, x, y, w, h, el) {
  const palettes = {
    ember: ['#2a0a04', '#a83208', '#ff7a26'],
    tide: ['#041c30', '#0d5e96', '#2fc4ff'],
    thorn: ['#06240f', '#177a38', '#4fe06a'],
    storm: ['#160833', '#6a34b8', '#c09aff'],
  };
  const [a, b, c] = palettes[el];
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, a);
  grad.addColorStop(0.62, b);
  grad.addColorStop(1, c);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  // A low sun or moon with a halo, seeded by position so cards differ.
  const seed = hash(`${el}${Math.round(x)}${Math.round(y)}`);
  const sunX = x + w * (0.24 + seed * 0.5);
  const sunY = y + h * 0.3;
  const halo = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, h * 0.52);
  halo.addColorStop(0, 'rgba(255,244,205,0.95)');
  halo.addColorStop(0.35, 'rgba(255,230,170,0.4)');
  halo.addColorStop(1, 'rgba(255,230,170,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(sunX, sunY, h * 0.52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3d0';
  ctx.beginPath();
  ctx.arc(sunX, sunY, h * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 14; i++) {
    const px = x + ((hash(`${i}${el}`) * 997) % 1) * w;
    const py = y + ((hash(`${el}${i}`) * 613) % 1) * h * 0.7;
    ctx.fillRect(px, py, 1.6, 1.6);
  }
  // Ridged ground.
  ctx.fillStyle = 'rgba(10,8,14,0.55)';
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  for (let i = 0; i <= 6; i++) {
    ctx.lineTo(x + (w / 6) * i, y + h * (0.82 - (i % 2) * 0.1 - hash(`${el}ridge${i}`) * 0.05));
  }
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
}

function eye(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// A stylised creature silhouette per art family, rim-lit in its element colour.
function drawCreature(ctx, art, el, cx, cy, s) {
  const color = ELEMENTS[el].color;
  const body = '#120c1a';
  ctx.save();
  // Element aura: a saturated glow the silhouette stands against.
  const aura = ctx.createRadialGradient(cx, cy, s * 0.1, cx, cy, s * 1.5);
  aura.addColorStop(0, color + 'cc');
  aura.addColorStop(0.55, color + '55');
  aura.addColorStop(1, color + '00');
  ctx.fillStyle = aura;
  ctx.beginPath(); ctx.arc(cx, cy, s * 1.5, 0, Math.PI * 2); ctx.fill();
  // Ground shadow anchors the creature.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.92, s * 0.85, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(cx, cy);
  ctx.fillStyle = body;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.07);
  const beast = ['hound', 'fox', 'bear', 'stag'].includes(art);
  const bird = ['phoenix', 'roc', 'moth'].includes(art);
  const bulky = ['golem', 'turtle', 'treant', 'whale', 'leviathan'].includes(art);
  const serpent = art === 'serpent';
  if (beast) {
    ctx.beginPath(); ctx.ellipse(0, s * 0.18, s * 0.62, s * 0.34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(s * 0.58, -s * 0.12, s * 0.27, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Snout, ears or antlers, tail, legs.
    ctx.beginPath(); ctx.moveTo(s * 0.78, -s * 0.06); ctx.lineTo(s * 1.02, s * 0.04); ctx.lineTo(s * 0.76, s * 0.14); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    if (art === 'stag') {
      ctx.moveTo(s * 0.5, -s * 0.36); ctx.lineTo(s * 0.34, -s * 0.85); ctx.moveTo(s * 0.44, -s * 0.6); ctx.lineTo(s * 0.2, -s * 0.72);
      ctx.moveTo(s * 0.68, -s * 0.36); ctx.lineTo(s * 0.8, -s * 0.85); ctx.moveTo(s * 0.74, -s * 0.6); ctx.lineTo(s * 0.95, -s * 0.7);
    } else {
      ctx.moveTo(s * 0.44, -s * 0.32); ctx.lineTo(s * 0.4, -s * 0.62); ctx.lineTo(s * 0.58, -s * 0.38);
      ctx.moveTo(s * 0.66, -s * 0.34); ctx.lineTo(s * 0.74, -s * 0.62); ctx.lineTo(s * 0.8, -s * 0.3);
    }
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 0.58, s * 0.05); ctx.quadraticCurveTo(-s * 1.0, -s * 0.25, -s * 0.92, -s * 0.55); ctx.stroke();
    ctx.fillRect(-s * 0.48, s * 0.42, s * 0.13, s * 0.42);
    ctx.fillRect(s * 0.3, s * 0.42, s * 0.13, s * 0.42);
    eye(ctx, s * 0.64, -s * 0.16, s * 0.055, color);
  } else if (bird) {
    // Swept wings, body, crest, streaming tail feathers.
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dir * s * 0.75, -s * 0.85, dir * s * 1.05, -s * 0.55);
      ctx.quadraticCurveTo(dir * s * 0.6, -s * 0.18, dir * s * 0.72, s * 0.18);
      ctx.quadraticCurveTo(dir * s * 0.3, s * 0.05, 0, s * 0.22);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(0, s * 0.08, s * 0.24, s * 0.42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -s * 0.42, s * 0.19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.14, -s * 0.44); ctx.lineTo(s * 0.42, -s * 0.34); ctx.lineTo(s * 0.14, -s * 0.28); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.1, s * 0.45); ctx.quadraticCurveTo(-s * 0.3, s * 0.95, -s * 0.5, s * 1.0);
    ctx.moveTo(s * 0.05, s * 0.48); ctx.quadraticCurveTo(0, s * 1.0, s * 0.12, s * 1.05);
    ctx.moveTo(s * 0.16, s * 0.42); ctx.quadraticCurveTo(s * 0.38, s * 0.9, s * 0.55, s * 0.92);
    ctx.stroke();
    eye(ctx, s * 0.07, -s * 0.46, s * 0.05, color);
  } else if (bulky) {
    ctx.beginPath(); ctx.ellipse(0, s * 0.22, s * 0.78, s * 0.52, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(s * 0.62, -s * 0.18, s * 0.26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (art === 'treant') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.2, -s * 0.25); ctx.lineTo(-s * 0.55, -s * 0.9);
      ctx.moveTo(s * 0.05, -s * 0.32); ctx.lineTo(s * 0.0, -s * 1.0);
      ctx.moveTo(s * 0.3, -s * 0.28); ctx.lineTo(s * 0.62, -s * 0.85);
      ctx.stroke();
      ctx.fillStyle = color;
      [[-0.55, -0.92], [0, -1.02], [0.64, -0.87]].forEach(([lx, ly]) => {
        ctx.beginPath(); ctx.arc(s * lx, s * ly, s * 0.16, 0, Math.PI * 2); ctx.fill();
      });
    } else if (art === 'golem') {
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, -s * 0.05); ctx.lineTo(-s * 0.15, s * 0.25); ctx.lineTo(-s * 0.3, s * 0.6);
      ctx.moveTo(s * 0.2, -s * 0.2); ctx.lineTo(s * 0.42, s * 0.2);
      ctx.stroke();
    } else if (art === 'turtle') {
      ctx.strokeStyle = color;
      ctx.beginPath(); ctx.ellipse(-s * 0.08, s * 0.14, s * 0.52, s * 0.36, 0, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.6, s * 0.14); ctx.lineTo(s * 0.44, s * 0.14); ctx.stroke();
    } else {
      // Whale / leviathan: fluked tail and a fin.
      ctx.beginPath();
      ctx.moveTo(-s * 0.72, s * 0.1); ctx.lineTo(-s * 1.1, -s * 0.28); ctx.lineTo(-s * 1.02, s * 0.22); ctx.lineTo(-s * 1.12, s * 0.55);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.05, -s * 0.3); ctx.lineTo(s * 0.22, -s * 0.72); ctx.lineTo(s * 0.36, -s * 0.24); ctx.closePath(); ctx.fill();
    }
    eye(ctx, s * 0.68, -s * 0.22, s * 0.055, color);
  } else if (serpent) {
    ctx.lineWidth = s * 0.3;
    ctx.strokeStyle = body;
    ctx.beginPath();
    ctx.moveTo(-s * 0.85, s * 0.55);
    ctx.bezierCurveTo(-s * 0.3, s * 0.95, s * 0.35, s * 0.1, s * 0.3, -s * 0.35);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.4, s * 0.045);
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(-s * 0.85, s * 0.4);
    ctx.bezierCurveTo(-s * 0.3, s * 0.8, s * 0.5, s * 0.0, s * 0.45, -s * 0.4);
    ctx.stroke();
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(s * 0.42, -s * 0.52, s * 0.3, s * 0.2, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.66, -s * 0.6); ctx.lineTo(s * 0.95, -s * 0.72); ctx.moveTo(s * 0.66, -s * 0.52); ctx.lineTo(s * 0.92, -s * 0.42); ctx.stroke();
    eye(ctx, s * 0.5, -s * 0.58, s * 0.055, color);
  } else if (art === 'seedling') {
    ctx.strokeStyle = color;
    ctx.lineWidth = s * 0.09;
    ctx.beginPath(); ctx.moveTo(0, s * 0.8); ctx.quadraticCurveTo(s * 0.05, s * 0.2, 0, -s * 0.25); ctx.stroke();
    ctx.fillStyle = color;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.2);
      ctx.quadraticCurveTo(dir * s * 0.75, -s * 0.75, dir * s * 0.85, -s * 0.15);
      ctx.quadraticCurveTo(dir * s * 0.4, s * 0.05, 0, -s * 0.2);
      ctx.fill();
    }
    eye(ctx, -s * 0.12, s * 0.28, s * 0.06, '#ffffff');
    eye(ctx, s * 0.16, s * 0.28, s * 0.06, '#ffffff');
  } else {
    // Humanoid: hooded robe, head, shoulders, a held sigil of their element.
    ctx.beginPath();
    ctx.moveTo(-s * 0.52, s * 0.95);
    ctx.quadraticCurveTo(-s * 0.42, -s * 0.1, -s * 0.2, -s * 0.34);
    ctx.lineTo(s * 0.2, -s * 0.34);
    ctx.quadraticCurveTo(s * 0.42, -s * 0.1, s * 0.52, s * 0.95);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -s * 0.52, s * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (art === 'knight' || art === 'warden') {
      ctx.beginPath(); ctx.moveTo(0, -s * 0.82); ctx.quadraticCurveTo(s * 0.45, -s * 1.0, s * 0.62, -s * 0.62);
      ctx.quadraticCurveTo(s * 0.3, -s * 0.72, 0, -s * 0.66); ctx.closePath();
      ctx.fillStyle = color; ctx.fill();
    } else if (art === 'jester') {
      ctx.fillStyle = color;
      for (const dir of [-1, 0, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * s * 0.2, -s * 0.72);
        ctx.quadraticCurveTo(dir * s * 0.55, -s * 1.05, dir * s * 0.62, -s * 0.72);
        ctx.quadraticCurveTo(dir * s * 0.3, -s * 0.6, dir * s * 0.2, -s * 0.72);
        ctx.fill();
        eye(ctx, dir * s * 0.62, -s * 0.68, s * 0.07, '#ffd76a');
      }
    } else if (art === 'imp' || art === 'sprite' || art === 'pixie') {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * s * 0.25, -s * 0.15);
        ctx.quadraticCurveTo(dir * s * 0.95, -s * 0.75, dir * s * 0.9, -s * 0.05);
        ctx.quadraticCurveTo(dir * s * 0.5, s * 0.1, dir * s * 0.25, -s * 0.15);
        ctx.fill();
      }
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(-s * 0.18, -s * 0.74); ctx.lineTo(-s * 0.34, -s * 1.02); ctx.lineTo(-s * 0.02, -s * 0.8);
      ctx.moveTo(s * 0.18, -s * 0.74); ctx.lineTo(s * 0.34, -s * 1.02); ctx.lineTo(s * 0.02, -s * 0.8);
      ctx.fill();
    }
    eye(ctx, -s * 0.11, -s * 0.54, s * 0.05, color);
    eye(ctx, s * 0.11, -s * 0.54, s * 0.05, color);
    drawElementIcon(ctx, el, s * 0.52, s * 0.28, s * 0.3, color);
  }
  ctx.restore();
}

// The painted window inside a card. Spells get a giant sigil over their element sky.
export function drawCardArt(ctx, def, x, y, w, h) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 7);
  ctx.clip();
  skyGradient(ctx, x, y, w, h, def.el);
  if (def.type === 'spell') {
    const aura = ctx.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, h * 0.62);
    aura.addColorStop(0, ELEMENTS[def.el].color + 'dd');
    aura.addColorStop(0.6, ELEMENTS[def.el].color + '44');
    aura.addColorStop(1, ELEMENTS[def.el].color + '00');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, h * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,230,0.85)';
    ctx.lineWidth = Math.max(1.6, h * 0.03);
    ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, h * 0.46, 0, Math.PI * 2); ctx.stroke();
    drawElementIcon(ctx, def.el, x + w / 2, y + h / 2, h * 0.4, '#ffffff');
    drawElementIcon(ctx, def.el, x + w * 0.18, y + h * 0.72, h * 0.13, 'rgba(255,255,255,0.75)');
    drawElementIcon(ctx, def.el, x + w * 0.84, y + h * 0.3, h * 0.1, 'rgba(255,255,255,0.6)');
  } else {
    drawCreature(ctx, def.art, def.el, x + w / 2, y + h * 0.48, h * 0.54);
  }
  const shade = ctx.createLinearGradient(x, y, x, y + h);
  shade.addColorStop(0, 'rgba(255,255,255,0.14)');
  shade.addColorStop(0.4, 'rgba(255,255,255,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = shade;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 7);
  ctx.stroke();
}

// A rival's portrait medallion: robe, face, hair and their crown of office.
export function drawPortrait(ctx, rival, cx, cy, r) {
  const p = rival.portrait;
  const el = rival.el;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  skyGradient(ctx, cx - r, cy - r, r * 2, r * 2, el);
  // Robe and shoulders.
  ctx.fillStyle = p.robe;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.95, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.7, cy + r * 0.28, cx - r * 0.3, cy + r * 0.18);
  ctx.lineTo(cx + r * 0.3, cy + r * 0.18);
  ctx.quadraticCurveTo(cx + r * 0.7, cy + r * 0.28, cx + r * 0.95, cy + r);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = ELEMENTS[el].color;
  ctx.lineWidth = r * 0.05;
  ctx.beginPath(); ctx.moveTo(cx - r * 0.3, cy + r * 0.18); ctx.lineTo(cx, cy + r * 0.62); ctx.lineTo(cx + r * 0.3, cy + r * 0.18); ctx.stroke();
  // Face and hair.
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.12, r * 0.34, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.hair;
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.4, r * 0.4, r * 0.3, 0, Math.PI * 0.95, Math.PI * 2.05);
  ctx.quadraticCurveTo(cx + r * 0.52, cy + r * 0.25, cx + r * 0.34, cy + r * 0.3);
  ctx.quadraticCurveTo(cx + r * 0.36, cy - r * 0.2, cx, cy - r * 0.34);
  ctx.quadraticCurveTo(cx - r * 0.36, cy - r * 0.2, cx - r * 0.34, cy + r * 0.3);
  ctx.quadraticCurveTo(cx - r * 0.52, cy + r * 0.25, cx - r * 0.4, cy - r * 0.4);
  ctx.fill();
  // Eyes, brows, mouth.
  ctx.fillStyle = '#241a20';
  eye(ctx, cx - r * 0.14, cy - r * 0.14, r * 0.045, '#241a20');
  eye(ctx, cx + r * 0.14, cy - r * 0.14, r * 0.045, '#241a20');
  ctx.strokeStyle = '#241a20';
  ctx.lineWidth = r * 0.04;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.22, cy - r * 0.26); ctx.lineTo(cx - r * 0.06, cy - r * 0.22);
  ctx.moveTo(cx + r * 0.22, cy - r * 0.26); ctx.lineTo(cx + r * 0.06, cy - r * 0.22);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.1, r * 0.11, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  // Crown of office.
  if (p.crown === 'crown') {
    ctx.fillStyle = '#e8b84b';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.36, cy - r * 0.52);
    ctx.lineTo(cx - r * 0.36, cy - r * 0.86); ctx.lineTo(cx - r * 0.18, cy - r * 0.62);
    ctx.lineTo(cx, cy - r * 0.95); ctx.lineTo(cx + r * 0.18, cy - r * 0.62);
    ctx.lineTo(cx + r * 0.36, cy - r * 0.86); ctx.lineTo(cx + r * 0.36, cy - r * 0.52);
    ctx.closePath(); ctx.fill();
    drawElementIcon(ctx, 'ember', cx, cy - r * 0.62, r * 0.13, '#ff5a3c');
  } else if (p.crown === 'antler') {
    ctx.strokeStyle = '#d8c9a3';
    ctx.lineWidth = r * 0.07;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * r * 0.24, cy - r * 0.5);
      ctx.quadraticCurveTo(cx + dir * r * 0.62, cy - r * 0.85, cx + dir * r * 0.55, cy - r * 1.0);
      ctx.moveTo(cx + dir * r * 0.42, cy - r * 0.72); ctx.lineTo(cx + dir * r * 0.72, cy - r * 0.78);
      ctx.stroke();
    }
  } else {
    drawElementIcon(ctx, el, cx, cy - r * 0.68, r * 0.24);
  }
  ctx.restore();
  ctx.strokeStyle = ELEMENTS[el].color;
  ctx.lineWidth = Math.max(2, r * 0.07);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,215,130,0.85)';
  ctx.lineWidth = Math.max(1, r * 0.03);
  ctx.beginPath(); ctx.arc(cx, cy, r * 1.07, 0, Math.PI * 2); ctx.stroke();
}

// The player's own medallion: a hooded kindler with a held flame.
export function drawPlayerPortrait(ctx, cx, cy, r) {
  drawPortrait(ctx, {
    el: 'ember',
    portrait: { skin: '#eebd93', hair: '#4a2c1a', crown: 'flame', robe: '#5c2e14' },
  }, cx, cy, r);
}
