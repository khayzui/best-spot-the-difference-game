// shots.js — deterministic staging for the four screenshots and the
// headless autotest. Every shot is a real game state built with the real
// rules (clickAt on real shift hit points), never a mockup:
//   1-hunt     Pasar Malam SERU mid-hunt: 8 markers placed, 7 shifts left,
//              streak multiplier x3, chain RODA 2/3, a decoy mid-glide
//              home with its trail and the decoy warning on screen.
//   2-campaign the 36-level map at 47/108 medals.
//   3-medals   the 108-medal cabinet + 12-scene roster + stats.
//   4-boss     Pasar Terakhir FASE 2: 11 found, 9 left, multiplier x4.
import {
  makeLevel, campaignLevel, dailyLevel, newGame, clickAt, useHint, tick,
  remaining, medalFor, freshSave, applyWin, shiftHitPoints,
} from './world.js';
import { SCENES, DIFFS, TOTAL_SHIFTS, MEDAL_MAX, LEVEL_COUNT } from './data-scenes.js';

// A mid-campaign save worth exactly 47 medal stars over 20 levels:
// 10 gold (30) + 7 silver (14) + 3 bronze (3) = 47.
export function demoSave() {
  const save = freshSave();
  const stars = [3, 3, 2, 3, 3, 2, 3, 1, 3, 2, 3, 2, 2, 3, 1, 2, 3, 2, 3, 1];
  stars.forEach((s, i) => { save.medals[i] = s; save.best[i] = 1200 + i * 137; });
  save.unlocked = 21;
  save.stats = { found: 214, decoysHit: 6, bestStreak: 3, wins: 20, dailyDone: '' };
  return save;
}

function findShift(game, shift, now) {
  const pts = shiftHitPoints(game.level, shift);
  return clickAt(game, pts[0].x, pts[0].y, now);
}

function findGroup(game, group, count, now) {
  const open = game.level.shifts.filter((s) => !s.found && s.group === group);
  for (let i = 0; i < Math.min(count, open.length); i++) findShift(game, open[i], now);
}

// Chain groups present in this level, richest first.
function groupsByCount(game) {
  const counts = {};
  for (const s of game.level.shifts) counts[s.group] = (counts[s.group] || 0) + 1;
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
}

// COVER: mid-hunt. Real clicks: 3 of the richest group (chain -> x2),
// 3 of the next (chain -> x3), 2 of a third (chain 2/3). One decoy is
// caught mid-glide home.
export function stageHuntShot() {
  const level = makeLevel(0, 1, 20261215); // Pasar Malam, SERU
  const game = newGame(level, 'campaign', 1);
  const now = 100000;
  level.decoys.forEach((d) => { d.bornAt = now - 9000; d.state = 'home'; });
  const groups = groupsByCount(game);
  findGroup(game, groups[0], 3, now);
  findGroup(game, groups[1], 3, now);
  findGroup(game, groups[2], 2, now);
  // Stage the largest decoy mid-glide: shifted, then caught gliding home.
  const decoy = [...level.decoys].sort((a2, b2) =>
    level.objects.find((o) => o.id === b2.objId).s - level.objects.find((o) => o.id === a2.objId).s)[0];
  decoy.state = 'gliding';
  decoy.glideAt = now - 120;
  decoy.bornAt = now - 3200;
  game.timeLeft = 161; // 02:41 on the clock
  game.msg = '';
  game.msgUntil = 0;
  return game;
}

// BOSS: Pasar Terakhir GILA after FASE 2 fired (10 finds re-shifted the
// rest), 11 markers placed, 9 shifts left, multiplier x4.
export function stageBossShot() {
  const level = campaignLevel(35); // Pasar Terakhir, GILA
  const game = newGame(level, 'campaign', 35);
  const now = 200000;
  level.decoys.forEach((d) => { d.bornAt = now - 9000; d.state = 'home'; });
  const groups = groupsByCount(game);
  findGroup(game, groups[0], 3, now); // x2
  findGroup(game, groups[1], 3, now); // x3
  findGroup(game, groups[2], 3, now); // x4
  findGroup(game, groups[3] || groups[0], 1, now); // 10th find -> FASE 2
  const rest = game.level.shifts.find((s) => !s.found);
  findShift(game, rest, now); // 11 found
  game.timeLeft = 97; // 01:37
  game.msg = 'FASE 2 / PHASE 2 — GESER LAGI! Sisa geseran berpindah (+30 dtk) / shifts moved again (+30s)';
  game.msgKind = 'warn';
  game.msgUntil = now + 100000;
  return game;
}

