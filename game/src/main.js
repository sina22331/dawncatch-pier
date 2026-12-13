// main.js — Dawncatch, the quiet pier ledger. Boots the harbour, runs the
// day, draws the fishing screen, and routes clicks between pier, ledger
// and spot chart. The rules live in cast-and-reel.js; the paper in
// ledger-and-shop.js; the water in render-sky-water.js.

import { SPECIES, speciesById, lureById, rodById, lineById, formatKg } from './species-data.js';
import { SPOTS, TIMES, spotById, timeById, weatherById, makeRng, dayLabel, weatherForDay } from './spots-and-weather.js';
import { ordersForDay, creditCatch } from './orders.js';
import { freshCastState, beginCharge, releaseCast, strike, updateFishing, backToIdle } from './cast-and-reel.js';
import { W, H, SURFACE_Y, drawSkyAndHarbour, drawUnderwater, drawWaterSurface, drawPier, panel, rr, text } from './render-sky-water.js';
import { drawFish, drawAngler, drawLine, drawBobber } from './render-angler-fish.js';
import { drawLedgerScreen, drawSpotsScreen, drawHelpOverlay, drawSpeciesCard, coinDot } from './ledger-and-shop.js';
import { attachInput, drainPresses, actionHeld, pointer, pointInRect } from './input.js';
import * as audio from './audio-ambience.js';

const canvas = document.getElementById('pier');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
attachInput(canvas, (clientX, clientY) => {
  const rect = canvas.getBoundingClientRect();
  return { x: (clientX - rect.left) / rect.width * W, y: (clientY - rect.top) / rect.height * H };
});

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 20261213);

const G = {
  t: 0, screen: 'fish', paused: false, help: false,
  rng: makeRng(seed),
  day: 1, timeId: 'dawn', weatherId: 'calm', spotId: 'pier',
  coins: 30, caughtToday: 0, dayValue: 0, totalCaught: 0, totalCoins: 0,
  ledger: {}, orders: [], todayList: [], bestToday: null, tip: '',
  owned: { rods: ['cane'], lines: ['twine'], lures: ['crumb'] },
  gear: { rod: rodById('cane'), line: lineById('twine'), lure: lureById('crumb') },
  cast: freshCastState(), ripples: [], floaters: [], ambient: [], buttons: [],
  daySummary: null, gullT: 6, shopNote: '', shopNoteT: 0, shopFlashId: '',
};
for (const s of SPECIES) G.ledger[s.id] = { count: 0, bestKg: 0, coins: 0 };

Object.defineProperties(G, {
  spot: { get: () => spotById(G.spotId) },
  timeName: { get: () => timeById(G.timeId).name },
  weatherName: { get: () => weatherById(G.weatherId).name },
});

function makeTip() {
  const open = G.orders.find((o) => !o.done);
  if (!open) return 'All three orders filled. The harbour eats well tonight — fish for the ledger now.';
  const s = speciesById(open.speciesId);
  const home = SPOTS.find((sp) => s.spots.includes(sp.id));
  return `${s.name} keep to ${s.depth[0]}–${s.depth[1]} m and bite best at ${s.best}. Try ${home.name} with a lure that fishes that depth.`;
}

function startDay(day) {
  G.day = day;
  G.timeId = 'dawn';
  G.weatherId = weatherForDay(day, G.rng);
  G.orders = ordersForDay(day, G.rng);
  G.caughtToday = 0; G.dayValue = 0; G.todayList = []; G.bestToday = null;
  G.tip = makeTip();
  seedAmbient();
}

function seedAmbient() {
  G.ambient = [];
  const locals = SPECIES.filter((s) => s.spots.includes(G.spotId));
  for (let i = 0; i < 7; i++) {
    G.ambient.push({
      species: locals[Math.floor(G.rng() * locals.length)],
      x: 380 + G.rng() * 820, y: SURFACE_Y + 70 + G.rng() * 280,
      dir: G.rng() < 0.5 ? 1 : -1, speed: 9 + G.rng() * 16,
      size: 56 + G.rng() * 66, phase: G.rng() * 6,
    });
  }
}

