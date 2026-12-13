// Enemies and their telegraphed intents. Every enemy shows exactly what it
// will do next turn, so the player's plan is always made with open eyes.

import { pick, randInt, weightedPick } from "./random.js";

export const ENEMIES = {
  ash_imp: {
    name: "Ash Imp", hp: [24, 30], shape: "imp", body: "#b3542e", accent: "#ffd27a",
    moves: [
      { weight: 5, move: { kind: "attack", damage: 6 } },
      { weight: 3, move: { kind: "attack", damage: 4, hits: 2 } },
      { weight: 2, move: { kind: "buff", strength: 2 } },
    ],
  },
  cinder_hound: {
    name: "Cinder Hound", hp: [30, 38], shape: "hound", body: "#8c3b1d", accent: "#ff9d4d",
    moves: [
      { weight: 6, move: { kind: "attack", damage: 8 } },
      { weight: 3, move: { kind: "attack", damage: 5, burnSelf: 0, weak: 1 } },
      { weight: 2, move: { kind: "defend", block: 8 } },
    ],
  },
  gloom_bat: {
    name: "Gloom Bat", hp: [20, 26], shape: "bat", body: "#4a3566", accent: "#c9a7ff",
    moves: [
      { weight: 6, move: { kind: "attack", damage: 5, hits: 2 } },
      { weight: 3, move: { kind: "debuff", weak: 1 } },
      { weight: 2, move: { kind: "attack", damage: 9 } },
    ],
  },
  rust_golem: {
    name: "Rust Golem", hp: [48, 58], shape: "golem", body: "#7a5a44", accent: "#e0a458",
    moves: [
      { weight: 4, move: { kind: "attack", damage: 11 } },
      { weight: 4, move: { kind: "defend", block: 12 } },
      { weight: 2, move: { kind: "attack", damage: 7, vulnerable: 1 } },
    ],
  },
  hex_acolyte: {
    name: "Hex Acolyte", hp: [32, 40], shape: "acolyte", body: "#37503f", accent: "#9fe870",
    moves: [
      { weight: 4, move: { kind: "debuff", vulnerable: 2 } },
      { weight: 4, move: { kind: "attack", damage: 7 } },
      { weight: 2, move: { kind: "buff", strength: 3 } },
    ],
  },
  thorn_revenant: {
    name: "Thorn Revenant", hp: [42, 52], shape: "revenant", body: "#3d5a2e", accent: "#d7f0a0",
    moves: [
      { weight: 5, move: { kind: "attack", damage: 9 } },
      { weight: 3, move: { kind: "attack", damage: 6, hits: 2 } },
      { weight: 2, move: { kind: "defend", block: 10, strength: 1 } },
    ],
  },
  magma_brute: {
    name: "Magma Brute", hp: [62, 74], shape: "brute", body: "#93331a", accent: "#ffb45e",
    moves: [
      { weight: 5, move: { kind: "attack", damage: 14 } },
      { weight: 3, move: { kind: "attack", damage: 8, hits: 2 } },
      { weight: 2, move: { kind: "buff", strength: 2 } },
    ],
  },
  veil_assassin: {
    name: "Veil Assassin", hp: [38, 46], shape: "assassin", body: "#2e3a5c", accent: "#a8c8ff",
    moves: [
      { weight: 5, move: { kind: "attack", damage: 6, hits: 3 } },
      { weight: 3, move: { kind: "defend", block: 9 } },
      { weight: 2, move: { kind: "attack", damage: 13, weak: 1 } },
    ],
  },
  furnace_knight: {
    name: "Furnace Knight", hp: [84, 96], shape: "knight", body: "#6e3a1e", accent: "#ffd27a", elite: true,
    moves: [
      { weight: 4, move: { kind: "attack", damage: 13 } },
      { weight: 3, move: { kind: "attack", damage: 7, hits: 2 } },
      { weight: 3, move: { kind: "defend", block: 16, strength: 1 } },
    ],
  },
  pyre_matriarch: {
    name: "Pyre Matriarch", hp: [78, 90], shape: "matriarch", body: "#7d2440", accent: "#ffb3c8", elite: true,
    moves: [
      { weight: 4, move: { kind: "attack", damage: 10, vulnerable: 1 } },
      { weight: 3, move: { kind: "debuff", weak: 2 } },
      { weight: 3, move: { kind: "attack", damage: 16 } },
    ],
  },
  cinder_warden: {
    name: "The Cinder Warden", hp: [132, 132], shape: "warden", body: "#5c1f10", accent: "#ffcf7a", boss: true,
    moves: [
      { weight: 4, move: { kind: "attack", damage: 15 } },
      { weight: 3, move: { kind: "attack", damage: 8, hits: 3 } },
      { weight: 2, move: { kind: "defend", block: 20, strength: 2 } },
      { weight: 2, move: { kind: "debuff", vulnerable: 2, weak: 1 } },
    ],
  },
};

