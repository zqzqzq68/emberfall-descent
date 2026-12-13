// Emberfall Descent — run state, room flow and input. The engine lives in
// battle.js, the drawing in render.js; this file decides what happens next.

import { CARDS, RELICS, STARTER_DECK, rewardPool } from "./cards.js";
import { battleGold, canPlay, cardNeedsTarget, endTurn, hasRelic, healPlayer, playCard, startBattle } from "./battle.js";
import { generateMap, nodeById } from "./map.js";
import { makeRng, pick, randInt, seedFromText, weightedPick } from "./random.js";
import {
  battleScreen, deckOverlay, endScreen, eventScreen, helpOverlay, hudHtml,
  mapScreen, restScreen, rewardScreen, shopScreen, titleScreen,
} from "./render.js";

const screenEl = document.getElementById("screen");
const hudEl = document.getElementById("hud");
const overlayEl = document.getElementById("overlay");
const toastEl = document.getElementById("toast");

let run = null;
let battle = null;
let reward = null;
let shop = null;
let currentEvent = null;
let selectedCard = null;
let overlayMode = null;
let toastTimer = 0;

function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    hp: 80,
    maxHp: 80,
    gold: 60,
    deck: STARTER_DECK.map((id) => ({ id, upgraded: false })),
    relics: [],
    map: generateMap(rng),
    currentNodeId: null,
    floor: 1,
    featherUsed: false,
    stats: { kills: 0 },
  };
}

function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove("hidden");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.add("hidden"), 2600);
}

function refreshHud() {
  if (!run) {
    hudEl.classList.add("hidden");
    return;
  }
  hudEl.classList.remove("hidden");
  document.getElementById("hud-hero").textContent = "The Ashwalker";
  document.getElementById("hud-hp").textContent = "HP " + Math.max(0, run.hp) + " / " + run.maxHp;
  document.getElementById("hud-gold").textContent = run.gold + " gold";
  document.getElementById("hud-floor").textContent = "Floor " + run.floor + " / 9";
  document.getElementById("hud-deck-count").textContent = "(" + run.deck.length + ")";
  document.getElementById("hud-relics").innerHTML = hudHtml(run).relics;
}

function show(html) {
  screenEl.innerHTML = html;
  refreshHud();
}

function showMap() {
  battle = null;
  selectedCard = null;
  show(mapScreen(run));
}

function rollRewardCard() {
  const pool = rewardPool();
  const rarity = weightedPick(run.rng, [
    { weight: 58, value: "common" },
    { weight: 30, value: "uncommon" },
    { weight: 12, value: "rare" },
  ]);
  const options = pool.filter((id) => id && rarityOf(id) === rarity);
  return { id: pick(run.rng, options.length ? options : pool), upgraded: false };
}

function rarityOf(id) {
  return CARDS[id].rarity;
}

function grantRelic() {
  const unowned = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  if (!unowned.length) return null;
  const id = pick(run.rng, unowned);
  run.relics.push(id);
  if (id === "ember_heart") {
    run.maxHp += 12;
    healPlayer(run, 12);
  }
  return id;
}

function afterBattle() {
  if (!battle.won) {
    show(endScreen(run, false));
    return;
  }
  if (battle.kind === "boss") {
    run.stats.kills += 0;
    show(endScreen(run, true));
    return;
  }
  const gold = battleGold(run, battle);
  run.gold += gold;
  const relic = battle.kind === "elite" ? grantRelic() : null;
  const choices = [];
  const count = hasRelic(run, "seers_lens") ? 4 : 3;
  const seen = new Set();
  while (choices.length < count) {
    const card = rollRewardCard();
    if (seen.has(card.id)) continue;
    seen.add(card.id);
    choices.push(card);
  }
  reward = { gold, relic, choices };
  battle = null;
  show(rewardScreen(run, reward));
}

function enterNode(node) {
  node.done = true;
  run.currentNodeId = node.id;
  run.floor = node.floor;
  if (node.kind === "battle" || node.kind === "elite" || node.kind === "boss") {
    battle = startBattle(run, node.kind);
    selectedCard = null;
    show(battleScreen(run, battle, selectedCard));
  } else if (node.kind === "rest") {
    show(restScreen(run));
  } else if (node.kind === "shop") {
    const prices = { common: 48, uncommon: 72, rare: 118 };
    shop = {
      stock: [0, 1, 2, 3].map(() => {
        const card = rollRewardCard();
        return { card, price: prices[rarityOf(card.id)] + randInt(run.rng, -6, 10), sold: false };
      }),
      removePrice: 75,
    };
    show(shopScreen(run, shop));
  } else if (node.kind === "event") {
    currentEvent = rollEvent();
    show(eventScreen(run, currentEvent));
  }
}

