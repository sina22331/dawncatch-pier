// spots-and-weather.js — four places to fish, four times of day, four weathers,
// and the odds table that turns all of them into "what bites here, now".

import { SPECIES } from './species-data.js';

export const SPOTS = [
  { id: 'pier',    name: 'The Quiet Pier',   depthM: 4,  blurb: 'home water, sprats and perch',     sky: 0.0,  weed: 0.35 },
  { id: 'cove',    name: 'Reed Cove',        depthM: 5,  blurb: 'still water, carp and fog pike',   sky: 0.25, weed: 1.0 },
  { id: 'rocks',   name: 'Lighthouse Rocks', depthM: 7,  blurb: 'mackerel run past the light',      sky: 0.55, weed: 0.2 },
  { id: 'channel', name: 'The Deep Channel', depthM: 10, blurb: 'cod and midnight catfish below',   sky: 0.8,  weed: 0.1 },
];
export const spotById = (id) => SPOTS.find((s) => s.id === id);

export const TIMES = [
  { id: 'dawn',  name: 'Dawn',  clock: '05:40', skyTop: '#3d4a7a', skyMid: '#c96f6a', skyLow: '#f6c177', sun: 0.16, water: '#2e5f6e', deep: '#17384a' },
  { id: 'noon',  name: 'Noon',  clock: '12:10', skyTop: '#4a90c4', skyMid: '#8fc3dd', skyLow: '#dff0e8', sun: 0.85, water: '#2f7d8c', deep: '#1a4a5e' },
  { id: 'dusk',  name: 'Dusk',  clock: '19:20', skyTop: '#43386b', skyMid: '#b85c6e', skyLow: '#f29a5c', sun: 0.12, water: '#33566e', deep: '#1a2f47' },
  { id: 'night', name: 'Night', clock: '23:05', skyTop: '#10182e', skyMid: '#1d2a47', skyLow: '#2c3d5c', sun: -0.4, water: '#1d3d52', deep: '#0d2033' },
];
export const timeById = (id) => TIMES.find((t) => t.id === id);

export const WEATHERS = [
  { id: 'calm',   name: 'Calm',   bite: 1.0,  note: 'glass water, honest bites' },
  { id: 'breeze', name: 'Breeze', bite: 1.15, note: 'a ripple hides the line' },
  { id: 'rain',   name: 'Rain',   bite: 1.3,  note: 'fish rise to the drumming' },
  { id: 'fog',    name: 'Fog',    bite: 0.9,  note: 'slow, but the pike prowl' },
];
export const weatherById = (id) => WEATHERS.find((w) => w.id === id);

// A tiny seeded generator so a staged screenshot and a saved day agree.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Weight of one species biting: home spot, favourite hour, lure pull,
// how close the lure's depth is to where the species lives, and rarity.
export function biteWeight(species, spotId, timeId, weatherId, lure) {
  if (!species.spots.includes(spotId)) return 0;
  let w = Math.pow(0.42, species.rarity - 1);
  if (species.best === timeId) w *= 2.6;
  if (lure && lure.pull.includes(species.id)) w *= 2.3;
  if (lure) {
    const mid = (species.depth[0] + species.depth[1]) / 2;
    w *= Math.max(0.25, 1.25 - Math.abs(mid - lure.depth) * 0.22);
  }
  if (weatherId === 'fog' && species.id === 'pike') w *= 2.2;
  if (weatherId === 'rain' && (species.id === 'carp' || species.id === 'catfish')) w *= 1.7;
  if (timeId === 'night' && species.rarity >= 4) w *= 1.8;
  return w;
}

export function pickBitingSpecies(spotId, timeId, weatherId, lure, rng) {
  const rows = SPECIES.map((s) => ({ s, w: biteWeight(s, spotId, timeId, weatherId, lure) }))
    .filter((r) => r.w > 0);
  const total = rows.reduce((sum, r) => sum + r.w, 0);
  let roll = rng() * total;
  for (const row of rows) { roll -= row.w; if (roll <= 0) return row.s; }
  return rows[rows.length - 1].s;
}

// Seconds of quiet before something notices the bobber.
export function secondsToBite(weatherId, rng) {
  const w = weatherById(weatherId);
  return (2.2 + rng() * 4.5) / w.bite;
}

// The season calendar: thirty named days, then the harbour just keeps going.
export const SEASON_DAYS = 30;
export function dayLabel(day) {
  if (day <= SEASON_DAYS) return `Day ${day} of ${SEASON_DAYS}`;
  return `Day ${day} · endless season`;
}
export function weatherForDay(day, rng) {
  const roll = rng();
  if (day === 1) return 'calm';
  return roll < 0.42 ? 'calm' : roll < 0.68 ? 'breeze' : roll < 0.86 ? 'rain' : 'fog';
}
