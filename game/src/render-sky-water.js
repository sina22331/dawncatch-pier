// render-sky-water.js — the harbour itself: dawn sky, lighthouse, boats,
// the pier, animated water, and the underwater cross-section beneath it.
// Everything is drawn with paths; there are no image files in this game.

export const W = 1280;
export const H = 720;
export const SURFACE_Y = 308;

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill = 'rgba(16,30,46,0.82)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(246,220,170,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, size, color, align = 'left', weight = '600', font = 'Georgia, serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function cloud(ctx, x, y, s, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha; ctx.fillStyle = color;
  for (const [dx, dy, r] of [[0, 0, 34], [38, 6, 26], [-38, 8, 24], [12, -14, 26]]) {
    ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s, r * 0.52 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function boat(ctx, x, y, s, hull, t, phase) {
  const bob = Math.sin(t * 0.9 + phase) * 3;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s);
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-46, 0); ctx.lineTo(46, 0); ctx.lineTo(32, 16); ctx.lineTo(-30, 16); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,28,40,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -58); ctx.stroke();
  ctx.fillStyle = 'rgba(247,238,218,0.92)';
  ctx.beginPath(); ctx.moveTo(3, -56); ctx.lineTo(3, -6); ctx.lineTo(34, -6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(230,214,188,0.85)';
  ctx.beginPath(); ctx.moveTo(-3, -50); ctx.lineTo(-3, -6); ctx.lineTo(-26, -6); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function lighthouse(ctx, x, baseY, t, lampOn) {
  ctx.save(); ctx.translate(x, baseY);
  // rock
  ctx.fillStyle = '#2c3a4a';
  ctx.beginPath();
  ctx.moveTo(-64, 6); ctx.lineTo(-34, -26); ctx.lineTo(30, -30); ctx.lineTo(66, 6); ctx.closePath(); ctx.fill();
  // tower, banded
  const bands = ['#e8e0cc', '#c24e3e', '#e8e0cc', '#c24e3e', '#e8e0cc'];
  for (let i = 0; i < 5; i++) {
    const y0 = -28 - i * 30, w0 = 30 - i * 2.4, w1 = 30 - (i + 1) * 2.4;
    ctx.fillStyle = bands[i];
    ctx.beginPath();
    ctx.moveTo(-w0, y0); ctx.lineTo(w0, y0); ctx.lineTo(w1, y0 - 30); ctx.lineTo(-w1, y0 - 30);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#22303f';
  ctx.fillRect(-19, -196, 38, 18);           // lamp room
  ctx.beginPath(); ctx.moveTo(-24, -196); ctx.lineTo(0, -216); ctx.lineTo(24, -196); ctx.closePath(); ctx.fill();
  const glow = lampOn ? 0.75 + Math.sin(t * 1.4) * 0.15 : 0.25;
  const grad = ctx.createRadialGradient(0, -187, 2, 0, -187, 90);
  grad.addColorStop(0, `rgba(255,214,130,${glow})`);
  grad.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(0, -187, 90, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd982';
  ctx.beginPath(); ctx.arc(0, -187, 7, 0, Math.PI * 2); ctx.fill();
  if (lampOn) { // slow sweeping beam
    const ang = Math.sin(t * 0.22) * 0.5 + Math.PI;
    ctx.save(); ctx.translate(0, -187); ctx.rotate(ang);
    const beam = ctx.createLinearGradient(0, 0, 430, 0);
    beam.addColorStop(0, 'rgba(255,220,150,0.30)');
    beam.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(430, -46); ctx.lineTo(430, 46); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawSkyAndHarbour(ctx, view) {
  const { palette, t, weatherId } = view;
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  sky.addColorStop(0, palette.skyTop);
  sky.addColorStop(0.55, palette.skyMid);
  sky.addColorStop(1, palette.skyLow);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, SURFACE_Y + 2);

  // sun or moon
  const sunX = 880, sunY = SURFACE_Y - 40 - palette.sun * 190;
  if (palette.sun > -0.2) {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255,205,120,0.85)');
    glow.addColorStop(0.25, 'rgba(255,180,110,0.35)');
    glow.addColorStop(1, 'rgba(255,180,110,0)');
    ctx.fillStyle = glow; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = '#ffe3a8';
    ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#e9ecdf';
    ctx.beginPath(); ctx.arc(1020, 84, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette.skyTop;
    ctx.beginPath(); ctx.arc(1032, 76, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173) % W, sy = (i * 97) % 210;
      ctx.globalAlpha = 0.35 + ((i * 37) % 10) / 16;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // clouds drifting
  const cloudColor = palette.sun > 0.5 ? '#ffffff' : '#f2c9b8';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (4 + i)) % (W + 260)) - 130;
    cloud(ctx, cx, 52 + (i % 3) * 44, 0.8 + (i % 3) * 0.35, cloudColor, weatherId === 'rain' ? 0.55 : 0.4);
  }

  // far hills and harbour rooftops
  ctx.fillStyle = 'rgba(38,54,78,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, SURFACE_Y - 46 - Math.sin(x * 0.004 + 1.2) * 30 - Math.sin(x * 0.011) * 10);
  ctx.lineTo(W, SURFACE_Y); ctx.closePath(); ctx.fill();

  ctx.fillStyle = 'rgba(26,38,56,0.88)';
  const houses = [[330, 34], [386, 46], [446, 30], [500, 52], [562, 36], [618, 44]];
  for (const [hx, hh] of houses) {
    ctx.fillRect(hx, SURFACE_Y - hh, 44, hh);
    ctx.beginPath();
    ctx.moveTo(hx - 4, SURFACE_Y - hh); ctx.lineTo(hx + 22, SURFACE_Y - hh - 18); ctx.lineTo(hx + 48, SURFACE_Y - hh);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = palette.sun < 0.3 ? 'rgba(255,205,120,0.95)' : 'rgba(200,220,235,0.5)';
    ctx.fillRect(hx + 9, SURFACE_Y - hh + 12, 7, 9);
    ctx.fillRect(hx + 27, SURFACE_Y - hh + 12, 7, 9);
    ctx.fillStyle = 'rgba(26,38,56,0.88)';
  }

  boat(ctx, 716, SURFACE_Y - 4, 0.95, '#7a4436', t, 0.4);
  boat(ctx, 992, SURFACE_Y - 2, 0.7, '#33566e', t, 2.1);
  lighthouse(ctx, 1168, SURFACE_Y + 4, t, palette.sun < 0.35);

  // gulls: two slow arcs each
  ctx.strokeStyle = 'rgba(30,42,58,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const gx = ((i * 311 + t * (13 + i * 3)) % (W + 160)) - 80;
    const gy = 78 + (i % 3) * 36 + Math.sin(t * 1.3 + i * 2) * 7;
    const flap = Math.sin(t * 5 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap); ctx.quadraticCurveTo(gx - 4, gy - 6, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 6, gx + 13, gy + flap);
    ctx.stroke();
  }
}

function weedBlade(ctx, x, baseY, h, sway, color) {
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + sway * 0.4, baseY - h * 0.6, x + sway, baseY - h);
  ctx.stroke();
}

