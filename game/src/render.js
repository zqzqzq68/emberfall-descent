// Rendering: every screen is built here from state, as HTML strings.
// main.js owns the state and the clicks; this file only draws.

import { CARDS, RELICS, cardDef, cardText } from "./cards.js";
import { intentLabel } from "./enemies.js";
import { NODE_KINDS, reachableIds } from "./map.js";

const ICONS = {
  sword: '<path d="M70 8 L92 8 L92 30 L42 80 L30 68 Z"/><rect x="18" y="62" width="26" height="9" rx="3" transform="rotate(45 31 66)"/><rect x="8" y="82" width="16" height="8" rx="3" transform="rotate(45 16 86)"/>',
  shield: '<path d="M50 6 L86 16 V46 C86 70 70 86 50 96 C30 86 14 70 14 46 V16 Z"/><path d="M50 18 L74 25 V46 C74 62 64 74 50 82 C36 74 26 62 26 46 V25 Z" fill-opacity="0.35"/>',
  flame: '<path d="M50 4 C58 22 78 32 78 56 C78 76 65 92 50 92 C35 92 22 76 22 56 C22 42 30 34 36 24 C38 32 42 36 46 38 C44 26 46 14 50 4 Z"/>',
  axe: '<path d="M58 8 C78 14 90 30 90 48 C78 42 66 42 56 48 Z"/><rect x="46" y="34" width="10" height="60" rx="4" transform="rotate(18 51 64)"/>',
  hammer: '<rect x="24" y="14" width="54" height="26" rx="6"/><rect x="44" y="38" width="12" height="56" rx="5"/>',
  daggers: '<path d="M28 6 L40 6 L38 52 L30 66 L24 52 Z"/><path d="M62 6 L74 6 L76 52 L70 66 L62 52 Z"/><rect x="22" y="66" width="14" height="20" rx="4"/><rect x="60" y="66" width="14" height="20" rx="4"/>',
  wall: '<rect x="10" y="22" width="80" height="58" rx="4"/><path d="M10 41 H90 M10 60 H90 M36 22 V41 M64 41 V60 M36 60 V80" stroke="#3a2410" stroke-width="5" fill="none"/>',
  match: '<rect x="46" y="34" width="8" height="58" rx="3"/><path d="M50 4 C56 14 64 20 64 30 C64 40 58 46 50 46 C42 46 36 40 36 30 C36 20 44 14 50 4 Z"/>',
  droplet: '<path d="M50 6 C60 26 78 42 78 62 C78 80 65 92 50 92 C35 92 22 80 22 62 C22 42 40 26 50 6 Z"/>',
  eye: '<path d="M6 50 C24 24 40 16 50 16 C60 16 76 24 94 50 C76 76 60 84 50 84 C40 84 24 76 6 50 Z"/><circle cx="50" cy="50" r="15" fill="#2a1404"/>',
  bolt: '<path d="M56 4 L22 56 L44 56 L36 96 L78 40 L54 40 Z"/>',
  pyre: '<path d="M50 6 C56 20 72 28 72 46 C72 60 62 68 50 68 C38 68 28 60 28 46 C28 34 36 28 40 20 C42 26 45 29 48 30 C47 21 48 12 50 6 Z"/><rect x="18" y="74" width="64" height="9" rx="4" transform="rotate(-7 50 78)"/><rect x="18" y="82" width="64" height="9" rx="4" transform="rotate(6 50 86)"/>',
  bash: '<path d="M38 8 L78 18 V44 C78 66 62 82 38 92 C24 84 14 70 12 52 L30 44 L20 30 Z"/><circle cx="76" cy="24" r="7"/><circle cx="84" cy="44" r="7"/><circle cx="76" cy="66" r="7"/>',
  horn: '<path d="M14 58 C40 40 66 30 90 30 L90 66 C66 66 40 74 14 78 Z"/><rect x="8" y="52" width="12" height="30" rx="4"/>',
  pact: '<circle cx="50" cy="50" r="36" fill="none" stroke-width="7"/><path d="M50 26 L58 44 L76 44 L62 56 L67 74 L50 63 L33 74 L38 56 L24 44 L42 44 Z"/>',
  wind: '<path d="M14 34 H62 C74 34 80 26 80 18 C80 10 74 6 68 8 M10 52 H76 C88 52 94 44 94 36 M16 70 H54 C64 70 70 76 70 83" stroke-width="8" fill="none" stroke-linecap="round"/>',
  spray: '<path d="M50 10 L58 44 L50 58 L42 44 Z"/><path d="M20 26 L40 50 L34 64 L22 48 Z"/><path d="M80 26 L60 50 L66 64 L78 48 Z"/><circle cx="50" cy="82" r="7"/><circle cx="28" cy="86" r="6"/><circle cx="72" cy="86" r="6"/>',
  heart: '<path d="M50 90 C20 64 12 46 12 32 C12 18 22 9 34 9 C42 9 48 13 50 19 C52 13 58 9 66 9 C78 9 88 18 88 32 C88 46 80 64 50 90 Z"/>',
  stone: '<path d="M22 78 L30 34 L52 16 L78 28 L86 66 L70 84 L36 86 Z"/><path d="M30 34 L52 52 L78 28 M52 52 L70 84" stroke="#241408" stroke-width="4" fill="none"/>',
  meteor: '<circle cx="64" cy="64" r="24"/><path d="M48 48 L14 14 M60 40 L34 8 M40 60 L8 36" stroke-width="9" stroke-linecap="round"/>',
  phoenix: '<path d="M50 88 C44 70 30 62 14 60 C26 48 30 34 28 18 C40 30 46 34 50 34 C54 34 60 30 72 18 C70 34 74 48 86 60 C70 62 56 70 50 88 Z"/><circle cx="50" cy="26" r="8"/>',
  gallows: '<rect x="24" y="8" width="10" height="84"/><rect x="24" y="8" width="56" height="10"/><rect x="70" y="18" width="6" height="26"/><circle cx="73" cy="58" r="15" fill="none" stroke-width="8"/>',
};

