// The descent map: nine floors of branching rooms. Every path is a trade —
// elites pay relics, rests heal or sharpen, shops spend the gold battles earn.

import { weightedPick } from "./random.js";

export const FLOORS = 9;

export const NODE_KINDS = {
  battle: { glyph: "X", label: "Battle" },
  elite: { glyph: "E", label: "Elite" },
  rest: { glyph: "R", label: "Rest" },
  shop: { glyph: "$", label: "Shop" },
  event: { glyph: "?", label: "Event" },
  boss: { glyph: "W", label: "The Warden" },
};

function kindForFloor(rng, floor) {
  if (floor === 1) return "battle";
  if (floor === FLOORS) return "boss";
  if (floor === FLOORS - 1) return rng() < 0.6 ? "rest" : "shop";
  return weightedPick(rng, [
    { weight: 46, value: "battle" },
    { weight: 14, value: "elite" },
    { weight: 13, value: "rest" },
    { weight: 12, value: "shop" },
    { weight: 15, value: "event" },
  ]);
}

export function generateMap(rng) {
  const rows = [];
  for (let floor = 1; floor <= FLOORS; floor++) {
    const count = floor === FLOORS ? 1 : floor === 1 ? 3 : 3 + (rng() < 0.45 ? 1 : 0);
    const row = [];
    for (let i = 0; i < count; i++) {
      const spread = count === 1 ? 0.5 : 0.14 + (0.72 * i) / (count - 1);
      row.push({
        id: "f" + floor + "n" + i,
        floor,
        index: i,
        kind: kindForFloor(rng, floor),
        x: spread + (rng() - 0.5) * 0.05,
        y: 1 - (floor - 1) / (FLOORS - 1),
        next: [],
        done: false,
      });
    }
    rows.push(row);
  }
  for (let floor = 0; floor < FLOORS - 1; floor++) {
    const here = rows[floor];
    const above = rows[floor + 1];
    for (const node of here) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55) node.next.push(sorted[1].id);
    }
    // Every room above must be reachable from somewhere below.
    for (const target of above) {
      const reached = here.some((node) => node.next.includes(target.id));
      if (!reached) {
        const nearest = here.slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
  }
  return rows;
}

export function nodeById(rows, id) {
  for (const row of rows) {
    for (const node of row) {
      if (node.id === id) return node;
    }
  }
  return null;
}

export function reachableIds(rows, currentId) {
  if (!currentId) return rows[0].map((node) => node.id);
  const current = nodeById(rows, currentId);
  return current ? current.next.slice() : [];
}