function save() {
  if (shot) return;
  try {
    localStorage.setItem('dawncatch-save-v1', JSON.stringify({
      day: G.day, coins: G.coins, ledger: G.ledger, owned: G.owned,
      totalCaught: G.totalCaught, totalCoins: G.totalCoins,
      gearIds: { rod: G.gear.rod.id, line: G.gear.line.id, lure: G.gear.lure.id },
    }));
  } catch (err) { /* a harbour without pockets still fishes */ }
}
function load() {
  try {
    const raw = localStorage.getItem('dawncatch-save-v1');
    if (!raw) return false;
    const data = JSON.parse(raw);
    G.coins = data.coins; G.ledger = data.ledger; G.owned = data.owned;
    G.totalCaught = data.totalCaught; G.totalCoins = data.totalCoins;
    G.gear = { rod: rodById(data.gearIds.rod), line: lineById(data.gearIds.line), lure: lureById(data.gearIds.lure) };
    startDay(data.day || 1);
    return true;
  } catch (err) { return false; }
}

// ---------- staged screenshots: same render code, a rich mid-game state ----------
function stageShot(name) {
  G.day = 14; G.coins = 486; G.caughtToday = 7; G.dayValue = 132;
  G.totalCaught = 96; G.totalCoins = 1240;
  const counts = { sprat: 18, dace: 11, perch: 14, rudd: 9, mackerel: 8, bream: 6, carp: 5, trout: 7, pike: 3, cod: 4, catfish: 1, dawnfish: 0 };
  for (const s of SPECIES) {
    const n = counts[s.id];
    G.ledger[s.id] = { count: n, bestKg: n ? s.kg[0] + (s.kg[1] - s.kg[0]) * 0.72 : 0, coins: n * s.value };
  }
  G.owned = { rods: ['cane', 'willow'], lines: ['twine', 'braid'], lures: ['crumb', 'worm', 'spoon', 'shrimp'] };
  G.gear = { rod: rodById('willow'), line: lineById('braid'), lure: lureById('spoon') };
  G.orders = ordersForDay(14, makeRng(99));
  G.orders[0].got = Math.min(2, G.orders[0].count);
  G.orders[1].got = G.orders[1].count; G.orders[1].done = true;
  // Earlier catches only: the fish still being fought on the cover is
  // not in the ledger yet, and neither is its coin floater.
  G.todayList = [
    { name: 'Pier Perch', kg: 0.62, coins: 12 },
    { name: 'Mackerel Runner', kg: 0.88, coins: 17 },
    { name: 'Reed Rudd', kg: 0.54, coins: 10 },
  ];
  G.bestToday = { name: 'Mackerel Runner', kg: 0.88 };
  G.tip = makeTip();
  G.t = 12.4;
  seedAmbient();

  if (name === 'cover') {
    G.spotId = 'pier';
    G.timeId = 'dawn';
    G.weatherId = 'breeze';
    seedAmbient();
    G.cast.phase = 'reel';
    G.cast.bobberX = 812;
    G.cast.hooked = {
      species: speciesById('trout'), kg: 1.24, coins: 31, sizeT: 0.7,
      stamina: 0.62, tension: 0.58, overT: 0,
      surgeIn: 2, surgeWarn: 0, surging: 0,
      fishX: 768, depthM: 2.3, phase: 1.4,
    };
    G.cast.message = 'Hooked at first light — hold to wind, release on the surge.';
    G.cast.messageT = 99;
    G.floaters = [];
  } else if (name === 'landed') {
    // The moment after the fight: a big pike on the pier at dusk, already
    // written into today's ledger, day worth and coin purse updated.
    G.spotId = 'rocks';
    G.timeId = 'dusk';
    G.weatherId = 'breeze';
    seedAmbient();
    const pike = speciesById('pike');
    G.cast.phase = 'landed';
    G.cast.lastCatch = { species: pike, kg: 3.85, coins: 52, sizeT: 0.62 };
    G.coins += 52; G.totalCoins += 52; G.totalCaught += 1;
    G.caughtToday += 1; G.dayValue += 52;
    G.todayList.unshift({ name: pike.name, kg: 3.85, coins: 52 });
    G.bestToday = { name: pike.name, kg: 3.85 };
    G.ledger.pike.count += 1; G.ledger.pike.coins += 52;
    G.cast.message = ''; G.cast.messageT = 0;
    G.floaters = [{ x: 678, y: 158, text: '+52 coins · Fog Pike 3.85 kg', color: '#ffe9a8', born: G.t - 0.3 }];
  } else if (name === 'log' || name === 'ledger') {
    G.screen = 'ledger'; G.timeId = 'dusk'; G.weatherId = 'calm'; G.spotId = 'rocks';
  } else if (name === 'spots') {
    G.screen = 'spots'; G.timeId = 'dawn'; G.weatherId = 'breeze'; G.spotId = 'rocks';
  }
}

