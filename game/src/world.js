// world.js — GESER HIDUP's rules. A level is a procedural Indonesian scene
// of ~65 objects. The right panel is the same scene with SHIFTS applied:
// objects moved, rotated or swapped. Some shifts are DECOYS: they glide
// back on their own after a few seconds, and clicking one costs 10 seconds.
// Finding 3 shifts of one chain group in a row raises the streak
// multiplier. Pure logic, no DOM — the autotest plays this directly.
import { makeRng, rngInt, rngPick, rngShuffle, seedFromString } from './random.js';
import {
  PANEL_W, PANEL_H, TYPE_GROUP, TYPE_COLORS, DIFFS, SCENES, GROUPS,
  LEVEL_COUNT, MEDAL_MAX, levelScene, levelDiff, levelSeed,
} from './data-scenes.js';

export const DECOY_REVERT_MS = 3000;   // decoy stays shifted this long
export const DECOY_GLIDE_MS = 550;     // then glides home
export const WRONG_PENALTY = 5;        // seconds
export const DECOY_PENALTY = 10;       // seconds
export const BASE_SCORE = 100;
export const MAX_MULT = 5;

// ---- scene generation ----------------------------------------------------
// Objects live in panel-local coordinates (584x520). Zones: two bulb
// strings, a flag string, two stall shelves, a mid row, a ground row.
// The boss scene adds a third string and shelf for density.
function buildObjects(scene, rng) {
  const objects = [];
  let id = 0;
  const add = (type, x, y, s, layer) => {
    objects.push({
      id: id++, type, x, y, s,
      color: rngPick(rng, TYPE_COLORS[type]),
      rot: rngInt(rng, -8, 8),
      group: TYPE_GROUP[type], layer,
      wobble: rng() * Math.PI * 2,
    });
  };

  const strings = scene.extra ? [40, 78, 116] : [44, 88];
  for (const baseY of strings) {
    for (let x = 48; x <= PANEL_W - 44; x += 50) {
      const sag = Math.sin((x / PANEL_W) * Math.PI) * 10;
      add('bulb', x + rngInt(rng, -4, 4), baseY + sag + rngInt(rng, -3, 3), rngInt(rng, 13, 17), 3);
    }
  }
  for (let x = 58; x <= PANEL_W - 50; x += 58) {
    const sag = Math.sin((x / PANEL_W) * Math.PI) * 8;
    add(rng() < 0.72 ? 'flag' : 'kite', x + rngInt(rng, -5, 5), 66 + sag + rngInt(rng, -4, 4), rngInt(rng, 16, 22), 3);
  }

  const shelves = scene.extra ? [196, 282, 368] : [212, 326];
  for (const shelfY of shelves) {
    for (let x = 44; x <= PANEL_W - 40; x += 54) {
      const type = rngPick(rng, scene.shelf);
      add(type, x + rngInt(rng, -6, 6), shelfY - rngInt(rng, 14, 22), rngInt(rng, 17, 24), 2);
    }
  }

  for (let x = 52; x <= PANEL_W - 46; x += 88) {
    const type = rngPick(rng, ['umbrella', 'sign', 'plant', 'kite']);
    add(type, x + rngInt(rng, -8, 8), rngInt(rng, 396, 424), rngInt(rng, 20, 27), 2);
  }

  for (let x = 42; x <= PANEL_W - 38; x += 62) {
    const type = rngPick(rng, scene.groundTypes);
    add(type, x + rngInt(rng, -7, 7), rngInt(rng, 462, 492), rngInt(rng, 20, 28), 1);
  }

  return objects.sort((a, b) => a.layer - b.layer || a.y - b.y);
}