export function drawUnderwater(ctx, view) {
  const { palette, t, spot } = view;
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, palette.water);
  grad.addColorStop(1, palette.deep);
  ctx.fillStyle = grad; ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);

  // light shafts from the surface
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = 180 + i * 240 + Math.sin(t * 0.3 + i) * 26;
    const shaft = ctx.createLinearGradient(x, SURFACE_Y, x + 130, H);
    shaft.addColorStop(0, `rgba(255,225,170,${palette.sun > 0 ? 0.13 : 0.04})`);
    shaft.addColorStop(1, 'rgba(255,225,170,0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y); ctx.lineTo(x + 74, SURFACE_Y); ctx.lineTo(x + 210, H); ctx.lineTo(x + 60, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // sun glitter path on the surface
  if (palette.sun > -0.2) {
    for (let i = 0; i < 46; i++) {
      const gx = 800 + ((i * 61) % 190) - 40 + Math.sin(t * 2.2 + i * 3.1) * 9;
      const gy = SURFACE_Y + 6 + ((i * 29) % 120);
      ctx.fillStyle = `rgba(255,214,140,${0.35 - ((i * 29) % 120) / 420})`;
      ctx.fillRect(gx, gy, 16 + (i % 4) * 7, 2.4);
    }
  }

  // sandy floor with rocks
  ctx.fillStyle = 'rgba(20,36,48,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, H - 34 - Math.sin(x * 0.008 + 2) * 16);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(52,72,88,0.9)';
  for (const [rx, rw] of [[120, 90], [430, 64], [760, 110], [1080, 84]]) {
    ctx.beginPath(); ctx.ellipse(rx, H - 30, rw, 30, 0, Math.PI, Math.PI * 2); ctx.fill();
  }
  if (spot.id === 'rocks') {
    ctx.fillStyle = 'rgba(40,56,72,0.95)';
    for (const [rx, rh] of [[1010, 150], [1120, 210], [1215, 120]]) {
      ctx.beginPath();
      ctx.moveTo(rx - 56, H); ctx.lineTo(rx - 20, H - rh); ctx.lineTo(rx + 26, H - rh - 24); ctx.lineTo(rx + 58, H);
      ctx.closePath(); ctx.fill();
    }
  }

  // weed beds (Reed Cove is lush, the channel is bare)
  const weedCount = Math.round(26 * spot.weed) + 5;
  for (let i = 0; i < weedCount; i++) {
    const x = 40 + ((i * 149) % 1200);
    const h = 70 + ((i * 53) % 130);
    weedBlade(ctx, x, H - 26, h, Math.sin(t * 0.8 + i * 1.3) * 16, i % 3 ? 'rgba(46,110,84,0.75)' : 'rgba(74,140,96,0.8)');
  }
  if (spot.id === 'cove') { // reeds breaking the surface
    for (let i = 0; i < 16; i++) {
      const x = 60 + i * 26 + ((i * 37) % 12);
      weedBlade(ctx, x, SURFACE_Y + 130, 210 + (i % 4) * 22, Math.sin(t + i) * 7, 'rgba(70,120,72,0.9)');
      ctx.fillStyle = '#6e4f2a';
      ctx.fillRect(x + Math.sin(t + i) * 7 - 3, SURFACE_Y - 96 - (i % 4) * 22, 6, 26);
    }
  }

  // bubbles rising
  ctx.strokeStyle = 'rgba(220,240,245,0.5)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 22; i++) {
    const bx = (i * 197) % W;
    const by = H - ((t * (16 + (i % 5) * 6) + i * 83) % (H - SURFACE_Y - 30));
    ctx.beginPath(); ctx.arc(bx + Math.sin(t * 2 + i) * 5, by, 2 + (i % 3), 0, Math.PI * 2); ctx.stroke();
  }

  // depth ruler on the right edge
  ctx.fillStyle = 'rgba(235,244,240,0.75)';
  ctx.font = '600 13px Georgia, serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let m = 2; m <= spot.depthM; m += 2) {
    const y = SURFACE_Y + (m / spot.depthM) * (H - SURFACE_Y - 46);
    ctx.fillRect(W - 46, y, 16, 2);
    ctx.fillText(`${m} m`, W - 52, y);
  }
}