if (shot) stageShot(shot);
else if (!load()) startDay(1);

// ---------- economy ----------
function landCatch(c) {
  const rec = G.ledger[c.species.id];
  rec.count += 1; rec.bestKg = Math.max(rec.bestKg, c.kg); rec.coins += c.coins;
  G.coins += c.coins; G.totalCoins += c.coins; G.totalCaught += 1;
  G.caughtToday += 1; G.dayValue += c.coins;
  G.todayList.unshift({ name: c.species.name, kg: c.kg, coins: c.coins });
  if (!G.bestToday || c.kg > G.bestToday.kg) G.bestToday = { name: c.species.name, kg: c.kg };
  const done = creditCatch(G.orders, c.species.id);
  for (const order of done) {
    G.coins += order.reward; G.totalCoins += order.reward; G.dayValue += order.reward;
    G.floaters.push({ x: 678, y: 146, text: `Order filled: ${order.who} pays ${order.reward} coins`, color: '#a8e6b0', born: G.t });
  }
  G.tip = makeTip();
  save();
}

function advanceClock() {
  const idx = TIMES.findIndex((t) => t.id === G.timeId);
  if (idx < TIMES.length - 1) {
    G.timeId = TIMES[idx + 1].id;
  } else {
    G.daySummary = {
      day: G.day, caught: G.caughtToday, value: G.dayValue,
      best: G.bestToday, ordersDone: G.orders.filter((o) => o.done).length,
    };
  }
}

// ---------- input routing ----------
let rodTip = { tipX: 520, tipY: 150 };
let wasHeld = false;

function handleAction(action) {
  const [kind, a, b] = action.split(':');
  if (kind === 'screen') { G.screen = a; seedAmbient(); }
  else if (kind === 'help') G.help = !G.help;
  else if (kind === 'mute') audio.setMuted(!audio.isMuted());
  else if (kind === 'spot') { G.spotId = a; seedAmbient(); }
  else if (kind === 'time') G.timeId = a;
  else if (kind === 'weather') G.weatherId = a;
  else if (kind === 'buy') {
    const table = { rod: [rodById, 'rods'], line: [lineById, 'lines'], lure: [lureById, 'lures'] }[a];
    const item = table[0](b);
    if (!G.owned[table[1]].includes(item.id)) {
      if (G.coins < item.price) {
        G.shopNote = `Need ${item.price - G.coins} more coins for ${item.name}`;
        G.shopNoteT = G.t + 2.4;
        G.shopFlashId = item.id;
        return;
      }
      G.coins -= item.price;
      G.owned[table[1]].push(item.id);
      audio.playCoin();
    }
    G.gear[a] = item;
    save();
  }
}

function handlePress(press) {
  audio.ensureAudio();
  if (G.help) { G.help = false; return; }
  if (G.daySummary) {
    const next = G.daySummary.day + 1;
    G.daySummary = null;
    startDay(next);
    backToIdle(G);
    save();
    return;
  }
  if (press.kind === 'key') {
    const key = press.key;
    if (key === 's') { G.screen = G.screen === 'spots' ? 'fish' : 'spots'; return; }
    if (key === 'l') { G.screen = G.screen === 'ledger' ? 'fish' : 'ledger'; return; }
    if (key === 'h') { G.help = !G.help; return; }
    if (key === 'm') { audio.setMuted(!audio.isMuted()); return; }
    if (key === 'p') { G.paused = !G.paused; return; }
    if (key === 'escape') { G.screen = 'fish'; return; }
    if (key !== ' ') return;
  }
  if (press.kind === 'pointer') {
    for (const btn of G.buttons) {
      if (pointInRect(press.x, press.y, btn)) { handleAction(btn.action); return; }
    }
    if (G.screen !== 'fish') return;
  }
  if (G.screen !== 'fish' || G.paused) return;
  const phase = G.cast.phase;
  const events = [];
  if (phase === 'idle') beginCharge(G);
  else if (phase === 'waiting' || phase === 'bite') strike(G, events);
  else if (phase === 'landed' || phase === 'escaped') { backToIdle(G); advanceClock(); }
  playEvents(events);
}