// Choose shift targets so at least two chain groups carry >=3 shifts —
// the chain mechanic must be reachable in every level.
function chooseShifts(objects, diff, rng) {
  const byGroup = new Map();
  for (const o of objects) {
    if (!byGroup.has(o.group)) byGroup.set(o.group, []);
    byGroup.get(o.group).push(o);
  }
  const groups = rngShuffle(rng, [...byGroup.keys()].filter((g) => byGroup.get(g).length >= 3));
  const chosen = [];
  const used = new Set();
  for (const g of groups.slice(0, 2)) {
    for (const o of rngShuffle(rng, byGroup.get(g)).slice(0, 3)) {
      chosen.push(o); used.add(o.id);
    }
  }
  const rest = rngShuffle(rng, objects.filter((o) => !used.has(o.id)));
  for (const o of rest) {
    if (chosen.length >= diff.shifts) break;
    chosen.push(o); used.add(o.id);
  }
  return rngShuffle(rng, chosen.slice(0, diff.shifts));
}

// Every shift must read fairly in a screenshot: after panel clamping, a
// move/decoy displacement below MIN_SHIFT_PX is pushed back out along its
// own direction (flipping axis at corners) so no difference hides under
// ~14 panel px. Kinds, counts and scoring are untouched.
export const MIN_SHIFT_PX = 14;
function ensureMinShift(obj, dx, dy) {
  const clamp = (x, y) => [
    Math.max(16 - obj.x, Math.min(PANEL_W - 16 - obj.x, x)),
    Math.max(14 - obj.y, Math.min(PANEL_H - 14 - obj.y, y)),
  ];
  [dx, dy] = clamp(dx, dy);
  if (Math.hypot(dx, dy) >= MIN_SHIFT_PX) return [dx, dy];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len || 1; const uy = dy / len;
  [dx, dy] = clamp(Math.round(ux * MIN_SHIFT_PX), Math.round(uy * MIN_SHIFT_PX));
  if (Math.hypot(dx, dy) < MIN_SHIFT_PX) [dx, dy] = clamp(-Math.round(ux * MIN_SHIFT_PX), dy);
  if (Math.hypot(dx, dy) < MIN_SHIFT_PX) [dx, dy] = clamp(dx, -Math.round(uy * MIN_SHIFT_PX) || MIN_SHIFT_PX);
  // Integer rounding can land a hair under the floor; nudge the dominant
  // axis out by 1px steps until the floor is truly met.
  for (let i = 0; i < 4 && Math.hypot(dx, dy) < MIN_SHIFT_PX; i++) {
    if (Math.abs(dx) >= Math.abs(dy)) [dx, dy] = clamp(dx + Math.sign(dx || 1), dy);
    else [dx, dy] = clamp(dx, dy + Math.sign(dy || 1));
  }
  return [dx, dy];
}

function makeShift(obj, objects, diff, rng, usedSwap) {
  const roll = rng();
  if (roll < 0.22) {
    const partners = objects.filter((o) => o.type === obj.type && o.id !== obj.id && !usedSwap.has(o.id) && o.color !== obj.color);
    if (partners.length) {
      const partner = rngPick(rng, partners);
      usedSwap.add(obj.id); usedSwap.add(partner.id);
      return { objId: obj.id, kind: 'swap', swapId: partner.id, dx: 0, dy: 0, drot: 0, found: false, group: obj.group };
    }
  }
  if (roll < 0.45) {
    const dir = rng() < 0.5 ? -1 : 1;
    return { objId: obj.id, kind: 'rotate', dx: 0, dy: 0, drot: dir * rngInt(rng, diff.rot[0], diff.rot[1]), found: false, group: obj.group };
  }
  const ang = rng() * Math.PI * 2;
  const dist = rngInt(rng, diff.move[0], diff.move[1]);
  const [dx, dy] = ensureMinShift(obj, Math.round(Math.cos(ang) * dist), Math.round(Math.sin(ang) * dist * 0.7));
  return { objId: obj.id, kind: 'move', dx, dy, drot: 0, found: false, group: obj.group };
}