export function drawWaterSurface(ctx, view, ripples) {
  const { t, weatherId } = view;
  ctx.strokeStyle = 'rgba(255,240,210,0.55)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = SURFACE_Y + Math.sin(x * 0.021 + t * 1.7) * 2.6 + Math.sin(x * 0.007 - t) * 1.8;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 1.6;
  for (let row = 0; row < 3; row++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 22) {
      const y = SURFACE_Y + 14 + row * 17 + Math.sin(x * 0.017 + t * 1.3 + row * 2) * 2.2;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  for (const ripple of ripples) {
    const age = t - ripple.born;
    if (age < 0 || age > 1.6) continue;
    ctx.strokeStyle = `rgba(255,246,220,${0.65 * (1 - age / 1.6)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ripple.x, SURFACE_Y + 3, 8 + age * 46 * ripple.size, 3 + age * 10 * ripple.size, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (weatherId === 'rain') {
    ctx.strokeStyle = 'rgba(210,230,245,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = (i * 149 + t * 340) % (W + 60) - 30;
      const y = (i * 211 + t * 620) % H;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15);
    }
    ctx.stroke();
  }
  if (weatherId === 'fog') {
    const fog = ctx.createLinearGradient(0, 90, 0, SURFACE_Y + 70);
    fog.addColorStop(0, 'rgba(226,232,230,0.10)');
    fog.addColorStop(0.7, 'rgba(226,232,230,0.52)');
    fog.addColorStop(1, 'rgba(226,232,230,0.06)');
    ctx.fillStyle = fog; ctx.fillRect(0, 90, W, SURFACE_Y - 20);
  }
}

export function drawPier(ctx, view) {
  const deckY = SURFACE_Y - 26;
  ctx.fillStyle = '#4a3626';
  for (const px of [36, 150, 264, 356]) ctx.fillRect(px, deckY, 17, H - deckY - 60);
  ctx.fillStyle = 'rgba(30,22,16,0.35)';
  for (const px of [36, 150, 264, 356]) ctx.fillRect(px, SURFACE_Y + 4, 17, H - SURFACE_Y - 64);
  // deck planks
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#7d5a38' : '#8a653f';
    ctx.fillRect(i * 46, deckY, 44, 15);
  }
  ctx.fillStyle = '#5e422a'; ctx.fillRect(0, deckY + 15, 412, 9);
  // a lantern post, lit when the light is low
  ctx.fillStyle = '#3c2c1e'; ctx.fillRect(58, deckY - 118, 8, 118);
  ctx.fillRect(38, deckY - 124, 48, 7);
  const lit = view.palette.sun < 0.4;
  if (lit) {
    const glow = ctx.createRadialGradient(80, deckY - 102, 3, 80, deckY - 102, 86);
    glow.addColorStop(0, 'rgba(255,205,120,0.75)');
    glow.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, deckY - 190, 176, 176);
  }
  ctx.fillStyle = '#2c2118'; ctx.fillRect(68, deckY - 117, 24, 30);
  ctx.fillStyle = lit ? '#ffd982' : '#b9c9c2'; ctx.fillRect(72, deckY - 113, 16, 22);
  // bucket of the day's catch + a coiled rope
  ctx.fillStyle = '#8a4a3a';
  ctx.beginPath();
  ctx.moveTo(112, deckY - 30); ctx.lineTo(152, deckY - 30); ctx.lineTo(146, deckY); ctx.lineTo(118, deckY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9d6d2';
  ctx.beginPath(); ctx.ellipse(132, deckY - 31, 19, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b39b6d'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(196, deckY - 4, 24, 7, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(196, deckY - 9, 17, 5, 0, 0, Math.PI * 2); ctx.stroke();
  return deckY;
}
