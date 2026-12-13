// The combat engine. Intents are chosen before the player acts, statuses
// tick in a fixed order, and every number the UI shows comes from here.

import { cardDef } from "./cards.js";
import { chooseIntent, encounterFor, spawnEnemy } from "./enemies.js";
import { shuffle } from "./random.js";

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

export function startBattle(run, kind) {
  const floor = run.floor;
  const enemies = encounterFor(run.rng, floor, kind).map((id) => spawnEnemy(run.rng, id, floor));
  const battle = {
    kind,
    enemies,
    drawPile: shuffle(run.rng, run.deck.map((card) => ({ id: card.id, upgraded: card.upgraded }))),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: 3,
    maxEnergy: 3,
    turn: 1,
    playerBlock: hasRelic(run, "iron_charm") ? 8 : 0,
    playerStrength: hasRelic(run, "war_banner") ? 1 : 0,
    playerVulnerable: 0,
    playerWeak: 0,
    powers: [],
    log: [],
    over: false,
    won: false,
  };
  for (const enemy of enemies) chooseIntent(run.rng, enemy, floor);
  drawCards(run, battle, hasRelic(run, "swift_boots") ? 7 : 5);
  battle.log.push(
    kind === "boss"
      ? "The Cinder Warden rises from the furnace throne."
      : kind === "elite"
        ? "An elite guardian bars the way. Its relic will be yours."
        : "Embers stir — " + enemies.map((e) => e.name).join(" and ") + " attack!"
  );
  return battle;
}

export function drawCards(run, battle, count) {
  for (let i = 0; i < count; i++) {
    if (battle.drawPile.length === 0) {
      if (battle.discardPile.length === 0) return;
      battle.drawPile = shuffle(run.rng, battle.discardPile);
      battle.discardPile = [];
    }
    battle.hand.push(battle.drawPile.pop());
  }
}

function dealToEnemy(run, battle, enemy, rawDamage) {
  let damage = rawDamage;
  if (enemy.vulnerable > 0) damage = Math.floor(damage * 1.5);
  const blocked = Math.min(enemy.block, damage);
  enemy.block -= blocked;
  damage -= blocked;
  enemy.hp -= damage;
  if (enemy.hp <= 0 && !enemy.counted) {
    enemy.counted = true;
    run.stats.kills += 1;
    if (hasRelic(run, "blood_ruby")) healPlayer(run, 3);
    battle.log.push(enemy.name + " crumbles to ash.");
  }
  return damage;
}

export function healPlayer(run, amount) {
  run.hp = Math.min(run.maxHp, run.hp + amount);
}

function damagePlayer(run, battle, rawDamage) {
  let damage = rawDamage;
  if (battle.playerVulnerable > 0) damage = Math.floor(damage * 1.5);
  const blocked = Math.min(battle.playerBlock, damage);
  battle.playerBlock -= blocked;
  damage -= blocked;
  run.hp -= damage;
  if (run.hp <= 0 && hasRelic(run, "phoenix_feather") && !run.featherUsed) {
    run.featherUsed = true;
    run.hp = Math.max(1, Math.floor(run.maxHp * 0.3));
    battle.log.push("The Phoenix Feather flares — you rise from the ashes!");
  }
  return damage;
}

export function livingEnemies(battle) {
  return battle.enemies.filter((enemy) => enemy.hp > 0);
}

export function cardNeedsTarget(instance) {
  const def = cardDef(instance);
  if (def.aoe) return false;
  return Boolean(def.damage || def.burn || def.weak || def.vulnerable || def.blockAsDamage);
}

export function canPlay(battle, instance) {
  return !battle.over && cardDef(instance).cost <= battle.energy;
}