export function makeLevel(sceneIdx, diffIdx, seed) {
  const scene = SCENES[sceneIdx];
  const diff = DIFFS[diffIdx];
  const rng = makeRng(seed);
  const objects = buildObjects(scene, rng);
  const targets = chooseShifts(objects, diff, rng);
  const usedSwap = new Set();
  const shifts = targets.map((o, i) => ({ idx: i, ...makeShift(o, objects, diff, rng, usedSwap) }));
  const shiftedIds = new Set();
  for (const s of shifts) { shiftedIds.add(s.objId); if (s.swapId != null) shiftedIds.add(s.swapId); }

  const decoyPool = rngShuffle(rng, objects.filter((o) => !shiftedIds.has(o.id) && o.layer >= 2));
  const decoys = decoyPool.slice(0, diff.decoys).map((o, i) => {
    const ang = rng() * Math.PI * 2;
    const dist = rngInt(rng, diff.move[0], diff.move[1]);
    const [dx, dy] = ensureMinShift(o, Math.round(Math.cos(ang) * dist), Math.round(Math.sin(ang) * dist * 0.7));
    return {
      idx: i, objId: o.id, dx, dy,
      bornAt: 0, state: 'shifted', // shifted -> gliding -> home
    };
  });

  return {
    sceneIdx, diffIdx, scene, diff, seed,
    objects, shifts, decoys,
    timeLimit: diff.seconds, hints: diff.hints,
    boss: !!scene.boss,
  };
}

export function campaignLevel(levelIdx) {
  return makeLevel(Math.floor(levelIdx / DIFFS.length), levelIdx % DIFFS.length, levelSeed(levelIdx));
}

// Effective right-panel transform of an object at time `now` (ms).
export function rightTransform(level, obj, now) {
  let { x, y, rot } = obj;
  const shift = level.shifts.find((s) => s.objId === obj.id || s.swapId === obj.id);
  if (shift) {
    if (shift.kind === 'move' && shift.objId === obj.id) { x += shift.dx; y += shift.dy; }
    if (shift.kind === 'rotate' && shift.objId === obj.id) { rot += shift.drot; }
    if (shift.kind === 'swap') {
      const partner = level.objects.find((o) => o.id === (shift.objId === obj.id ? shift.swapId : shift.objId));
      if (partner) { x = partner.x; y = partner.y; }
    }
    return { x, y, rot, shift };
  }
  const decoy = level.decoys.find((d) => d.objId === obj.id);
  if (decoy && decoy.state !== 'home') {
    let t = 1;
    if (decoy.state === 'gliding') {
      t = Math.max(0, 1 - (now - decoy.glideAt) / DECOY_GLIDE_MS);
    }
    return { x: x + decoy.dx * t, y: y + decoy.dy * t, rot, decoy, decoyT: t };
  }
  return { x, y, rot };
}

// Hit points of a shift in panel-local coordinates (both panels share them:
// left = original spots, right = shifted spots; a click on either counts).
export function shiftHitPoints(level, shift) {
  const obj = level.objects.find((o) => o.id === shift.objId);
  const pts = [{ x: obj.x, y: obj.y }];
  if (shift.kind === 'move') pts.push({ x: obj.x + shift.dx, y: obj.y + shift.dy });
  if (shift.kind === 'swap') {
    const partner = level.objects.find((o) => o.id === shift.swapId);
    if (partner) pts.push({ x: partner.x, y: partner.y });
  }
  return pts;
}

// ---- game state ------------------------------------------------------------

export function newGame(level, mode = 'campaign', levelIdx = -1) {
  return {
    level, mode, levelIdx,
    score: 0, mult: 1, streakGroup: null, streakCount: 0, bestStreak: 0,
    timeLeft: level.timeLimit, hintsLeft: level.hints,
    mistakes: 0, decoysHit: 0, foundCount: 0,
    over: false, won: false, phase: 1, phase2Done: false,
    msg: '', msgKind: '', msgUntil: 0,
    hintFx: null, wrongFx: null, findFx: [],
    elapsed: 0,
  };
}

export function remaining(game) {
  return game.level.shifts.filter((s) => !s.found).length;
}

