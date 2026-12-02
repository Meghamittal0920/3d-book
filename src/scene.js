/* THE SHINOBI CHRONICLE: a pop-up storybook. © 2026 Ayush Singhal. All rights reserved.
 *
 * PAPER SPEC
 * BRIEF    an anime pop-up book (idea: a book that unfolds into scenes page by page). Six spreads; the user's own
 *          chibi character sprites stand up as die-cut cardstock figures. Must open from disk as one file.
 * SUBJECT  a hardcover book on a desk; each spread folds up one chapter. First look: the characters rising.
 * STOCK    cream cardstock (fibre 1), kraft backs, cloth-board covers
 * PALETTE  desk walnut #3a2a1f, page cream #f4ead6, cover indigo #2c3b63 + vermilion #b8432f title,
 *          per chapter: village sand #e3d3a8 / grass #b5bf86 / road #cfac7b; bamboo moss #c3c896 / stream #9fbcc0;
 *          shrine stone #c9b3ad / lily red #b8432f; battle slate #8f8fa3 / chakra #ffb21e; legends wheat #e8cf9e
 * LIGHT    key from upper left (az ~-55, el ~45), fill ~1/3; mood per chapter: day, mist, dusk, night, golden
 * LENS     fov 28, pitch ~50 deg, wide sharp band (the whole spread is the subject), maxBlur 7 px@1080
 * GROUND   printed pages: layered terrain patches, roads, streams, flagstones, craters
 * MOTION   FlapSpring hinges, nearest first, 0.05 s stagger; page turn 1.0 s eased about the spine
 * LIFE     petals (village), leaves (bamboo), red leaves (dusk), fireflies (night), petals (legends)
 * TYPES    die-cut cards (characters, gates, lanterns, rocks), crosses (trees, bamboo), box folds (houses)
 * SOUND    paper flaps on rise / fall / turn (PaperSound), sparse
 */
import * as THREE from 'three';
import { paperTextures, makeCard, hinge, paperLights, enableSoftShadows, PaperPost, PAPER_LIGHT, crossCard, boxFold, FlapSpring } from 'papercraft/lib/paperkit-3d.js';
import { rng, shade, mix, shape, fromDrawing } from 'papercraft/lib/paperkit-2d.js';
import { PaperSound } from 'papercraft/lib/paper-sound.js';

// ------------------------------------------------------------------------------------------------ setup
const PW = 13, PD = 10, TOP = 1.0, BOARD = 0.26, MARGIN = 0.38, SHEET_T = 0.05;
const $ = (id) => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#3a2a1f');
const camera = new THREE.PerspectiveCamera(28, innerWidth / innerHeight, 1, 500);
const paper = paperTextures(renderer, { color: '#f6eedc', unitsPerTile: 6 });
const lights = paperLights(scene, { target: new THREE.Vector3(0, 0, 0), shadowExtent: 22, distance: 70, ground: '#7a5a40', mapSize: 2048 });
enableSoftShadows(lights.key, { softness: 0.22 });
const post = new PaperPost(renderer, scene, camera, {
  maxBlur: 7, focusBand: 0.42, ramp: 0.5, depthWeight: 0.6, haze: '#3a2a1f', hazeStart: 70, hazeEnd: 160, hazeAmount: 0.12,
  vignette: 0.22, vignetteColor: '#140b05', aoRadius: 1.2, aoBias: 0.06,
});
const sound = new PaperSound({ spacing: 0.35, volume: 0.8 });
let muted = false;
try { muted = localStorage.getItem('spb_mute') === '1'; } catch (e) {}
$('snd').textContent = muted ? 'sound: off' : 'sound: on';
$('snd').onclick = (e) => { e.stopPropagation(); muted = !muted; sound.unlock(); sound.setMuted(muted); $('snd').textContent = muted ? 'sound: off' : 'sound: on'; try { localStorage.setItem('spb_mute', muted ? '1' : '0'); } catch (er) {} };

// the desk: one big sheet of dark kraft, never in focus
const desk = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), (() => { const m = new THREE.MeshLambertMaterial({ color: '#5b3f2c', map: paper.map }); return m; })());
desk.rotation.x = -Math.PI / 2; desk.receiveShadow = true; scene.add(desk);

// ------------------------------------------------------------------------------------------------ sprite atlas
const atlasImg = new Image();
atlasImg.src = ATLAS_SRC;
const NAMES = {
  naruto: ['Naruto Uzumaki', 'Rasengan!'], sasuke: ['Sasuke Uchiha', 'Chidori!'], sakura: ['Sakura Haruno', 'Chakra fist!'], kakashi: ['Kakashi Hatake', 'Lightning Blade'],
  jiraiya: ['Jiraiya', 'Toad Sage'], tsunade: ['Tsunade', 'The Fifth'], orochimaru: ['Orochimaru', 'Snake Sannin'], hiruzen: ['Hiruzen', 'The Third'],
  minato: ['Minato', 'Yellow Flash'], kushina: ['Kushina', 'Red-Hot Habanero'], itachi: ['Itachi Uchiha', 'Akatsuki'], kisame: ['Kisame', 'Akatsuki'],
  deidara: ['Deidara', 'Art is a blast'], sasori: ['Sasori', 'Puppet master'], hidan: ['Hidan', 'Akatsuki'], kakuzu: ['Kakuzu', 'Akatsuki'], tobi: ['Tobi', 'Good boy?'],
  pain: ['Pain', 'Leader of Akatsuki'], konan: ['Konan', 'Paper angel'], madara: ['Madara Uchiha', 'Legend'], hashirama: ['Hashirama', 'The First'],
  tobirama: ['Tobirama', 'The Second'], onoki: ['Onoki', 'Tsuchikage'], gaara: ['Gaara', 'Kazekage'], lee: ['Rock Lee', 'Youthful spirit!'], neji: ['Neji Hyuga', 'Gentle Fist'],
  tenten: ['Tenten', 'Weapon master'], shikamaru: ['Shikamaru', 'What a drag…'], choji: ['Choji', 'Expansion jutsu'], ino: ['Ino', 'Mind transfer'],
  hinata: ['Hinata Hyuga', 'Twin Lions'], asuma: ['Asuma', 'Wind blades'], kurenai: ['Kurenai', 'Genjutsu'], guy: ['Might Guy', 'Dynamic entry!'], iruka: ['Iruka', 'Academy sensei'],
  sai: ['Sai', 'Ink beasts'], yamato: ['Yamato', 'Wood style'], boruto: ['Boruto', 'Next generation'], kawaki: ['Kawaki', 'Karma'],
  naruto_sage: ['Sage Naruto', 'Sage Mode'], naruto_kcm: ['Naruto', 'Nine-Tails Chakra Mode'], kurama: ['Kurama', 'Nine-Tails'], naruto_sixpaths: ['Naruto', 'Six Paths Sage'],
  susanoo: ['Susanoo', 'Giant warrior'], sasuke_rinne: ['Sasuke', 'Rinnegan'], sasuke_cloak: ['Sasuke', 'Eternal Mangekyo'], obito_juubi: ['Obito', 'Ten-Tails host'],
};
function drawSprite(g, key, ox, oy, w, h) {
  const [ax, ay, aw, ah] = ATLAS[key];
  g.save(); g.translate(ox - w / 2, oy + h); g.scale(1, -1);
  g.imageSmoothingEnabled = true; g.drawImage(atlasImg, ax, ay, aw, ah, 0, 0, w, h); g.restore();
}

