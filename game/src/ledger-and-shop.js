// ledger-and-shop.js — the paper side of the pier: the catch ledger that
// counts the day, the orders board, the tackle shop, the spot chart and
// the species almanac. Buttons are reported back as {x,y,w,h,action}.

import { SPECIES, LURES, RODS, LINES, RARITY_WORDS, formatKg, speciesById } from './species-data.js';
import { SPOTS, TIMES, WEATHERS, dayLabel } from './spots-and-weather.js';
import { panel, rr, text, W, H } from './render-sky-water.js';
import { drawFish } from './render-angler-fish.js';

export function coinDot(ctx, x, y, r = 8) {
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b8862a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#8a6425';
  ctx.font = `700 ${r + 3}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('c', x, y + 0.5);
}

export function rarityStars(ctx, rarity, x, y, align = 'left') {
  ctx.fillStyle = '#f2c14e';
  ctx.font = '11.5px Georgia, serif';
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText('★'.repeat(rarity) + '☆'.repeat(6 - rarity), x, y);
}

// One species, as a card: portrait, home depth, best hour, worth.
export function drawSpeciesCard(ctx, species, x, y, w, h, footer) {
  panel(ctx, x, y, w, h, 'rgba(18,34,50,0.92)');
  const grad = ctx.createLinearGradient(x, y, x, y + h * 0.52);
  grad.addColorStop(0, '#2e6a7d'); grad.addColorStop(1, '#17384a');
  ctx.save(); rr(ctx, x + 6, y + 6, w - 12, h * 0.5, 10); ctx.clip();
  ctx.fillStyle = grad; ctx.fillRect(x + 6, y + 6, w - 12, h * 0.5);
  const fit = Math.min(w * 0.74, 160, (h * 0.5 - 12) / (species.hgt * 1.45 * 0.85), (w - 24) / (species.len * 1.22));
  drawFish(ctx, species, x + w / 2, y + 6 + h * 0.26, fit, 1, 1.2, { phase: 1 });
  ctx.restore();
  text(ctx, species.name, x + 12, y + h * 0.60, w < 220 ? 15.5 : 17, '#f6e7c8', 'left', '700');
  text(ctx, `${species.depth[0]}–${species.depth[1]} m · ${species.best}`,
    x + 12, y + h * 0.72, 12, '#bcd2d8', 'left', '600', 'Verdana, sans-serif');
  rarityStars(ctx, species.rarity, x + w - 12, y + h * 0.72, 'right');
  text(ctx, footer || `worth ~${species.value} coins · ${RARITY_WORDS[species.rarity]}`,
    x + 12, y + h - 17, 12, '#f2c14e', 'left', '700', 'Verdana, sans-serif');
}

function shopRow(ctx, buttons, x, y, w, item, kind, owned, equipped, coins, note, flash = false) {
  const h = 32;
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = flash ? 'rgba(160,64,40,0.75)' : equipped ? 'rgba(64,110,86,0.85)' : 'rgba(255,244,214,0.08)';
  ctx.fill();
  ctx.strokeStyle = flash ? 'rgba(255,176,138,0.95)' : equipped ? 'rgba(140,220,170,0.7)' : 'rgba(246,220,170,0.18)';
  ctx.lineWidth = 1.2; ctx.stroke();
  text(ctx, item.name, x + 12, y + 11, 15.5, '#f6e7c8', 'left', '700');
  text(ctx, note, x + 12, y + 24.5, 11.5, '#a9c2cc', 'left', '400', 'Verdana, sans-serif');
  const bw = 92, bx = x + w - bw - 7, by = y + 4;
  rr(ctx, bx, by, bw, 24, 8);
  const label = equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `${item.price} coins`;
  const afford = owned || coins >= item.price;
  ctx.fillStyle = flash ? '#a04028' : equipped ? '#3f7d5c' : afford ? '#c9853a' : 'rgba(120,120,120,0.5)';
  ctx.fill();
  text(ctx, label, bx + bw / 2, by + 12.5, 12.5, '#fff6dd', 'center', '700', 'Verdana, sans-serif');
  if (!equipped) buttons.push({ x: bx, y: by, w: bw, h: 24, action: `buy:${kind}:${item.id}` });
  return h + 4;
}

export function drawLedgerScreen(ctx, G, buttons) {
  ctx.fillStyle = 'rgba(10,20,34,0.62)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'The Pier Ledger', 44, 46, 40, '#f8ecd2', 'left', '700');
  text(ctx, `${dayLabel(G.day)} · ${G.timeName} · ${G.weatherName} — what the day was worth, written down`,
    46, 80, 17, '#cfe0da', 'left', '600', 'Verdana, sans-serif');
  coinDot(ctx, 1052, 46, 11);
  text(ctx, `${G.coins} coins`, 1072, 46, 24, '#f2c14e', 'left', '700');

  // --- left: the ledger itself ---
  panel(ctx, 40, 104, 404, 556);
  text(ctx, 'CATCH LEDGER', 62, 132, 16, '#f2c14e', 'left', '700', 'Verdana, sans-serif');
  text(ctx, `today ${G.caughtToday} fish · ${G.dayValue} coins`, 422, 132, 15, '#cfe0da', 'right', '700', 'Verdana, sans-serif');
  let y = 156;
  const rows = SPECIES.map((s) => ({ s, rec: G.ledger[s.id] || { count: 0, bestKg: 0, coins: 0 } }))
    .sort((a, b) => b.rec.count - a.rec.count);
  for (const { s, rec } of rows) {
    const dim = rec.count === 0;
    ctx.globalAlpha = dim ? 0.42 : 1;
    drawFish(ctx, s, 94, y + 15, 56, 1, 0.8, { phase: 2 });
    text(ctx, s.name, 158, y + 9, 15.5, '#f6e7c8', 'left', '700');
    text(ctx, dim ? 'not yet in the book' : `× ${rec.count} caught · best ${formatKg(rec.bestKg)} · ${rec.coins} coins`,
      158, y + 27, 12.5, '#a9c2cc', 'left', '400', 'Verdana, sans-serif');
    ctx.globalAlpha = 1;
    y += 38;
  }
  ctx.strokeStyle = 'rgba(246,220,170,0.3)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(62, y + 4); ctx.lineTo(422, y + 4); ctx.stroke();
  text(ctx, `Season: ${G.totalCaught} fish · ${G.totalCoins} coins earned · ${Object.values(G.ledger).filter((r) => r.count > 0).length} of 12 species found`,
    62, y + 24, 12.5, '#f6e7c8', 'left', '700', 'Verdana, sans-serif');

  // --- middle: orders board ---
  panel(ctx, 460, 104, 356, 556);
  text(ctx, 'ORDERS BOARD', 482, 132, 16, '#f2c14e', 'left', '700', 'Verdana, sans-serif');
  text(ctx, 'three wishes a day', 794, 132, 13, '#a9c2cc', 'right', '400', 'Verdana, sans-serif');
  let oy = 152;
  for (const order of G.orders) {
    const s = speciesById(order.speciesId);
    rr(ctx, 478, oy, 320, 104, 12);
    ctx.fillStyle = order.done ? 'rgba(64,110,86,0.8)' : 'rgba(255,244,214,0.09)';
    ctx.fill();
    ctx.strokeStyle = order.done ? 'rgba(140,220,170,0.8)' : 'rgba(246,220,170,0.25)';
    ctx.stroke();
    drawFish(ctx, s, 532, oy + 38, 80, 1, 1.1, { phase: 3 });
    text(ctx, order.who, 604, oy + 22, 15.5, '#f6e7c8', 'left', '700');
    text(ctx, order.want, 604, oy + 42, 12, '#a9c2cc', 'left', '400', 'Verdana, sans-serif');
    text(ctx, `${order.count} × ${s.name}`, 604, oy + 64, 15, '#fff6dd', 'left', '700', 'Verdana, sans-serif');
    // progress pips
    for (let i = 0; i < order.count; i++) {
      ctx.beginPath(); ctx.arc(612 + i * 22, oy + 86, 7, 0, Math.PI * 2);
      ctx.fillStyle = i < order.got ? '#8cdc9f' : 'rgba(255,255,255,0.18)'; ctx.fill();
      ctx.strokeStyle = 'rgba(246,220,170,0.5)'; ctx.lineWidth = 1.2; ctx.stroke();
    }
    coinDot(ctx, 716, oy + 86, 8);
    text(ctx, order.done ? `paid ${order.reward}` : `${order.reward} coins`, 730, oy + 86, 14, '#f2c14e', 'left', '700', 'Verdana, sans-serif');
    oy += 116;
  }
  rr(ctx, 478, oy + 2, 320, 66, 12);
  ctx.fillStyle = 'rgba(201,133,58,0.22)'; ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.55)'; ctx.stroke();
  text(ctx, 'Keeper\u2019s tip', 496, oy + 22, 14, '#f2c14e', 'left', '700', 'Verdana, sans-serif');
  wrapText(ctx, G.tip, 496, oy + 42, 288, 13.5, '#f6e7c8');

  // --- right: tackle shop ---
  panel(ctx, 832, 104, 408, 556);
  text(ctx, 'TACKLE SHOP', 854, 132, 16, '#f2c14e', 'left', '700', 'Verdana, sans-serif');
  const shopWarn = G.shopNote && G.t < G.shopNoteT;
  text(ctx, shopWarn ? G.shopNote : 'gear changes the cast', 1218, 132, 13,
    shopWarn ? '#ffb08a' : '#a9c2cc', 'right', shopWarn ? '700' : '400', 'Verdana, sans-serif');
  const flashFor = (item) => shopWarn && G.shopFlashId === item.id;
  let sy = 148;
  text(ctx, 'RODS — reach & control', 854, sy + 8, 12.5, '#a9c2cc', 'left', '700', 'Verdana, sans-serif'); sy += 20;
  for (const rod of RODS) sy += shopRow(ctx, buttons, 850, sy, 372, rod, 'rod',
    G.owned.rods.includes(rod.id), G.gear.rod.id === rod.id, G.coins, rod.note, flashFor(rod));
  text(ctx, 'LINES — how much bullying they forgive', 854, sy + 8, 12.5, '#a9c2cc', 'left', '700', 'Verdana, sans-serif'); sy += 20;
  for (const line of LINES) sy += shopRow(ctx, buttons, 850, sy, 372, line, 'line',
    G.owned.lines.includes(line.id), G.gear.line.id === line.id, G.coins, line.note, flashFor(line));
  text(ctx, 'LURES — depth, distance, and who comes looking', 854, sy + 8, 12.5, '#a9c2cc', 'left', '700', 'Verdana, sans-serif'); sy += 20;
  for (const lure of LURES) sy += shopRow(ctx, buttons, 850, sy, 372, lure, 'lure',
    G.owned.lures.includes(lure.id), G.gear.lure.id === lure.id, G.coins,
    `${lure.note} · fishes ${lure.depth.toFixed(1)} m`, flashFor(lure));

  text(ctx, 'Click to buy or equip · L or Esc returns to the pier', W / 2, 692, 15, '#cfe0da', 'center', '600', 'Verdana, sans-serif');
}

function wrapText(ctx, str, x, y, maxW, size, color) {
  ctx.font = `400 ${size}px Verdana, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) {
      ctx.fillText(line, x, yy); yy += size + 5; line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) ctx.fillText(line, x, yy);
}

