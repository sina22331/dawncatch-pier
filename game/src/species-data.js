// species-data.js — the twelve harbour species, the six lures, rods and lines.
// Every number the ledger, almanac and shop print comes from these tables.

export const SPECIES = [
  { id: 'sprat',    name: 'Harbour Sprat',   latin: 'the pier kettle fish', depth: [0.5, 2],   best: 'dawn',  rarity: 1, value: 4,   kg: [0.05, 0.3],  len: 0.62, hgt: 0.20, tail: 'fork',  pattern: 'plain',  body: '#b9cdd6', belly: '#eef4f2', fin: '#7fa3b3', accent: '#5d8496', fight: 0.35, spots: ['pier', 'cove', 'rocks', 'channel'] },
  { id: 'dace',     name: 'Dawn Dace',       latin: 'first light, first bite', depth: [0.5, 2.5], best: 'dawn', rarity: 1, value: 6,  kg: [0.1, 0.5],   len: 0.72, hgt: 0.22, tail: 'fork',  pattern: 'stripe', body: '#d9b36c', belly: '#f7ead0', fin: '#b98a3e', accent: '#8a6425', fight: 0.45, spots: ['pier', 'cove'] },
  { id: 'perch',    name: 'Pier Perch',      latin: 'stripes like pier posts', depth: [1, 3.5],  best: 'noon',  rarity: 2, value: 9,   kg: [0.2, 0.9],   len: 0.80, hgt: 0.34, tail: 'round', pattern: 'bands',  body: '#7d9b57', belly: '#e9e4bd', fin: '#c96f3b', accent: '#42582e', fight: 0.6,  spots: ['pier', 'cove', 'rocks'] },
  { id: 'rudd',     name: 'Reed Rudd',       latin: 'gold hiding in the reeds', depth: [0.5, 2], best: 'dusk', rarity: 2, value: 11,  kg: [0.2, 1.0],   len: 0.82, hgt: 0.32, tail: 'fork',  pattern: 'scales', body: '#d9a441', belly: '#f6dfae', fin: '#c94f38', accent: '#9c6a1d', fight: 0.62, spots: ['cove', 'pier'] },
  { id: 'mackerel', name: 'Mackerel Runner', latin: 'never stops, never waits', depth: [1.5, 4], best: 'noon',  rarity: 2, value: 13,  kg: [0.3, 1.2],   len: 1.00, hgt: 0.24, tail: 'fork',  pattern: 'waves',  body: '#3e7ea6', belly: '#e8f0ee', fin: '#2c5a78', accent: '#173c52', fight: 0.95, spots: ['rocks', 'channel', 'pier'] },
  { id: 'bream',    name: 'Rose Bream',      latin: 'a pink dinner plate', depth: [2, 5],          best: 'dusk',  rarity: 3, value: 18,  kg: [0.5, 2.2],   len: 0.86, hgt: 0.52, tail: 'round', pattern: 'scales', body: '#d98a7e', belly: '#f6d9c8', fin: '#b85c50', accent: '#8c3f36', fight: 0.8,  spots: ['rocks', 'channel', 'cove'] },
  { id: 'carp',     name: 'Copper Carp',     latin: 'old, slow, and heavy', depth: [2, 4.5],       best: 'noon',  rarity: 3, value: 22,  kg: [1.0, 4.5],   len: 1.02, hgt: 0.42, tail: 'round', pattern: 'scales', body: '#b07a3f', belly: '#ecd3a4', fin: '#7d5326', accent: '#5e3c17', fight: 1.05, spots: ['cove', 'channel'] },
  { id: 'trout',    name: 'Ember Trout',     latin: 'sparks along its flank', depth: [1, 3],      best: 'dawn',  rarity: 3, value: 26,  kg: [0.4, 1.8],   len: 0.95, hgt: 0.30, tail: 'square',pattern: 'spots',  body: '#8a9a7b', belly: '#f2e3c2', fin: '#c96f3b', accent: '#a63d2a', fight: 1.15, spots: ['cove', 'rocks'] },
  { id: 'pike',     name: 'Fog Pike',        latin: 'a jaw full of weather', depth: [1.5, 4],     best: 'dusk',  rarity: 4, value: 34,  kg: [1.2, 5.5],   len: 1.30, hgt: 0.26, tail: 'fork',  pattern: 'spots',  body: '#5d7350', belly: '#dcd8ae', fin: '#42582e', accent: '#e3d98a', fight: 1.35, spots: ['cove', 'channel'], jaw: true },
  { id: 'cod',      name: 'Lighthouse Cod',  latin: 'from the cold deep channel', depth: [4, 8],   best: 'night', rarity: 4, value: 40,  kg: [1.5, 7.0],   len: 1.12, hgt: 0.40, tail: 'square',pattern: 'mottle', body: '#7a6a52', belly: '#e6dcc2', fin: '#5a4d38', accent: '#3e3423', fight: 1.3,  spots: ['channel', 'rocks'], whisker: true },
  { id: 'catfish',  name: 'Midnight Catfish',latin: 'whiskers in the dark water', depth: [3, 7],  best: 'night', rarity: 5, value: 58,  kg: [2.5, 11],    len: 1.25, hgt: 0.34, tail: 'round', pattern: 'plain',  body: '#4a4a63', belly: '#b9b4c9', fin: '#34344a', accent: '#23233a', fight: 1.6,  spots: ['channel', 'cove'], whiskers: true },
  { id: 'dawnfish', name: 'The Dawnfish',    latin: 'seen once a season, at first light', depth: [2, 5], best: 'dawn', rarity: 6, value: 150, kg: [1.0, 3.0], len: 1.05, hgt: 0.38, tail: 'flow', pattern: 'glow', body: '#f2b04e', belly: '#fff0cd', fin: '#e06a4e', accent: '#fff6dd', fight: 1.9, spots: ['pier', 'rocks', 'channel'] },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

export const RARITY_WORDS = ['', 'common', 'common', 'uncommon', 'rare', 'very rare', 'legendary'];

// Lures change where the cast lands (depth), how far it flies, and which
// species lean toward it. `pull` lists species ids whose odds double.
export const LURES = [
  { id: 'crumb',   name: 'Bread Crumb',    price: 0,   depth: 0.8, reach: 0.85, pull: ['sprat', 'dace'],            note: 'surface nibbles, close in' },
  { id: 'worm',    name: 'Garden Worm',    price: 25,  depth: 2.0, reach: 0.95, pull: ['perch', 'rudd', 'carp'],    note: 'the honest all-rounder' },
  { id: 'spoon',   name: 'Copper Spoon',   price: 60,  depth: 2.8, reach: 1.10, pull: ['mackerel', 'trout', 'pike'],note: 'flashes far, sinks mid-water' },
  { id: 'shrimp',  name: 'Harbour Shrimp', price: 110, depth: 3.6, reach: 1.00, pull: ['bream', 'cod', 'perch'],    note: 'deep scent, patient fish' },
  { id: 'glow',    name: 'Lantern Glow',   price: 190, depth: 4.5, reach: 1.05, pull: ['catfish', 'cod', 'dawnfish'],note: 'a small light for dark water' },
  { id: 'feather', name: 'Dawn Feather',   price: 320, depth: 1.6, reach: 1.20, pull: ['dawnfish', 'trout', 'dace'],note: 'flies furthest, fishes the light' },
];

export const RODS = [
  { id: 'cane',   name: 'Cane Pole',      price: 0,   reach: 0.85, control: 0.85, note: 'grandad\u2019s, still true' },
  { id: 'willow', name: 'Willow Rod',     price: 90,  reach: 1.00, control: 1.00, note: 'casts past the moorings' },
  { id: 'harbour',name: 'Harbour Master', price: 240, reach: 1.18, control: 1.18, note: 'tames a surge, reaches the channel' },
];

export const LINES = [
  { id: 'twine',  name: 'Twine Line',     price: 0,   strength: 0.80, note: 'snaps if you bully it' },
  { id: 'braid',  name: 'Braided Line',   price: 70,  strength: 1.05, note: 'forgives a heavy hand' },
  { id: 'silk',   name: 'Silk-steel Line',price: 200, strength: 1.35, note: 'holds the midnight ones' },
];

export const lureById = (id) => LURES.find((l) => l.id === id);
export const rodById = (id) => RODS.find((r) => r.id === id);
export const lineById = (id) => LINES.find((l) => l.id === id);

// Weight rolled inside the species band; value scales with how big it is.
export function rollCatch(species, rng) {
  const t = Math.pow(rng(), 1.35); // small ones are common, giants are news
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * t;
  const coins = Math.max(1, Math.round(species.value * (0.55 + t * 1.15)));
  return { speciesId: species.id, kg: Math.round(kg * 100) / 100, coins, sizeT: t };
}

export function formatKg(kg) {
  return kg < 1 ? `${Math.round(kg * 1000)} g` : `${kg.toFixed(2)} kg`;
}