function playEvents(events) {
  for (const e of events) {
    if (e === 'cast') audio.playCast();
    else if (e === 'plop') audio.playPlop();
    else if (e === 'nibble') audio.playNibble();
    else if (e === 'bite') audio.playNibble();
    else if (e === 'strike') audio.playStrike();
    else if (e === 'click') audio.playReelClick();
    else if (e === 'snap') audio.playSnap();
    else if (e === 'landed') {
      const c = G.cast.lastCatch;
      landCatch(c);
      audio.playCatchChime(c.species.rarity >= 4);
      G.floaters.push({ x: 678, y: 178, text: `+${c.coins} coins · ${c.species.name} ${formatKg(c.kg)}`, color: '#ffe9a8', born: G.t });
    }
  }
}

// ---------- drawing the fishing screen ----------
function drawHud(buttons) {
  panel(ctx, 0, -16, W, 68, 'rgba(13,26,40,0.78)');
  text(ctx, dayLabel(G.day), 24, 26, 19, '#f8ecd2', 'left', '700');
  text(ctx, `${timeById(G.timeId).name} ${timeById(G.timeId).clock} · ${G.weatherName} · ${G.spot.name}`,
    196, 26, 16, '#cfe0da', 'left', '600', 'Verdana, sans-serif');
  coinDot(ctx, 646, 26, 10);
  text(ctx, `${G.coins}`, 664, 26, 20, '#f2c14e', 'left', '700');
  text(ctx, `today ${G.caughtToday} · worth ${G.dayValue} coins`,
    724, 26, 15.5, '#cfe0da', 'left', '600', 'Verdana, sans-serif');
  const labels = [['Spots S', 'screen:spots', 70], ['Ledger L', 'screen:ledger', 78],
    ['Help H', 'help', 64], [audio.isMuted() ? 'Sound off' : 'Sound on', 'mute', 84]];
  let bx = W - 16 - labels.reduce((sum, [, , w]) => sum + w + 6, -6);
  labels.forEach(([label, action, w]) => {
    const x = bx; bx += w + 6;
    rr(ctx, x, 10, w, 32, 9);
    ctx.fillStyle = 'rgba(255,244,214,0.12)'; ctx.fill();
    ctx.strokeStyle = 'rgba(246,220,170,0.4)'; ctx.lineWidth = 1.2; ctx.stroke();
    text(ctx, label, x + w / 2, 26.5, 12.5, '#fff6dd', 'center', '700', 'Verdana, sans-serif');
    buttons.push({ x, y: 10, w, h: 32, action });
  });
}

function drawTitleBanner() {
  // Stacked and narrow, so the keeper's kid stands clear of it at the
  // pier end with head, hat and rod fully in frame.
  panel(ctx, 24, 54, 336, 122, 'rgba(13,26,40,0.66)');
  text(ctx, 'Dawncatch', 44, 90, 40, '#f8ecd2', 'left', '700');
  text(ctx, '— The Quiet Pier Ledger', 46, 118, 18, '#f2c14e', 'left', '600');
  text(ctx, '12 species · 4 spots · 6 lures',
    46, 142, 14.5, '#d9e8dd', 'left', '700', 'Verdana, sans-serif');
  text(ctx, '30-day season + endless · fill the ledger',
    46, 162, 12.5, '#a9c2cc', 'left', '400', 'Verdana, sans-serif');
}