export function drawSpotsScreen(ctx, G, buttons) {
  ctx.fillStyle = 'rgba(10,20,34,0.62)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'Where, and when, to fish', 44, 44, 38, '#f8ecd2', 'left', '700');
  text(ctx, '4 spots · 4 hours · 4 weathers — each combination bites differently. Click a card, then cast.',
    46, 76, 16.5, '#cfe0da', 'left', '600', 'Verdana, sans-serif');

  SPOTS.forEach((spot, i) => {
    const x = 40 + i * 306, y = 98, w = 290, h = 196;
    const selected = G.spotId === spot.id;
    panel(ctx, x, y, w, h, selected ? 'rgba(24,52,66,0.95)' : 'rgba(16,30,46,0.88)');
    if (selected) { rr(ctx, x, y, w, h, 14); ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3; ctx.stroke(); }
    // mini scene
    ctx.save(); rr(ctx, x + 8, y + 8, w - 16, 84, 10); ctx.clip();
    const sky = ctx.createLinearGradient(x, y, x, y + 92);
    sky.addColorStop(0, ['#c96f6a', '#7d9b57', '#b85c6e', '#2c3d5c'][i]);
    sky.addColorStop(0.55, '#f6c177'); sky.addColorStop(0.56, '#2e6a7d'); sky.addColorStop(1, '#17384a');
    ctx.fillStyle = sky; ctx.fillRect(x + 8, y + 8, w - 16, 84);
    ctx.fillStyle = '#ffe3a8';
    ctx.beginPath(); ctx.arc(x + w - 52, y + 40, 15, 0, Math.PI * 2); ctx.fill();
    if (spot.id === 'rocks') {
      ctx.fillStyle = '#e8e0cc'; ctx.fillRect(x + w - 66, y + 14, 13, 40);
      ctx.fillStyle = '#c24e3e'; ctx.fillRect(x + w - 66, y + 26, 13, 9);
    }
    if (spot.id === 'pier') { ctx.fillStyle = '#5e422a'; ctx.fillRect(x + 8, y + 52, 120, 7); }
    if (spot.id === 'cove') {
      ctx.strokeStyle = 'rgba(70,140,84,0.95)'; ctx.lineWidth = 4;
      for (let rI = 0; rI < 7; rI++) {
        ctx.beginPath(); ctx.moveTo(x + 26 + rI * 17, y + 92);
        ctx.quadraticCurveTo(x + 22 + rI * 17, y + 44, x + 30 + rI * 17, y + 22); ctx.stroke();
      }
    }
    const locals = SPECIES.filter((s) => s.spots.includes(spot.id)).slice(0, 3);
    locals.forEach((s, k) => drawFish(ctx, s, x + 62 + k * 84, y + 72 + (k % 2) * 10, 72, 1, 0.9 + k, { phase: k * 2 }));
    ctx.restore();
    text(ctx, spot.name, x + 14, y + 116, 19, '#f8ecd2', 'left', '700');
    text(ctx, `${spot.depthM} m deep`, x + w - 14, y + 116, 14, '#f2c14e', 'right', '700', 'Verdana, sans-serif');
    text(ctx, spot.blurb, x + 14, y + 140, 13.5, '#bcd2d8', 'left', '400', 'Verdana, sans-serif');
    const names = SPECIES.filter((s) => s.spots.includes(spot.id)).map((s) => s.name.replace(/^(Harbour|Pier|Reed|Dawn|Rose|Copper|Ember|Fog|Lighthouse|Midnight|The) /, '')).join(' · ');
    wrapText(ctx, names, x + 14, y + 162, w - 28, 12.5, '#8fb0ba');
    if (selected) text(ctx, 'FISHING HERE', x + w - 14, y + 178, 12.5, '#8cdc9f', 'right', '700', 'Verdana, sans-serif');
    buttons.push({ x, y, w, h, action: `spot:${spot.id}` });
  });

  // hour and weather pills
  text(ctx, 'HOUR', 44, 322, 14, '#f2c14e', 'left', '700', 'Verdana, sans-serif');
  TIMES.forEach((time, i) => {
    const x = 110 + i * 128, y = 306, w = 118, h = 34;
    rr(ctx, x, y, w, h, 17);
    ctx.fillStyle = G.timeId === time.id ? '#c9853a' : 'rgba(255,244,214,0.10)'; ctx.fill();
    ctx.strokeStyle = 'rgba(246,220,170,0.4)'; ctx.lineWidth = 1.2; ctx.stroke();
    text(ctx, `${time.name} ${time.clock}`, x + w / 2, y + 17.5, 13.5, '#fff6dd', 'center', '700', 'Verdana, sans-serif');
    buttons.push({ x, y, w, h, action: `time:${time.id}` });
  });
  text(ctx, 'SKY', 664, 322, 14, '#f2c14e', 'left', '700', 'Verdana, sans-serif');
  WEATHERS.forEach((weather, i) => {
    const x = 712 + i * 128, y = 306, w = 118, h = 34;
    rr(ctx, x, y, w, h, 17);
    ctx.fillStyle = G.weatherId === weather.id ? '#3f7d8c' : 'rgba(255,244,214,0.10)'; ctx.fill();
    ctx.strokeStyle = 'rgba(246,220,170,0.4)'; ctx.lineWidth = 1.2; ctx.stroke();
    text(ctx, weather.name, x + w / 2, y + 17.5, 13.5, '#fff6dd', 'center', '700', 'Verdana, sans-serif');
    buttons.push({ x, y, w, h, action: `weather:${weather.id}` });
  });

  // almanac: twelve cards
  text(ctx, 'SPECIES ALMANAC — home depth, best hour, rarity, worth', 44, 366, 14, '#f2c14e', 'left', '700', 'Verdana, sans-serif');
  SPECIES.forEach((s, i) => {
    const x = 40 + (i % 6) * 202, y = 382 + Math.floor(i / 6) * 138, w = 192, h = 126;
    const rec = G.ledger[s.id] || { count: 0, bestKg: 0 };
    drawSpeciesCard(ctx, s, x, y, w, h,
      rec.count > 0 ? `× ${rec.count} · best ${formatKg(rec.bestKg)} · ~${s.value} coins` : `not yet caught · ~${s.value} coins`);
  });
  text(ctx, 'S or Esc returns to the pier · the Dawnfish only rises at first light', W / 2, 692, 15, '#cfe0da', 'center', '600', 'Verdana, sans-serif');
}