// ---- autotest --------------------------------------------------------------
// Plays real levels with the real rules and checks the numbers the title
// promises. Returns { passed, total, checks: [{name, ok, detail}] }.
export function runAutotest() {
  const checks = [];
  const ok = (name, cond, detail = '') => checks.push({ name, ok: !!cond, detail: String(detail) });

  ok('12 scenes x 3 difficulties = 36 levels', SCENES.length === 12 && LEVEL_COUNT === 36);
  ok('campaign holds 540 shifts', TOTAL_SHIFTS === 540, TOTAL_SHIFTS);
  ok('medal ceiling is 108', MEDAL_MAX === 108);

  let shiftSum = 0;
  let chainsOk = true;
  let decoysOk = true;
  for (let i = 0; i < LEVEL_COUNT; i++) {
    const level = campaignLevel(i);
    shiftSum += level.shifts.length;
    if (level.shifts.length !== DIFFS[i % 3].shifts) chainsOk = false;
    const perGroup = {};
    for (const s of level.shifts) perGroup[s.group] = (perGroup[s.group] || 0) + 1;
    if (Object.values(perGroup).filter((n) => n >= 3).length < 2) chainsOk = false;
    if (level.decoys.length !== DIFFS[i % 3].decoys) decoysOk = false;
    const shifted = new Set(level.shifts.map((s) => s.objId));
    if (level.decoys.some((d) => shifted.has(d.objId))) decoysOk = false;
  }
  ok('every level generates its difficulty shift count (sum 540)', shiftSum === 540, shiftSum);
  ok('every level has >=2 chain groups with >=3 shifts', chainsOk);
  ok('decoys present and never overlap real shifts', decoysOk);

  const a = campaignLevel(7);
  const b = campaignLevel(7);
  ok('same seed -> identical layout (deterministic)',
    JSON.stringify(a.objects.map((o) => [o.type, o.x, o.y])) === JSON.stringify(b.objects.map((o) => [o.type, o.x, o.y])));

  // Perfect play wins sampled levels and earns medals.
  let perfectOk = true;
  for (const idx of [0, 5, 11, 17, 23, 35]) {
    const game = newGame(campaignLevel(idx), 'campaign', idx);
    game.level.decoys.forEach((d) => { d.state = 'home'; });
    for (const shift of [...game.level.shifts]) findShift(game, shift, 5000);
    if (!game.won || medalFor(game) < 1) perfectOk = false;
  }
  ok('perfect play wins sampled levels incl. boss', perfectOk);

  // Chain: 3 same-group finds raise the multiplier to x2.
  {
    const game = newGame(campaignLevel(1), 'campaign', 1);
    game.level.decoys.forEach((d) => { d.state = 'home'; });
    const group = game.level.shifts[0].group;
    findGroup(game, group, 3, 6000);
    ok('3 same-group finds raise multiplier to x2', game.mult === 2, `mult=${game.mult}`);
    const before = game.score;
    const next = game.level.shifts.find((s) => !s.found);
    findShift(game, next, 6100);
    ok('multiplier pays out (score += 100 x mult)', game.score - before === 100 * game.mult, game.score - before);
  }

  // Wrong click: -5s and streak breaks.
  {
    const game = newGame(campaignLevel(2), 'campaign', 2);
    game.level.decoys.forEach((d) => { d.state = 'home'; });
    findGroup(game, game.level.shifts[0].group, 3, 7000);
    const t0 = game.timeLeft;
    const r = clickAt(game, 8, 8, 7100);
    ok('wrong click costs 5s and breaks the chain', r.kind === 'wrong' && game.timeLeft === t0 - 5 && game.mult === 1);
  }

  // Decoy: click while shifted costs 10s; untouched it glides home.
  {
    const game = newGame(campaignLevel(4), 'campaign', 4);
    const decoy = game.level.decoys[0];
    decoy.bornAt = 8000;
    const obj = game.level.objects.find((o) => o.id === decoy.objId);
    const t0 = game.timeLeft;
    const r = clickAt(game, obj.x + decoy.dx, obj.y + decoy.dy, 8100);
    ok('clicking a shifted decoy costs 10s', r.kind === 'decoy' && game.timeLeft === t0 - 10 && game.decoysHit === 1);
  }
  {
    const game = newGame(campaignLevel(4), 'campaign', 4);
    const decoy = game.level.decoys[0];
    decoy.bornAt = 8000;
    tick(game, 0.1, 8000 + 3000);
    const gliding = decoy.state === 'gliding';
    tick(game, 0.1, 8000 + 3000 + 600);
    ok('untouched decoy glides home on its own', gliding && decoy.state === 'home');
  }

  // Hint: spends one, points at an unfound shift.
  {
    const game = newGame(campaignLevel(0), 'campaign', 0);
    const h0 = game.hintsLeft;
    const shift = useHint(game, 9000);
    ok('hint spends one and targets an unfound shift', !!shift && !shift.found && game.hintsLeft === h0 - 1);
  }

  // Boss FASE 2 at 10 finds: re-shifts the rest, +30s.
  {
    const game = newGame(campaignLevel(35), 'campaign', 35);
    game.level.decoys.forEach((d) => { d.state = 'home'; });
    const before = game.level.shifts.map((s) => `${s.kind}:${s.dx},${s.dy},${s.drot}`).join('|');
    for (const shift of [...game.level.shifts].slice(0, 10)) findShift(game, shift, 10000);
    const after = game.level.shifts.map((s) => `${s.kind}:${s.dx},${s.dy},${s.drot}`).join('|');
    ok('boss FASE 2 fires at 10 finds and re-shifts', game.phase === 2 && before !== after && remaining(game) === 10);
  }

  // Timer expiry loses; endless finds add time.
  {
    const game = newGame(campaignLevel(0), 'campaign', 0);
    tick(game, game.timeLeft + 1, 11000);
    ok('timer expiry ends the hunt as a loss', game.over && !game.won);
  }
  {
    const game = newGame(makeLevel(2, 1, 42), 'endless');
    game.level.decoys.forEach((d) => { d.state = 'home'; });
    const t0 = game.timeLeft;
    findShift(game, game.level.shifts[0], 12000);
    ok('endless find adds +4 seconds', game.timeLeft === t0 + 4);
  }

  // Daily is stable for a date; save math holds.
  {
    const d1 = dailyLevel(new Date(2026, 11, 15));
    const d2 = dailyLevel(new Date(2026, 11, 15));
    ok('daily level is deterministic per date', d1.level.seed === d2.level.seed && d1.level.shifts.length === 15);
  }
  {
    const save = freshSave();
    const game = newGame(campaignLevel(0), 'campaign', 0);
    game.level.decoys.forEach((d) => { d.state = 'home'; });
    for (const shift of [...game.level.shifts]) findShift(game, shift, 13000);
    applyWin(save, 0, medalFor(game), game.score, game);
    ok('win unlocks next level and records medals', save.unlocked === 2 && save.medals[0] >= 1 && save.stats.wins === 1);
  }
  ok('demo save totals 47/108 medals', Object.values(demoSave().medals).reduce((s, v) => s + v, 0) === 47);

  // Screenshot staging states meet the measurable standard.
  {
    const game = stageHuntShot();
    ok('shot 1: >=5 markers, >=4 left, mult x3, decoy gliding',
      game.foundCount >= 5 && remaining(game) >= 4 && game.mult === 3 &&
      game.level.decoys.some((d) => d.state === 'gliding'),
      `found=${game.foundCount} left=${remaining(game)} mult=${game.mult}`);
  }
  {
    const game = stageBossShot();
    ok('shot 4: boss FASE 2 with 11 found, 9 left, mult x4',
      game.phase === 2 && game.foundCount === 11 && remaining(game) === 9 && game.mult === 4,
      `found=${game.foundCount} left=${remaining(game)} mult=${game.mult} phase=${game.phase}`);
  }

  const passed = checks.filter((c) => c.ok).length;
  return { passed, total: checks.length, checks };
}
