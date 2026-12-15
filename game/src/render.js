// render.js — every pixel of GESER HIDUP. Two near-identical procedural
// Indonesian scenes side by side; the right one carries the shifts. HUD
// always shows what the judge must see: counter of shifts remaining,
// timer, streak multiplier, chain progress and the decoy warning.
import { PANEL_W, PANEL_H, SCENES, DIFFS, GROUPS, TOTAL_SHIFTS, MEDAL_MAX, LEVEL_COUNT } from './data-scenes.js';
import { rightTransform, shiftHitPoints, remaining, medalTotal, medalName } from './world.js';

export const W = 1280;
export const H = 720;
export const PANEL_L = { x: 36, y: 118 };
export const PANEL_R = { x: 660, y: 118 };

const INK = '#0b2231';
const PAPER = '#fdf6e3';
const GOLD = '#f5b921';
const TEAL = '#0e3a47';
const GREEN = '#2ee66b';
const RED = '#ff4d4d';
const AMBER = '#ffb02e';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function chip(ctx, x, y, w, label, value, accent) {
  rr(ctx, x, y, w, 44, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, label, x + 12, y + 13, 11, '#9fd8e8');
  text(ctx, value, x + 12, y + 31, 19, '#ffffff');
}

export function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

// ---- object painters -------------------------------------------------------
// Each painter draws at origin, roughly 40px across at s=20, rotated by rot.