export function drawHelpOverlay(ctx) {
  ctx.fillStyle = 'rgba(10,20,34,0.66)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 80, 700, 584, 'rgba(16,32,48,0.96)');
  text(ctx, 'How a day on the pier works', 640, 136, 30, '#f8ecd2', 'center', '700');
  const lines = [
    ['CAST', 'Hold mouse or Space to charge, release to throw. Rod and lure set the reach.'],
    ['READ', 'Nibbles dip the bobber a little. The true bite pulls it under with a ring — strike then, with a click or Space. Striking at nibbles scares the fish off for a while.'],
    ['REEL', 'Hold to wind, release to give line. Keep tension in the green band to tire the fish. When it flashes and shakes, a surge is coming: let go, or the line snaps. A snapped line only loses that fish.'],
    ['LEDGER', 'Every catch is written down and paid in coins. Fill the three daily orders for bonus coins, then spend them in the tackle shop.'],
    ['SPOTS & HOURS', 'Four spots, four hours, four weathers. Each species keeps its own depth and favourite hour — the almanac (S) tells you where to look.'],
    ['THE SEASON', 'Thirty days, then endless. Empty days still turn the page. There is no way to lose the harbour.'],
    ['KEYS', 'Space cast / strike / reel · S spots & almanac · L ledger & shop · H help · M mute · P pause'],
  ];
  let y = 182;
  for (const [head, body] of lines) {
    text(ctx, head, 336, y, 15, '#f2c14e', 'left', '700', 'Verdana, sans-serif');
    wrapText(ctx, body, 470, y, 472, 14.5, '#e8e2cf');
    y += body.length > 110 ? 74 : 50;
  }
  text(ctx, 'Click anywhere to return to the water', 640, 640, 15, '#cfe0da', 'center', '600', 'Verdana, sans-serif');
}