export function iconSvg(icon, hue) {
  const body = ICONS[icon] || ICONS.flame;
  return (
    '<svg viewBox="0 0 100 100" aria-hidden="true">' +
    '<defs><radialGradient id="g' + icon + hue + '" cx="50%" cy="38%" r="75%">' +
    '<stop offset="0%" stop-color="hsl(' + hue + ',72%,72%)"/>' +
    '<stop offset="100%" stop-color="hsl(' + hue + ',68%,34%)"/>' +
    "</radialGradient></defs>" +
    '<rect width="100" height="100" fill="hsl(' + hue + ',45%,22%)"/>' +
    '<g fill="url(#g' + icon + hue + ')" stroke="hsl(' + hue + ',70%,80%)" stroke-width="1.6">' +
    body +
    "</g></svg>"
  );
}

export function cardHtml(instance, options) {
  const opts = options || {};
  const def = cardDef(instance);
  const classes = ["card", "rarity-" + (def.rarity === "starter" ? "common" : def.rarity)];
  if (instance.upgraded) classes.push("upgraded");
  if (opts.small) classes.push("small");
  if (opts.extraClass) classes.push(opts.extraClass);
  const style = opts.style ? ' style="' + opts.style + '"' : "";
  const data = opts.data ? " " + opts.data : "";
  return (
    '<div class="' + classes.join(" ") + '"' + style + data + ">" +
    '<div class="cost">' + def.cost + "</div>" +
    '<div class="card-name">' + def.name + (instance.upgraded ? "+" : "") + "</div>" +
    '<div class="card-art">' + iconSvg(def.icon, def.hue) + "</div>" +
    '<div class="card-type">' + def.type + "</div>" +
    '<div class="card-text">' + cardText(instance) + "</div>" +
    (def.exhaust ? '<div class="exhaust-tag">Exhaust</div>' : "") +
    "</div>"
  );
}