function drawMiniLedger() {
  const shown = G.todayList.slice(0, 3);
  const rows = Math.max(1, shown.length);
  panel(ctx, 842, 64, 302, 74 + rows * 22, 'rgba(13,26,40,0.72)');
  text(ctx, 'TODAY\u2019S LEDGER', 862, 86, 13.5, '#f2c14e', 'left', '700', 'Verdana, sans-serif');
  text(ctx, `${G.caughtToday} fish · ${G.dayValue} coins`, 1124, 86, 14, '#fff6dd', 'right', '700', 'Verdana, sans-serif');
  let y = 110;
  if (!shown.length) {
    text(ctx, 'Nothing yet — the first cast writes the page.', 862, y, 13, '#a9c2cc', 'left', '400', 'Verdana, sans-serif');
    y += 22;
  }
  for (const item of shown) {
    text(ctx, item.name, 862, y, 14, '#f6e7c8', 'left', '600');
    text(ctx, `${formatKg(item.kg)} · +${item.coins}`, 1124, y, 13, '#a9c2cc', 'right', '600', 'Verdana, sans-serif');
    y += 22;
  }
  const open = G.orders.find((o) => !o.done);
  ctx.strokeStyle = 'rgba(246,220,170,0.3)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(862, y - 4); ctx.lineTo(1124, y - 4); ctx.stroke();
  if (open) {
    const s = speciesById(open.speciesId);
    text(ctx, `Order: ${open.got}/${open.count} ${s.name} for ${open.who.split(' ')[0]} · ${open.reward} coins`,
      862, y + 12, 12.5, '#cfe0da', 'left', '600', 'Verdana, sans-serif');
  } else {
    text(ctx, 'All orders filled — the harbour eats well.', 862, y + 12, 12.5, '#a8e6b0', 'left', '600', 'Verdana, sans-serif');
  }
}

function drawGearStrip() {
  panel(ctx, 30, H - 86, 430, 66, 'rgba(13,26,40,0.72)');
  text(ctx, `${G.gear.rod.name} · ${G.gear.line.name} · ${G.gear.lure.name} (fishes ${G.gear.lure.depth.toFixed(1)} m)`,
    48, H - 64, 14.5, '#f6e7c8', 'left', '700', 'Verdana, sans-serif');
  const hints = {
    idle: 'Hold mouse / Space to charge the cast, release to throw',
    charge: 'Release to throw — further water, deeper fish',
    casting: '…',
    waiting: 'Wait for the deep dip. Nibbles are only teasing.',
    bite: 'STRIKE NOW — click or Space!',
    reel: 'Hold to wind · release on the surge · stay in the green',
    landed: 'Click to write it in the ledger and fish on',
    escaped: 'Click to cast again — the page still turns',
  };
  text(ctx, hints[G.cast.phase] || '', 48, H - 38, 13.5, '#a9c2cc', 'left', '400', 'Verdana, sans-serif');
}

function drawMeter(x, y, w, label, value, zones) {
  text(ctx, label, x, y - 14, 13, '#f2c14e', 'left', '700', 'Verdana, sans-serif');
  rr(ctx, x, y, w, 20, 10);
  ctx.fillStyle = 'rgba(10,20,34,0.8)'; ctx.fill();
  ctx.save(); rr(ctx, x, y, w, 20, 10); ctx.clip();
  for (const [from, to, color] of zones) {
    ctx.fillStyle = color;
    ctx.fillRect(x + from * w, y, (to - from) * w, 20);
  }
  ctx.fillStyle = '#fff6dd';
  ctx.fillRect(x + Math.min(1, value) * w - 3, y - 2, 6, 24);
  ctx.restore();
  rr(ctx, x, y, w, 20, 10);
  ctx.strokeStyle = 'rgba(246,220,170,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
}

function fishScreenY(depthM) {
  return SURFACE_Y + (depthM / G.spot.depthM) * (H - SURFACE_Y - 46);
}

