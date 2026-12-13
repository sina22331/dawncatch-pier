// render-angler-fish.js — the keeper's kid on the pier, and twelve fish that
// each look like themselves: sprat, perch, pike, catfish, the Dawnfish.
// One parametric body, twelve silhouettes, patterns and tempers.

function bodyPath(ctx, L, Hh) {
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);                                        // nose
  ctx.bezierCurveTo(L * 0.28, -Hh * 0.62, -L * 0.18, -Hh * 0.58, -L * 0.42, -Hh * 0.16);
  ctx.lineTo(-L * 0.42, Hh * 0.16);
  ctx.bezierCurveTo(-L * 0.18, Hh * 0.58, L * 0.28, Hh * 0.62, L * 0.5, 0);
  ctx.closePath();
}

function tailPath(ctx, species, L, Hh, wag) {
  const x = -L * 0.42, spread = Hh * (species.tail === 'flow' ? 1.15 : 0.78);
  ctx.beginPath();
  if (species.tail === 'fork') {
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x - L * 0.16, -spread * 0.7 + wag, x - L * 0.24, -spread + wag);
    ctx.quadraticCurveTo(x - L * 0.13, 0, x - L * 0.24, spread + wag);
    ctx.quadraticCurveTo(x - L * 0.16, spread * 0.7 + wag, x, 0);
  } else if (species.tail === 'square') {
    ctx.moveTo(x, -Hh * 0.2);
    ctx.lineTo(x - L * 0.2, -spread * 0.72 + wag);
    ctx.lineTo(x - L * 0.2, spread * 0.72 + wag);
    ctx.lineTo(x, Hh * 0.2);
  } else { // round / flowing fan
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x - L * 0.2, -spread + wag, x - L * 0.3, -spread * 0.3 + wag, x - L * 0.3, wag);
    ctx.bezierCurveTo(x - L * 0.3, spread * 0.3 + wag, x - L * 0.2, spread + wag, x, 0);
  }
  ctx.closePath();
}