const SHAPES = {
  imp: '<path d="M60 128 C40 108 34 78 44 52 L28 22 L52 40 C58 34 66 34 72 40 L96 22 L80 52 C90 78 84 108 64 128 Z"/>',
  hound: '<path d="M22 118 L34 78 L58 60 L96 54 L118 70 L112 88 L88 92 L84 122 L70 122 L66 96 L44 98 L40 122 L26 122 Z"/><path d="M96 54 L128 40 L122 62 L108 70 Z"/>',
  bat: '<path d="M62 46 C44 22 20 14 4 24 C14 38 14 52 8 64 C24 60 34 66 42 78 L52 118 L62 92 L72 118 L82 78 C90 66 100 60 116 64 C110 52 110 38 120 24 C104 14 80 22 62 46 Z"/>',
  golem: '<rect x="34" y="42" width="56" height="62" rx="10"/><rect x="44" y="14" width="36" height="32" rx="8"/><rect x="12" y="48" width="20" height="56" rx="9"/><rect x="92" y="48" width="20" height="56" rx="9"/><rect x="40" y="104" width="18" height="26" rx="6"/><rect x="66" y="104" width="18" height="26" rx="6"/>',
  acolyte: '<path d="M62 8 C84 8 94 30 92 52 L104 128 L20 128 L32 52 C30 30 40 8 62 8 Z"/><path d="M62 24 C74 24 80 36 79 50 C78 64 70 72 62 72 C54 72 46 64 45 50 C44 36 50 24 62 24 Z" fill="#160d08"/>',
  revenant: '<path d="M62 130 L56 76 L30 44 L44 40 L54 58 L50 22 L62 44 L74 18 L72 56 L86 36 L96 44 L70 74 L68 130 Z"/>',
  brute: '<path d="M40 130 L36 70 C24 62 16 46 22 30 L44 44 C48 30 58 22 70 24 L96 10 L92 40 C104 52 106 70 98 82 L92 130 Z"/>',
  assassin: '<path d="M62 6 C82 6 90 24 88 42 L100 130 L24 130 L36 42 C34 24 42 6 62 6 Z"/><path d="M40 52 L84 40 L86 54 L42 66 Z" fill="#10182c"/>',
  knight: '<path d="M44 130 L42 62 L30 40 L46 30 L48 12 L62 26 L76 12 L78 30 L94 40 L82 62 L80 130 Z"/><path d="M92 58 L118 66 V96 C118 114 106 124 92 130 Z"/>',
  matriarch: '<path d="M62 34 L46 8 L58 22 L62 4 L68 22 L80 8 L78 34 C94 44 100 66 96 130 L28 130 C24 66 30 44 46 34 Z"/>',
  warden: '<path d="M36 140 L34 66 L16 34 L40 44 L44 14 L58 36 L66 8 L74 36 L88 14 L92 44 L116 34 L98 66 L96 140 Z"/><rect x="104" y="52" width="9" height="76" rx="4" transform="rotate(14 108 90)"/>',
  hero: '<path d="M50 140 L46 78 L30 58 L46 48 L48 26 C48 14 56 6 64 6 C72 6 80 14 80 26 L82 48 L98 58 L82 78 L78 140 Z"/><path d="M92 40 L112 20 L118 26 L100 52 Z"/>',
};

export function figureSvg(shape, body, accent, height) {
  const path = SHAPES[shape] || SHAPES.imp;
  const viewBox = shape === "warden" || shape === "hero" ? "0 0 132 146" : "0 0 124 136";
  return (
    '<svg class="figure" viewBox="' + viewBox + '" height="' + height + '" aria-hidden="true">' +
    '<g fill="' + body + '" stroke="' + accent + '" stroke-width="2.4">' + path + "</g>" +
    '<circle cx="54" cy="52" r="4.4" fill="' + accent + '"/>' +
    '<circle cx="72" cy="52" r="4.4" fill="' + accent + '"/>' +
    "</svg>"
  );
}

function statusChips(fighter, isPlayer) {
  const chips = [];
  if (fighter.strength) chips.push('<span class="status-chip good">Strength ' + fighter.strength + "</span>");
  if (fighter.vulnerable) chips.push('<span class="status-chip bad">Vulnerable ' + fighter.vulnerable + "</span>");
  if (fighter.weak) chips.push('<span class="status-chip bad">Weak ' + fighter.weak + "</span>");
  if (!isPlayer && fighter.burn) chips.push('<span class="status-chip bad">Burn ' + fighter.burn + "</span>");
  return chips.join("");
}

function hpBar(hp, maxHp, hero) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return (
    '<div class="hp-bar"><div class="hp-fill' + (hero ? " hero" : "") + '" style="width:' + pct + '%"></div>' +
    '<div class="hp-text">' + Math.max(0, hp) + " / " + maxHp + "</div></div>"
  );
}

export function titleScreen() {
  const showcase = ["meteor", "furnace_heart", "phoenix_dance"].map((id, i) => {
    const tilt = (i - 1) * 7;
    return cardHtml({ id, upgraded: i === 1 }, { style: "transform:rotate(" + tilt + "deg)" });
  }).join("");
  return (
    '<div class="screen-inner"><div class="title-hero">' +
    '<h1 class="game-title">EMBERFALL DESCENT</h1>' +
    '<p class="subtitle">Nine floors of ash. One deck. The Cinder Warden waits below.</p>' +
    '<button class="big-btn" data-action="start-run" type="button">Begin the Descent</button>' +
    '<div class="title-cards">' + showcase + "</div>" +
    '<p class="title-foot">Build your deck card by card: read every enemy intent, spend 3 energy a turn,<br>' +
    "choose your road on the map — elites pay relics, rests heal or sharpen, shops sell power.<br>" +
    "Keys 1–9 play cards, E ends the turn. Click a card, then click its target.</p>" +
    "</div></div>"
  );
}

