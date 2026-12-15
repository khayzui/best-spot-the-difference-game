// main.js — GESER HIDUP's shell: canvas loop, screens (menu / campaign /
// medals / hunt), mouse + keyboard input, save persistence, screenshot
// staging via ?shot=..., and the ?autotest=1 headless proof run.
import {
  campaignLevel, dailyLevel, makeLevel, newGame, clickAt, useHint, tick,
  medalFor, freshSave, applyWin, remaining,
} from './world.js';
import { PANEL_W, PANEL_H, LEVEL_COUNT } from './data-scenes.js';
import { W, H, PANEL_L, PANEL_R, drawHunt, drawCampaign, drawMedals, drawMenu, drawOverlay } from './render.js';
import { stageHuntShot, stageBossShot, demoSave, runAutotest } from './shots.js';
import { sfx } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const SHOT_NOW = 100000; // frozen clock for deterministic screenshots

// ---- save ------------------------------------------------------------------
const SAVE_KEY = 'geserhidup-save-v1';
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshSave();
    const save = JSON.parse(raw);
    return { ...freshSave(), ...save, stats: { ...freshSave().stats, ...(save.stats || {}) } };
  } catch {
    return freshSave();
  }
}
function storeSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state.save)); } catch { /* private mode */ }
}

// ---- state -----------------------------------------------------------------
const state = {
  screen: 'menu', // menu | campaign | medals | hunt
  save: loadSave(),
  game: null,
  selected: 0,
  paused: false,
  crosshair: null,
  endlessRound: 0,
  endlessScore: 0,
};

function startCampaign(levelIdx) {
  state.game = newGame(campaignLevel(levelIdx), 'campaign', levelIdx);
  state.screen = 'hunt';
  state.paused = false;
  state.crosshair = null;
  announce(`Level ${levelIdx + 1}: ${state.game.level.scene.name}. Temukan ${state.game.level.shifts.length} geseran / find ${state.game.level.shifts.length} shifts.`);
}

function startDaily() {
  const { level, key } = dailyLevel();
  state.game = newGame(level, 'daily', -1);
  state.game.dailyKey = key;
  state.screen = 'hunt';
  state.paused = false;
  announce(`Geser Harian: ${level.scene.name}.`);
}

function startEndless(round = 0, carryScore = 0) {
  const sceneIdx = (round * 5 + 2) % 12;
  const diffIdx = Math.min(2, Math.floor(round / 2));
  const level = makeLevel(sceneIdx, diffIdx, 9000 + round * 104729);
  state.game = newGame(level, 'endless', -1);
  state.game.score = carryScore;
  state.endlessRound = round;
  state.screen = 'hunt';
  state.paused = false;
  announce(`Geser Tanpa Akhir ronde ${round + 1}: ${level.scene.name}.`);
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function finishIfOver() {
  const game = state.game;
  if (!game || !game.over || game.recorded) return;
  game.recorded = true;
  if (game.won) {
    game.medalStars = medalFor(game);
    sfx('win');
    if (game.mode === 'campaign') {
      applyWin(state.save, game.levelIdx, game.medalStars, game.score, game);
      storeSave();
    } else if (game.mode === 'daily') {
      applyWin(state.save, -1, game.medalStars, game.score, game);
      state.save.stats.dailyDone = game.dailyKey;
      storeSave();
    } else if (game.mode === 'endless') {
      applyWin(state.save, -1, game.medalStars, game.score, game);
      storeSave();
    }
    announce(`Menang! Skor ${game.score}. / You win! Score ${game.score}.`);
  } else {
    sfx('lose');
    announce('Waktu habis. / Time is up.');
  }
}

// ---- input -----------------------------------------------------------------
function canvasPoint(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * W,
    y: ((ev.clientY - rect.top) / rect.height) * H,
  };
}