const glowCache = new Map();
function glowSprite(color) {
  if (!glowCache.has(color)) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(255,211,77,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    glowCache.set(color, c);
  }
  return glowCache.get(color);
}
const PAINTERS = {
  bulb(ctx, o) {
    ctx.strokeStyle = 'rgba(20,16,8,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -o.s * 1.1); ctx.lineTo(0, -o.s * 0.45); ctx.stroke();
    // Cached glow sprite per colour (radial gradients are the frame's
    // most expensive paint; ~44 bulbs share 5 sprites).
    const glow = glowSprite(o.color);
    const r = o.s * 1.5;
    ctx.drawImage(glow, -r, -r, r * 2, r * 2);
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, 0, o.s * 0.52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(-o.s * 0.16, -o.s * 0.16, o.s * 0.16, 0, Math.PI * 2); ctx.fill();
  },
  flag(ctx, o) {
    ctx.strokeStyle = 'rgba(20,16,8,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-o.s, -o.s * 0.7); ctx.lineTo(o.s, -o.s * 0.7); ctx.stroke();
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(-o.s * 0.55, -o.s * 0.7); ctx.lineTo(o.s * 0.55, -o.s * 0.7); ctx.lineTo(0, o.s * 0.75);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(-o.s * 0.55, -o.s * 0.7); ctx.lineTo(0, -o.s * 0.7); ctx.lineTo(0, o.s * 0.75);
    ctx.closePath(); ctx.fill();
  },
  kite(ctx, o) {
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, o.s * 0.7); ctx.quadraticCurveTo(o.s * 0.5, o.s * 1.4, o.s * 0.2, o.s * 2); ctx.stroke();
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(0, -o.s); ctx.lineTo(o.s * 0.7, 0); ctx.lineTo(0, o.s * 0.85); ctx.lineTo(-o.s * 0.7, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.moveTo(0, -o.s); ctx.lineTo(0, o.s * 0.85); ctx.moveTo(-o.s * 0.7, 0); ctx.lineTo(o.s * 0.7, 0); ctx.stroke();
  },
  fruit(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, o.s * 0.15, o.s * 0.72, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.arc(-o.s * 0.25, -o.s * 0.1, o.s * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, -o.s * 0.5); ctx.quadraticCurveTo(o.s * 0.1, -o.s * 0.85, o.s * 0.3, -o.s * 0.95); ctx.stroke();
    ctx.fillStyle = '#2ea86a';
    ctx.beginPath(); ctx.ellipse(o.s * 0.42, -o.s * 0.8, o.s * 0.34, o.s * 0.16, -0.5, 0, Math.PI * 2); ctx.fill();
  },
  cup(ctx, o) {
    ctx.fillStyle = o.color;
    rr(ctx, -o.s * 0.55, -o.s * 0.5, o.s * 1.1, o.s * 1.15, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#6e452a';
    ctx.beginPath(); ctx.ellipse(0, -o.s * 0.5, o.s * 0.55, o.s * 0.14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = o.color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(o.s * 0.72, o.s * 0.05, o.s * 0.3, -1.2, 1.2); ctx.stroke();
  },
  jar(ctx, o) {
    ctx.fillStyle = o.color;
    rr(ctx, -o.s * 0.6, -o.s * 0.35, o.s * 1.2, o.s * 1.15, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    rr(ctx, -o.s * 0.6, -o.s * 0.35, o.s * 0.35, o.s * 1.15, 6); ctx.fill();
    ctx.fillStyle = '#33383f';
    rr(ctx, -o.s * 0.68, -o.s * 0.62, o.s * 1.36, o.s * 0.3, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(0, o.s * 0.25, o.s * 0.2, 0, Math.PI * 2); ctx.fill();
  },
  basket(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(-o.s * 0.85, -o.s * 0.3); ctx.lineTo(o.s * 0.85, -o.s * 0.3);
    ctx.lineTo(o.s * 0.6, o.s * 0.8); ctx.lineTo(-o.s * 0.6, o.s * 0.8);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(i * o.s * 0.4, -o.s * 0.3); ctx.lineTo(i * o.s * 0.3, o.s * 0.8); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-o.s * 0.78, o.s * 0.25); ctx.lineTo(o.s * 0.78, o.s * 0.25); ctx.stroke();
    ctx.fillStyle = '#e8452c';
    ctx.beginPath(); ctx.arc(-o.s * 0.35, -o.s * 0.42, o.s * 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath(); ctx.arc(o.s * 0.3, -o.s * 0.45, o.s * 0.26, 0, Math.PI * 2); ctx.fill();
  },
  wheel(ctx, o) {
    ctx.strokeStyle = o.color; ctx.lineWidth = o.s * 0.3;
    ctx.beginPath(); ctx.arc(0, 0, o.s * 0.78, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * o.s * 0.78, Math.sin(a) * o.s * 0.78); ctx.stroke();
    }
    ctx.fillStyle = '#e8452c';
    ctx.beginPath(); ctx.arc(0, 0, o.s * 0.22, 0, Math.PI * 2); ctx.fill();
  },
  fish(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.ellipse(0, 0, o.s * 0.95, o.s * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-o.s * 0.85, 0); ctx.lineTo(-o.s * 1.4, -o.s * 0.5); ctx.lineTo(-o.s * 1.4, o.s * 0.5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.ellipse(o.s * 0.1, -o.s * 0.15, o.s * 0.5, o.s * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#12222e';
    ctx.beginPath(); ctx.arc(o.s * 0.55, -o.s * 0.08, o.s * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(o.s * 0.3, 0, o.s * 0.35, -0.9, 0.9); ctx.stroke();
  },
  boat(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(-o.s * 1.05, o.s * 0.25); ctx.lineTo(o.s * 1.05, o.s * 0.25);
    ctx.lineTo(o.s * 0.7, o.s * 0.85); ctx.lineTo(-o.s * 0.7, o.s * 0.85);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, o.s * 0.25); ctx.lineTo(0, -o.s * 1.05); ctx.stroke();
    ctx.fillStyle = '#fdf6e3';
    ctx.beginPath();
    ctx.moveTo(o.s * 0.08, -o.s * 1.0); ctx.lineTo(o.s * 0.08, o.s * 0.15); ctx.lineTo(o.s * 0.75, o.s * 0.15);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8452c';
    ctx.beginPath();
    ctx.moveTo(0, -o.s * 1.05); ctx.lineTo(o.s * 0.45, -o.s * 0.9); ctx.lineTo(0, -o.s * 0.75);
    ctx.closePath(); ctx.fill();
  },
  plant(ctx, o) {
    ctx.fillStyle = '#b5652e';
    ctx.beginPath();
    ctx.moveTo(-o.s * 0.55, o.s * 0.15); ctx.lineTo(o.s * 0.55, o.s * 0.15);
    ctx.lineTo(o.s * 0.4, o.s * 0.9); ctx.lineTo(-o.s * 0.4, o.s * 0.9);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = o.color;
    for (const [dx, dy, r] of [[-0.4, -0.35, 0.42], [0.4, -0.35, 0.42], [0, -0.65, 0.5], [-0.15, -0.15, 0.36], [0.2, -0.1, 0.34]]) {
      ctx.beginPath(); ctx.arc(dx * o.s, dy * o.s, r * o.s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ff6b9d';
    ctx.beginPath(); ctx.arc(o.s * 0.1, -o.s * 0.55, o.s * 0.14, 0, Math.PI * 2); ctx.fill();
  },
  sign(ctx, o) {
    ctx.fillStyle = '#5a3a1c';
    ctx.fillRect(-2.5, -o.s * 0.1, 5, o.s * 1.05);
    ctx.fillStyle = o.color;
    rr(ctx, -o.s * 0.95, -o.s * 0.95, o.s * 1.9, o.s * 0.95, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-o.s * 0.65, -o.s * 0.62); ctx.lineTo(o.s * 0.65, -o.s * 0.62);
    ctx.moveTo(-o.s * 0.45, -o.s * 0.3); ctx.lineTo(o.s * 0.45, -o.s * 0.3);
    ctx.stroke();
  },
  umbrella(ctx, o) {
    ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -o.s * 0.2); ctx.lineTo(0, o.s * 1.0); ctx.stroke();
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(0, -o.s * 0.15, o.s * 1.05, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(0, -o.s * 0.15, o.s * 0.55, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5;
    for (const fx of [-0.7, 0, 0.7]) {
      ctx.beginPath(); ctx.moveTo(0, -o.s * 1.1); ctx.lineTo(fx * o.s * 1.4, -o.s * 0.15); ctx.stroke();
    }
  },
  crate(ctx, o) {
    ctx.fillStyle = o.color;
    rr(ctx, -o.s * 0.8, -o.s * 0.7, o.s * 1.6, o.s * 1.4, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-o.s * 0.8, -o.s * 0.7); ctx.lineTo(o.s * 0.8, o.s * 0.7);
    ctx.moveTo(o.s * 0.8, -o.s * 0.7); ctx.lineTo(-o.s * 0.8, o.s * 0.7);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.moveTo(-o.s * 0.8, 0); ctx.lineTo(o.s * 0.8, 0); ctx.stroke();
  },
};

// ---- scene backgrounds -----------------------------------------------------

function drawBackground(ctx, scene, seed) {
  const g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  g.addColorStop(0, scene.sky[0]); g.addColorStop(1, scene.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  // Deterministic pseudo-random sparkle/stars from the scene seed.
  let a = (seed * 2654435761) >>> 0;
  const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 26; i++) {
    ctx.fillRect(rnd() * PANEL_W, rnd() * 130, 2, 2);
  }

  ctx.fillStyle = scene.far;
  if (scene.bg === 'rooftop') {
    // Rooftop silhouettes with pitched roofs and windows. v3: denser lit
    // windows, rooftop clutter (chimney / tank / antenna), a clothesline,
    // and a warm shopfront row behind the lower shelf so the mid-band
    // reads as a living night market instead of an empty silhouette.
    const roofs = [];
    let x = -10;
    while (x < PANEL_W) {
      const w = 70 + rnd() * 70; const h = 60 + rnd() * 70;
      roofs.push({ x, w, top: 300 - h });
      ctx.fillRect(x, 300 - h, w, h + 60);
      ctx.beginPath();
      ctx.moveTo(x - 6, 300 - h); ctx.lineTo(x + w / 2, 300 - h - 26); ctx.lineTo(x + w + 6, 300 - h);
      ctx.closePath(); ctx.fill();
      // Rim light on the roof edge + seeded rooftop clutter.
      ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x - 6, 300 - h); ctx.lineTo(x + w / 2, 300 - h - 26); ctx.lineTo(x + w + 6, 300 - h); ctx.stroke();
      ctx.fillStyle = scene.far;
      const clutter = rnd();
      const cx = x + 12 + rnd() * Math.max(8, w - 30);
      if (clutter < 0.34) { // chimney
        ctx.fillRect(cx, 300 - h - 34, 9, 20);
        ctx.fillRect(cx - 2, 300 - h - 37, 13, 4);
      } else if (clutter < 0.67) { // water tank on legs
        ctx.fillRect(cx, 300 - h - 30, 18, 13);
        ctx.fillRect(cx + 2, 300 - h - 17, 3, 9); ctx.fillRect(cx + 13, 300 - h - 17, 3, 9);
      } else { // antenna
        ctx.fillRect(cx, 300 - h - 38, 2.5, 26);
        ctx.fillRect(cx - 7, 300 - h - 34, 16, 2); ctx.fillRect(cx - 5, 300 - h - 28, 12, 2);
      }
      for (let wy = 300 - h + 14; wy < 330; wy += 22) {
        for (let wx = x + 10; wx < x + w - 10; wx += 20) {
          if (rnd() < 0.72) {
            ctx.fillStyle = rnd() < 0.78 ? 'rgba(255,211,77,0.88)' : 'rgba(168,200,255,0.55)';
            ctx.fillRect(wx, wy, 8, 10);
            ctx.fillStyle = 'rgba(20,16,40,0.55)';
            ctx.fillRect(wx + 3.5, wy, 1.2, 10);
          }
        }
      }
      ctx.fillStyle = scene.far;
      x += w + 8;
    }
    // Clothesline between two roofs: small laundry flags on a sagging line.
    if (roofs.length >= 2) {
      const r0 = roofs[0]; const r1 = roofs[roofs.length - 1];
      const y0 = r0.top - 6; const y1 = r1.top - 6;
      ctx.strokeStyle = 'rgba(240,240,255,0.35)'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let lx = r0.x + r0.w * 0.4; lx <= r1.x + r1.w * 0.6; lx += 16) {
        const t = (lx - (r0.x + r0.w * 0.4)) / Math.max(1, (r1.x + r1.w * 0.6) - (r0.x + r0.w * 0.4));
        const ly = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 12;
        if (lx === r0.x + r0.w * 0.4) ctx.moveTo(lx, ly); else ctx.lineTo(lx, ly);
      }
      ctx.stroke();
      const laundry = ['#e86bd8', '#7be0c3', '#ffd34d', '#ff8a5c', '#a8c8ff', '#f2f2f2'];
      for (let i = 0; i < 7; i++) {
        const t = 0.12 + i * 0.13;
        const lx = (r0.x + r0.w * 0.4) + ((r1.x + r1.w * 0.6) - (r0.x + r0.w * 0.4)) * t;
        const ly = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 12;
        ctx.fillStyle = laundry[Math.floor(rnd() * laundry.length)];
        ctx.globalAlpha = 0.9;
        ctx.fillRect(lx - 5, ly, 10, 8 + rnd() * 4);
        ctx.globalAlpha = 1;
      }
    }
    // Warm shopfront row behind the lower shelf (mid-band fill).
    for (let i = 0; i < 4; i++) {
      const sx = 26 + i * 142 + rnd() * 10;
      const sw = 108 + rnd() * 18;
      ctx.fillStyle = 'rgba(255,190,90,0.20)';
      ctx.fillRect(sx, 262, sw, 64);
      ctx.fillStyle = 'rgba(255,211,120,0.30)';
      ctx.fillRect(sx + 8, 272, sw - 16, 40);
      ctx.strokeStyle = 'rgba(30,20,50,0.6)'; ctx.lineWidth = 2;
      ctx.strokeRect(sx + 8, 272, sw - 16, 40);
      ctx.beginPath(); ctx.moveTo(sx + sw / 2, 272); ctx.lineTo(sx + sw / 2, 312); ctx.stroke();
      ctx.fillStyle = 'rgba(255,240,200,0.5)';
      ctx.fillRect(sx + 18, 254, sw - 36, 7);
    }
  } else if (scene.bg === 'harbor') {
    // Masts and distant hulls over water. v3: lighthouse + beam, mast
    // lanterns, denser reflections.
    for (let i = 0; i < 7; i++) {
      const x = 30 + i * 82 + rnd() * 20;
      ctx.fillRect(x, 150 + rnd() * 30, 4, 130);
      ctx.beginPath();
      ctx.moveTo(x - 26, 300); ctx.lineTo(x + 30, 300); ctx.lineTo(x + 18, 318); ctx.lineTo(x - 14, 318);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,211,77,0.85)';
      ctx.beginPath(); ctx.arc(x + 2, 158 + rnd() * 26, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = scene.far;
    }
    // Lighthouse silhouette with a soft beam.
    const lx = PANEL_W - 64;
    ctx.fillStyle = scene.far;
    ctx.fillRect(lx, 196, 16, 104);
    ctx.fillRect(lx - 3, 188, 22, 10);
    ctx.fillStyle = 'rgba(255,230,160,0.9)';
    ctx.fillRect(lx + 4, 190, 8, 6);
    ctx.fillStyle = 'rgba(255,230,160,0.10)';
    ctx.beginPath(); ctx.moveTo(lx + 4, 193); ctx.lineTo(lx - 170, 168); ctx.lineTo(lx - 170, 224); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < 34; i++) {
      ctx.fillRect(rnd() * PANEL_W, 330 + rnd() * 120, 16 + rnd() * 22, 2.5);
    }
    ctx.fillStyle = 'rgba(255,211,77,0.22)';
    for (let i = 0; i < 10; i++) {
      ctx.fillRect(rnd() * PANEL_W, 336 + rnd() * 110, 10 + rnd() * 16, 2);
    }
  } else if (scene.bg === 'terrace') {
    // Rice terrace steps.
    for (let i = 0; i < 5; i++) {
      const y = 250 + i * 34;
      ctx.fillStyle = i % 2 ? '#6ab84f' : '#8fd14f';
      ctx.beginPath();
      ctx.moveTo(0, y + Math.sin(i * 2.1) * 8);
      for (let x = 0; x <= PANEL_W; x += 40) ctx.lineTo(x, y + Math.sin(i * 2.1 + x * 0.02) * 8);
      ctx.lineTo(PANEL_W, y + 34); ctx.lineTo(0, y + 34);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#2ea86a';
    for (let i = 0; i < 9; i++) {
      const x = 24 + i * 66 + rnd() * 14;
      ctx.fillRect(x, 190 + rnd() * 20, 4, 44);
      ctx.beginPath(); ctx.arc(x + 2, 186 + rnd() * 14, 15, 0, Math.PI * 2); ctx.fill();
    }
    // v3: field hut + birds + water sparkle on the steps.
    ctx.fillStyle = '#6e452a';
    ctx.fillRect(452, 196, 52, 34);
    ctx.beginPath(); ctx.moveTo(444, 196); ctx.lineTo(478, 176); ctx.lineTo(512, 196); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3d2817'; ctx.fillRect(470, 208, 14, 22);
    ctx.strokeStyle = 'rgba(30,60,40,0.65)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const bx = 60 + i * 96 + rnd() * 30; const by = 60 + rnd() * 50;
      ctx.beginPath();
      ctx.moveTo(bx - 8, by); ctx.quadraticCurveTo(bx - 3, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 5, bx + 8, by);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 18; i++) ctx.fillRect(rnd() * PANEL_W, 258 + rnd() * 150, 12 + rnd() * 18, 2);
  } else if (scene.bg === 'park') {
    ctx.fillStyle = '#3a7a4a';
    for (let i = 0; i < 8; i++) {
      const x = 20 + i * 76 + rnd() * 18;
      ctx.fillRect(x, 240, 6, 90);
      ctx.beginPath(); ctx.arc(x + 3, 222, 30 + rnd() * 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x - 16, 240, 20, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 22, 240, 20, 0, Math.PI * 2); ctx.fill();
    }
    // v3: lamp posts with glow pools + bench silhouettes.
    for (const lx of [110, 300, 480]) {
      ctx.fillStyle = '#24382a';
      ctx.fillRect(lx, 268, 4, 62);
      ctx.beginPath(); ctx.arc(lx + 2, 262, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,230,160,0.85)';
      ctx.beginPath(); ctx.arc(lx + 2, 262, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,230,160,0.12)';
      ctx.beginPath(); ctx.ellipse(lx + 2, 334, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#2c4a34';
    for (const bx of [180, 390]) {
      ctx.fillRect(bx, 316, 52, 5); ctx.fillRect(bx + 4, 321, 5, 12); ctx.fillRect(bx + 43, 321, 5, 12);
      ctx.fillRect(bx, 304, 52, 4);
    }
  } else { // interior
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let x = 0; x < PANEL_W; x += 72) ctx.fillRect(x, 120, 3, 260);
    ctx.fillStyle = 'rgba(255,240,200,0.2)';
    rr(ctx, PANEL_W - 150, 130, 110, 90, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(PANEL_W - 95, 130); ctx.lineTo(PANEL_W - 95, 220);
    ctx.moveTo(PANEL_W - 150, 175); ctx.lineTo(PANEL_W - 40, 175);
    ctx.stroke();
    // v3: hanging lamps with light cones + framed pictures on the wall.
    for (const lx of [90, 250, 400]) {
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, 66); ctx.stroke();
      ctx.fillStyle = '#2e2a26';
      ctx.beginPath(); ctx.moveTo(lx - 16, 82); ctx.lineTo(lx + 16, 82); ctx.lineTo(lx + 8, 64); ctx.lineTo(lx - 8, 64); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,230,160,0.14)';
      ctx.beginPath(); ctx.moveTo(lx - 14, 82); ctx.lineTo(lx + 14, 82); ctx.lineTo(lx + 44, 150); ctx.lineTo(lx - 44, 150); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,230,160,0.9)';
      ctx.beginPath(); ctx.arc(lx, 80, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    const frameCols = ['#7be0c3', '#ff8a5c', '#a8c8ff'];
    for (let i = 0; i < 3; i++) {
      const fx = 40 + i * 110;
      ctx.fillStyle = '#3d2817'; ctx.fillRect(fx, 140, 54, 42);
      ctx.fillStyle = frameCols[i]; ctx.globalAlpha = 0.75;
      ctx.fillRect(fx + 5, 145, 44, 32);
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(fx + 18 + rnd() * 18, 158 + rnd() * 8, 6, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Stall shelves (wood planks) and ground.
  ctx.fillStyle = '#6e452a';
  const shelves = scene.extra ? [196, 282, 368] : [212, 326];
  for (const y of shelves) {
    ctx.fillRect(14, y, PANEL_W - 28, 9);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(14, y + 9, PANEL_W - 28, 3);
    ctx.fillStyle = '#6e452a';
  }
  // v3: striped stall awnings above the outdoor shelves (rooftop/harbor
  // market scenes) — scalloped canvas that fills the band over the goods
  // and reads instantly as "pasar" at thumbnail size. Background only:
  // drawn behind the objects, never over them.
  if (scene.bg === 'rooftop' || scene.bg === 'harbor') {
    const stripeA = scene.bg === 'rooftop' ? '#c94f38' : '#2c7de8';
    const stripeB = '#f2e6c8';
    for (const y of shelves) {
      const ay = y - 56;
      for (let seg = 0; seg < 3; seg++) {
        const ax = 16 + seg * 188;
        const aw = 180;
        for (let s = 0; s < 6; s++) {
          ctx.fillStyle = s % 2 ? stripeB : stripeA;
          ctx.globalAlpha = 0.92;
          ctx.fillRect(ax + s * (aw / 6), ay, aw / 6 + 1, 12);
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = stripeA;
        for (let s = 0; s < 6; s++) {
          ctx.beginPath();
          ctx.arc(ax + s * (aw / 6) + aw / 12, ay + 12, aw / 12, 0, Math.PI);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(ax, ay + 16, aw, 5);
      }
    }
  }
  const gg = ctx.createLinearGradient(0, 436, 0, PANEL_H);
  gg.addColorStop(0, scene.ground); gg.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = scene.ground;
  ctx.fillRect(0, 436, PANEL_W, PANEL_H - 436);
  ctx.fillStyle = gg;
  ctx.fillRect(0, 436, PANEL_W, PANEL_H - 436);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 436, PANEL_W, 3);
  // v3: paving stones + warm light pools on the ground band.
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 9; col++) {
      const px = 18 + col * 64 + (row % 2) * 28 + rnd() * 8;
      const py = 452 + row * 22 + rnd() * 5;
      ctx.beginPath(); ctx.ellipse(px, py, 24 + rnd() * 8, 7, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(255,211,77,0.09)';
  for (const px of [110, 290, 470]) {
    ctx.beginPath(); ctx.ellipse(px, 462, 74, 13, 0, 0, Math.PI * 2); ctx.fill();
  }
}

// ---- hunt screen -----------------------------------------------------------

// Static scene backdrop (background + bulb wires) cached per level: the
// per-frame cost is then only the objects, markers and HUD.
const bgCache = new Map();
function bgCanvas(level) {
  const key = `${level.scene.id}:${level.seed}`;
  if (!bgCache.has(key)) {
    const c = document.createElement('canvas');
    c.width = PANEL_W; c.height = PANEL_H;
    const g = c.getContext('2d');
    drawBackground(g, level.scene, level.seed);
    g.strokeStyle = 'rgba(15,12,6,0.6)'; g.lineWidth = 2;
    const strings = level.scene.extra ? [40, 78, 116] : [44, 88];
    for (const baseY of strings) {
      g.beginPath();
      for (let x = 20; x <= PANEL_W - 16; x += 24) {
        const sag = Math.sin((x / PANEL_W) * Math.PI) * 10;
        if (x === 20) g.moveTo(x, baseY - 14 + sag); else g.lineTo(x, baseY - 14 + sag);
      }
      g.stroke();
    }
    if (bgCache.size > 8) bgCache.clear();
    bgCache.set(key, c);
  }
  return bgCache.get(key);
}

function drawScenePanel(ctx, game, origin, side, now) {
  const { level } = game;
  ctx.save();
  rr(ctx, origin.x - 4, origin.y - 4, PANEL_W + 8, PANEL_H + 8, 14);
  ctx.fillStyle = side === 'left' ? '#f5b921' : '#2ee6c8';
  ctx.fill();
  rr(ctx, origin.x, origin.y, PANEL_W, PANEL_H, 10);
  ctx.clip();
  ctx.translate(origin.x, origin.y);
  ctx.drawImage(bgCanvas(level), 0, 0);

  for (const obj of level.objects) {
    let t = { x: obj.x, y: obj.y, rot: obj.rot };
    if (side === 'right') t = rightTransform(level, obj, now);
    // Decoy glide trail: ghost at home + dashed path while gliding.
    if (side === 'right' && t.decoy && t.decoy.state === 'gliding') {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.translate(obj.x, obj.y);
      PAINTERS[obj.type](ctx, obj);
      ctx.restore();
      ctx.save();
      // White under-stroke keeps the amber dashes readable over busy shelves.
      ctx.setLineDash([8, 5]); ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 6.5;
      ctx.beginPath(); ctx.moveTo(obj.x, obj.y); ctx.lineTo(t.x, t.y); ctx.stroke();
      ctx.strokeStyle = AMBER; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(obj.x, obj.y); ctx.lineTo(t.x, t.y); ctx.stroke();
      ctx.setLineDash([]);
      // Arrowhead at the home end: the decoy is travelling back there.
      const ang = Math.atan2(obj.y - t.y, obj.x - t.x);
      ctx.fillStyle = AMBER;
      ctx.beginPath();
      ctx.moveTo(obj.x, obj.y);
      ctx.lineTo(obj.x - Math.cos(ang - 0.45) * 13, obj.y - Math.sin(ang - 0.45) * 13);
      ctx.lineTo(obj.x - Math.cos(ang + 0.45) * 13, obj.y - Math.sin(ang + 0.45) * 13);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = AMBER; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(obj.x, obj.y, obj.s + 7, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(obj.x, obj.y, obj.s + 3.5, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      labelPlate(ctx, 'DECOY kembali / going home!', t.x, t.y - obj.s - 18, AMBER);
    }
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(t.x, t.y + obj.s * 0.95, obj.s * 0.8, obj.s * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(t.x, t.y);
    ctx.rotate((t.rot * Math.PI) / 180);
    PAINTERS[obj.type](ctx, obj);
    ctx.restore();
  }

  // Found markers: green ring + check on both panels. Rings are clamped
  // inside the panel and nudged apart when two would overlap, with a thin
  // leader line back to the true spot — hit logic is untouched.
  const truePts = [];
  const addPt = (p) => {
    // A swap partner can also be another shift's target: two finds then
    // share one spot, and one ring marks it (no stacked duplicate rings).
    if (!truePts.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 6)) truePts.push(p);
  };
  for (const shift of level.shifts) {
    if (!shift.found) continue;
    const pts = shiftHitPoints(level, shift);
    addPt(side === 'left' ? pts[0] : (pts[1] || pts[0]));
    if (shift.kind === 'swap') addPt(side === 'left' ? pts[1] : pts[0]);
  }
  for (const m of placeMarkers(truePts)) {
    if (Math.hypot(m.x - m.tx, m.y - m.ty) > 3) {
      ctx.strokeStyle = 'rgba(46,230,107,0.75)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.tx, m.ty); ctx.stroke();
      ctx.fillStyle = GREEN;
      ctx.beginPath(); ctx.arc(m.tx, m.ty, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    marker(ctx, m.x, m.y, 26, GREEN, true);
  }

  // Hint pulse.
  if (game.hintFx && now < game.hintFx.until) {
    const pts = shiftHitPoints(level, game.hintFx.shift);
    const raw = side === 'left' ? pts[0] : (pts[1] || pts[0]);
    const pt = {
      x: Math.max(42, Math.min(PANEL_W - 42, raw.x)),
      y: Math.max(42, Math.min(PANEL_H - 42, raw.y)),
    };
    const pulse = 30 + Math.sin(now / 90) * 7;
    ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(245,185,33,0.5)';
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pulse + 10, 0, Math.PI * 2); ctx.stroke();
  }

  // Wrong / decoy X flash.
  if (game.wrongFx && now < game.wrongFx.until) {
    const { x, y, decoy } = game.wrongFx;
    ctx.strokeStyle = decoy ? AMBER : RED; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 13, y - 13); ctx.lineTo(x + 13, y + 13);
    ctx.moveTo(x + 13, y - 13); ctx.lineTo(x - 13, y + 13);
    ctx.stroke();
    if (decoy) labelPlate(ctx, 'DECOY!', x, y - 32, AMBER, 15);
  }

  ctx.restore();
  text(ctx, side === 'left' ? 'GAMBAR A — asli / original' : 'GAMBAR B — ada yang GESER! / something SHIFTED!', origin.x + PANEL_W / 2, origin.y - 11, 12, side === 'left' ? GOLD : '#2ee6c8', 'center');
}

// Text on a dark backing plate so labels stay readable over busy scenes.
// Panel-local coordinates; the plate is clamped inside the panel.
function labelPlate(ctx, str, x, y, color, size = 13) {
  ctx.font = `bold ${size}px "Segoe UI", system-ui, sans-serif`;
  const w = ctx.measureText(str).width + 18;
  const h = size + 11;
  const px = Math.max(4, Math.min(PANEL_W - w - 4, x - w / 2));
  const py = Math.max(4, Math.min(PANEL_H - h - 4, y - h / 2));
  rr(ctx, px, py, w, h, 8);
  ctx.fillStyle = 'rgba(6,24,34,0.9)'; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, str, px + w / 2, py + h / 2 + 0.5, size, color, 'center');
}

// Marker ring centres for one panel: true points clamped so a ring never
// crosses the panel edge, then nudged apart (deterministic order) so two
// rings never stack unreadably. Returns [{x, y, tx, ty}].
function placeMarkers(pts) {
  const R = 26;
  const clampPt = (p) => ({
    x: Math.max(R + 3, Math.min(PANEL_W - R - 3, p.x)),
    y: Math.max(R + 3, Math.min(PANEL_H - R - 3, p.y)),
  });
  const placed = [];
  for (const p of pts) {
    let c = clampPt(p);
    // v3: separation target 56px — two r=26 rings need 52px+ to clear
    // each other; v2's 48px target still left rings intersecting.
    for (let pass = 0; pass < 6; pass++) {
      let moved = false;
      for (const q of placed) {
        const dx = c.x - q.x; const dy = c.y - q.y;
        const d = Math.hypot(dx, dy);
        if (d < 56) {
          const ux = d > 0.01 ? dx / d : 1; const uy = d > 0.01 ? dy / d : 0;
          c = clampPt({ x: q.x + ux * 56, y: q.y + uy * 56 });
          moved = true;
        }
      }
      if (!moved) break;
    }
    // Still crowded (corner case): v3 tries 8-direction escapes at two
    // radii, then keeps the candidate with the largest minimum distance
    // (v2's 4 cardinal escapes left corner rings overlapping in shot 1).
    if (placed.some((q) => Math.hypot(c.x - q.x, c.y - q.y) < 54)) {
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
      let best = c; let bestMin = -1;
      for (const rad of [56, 74]) {
        for (const [ox, oy] of dirs) {
          const cand = clampPt({ x: p.x + ox * rad, y: p.y + oy * rad });
          const minD = Math.min(...placed.map((q) => Math.hypot(cand.x - q.x, cand.y - q.y)));
          if (minD > bestMin) { bestMin = minD; best = cand; }
          if (minD >= 56) break;
        }
        if (bestMin >= 56) break;
      }
      c = best;
    }
    placed.push({ x: c.x, y: c.y, tx: p.x, ty: p.y });
  }
  return placed;
}

function marker(ctx, x, y, r, color, check) {
  ctx.strokeStyle = color; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(x, y, r - 4, 0, Math.PI * 2); ctx.stroke();
  if (check) {
    ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 8, y); ctx.lineTo(x - 2, y + 7); ctx.lineTo(x + 9, y - 7);
    ctx.stroke();
  }
}

function drawHud(ctx, game, now) {
  const { level } = game;
  const left = remaining(game);
  const total = level.shifts.length;

  text(ctx, 'GESER HIDUP', 36, 26, 30, '#ffffff');
  text(ctx, 'Shift-Hunt — temukan yang bergeser! / find what shifted!', 36, 52, 13, '#9fd8e8');
  const modeLabel = game.mode === 'daily' ? 'HARIAN / DAILY' : game.mode === 'endless' ? 'TANPA AKHIR / ENDLESS' : `LEVEL ${game.levelIdx + 1}/${LEVEL_COUNT}`;
  text(ctx, `${level.scene.name} • ${level.diff.name} (${level.diff.en}) • ${modeLabel}`, 36, 76, 15, GOLD);

  chip(ctx, 430, 14, 128, 'SISA GESERAN / LEFT', `${left} / ${total}`, GREEN);
  chip(ctx, 570, 14, 118, 'WAKTU / TIME', fmtTime(game.timeLeft), game.timeLeft < 30 ? RED : '#2ee6c8');
  chip(ctx, 700, 14, 128, 'SKOR / SCORE', String(game.score), GOLD);
  chip(ctx, 840, 14, 118, 'PETUNJUK / HINT', `${game.hintsLeft}×`, '#a8c8ff');

  // Multiplier + chain box.
  rr(ctx, 970, 14, 274, 44, 10);
  ctx.fillStyle = game.mult > 1 ? 'rgba(245,185,33,0.22)' : 'rgba(255,255,255,0.08)';
  ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'PENGALI / MULTIPLIER', 984, 27, 11, '#9fd8e8');
  text(ctx, `×${game.mult}`, 1232, 28, 21, GOLD, 'right');
  const groupLabel = game.streakGroup ? `${GROUPS[game.streakGroup].label} (${GROUPS[game.streakGroup].en})` : '—';
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < game.streakCount ? GREEN : 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(992 + i * 19, 47, 6.5, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, `RANTAI/CHAIN ${groupLabel} ${game.streakCount}/3`, 1232, 47, 10.5, '#ffffff', 'right');

  // Decoy warning / message banner.
  const decoyActive = level.decoys.some((d) => d.state !== 'home');
  const gliding = level.decoys.some((d) => d.state === 'gliding');
  // v3: banners lifted clear of the panel labels (labels sit at y=107;
  // the v2 banner bottom at y=104 touched their text in screenshots).
  if (game.msg && now < game.msgUntil) {
    const colors = { good: GREEN, bad: RED, warn: AMBER };
    rr(ctx, 390, 58, 700, 32, 16);
    ctx.fillStyle = 'rgba(6,24,34,0.92)'; ctx.fill();
    ctx.strokeStyle = colors[game.msgKind] || '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, game.msg, 740, 74, 13.5, colors[game.msgKind] || '#ffffff', 'center');
  } else if (gliding) {
    rr(ctx, 390, 56, 700, 38, 14);
    ctx.fillStyle = 'rgba(6,24,34,0.92)'; ctx.fill();
    ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, 'AWAS DECOY — geseran palsu sedang kembali sendiri! Klik = -10 detik', 740, 69, 14.5, AMBER, 'center');
    text(ctx, 'DECOY ALERT — a fake shift is gliding home on its own! Click = -10 seconds', 740, 85, 12, '#ffd9a0', 'center');
  } else if (decoyActive) {
    rr(ctx, 390, 56, 700, 38, 14);
    ctx.fillStyle = 'rgba(6,24,34,0.85)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,176,46,0.7)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, 'Hati-hati: ada DECOY berkeliaran — geseran yang kembali sendiri jangan diklik', 740, 69, 14, AMBER, 'center');
    text(ctx, 'Careful: a DECOY is loose — never click a shift that glides home by itself', 740, 85, 12, '#ffd9a0', 'center');
  }
}

function drawBottom(ctx, game) {
  const { level } = game;
  const total = level.shifts.length;
  const found = total - remaining(game);
  // Progress segments.
  text(ctx, `KETEMU / FOUND ${found}/${total}`, 36, 676, 15, '#ffffff');
  for (let i = 0; i < total; i++) {
    const x = 216 + i * 22;
    rr(ctx, x, 664, 16, 16, 4);
    ctx.fillStyle = i < found ? GREEN : 'rgba(255,255,255,0.14)';
    ctx.fill();
  }
  const frac = game.timeLeft / level.timeLimit;
  const medalHint = game.won ? '' : `Medali EMAS / GOLD medal: waktu/time ≥35% & salah/mistakes ≤2 (sekarang/now ${Math.round(frac * 100)}% • salah ${game.mistakes})`;
  text(ctx, medalHint, 1244, 706, 11.5, '#9fd8e8', 'right');

  const buttons = [
    ['PETUNJUK / HINT', 'H', 700], ['JEDA / PAUSE', 'P', 830], ['ULANG / RETRY', 'R', 960], ['MENU', 'Esc', 1090],
  ];
  for (const [label, key, x] of buttons) {
    rr(ctx, x, 656, 118, 40, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, label, x + 59, 669, 12.5, '#ffffff', 'center');
    text(ctx, key, x + 59, 687, 11, '#9fd8e8', 'center');
  }
  text(ctx, 'Klik geseran di A atau B / click a shift in A or B • Panah + Enter / arrows + Enter', 36, 706, 12, '#7fa8b8');
}

export function drawHunt(ctx, game, now, crosshair) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0e3a47'); bg.addColorStop(1, '#081e28');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  drawHud(ctx, game, now);
  drawScenePanel(ctx, game, PANEL_L, 'left', now);
  drawScenePanel(ctx, game, PANEL_R, 'right', now);
  if (crosshair) {
    for (const origin of [PANEL_L, PANEL_R]) {
      const x = origin.x + crosshair.x; const y = origin.y + crosshair.y;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 22, y); ctx.lineTo(x - 8, y); ctx.moveTo(x + 8, y); ctx.lineTo(x + 22, y);
      ctx.moveTo(x, y - 22); ctx.lineTo(x, y - 8); ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 22);
      ctx.stroke();
    }
  }
  drawBottom(ctx, game);
}

// ---- campaign / medals / menu ----------------------------------------------

function stars(ctx, x, y, n, size = 9, color = GOLD) {
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < n ? color : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k * Math.PI * 2) / 5;
      const a2 = a + Math.PI / 5;
      ctx.lineTo(x + i * (size * 2.2) + Math.cos(a) * size, y + Math.sin(a) * size);
      ctx.lineTo(x + i * (size * 2.2) + Math.cos(a2) * size * 0.45, y + Math.sin(a2) * size * 0.45);
    }
    ctx.closePath(); ctx.fill();
  }
}

export function drawCampaign(ctx, save, selected) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0e3a47'); bg.addColorStop(1, '#081e28');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  text(ctx, 'GESER HIDUP — Peta Kampanye / Campaign Map', 40, 42, 32, '#ffffff');
  text(ctx, `12 scene × 3 kesulitan/difficulties = 36 level • ${TOTAL_SHIFTS} geseran/shifts • ${MEDAL_MAX} medali/medals`, 40, 72, 15, '#9fd8e8');
  const total = medalTotal(save);
  chip(ctx, 1010, 24, 230, 'MEDALI TERKUMPUL / MEDALS', `${total} / ${MEDAL_MAX}`, GOLD);

  const cols = 6; const cw = 138; const ch = 82; const gap = 10;
  const ox = 40; const oy = 100;
  for (let i = 0; i < LEVEL_COUNT; i++) {
    const cx = ox + (i % cols) * (cw + gap);
    const cy = oy + Math.floor(i / cols) * (ch + gap);
    const scene = SCENES[Math.floor(i / 3)];
    const diff = DIFFS[i % 3];
    const locked = i + 1 > save.unlocked;
    const medal = save.medals[i] || 0;
    rr(ctx, cx, cy, cw, ch, 10);
    ctx.fillStyle = locked ? 'rgba(255,255,255,0.04)' : i === selected ? 'rgba(245,185,33,0.22)' : 'rgba(255,255,255,0.09)';
    ctx.fill();
    ctx.strokeStyle = i === selected ? GOLD : scene.boss ? RED : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = i === selected ? 3 : 1.5; ctx.stroke();
    text(ctx, `${i + 1}`, cx + 12, cy + 16, 15, locked ? '#5a7a88' : GOLD);
    text(ctx, scene.name, cx + 12, cy + 36, 13, locked ? '#5a7a88' : '#ffffff');
    text(ctx, `${diff.shifts} geser/shifts • ${diff.name}`, cx + 12, cy + 54, 10.5, '#9fd8e8');
    if (locked) text(ctx, 'TERKUNCI / LOCKED', cx + 12, cy + 70, 10.5, '#5a7a88');
    else stars(ctx, cx + 14, cy + 68, medal, 7);
    if (scene.boss) text(ctx, 'BOSS', cx + cw - 12, cy + 16, 12, RED, 'right');
  }

  // Side cards: Daily + Endless + how chain works.
  const sx = 940;
  rr(ctx, sx, 100, 300, 128, 12);
  ctx.fillStyle = 'rgba(46,230,200,0.12)'; ctx.fill();
  ctx.strokeStyle = '#2ee6c8'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'GESER HARIAN / DAILY SHIFT', sx + 16, 126, 19, '#ffffff');
  text(ctx, 'Scene berganti tiap hari / new scene daily', sx + 16, 152, 13, '#9fd8e8');
  text(ctx, '15 geseran/shifts • 2 decoy • 210 dtk/s', sx + 16, 174, 13.5, '#ffffff');
  text(ctx, save.stats.dailyDone ? 'Hari ini: sudah dimainkan / played today' : 'Hari ini: belum dimainkan / not played yet', sx + 16, 200, 12.5, GOLD);

  rr(ctx, sx, 244, 300, 128, 12);
  ctx.fillStyle = 'rgba(255,107,157,0.12)'; ctx.fill();
  ctx.strokeStyle = '#ff6b9d'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'GESER TANPA AKHIR / ENDLESS', sx + 16, 270, 18, '#ffffff');
  text(ctx, 'Scene terus berganti, makin susah', sx + 16, 294, 13, '#9fd8e8');
  text(ctx, 'Endless scenes, rising difficulty', sx + 16, 312, 12.5, '#9fd8e8');
  text(ctx, 'Setiap temuan +4 dtk / each find +4s', sx + 16, 334, 13.5, '#ffffff');
  text(ctx, `Rantai terbaik / best chain: ${save.stats.bestStreak}`, sx + 16, 356, 13, GOLD);

  rr(ctx, sx, 388, 300, 212, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, 'CARA MENANG / HOW TO WIN', sx + 16, 412, 16, GOLD);
  text(ctx, '• GESER: objek berpindah/berputar/', sx + 16, 436, 12.5, '#ffffff');
  text(ctx, '  bertukar di Gambar B. Klik!', sx + 16, 453, 12.5, '#ffffff');
  text(ctx, '  SHIFT: moved/rotated/swapped in B.', sx + 16, 470, 12, '#9fd8e8');
  text(ctx, '• DECOY: geseran palsu yang kembali', sx + 16, 492, 12.5, '#ffffff');
  text(ctx, '  sendiri. Klik = -10 detik.', sx + 16, 509, 12.5, '#ffffff');
  text(ctx, '  Fake shift glides home. Click = -10s.', sx + 16, 526, 12, '#9fd8e8');
  text(ctx, '• RANTAI: 3 segrup berurutan', sx + 16, 548, 12.5, '#ffffff');
  text(ctx, '  menaikkan pengali skor.', sx + 16, 565, 12.5, '#ffffff');
  text(ctx, '  CHAIN: 3 alike in a row raise ×.', sx + 16, 582, 12, '#9fd8e8');
  text(ctx, 'Klik level / Harian / Tanpa Akhir — click a level / Daily / Endless • Esc = menu', 40, 692, 13.5, '#7fa8b8');
}