export function mapScreen(run) {
  const reachable = reachableIds(run.map, run.currentNodeId);
  let edges = "";
  const pos = {};
  for (const row of run.map) for (const node of row) pos[node.id] = node;
  for (const row of run.map) {
    for (const node of row) {
      for (const nextId of node.next) {
        const target = pos[nextId];
        const lit = node.id === run.currentNodeId || (!run.currentNodeId && node.floor === 1);
        edges +=
          '<line x1="' + node.x * 100 + '%" y1="' + (8 + node.y * 84) + '%" x2="' + target.x * 100 + '%" y2="' +
          (8 + target.y * 84) + '%" stroke="' + (lit ? "rgba(255,180,90,0.85)" : "rgba(220,180,130,0.32)") +
          '" stroke-width="' + (lit ? 3.4 : 2.2) + '" stroke-dasharray="7 6"/>';
      }
    }
  }
  let nodes = "";
  for (const row of run.map) {
    for (const node of row) {
      const kind = NODE_KINDS[node.kind];
      const classes = ["map-node"];
      if (node.kind === "boss") classes.push("boss");
      if (node.done) classes.push("done");
      if (node.id === run.currentNodeId) classes.push("current");
      const canGo = reachable.includes(node.id) && !node.done;
      if (canGo) classes.push("reachable");
      nodes +=
        '<div class="' + classes.join(" ") + '" style="left:' + node.x * 100 + "%;top:" + (8 + node.y * 84) + '%"' +
        (canGo ? ' data-action="choose-node" data-node="' + node.id + '"' : "") +
        ' title="' + kind.label + '"><div><div class="node-glyph">' + kind.glyph + "</div>" + kind.label + "</div></div>";
    }
  }
  const legend = Object.keys(NODE_KINDS)
    .map((key) => "<span><b>" + NODE_KINDS[key].glyph + "</b> " + NODE_KINDS[key].label + "</span>")
    .join("");
  return (
    '<div class="screen-inner">' +
    '<div class="map-title">The Descent — Floor ' + run.floor + " of 9</div>" +
    '<div class="map-sub">Choose your next room. Elites guard relics; the Warden waits at the bottom.</div>' +
    '<div class="map-board"><svg class="map-edges">' + edges + "</svg>" + nodes + "</div>" +
    '<div class="map-legend">' + legend + "</div></div>"
  );
}

