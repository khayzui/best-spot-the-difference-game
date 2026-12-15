// data-scenes.js — the content tables that drive GESER HIDUP's numbers.
// 12 Indonesian scenes x 3 difficulties = 36 levels. Shifts per level:
// 10 (Santai) + 15 (Seru) + 20 (Gila) = 45 per scene, 540 in the campaign.
// Medals: 3 stars per level (bronze 1, silver 2, gold 3) = 108 total.
// Every number in the title, HUD and campaign map is computed from here.

export const PANEL_W = 584;
export const PANEL_H = 520;

// Chain groups: finding 3 shifts of one group in a row raises the streak
// multiplier. Object types map to groups; the HUD names the live group.
export const GROUPS = {
  CAHAYA: { label: 'CAHAYA', en: 'lights' },
  BENDERA: { label: 'BENDERA', en: 'flags' },
  BUAH: { label: 'BUAH', en: 'fruit' },
  MAKAN: { label: 'MAKANAN', en: 'food' },
  RODA: { label: 'RODA', en: 'wheels' },
  AIR: { label: 'AIR', en: 'water' },
  TUMBUH: { label: 'TUMBUH', en: 'plants' },
  PAPAN: { label: 'PAPAN', en: 'signs' },
  PETI: { label: 'PETI', en: 'crates' },
};

export const TYPE_GROUP = {
  bulb: 'CAHAYA', flag: 'BENDERA', kite: 'BENDERA',
  fruit: 'BUAH', cup: 'MAKAN', jar: 'MAKAN', basket: 'MAKAN',
  wheel: 'RODA', fish: 'AIR', boat: 'AIR',
  plant: 'TUMBUH', sign: 'PAPAN', umbrella: 'PAPAN', crate: 'PETI',
};

// Object colour palettes (index picked by the level seed).
export const TYPE_COLORS = {
  bulb: ['#ffd34d', '#ff8a5c', '#7be0c3', '#ff6b9d', '#a8c8ff'],
  flag: ['#e8452c', '#f5b921', '#2ea86a', '#2c7de8', '#e86bd8'],
  kite: ['#e8452c', '#f5b921', '#2ea86a', '#2c7de8'],
  fruit: ['#ff9f2e', '#e8452c', '#ffd34d', '#8fd14f', '#b565d8'],
  cup: ['#ffffff', '#ffd9d9', '#d9ecff', '#fff3c4'],
  jar: ['#ff8a5c', '#7be0c3', '#ffd34d', '#ff6b9d', '#a8c8ff'],
  basket: ['#c98d4b', '#a86f35', '#e0aa63'],
  wheel: ['#3a3f4a', '#5a3a2e', '#2e4a5a'],
  fish: ['#ff9f2e', '#4fc3e8', '#ff6b6b', '#c0c8d8'],
  boat: ['#e8452c', '#2c7de8', '#2ea86a', '#f5b921'],
  plant: ['#2ea86a', '#4fc96a', '#1f7a4a'],
  sign: ['#f5b921', '#e8452c', '#2c7de8', '#ffffff'],
  umbrella: ['#e8452c', '#f5b921', '#2c7de8', '#e86bd8'],
  crate: ['#c98d4b', '#a86f35', '#e0aa63', '#8a6a4a'],
};

// Difficulties: shifts, decoys, hints, seconds, shift distance (panel px),
// click tolerance (panel px).
export const DIFFS = [
  { id: 'santai', name: 'SANTAI', en: 'Easy', shifts: 10, decoys: 1, hints: 3, seconds: 240, move: [30, 46], rot: [40, 75], tol: 32 },
  { id: 'seru', name: 'SERU', en: 'Normal', shifts: 15, decoys: 2, hints: 2, seconds: 210, move: [22, 36], rot: [32, 60], tol: 28 },
  { id: 'gila', name: 'GILA', en: 'Hard', shifts: 20, decoys: 3, hints: 1, seconds: 180, move: [16, 28], rot: [30, 48], tol: 24 },
];