function panelLocal(p) {
  for (const origin of [PANEL_L, PANEL_R]) {
    const lx = p.x - origin.x;
    const ly = p.y - origin.y;
    if (lx >= 0 && lx <= PANEL_W && ly >= 0 && ly <= PANEL_H) return { lx, ly };
  }
  return null;
}

function huntClick(lx, ly) {
  const game = state.game;
  if (!game || game.over || state.paused) return;
  const wasPhase = game.phase;
  const result = clickAt(game, lx, ly, performance.now());
  if (result.kind === 'found') sfx(result.chained ? 'chain' : 'find', game.mult);
  else if (result.kind === 'decoy') sfx('decoy');
  else if (result.kind === 'wrong') sfx('wrong');
  if (game.phase !== wasPhase) sfx('phase2');
  announce(game.msg);
  finishIfOver();
}

function nextAfterWin() {
  const game = state.game;
  if (game.mode === 'endless') {
    startEndless(state.endlessRound + 1, game.score);
  } else if (game.mode === 'campaign' && game.levelIdx + 1 < LEVEL_COUNT) {
    startCampaign(game.levelIdx + 1);
  } else {
    state.screen = 'campaign';
    state.game = null;
  }
}

canvas.addEventListener('pointerdown', (ev) => {
  const p = canvasPoint(ev);
  const now = performance.now();
  if (state.screen === 'hunt') {
    if (state.paused) { state.paused = false; return; }
    const game = state.game;
    if (game.over) {
      if (game.won) nextAfterWin();
      else if (game.mode === 'campaign') startCampaign(game.levelIdx);
      else if (game.mode === 'daily') startDaily();
      else startEndless(0, 0);
      return;
    }
    // Bottom buttons.
    if (p.y >= 656 && p.y <= 696) {
      if (p.x >= 700 && p.x < 818) { if (useHint(game, now)) sfx('hint'); return; }
      if (p.x >= 830 && p.x < 948) { state.paused = true; return; }
      if (p.x >= 960 && p.x < 1078) { restart(); return; }
      if (p.x >= 1090 && p.x < 1208) { toMenu(); return; }
    }
    const local = panelLocal(p);
    if (local) huntClick(local.lx, local.ly);
    return;
  }
  if (state.screen === 'menu') {
    if (p.y >= 310 && p.y <= 460) {
      if (p.x >= 150 && p.x < 450) { state.screen = 'campaign'; sfx('click'); }
      else if (p.x >= 480 && p.x < 780) startDaily();
      else if (p.x >= 810 && p.x < 1110) startEndless(0, 0);
    }
    return;
  }
  if (state.screen === 'campaign') {
    const cols = 6; const cw = 138; const ch = 82; const gap = 10;
    const ox = 40; const oy = 100;
    for (let i = 0; i < LEVEL_COUNT; i++) {
      const cx = ox + (i % cols) * (cw + gap);
      const cy = oy + Math.floor(i / cols) * (ch + gap);
      if (p.x >= cx && p.x < cx + cw && p.y >= cy && p.y < cy + ch) {
        state.selected = i;
        if (i + 1 <= state.save.unlocked) startCampaign(i);
        return;
      }
    }
    if (p.x >= 940 && p.x < 1240 && p.y >= 100 && p.y < 228) startDaily();
    else if (p.x >= 940 && p.x < 1240 && p.y >= 244 && p.y < 372) startEndless(0, 0);
    return;
  }
  if (state.screen === 'medals') {
    state.screen = 'menu';
  }
});

function restart() {
  const game = state.game;
  if (!game) return;
  if (game.mode === 'campaign') startCampaign(game.levelIdx);
  else if (game.mode === 'daily') startDaily();
  else startEndless(state.endlessRound, 0);
}

function toMenu() {
  state.screen = 'menu';
  state.game = null;
  state.paused = false;
}