// ------------------------------------------------------------------------------------------------ print helpers
const CREAM = '#f3ead7';
const blob = (seed, cx, cy, rx, ry, lobes = 7, depth = 0.16) => shape.radial(rng(seed), { cx, cy, rx, ry, lobes, depth, wobble: 0.06, n: 90 });
function curve(ctrl, step = 0.35) {           // Catmull-Rom through control points
  const out = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
}
function band(pts, half, wob = 0.12, seed = 3) {  // a road / stream polygon with hand-cut wobbly edges
  const r = rng(seed), L = [], R = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const h1 = half * (1 + (r() - 0.5) * wob * 2), h2 = half * (1 + (r() - 0.5) * wob * 2);
    L.push([p[0] + nx * h1, p[1] + ny * h1]); R.push([p[0] - nx * h2, p[1] - ny * h2]);
  });
  return [...L, ...R.reverse()];
}
const text = (g, str, x, y, sizeU, font, color, align = 'center') => {
  g.save(); g.translate(x, y); g.scale(0.01, -0.01);
  g.font = `${Math.round(sizeU * 100)}px ${font}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  g.fillText(str, 0, 0); g.restore();
};
// the dirt / stone scatter that makes a printed ground read as made, not filled
const scatter = (P, color, n, size, seed, region) => {
  const r = rng(seed); const { x0, y0, x1, y1 } = region || P.box;
  P.layer((g) => { for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), s = size * (0.6 + r() * 0.8); g.beginPath(); g.ellipse(x, y, s, s * 0.7, r() * 3, 0, 7); g.fill(); } }, color, { depth: 0.35, shade: 0.4 });
};

// ------------------------------------------------------------------------------------------------ pieces
// every piece returns { obj, size, pick? }: obj stands in XY facing +z with its fold line on y = 0
const cardOpts = (seed, ppu = 56) => ({ paper, seed, thickness: 0.06, edgeWidth: 0.05, pxPerUnit: ppu, contact: { amount: 0.12, height: 0.35 } });
const charOutline = new Map();
function charPiece(key, hgt, seed) {
  const [, , aw, ah] = ATLAS[key];
  const w = (aw * hgt) / ah, m = 0.13;
  const id = key + hgt;
  let pts = charOutline.get(id);
  if (!pts) {
    pts = fromDrawing((g) => {
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; drawSprite(g, key, Math.cos(a) * m, m + Math.sin(a) * m, w, hgt); }
      g.fillRect(-w * 0.3, 0, w * 0.6, m + 0.2);           // a flat tab under the feet: the fold line
    }, { w: w + 2 * m + 0.3, h: hgt + 2 * m + 0.2, res: 34, simplify: 0.7, name: key });
    charOutline.set(id, pts);
  }
  const mesh = makeCard(pts, { ...cardOpts(seed, Math.min(64, 220 / hgt)), back: 'kraft',
    paint: (P) => {
      P.fill(CREAM);
      P.layer((g) => drawSprite(g, key, 0, m, w, hgt), '#000', { depth: 0.45, shadow: 0.9, lip: 0.5, shade: 0.25 });
    } });
  mesh.userData.char = key;
  return { obj: mesh, size: Math.min(1, 0.25 + hgt / 9), pick: mesh };
}

function treePiece(seed, { h = 4.2, crown = '#7f9a52', accent = '#e7a1a8', trunk = '#7a5236', lobes = 8 } = {}) {
  const r = rng(seed), cw = h * (0.55 + r() * 0.1), ch = h * 0.58, cy = h - ch / 2;
  const pts = blob(seed, 0, cy, cw / 2, ch / 2, lobes, 0.16);
  const trunkPts = [[-0.22, 0], [0.22, 0], [0.16, cy - ch * 0.3], [-0.16, cy - ch * 0.3]];
  // join crown + trunk into one cut via fromDrawing
  const outline = fromDrawing((g) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); g.beginPath(); trunkPts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); }, { w: cw + 0.4, h: h + 0.3, res: 30, name: 'tree' });
  const paint = (P) => {
    P.fill(shade(crown, -0.12));
    P.layer(trunkPts, trunk, { depth: 0.6 });
    P.layer(trunkPts.map(([x, y]) => [x * 0.35 + 0.06, y]), shade(trunk, -0.25), { depth: 0.3, lip: 0 });
    P.layer(blob(seed + 1, -cw * 0.05, cy - ch * 0.06, cw * 0.42, ch * 0.4, 7, 0.2), crown, { depth: 0.8, rim: 0.5 });
    P.layer(blob(seed + 2, -cw * 0.1, cy + ch * 0.08, cw * 0.28, ch * 0.26, 6, 0.2), shade(crown, 0.14), { depth: 0.7 });
    P.marks('leaf', { color: shade(crown, 0.25), alpha: 0.7, size: 0.13, density: 0.5, region: { x0: -cw / 2, y0: cy - ch / 2, x1: cw / 2, y1: cy + ch / 2 } });
    if (accent) P.marks('dab', { color: accent, alpha: 0.9, size: 0.1, density: 0.25, region: { x0: -cw * 0.4, y0: cy - ch * 0.3, x1: cw * 0.4, y1: cy + ch * 0.4 } });
  };
  return { obj: crossCard(outline, { ...cardOpts(seed, 44), paint }), size: 0.5 };
}

function bambooPiece(seed, h = 6.5) {
  const r = rng(seed), stalks = [[-0.55, h * (0.8 + r() * 0.15)], [0.05, h], [0.6, h * (0.7 + r() * 0.2)]];
  const sw = 0.36;
  const outline = fromDrawing((g) => {
    for (const [x, sh] of stalks) { g.fillRect(x - sw / 2, 0, sw, sh); g.beginPath(); g.ellipse(x + 0.2, sh - 0.4, 0.75, 0.32, 0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(x - 0.3, sh - 1.1, 0.7, 0.28, -0.5, 0, 7); g.fill(); }
    g.fillRect(-0.8, 0, 1.6, 0.3);
  }, { w: 3.4, h: h + 0.4, res: 26, name: 'bamboo' });
  const paint = (P) => {
    P.fill('#7f9c58');
    P.layer((g) => { for (const [x, sh] of stalks) g.fillRect(x - sw / 2, 0, sw, sh); }, '#93ad62', { depth: 0.6 });
    P.layer((g) => { for (const [x, sh] of stalks) for (let y = 0.9; y < sh - 0.3; y += 1.05) g.fillRect(x - sw / 2 - 0.02, y, sw + 0.04, 0.09); }, '#5f7a3d', { depth: 0.3 });
    P.layer((g) => { for (const [x, sh] of stalks) g.fillRect(x - sw / 2 + 0.05, 0, 0.08, sh); }, '#bcd28a', { depth: 0.2, shadow: 0 });
    P.layer((g) => { for (const [x, sh] of stalks) { g.beginPath(); g.ellipse(x + 0.2, sh - 0.4, 0.7, 0.26, 0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(x - 0.3, sh - 1.1, 0.65, 0.23, -0.5, 0, 7); g.fill(); } }, '#6f8f45', { depth: 0.6 });
  };
  return { obj: crossCard(outline, { ...cardOpts(seed, 40), paint }), size: 0.55 };
}

function rockPiece(seed, w = 1.8, h = 1.0, base = '#9b968c') {
  const pts = shape.mound(rng(seed), { w, h, lobes: 4, depth: 0.22 });
  const paint = (P) => {
    P.fill(base);
    P.layer(shape.mound(rng(seed + 1), { w: w * 0.7, h: h * 0.75, lobes: 3, depth: 0.25 }).map(([x, y]) => [x - w * 0.08, y + h * 0.1]), shade(base, 0.12), { depth: 0.5 });
    P.marks('tick', { color: shade(base, -0.35), alpha: 0.6, size: 0.14, density: 0.5 });
    P.marks('dab', { color: '#8ea06a', alpha: 0.6, size: 0.1, density: 0.25, region: { x0: -w / 2, y0: 0, x1: w / 2, y1: h * 0.35 } });
  };
  return { obj: makeCard(pts, { ...cardOpts(seed, 44), paint }), size: 0.3 };
}

function bushPiece(seed, w = 1.9, base = '#8aa260', accent = '#f0c75a') {
  const pts = shape.mound(rng(seed), { w, h: w * 0.48, lobes: 7, depth: 0.2 });
  const paint = (P) => {
    P.fill(shade(base, -0.12));
    P.layer(shape.mound(rng(seed + 3), { w: w * 0.8, h: w * 0.36, lobes: 6, depth: 0.22 }).map(([x, y]) => [x + w * 0.05, y]), base, { depth: 0.6, rim: 0.4 });
    P.marks('leaf', { color: shade(base, 0.22), alpha: 0.75, size: 0.16, density: 0.6 });
    if (accent) P.marks('dab', { color: accent, alpha: 0.95, size: 0.12, density: 0.3 });
  };
  return { obj: makeCard(pts, { ...cardOpts(seed, 44), paint }), size: 0.3 };
}

function lanternPiece(seed, glow = false) {
  const pts = [[-0.55, 0], [0.55, 0], [0.45, 0.3], [0.18, 0.35], [0.18, 1.0], [0.42, 1.05], [0.42, 1.6], [0.7, 1.7], [0.12, 2.05], [0.12, 2.25], [-0.12, 2.25], [-0.12, 2.05], [-0.7, 1.7], [-0.42, 1.6], [-0.42, 1.05], [-0.18, 1.0], [-0.18, 0.35], [-0.45, 0.3]];
  const paint = (P) => {
    P.fill('#a8a296');
    P.layer([[-0.42, 1.05], [0.42, 1.05], [0.42, 1.6], [-0.42, 1.6]], '#bdb7aa', { depth: 0.5 });
    P.layer([[-0.2, 1.15], [0.2, 1.15], [0.2, 1.5], [-0.2, 1.5]], glow ? '#ffcf6a' : '#5d564c', { depth: 0.4 });
    if (glow) P.glow((g) => g.fillRect(-0.2, 1.15, 0.4, 0.35));
    P.layer([[-0.7, 1.7], [0.7, 1.7], [0.12, 2.05], [-0.12, 2.05]], '#8d877b', { depth: 0.5 });
    P.marks('dab', { color: '#8ea06a', alpha: 0.55, size: 0.12, density: 0.3, region: { x0: -0.55, y0: 0, x1: 0.55, y1: 0.6 } });
  };
  const m = makeCard(pts, { ...cardOpts(seed, 60), paint, glowColor: '#ffb84a', glow: 1.6 });
  return { obj: m, size: 0.25 };
}

function toriiPiece(seed, w = 5.2, h = 4.4) {
  const red = '#c4452f', dark = '#3a2a24', p = 0.34;
  const pts = fromDrawing((g) => {
    g.fillRect(-w * 0.36 - p / 2, 0, p, h * 0.86); g.fillRect(w * 0.36 - p / 2, 0, p, h * 0.86);
    g.fillRect(-w * 0.44, h * 0.62, w * 0.88, 0.28);
    g.beginPath(); g.moveTo(-w / 2 - 0.15, h * 0.92); g.quadraticCurveTo(0, h * 0.8, w / 2 + 0.15, h * 0.92); g.lineTo(w / 2, h * 0.8); g.quadraticCurveTo(0, h * 0.7, -w / 2, h * 0.8); g.fill();
    g.fillRect(-0.15, h * 0.62, 0.3, h * 0.22);
  }, { w: w + 0.6, h: h + 0.2, res: 30, name: 'torii' });
  const paint = (P) => {
    P.fill(red);
    P.layer((g) => { g.beginPath(); g.moveTo(-w / 2 - 0.15, h * 0.92); g.quadraticCurveTo(0, h * 0.8, w / 2 + 0.15, h * 0.92); g.lineTo(w / 2, h * 0.84); g.quadraticCurveTo(0, h * 0.74, -w / 2, h * 0.84); g.fill(); }, dark, { depth: 0.6 });
    P.layer((g) => { g.fillRect(-w * 0.36 - p / 2, 0, p, 0.35); g.fillRect(w * 0.36 - p / 2, 0, p, 0.35); }, dark, { depth: 0.4 });
    P.layer((g) => { g.fillRect(-w * 0.36 - p / 2 + 0.05, 0.4, 0.08, h * 0.4); g.fillRect(w * 0.36 - p / 2 + 0.05, 0.4, 0.08, h * 0.4); }, '#e06a4c', { depth: 0.2, shadow: 0 });
    P.layer([[-0.3, h * 0.64], [0.3, h * 0.64], [0.3, h * 0.82], [-0.3, h * 0.82]], '#2e2420', { depth: 0.4 });
  };
  return { obj: makeCard(pts, { ...cardOpts(seed, 40), paint }), size: 0.7 };
}

function housePiece(seed, { w = 3.2, d = 2.4, wallH = 2.2, roofH = 1.3, roof = '#4f8a8b', wall = '#efe2c4', trim = '#7a5236', curtain = '#c4452f' } = {}) {
  const front = (P) => {
    P.fill(wall);
    P.layer([[-w / 2, 0], [w / 2, 0], [w / 2, 0.35], [-w / 2, 0.35]], '#a39a8a', { depth: 0.4 });
    P.layer((g) => { g.fillRect(-w / 2, 0.35, 0.16, wallH); g.fillRect(w / 2 - 0.16, 0.35, 0.16, wallH); g.fillRect(-w / 2, wallH - 0.18, w, 0.18); }, trim, { depth: 0.4 });
    P.layer([[-0.42, 0.35], [0.42, 0.35], [0.42, 1.5], [-0.42, 1.5]], '#4a3a2e', { depth: 0.5 });
    P.layer((g) => { for (let i = -1; i <= 1; i++) g.fillRect(i * 0.27 - 0.12, 1.0, 0.24, 0.5); }, curtain, { depth: 0.35 });
    P.layer((g) => { g.fillRect(-w / 2 + 0.3, 1.0, 0.55, 0.6); g.fillRect(w / 2 - 0.85, 1.0, 0.55, 0.6); }, '#5d4a3a', { depth: 0.4 });
    P.layer((g) => { for (const x0 of [-w / 2 + 0.3, w / 2 - 0.85]) { g.fillRect(x0 + 0.26, 1.0, 0.04, 0.6); g.fillRect(x0, 1.28, 0.55, 0.04); } }, '#f6e7c0', { depth: 0.15, shadow: 0 });
  };
  const gable = (P) => { P.fill(shade(wall, -0.06)); P.layer((g) => { g.fillRect(P.box.x0, 0, P.box.w, 0.35); }, '#a39a8a', { depth: 0.4 }); P.layer((g) => { g.beginPath(); g.arc((P.box.x0 + P.box.x1) / 2, wallH * 0.62, 0.28, 0, 7); g.fill(); }, '#5d4a3a', { depth: 0.4 }); };
  const roofP = (P) => {
    P.fill(shade(roof, -0.1));
    const rows = 6, hgt = P.box.h / rows;
    for (let i = 0; i < rows; i++) P.layer([[P.box.x0, P.box.y0 + i * hgt], [P.box.x1, P.box.y0 + i * hgt], [P.box.x1, P.box.y0 + i * hgt + hgt * 0.62], [P.box.x0, P.box.y0 + i * hgt + hgt * 0.62]], shade(roof, (i % 2 ? 0.06 : -0.02) + i * 0.02), { depth: 0.45, rim: 0.3 });
    P.marks('scallop', { color: shade(roof, -0.3), alpha: 0.35, size: 0.12, density: 0.8, width: 1.2 });
  };
  const g = boxFold({ w, d, wallH, roofH, overhang: 0.25, paper, seed, thickness: 0.07, edgeWidth: 0.05, paints: { front, gable, roof: roofP }, print: { pxPerUnit: 48 } });
  return { obj: g, size: 0.7 };
}

function standPiece(seed) {                     // a little noodle stand: counter, curtains, a steaming bowl sign
  const w = 3.0, h = 2.7;
  const pts = [[-w / 2, 0], [w / 2, 0], [w / 2, 1.2], [w / 2 + 0.25, 2.15], [w / 2 + 0.25, 2.45], [0, h], [-w / 2 - 0.25, 2.45], [-w / 2 - 0.25, 2.15], [-w / 2, 1.2]];
  const paint = (P) => {
    P.fill('#e8d3a6');
    P.layer([[-w / 2, 0], [w / 2, 0], [w / 2, 1.05], [-w / 2, 1.05]], '#a4683f', { depth: 0.5, rim: 0.4 });
    P.marks('stripe', { color: '#8a5433', alpha: 0.5, size: 0.08, region: { x0: -w / 2, y0: 0, x1: w / 2, y1: 1.0 } });
    P.layer((g) => { for (let i = 0; i < 5; i++) g.fillRect(-w / 2 + 0.1 + i * 0.58, 1.4, 0.5, 0.75); }, '#f4f0e6', { depth: 0.4 });
    P.layer((g) => { for (let i = 0; i < 5; i++) g.fillRect(-w / 2 + 0.1 + i * 0.58, 1.95, 0.5, 0.2); }, '#c4452f', { depth: 0.3 });
    P.layer([[-w / 2 - 0.25, 2.15], [w / 2 + 0.25, 2.15], [w / 2 + 0.25, 2.45], [0, h], [-w / 2 - 0.25, 2.45]], '#7a3a2a', { depth: 0.6, rim: 0.3 });
    P.layer((g) => { g.beginPath(); g.arc(0, 0.62, 0.3, Math.PI, 0, true); g.fill(); }, '#f4f0e6', { depth: 0.4 });
    P.layer((g) => { g.fillRect(-0.12, 0.75, 0.04, 0.22); g.fillRect(0.05, 0.75, 0.04, 0.26); }, '#f4f0e6', { depth: 0.2 });
  };
  return { obj: makeCard(pts, { ...cardOpts(seed, 52), paint }), size: 0.5 };
}

function postsPiece(seed) {                     // three training logs
  const pts = fromDrawing((g) => { [[-0.9, 1.7], [0, 2.0], [0.9, 1.55]].forEach(([x, h]) => { g.fillRect(x - 0.24, 0, 0.48, h); g.beginPath(); g.ellipse(x, h, 0.24, 0.1, 0, 0, 7); g.fill(); }); g.fillRect(-1.1, 0, 2.2, 0.15); }, { w: 2.8, h: 2.3, res: 34, name: 'posts' });
  const paint = (P) => {
    P.fill('#9a6b45');
    P.layer((g) => [[-0.9, 1.7], [0, 2.0], [0.9, 1.55]].forEach(([x, h]) => g.fillRect(x - 0.24, 0, 0.48, h)), '#b07c50', { depth: 0.5 });
    P.layer((g) => [[-0.9, 1.7], [0, 2.0], [0.9, 1.55]].forEach(([x, h]) => g.fillRect(x - 0.26, h * 0.55, 0.52, 0.16)), '#e9dcc0', { depth: 0.3 });
    P.marks('hatch', { color: '#6d4a2e', alpha: 0.35, width: 1.4, size: 0.07, angle: 1.4 });
  };
  return { obj: makeCard(pts, { ...cardOpts(seed, 50), paint }), size: 0.35 };
}

function bannerPiece(seed, title, sub) {        // the title card on the first page
  const w = 7.4, h = 2.3;
  const pts = [[-w / 2, 0.4], [-w / 2 + 0.5, 0], [w / 2 - 0.5, 0], [w / 2, 0.4], [w / 2 - 0.35, h * 0.5], [w / 2, h - 0.2], [w / 2 - 0.5, h], [-w / 2 + 0.5, h], [-w / 2, h - 0.2], [-w / 2 + 0.35, h * 0.5]];
  const paint = (P) => {
    P.fill('#b8432f');
    P.layer([[-w / 2 + 0.55, 0.22], [w / 2 - 0.55, 0.22], [w / 2 - 0.55, h - 0.22], [-w / 2 + 0.55, h - 0.22]], CREAM, { depth: 0.6, rim: 0.5 });
    P.draw((g) => { text(g, title, 0, h * 0.58, 0.5, '"Yuji Syuku", serif', '#3a291c'); text(g, sub, 0, h * 0.26, 0.3, 'Kalam, cursive', '#b8432f'); });
  };
  return { obj: makeCard(pts, { ...cardOpts(seed, 80), paint, folds: (x0, y0, x1, y1) => Math.abs(y0) < 1e-6 && Math.abs(y1) < 1e-6 }), size: 0.6 };
}

function ridgePiece(seed, w, h, base) {         // far mountains: one wide card with stepped layered ridges
  const pts = shape.hill(rng(seed), { w, h, bumps: 3 });
  const paint = (P) => {
    P.fill(base);
    for (let k = 1; k <= 3; k++) P.layer(shape.hill(rng(seed + k), { w, h: h * (1 - k * 0.22), bumps: 3 + k }), shade(base, k * 0.06), { depth: 0.7, rim: 0.4 });
    P.marks('dab', { color: shade(base, 0.3), alpha: 0.5, size: 0.05, density: 0.3 });
  };
  return { obj: makeCard(pts, { ...cardOpts(seed, 28), paint }), size: 0.9 };
}

function pillarPiece(seed) {                    // a broken stone pillar for the battlefield
  const pts = [[-0.45, 0], [0.45, 0], [0.42, 1.9], [0.15, 2.3], [0.05, 1.95], [-0.2, 2.5], [-0.42, 2.1]];
  const paint = (P) => { P.fill('#8b8898'); P.layer([[-0.3, 0], [0, 0], [0, 2.0], [-0.3, 2.2]], '#a3a0b0', { depth: 0.5 }); P.marks('tick', { color: '#4e4b5c', alpha: 0.6, size: 0.12, density: 0.6 }); };
  return { obj: makeCard(pts, { ...cardOpts(seed, 50), paint }), size: 0.35 };
}

function flagPiece(seed, color) {               // a clan banner on a pole
  const pts = [[-0.08, 0], [0.08, 0], [0.08, 3.1], [1.25, 3.0], [1.15, 2.4], [1.25, 1.75], [0.08, 1.85], [0.08, 3.3], [-0.08, 3.3]];
  const paint = (P) => { P.fill('#6d4a2e'); P.layer([[0.08, 3.1], [1.25, 3.0], [1.15, 2.4], [1.25, 1.75], [0.08, 1.85]], color, { depth: 0.6 }); P.layer((g) => { g.beginPath(); g.arc(0.62, 2.45, 0.2, 0, 7); g.fill(); }, CREAM, { depth: 0.3 }); };
  return { obj: makeCard(pts, { ...cardOpts(seed, 56), paint }), size: 0.3 };
}

// ------------------------------------------------------------------------------------------------ chapters
// ground(P): page prints in SPREAD coordinates: x -13..13 across both pages, y = -z (far = +5).
// pops: [kind, x, z, ...args]. x < 0 sits on the left page, x > 0 on the right; nothing straddles the gutter.
const MOODS = {
  day: { key: '#ffdcb2', ki: 3.0, fill: '#f2dcc2', fi: 0.95, sky: '#fff0da', si: 0.42, leak: '#a0602c', exposure: 0.8, shadowTint: '#3a200c', ao: '#5a3214', life: { color: '#f2b5c0', kind: 'petal' } },
  mist: { key: '#f8e2b6', ki: 2.8, fill: '#a8c4b2', fi: 1.0, sky: '#eef3e0', si: 0.45, leak: '#44685c', exposure: 0.82, shadowTint: '#1c3028', ao: '#2c4a40', life: { color: '#9db86a', kind: 'leaf' } },
  dusk: { key: '#ffb38a', ki: 2.5, fill: '#6f63a8', fi: 1.0, sky: '#d9b8d0', si: 0.35, leak: '#6a4a8a', exposure: 0.86, shadowTint: '#2a1838', ao: '#3a2450', life: { color: '#c8582e', kind: 'leaf' } },
  night: { key: '#c8d6ff', ki: 1.8, fill: '#7890d0', fi: 0.9, sky: '#8090c0', si: 0.32, leak: '#26368a', exposure: 0.95, shadowTint: '#0c1436', ao: '#1a2350', life: { color: '#ffe27a', kind: 'firefly' } },
  golden: { key: '#ffc890', ki: 3.0, fill: '#b9bcd8', fi: 0.9, sky: '#ffe8c8', si: 0.4, leak: '#8f5034', exposure: 0.8, shadowTint: '#3a1c0c', ao: '#5a2c14', life: { color: '#fff2d0', kind: 'petal' } },
};

const CHAPTERS = [
  { num: 'A pop-up storybook', title: 'The Shinobi Chronicle', text: 'Turn the page to begin. Tap any ninja to say hello.', mood: 'day',
    ground(P, left) {
      if (left) {   // the endpaper: indigo with printed swirls, and a bookplate
        P.fill('#2c3b63');
        P.marks('wave', { color: '#46598a', alpha: 0.8, size: 0.05, density: 0.9, width: 2 });
        P.layer([[-10.3, -3.3], [-2.7, -3.3], [-2.7, 3.3], [-10.3, 3.3]], CREAM, { depth: 1, rim: 0.6 });
        P.draw((g) => {
          text(g, 'this book belongs to', -6.5, 2.1, 0.42, 'Kalam, cursive', '#7a5a40');
          text(g, 'a future Hokage', -6.5, 1.1, 0.8, '"Yuji Syuku", serif', '#b8432f');
          g.strokeStyle = '#b8a688'; g.lineWidth = 0.04; g.beginPath(); g.moveTo(-9.3, 0.3); g.lineTo(-3.7, 0.3); g.stroke();
          text(g, 'pull the corner, turn the page,', -6.5, -1.1, 0.34, 'Kalam, cursive', '#5a3e2a');
          text(g, 'and watch the world fold up.', -6.5, -1.75, 0.34, 'Kalam, cursive', '#5a3e2a');
          text(g, '© 2026 Ayush Singhal', -6.5, -2.75, 0.26, 'Kalam, cursive', '#9a8a70');
        });
        return;
      }
      P.fill('#e8dcbc');
      P.layer(blob(11, 6.5, -3.4, 7.5, 2.4, 9, 0.12), '#bfc58e', { depth: 0.8, rim: 0.4 });
      P.layer(blob(12, 4.2, -4.4, 4.5, 1.4, 7, 0.15), '#a9b678', { depth: 0.7 });
      P.marks('leaf', { color: '#8ea06a', alpha: 0.6, size: 0.02, density: 0.5, region: { x0: 0, y0: -5, x1: 13, y1: -1.5 } });
      P.marks('dot', { color: '#e9a3a9', alpha: 0.9, size: 0.03, density: 0.25, region: { x0: 0.5, y0: -5, x1: 13, y1: -2 } });
      P.layer((g) => { g.beginPath(); g.arc(10.4, 3.2, 1.0, 0, 7); g.fill(); }, '#f2c46a', { depth: 0.6 });
      scatter(P, '#d6c6a0', 40, 0.08, 7, { x0: 0, y0: -1, x1: 13, y1: 5 });
    },
    pops: [['banner', 6.5, -2.9], ['tree', 1.6, -3.4, { h: 4.4 }], ['tree', 11.6, -3.0, { h: 4.0, crown: '#86a35a' }], ['bush', 2.8, 2.6], ['bush', 11.2, 2.9],
      ['char', 'naruto', 5.2, 2.2, 3.2], ['char', 'sasuke', 8.0, 1.8, 3.2], ['char', 'sakura', 3.0, 0.9, 3.1], ['char', 'kakashi', 10.3, 0.6, 3.5]] },

  { num: 'Chapter one', title: 'The Hidden Leaf', text: 'Morning in the village: noodle steam, busy lanes, and one ninja already late for training.', mood: 'day',
    ground(P) {
      P.fill('#e3d3a8');
      [[-10, 2.5, 3.2, 1.8], [-4, -3.6, 3.5, 1.4], [9.5, -3.3, 3.5, 1.7], [4.5, 3.4, 3, 1.5], [-11.5, -2.8, 1.6, 1.8]].forEach(([x, y, rx, ry], i) => P.layer(blob(20 + i, x, y, rx, ry, 8, 0.14), i % 2 ? '#b5bf86' : '#a7b678', { depth: 0.7, rim: 0.3 }));
      P.marks('leaf', { color: '#8ea06a', alpha: 0.5, size: 0.015, density: 0.3 });
      const road = curve([[-14, -1.2], [-8, 0.6], [-2, -0.4], [3, 0.8], [8, -0.2], [14, 1.0]]);
      P.layer(band(road, 1.15, 0.1, 5), '#cfac7b', { depth: 0.6, rim: 0.6 });
      P.layer(band(road, 0.4, 0.2, 6), '#d9bb8c', { depth: 0.3, shadow: 0.4 });
      scatter(P, '#b8936a', 70, 0.09, 8, { x0: -13, y0: -1.5, x1: 13, y1: 1.6 });
      P.marks('dot', { color: '#e8a0a8', alpha: 0.9, size: 0.012, density: 0.25 });
    },
    pops: [['house', -9.5, -3.2, { roof: '#4f8a8b' }], ['house', -4.6, -3.4, { roof: '#b9553d', w: 2.8 }], ['house', 6.0, -3.5, { roof: '#c9973d', curtain: '#3f6f8a' }], ['house', 10.5, -3.0, { roof: '#4f8a8b', w: 2.6 }],
      ['stand', 2.3, -3.0], ['tree', -12.0, 0.0, { h: 3.8 }], ['tree', -1.6, -3.9, { h: 4.6 }], ['tree', 12.0, 2.6, { h: 4.0, crown: '#86a35a' }], ['lantern', -7.0, -1.6], ['lantern', 4.4, -1.4],
      ['bush', -11.0, 3.6], ['bush', 1.5, 3.8], ['bush', 8.6, 3.9], ['rock', -6.2, 3.6, 1.4, 0.8],
      ['char', 'naruto', -2.8, 1.8, 3.1], ['char', 'hinata', -6.0, 1.2, 3.0], ['char', 'iruka', 2.9, 0.8, 3.1], ['char', 'choji', 6.6, 1.7, 3.0], ['char', 'shikamaru', 9.0, 1.0, 3.1], ['char', 'ino', -9.6, 1.6, 3.0], ['char', 'boruto', 4.8, 3.0, 2.7]] },

  { num: 'Chapter two', title: 'The Bamboo Forest', text: 'Sweat, sparring and youthful spirit beneath a thousand green stalks.', mood: 'mist',
    ground(P) {
      P.fill('#c3c896');
      [[-9, 3, 4, 1.6], [7, 3.4, 5, 1.4], [-3, -3.8, 4, 1.2], [10, -3.6, 3, 1.4]].forEach(([x, y, rx, ry], i) => P.layer(blob(40 + i, x, y, rx, ry, 9, 0.14), shade('#c3c896', -0.08 - i * 0.02), { depth: 0.6 }));
      P.marks('leaf', { color: '#94a66a', alpha: 0.55, size: 0.018, density: 0.5 });
      const stream = curve([[-14, 0.6], [-7, -0.6], [-1, 0.4], [5, -0.8], [14, 0.2]]);
      P.layer(band(stream, 1.0, 0.12, 9), '#9fbcc0', { depth: 0.7, rim: 0.7 });
      P.layer(band(stream, 0.55, 0.2, 10), '#b6d0cf', { depth: 0.3, shadow: 0.3 });
      P.marks('wave', { color: '#f4f6ee', alpha: 0.7, size: 0.012, density: 0.5, width: 1.5, region: { x0: -13, y0: -1.4, x1: 13, y1: 1.2 } });
      P.layer((g) => [[-4.2, -0.2], [-3.0, 0.15], [-1.8, 0.4]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 0.42, 0.3, 0.3, 0, 7); g.fill(); }), '#b9b3a4', { depth: 0.5 });
      scatter(P, '#a9ae7c', 60, 0.08, 12);
    },
    pops: [['bamboo', -12.0, -3.0, 6.8], ['bamboo', -8.0, -4.0, 7.2], ['bamboo', -3.4, -4.1, 6.4], ['bamboo', 3.0, -4.0, 7.0], ['bamboo', 7.6, -3.8, 6.6], ['bamboo', 11.6, -2.6, 7.4], ['bamboo', -12.2, 3.0, 5.8],
      ['posts', 0.0 + 9.6, 2.9], ['rock', -6.4, 3.8, 1.8, 1.0, '#9fa08e'], ['rock', 5.4, 3.9, 1.4, 0.8, '#9fa08e'], ['bush', -1.5, 3.9, 1.7, '#7f9c58', null], ['rock', 1.6, -2.4, 1.2, 0.7, '#a7a594'],
      ['char', 'lee', -7.4, 2.0, 3.0], ['char', 'guy', -4.3, 2.4, 3.2], ['char', 'neji', 2.8, 1.8, 3.1], ['char', 'tenten', 5.6, 2.2, 3.0], ['char', 'yamato', -10.4, -1.5, 3.2],
      ['char', 'sai', 9.4, -1.0, 3.0], ['char', 'asuma', -1.4, -2.3, 3.2], ['char', 'kurenai', 11.4, 0.8, 3.1]] },

  { num: 'Chapter three', title: 'Shadows at Dusk', text: 'Red clouds gather at the old shrine. The rogue ninja are on the move.', mood: 'dusk',
    ground(P) {
      P.fill('#c9b3ad');
      P.layer((g) => { for (let y = -4.6; y < 5; y += 1.1) for (let x = -12.8 + ((y * 10) % 2 ? 0.5 : 0); x < 13; x += 1.3) g.fillRect(x, y, 1.18, 0.98); }, '#d4c0b9', { depth: 0.35, shade: 0.3 });
      const path = curve([[0, -5.5], [0.4, -2], [-0.3, 1.5], [0.2, 5.5]]);
      P.layer(band(path, 1.6, 0.06, 13), '#b9a39c', { depth: 0.6, rim: 0.5 });
      [[-10.5, 3.6], [-6, -3.8], [8, 3.7], [11, -3.4], [-12, -1.0]].forEach(([x, y], i) => {
        P.layer(blob(60 + i, x, y, 1.8, 0.9, 8, 0.2), '#8f7d6e', { depth: 0.5 });
        P.marks('dab', { color: '#b8432f', alpha: 0.95, size: 0.035, density: 1.6, region: { x0: x - 1.6, y0: y - 0.8, x1: x + 1.6, y1: y + 0.8 } });
      });
      scatter(P, '#a78f88', 50, 0.08, 14);
    },
    pops: [['torii', 0, -3.6], ['lantern', -2.4, -1.2, true], ['lantern', 2.4, -1.2, true], ['lantern', -2.4, 2.6, true], ['lantern', 2.4, 2.6, true],
      ['tree', -11.6, -3.6, { h: 4.4, crown: '#b8582e', accent: '#e8a04a' }], ['tree', 11.8, -3.0, { h: 4.0, crown: '#a8442a', accent: '#e8a04a' }], ['rock', -8.6, -3.9, 1.6, 0.9, '#8e8290'], ['rock', 8.8, -4.0, 1.4, 0.8, '#8e8290'],
      ['char', 'pain', -5.0, -2.2, 3.4], ['char', 'konan', 5.0, -2.4, 3.2], ['char', 'itachi', -4.6, 1.0, 3.2], ['char', 'kisame', -7.6, 0.4, 3.5], ['char', 'deidara', 4.6, 1.2, 3.2],
      ['char', 'sasori', 7.6, 0.2, 3.1], ['char', 'hidan', -10.4, 1.6, 3.3], ['char', 'kakuzu', 10.6, 1.6, 3.3], ['char', 'tobi', -1.6, 3.6, 3.0], ['char', 'orochimaru', 1.7, 3.8, 3.1]] },

  { num: 'Chapter four', title: 'The Final Battle', text: 'Tailed beasts and giant warriors clash beneath a full moon.', mood: 'night',
    ground(P) {
      P.fill('#8f8fa3');
      [[-6.5, 0, 4.8, 3.4], [6.5, 0.2, 4.6, 3.2]].forEach(([x, y, rx, ry], i) => {
        P.layer(blob(80 + i, x, y, rx, ry, 10, 0.12), '#7d7c92', { depth: 0.8, rim: 0.5 });
        P.layer(blob(82 + i, x + 0.3, y - 0.2, rx * 0.66, ry * 0.62, 9, 0.12), '#6d6c84', { depth: 0.6 });
      });
      P.layer((g) => { g.beginPath(); g.ellipse(-6.2, -0.2, 2.2, 1.3, 0, 0, 7); g.fill(); }, '#ffb21e', { depth: 0.3, alpha: 0.35 });
      P.layer((g) => { g.beginPath(); g.ellipse(6.6, 0, 2.0, 1.2, 0, 0, 7); g.fill(); }, '#a874e0', { depth: 0.3, alpha: 0.35 });
      P.glow((g) => { g.globalAlpha = 0.5; g.beginPath(); g.ellipse(-6.2, -0.2, 1.8, 1.0, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(6.6, 0, 1.6, 0.9, 0, 0, 7); g.fill(); });
      P.marks('tick', { color: '#4e4b5c', alpha: 0.6, size: 0.02, density: 0.5, width: 1.6 });
      scatter(P, '#a3a2b4', 80, 0.1, 16);
    },
    pops: [['char', 'kurama', 7.4, -2.8, 5.3], ['char', 'susanoo', -7.2, -2.8, 5.3], ['char', 'madara', -11.0, -0.6, 3.4], ['char', 'obito_juubi', -3.4, -1.0, 3.3],
      ['char', 'naruto_sixpaths', 3.4, 1.2, 3.4], ['char', 'sasuke_rinne', -4.0, 2.0, 3.3], ['char', 'naruto_kcm', 10.8, 1.6, 3.2], ['char', 'sasuke_cloak', -8.6, 2.6, 3.2], ['char', 'naruto_sage', 6.8, 3.2, 3.2],
      ['pillar', -12.0, -3.8], ['pillar', 11.8, -3.6], ['rock', -1.4, -3.6, 1.6, 0.9, '#7f7d90'], ['rock', 1.6, 3.9, 1.8, 1.0, '#7f7d90'], ['rock', 12.0, 4.0, 1.3, 0.7, '#7f7d90'], ['rock', -12.0, 3.9, 1.5, 0.8, '#7f7d90']] },

  { num: 'Chapter five', title: 'Legends of the Leaf', text: 'Every generation, side by side. The story goes on. The End.', mood: 'golden',
    ground(P) {
      P.fill('#e8cf9e');
      P.layer((g) => { for (let y = -4.8; y < 2.5; y += 0.9) for (let x = -12.8 + ((Math.round(y / 0.9)) % 2 ? 0.55 : 0); x < 13; x += 1.1) g.fillRect(x, y, 1.0, 0.8); }, '#efd9ac', { depth: 0.3, shade: 0.3 });
      P.layer(blob(90, 0, 3.8, 13.5, 1.6, 12, 0.1), '#b5bf86', { depth: 0.7, rim: 0.4 });
      P.marks('dot', { color: '#f2c46a', alpha: 0.9, size: 0.012, density: 0.3, region: { x0: -13, y0: 2.6, x1: 13, y1: 5 } });
      P.layer((g) => { g.beginPath(); g.arc(0, -1.2, 2.2, 0, 7); g.fill(); }, '#d9b47a', { depth: 0.5, rim: 0.5 });
      P.layer((g) => { g.beginPath(); g.arc(0, -1.2, 1.4, 0, 7); g.fill(); }, '#b8432f', { depth: 0.4 });
      scatter(P, '#d2b47e', 50, 0.08, 18);
    },
    pops: [['ridge', -6.8, -4.4, 11.5, 3.6, '#b39a7a'], ['ridge', 6.8, -4.4, 11.5, 3.2, '#a89072'], ['house', -10.6, -2.8, { roof: '#b8432f', wall: '#e9c9a0', w: 2.4 }], ['house', 10.6, -2.8, { roof: '#b8432f', wall: '#e9c9a0', w: 2.4 }],
      ['flag', -2.6, -2.8, '#b8432f'], ['flag', 1.6, -2.8, '#2c3b63'],
      ['char', 'hashirama', -8.4, -0.6, 3.2], ['char', 'tobirama', -5.6, -0.8, 3.2], ['char', 'hiruzen', -2.8, -0.4, 3.2], ['char', 'minato', 2.9, -0.4, 3.3], ['char', 'tsunade', 5.6, -0.8, 3.2],
      ['char', 'kakashi', 8.4, -0.6, 3.4], ['char', 'naruto', -1.6, 2.6, 3.3], ['char', 'jiraiya', -11.4, 1.6, 3.5], ['char', 'kushina', -4.6, 2.6, 3.2], ['char', 'gaara', 4.4, 2.6, 3.1],
      ['char', 'sakura', 1.7, 2.9, 3.1], ['char', 'sasuke', 7.4, 2.4, 3.2], ['char', 'onoki', 11.2, 1.8, 2.8], ['char', 'kawaki', -8.2, 3.6, 2.9], ['char', 'boruto', 10.0, 3.9, 2.8]] },
];

const BUILDERS = {
  char: (seed, key, h) => charPiece(key, h, seed), tree: (seed, o) => treePiece(seed, o), bamboo: (seed, h) => bambooPiece(seed, h), rock: (seed, w, h, c) => rockPiece(seed, w, h, c),
  bush: (seed, w, c, a) => bushPiece(seed, w, c, a), lantern: (seed, glow) => lanternPiece(seed, glow), torii: (seed) => toriiPiece(seed), house: (seed, o) => housePiece(seed, o),
  stand: (seed) => standPiece(seed), posts: (seed) => postsPiece(seed), banner: (seed) => bannerPiece(seed, 'The Shinobi Chronicle', 'a pop-up storybook'),
  ridge: (seed, w, h, c) => ridgePiece(seed, w, h, c), pillar: (seed) => pillarPiece(seed), flag: (seed, c) => flagPiece(seed, c),
};

// ------------------------------------------------------------------------------------------------ the book
// sheets[0] is the cover; sheets[k] (k >= 1) carries chapter k-1's RIGHT page on its front and chapter k's LEFT page on
// its back. Spread k shows sheets[k] turned (left) and sheets[k+1] unturned (right). Pops ride their page's sheet.
const book = new THREE.Group(); scene.add(book);
const boardMat = (c) => { const m = new THREE.MeshLambertMaterial({ color: c, map: paper.map }); return m; };
const edgeTex = (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#efe4cc'; g.fillRect(0, 0, 8, 64); g.fillStyle = '#d2c3a2'; for (let y = 0; y < 64; y += 3) g.fillRect(0, y, 8, 1); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 6); return t; })();
const blockMat = new THREE.MeshLambertMaterial({ map: edgeTex, color: '#ffffff' });
const coverCol = '#2c3b63';
function slab(w, h, d, mat) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = m.receiveShadow = true; return m; }
// back board + right page block (always there); left board + block grow in as the cover opens
const backBoard = slab(PW + MARGIN, BOARD, PD + 2 * MARGIN, boardMat(coverCol)); backBoard.position.set((PW + MARGIN) / 2, BOARD / 2, 0); book.add(backBoard);
const rightBlock = slab(PW - 0.05, TOP - BOARD - 0.02, PD - 0.1, blockMat); rightBlock.position.set(PW / 2, BOARD + (TOP - BOARD) / 2 - 0.01, 0); book.add(rightBlock);
// the left side (front board + pages) grows up from the desk as the cover swings over, so the endpaper lands level
const leftSide = new THREE.Group(); book.add(leftSide);
const leftBoard = slab(PW + MARGIN, BOARD, PD + 2 * MARGIN, boardMat(coverCol)); leftBoard.position.set(-(PW + MARGIN) / 2, BOARD / 2, 0); leftSide.add(leftBoard);
const leftPages = slab(PW - 0.05, TOP - BOARD - 0.02, PD - 0.1, blockMat); leftPages.position.set(-PW / 2, BOARD + (TOP - BOARD) / 2 - 0.01, 0); leftSide.add(leftPages);
leftSide.scale.y = 0.001; leftSide.visible = false;
const leftBlock = { scale: { set y(v) { leftSide.scale.y = v; leftSide.visible = v > 0.01; } } };
const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, PD + 2 * MARGIN, 16, 1, false, Math.PI / 2, Math.PI), boardMat(shade(coverCol, -0.15)));
spine.rotation.x = Math.PI / 2; spine.position.set(0, 0.3, 0); spine.scale.set(1, 1, 0.6); book.add(spine);

const sheets = [];
function pageCard(x0, x1, paint, seed) {
  const pts = [[x0, -PD / 2], [x1, -PD / 2], [x1, PD / 2], [x0, PD / 2]];
  const m = makeCard(pts, { paper, seed, thickness: SHEET_T, edgeWidth: 0, contact: null, pxPerUnit: 64, back: false, paint, folds: () => true, glowColor: '#ffb84a', glow: 0.6 });
  m.rotation.x = -Math.PI / 2;
  return m;
}
function makeSheet(k) {
  const g = new THREE.Group(); g.position.set(0, TOP, 0); g.visible = k === 0; book.add(g);   // shown only by showSheets
  const backFrame = new THREE.Group(); backFrame.rotation.z = Math.PI; g.add(backFrame);
  const frontPops = new THREE.Group(); frontPops.position.y = SHEET_T; g.add(frontPops);
  const backPops = new THREE.Group(); backPops.position.y = SHEET_T; backFrame.add(backPops);
  const s = { k, g, backFrame, frontPops, backPops, built: false, angle: 0, visible: true };
  sheets[k] = s;
  return s;
}
// the cover: a cloth board with a printed title panel and the hero on it
function buildCover() {
  const s = makeSheet(0);
  const board = slab(PW + MARGIN, BOARD, PD + 2 * MARGIN, boardMat(coverCol)); board.position.set((PW + MARGIN) / 2, BOARD / 2, 0); s.g.add(board);
  const art = pageCard(0.6, PW - 0.6, (P) => {
    P.fill('#33467a');
    P.marks('wave', { color: '#3f5590', alpha: 0.9, size: 0.06, density: 0.8, width: 2 });
    P.layer([[1.4, -3.9], [PW - 1.4, -3.9], [PW - 1.4, 3.9], [1.4, 3.9]], CREAM, { depth: 1.2, rim: 0.7 });
    P.layer([[1.8, 1.3], [PW - 1.8, 1.3], [PW - 1.8, 3.4], [1.8, 3.4]], '#b8432f', { depth: 0.8 });
    P.draw((g) => { text(g, 'The Shinobi Chronicle', PW / 2, 2.45, 0.78, '"Yuji Syuku", serif', CREAM); text(g, 'a pop-up storybook  ·  six chapters', PW / 2, 1.65, 0.3, 'Kalam, cursive', '#ffe3c8'); });
    P.layer((g) => { drawSprite(g, 'naruto', PW / 2 - 2.6, -3.5, 2.6, 3.0); drawSprite(g, 'sasuke', PW / 2, -3.5, 2.08, 3.0); drawSprite(g, 'kurama', PW / 2 + 3.0, -3.5, 4.5, 3.0); }, '#000', { depth: 0.6 });
    P.draw((g) => text(g, 'open me', PW / 2, -3.65 + 0.0, 0.3, 'Kalam, cursive', '#7a5a40'));
  }, 901);
  art.position.set(0, BOARD + SHEET_T / 2 + 0.002, 0); s.g.add(art);
  // the inside of the cover is chapter 0's left page (the endpaper)
  const inside = pageCard(-PW, 0, (P) => CHAPTERS[0].ground(P, true), 902);
  inside.position.set(0, SHEET_T / 2, 0);
  s.backFrame.add(inside);
  s.board = board; s.art = art;
  s.cover = true;
  return s;
}

const pops = CHAPTERS.map(() => []);   // per spread: { h, x, z, pick, delay }
async function buildPiece(spread, spec, seed) {
  const [kind, ...rest] = spec;
  let args, x, z;
  if (kind === 'char') { const [key, px, pz, h] = rest; x = px; z = pz; args = [key, h]; }
  else { [x, z, ...args] = rest; }
  const piece = BUILDERS[kind](seed, ...args);
  const left = x < 0;
  const yaw = (rng(seed)() - 0.5) * 0.24 + (left ? 0.06 : -0.06);
  const h = hinge(piece.obj, { at: new THREE.Vector3(x, 0, z), yaw, open: 0, size: piece.size, rest: (rng(seed + 9)() - 0.5) * 0.06 });
  const parent = left ? sheets[spread].backPops : sheets[spread + 1].frontPops;
  parent.add(h.group);
  h.update(0);
  h.group.visible = false;
  const rec = { h, x, z, kind, pick: piece.pick, wob: 0, wobT: 9 };
  if (piece.pick) piece.pick.userData.rec = rec;
  pops[spread].push(rec);
}
const frame = () => new Promise((r) => setTimeout(r, 0));
const builtSpread = [];
async function buildSpread(i) {
  if (builtSpread[i]) return builtSpread[i];
  builtSpread[i] = (async () => {
    if (i > 0) await buildSpread(i - 1);       // sheets are made in order
    const ch = CHAPTERS[i];
    if (!sheets[i + 1]) makeSheet(i + 1);
    // right page of chapter i on the front of sheet i+1; left page of chapter i on the back of sheet i (built with sheet i)
    if (i > 0) { const lp = pageCard(-PW, 0, (P) => ch.ground(P, true), 1000 + i * 10); lp.position.y = SHEET_T / 2; sheets[i].backFrame.add(lp); await frame(); }
    const rp = pageCard(0, PW, (P) => ch.ground(P, false), 1001 + i * 10); rp.position.y = SHEET_T / 2; sheets[i + 1].g.add(rp); await frame();
    let seed = 100 + i * 100;
    for (const spec of ch.pops) { await buildPiece(i, spec, seed++); await frame(); }
    // nearest first (cards fold back), small stagger
    pops[i].sort((a, b) => b.z - a.z).forEach((p, n) => { p.delay = 0.12 + n * 0.05; });
    return true;
  })();
  return builtSpread[i];
}

// ------------------------------------------------------------------------------------------------ page state
let cur = -1;          // -1 = closed
let busy = false;
const flips = [];      // { s, from, to, t, dur, done }
// only the sheets in `list` are drawn; the turning one rides a hair above the others so nothing z-fights
function showSheets(list, flipping = null) {
  sheets.forEach((s, k) => { if (!s) return; s.g.visible = list.includes(k); s.g.position.y = TOP + (s === flipping ? SHEET_T + 0.04 : 0); });
}
const setSheetRoles = () => showSheets(cur < 0 ? [0] : [cur, cur + 1]);
function riseSpread(i, up) {
  const list = pops[i];
  const n = list.length;
  list.forEach((p, k) => {
    p.h.group.visible = true;
    p.h.set(up ? 1 : 0, up ? p.delay : 0.02 + (n - 1 - k) * 0.025);
  });
  if (up) {
    // one flap per gesture group, panned toward where the cards are
    [0.15, 0.55, 1.0].forEach((d, j) => setTimeout(() => sound.flap({ size: 0.45 + j * 0.1, up: true, pan: (j - 1) * 0.5, key: 'rise' + i + j }), d * 1000));
  } else sound.flap({ size: 0.4, up: false, key: 'fall' + i + Date.now() });
}
function flip(s, from, to, dur = 1.0) {
  return new Promise((res) => { flips.push({ s, from, to, t: 0, dur, done: res }); sound.flap({ size: 0.95, up: from < to, key: 'turn' + Date.now() }); });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function go(dir) {
  if (busy) return;
  const target = cur + dir;
  if (target < -1 || target > CHAPTERS.length - 1) return;
  busy = true; hideBubble();
  $('caption').classList.add('hide');
  if (target >= 0) { if (!builtSpread[target]) $('hint').textContent = 'printing the next page…'; await buildSpread(target); }
  if (cur >= 0) { riseSpread(cur, false); await wait(650); pops[cur].forEach((p) => { p.h.group.visible = false; }); }
  // forward: sheet cur+1 turns right -> left over sheet cur, revealing cur+2; back: sheet cur turns left -> right
  const fs = dir > 0 ? sheets[cur + 1] : sheets[cur];
  showSheets(dir > 0 ? [cur, cur + 1, cur + 2] : [cur - 1, cur, cur + 1], fs);
  if (fs.cover) fs.board.visible = true;
  await flip(fs, dir > 0 ? 0 : Math.PI, dir > 0 ? Math.PI : 0);
  cur = target;
  setSheetRoles();
  sheets[0].board.visible = cur < 0;
  applyChapter();
  if (cur >= 0) { riseSpread(cur, true); await wait(400); }
  busy = false;
  // print the next chapter in the background while this one is read
  if (cur + 1 < CHAPTERS.length) buildSpread(cur + 1);
}

// ------------------------------------------------------------------------------------------------ mood, camera, life
const moodNow = { ...MOODS.day };
let moodTarget = MOODS.day;
const lerpC = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
function applyMood(m) {
  lights.key.color.set(m.key); lights.key.intensity = m.ki;
  lights.fill.color.set(m.fill); lights.fill.intensity = m.fi;
  lights.sky.color.set(m.sky); lights.sky.intensity = m.si;
  PAPER_LIGHT.leak.value.set(m.leak);
  post.o.exposure = m.exposure; post.o.shadowTint = m.shadowTint; post.o.aoTint = m.ao; post.apply();
}
function stepMood(dt) {
  const t = Math.min(1, dt * 1.6);
  for (const k of ['key', 'fill', 'sky', 'leak', 'shadowTint', 'ao']) moodNow[k] = lerpC(moodNow[k], moodTarget[k], t);
  for (const k of ['ki', 'fi', 'si', 'exposure']) moodNow[k] += (moodTarget[k] - moodNow[k]) * t;
  applyMood(moodNow);
}
function applyChapter() {
  const ch = CHAPTERS[Math.max(0, cur)];
  moodTarget = MOODS[ch.mood];
  if (cur >= 0) { $('cNum').textContent = ch.num; $('cTitle').textContent = ch.title; $('cText').textContent = ch.text; $('caption').classList.remove('hide'); }
  $('prev').disabled = cur < 0; $('next').disabled = cur >= CHAPTERS.length - 1;
  $('hint').textContent = 'click the book to open it';
  $('hint').style.opacity = cur < 0 ? 0.85 : 0;
  life.setKind(moodTarget.life);
}

// camera: frames the cover when closed, the whole spread when open; a little parallax from the pointer
const camT = { x: PW / 2 + 0.2, d: 1 }, camNow = { x: PW / 2 + 0.2, d: 1 };
const par = { x: 0, y: 0 }, parNow = { x: 0, y: 0 };
let zoom = 1;
function placeCamera(dt) {
  camT.x = cur < 0 && !flips.length ? PW / 2 + 0.2 : 0;
  const k = Math.min(1, dt * 2.2);
  camNow.x += (camT.x - camNow.x) * k;
  parNow.x += (par.x - parNow.x) * Math.min(1, dt * 3); parNow.y += (par.y - parNow.y) * Math.min(1, dt * 3);
  const aspect = innerWidth / innerHeight, half = cur < 0 && !flips.length ? PW / 2 + 1.6 : PW + 1.6;
  const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect;
  const want = Math.max(half / tanH, (PD + 6) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 0.95) * zoom;
  camNow.d += (want - camNow.d) * (camNow.d === 1 ? 1 : k);
  const pitch = THREE.MathUtils.degToRad(52 + parNow.y * 3), yaw = parNow.x * 0.06;
  const tgt = new THREE.Vector3(camNow.x, TOP + 0.8, 2.2);
  camera.position.set(tgt.x + Math.sin(yaw) * Math.cos(pitch) * camNow.d, tgt.y + Math.sin(pitch) * camNow.d, tgt.z + Math.cos(yaw) * Math.cos(pitch) * camNow.d);
  camera.lookAt(tgt);
  post.focus.copy(tgt).add(new THREE.Vector3(0, 0.6, 0.5));
}

// life: small paper bits drifting across the book (petals, leaves, fireflies), on wind
const life = (() => {
  const N = 34, geo = new THREE.PlaneGeometry(0.22, 0.14);
  const mat = new THREE.MeshLambertMaterial({ color: '#f2b5c0', side: THREE.DoubleSide, map: paper.map });
  const mesh = new THREE.InstancedMesh(geo, mat, N); mesh.castShadow = true; scene.add(mesh);
  const r = rng(77), bits = Array.from({ length: N }, () => ({ x: -16 + r() * 32, y: 2 + r() * 7, z: -6 + r() * 12, s: r() * 6, v: 0.5 + r() * 0.7 }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3();
  let kind = 'petal';
  return {
    setKind(l) { kind = l.kind; mat.color.set(l.color); if (kind === 'firefly') { mat.emissive.set(l.color); mat.emissiveIntensity = 2.2; } else { mat.emissive.set('#000'); } },
    update(dt, t) {
      mesh.visible = cur >= 0;
      bits.forEach((b, i) => {
        if (kind === 'firefly') { b.x += Math.sin(t * 0.7 + b.s) * dt * 0.6; b.z += Math.cos(t * 0.5 + b.s * 2) * dt * 0.5; b.y = 2.2 + Math.sin(t * 0.9 + b.s) * 1.2 + (b.s % 1) * 3; if (Math.abs(b.x) > 14) b.x = -b.x * 0.9; }
        else { b.x += dt * (1.1 + b.v); b.y -= dt * 0.35 * b.v; b.z += Math.sin(t + b.s) * dt * 0.3; if (b.x > 16 || b.y < TOP + 0.2) { b.x = -16 - r() * 4; b.y = 3 + r() * 6; b.z = -5 + r() * 10; } }
        e.set(t * b.v * 2 + b.s, t * 1.3 + b.s, t * b.v + i);
        q.setFromEuler(e);
        const sc = kind === 'firefly' ? 0.45 : 1;
        m4.compose(pos.set(b.x, b.y, b.z), q, one.set(sc, sc, sc));
        mesh.setMatrixAt(i, m4);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
})();

// ------------------------------------------------------------------------------------------------ input
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
let downAt = null;
function pickAt(cx, cy) {
  mouse.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const targets = cur >= 0 ? pops[cur].filter((p) => p.pick).map((p) => p.pick) : [];
  const hit = ray.intersectObjects(targets, false)[0];
  return hit ? hit.object.userData.rec : null;
}
renderer.domElement.addEventListener('pointerdown', (e) => { sound.unlock(); if (!muted) sound.setMuted(false); else sound.setMuted(true); downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt) return;
  const dx = e.clientX - downAt.x, dy = e.clientY - downAt.y;
  const d0 = downAt; downAt = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) { go(dx < 0 ? 1 : -1); return; }
  if (Math.hypot(dx, dy) > 10 || performance.now() - d0.t > 600) return;
  if (cur < 0) { go(1); return; }
  const rec = pickAt(e.clientX, e.clientY);
  if (rec) poke(rec);
});
renderer.domElement.addEventListener('pointermove', (e) => {
  par.x = (e.clientX / innerWidth) * 2 - 1; par.y = (e.clientY / innerHeight) * 2 - 1;
  if (cur >= 0 && !busy) renderer.domElement.style.cursor = pickAt(e.clientX, e.clientY) ? 'pointer' : 'default';
  else renderer.domElement.style.cursor = cur < 0 ? 'pointer' : 'default';
});
renderer.domElement.addEventListener('wheel', (e) => { zoom = THREE.MathUtils.clamp(zoom * (e.deltaY > 0 ? 1.06 : 0.94), 0.62, 1.2); }, { passive: true });
addEventListener('keydown', (e) => {
  sound.unlock();
  if (['ArrowRight', 'KeyD', 'PageDown', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); go(1); }
  else if (['ArrowLeft', 'KeyA', 'PageUp', 'Backspace'].includes(e.code)) { e.preventDefault(); go(-1); }
  else if (e.code === 'Escape') { (async () => { while (cur >= 0 && !busy) { await go(-1); } })(); }
  else if (e.code === 'KeyM') $('snd').click();
});
$('prev').onclick = (e) => { e.stopPropagation(); sound.unlock(); go(-1); };
$('next').onclick = (e) => { e.stopPropagation(); sound.unlock(); go(1); };

let bubbleRec = null, bubbleT = 0;
function poke(rec) {
  rec.wobT = 0;
  sound.flap({ size: 0.3, up: true, key: 'poke' + Date.now() });
  const key = rec.pick.userData.char;
  if (key) { const [n, line] = NAMES[key] || [key, '']; $('bubble').innerHTML = `<b>${n}</b>${line}`; $('bubble').classList.add('on'); bubbleRec = rec; bubbleT = 2.4; }
}
function hideBubble() { $('bubble').classList.remove('on'); bubbleRec = null; }
function placeBubble(dt) {
  if (!bubbleRec) return;
  bubbleT -= dt; if (bubbleT <= 0) { hideBubble(); return; }
  const box = new THREE.Box3().setFromObject(bubbleRec.pick), top = new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y + 0.2, (box.min.z + box.max.z) / 2).project(camera);
  $('bubble').style.left = `${(top.x * 0.5 + 0.5) * innerWidth}px`; $('bubble').style.top = `${(-top.y * 0.5 + 0.5) * innerHeight}px`;
}

function resize() { renderer.setSize(innerWidth, innerHeight); post.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ------------------------------------------------------------------------------------------------ loop
let last = performance.now(), time = 0;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function tick(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; time += dt;
  // page turns about the spine, with a little lift so the sheet clears the cards lying on the page
  for (let i = flips.length - 1; i >= 0; i--) {
    const f = flips[i]; f.t += dt / f.dur; const k = ease(Math.min(1, f.t));
    f.s.g.rotation.z = f.from + (f.to - f.from) * k;
    if (f.s.cover) leftBlock.scale.y = Math.max(0.001, f.from < f.to ? k : 1 - k);
    if (f.t >= 1) { flips.splice(i, 1); f.done(); }
  }
  for (let i = 0; i < pops.length; i++) for (const p of pops[i]) {
    if (!p.h.group.visible) continue;
    p.wobT += dt;
    p.h.sway = p.wobT < 1.5 ? 0.22 * Math.exp(-p.wobT * 4) * Math.sin(p.wobT * 22) : (p.kind === 'tree' || p.kind === 'bamboo' ? Math.sin(time * 0.9 + p.x * 0.4) * 0.012 : 0);
    p.h.update(dt);
  }
  stepMood(dt);
  life.update(dt, time);
  placeCamera(dt);
  placeBubble(dt);
  post.render(time);
  requestAnimationFrame(tick);
}

// ------------------------------------------------------------------------------------------------ start
(async () => {
  await atlasImg.decode().catch(() => {});
  try { await Promise.all([document.fonts.load('80px "Yuji Syuku"'), document.fonts.load('40px Kalam')]); } catch (e) {}
  buildCover();
  await buildSpread(0);
  setSheetRoles();
  applyMood(moodNow);
  applyChapter();
  $('load').classList.add('done');
  requestAnimationFrame((t) => { last = t; tick(t); });
  buildSpread(1);
  if (/[?&]debug/.test(location.search)) window.BOOK = { go, get cur() { return cur; }, pops, sheets, build: buildSpread };
})();