const EVENTS = [
  {
    title: "The Ashen Shrine",
    body: "A shrine of fused bone and slag hums with old heat. An offering bowl waits, black with soot. Something in the walls is listening.",
    options: [
      { label: "Offer 40 gold", detail: "Gain a relic. The shrine keeps the change.", apply: (r) => {
        if (r.gold < 40) return "You cannot afford the offering.";
        r.gold -= 40;
        const id = grantRelic();
        return id ? "The shrine exhales: " + RELICS[id].name + " is yours." : "The shrine is silent. Nothing more to give.";
      } },
      { label: "Pray for strength", detail: "Upgrade a random card in your deck.", apply: (r) => {
        const plain = r.deck.filter((c) => !c.upgraded);
        if (!plain.length) return "Every card already gleams.";
        const card = pick(r.rng, plain);
        card.upgraded = true;
        return "Heat runs through your deck — a card is sharpened.";
      } },
      { label: "Walk away", detail: "Nothing gained, nothing lost.", apply: () => "You leave the shrine to its listening." },
    ],
  },
  {
    title: "A Wounded Scout",
    body: "A scout of some earlier descent leans against the wall, leg bent wrong, pack spilled. Her eyes fix on your water skin.",
    options: [
      { label: "Share your supplies", detail: "Lose 8 HP. She marks a safe road: heal 18 HP at the next rest... and presses a relic into your hand.", apply: (r) => {
        r.hp = Math.max(1, r.hp - 8);
        const id = grantRelic();
        healPlayer(r, 10);
        return id ? "She limps off lighter. " + RELICS[id].name + " is yours." : "She limps off, grateful.";
      } },
      { label: "Take her pack", detail: "Gain 70 gold. She will remember this.", apply: (r) => {
        r.gold += 70;
        return "The pack is heavy with coin. The dark feels heavier.";
      } },
      { label: "Leave her", detail: "The descent does not wait.", apply: () => "Her breathing fades behind you." },
    ],
  },
  {
    title: "The Ember Font",
    body: "A font of liquid ember bubbles in a stone basin. Steam curls into shapes that almost look like faces. Drinking is clearly a terrible idea. Clearly.",
    options: [
      { label: "Drink deep", detail: "50%: gain 10 max HP. 50%: lose 12 HP.", apply: (r) => {
        if (r.rng() < 0.5) {
          r.maxHp += 10;
          healPlayer(r, 10);
          return "Fire sings in your veins — you feel larger than before.";
        }
        r.hp = Math.max(1, r.hp - 12);
        return "It burns all the way down. All the way.";
      } },
      { label: "Dip a card in", detail: "Upgrade a random card; it may catch fire instead (removed).", apply: (r) => {
        const index = Math.floor(r.rng() * r.deck.length);
        if (r.rng() < 0.3) {
          const gone = r.deck.splice(index, 1)[0];
          return "The card flashes to ash and is gone.";
        }
        r.deck[index].upgraded = true;
        return "The card comes out glowing and keener.";
      } },
      { label: "Back away slowly", detail: "Some fonts are best admired from afar.", apply: () => "The faces in the steam watch you go." },
    ],
  },
  {
    title: "The Gambler's Ghost",
    body: "A translucent figure deals cards onto a flat stone, over and over, never looking up. \"One hand, ashwalker. The deck decides.\"",
    options: [
      { label: "Wager 50 gold", detail: "50%: win 110 gold. 50%: lose the wager.", apply: (r) => {
        if (r.gold < 50) return "The ghost shakes its head at your empty purse.";
        r.gold -= 50;
        if (r.rng() < 0.5) {
          r.gold += 110;
          return "The ghost bows and pays out in cold coin.";
        }
        return "The ghost gathers your gold into the dark.";
      } },
      { label: "Ask about the Warden", detail: "Learn its weakness: upgrade two random cards.", apply: (r) => {
        const plain = r.deck.filter((c) => !c.upgraded);
        for (let i = 0; i < 2 && plain.length; i++) {
          const card = pick(r.rng, plain);
          card.upgraded = true;
          plain.splice(plain.indexOf(card), 1);
        }
        return "\"It fears a deck that never stops drawing.\"";
      } },
      { label: "Decline the hand", detail: "Ghosts cheat. Everyone knows ghosts cheat.", apply: () => "The dealing goes on without you." },
    ],
  },
];