export function battleScreen(run, battle, selectedIndex) {
  const enemyHtml = battle.enemies.map((enemy, index) => {
    const label = intentLabel(enemy);
    const intent = enemy.hp > 0 && label
      ? '<div class="intent' + (label.tone === "calm" ? " calm" : label.tone === "buff" ? " buff" : "") + '">' + label.text + "</div>"
      : "";
    const targetable = selectedIndex !== null && enemy.hp > 0;
    return (
      '<div class="fighter enemy' + (enemy.hp <= 0 ? " dead" : "") + (targetable ? " targetable" : "") + '"' +
      ' data-action="target-enemy" data-index="' + index + '">' +
      intent +
      figureSvg(enemy.shape, enemy.body, enemy.accent, enemy.boss ? 228 : enemy.elite ? 196 : 168) +
      '<div class="name-plate">' + enemy.name + "</div>" +
      hpBar(enemy.hp, enemy.maxHp, false) +
      (enemy.block > 0 ? '<div class="block-badge">Block ' + enemy.block + "</div>" : "") +
      '<div class="status-row">' + statusChips(enemy, false) + "</div>" +
      "</div>"
    );
  }).join("");

  const playerFighter = {
    strength: battle.playerStrength,
    vulnerable: battle.playerVulnerable,
    weak: battle.playerWeak,
  };
  const heroHtml =
    '<div class="fighter">' +
    '<div class="intent calm">Your move</div>' +
    figureSvg("hero", "#7a3a16", "#ffd27a", 196) +
    '<div class="name-plate">The Ashwalker</div>' +
    hpBar(run.hp, run.maxHp, true) +
    (battle.playerBlock > 0 ? '<div class="block-badge">Block ' + battle.playerBlock + "</div>" : "") +
    '<div class="status-row">' + statusChips(playerFighter, true) + "</div>" +
    "</div>";

  const handHtml = battle.hand.map((instance, index) => {
    const def = cardDef(instance);
    const playable = def.cost <= battle.energy;
    const tilt = (index - (battle.hand.length - 1) / 2) * 4;
    const lift = Math.abs(index - (battle.hand.length - 1) / 2) * 7;
    const classes = [];
    if (playable) classes.push("playable"); else classes.push("unplayable");
    if (index === selectedIndex) classes.push("selected");
    return cardHtml(instance, {
      extraClass: classes.join(" "),
      style: "transform:rotate(" + tilt + "deg) translateY(" + lift + "px)",
      data: 'data-action="play-card" data-index="' + index + '"',
    });
  }).join("");

  const lastLog = battle.log.length ? battle.log[battle.log.length - 1] : "";
  return (
    '<div class="screen-inner">' +
    '<div class="battle-top">' + heroHtml + '<div class="enemies">' + enemyHtml + "</div></div>" +
    '<div class="battle-log">' + lastLog + "</div>" +
    '<div class="battle-bottom">' +
    '<div class="side-controls"><div class="pile"><div class="pile-stack">' + battle.drawPile.length + "</div>Draw pile</div>" +
    '<div class="energy-orb"><div><div class="energy-num">' + battle.energy + "/" + battle.maxEnergy + '</div><div class="energy-word">ENERGY</div></div></div></div>' +
    '<div class="hand">' + handHtml + "</div>" +
    '<div class="side-controls"><div class="pile"><div class="pile-stack">' + battle.discardPile.length + "</div>Discard</div>" +
    '<div class="turn-label">Turn ' + battle.turn + (selectedIndex !== null ? " — choose a target" : "") + "</div>" +
    '<button class="end-turn-btn" data-action="end-turn" type="button">End Turn</button></div>' +
    "</div></div>"
  );
}

export function rewardScreen(run, reward) {
  const cards = reward.choices.map((instance, index) =>
    '<div class="choice-card" data-action="take-card" data-index="' + index + '">' + cardHtml(instance) + "</div>"
  ).join("");
  const relicLine = reward.relic
    ? '<p class="panel-sub">Relic claimed: <b>' + RELICS[reward.relic].name + "</b> — " + RELICS[reward.relic].text + "</p>"
    : "";
  return (
    '<div class="screen-inner">' +
    '<div class="panel-title">Victory — spoils of floor ' + run.floor + "</div>" +
    '<p class="panel-sub">You gather <b>' + reward.gold + ' gold</b>. Add one card to your deck, or walk on leaner.</p>' +
    relicLine +
    '<div class="choice-row">' + cards + "</div>" +
    '<div class="panel-actions"><button class="ghost-btn" data-action="skip-card" type="button">Skip — keep the deck lean</button></div>' +
    "</div>"
  );
}

export function shopScreen(run, shop) {
  const cards = shop.stock.map((item, index) => {
    const afford = run.gold >= item.price && !item.sold;
    return (
      '<div><div class="choice-card" data-action="buy-card" data-index="' + index + '">' +
      cardHtml(item.card, { small: true, extraClass: item.sold ? "unplayable" : "" }) +
      '</div><div class="price-tag' + (afford ? "" : " cant") + '">' +
      (item.sold ? "Sold" : item.price + " gold") + "</div></div>"
    );
  }).join("");
  return (
    '<div class="screen-inner">' +
    '<div class="panel-title">The Ember Merchant</div>' +
    '<p class="panel-sub">"Gold for power, ashwalker. You carry <b>' + run.gold + ' gold</b>."</p>' +
    '<div class="choice-row">' + cards + "</div>" +
    '<div class="panel-actions">' +
    '<button class="ghost-btn" data-action="remove-card" type="button">Burn a card from your deck — ' + shop.removePrice + " gold</button>" +
    '<button class="big-btn" data-action="leave-room" type="button">Leave</button>' +
    "</div></div>"
  );
}

export function restScreen(run) {
  const heal = Math.floor(run.maxHp * 0.35);
  return (
    '<div class="screen-inner">' +
    '<div class="panel-title">A quiet campfire</div>' +
    '<p class="panel-sub">The ash settles. You are at <b>' + run.hp + " / " + run.maxHp + " HP</b>. Rest, or sharpen a card for the road below.</p>" +
    '<div class="event-options">' +
    '<button class="event-option" data-action="rest-heal" type="button">Rest<small>Heal ' + heal + " HP (35% of max).</small></button>" +
    '<button class="event-option" data-action="rest-upgrade" type="button">Sharpen<small>Upgrade one card in your deck, permanently.</small></button>' +
    "</div></div>"
  );
}

