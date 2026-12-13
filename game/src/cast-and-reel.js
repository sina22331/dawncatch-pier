// cast-and-reel.js — the verbs of the game: charge a cast, read the bobber,
// strike on the true dip (not the nibbles), then hold and release against
// a tension meter while the fish surges. No mashing: the line keeps score.

import { rollCatch } from './species-data.js';
import { pickBitingSpecies, secondsToBite } from './spots-and-weather.js';

export const CAST_NEAR_X = 520;
export const CAST_FAR_X = 1130;

export function freshCastState() {
  return {
    phase: 'idle',          // idle charge casting waiting bite reel landed escaped
    power: 0, powerDir: 1,
    bobberX: 0, bobberY: 0, flightT: 0, fromX: 0, fromY: 0, targetX: 0,
    waitT: 0, nibbleT: 0, nibbling: 0, biteT: 0, dip: 0,
    hooked: null, lastCatch: null,
    message: '', messageT: 0,
  };
}

function say(G, message, seconds = 2.6) {
  G.cast.message = message;
  G.cast.messageT = seconds;
}

// How far this gear throws at full power, as a fraction of the water.
export function castReach(G) {
  return Math.min(1.12, G.gear.rod.reach * G.gear.lure.reach);
}

export function beginCharge(G) {
  if (G.cast.phase !== 'idle') return false;
  G.cast.phase = 'charge';
  G.cast.power = 0.08;
  G.cast.powerDir = 1;
  return true;
}

export function releaseCast(G, tipX, tipY, events) {
  const C = G.cast;
  if (C.phase !== 'charge') return;
  C.phase = 'casting';
  C.flightT = 0;
  C.fromX = tipX; C.fromY = tipY;
  C.targetX = CAST_NEAR_X + (CAST_FAR_X - CAST_NEAR_X) * Math.min(1, C.power * castReach(G));
  C.bobberX = tipX; C.bobberY = tipY;
  events.push('cast');
}

function settleBobber(G, events) {
  const C = G.cast;
  C.phase = 'waiting';
  C.waitT = secondsToBite(G.weatherId, G.rng);
  C.nibbleT = 0.8 + G.rng() * 1.6;
  C.dip = 0;
  G.ripples.push({ x: C.bobberX, born: G.t, size: 1.4 });
  events.push('plop');
  say(G, 'Watch the bobber. Nibbles tease — the true dip pulls it under.', 3.4);
}

// The strike: only the deep dip counts. Striking at a nibble scares the fish.
export function strike(G, events) {
  const C = G.cast;
  if (C.phase === 'bite') {
    const species = pickBitingSpecies(G.spotId, G.timeId, G.weatherId, G.gear.lure, G.rng);
    const caught = rollCatch(species, G.rng);
    C.hooked = {
      species, ...caught,
      stamina: 1, tension: 0.42, overT: 0,
      surgeIn: 1.6 + G.rng() * 1.4, surgeWarn: 0, surging: 0,
      fishX: C.bobberX - 30, depthM: Math.min(G.spot.depthM - 0.6, G.gear.lure.depth + 0.4),
      phase: G.rng() * 6,
    };
    C.phase = 'reel';
    events.push('strike');
    say(G, `Hooked! Hold to wind, release when it surges. Keep tension in the green.`, 3.2);
    return true;
  }
  if (C.phase === 'waiting') {
    C.waitT += 2.4;
    C.nibbling = 0;
    say(G, 'Too eager — that was only a nibble. The fish drifts off, then returns.', 2.8);
    events.push('nibble');
    return false;
  }
  return false;
}