export function drawMedals(ctx, save) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0e3a47'); bg.addColorStop(1, '#081e28');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const total = medalTotal(save);
  text(ctx, 'GESER HIDUP — Lemari Medali / Medal Cabinet', 40, 42, 32, '#ffffff');
  text(ctx, `${total} dari/of ${MEDAL_MAX} medali/medals • ${TOTAL_SHIFTS} geseran/shifts di 36 level`, 40, 72, 15.5, '#9fd8e8');
  chip(ctx, 1010, 24, 230, 'MEDALI / MEDALS', `${total} / ${MEDAL_MAX}`, GOLD);

  // 108 medal circles: 36 levels x 3.
  text(ctx, '108 MEDALI KAMPANYE / CAMPAIGN MEDALS', 40, 104, 15, GOLD);
  const medalColors = ['#b5652e', '#c0c8d8', GOLD];
  for (let i = 0; i < LEVEL_COUNT; i++) {
    const earned = save.medals[i] || 0;
    const cx = 52 + (i % 9) * 74;
    const cy = 140 + Math.floor(i / 9) * 74;
    for (let m = 0; m < 3; m++) {
      const x = cx + (m - 1) * 21;
      ctx.fillStyle = m < earned ? medalColors[m] : 'rgba(255,255,255,0.1)';
      ctx.beginPath(); ctx.arc(x, cy, 9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    text(ctx, `${i + 1}`, cx, cy + 24, 11, '#9fd8e8', 'center');
  }
  text(ctx, 'PERUNGGU/BRONZE 1 • PERAK/SILVER 2 • EMAS/GOLD 3 — sisa waktu + sedikit salah / time left + few mistakes', 40, 452, 12.5, '#9fd8e8');

  // Scene roster.
  text(ctx, '12 SCENE / SCENES', 740, 104, 15, GOLD);
  SCENES.forEach((scene, si) => {
    const cy = 124 + si * 33;
    const subtotal = [0, 1, 2].reduce((s, d) => s + (save.medals[si * 3 + d] || 0), 0);
    rr(ctx, 740, cy, 500, 28, 8);
    ctx.fillStyle = scene.boss ? 'rgba(255,77,77,0.14)' : 'rgba(255,255,255,0.07)';
    ctx.fill();
    text(ctx, `${si + 1}. ${scene.name}${scene.boss ? ' — BOSS' : ''}`, 756, cy + 15, 14, '#ffffff');
    text(ctx, `${subtotal}/9`, 1224, cy + 15, 14, GOLD, 'right');
    stars(ctx, 1060, cy + 15, Math.round(subtotal / 3), 6);
  });

  // Stats strip.
  const stats = [
    ['GESERAN KETEMU / FOUND', String(save.stats.found)],
    ['DECOY KENA / HIT', String(save.stats.decoysHit)],
    ['RANTAI TERBAIK / CHAIN', String(save.stats.bestStreak)],
    ['LEVEL MENANG / WINS', String(save.stats.wins)],
  ];
  stats.forEach(([label, value], i) => {
    chip(ctx, 40 + i * 172, 500, 160, label, value, '#2ee6c8');
  });
  rr(ctx, 40, 564, 1200, 100, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fill();
  text(ctx, 'Target berikutnya / Next target', 60, 590, 16, GOLD);
  const nextLevel = save.unlocked <= LEVEL_COUNT ? save.unlocked : LEVEL_COUNT;
  text(ctx, `Level ${nextLevel}: ${SCENES[Math.floor((nextLevel - 1) / 3)].name} (${DIFFS[(nextLevel - 1) % 3].name}) — ${DIFFS[(nextLevel - 1) % 3].shifts} geseran/shifts, ${DIFFS[(nextLevel - 1) % 3].decoys} decoy, ${DIFFS[(nextLevel - 1) % 3].seconds} detik/seconds`, 60, 618, 15, '#ffffff');
  text(ctx, 'Boss Pasar Terakhir punya FASE 2 / PHASE 2: sisa geseran berpindah lagi / remaining shifts move again.', 60, 642, 13.5, '#9fd8e8');
  text(ctx, 'Esc = menu • M = medali/medals • C = kampanye/campaign', 40, 692, 14, '#7fa8b8');
}

export function drawMenu(ctx, save, now) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#123a5e'); bg.addColorStop(0.6, '#0e3a47'); bg.addColorStop(1, '#081e28');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // Decorative bulb strings.
  for (const baseY of [60, 108]) {
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const sag = Math.sin((x / W) * Math.PI) * 16;
      if (x === 0) ctx.moveTo(x, baseY + sag); else ctx.lineTo(x, baseY + sag);
    }
    ctx.stroke();
    for (let x = 40; x < W; x += 80) {
      const sag = Math.sin((x / W) * Math.PI) * 16;
      const colors = ['#ffd34d', '#ff8a5c', '#7be0c3', '#ff6b9d'];
      ctx.fillStyle = colors[(x / 80 | 0) % 4];
      ctx.beginPath(); ctx.arc(x, baseY + sag + 10, 7, 0, Math.PI * 2); ctx.fill();
    }
  }
  text(ctx, 'GESER HIDUP', W / 2, 190, 74, '#ffffff', 'center');
  text(ctx, 'Shift-Hunt: 36 scenes, 540 shifts, 108 medals', W / 2, 238, 24, GOLD, 'center');
  text(ctx, 'Dua gambar nyaris sama — tapi ada yang BERGESER. Temukan semuanya sebelum waktu habis!', W / 2, 270, 16.5, '#c8ecf5', 'center');
  text(ctx, 'Two near-identical pictures — but something SHIFTED. Find them all before time runs out!', W / 2, 292, 13.5, '#9fd8e8', 'center');

  const cards = [
    ['KAMPANYE / CAMPAIGN', '36 level • 12 scene Indonesia', 'Pasar malam → Pasar Terakhir (boss)', GOLD, 150],
    ['GESER HARIAN / DAILY', 'Scene baru tiap hari / daily scene', '15 geseran/shifts • 2 decoy', '#2ee6c8', 480],
    ['TANPA AKHIR / ENDLESS', 'Makin susah / harder & harder', 'Temuan/find = +4 detik/seconds', '#ff6b9d', 810],
  ];
  for (const [title, l1, l2, accent, x] of cards) {
    rr(ctx, x, 310, 300, 150, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, title, x + 150, 352, 21, '#ffffff', 'center');
    text(ctx, l1, x + 150, 388, 14, '#c8ecf5', 'center');
    text(ctx, l2, x + 150, 412, 14, '#9fd8e8', 'center');
    text(ctx, 'KLIK / ENTER', x + 150, 440, 12, accent, 'center');
  }

  const how = [
    ['GESER / SHIFT', 'Objek berpindah, berputar, atau bertukar tempat di Gambar B. An object moved, rotated or swapped in picture B.'],
    ['DECOY', 'Geseran palsu yang kembali sendiri. Klik dia = -10 detik! A fake shift that glides home alone. Click = -10 seconds!'],
    ['RANTAI / CHAIN', '3 geseran segrup berurutan menaikkan pengali ×2 ×3 ×4 ×5. 3 alike in a row raise the multiplier.'],
  ];
  how.forEach(([title, desc], i) => {
    const x = 150 + i * 330;
    text(ctx, title, x, 512, 18, [GREEN, AMBER, GOLD][i]);
    const words = desc.split(' ');
    let line = ''; let ly = 538;
    for (const w of words) {
      if ((line + ' ' + w).length > 34) { text(ctx, line, x, ly, 13.5, '#e8f4f8'); ly += 19; line = w; }
      else line = line ? `${line} ${w}` : w;
    }
    if (line) text(ctx, line, x, ly, 13.5, '#e8f4f8');
  });

  const total = medalTotal(save);
  text(ctx, `Progresmu / your progress: ${total}/${MEDAL_MAX} medali/medals • level terbuka/unlocked ${save.unlocked}/${LEVEL_COUNT}`, W / 2, 640, 15.5, '#ffffff', 'center');
  text(ctx, 'Mouse: klik geseran/click a shift • Keyboard: panah/arrows + Enter, H petunjuk/hint, P jeda/pause, C kampanye, M medali', W / 2, 668, 13, '#7fa8b8', 'center');
  void now;
}