function rollEvent() {
  return pick(run.rng, EVENTS);
}

function openOverlay(mode) {
  overlayMode = mode;
  overlayEl.innerHTML = mode === "help" ? helpOverlay() : deckOverlay(run, mode);
  overlayEl.classList.remove("hidden");
}

function closeOverlay() {
  overlayMode = null;
  overlayEl.classList.add("hidden");
  overlayEl.innerHTML = "";
}

function tryPlayCard(index) {
  if (!battle || battle.over) return;
  const instance = battle.hand[index];
  if (!instance) return;
  if (!canPlay(battle, instance)) {
    toast("Not enough energy for that card.");
    return;
  }
  if (cardNeedsTarget(instance)) {
    selectedCard = selectedCard === index ? null : index;
    show(battleScreen(run, battle, selectedCard));
    return;
  }
  selectedCard = null;
  playCard(run, battle, index, 0);
  if (battle.over) afterBattle();
  else show(battleScreen(run, battle, selectedCard));
}

function tryTarget(index) {
  if (!battle || selectedCard === null) return;
  const enemy = battle.enemies[index];
  if (!enemy || enemy.hp <= 0) return;
  const handIndex = selectedCard;
  selectedCard = null;
  playCard(run, battle, handIndex, index);
  if (battle.over) afterBattle();
  else show(battleScreen(run, battle, selectedCard));
}

document.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;
  if (action === "start-run") {
    run = newRun((Math.random() * 0xffffffff) >>> 0);
    closeOverlay();
    showMap();
  } else if (action === "choose-node") {
    const node = nodeById(run.map, el.dataset.node);
    if (node) enterNode(node);
  } else if (action === "play-card") {
    tryPlayCard(Number(el.dataset.index));
  } else if (action === "target-enemy") {
    tryTarget(Number(el.dataset.index));
  } else if (action === "end-turn") {
    if (battle && !battle.over) {
      selectedCard = null;
      endTurn(run, battle);
      if (battle.over) afterBattle();
      else show(battleScreen(run, battle, selectedCard));
    }
  } else if (action === "take-card") {
    run.deck.push(reward.choices[Number(el.dataset.index)]);
    toast("Card added to your deck.");
    showMap();
  } else if (action === "skip-card") {
    showMap();
  } else if (action === "buy-card") {
    const item = shop.stock[Number(el.dataset.index)];
    if (item.sold) return;
    if (run.gold < item.price) {
      toast("Not enough gold.");
      return;
    }
    run.gold -= item.price;
    item.sold = true;
    run.deck.push(item.card);
    show(shopScreen(run, shop));
  } else if (action === "remove-card") {
    if (run.gold < shop.removePrice) {
      toast("Not enough gold to burn a card.");
      return;
    }
    openOverlay("remove");
  } else if (action === "leave-room") {
    showMap();
  } else if (action === "rest-heal") {
    healPlayer(run, Math.floor(run.maxHp * 0.35));
    toast("You rest by the fire and mend.");
    showMap();
  } else if (action === "rest-upgrade") {
    openOverlay("upgrade");
  } else if (action === "event-choice") {
    const option = currentEvent.options[Number(el.dataset.index)];
    const message = option.apply(run);
    toast(message);
    showMap();
  } else if (action === "deck-pick") {
    const index = Number(el.dataset.index);
    if (overlayMode === "upgrade") {
      if (run.deck[index].upgraded) {
        toast("That card is already upgraded.");
        return;
      }
      run.deck[index].upgraded = true;
      closeOverlay();
      toast("Card sharpened.");
      showMap();
    } else if (overlayMode === "remove") {
      run.gold -= shop.removePrice;
      run.deck.splice(index, 1);
      closeOverlay();
      toast("The card burns away.");
      show(shopScreen(run, shop));
    }
  } else if (action === "close-overlay") {
    closeOverlay();
  }
});