function setMsg(game, text, kind, now) {
  game.msg = text; game.msgKind = kind; game.msgUntil = now + 2600;
}

function breakStreak(game) {
  game.mult = 1; game.streakGroup = null; game.streakCount = 0;
}

export function clickAt(game, lx, ly, now) {
  if (game.over) return { kind: 'none' };
  const { level } = game;
  const tol = level.diff.tol;

  // Decoy first: it sits on top of the scene's attention.
  for (const decoy of level.decoys) {
    if (decoy.state === 'home') continue;
    const obj = level.objects.find((o) => o.id === decoy.objId);
    const t = rightTransform(level, obj, now);
    const nearShifted = Math.hypot(lx - t.x, ly - t.y) <= tol;
    const nearHome = Math.hypot(lx - obj.x, ly - obj.y) <= tol;
    if (nearShifted || nearHome) {
      decoy.state = 'home';
      game.decoysHit++;
      game.mistakes++;
      game.timeLeft = Math.max(0, game.timeLeft - DECOY_PENALTY);
      breakStreak(game);
      game.wrongFx = { x: lx, y: ly, until: now + 600, decoy: true };
      setMsg(game, 'DECOY! Geseran palsu / fake shift — -10 detik/s, rantai putus / chain broken', 'bad', now);
      return { kind: 'decoy', decoy };
    }
  }

  let best = null; let bestDist = Infinity;
  for (const shift of level.shifts) {
    if (shift.found) continue;
    for (const p of shiftHitPoints(level, shift)) {
      const d = Math.hypot(lx - p.x, ly - p.y);
      if (d < bestDist) { bestDist = d; best = shift; }
    }
  }
  if (best && bestDist <= tol) {
    best.found = true;
    game.foundCount++;
    if (game.streakGroup === best.group) game.streakCount++;
    else { game.streakGroup = best.group; game.streakCount = 1; }
    game.bestStreak = Math.max(game.bestStreak, game.streakCount);
    let chained = false;
    if (game.streakCount >= 3) {
      game.mult = Math.min(MAX_MULT, game.mult + 1);
      game.streakCount = 0;
      chained = true;
    }
    const gained = BASE_SCORE * game.mult;
    game.score += gained;
    if (game.mode === 'endless') game.timeLeft += 4;
    game.findFx.push({ shift: best, until: now + 700 });
    setMsg(game, chained
      ? `RANTAI / CHAIN ${best.group} 3/3 — pengali naik / multiplier up ×${game.mult}! +${gained}`
      : `GESER ketemu / shift found! +${gained} (rantai / chain ${best.group} ${game.streakCount}/3)`, 'good', now);
    maybePhase2(game, now);
    if (remaining(game) === 0) {
      game.over = true; game.won = true;
      game.score += Math.round(game.timeLeft) * 10;
    }
    return { kind: 'found', shift: best, gained, chained };
  }

  game.mistakes++;
  game.timeLeft = Math.max(0, game.timeLeft - WRONG_PENALTY);
  breakStreak(game);
  game.wrongFx = { x: lx, y: ly, until: now + 600, decoy: false };
  setMsg(game, 'Bukan geseran / not a shift — -5 detik/s, rantai putus / chain broken', 'bad', now);
  return { kind: 'wrong' };
}

