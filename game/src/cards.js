// The card pool. A card is data: battle.js reads these fields and applies
// them, render.js turns them into the printed text, so a new card is one
// entry here and nothing else. `up` holds what an upgrade changes.

export const CARDS = {
  strike: {
    name: "Strike", cost: 1, type: "attack", rarity: "starter", icon: "sword", hue: 18,
    damage: 7, up: { damage: 10 },
  },
  guard: {
    name: "Guard", cost: 1, type: "skill", rarity: "starter", icon: "shield", hue: 210,
    block: 6, up: { block: 9 },
  },
  ember_bolt: {
    name: "Ember Bolt", cost: 1, type: "attack", rarity: "starter", icon: "flame", hue: 28,
    damage: 5, burn: 2, up: { damage: 7, burn: 3 },
  },
  cleave: {
    name: "Cleave", cost: 1, type: "attack", rarity: "common", icon: "axe", hue: 12,
    damage: 8, aoe: true, up: { damage: 11 },
  },
  heavy_blow: {
    name: "Heavy Blow", cost: 2, type: "attack", rarity: "common", icon: "hammer", hue: 24,
    damage: 15, up: { damage: 20 },
  },
  twin_fang: {
    name: "Twin Fang", cost: 1, type: "attack", rarity: "common", icon: "daggers", hue: 350,
    damage: 5, hits: 2, up: { damage: 6 },
  },
  iron_wall: {
    name: "Iron Wall", cost: 2, type: "skill", rarity: "common", icon: "wall", hue: 220,
    block: 15, up: { block: 19 },
  },
  kindle: {
    name: "Kindle", cost: 1, type: "skill", rarity: "common", icon: "match", hue: 36,
    burn: 5, up: { burn: 8 },
  },
  sap: {
    name: "Sap", cost: 1, type: "skill", rarity: "common", icon: "droplet", hue: 160,
    weak: 2, vulnerable: 1, up: { weak: 3, vulnerable: 2 },
  },
  battle_trance: {
    name: "Battle Trance", cost: 0, type: "skill", rarity: "common", icon: "eye", hue: 265,
    draw: 2, up: { draw: 3 },
  },
  surge: {
    name: "Surge", cost: 0, type: "skill", rarity: "uncommon", icon: "bolt", hue: 48,
    energy: 2, exhaust: true, up: { energy: 3 },
  },
  pyre: {
    name: "Pyre", cost: 2, type: "attack", rarity: "uncommon", icon: "pyre", hue: 16,
    damage: 6, burn: 4, aoe: true, up: { damage: 9, burn: 5 },
  },
  shield_bash: {
    name: "Shield Bash", cost: 1, type: "attack", rarity: "uncommon", icon: "bash", hue: 205,
    blockAsDamage: true, up: { bonusDamage: 4 },
  },
  warcry: {
    name: "Warcry", cost: 1, type: "skill", rarity: "uncommon", icon: "horn", hue: 8,
    strength: 2, draw: 1, up: { strength: 3 },
  },
  blood_pact: {
    name: "Blood Pact", cost: 0, type: "skill", rarity: "uncommon", icon: "pact", hue: 340,
    hpLoss: 3, draw: 3, energy: 1, up: { draw: 4 },
  },
  second_wind: {
    name: "Second Wind", cost: 1, type: "skill", rarity: "uncommon", icon: "wind", hue: 140,
    heal: 7, block: 5, exhaust: true, up: { heal: 11, block: 7 },
  },
  dagger_spray: {
    name: "Dagger Spray", cost: 1, type: "attack", rarity: "uncommon", icon: "spray", hue: 330,
    damage: 3, hits: 3, up: { damage: 4 },
  },
  furnace_heart: {
    name: "Furnace Heart", cost: 2, type: "power", rarity: "rare", icon: "heart", hue: 20,
    power: { kind: "strengthPerTurn", amount: 1 }, up: { cost: 1 },
  },
  stone_skin: {
    name: "Stone Skin", cost: 1, type: "power", rarity: "rare", icon: "stone", hue: 200,
    power: { kind: "blockPerTurn", amount: 4 }, up: { power: { kind: "blockPerTurn", amount: 6 } },
  },
  meteor: {
    name: "Meteor", cost: 3, type: "attack", rarity: "rare", icon: "meteor", hue: 30,
    damage: 24, vulnerable: 2, exhaust: true, up: { damage: 32 },
  },
  phoenix_dance: {
    name: "Phoenix Dance", cost: 2, type: "skill", rarity: "rare", icon: "phoenix", hue: 42,
    burn: 3, aoe: true, heal: 6, draw: 2, up: { burn: 5, heal: 9 },
  },
  executioner: {
    name: "Executioner", cost: 2, type: "attack", rarity: "rare", icon: "gallows", hue: 355,
    damage: 12, bonusVsWounded: 12, up: { damage: 16, bonusVsWounded: 16 },
  },
};