export function eventScreen(run, event) {
  const options = event.options.map((option, index) =>
    '<button class="event-option" data-action="event-choice" data-index="' + index + '" type="button">' +
    option.label + "<small>" + option.detail + "</small></button>"
  ).join("");
  return (
    '<div class="screen-inner">' +
    '<div class="panel-title">' + event.title + "</div>" +
    '<div class="event-box">' + event.body + "</div>" +
    '<div class="event-options">' + options + "</div></div>"
  );
}

export function deckOverlay(run, mode) {
  const title = mode === "upgrade" ? "Choose a card to upgrade" : mode === "remove" ? "Choose a card to burn" : "Your deck (" + run.deck.length + " cards)";
  const cards = run.deck.map((instance, index) => {
    const action = mode === "view" ? "" : ' data-action="deck-pick" data-index="' + index + '"';
    const cls = mode === "view" ? "" : "choice-card";
    return '<div class="' + cls + '"' + action + ">" + cardHtml(instance, { small: true }) + "</div>";
  }).join("");
  return (
    '<div class="overlay-title">' + title + "</div>" +
    '<div class="deck-grid">' + cards + "</div>" +
    '<button class="ghost-btn" data-action="close-overlay" type="button">Close</button>'
  );
}

export function helpOverlay() {
  return (
    '<div class="overlay-title">How to play Emberfall Descent</div>' +
    '<div class="help-text">' +
    "<p><b>Goal.</b> Descend nine floors of the map and defeat <b>The Cinder Warden</b>. If your HP reaches zero, the run ends — unless a Phoenix Feather says otherwise.</p>" +
    "<p><b>Battle.</b> You draw 5 cards and gain 3 energy each turn. Cards cost energy; click a card to play it, then click an enemy if it needs a target (keys 1–9 and E work too). Block absorbs damage and fades at the start of your turn.</p>" +
    "<p><b>Intents.</b> Every enemy telegraphs its next move above its head — the exact damage, a guard, a buff or a hex. Plan around it: block the big hit, kill the buffer first.</p>" +
    "<p><b>Statuses.</b> <b>Strength</b> adds damage to every hit. <b>Vulnerable</b> takes 50% more damage. <b>Weak</b> deals 25% less. <b>Burn</b> deals its stacks as damage at the end of your turn, then fades by one.</p>" +
    "<p><b>The road.</b> After each battle, add a card or skip to stay lean. Elites guard <b>relics</b> — permanent powers. Rests heal or upgrade a card. Shops sell cards and burn the ones you regret. Events are gambles with printed odds.</p>" +
    "<p><b>Deckbuilding.</b> A small deck of strong cards beats a big deck of maybes. Draw and energy cards make combos happen; exhaust cards are one glorious use per battle.</p>" +
    "</div>" +
    '<button class="ghost-btn" data-action="close-overlay" type="button" style="margin-top:22px">Back to the descent</button>'
  );
}

export function endScreen(run, won) {
  const title = won ? "THE WARDEN FALLS" : "THE ASH CLAIMS YOU";
  const line = won
    ? "Dawn breaks over the caldera. The descent is yours, ashwalker."
    : "Your deck scatters on floor " + run.floor + ". The embers remember, and so will the next run.";
  return (
    '<div class="screen-inner"><div class="title-hero">' +
    '<h1 class="game-title" style="font-size:58px">' + title + "</h1>" +
    '<p class="subtitle">' + line + "</p>" +
    '<div class="end-stats">Floors descended: <b>' + run.floor + " / 9</b> &nbsp;·&nbsp; Enemies felled: <b>" + run.stats.kills +
    "</b><br>Deck size: <b>" + run.deck.length + "</b> &nbsp;·&nbsp; Relics: <b>" + run.relics.length +
    "</b> &nbsp;·&nbsp; Gold: <b>" + run.gold + "</b></div>" +
    '<button class="big-btn" data-action="start-run" type="button">Descend Again</button>' +
    "</div></div>"
  );
}

export function hudHtml(run) {
  const relics = run.relics
    .map((id) => '<span class="relic-badge" title="' + RELICS[id].name + ": " + RELICS[id].text + '">' + RELICS[id].glyph + "</span>")
    .join("");
  return { relics };
}

export { CARDS };