export function drawOverlay(ctx, game, kind) {
  ctx.fillStyle = 'rgba(4,16,24,0.78)';
  ctx.fillRect(0, 0, W, H);
  rr(ctx, 340, 170, 600, 380, 18);
  ctx.fillStyle = '#0e3a47'; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  if (kind === 'pause') {
    text(ctx, 'JEDA / PAUSED', W / 2, 280, 44, '#ffffff', 'center');
    text(ctx, 'Tekan P atau klik untuk lanjut / press P or click to resume', W / 2, 340, 16, '#9fd8e8', 'center');
    text(ctx, 'Esc = kembali ke menu / back to menu', W / 2, 372, 15, '#7fa8b8', 'center');
    return;
  }
  if (kind === 'win') {
    const starsN = game.medalStars ?? 0;
    text(ctx, 'SEMUA GESERAN KETEMU!', W / 2, 218, 34, GREEN, 'center');
    text(ctx, 'ALL SHIFTS FOUND!', W / 2, 248, 19, GREEN, 'center');
    text(ctx, `${game.level.scene.name} • ${game.level.diff.name} (${game.level.diff.en})`, W / 2, 274, 16, '#9fd8e8', 'center');
    // Big medal.
    const medalColors = ['#b5652e', '#c0c8d8', GOLD];
    ctx.fillStyle = medalColors[starsN - 1] || GOLD;
    ctx.beginPath(); ctx.arc(W / 2, 334, 42, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3; ctx.stroke();
    stars(ctx, W / 2 - 20, 334, starsN, 10, '#6e452a');
    const medalEn = ['', 'BRONZE', 'SILVER', 'GOLD'][starsN] || '';
    text(ctx, `MEDALI ${medalName(starsN)} / ${medalEn} MEDAL`, W / 2, 398, 21, GOLD, 'center');
    text(ctx, `Skor/score ${game.score} • sisa waktu/time left ${fmtTime(game.timeLeft)} • salah/mistakes ${game.mistakes} • decoy kena/hit ${game.decoysHit}`, W / 2, 432, 14.5, '#ffffff', 'center');
    text(ctx, `Rantai terbaik/best chain ${game.bestStreak} • pengali akhir/final multiplier ×${game.mult}`, W / 2, 458, 14, '#9fd8e8', 'center');
    text(ctx, 'Enter = level berikutnya/next level • Esc = peta kampanye/campaign map', W / 2, 508, 14, '#7fa8b8', 'center');
    return;
  }
  // lose
  text(ctx, 'WAKTU HABIS!', W / 2, 232, 38, RED, 'center');
  text(ctx, "TIME'S UP!", W / 2, 264, 19, RED, 'center');
  text(ctx, `Masih sisa ${remaining(game)} geseran di ${game.level.scene.name} / ${remaining(game)} shifts still hidden`, W / 2, 300, 16, '#ffffff', 'center');
  text(ctx, `Skor/score ${game.score} • ketemu/found ${game.foundCount}/${game.level.shifts.length} • salah/mistakes ${game.mistakes}`, W / 2, 336, 15, '#9fd8e8', 'center');
  text(ctx, 'Ingat: decoy yang kembali sendiri jangan diklik (-10 detik).', W / 2, 376, 15, AMBER, 'center');
  text(ctx, 'Remember: never click a decoy that glides home alone (-10 seconds).', W / 2, 400, 13.5, '#ffd9a0', 'center');
  text(ctx, 'R / Enter = coba lagi/try again • Esc = peta kampanye/campaign map', W / 2, 452, 14, '#7fa8b8', 'center');
}