export const STARTER_DECK = [
  "strike", "strike", "strike", "strike", "strike",
  "guard", "guard", "guard", "guard",
  "ember_bolt",
];

export function cardDef(instance) {
  const base = CARDS[instance.id];
  if (!instance.upgraded || !base.up) return base;
  return Object.assign({}, base, base.up);
}

export function rewardPool() {
  return Object.keys(CARDS).filter((id) => CARDS[id].rarity !== "starter");
}

export function cardText(instance) {
  const def = cardDef(instance);
  const parts = [];
  if (def.blockAsDamage) {
    parts.push("Deal damage equal to your <b>Block</b>" + (def.bonusDamage ? " plus <b>" + def.bonusDamage + "</b>" : "") + ".");
  } else if (def.damage) {
    const hits = def.hits && def.hits > 1 ? " <b>" + def.hits + "</b> times" : "";
    const scope = def.aoe ? " to <b>ALL</b> enemies" : "";
    parts.push("Deal <b>" + def.damage + "</b> damage" + hits + scope + ".");
  }
  if (def.bonusVsWounded) parts.push("Deal <b>" + def.bonusVsWounded + "</b> more to enemies below half health.");
  if (def.block) parts.push("Gain <b>" + def.block + "</b> Block.");
  if (def.burn) parts.push("Apply <b>" + def.burn + " Burn</b>" + (def.aoe && !def.damage ? " to <b>ALL</b> enemies" : "") + ".");
  if (def.weak) parts.push("Apply <b>" + def.weak + " Weak</b>.");
  if (def.vulnerable) parts.push("Apply <b>" + def.vulnerable + " Vulnerable</b>.");
  if (def.strength) parts.push("Gain <b>" + def.strength + " Strength</b>.");
  if (def.power && def.power.kind === "strengthPerTurn") parts.push("At the start of your turn, gain <b>" + def.power.amount + " Strength</b>.");
  if (def.power && def.power.kind === "blockPerTurn") parts.push("At the start of your turn, gain <b>" + def.power.amount + " Block</b>.");
  if (def.draw) parts.push("Draw <b>" + def.draw + "</b> card" + (def.draw > 1 ? "s" : "") + ".");
  if (def.energy) parts.push("Gain <b>" + def.energy + "</b> energy.");
  if (def.heal) parts.push("Heal <b>" + def.heal + "</b> HP.");
  if (def.hpLoss) parts.push("Lose <b>" + def.hpLoss + "</b> HP.");
  return parts.join(" ");
}

export const RELICS = {
  ember_heart: { name: "Ember Heart", glyph: "EH", text: "Raise max HP by 12 and heal 12." },
  swift_boots: { name: "Swift Boots", glyph: "SB", text: "Draw 2 extra cards on the first turn of each battle." },
  iron_charm: { name: "Iron Charm", glyph: "IC", text: "Start each battle with 8 Block." },
  blood_ruby: { name: "Blood Ruby", glyph: "BR", text: "Heal 3 HP whenever an enemy dies." },
  war_banner: { name: "War Banner", glyph: "WB", text: "Start each battle with 1 Strength." },
  coin_purse: { name: "Coin Purse", glyph: "CP", text: "Gain 40% more gold from battles." },
  phoenix_feather: { name: "Phoenix Feather", glyph: "PF", text: "The first time you would die, revive at 30% HP instead." },
  seers_lens: { name: "Seer's Lens", glyph: "SL", text: "Card rewards offer one extra choice." },
};