const EARLY = ["ash_imp", "gloom_bat", "cinder_hound"];
const MID = ["cinder_hound", "rust_golem", "hex_acolyte", "thorn_revenant", "veil_assassin"];
const LATE = ["magma_brute", "veil_assassin", "thorn_revenant", "hex_acolyte", "rust_golem"];
const ELITES = ["furnace_knight", "pyre_matriarch"];

export function encounterFor(rng, floor, kind) {
  if (kind === "boss") return ["cinder_warden"];
  if (kind === "elite") return [pick(rng, ELITES)];
  const pool = floor <= 3 ? EARLY : floor <= 6 ? MID : LATE;
  const count = floor <= 2 ? 1 : floor <= 5 ? (rng() < 0.45 ? 2 : 1) : floor <= 7 ? 2 : (rng() < 0.75 ? 2 : 3);
  const group = [];
  for (let i = 0; i < count; i++) group.push(pick(rng, pool));
  return group;
}

export function spawnEnemy(rng, id, floor) {
  const def = ENEMIES[id];
  const scale = 1 + Math.max(0, floor - 1) * 0.028;
  const hp = Math.round(randInt(rng, def.hp[0], def.hp[1]) * scale);
  return {
    id,
    name: def.name,
    shape: def.shape,
    body: def.body,
    accent: def.accent,
    elite: Boolean(def.elite),
    boss: Boolean(def.boss),
    hp,
    maxHp: hp,
    block: 0,
    strength: 0,
    vulnerable: 0,
    weak: 0,
    burn: 0,
    intent: null,
    lastMoveKind: "",
    sameKindStreak: 0,
  };
}

export function chooseIntent(rng, enemy, floor) {
  const def = ENEMIES[enemy.id];
  let move = weightedPick(rng, def.moves.map((entry) => ({ weight: entry.weight, value: entry.move })));
  // No enemy turtles or buffs forever: after two of a kind, force an attack.
  if (move.kind === enemy.lastMoveKind && enemy.sameKindStreak >= 2 && move.kind !== "attack") {
    const attacks = def.moves.filter((entry) => entry.move.kind === "attack");
    if (attacks.length) move = pick(rng, attacks).move;
  }
  const bonus = floor >= 8 ? 1 : 0;
  const intent = Object.assign({}, move);
  if (intent.damage) intent.damage += bonus;
  if (intent.block) intent.block += bonus;
  enemy.sameKindStreak = move.kind === enemy.lastMoveKind ? enemy.sameKindStreak + 1 : 1;
  enemy.lastMoveKind = move.kind;
  enemy.intent = intent;
  return intent;
}

export function intentLabel(enemy) {
  const intent = enemy.intent;
  if (!intent) return "";
  if (intent.kind === "attack") {
    const perHit = Math.max(0, Math.floor((intent.damage + enemy.strength) * (enemy.weak > 0 ? 0.75 : 1)));
    const hits = intent.hits && intent.hits > 1 ? " x" + intent.hits : "";
    return { text: "Attacks for " + perHit + hits, tone: "attack" };
  }
  if (intent.kind === "defend") return { text: "Guards +" + intent.block, tone: "calm" };
  if (intent.kind === "buff") return { text: "Grows stronger", tone: "buff" };
  return { text: "Casts a hex", tone: "buff" };
}