window.addEventListener('keydown', (ev) => {
  const key = ev.key;
  const now = performance.now();
  if (state.screen === 'hunt') {
    const game = state.game;
    if (key === 'Escape') { toMenu(); return; }
    if (key === 'p' || key === 'P') { state.paused = !state.paused; return; }
    if (state.paused) return;
    if (game.over) {
      if (key === 'Enter' || key === ' ') {
        if (game.won) nextAfterWin(); else restart();
      }
      if (key === 'r' || key === 'R') restart();
      return;
    }
    if (key === 'h' || key === 'H') { if (useHint(game, now)) sfx('hint'); return; }
    if (key === 'r' || key === 'R') { restart(); return; }
    const step = ev.shiftKey ? 26 : 12;
    if (!state.crosshair) state.crosshair = { x: PANEL_W / 2, y: PANEL_H / 2 };
    const c = state.crosshair;
    if (key === 'ArrowLeft') c.x = Math.max(8, c.x - step);
    else if (key === 'ArrowRight') c.x = Math.min(PANEL_W - 8, c.x + step);
    else if (key === 'ArrowUp') c.y = Math.max(8, c.y - step);
    else if (key === 'ArrowDown') c.y = Math.min(PANEL_H - 8, c.y + step);
    else if (key === 'Enter' || key === ' ') huntClick(c.x, c.y);
    else return;
    ev.preventDefault();
    return;
  }
  if (key === 'Escape') { toMenu(); return; }
  if (key === 'c' || key === 'C') state.screen = 'campaign';
  else if (key === 'm' || key === 'M') state.screen = 'medals';
  else if (key === 'Enter') {
    if (state.screen === 'menu') state.screen = 'campaign';
    else if (state.screen === 'campaign' && state.selected + 1 <= state.save.unlocked) startCampaign(state.selected);
  } else if (state.screen === 'campaign' && key.startsWith('Arrow')) {
    const d = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : key === 'ArrowDown' ? 6 : -6;
    state.selected = Math.max(0, Math.min(LEVEL_COUNT - 1, state.selected + d));
    ev.preventDefault();
  }
});

// ---- screenshot staging + autotest -----------------------------------------
if (shotMode === 'hunt') {
  state.game = stageHuntShot();
  state.screen = 'hunt';
} else if (shotMode === 'boss') {
  state.game = stageBossShot();
  state.screen = 'hunt';
} else if (shotMode === 'campaign') {
  state.save = demoSave();
  state.selected = 20;
  state.screen = 'campaign';
} else if (shotMode === 'medals') {
  state.save = demoSave();
  state.screen = 'medals';
}

if (params.get('autotest') === '1') {
  const result = runAutotest();
  window.__autotest = result;
  announce(`Autotest: ${result.passed}/${result.total} passed`);
}

// Perf probe used by the build pipeline: average hunt-frame render cost.
window.__geserPerf = function perf(frames = 180) {
  const game = stageHuntShot();
  const t0 = performance.now();
  for (let i = 0; i < frames; i++) drawHunt(ctx, game, SHOT_NOW + i * 16, null);
  const total = performance.now() - t0;
  return { frames, totalMs: Math.round(total * 10) / 10, avgMs: Math.round((total / frames) * 100) / 100, fps: Math.round(1000 / (total / frames)) };
};
window.__geserState = state;

// ---- loop ------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const renderNow = shotMode ? SHOT_NOW + (state.screen === 'hunt' && state.game?.level.boss ? 100000 : 0) : now;

  if (state.screen === 'hunt' && state.game) {
    if (!shotMode && !state.paused) {
      tick(state.game, dt, now);
      finishIfOver();
    }
    drawHunt(ctx, state.game, renderNow, state.crosshair);
    if (state.paused) drawOverlay(ctx, state.game, 'pause');
    else if (state.game.over) drawOverlay(ctx, state.game, state.game.won ? 'win' : 'lose');
  } else if (state.screen === 'campaign') {
    drawCampaign(ctx, state.save, state.selected);
  } else if (state.screen === 'medals') {
    drawMedals(ctx, state.save);
  } else {
    drawMenu(ctx, state.save, renderNow);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
void remaining;