function drawFishing() {
  const palette = timeById(G.timeId);
  const view = { palette, t: G.t, weatherId: G.weatherId, spot: G.spot };
  drawSkyAndHarbour(ctx, view);
  drawUnderwater(ctx, view);

  // ambient fish going about their morning
  for (const f of G.ambient) {
    drawFish(ctx, f.species, f.x, f.y + Math.sin(G.t * 1.4 + f.phase) * 6, f.size, f.dir, G.t,
      { phase: f.phase, alpha: 0.55 });
  }

  const deckY = drawPier(ctx, view);
  const C = G.cast;
  const pose = C.phase === 'charge' ? 'aim' : C.phase === 'casting' ? 'cast'
    : C.phase === 'reel' ? 'reel' : C.phase === 'landed' ? 'landed'
    : C.phase === 'waiting' || C.phase === 'bite' ? 'wait' : 'idle';
  const bend = C.phase === 'reel' && C.hooked ? C.hooked.tension : C.phase === 'charge' ? C.power * 0.4 : 0.08;
  rodTip = drawAngler(ctx, 392, deckY, pose, G.t, bend, 1.2);

  // the line and whatever is on the end of it
  if (C.phase === 'casting' || C.phase === 'waiting' || C.phase === 'bite') {
    drawLine(ctx, rodTip.tipX, rodTip.tipY, C.bobberX, C.bobberY - 14, 0.15, G.t);
    drawBobber(ctx, C.bobberX, C.phase === 'casting' ? C.bobberY : SURFACE_Y, C.phase === 'casting' ? 0 : C.dip, G.t);
    if (C.phase !== 'casting') {
      // lure sinking to its depth, a small glint under the bobber
      const lureY = fishScreenY(G.gear.lure.depth);
      ctx.strokeStyle = 'rgba(245,248,240,0.5)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(C.bobberX, SURFACE_Y + 4); ctx.lineTo(C.bobberX, lureY); ctx.stroke();
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath(); ctx.ellipse(C.bobberX, lureY, 9, 4.5, 0.5, 0, Math.PI * 2); ctx.fill();
    }
    if (C.phase === 'bite') {
      const pulse = 26 + Math.sin(G.t * 14) * 7;
      ctx.strokeStyle = '#ffd982'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.ellipse(C.bobberX, SURFACE_Y + 4, pulse, pulse * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }

  if (C.phase === 'reel' && C.hooked) {
    const F = C.hooked;
    const fy = fishScreenY(F.depthM);
    const size = 175 + F.sizeT * 155 + F.species.len * 55;
    const shake = F.surgeWarn > 0 ? Math.sin(G.t * 40) * 4 : 0;
    const nose = drawFish(ctx, F.species, F.fishX + shake, fy, size, -1, G.t,
      { hooked: true, phase: F.phase, tilt: F.surging > 0 ? 0.22 : 0.05 });
    drawLine(ctx, rodTip.tipX, rodTip.tipY, nose.noseX, nose.noseY, F.tension, G.t);
    // splash where the line meets the water
    ctx.strokeStyle = 'rgba(255,246,220,0.7)'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(F.fishX + 130, SURFACE_Y + 3, 30 + Math.sin(G.t * 9) * 8, 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // species card + depth readout, out of the water's centre
    drawSpeciesCard(ctx, F.species, 30, 392, 252, 176,
      `on the line · ~${formatKg(F.kg)} · ${F.coins} coins`);
    panel(ctx, 952, 392, 298, 112, 'rgba(13,26,40,0.78)');
    text(ctx, 'THE FIGHT', 972, 414, 13.5, '#f2c14e', 'left', '700', 'Verdana, sans-serif');
    text(ctx, `depth ${F.depthM.toFixed(1)} m of ${G.spot.depthM} m`, 972, 440, 17, '#fff6dd', 'left', '700', 'Verdana, sans-serif');
    text(ctx, F.surgeWarn > 0 ? 'It shakes — SURGE COMING, release!'
      : F.surging > 0 ? 'SURGE! Give it line!'
      : F.tension > 0.95 ? 'The line is singing — ease off!'
      : F.tension < 0.25 ? 'Too slack — it rests and recovers'
      : 'In the green. It is tiring.',
      972, 464, 14.5, F.surgeWarn > 0 || F.surging > 0 ? '#ffb08a' : '#cfe0da', 'left', '700', 'Verdana, sans-serif');
    text(ctx, `stamina ${Math.round(F.stamina * 100)}% · tension ${Math.round(F.tension * 100)}% · ${
      F.surging > 0 ? 'surging now' : F.surgeWarn > 0 ? 'surge imminent' : `surge in ${F.surgeIn.toFixed(1)} s`}`,
      972, 488, 13, '#a9c2cc', 'left', '600', 'Verdana, sans-serif');

    // tension + stamina meters along the bottom
    panel(ctx, 476, H - 108, 560, 92, 'rgba(13,26,40,0.8)');
    drawMeter(500, H - 72, 512, 'LINE TENSION — keep the needle in the green',
      Math.min(1, F.tension / 1.15),
      [[0, 0.30, 'rgba(120,160,190,0.55)'], [0.30, 0.71, 'rgba(96,190,120,0.85)'], [0.71, 0.87, 'rgba(242,193,78,0.85)'], [0.87, 1, 'rgba(201,79,56,0.9)']]);
    drawMeter(500, H - 32, 512, `${F.species.name.toUpperCase()} STAMINA`,
      F.stamina, [[0, 1, 'rgba(201,133,58,0.9)']]);
  }

  drawWaterSurface(ctx, view, G.ripples);

  if (C.phase === 'charge') {
    panel(ctx, 470, H - 96, 340, 62, 'rgba(13,26,40,0.8)');
    drawMeter(492, H - 58, 296, 'CAST POWER', C.power,
      [[0, 0.55, 'rgba(96,190,120,0.85)'], [0.55, 0.85, 'rgba(242,193,78,0.85)'], [0.85, 1, 'rgba(201,133,58,0.9)']]);
    // landing marker on the water
    const targetX = 520 + 610 * Math.min(1, C.power * Math.min(1.12, G.gear.rod.reach * G.gear.lure.reach));
    ctx.strokeStyle = 'rgba(255,217,130,0.9)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(targetX, SURFACE_Y + 4, 26, 8, 0, 0, Math.PI * 2); ctx.stroke();
  }

  drawTitleBanner();
  drawMiniLedger();
  drawGearStrip();
  drawHud(G.buttons);

  // The bite banner goes on last, clamped on-screen, so a far cast can
  // never slide it underneath the mini-ledger panel.
  if (C.phase === 'bite') {
    const cx = Math.max(106, Math.min(W - 106, C.bobberX));
    panel(ctx, cx - 92, SURFACE_Y - 118, 184, 44, 'rgba(160,64,40,0.94)');
    text(ctx, 'STRIKE!', cx, SURFACE_Y - 95, 26, '#fff6dd', 'center', '700', 'Verdana, sans-serif');
  }

  if (C.messageT > 0 && C.message) {
    ctx.font = '600 16px Verdana, sans-serif';
    const w = Math.min(880, ctx.measureText(C.message).width + 44);
    panel(ctx, (W - w) / 2, 238, w, 42, 'rgba(13,26,40,0.82)');
    text(ctx, C.message, W / 2, 260, 16, '#f6e7c8', 'center', '600', 'Verdana, sans-serif');
  }

  if (C.phase === 'landed' && C.lastCatch) {
    const c = C.lastCatch;
    ctx.fillStyle = 'rgba(10,20,34,0.45)'; ctx.fillRect(0, 0, W, H);
    drawSpeciesCard(ctx, c.species, 30, 392, 252, 176,
      `in the ledger · best ${formatKg(G.ledger[c.species.id].bestKg)}`);
    panel(ctx, 436, 206, 484, 356, 'rgba(16,34,50,0.96)');
    text(ctx, 'Landed, and written down', 678, 240, 27, '#f8ecd2', 'center', '700');
    const grad = ctx.createLinearGradient(0, 262, 0, 402);
    grad.addColorStop(0, '#2e6a7d'); grad.addColorStop(1, '#17384a');
    ctx.save(); rr(ctx, 464, 262, 428, 140, 12); ctx.clip();
    ctx.fillStyle = grad; ctx.fillRect(464, 262, 428, 140);
    const landedSize = Math.min(250 + c.sizeT * 110, 400 / (c.species.len * 1.22), 64 / (c.species.hgt * 1.45 * 0.85));
    drawFish(ctx, c.species, 678 + landedSize * c.species.len * 0.11, 332, landedSize, 1, G.t, { phase: 1 });
    ctx.restore();
    text(ctx, c.species.name, 678, 434, 30, '#fff6dd', 'center', '700');
    text(ctx, c.species.latin, 678, 462, 15, '#a9c2cc', 'center', '400');
    coinDot(ctx, 520, 500, 11);
    text(ctx, `${formatKg(c.kg)} · +${c.coins} coins · caught today ${G.caughtToday} · day worth ${G.dayValue}`,
      540, 500, 17, '#f2c14e', 'left', '700', 'Verdana, sans-serif');
    text(ctx, 'Click to fish on — the hour moves with you', 678, 534, 14, '#cfe0da', 'center', '400', 'Verdana, sans-serif');
  }

  for (const f of G.floaters) {
    const age = G.t - f.born;
    if (age < 0 || age > 2.6) continue;
    ctx.globalAlpha = Math.max(0, 1 - age / 2.6);
    text(ctx, f.text, f.x, f.y - age * 34, 21, f.color, 'center', '700');
    ctx.globalAlpha = 1;
  }

  if (G.daySummary) {
    const s = G.daySummary;
    ctx.fillStyle = 'rgba(10,20,34,0.55)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, 370, 170, 540, 360, 'rgba(16,34,50,0.97)');
    text(ctx, `Day ${s.day} — the ledger closes`, 640, 216, 30, '#f8ecd2', 'center', '700');
    const rows = [
      ['Fish caught', `${s.caught}`],
      ['Day worth', `${s.value} coins`],
      ['Best fish', s.best ? `${s.best.name}, ${formatKg(s.best.kg)}` : 'the water kept its secrets'],
      ['Orders filled', `${s.ordersDone} of 3`],
      ['Season so far', `${G.totalCaught} fish · ${Object.values(G.ledger).filter((r) => r.count > 0).length} of 12 species`],
    ];
    rows.forEach(([k, v], i) => {
      text(ctx, k, 440, 272 + i * 42, 17, '#a9c2cc', 'left', '600', 'Verdana, sans-serif');
      text(ctx, v, 840, 272 + i * 42, 17, '#fff6dd', 'right', '700', 'Verdana, sans-serif');
    });
    text(ctx, s.day >= 30 ? 'The season is written. The harbour keeps going — click for another dawn.'
      : 'Click for the next dawn. New weather, new orders.',
      640, 496, 15, '#f2c14e', 'center', '600', 'Verdana, sans-serif');
  }

  if (G.paused) {
    ctx.fillStyle = 'rgba(10,20,34,0.5)'; ctx.fillRect(0, 0, W, H);
    text(ctx, 'Paused — the water waits. P to resume.', W / 2, H / 2, 28, '#f8ecd2', 'center', '700');
  }
}

// ---------- main loop ----------
let lastMs = performance.now();
function frame(nowMs) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (nowMs - lastMs) / 1000);
  lastMs = nowMs;

  if (!shot && !G.paused) {
    G.t += dt;
    for (const press of drainPresses()) handlePress(press);
    const held = actionHeld();
    if (wasHeld && !held && G.cast.phase === 'charge' && G.screen === 'fish') {
      const events = [];
      releaseCast(G, rodTip.tipX, rodTip.tipY, events);
      playEvents(events);
    }
    wasHeld = held;
    if (G.screen === 'fish' && !G.daySummary) {
      const events = [];
      updateFishing(G, dt, held, events);
      playEvents(events);
    }
    for (const f of G.ambient) {
      f.x += f.dir * f.speed * dt;
      if (f.x > 1240) f.dir = -1;
      if (f.x < 360) f.dir = 1;
    }
    G.ripples = G.ripples.filter((r) => G.t - r.born < 1.8);
    G.floaters = G.floaters.filter((f) => G.t - f.born < 2.8);
    G.gullT -= dt;
    if (G.gullT <= 0) { G.gullT = 9 + G.rng() * 14; audio.playGull(); }
  } else {
    drainPresses();
  }

  G.buttons = []; // rebuilt by whichever screen draws next; presses use last frame's
  if (G.screen === 'ledger') {
    const view = { palette: timeById(G.timeId), t: G.t, weatherId: G.weatherId, spot: G.spot };
    drawSkyAndHarbour(ctx, view);
    drawUnderwater(ctx, view);
    drawLedgerScreen(ctx, G, G.buttons);
  } else if (G.screen === 'spots') {
    const view = { palette: timeById(G.timeId), t: G.t, weatherId: G.weatherId, spot: G.spot };
    drawSkyAndHarbour(ctx, view);
    drawUnderwater(ctx, view);
    drawSpotsScreen(ctx, G, G.buttons);
  } else {
    drawFishing();
  }
  if (G.help) drawHelpOverlay(ctx);
}
requestAnimationFrame(frame);

// A small handle for automated play-testing; harmless in the browser.
window.dawncatch = { G, handlePress, beginCharge, releaseCast, strike };