function updateReel(G, dt, held, events) {
  const C = G.cast, F = C.hooked;
  const control = G.gear.rod.control;
  const strength = G.gear.line.strength;

  // surge cycle: a visible warning, then the run
  if (F.surging > 0) {
    F.surging -= dt;
  } else if (F.surgeWarn > 0) {
    F.surgeWarn -= dt;
    if (F.surgeWarn <= 0) { F.surging = 0.85 + G.rng() * 0.4; events.push('surge'); }
  } else {
    F.surgeIn -= dt;
    if (F.surgeIn <= 0) {
      F.surgeWarn = 0.65;
      F.surgeIn = 2.3 + G.rng() * 1.6;
      events.push('surgeWarn');
    }
  }

  const fishPull = 0.10 * F.species.fight + (F.surging > 0 ? 0.34 * F.species.fight : 0);
  if (held) F.tension += dt * (0.52 / control) + dt * fishPull;
  else F.tension += dt * fishPull - dt * 0.62;
  F.tension = Math.max(0, Math.min(1.18, F.tension));

  const inGreen = F.tension >= 0.34 && F.tension <= 0.82;
  if (inGreen) {
    F.stamina -= dt * (0.16 + F.tension * 0.20) / (0.7 + F.species.fight * 0.55);
    if (held && Math.random() < dt * 14) events.push('click');
  } else if (F.tension < 0.2) {
    F.stamina = Math.min(1, F.stamina + dt * 0.035); // slack line, fish rests
  }

  if (F.tension > 1.0) {
    F.overT += dt / strength;
    if (F.overT > 0.55) {
      C.phase = 'escaped';
      C.hooked = null;
      events.push('snap');
      say(G, 'The line sang, then snapped. That fish keeps its story; cast again.', 3.4);
      return;
    }
  } else {
    F.overT = Math.max(0, F.overT - dt * 1.6);
  }

  // the fish comes closer as it tires, and dives when it surges
  const closeness = 1 - F.stamina;
  F.fishX += ((C.bobberX - 40 - closeness * (C.bobberX - 500)) - F.fishX) * dt * 1.4;
  const wantDepth = Math.min(G.spot.depthM - 0.5,
    G.gear.lure.depth + 0.3 + (F.surging > 0 ? 1.6 : 0) + Math.sin(G.t * 1.7 + F.phase) * 0.5);
  F.depthM += (wantDepth - F.depthM) * dt * 1.8;

  if (F.stamina <= 0) {
    C.lastCatch = { species: F.species, kg: F.kg, coins: F.coins, sizeT: F.sizeT };
    C.hooked = null;
    C.phase = 'landed';
    events.push('landed');
  }
}

export function updateFishing(G, dt, held, events) {
  const C = G.cast;
  if (C.messageT > 0) C.messageT -= dt;

  switch (C.phase) {
    case 'charge': {
      C.power += C.powerDir * dt * 0.85;
      if (C.power >= 1) { C.power = 1; C.powerDir = -1; }
      if (C.power <= 0.05) { C.power = 0.05; C.powerDir = 1; }
      break;
    }
    case 'casting': {
      C.flightT += dt / 0.85;
      const k = Math.min(1, C.flightT);
      C.bobberX = C.fromX + (C.targetX - C.fromX) * k;
      C.bobberY = C.fromY + (308 - C.fromY) * k - Math.sin(k * Math.PI) * 120;
      if (k >= 1) { C.bobberY = 308; settleBobber(G, events); }
      break;
    }
    case 'waiting': {
      C.waitT -= dt;
      C.nibbleT -= dt;
      if (C.nibbleT <= 0 && C.waitT > 0.7) {
        C.nibbling = 0.45;
        C.nibbleT = 1.1 + G.rng() * 2.2;
        G.ripples.push({ x: C.bobberX, born: G.t, size: 0.7 });
        events.push('nibble');
      }
      C.nibbling = Math.max(0, C.nibbling - dt);
      C.dip = C.nibbling > 0 ? Math.sin((0.45 - C.nibbling) / 0.45 * Math.PI) * 7 : 0;
      if (C.waitT <= 0) {
        C.phase = 'bite';
        C.biteT = 1.05;
        G.ripples.push({ x: C.bobberX, born: G.t, size: 1.8 });
        events.push('bite');
      }
      break;
    }
    case 'bite': {
      C.biteT -= dt;
      C.dip = 16 + Math.sin(G.t * 26) * 3;
      if (C.biteT <= 0) {
        C.phase = 'idle';
        C.dip = 0;
        say(G, 'It spat the hook and is gone. The ledger forgives; cast again.', 3);
        events.push('escaped');
      }
      break;
    }
    case 'reel':
      updateReel(G, dt, held, events);
      break;
    default:
      break;
  }
}

// After a landing or escape the pier is quiet again.
export function backToIdle(G) {
  G.cast.phase = 'idle';
  G.cast.dip = 0;
  G.cast.power = 0;
}