document.getElementById("btn-deck").addEventListener("click", () => {
  if (run) openOverlay("view");
});
document.getElementById("btn-help").addEventListener("click", () => openOverlay("help"));

document.addEventListener("keydown", (event) => {
  if (!battle || battle.over) return;
  if (event.key >= "1" && event.key <= "9") {
    tryPlayCard(Number(event.key) - 1);
  } else if (event.key === "e" || event.key === "E" || event.key === " ") {
    event.preventDefault();
    selectedCard = null;
    endTurn(run, battle);
    if (battle.over) afterBattle();
    else show(battleScreen(run, battle, selectedCard));
  } else if (event.key === "Escape") {
    selectedCard = null;
    closeOverlay();
    show(battleScreen(run, battle, selectedCard));
  }
});

// Staged scenes for screenshots: the same game, a run already deep in the
// descent, so the cover shows the game at its most complete.
function stagedRun() {
  const staged = newRun(seedFromText("emberfall-cover"));
  staged.maxHp = 84;
  staged.hp = 57;
  staged.gold = 186;
  staged.floor = 6;
  staged.relics = ["ember_heart", "war_banner", "iron_charm", "seers_lens"];
  staged.deck = [
    { id: "strike", upgraded: true }, { id: "strike", upgraded: false },
    { id: "guard", upgraded: true }, { id: "guard", upgraded: false },
    { id: "ember_bolt", upgraded: true }, { id: "cleave", upgraded: false },
    { id: "twin_fang", upgraded: true }, { id: "kindle", upgraded: false },
    { id: "battle_trance", upgraded: false }, { id: "pyre", upgraded: false },
    { id: "warcry", upgraded: false }, { id: "shield_bash", upgraded: false },
    { id: "dagger_spray", upgraded: false }, { id: "meteor", upgraded: false },
    { id: "furnace_heart", upgraded: false }, { id: "second_wind", upgraded: false },
  ];
  staged.stats.kills = 14;
  return staged;
}

function stageScene(scene) {
  run = stagedRun();
  if (scene === "map") {
    for (let floor = 1; floor <= 5; floor++) {
      const node = run.map[floor - 1][1] || run.map[floor - 1][0];
      node.done = true;
      run.currentNodeId = node.id;
    }
    run.floor = 6;
    showMap();
  } else if (scene === "reward") {
    reward = {
      gold: 46,
      relic: "blood_ruby",
      choices: [
        { id: "phoenix_dance", upgraded: false },
        { id: "executioner", upgraded: false },
        { id: "stone_skin", upgraded: false },
        { id: "surge", upgraded: false },
      ],
    };
    show(rewardScreen(run, reward));
  } else if (scene === "boss") {
    run.floor = 9;
    run.hp = 63;
    battle = startBattle(run, "boss");
    battle.hand = [
      { id: "meteor", upgraded: false },
      { id: "warcry", upgraded: true },
      { id: "pyre", upgraded: false },
      { id: "guard", upgraded: true },
      { id: "twin_fang", upgraded: true },
    ];
    battle.playerBlock = 8;
    battle.playerStrength = 3;
    battle.enemies[0].hp = 121;
    battle.enemies[0].burn = 6;
    battle.enemies[0].vulnerable = 2;
    battle.log = ["The Cinder Warden rises from the furnace throne. Its intent is written in fire."];
    show(battleScreen(run, battle, null));
  } else {
    battle = startBattle(run, "elite");
    battle.hand = [
      { id: "pyre", upgraded: false },
      { id: "twin_fang", upgraded: true },
      { id: "warcry", upgraded: false },
      { id: "guard", upgraded: true },
      { id: "ember_bolt", upgraded: true },
    ];
    battle.playerBlock = 5;
    battle.playerStrength = 2;
    battle.enemies[0].hp = Math.floor(battle.enemies[0].maxHp * 0.68);
    battle.enemies[0].burn = 4;
    battle.enemies[0].vulnerable = 1;
    battle.log = ["An elite guardian bars the way. Its relic will be yours."];
    show(battleScreen(run, battle, null));
  }
}

const params = new URLSearchParams(window.location.search);
const scene = params.get("scene");
if (scene) {
  stageScene(scene);
} else {
  show(titleScreen());
  hudEl.classList.add("hidden");
}