// 12 scenes. bg: rooftop | harbor | terrace | interior | park.
// shelf: object types on the two stall shelves; ground: types on the floor
// row; extra: a third bulb string + third shelf (boss density).
export const SCENES = [
  { id: 'pasar-malam', name: 'Pasar Malam', en: 'Night Market', bg: 'rooftop',
    sky: ['#1d2a5e', '#4a2a6e'], far: '#141c3d', ground: '#3a2a4a', shelf: ['jar', 'fruit', 'cup', 'basket'], groundTypes: ['crate', 'plant', 'wheel'] },
  { id: 'warung-kopi', name: 'Warung Kopi', en: 'Coffee Stall', bg: 'interior',
    sky: ['#5a3a24', '#7a5230'], far: '#4a2e1c', ground: '#3d2817', shelf: ['cup', 'jar', 'fruit', 'basket'], groundTypes: ['crate', 'plant', 'sign'] },
  { id: 'pelabuhan', name: 'Pelabuhan Senja', en: 'Dusk Harbour', bg: 'harbor',
    sky: ['#e87a3a', '#7a3a6e'], far: '#4a2440', ground: '#1d3a5e', shelf: ['basket', 'fish', 'jar', 'crate'], groundTypes: ['boat', 'fish', 'crate'] },
  { id: 'sawah', name: 'Sawah Pagi', en: 'Morning Rice Fields', bg: 'terrace',
    sky: ['#7ec8e8', '#c8ecf5'], far: '#5a9a5a', ground: '#7ac74f', shelf: ['plant', 'basket', 'fruit', 'sign'], groundTypes: ['plant', 'crate', 'wheel'] },
  { id: 'bengkel', name: 'Bengkel Motor', en: 'Motor Workshop', bg: 'interior',
    sky: ['#3a4a5e', '#5e6a7a'], far: '#2a3442', ground: '#33383f', shelf: ['jar', 'crate', 'wheel', 'sign'], groundTypes: ['wheel', 'crate', 'plant'] },
  { id: 'dapur', name: 'Dapur Rumah', en: 'Home Kitchen', bg: 'interior',
    sky: ['#8a5a3a', '#a87a4a'], far: '#6e452a', ground: '#5a3a24', shelf: ['jar', 'cup', 'fruit', 'basket'], groundTypes: ['crate', 'plant', 'basket'] },
  { id: 'stasiun', name: 'Stasiun Kecil', en: 'Small Station', bg: 'rooftop',
    sky: ['#3a6ea8', '#a8c8e8'], far: '#2a4a6e', ground: '#5e5e6e', shelf: ['sign', 'basket', 'crate', 'jar'], groundTypes: ['crate', 'wheel', 'sign'] },
  { id: 'taman', name: 'Taman Kota', en: 'City Park', bg: 'park',
    sky: ['#5eb8e8', '#b8e8c8'], far: '#3a7a4a', ground: '#4a9a4f', shelf: ['plant', 'fruit', 'umbrella', 'basket'], groundTypes: ['plant', 'crate', 'umbrella'] },
  { id: 'pasar-ikan', name: 'Pasar Ikan', en: 'Fish Market', bg: 'harbor',
    sky: ['#2a7a9e', '#7ac8d8'], far: '#1d4a66', ground: '#2e6a7a', shelf: ['fish', 'basket', 'jar', 'fish'], groundTypes: ['crate', 'fish', 'basket'] },
  { id: 'kios-buah', name: 'Kios Buah', en: 'Fruit Kiosk', bg: 'rooftop',
    sky: ['#e8a83a', '#f5d88a'], far: '#8a5a2a', ground: '#7a4a2a', shelf: ['fruit', 'fruit', 'basket', 'jar'], groundTypes: ['crate', 'basket', 'plant'] },
  { id: 'dermaga', name: 'Dermaga Perahu', en: 'Boat Pier', bg: 'harbor',
    sky: ['#2a4a8e', '#e87a5c'], far: '#1d2a4a', ground: '#14304e', shelf: ['boat', 'fish', 'basket', 'jar'], groundTypes: ['boat', 'crate', 'fish'] },
  { id: 'pasar-terakhir', name: 'Pasar Terakhir', en: 'The Last Market', bg: 'rooftop', boss: true,
    sky: ['#2a1050', '#7a1d4e'], far: '#180a30', ground: '#2e1540', shelf: ['jar', 'fruit', 'fish', 'basket', 'cup'], groundTypes: ['crate', 'wheel', 'plant', 'sign'], extra: true },
];

export const SCENE_COUNT = SCENES.length;
export const LEVEL_COUNT = SCENE_COUNT * DIFFS.length;
export const TOTAL_SHIFTS = SCENE_COUNT * DIFFS.reduce((s, d) => s + d.shifts, 0);
export const MEDAL_MAX = LEVEL_COUNT * 3;

export function levelScene(levelIdx) { return SCENES[Math.floor(levelIdx / DIFFS.length)]; }
export function levelDiff(levelIdx) { return DIFFS[levelIdx % DIFFS.length]; }
export function levelSeed(levelIdx) { return 1000 + levelIdx * 7919; }