function pattern(ctx, species, L, Hh) {
  ctx.save();
  bodyPath(ctx, L, Hh); ctx.clip();
  if (species.pattern === 'bands') {
    ctx.fillStyle = species.accent;
    for (let i = 0; i < 5; i++) {
      const x = L * 0.3 - i * L * 0.17;
      ctx.beginPath();
      ctx.moveTo(x, -Hh * 0.62); ctx.lineTo(x - L * 0.07, -Hh * 0.62);
      ctx.lineTo(x - L * 0.11, Hh * 0.62); ctx.lineTo(x - L * 0.03, Hh * 0.62);
      ctx.closePath(); ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
    }
  } else if (species.pattern === 'waves') {
    ctx.strokeStyle = species.accent; ctx.lineWidth = Math.max(2, Hh * 0.09); ctx.globalAlpha = 0.7;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      for (let x = -L * 0.42; x <= L * 0.34; x += 8) {
        const y = -Hh * 0.34 + i * Hh * 0.2 + Math.sin(x * 0.09 + i * 2) * Hh * 0.06;
        if (x === -L * 0.42) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (species.pattern === 'spots' || species.pattern === 'mottle') {
    ctx.fillStyle = species.accent;
    const n = species.pattern === 'spots' ? 26 : 34;
    for (let i = 0; i < n; i++) {
      const x = -L * 0.4 + ((i * 53) % 100) / 100 * L * 0.82;
      const y = -Hh * 0.42 + ((i * 37) % 100) / 100 * Hh * 0.8;
      ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.arc(x, y, Math.max(1.6, Hh * 0.055), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = species.accent; ctx.lineWidth = 1.6; ctx.globalAlpha = 0.4;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        const x = -L * 0.36 + col * L * 0.12 + (row % 2) * L * 0.06;
        const y = -Hh * 0.3 + row * Hh * 0.2;
        ctx.beginPath(); ctx.arc(x, y, Hh * 0.14, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  } else if (species.pattern === 'stripe') {
    ctx.fillStyle = species.accent; ctx.globalAlpha = 0.65;
    ctx.fillRect(-L * 0.42, -Hh * 0.1, L * 0.9, Hh * 0.17);
    ctx.globalAlpha = 1;
  } else if (species.pattern === 'glow') {
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, L * 0.62);
    grad.addColorStop(0, 'rgba(255,246,205,0.95)');
    grad.addColorStop(0.55, 'rgba(255,196,96,0.45)');
    grad.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = grad; ctx.fillRect(-L * 0.7, -Hh, L * 1.4, Hh * 2);
    ctx.fillStyle = '#fff6dd';
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.arc(-L * 0.34 + i * L * 0.065, Math.sin(i * 1.9) * Hh * 0.24, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// size = body length in pixels. dir = 1 faces right, -1 faces left.
export function drawFish(ctx, species, x, y, size, dir, t, opts = {}) {
  const L = size * species.len, Hh = size * species.hgt * 1.45;
  const thrash = opts.hooked ? 2.6 : 1;
  const wag = Math.sin(t * (opts.hooked ? 11 : 4.2) + (opts.phase || 0)) * Hh * 0.16 * thrash;
  const tilt = (opts.tilt || 0) + Math.sin(t * 2.1 + (opts.phase || 0)) * 0.05;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(tilt);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (species.id === 'dawnfish') {
    const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, L * 0.95);
    halo.addColorStop(0, 'rgba(255,210,120,0.5)');
    halo.addColorStop(1, 'rgba(255,210,120,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, L * 0.95, 0, Math.PI * 2); ctx.fill();
  }
  // tail and fins behind the body
  ctx.fillStyle = species.fin;
  tailPath(ctx, species, L, Hh, wag); ctx.fill();
  ctx.beginPath(); // dorsal fin
  ctx.moveTo(L * 0.14, -Hh * 0.44);
  ctx.quadraticCurveTo(-L * 0.05, -Hh * 0.86, -L * 0.26, -Hh * 0.42);
  ctx.quadraticCurveTo(-L * 0.05, -Hh * 0.34, L * 0.14, -Hh * 0.44);
  ctx.fill();
  // body with a lit back and pale belly
  const grad = ctx.createLinearGradient(0, -Hh * 0.6, 0, Hh * 0.6);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  bodyPath(ctx, L, Hh);
  ctx.fillStyle = grad; ctx.fill();
  pattern(ctx, species, L, Hh);
  bodyPath(ctx, L, Hh);
  ctx.strokeStyle = 'rgba(18,30,42,0.35)'; ctx.lineWidth = 1.6; ctx.stroke();
  // pectoral fin, beating
  ctx.fillStyle = species.fin; ctx.globalAlpha *= 0.9;
  ctx.beginPath();
  ctx.moveTo(L * 0.16, Hh * 0.12);
  ctx.quadraticCurveTo(L * 0.02, Hh * 0.5 + wag * 0.4, -L * 0.08, Hh * 0.34);
  ctx.quadraticCurveTo(L * 0.04, Hh * 0.1, L * 0.16, Hh * 0.12);
  ctx.fill();
  ctx.globalAlpha = opts.alpha !== undefined ? opts.alpha : 1;
  // gill curve, eye, mouth
  ctx.strokeStyle = 'rgba(18,30,42,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(L * 0.24, 0, Hh * 0.42, -1.1, 1.1); ctx.stroke();
  const eyeX = L * 0.36, eyeY = -Hh * 0.14;
  ctx.fillStyle = '#f4f1e2';
  ctx.beginPath(); ctx.arc(eyeX, eyeY, Math.min(9, Math.max(2.4, Hh * 0.09)), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#16222e';
  ctx.beginPath(); ctx.arc(eyeX + 1, eyeY, Math.min(4.6, Math.max(1.4, Hh * 0.05)), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(18,30,42,0.65)'; ctx.lineWidth = 2.2;
  ctx.beginPath();
  if (species.jaw) { // the pike's long grin
    ctx.moveTo(L * 0.5, Hh * 0.05); ctx.lineTo(L * 0.18, Hh * 0.16);
    ctx.moveTo(L * 0.46, Hh * 0.1); ctx.lineTo(L * 0.44, Hh * 0.2);
    ctx.moveTo(L * 0.38, Hh * 0.13); ctx.lineTo(L * 0.36, Hh * 0.23);
  } else {
    ctx.arc(L * 0.44, Hh * 0.08, Hh * 0.13, 0.4, 2.2);
  }
  ctx.stroke();
  if (species.whiskers || species.whisker) {
    ctx.strokeStyle = species.accent; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    const pairs = species.whiskers ? 3 : 1;
    for (let i = 0; i < pairs; i++) {
      ctx.beginPath();
      ctx.moveTo(L * 0.46, Hh * 0.1 + i * 3);
      ctx.quadraticCurveTo(L * 0.62, Hh * (0.2 + i * 0.16), L * 0.58, Hh * (0.44 + i * 0.2));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(L * 0.46, Hh * 0.04 - i * 2);
      ctx.quadraticCurveTo(L * 0.64, -Hh * (0.05 + i * 0.12), L * 0.62, -Hh * (0.3 + i * 0.16));
      ctx.stroke();
    }
  }
  ctx.restore();
  return { noseX: x + dir * L * 0.5, noseY: y };
}

// The keeper's kid: yellow sou'wester, teal coat, red scarf, ledger satchel.
// pose: 'idle' | 'aim' | 'cast' | 'wait' | 'reel' | 'landed'; bend = rod load 0..1
export function drawAngler(ctx, x, deckY, pose, t, bend = 0, scale = 1) {
  const bob = Math.sin(t * 1.6) * 1.6;
  const lean = pose === 'reel' ? -7 - bend * 8 : pose === 'cast' ? 9 : pose === 'aim' ? -6 : 0;
  ctx.save();
  ctx.translate(x, deckY + bob * 0.3);
  ctx.scale(scale, scale);
  // legs and boots
  ctx.fillStyle = '#33465e';
  ctx.fillRect(-13, -52, 11, 46); ctx.fillRect(4, -52, 11, 46);
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(-16, -9, 17, 9); ctx.fillRect(3, -9, 18, 9);
  // coat
  ctx.save(); ctx.translate(0, -52); ctx.rotate(lean * Math.PI / 180);
  const coat = ctx.createLinearGradient(0, -66, 0, 4);
  coat.addColorStop(0, '#2e7d7b'); coat.addColorStop(1, '#1f5a5e');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-17, 2); ctx.quadraticCurveTo(-20, -44, -13, -62);
  ctx.lineTo(15, -62); ctx.quadraticCurveTo(21, -40, 18, 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-17, -14, 35, 6); // belt stripe
  // satchel with the ledger poking out
  ctx.fillStyle = '#8a5a34'; rrPath(ctx, -30, -34, 22, 26, 4); ctx.fill();
  ctx.fillStyle = '#f3e9cf'; ctx.fillRect(-27, -42, 15, 11);
  ctx.strokeStyle = '#b85c50'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-25, -38); ctx.lineTo(-15, -38); ctx.stroke();
  // scarf
  ctx.fillStyle = '#c94f38';
  ctx.fillRect(-11, -68, 24, 9);
  ctx.beginPath();
  ctx.moveTo(-9, -60); ctx.quadraticCurveTo(-20 - Math.sin(t * 2.4) * 4, -40, -13, -26);
  ctx.lineTo(-4, -30); ctx.quadraticCurveTo(-6, -46, -2, -60); ctx.closePath(); ctx.fill();
  // head and sou'wester hat
  ctx.fillStyle = '#eebd93';
  ctx.beginPath(); ctx.arc(3, -80, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5e422a';
  ctx.beginPath(); ctx.arc(3, -86, 15, Math.PI * 0.95, Math.PI * 1.95); ctx.fill(); // hair
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.ellipse(3, -91, 24, 6.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3, -92, 14, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#22303f';
  ctx.beginPath(); ctx.arc(11, -79, 2.1, 0, Math.PI * 2); ctx.fill(); // eye
  ctx.strokeStyle = '#a86a4a'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(12, -72, 4.5, 0.3, 1.7); ctx.stroke(); // smile
  ctx.restore();

  // arms + rod: shoulder to hands to a bending tip
  const shoulder = { x: 8 + lean * 0.5, y: -104 };
  const grip = pose === 'landed'
    ? { x: 34, y: -104 }
    : { x: 40 + (pose === 'aim' ? -14 : 0), y: -88 + (pose === 'reel' ? Math.sin(t * 9) * 3 : 0) };
  const rodAngle = pose === 'aim' ? -2.25 : pose === 'cast' ? -0.5 : pose === 'landed' ? -0.55 : -0.82;
  const rodLen = 195 / scale; // world-space rod length, whatever the body scale
  const tip = {
    x: grip.x + Math.cos(rodAngle) * rodLen,
    y: grip.y + Math.sin(rodAngle) * rodLen + bend * 74,
  };
  ctx.strokeStyle = '#6e4f2a'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 9);
  ctx.quadraticCurveTo(
    grip.x + Math.cos(rodAngle) * rodLen * 0.55,
    grip.y + Math.sin(rodAngle) * rodLen * 0.55 + bend * 26,
    tip.x, tip.y,
  );
  ctx.stroke();
  ctx.strokeStyle = '#eebd93'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.strokeStyle = '#2e7d7b'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y);
  ctx.lineTo(shoulder.x + (grip.x - shoulder.x) * 0.55, shoulder.y + (grip.y - shoulder.y) * 0.55); ctx.stroke();
  // reel drum
  ctx.fillStyle = '#c9a24e';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 13, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6a2a';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 13, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  return { tipX: x + tip.x * scale, tipY: deckY + bob * 0.3 + tip.y * scale,
    handX: x + grip.x * scale, handY: deckY + bob * 0.3 + grip.y * scale };
}

function rrPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// The line: a sagging curve when slack, a taut singing straight when loaded.
export function drawLine(ctx, fromX, fromY, toX, toY, tension, t) {
  const sag = Math.max(2, 46 - tension * 52);
  const midX = (fromX + toX) / 2, midY = (fromY + toY) / 2 + sag;
  ctx.strokeStyle = tension > 0.82 ? 'rgba(255,190,140,0.95)' : 'rgba(245,248,240,0.88)';
  ctx.lineWidth = tension > 0.5 ? 2.4 : 1.8;
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.quadraticCurveTo(midX, midY + Math.sin(t * 3) * (1 - tension) * 2, toX, toY);
  ctx.stroke();
}

export function drawBobber(ctx, x, y, dip, t) {
  const bobY = y + Math.sin(t * 2.3) * 2 + dip;
  ctx.save(); ctx.translate(x, bobY);
  ctx.strokeStyle = 'rgba(240,240,230,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 2); ctx.stroke();
  ctx.fillStyle = '#c94f38';
  ctx.beginPath(); ctx.arc(0, -17, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f3e9cf';
  ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c94f38';
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI); ctx.fill();
  ctx.restore();
  return bobY;
}
