// orders.js — three harbour folk, three wishes a day, written on the board
// by the pier. Fill one and the coins are yours; miss one and nobody minds.

import { SPECIES, speciesById } from './species-data.js';

const FOLK = [
  { who: 'Mara the baker',    want: 'for the morning pies' },
  { who: 'Old Fen, ferryman', want: 'for his cat, allegedly' },
  { who: 'The lighthouse keeper', want: 'for a quiet supper' },
  { who: 'June at the chandlery', want: 'for the shop window tank' },
  { who: 'Piotr the net-mender', want: 'to prove the channel still gives' },
  { who: 'Sister Wren',       want: 'for the harbour feast' },
];

// Orders lean toward fish that can actually be caught today, with one
// stretch wish that pays properly if the water is kind.
export function ordersForDay(day, rng) {
  const pool = SPECIES.filter((s) => s.rarity <= 4);
  const stretch = SPECIES.filter((s) => s.rarity >= 3 && s.id !== 'dawnfish');
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const used = new Set();
  const orders = [];
  for (let i = 0; i < 3; i++) {
    let species = i === 2 ? pick(stretch) : pick(pool);
    let guard = 0;
    while (used.has(species.id) && guard++ < 12) species = pick(i === 2 ? stretch : pool);
    used.add(species.id);
    const count = species.rarity >= 3 ? 1 : 2 + Math.floor(rng() * 2);
    const folk = FOLK[(day * 3 + i * 2) % FOLK.length];
    orders.push({
      id: `d${day}-${i}`,
      who: folk.who,
      want: folk.want,
      speciesId: species.id,
      count,
      got: 0,
      reward: Math.round(species.value * count * 1.6) + 6,
      done: false,
    });
  }
  return orders;
}

// Credit a landed fish against the board; returns orders it completed.
export function creditCatch(orders, speciesId) {
  const completed = [];
  for (const order of orders) {
    if (order.done || order.speciesId !== speciesId) continue;
    order.got = Math.min(order.count, order.got + 1);
    if (order.got >= order.count) { order.done = true; completed.push(order); }
  }
  return completed;
}

export function orderLine(order) {
  const s = speciesById(order.speciesId);
  return `${order.who}: ${order.count} × ${s.name} — ${order.reward} coins`;
}