// Boss FASE 2: at 10 finds the remaining shifts GESER LAGI (re-shift) and
// fresh decoys appear. Timer +30s so the phase is hard, not impossible.
function maybePhase2(game, now) {
  if (!game.level.boss || game.phase2Done || game.foundCount < 10) return;
  game.phase2Done = true;
  game.phase = 2;
  const rng = makeRng(game.level.seed ^ 0x5eed);
  for (const shift of game.level.shifts) {
    if (shift.found) continue;
    const obj = game.level.objects.find((o) => o.id === shift.objId);
    const fresh = makeShift(obj, game.level.objects, game.level.diff, rng, new Set());
    Object.assign(shift, fresh, { found: false });
  }
  const shiftedIds = new Set(game.level.shifts.map((s) => s.objId));
  const pool = rngShuffle(rng, game.level.objects.filter((o) => !shiftedIds.has(o.id) && o.layer >= 2));
  for (const o of pool.slice(0, 2)) {
    const [dx, dy] = ensureMinShift(o, rngInt(rng, -30, 30) || 18, rngInt(rng, -18, 18));
    game.level.decoys.push({
      idx: game.level.decoys.length, objId: o.id, dx, dy,
      bornAt: now, state: 'shifted',
    });
  }
  game.timeLeft += 30;
  setMsg(game, 'FASE 2 / PHASE 2 — GESER LAGI! Sisa geseran berpindah (+30 dtk) / shifts moved again (+30s)', 'warn', now);
}

export function useHint(game, now) {
  if (game.over || game.hintsLeft <= 0) return null;
  const open = game.level.shifts.filter((s) => !s.found);
  if (!open.length) return null;
  game.hintsLeft--;
  const rng = makeRng((game.level.seed ^ (game.foundCount * 131 + game.hintsLeft * 17)) >>> 0);
  const shift = open[Math.floor(rng() * open.length)];
  game.hintFx = { shift, until: now + 1400 };
  setMsg(game, `Petunjuk / hint: cari geseran ${shift.group} (${GROUPS[shift.group].en}) yang berdenyut / find the pulsing shift`, 'warn', now);
  return shift;
}

export function tick(game, dtSec, now) {
  if (game.over) return;
  game.elapsed += dtSec;
  game.timeLeft -= dtSec;
  for (const decoy of game.level.decoys) {
    if (decoy.state === 'shifted' && now - decoy.bornAt >= DECOY_REVERT_MS) {
      decoy.state = 'gliding'; decoy.glideAt = now;
      setMsg(game, 'Decoy kembali sendiri / going home — untung tidak diklik / good, not clicked!', 'warn', now);
    } else if (decoy.state === 'gliding' && now - decoy.glideAt >= DECOY_GLIDE_MS) {
      decoy.state = 'home';
    }
  }
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    game.over = true; game.won = false;
  }
}

// Medal stars 0..3 from time left and mistakes.
export function medalFor(game) {
  if (!game.won) return 0;
  const frac = game.timeLeft / game.level.timeLimit;
  if (frac >= 0.35 && game.mistakes <= 2) return 3;
  if (frac >= 0.15 && game.mistakes <= 5) return 2;
  return 1;
}

export function medalName(stars) {
  return ['', 'PERUNGGU', 'PERAK', 'EMAS'][stars] || '';
}

// ---- save ------------------------------------------------------------------

export function freshSave() {
  return {
    medals: {}, best: {}, unlocked: 1,
    stats: { found: 0, decoysHit: 0, bestStreak: 0, wins: 0, dailyDone: '' },
  };
}

export function medalTotal(save) {
  return Object.values(save.medals).reduce((s, v) => s + v, 0);
}

export function applyWin(save, levelIdx, stars, score, game) {
  if (levelIdx >= 0) {
    save.medals[levelIdx] = Math.max(save.medals[levelIdx] || 0, stars);
    save.best[levelIdx] = Math.max(save.best[levelIdx] || 0, score);
    save.unlocked = Math.min(LEVEL_COUNT, Math.max(save.unlocked, levelIdx + 2));
  }
  save.stats.found += game.foundCount;
  save.stats.decoysHit += game.decoysHit;
  save.stats.bestStreak = Math.max(save.stats.bestStreak, game.bestStreak);
  save.stats.wins++;
  return save;
}

export { LEVEL_COUNT, MEDAL_MAX, levelScene, levelDiff };

// Daily Geser: scene rotates by day, difficulty Seru, seed from the date.
export function dailyLevel(date = new Date()) {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  const dayNum = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return { level: makeLevel(dayNum % SCENES.length, 1, seedFromString(`geser-${key}`)), key };
}