export function playCard(run, battle, handIndex, targetIndex) {
  const instance = battle.hand[handIndex];
  if (!instance || !canPlay(battle, instance)) return false;
  const def = cardDef(instance);
  battle.energy -= def.cost;
  battle.hand.splice(handIndex, 1);
  const targets = def.aoe
    ? livingEnemies(battle)
    : [battle.enemies[targetIndex]].filter((enemy) => enemy && enemy.hp > 0);
  const mainTarget = targets[0];

  if (def.hpLoss) run.hp = Math.max(1, run.hp - def.hpLoss);
  if (def.block) battle.playerBlock += def.block;
  if (def.strength) battle.playerStrength += def.strength;
  if (def.power) battle.powers.push(def.power);
  if (def.energy) battle.energy += def.energy;
  if (def.heal) healPlayer(run, def.heal);

  for (const enemy of targets) {
    if (def.burn) enemy.burn += def.burn;
    if (def.weak) enemy.weak += def.weak;
    if (def.vulnerable) enemy.vulnerable += def.vulnerable;
  }
  if (def.blockAsDamage && mainTarget) {
    const raw = battle.playerBlock + (def.bonusDamage || 0) + battle.playerStrength;
    const dealt = dealToEnemy(run, battle, mainTarget, Math.max(0, raw));
    battle.log.push(def.name + " slams " + mainTarget.name + " for " + dealt + ".");
  } else if (def.damage) {
    const hits = def.hits || 1;
    for (const enemy of targets) {
      let total = 0;
      for (let hit = 0; hit < hits && enemy.hp > 0; hit++) {
        let raw = def.damage + battle.playerStrength;
        if (def.bonusVsWounded && enemy.hp * 2 <= enemy.maxHp) raw += def.bonusVsWounded;
        if (battle.playerWeak > 0) raw = Math.floor(raw * 0.75);
        total += dealToEnemy(run, battle, enemy, Math.max(0, raw));
      }
      battle.log.push(def.name + " hits " + enemy.name + " for " + total + ".");
    }
  } else {
    battle.log.push("You play " + def.name + ".");
  }
  if (def.draw) drawCards(run, battle, def.draw);

  if (def.type === "power" || def.exhaust) battle.exhaustPile.push(instance);
  else battle.discardPile.push(instance);
  checkBattleEnd(run, battle);
  return true;
}

function checkBattleEnd(run, battle) {
  if (battle.over) return;
  if (livingEnemies(battle).length === 0) {
    battle.over = true;
    battle.won = true;
  } else if (run.hp <= 0) {
    battle.over = true;
    battle.won = false;
  }
}

export function endTurn(run, battle) {
  if (battle.over) return;
  battle.discardPile.push(...battle.hand);
  battle.hand = [];

  for (const enemy of livingEnemies(battle)) {
    if (enemy.burn > 0) {
      const burnDamage = enemy.burn;
      enemy.hp -= burnDamage;
      battle.log.push(enemy.name + " burns for " + burnDamage + ".");
      enemy.burn = Math.max(0, enemy.burn - 1);
      if (enemy.hp <= 0 && !enemy.counted) {
        enemy.counted = true;
        run.stats.kills += 1;
        if (hasRelic(run, "blood_ruby")) healPlayer(run, 3);
        battle.log.push(enemy.name + " is consumed by flame.");
      }
    }
  }
  checkBattleEnd(run, battle);
  if (battle.over) return;

  for (const enemy of livingEnemies(battle)) {
    const intent = enemy.intent;
    enemy.block = 0;
    if (!intent) continue;
    if (intent.kind === "attack") {
      const hits = intent.hits || 1;
      let total = 0;
      for (let hit = 0; hit < hits; hit++) {
        let raw = intent.damage + enemy.strength;
        if (enemy.weak > 0) raw = Math.floor(raw * 0.75);
        total += damagePlayer(run, battle, Math.max(0, raw));
        if (run.hp <= 0) break;
      }
      battle.log.push(enemy.name + " strikes you for " + total + ".");
      if (intent.weak) battle.playerWeak += intent.weak;
      if (intent.vulnerable) battle.playerVulnerable += intent.vulnerable;
    } else if (intent.kind === "defend") {
      enemy.block += intent.block;
      if (intent.strength) enemy.strength += intent.strength;
      battle.log.push(enemy.name + " raises its guard.");
    } else if (intent.kind === "buff") {
      enemy.strength += intent.strength || 0;
      battle.log.push(enemy.name + " grows stronger.");
    } else if (intent.kind === "debuff") {
      if (intent.weak) battle.playerWeak += intent.weak;
      if (intent.vulnerable) battle.playerVulnerable += intent.vulnerable;
      battle.log.push(enemy.name + " hexes you.");
    }
    if (enemy.vulnerable > 0) enemy.vulnerable -= 1;
    if (enemy.weak > 0) enemy.weak -= 1;
    if (run.hp <= 0) break;
  }
  checkBattleEnd(run, battle);
  if (battle.over) return;

  battle.turn += 1;
  battle.energy = battle.maxEnergy;
  battle.playerBlock = 0;
  for (const power of battle.powers) {
    if (power.kind === "strengthPerTurn") battle.playerStrength += power.amount;
    if (power.kind === "blockPerTurn") battle.playerBlock += power.amount;
  }
  if (battle.playerVulnerable > 0) battle.playerVulnerable -= 1;
  if (battle.playerWeak > 0) battle.playerWeak -= 1;
  for (const enemy of livingEnemies(battle)) chooseIntent(run.rng, enemy, run.floor);
  drawCards(run, battle, 5);
}

export function battleGold(run, battle) {
  const base = battle.kind === "elite" ? 42 : battle.kind === "boss" ? 0 : 16 + run.floor * 2;
  const spread = Math.floor(run.rng() * 9);
  const total = base + spread;
  return hasRelic(run, "coin_purse") ? Math.round(total * 1.4) : total;
}
