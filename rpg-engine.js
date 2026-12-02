/* ==========================================================================
   RPG ENGINE  v1.5
   A small 3D adventure engine for classroom games that are built to be remixed.
   The game itself (classes, enemies, items, quests) lives in the page that
   imports this file. This file is the part nobody needs to rewrite.

   Use:   import { startGame } from ".../rpg-engine.js";
          const game = startGame({ CONFIG, CLASSES, ENEMY_TYPES, SPAWNS, ITEMS, QUESTS });
          game.on("defeat", enemy => { ... });      // add your own rules

   Needs an import map for "three" and "three/addons/" (three.js 0.187.0).
   Characters and items are the KayKit packs by Kay Lousberg (CC0), loaded by name.
   ========================================================================== */

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";

export const VERSION = "1.5";

// ---- Where the 3D files live. Everything is asked for by name, never by address ----
const PACKS = {
  heroes: "https://cdn.jsdelivr.net/gh/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0@672074b/addons/kaykit_character_pack_adventures",
  skeletons: "https://cdn.jsdelivr.net/gh/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0@15b62b9/addons/kaykit_character_pack_skeletons",
  dungeon: "https://cdn.jsdelivr.net/gh/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0@b0ca9bd/addons/kaykit_dungeon_remastered/Assets/gltf",
};
const HERO_ITEMS = ["arrow", "arrow_bundle", "axe_1handed", "axe_2handed", "crossbow_1handed", "crossbow_2handed", "dagger", "mug_empty", "mug_full", "quiver",
  "shield_badge", "shield_badge_color", "shield_round", "shield_round_barbarian", "shield_round_color", "shield_spikes", "shield_spikes_color", "shield_square",
  "shield_square_color", "smokebomb", "spellbook_closed", "spellbook_open", "staff", "sword_1handed", "sword_2handed", "sword_2handed_color", "wand"];
const DUNGEON_PLAIN = ["chest", "chest_gold"];                // these two end in .glb, the rest in .gltf.glb
const characterUrl = name => (name.startsWith("Skeleton") ? PACKS.skeletons : PACKS.heroes) + "/Characters/gltf/" + name + ".glb";
const propUrl = name => name.startsWith("Skeleton_") ? PACKS.skeletons + "/Assets/gltf/" + name + ".gltf"
  : HERO_ITEMS.includes(name) ? PACKS.heroes + "/Assets/gltf/" + name + ".gltf"
  : PACKS.dungeon + "/" + name + (DUNGEON_PLAIN.includes(name) ? ".glb" : ".gltf.glb");

// ---- Animation names. Every adventurer shares one set, every skeleton another ----
const MOVES = {
  hero: { idle: "Idle", run: "Running_A", death: "Death_A", attack: "1H_Melee_Attack_Chop", chop: "1H_Melee_Attack_Chop", stab: "1H_Melee_Attack_Stab",
          slice: "1H_Melee_Attack_Slice_Horizontal", spin: "2H_Melee_Attack_Spin", throw: "Throw", shoot: "1H_Ranged_Shoot", cast: "Spellcast_Shoot",
          raise: "Spellcast_Raise", heal: "Use_Item", cheer: "Cheer", block: "Block", jump: "Jump_Full_Short", warn: "Cheer", pickup: "PickUp", kick: "Unarmed_Melee_Attack_Kick" },
  skeleton: { idle: "Idle", run: "Running_A", attack: "1H_Melee_Attack_Chop", death: "Death_C_Skeletons", rise: "Death_C_Skeletons_Resurrect", warn: "Taunt",
              cast: "Spellcast_Shoot", cheer: "Cheer" },
};
const SLOT_OF_BONE = { handslotr: "weapon", handslotl: "offhand", head: "head", chest: "back" };
const HAND_OF_SLOT = { weapon: "r", offhand: "l" };
const SLOT_NAMES = { weapon: "Weapon", offhand: "Off-hand", head: "Head", back: "Back" };
// How often each rarity drops (a bigger number drops more often) and the colour of its name.
const RARITY = { common: { weight: 6, color: "" }, rare: { weight: 3, color: "#7cc4ff" }, legendary: { weight: 1, color: "#ffb347" } };
const rarityOf = item => (item && RARITY[item.rarity] ? item.rarity : "common");

// ---- Wrong guesses ----
// An AI helper that cannot see this file sometimes guesses a name. These are the usual guesses and the real names,
// so a wrong guess puts a note on screen instead of quietly doing nothing.
const EVENTS = ["start", "update", "key", "defeat", "hurt", "fall", "loot", "quest", "ability", "equip", "unequip", "discard"];
const WRONG_EVENTS = { death: '"defeat" (an enemy) or "fall" (the hero)', die: '"defeat" (an enemy) or "fall" (the hero)', kill: '"defeat"', enemyDefeated: '"defeat"',
  enemyDeath: '"defeat"', pickup: '"loot"', collect: '"loot"', item: '"loot"', tick: '"update"', frame: '"update"', keydown: '"key"', keypress: '"key"', damage: '"hurt"',
  hit: '"hurt"', questComplete: '"quest"', cast: '"ability"', attack: '"ability"', ready: '"start"', load: '"start"', init: '"start"', drop: '"discard"' };
const WRONG_GAME = { inventory: "game.hero.bag", bag: "game.hero.bag", equipment: "game.hero.gear", player: "game.hero", character: "game.hero",
  addItem: "game.giveItem(id)", deleteItem: "game.removeItem(id)", dropItem: "game.removeItem(id)", spawn: "game.spawnEnemy(type, x, z)", addEnemy: "game.spawnEnemy(type, x, z)",
  message: "game.say(text, seconds)", showMessage: "game.say(text, seconds)", notify: "game.say(text, seconds)", heal: "game.healHero(amount)",
  quests: "game.QUESTS", items: "game.ITEMS", classes: "game.CLASSES", config: "game.CONFIG", emit: "a rule (the engine sends the events; you cannot send your own)" };
const WRONG_HERO = { inventory: "game.hero.bag", items: "game.hero.bag", equipment: "game.hero.gear", equipped: "game.hero.gear", hp: "game.hero.health",
  mana: "game.hero.energy", position: "game.hero.group.position", mesh: "game.hero.group", model: "game.hero.group", class: "game.me" };
const WRONG_ENEMY = { name: "enemy.type.name", kind: "enemy.typeKey", id: "enemy.typeKey", key: "enemy.typeKey", hp: "enemy.health",
  maxHealth: "enemy.type.health", position: "enemy.group.position", mesh: "enemy.group", model: "enemy.group" };
const WRONG_SETTINGS = {
  "CONFIG": { name: "title", trees: "treeCount", rocks: "rockCount", size: "mapSize", hills: "hillHeight", sky: "skyColor", grass: "grassColor", dropChance: "lootChance", inventorySize: "bagSize", bagSlots: "bagSize" },
  "a class": { hp: "health", maxHealth: "health", mana: "energy", model: "file", moveSpeed: "speed", description: "about", skills: "abilities", equipment: "wears" },
  "an ability": { cost: "energy", manaCost: "energy", energyCost: "energy", cd: "cooldown", cooldownSeconds: "cooldown", animation: "move", anim: "move", description: "about", radius: "range" },
  "an enemy type": { hp: "health", maxHealth: "health", dmg: "damage", attackDamage: "damage", range: "attackRange", attackSpeed: "attackEvery", scale: "size", color: "tint",
    aggroRange: "wakeRange", loot: "drops", drop: "drops", weapon: "holds", respawnTime: "respawn" },
  "an item": { type: "slot", model: "hold", attack: "damage", defense: "armor", defence: "armor", hp: "health", ability: "grants", color: "tint", legendary: 'rarity: "legendary"' },
  "a quest": { name: "title", target: "kill", enemy: "kill", amount: "count", kills: "count", text: "message", description: "message", spawns: "spawn", rewards: "reward" },
};

const DEFAULTS = {
  title: "My RPG", energyPerSecond: 5, healthPerSecond: 2, restSeconds: 5, heroRespawnSeconds: 3,
  mapSize: 200, hillHeight: 4, treeCount: 60, rockCount: 40, skyColor: 0x9fb4c0, grassColor: 0x4a7f52,
  lootChance: 0.7, bagSize: 12, invertCameraY: false,
};

const STYLE = `
  html, body { margin: 0; height: 100%; overflow: hidden; background: #223; color: #fff; font: 14px Arial, sans-serif; }
  canvas { display: block; touch-action: none; }
  [hidden] { display: none !important; }
  #labels { position: fixed; top: 0; left: 0; pointer-events: none; z-index: 1; }
  #hud { position: fixed; inset: 0; pointer-events: none; z-index: 2; text-shadow: 0 1px 3px #000; }
  .frame { position: absolute; top: 14px; width: 230px; }
  #heroFrame { left: 14px; }
  #targetFrame { left: 50%; transform: translateX(-50%); text-align: center; }
  #corner { right: 14px; text-align: right; font-weight: bold; white-space: pre-line; }
  .bar { position: relative; height: 18px; margin-top: 5px; border: 2px solid #000a; border-radius: 4px; background: #0008; overflow: hidden; }
  .bar i { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; background: #d8453f; }
  .bar span { position: relative; display: block; text-align: center; font-size: 11px; line-height: 14px; }
  #energyBar { background: #3b9fe6; }
  #message { position: absolute; top: 27%; left: 0; right: 0; text-align: center; font-size: 20px; font-weight: bold; }
  #note { position: absolute; top: calc(27% + 30px); left: 0; right: 0; text-align: center; font-size: 15px; color: #ffe9a8; }
  #heroStatus { margin-top: 4px; font-size: 12px; color: #cfe8ff; min-height: 14px; }
  #bottom { position: absolute; bottom: 12px; left: 0; right: 0; text-align: center; font-size: 12px; }
  #hotbar { display: inline-flex; gap: 8px; margin-bottom: 6px; pointer-events: auto; }
  .ability { position: relative; width: 100px; height: 58px; padding: 6px; border: 2px solid #b9a269; border-radius: 6px; background: #26302c; color: #fff; font: inherit; cursor: pointer; overflow: hidden; }
  .ability b { color: #ffdf75; } .ability small { display: block; color: #a8dfff; }
  .ability i { position: absolute; left: 0; right: 0; bottom: 0; height: 0; background: #000b; }
  .ability.granted { border-color: #ffb347; box-shadow: inset 0 0 10px #ffb34766; }
  #tip { position: fixed; z-index: 5; width: 240px; padding: 9px 11px; border: 2px solid #b9a269; border-radius: 8px; background: #141b18f2; font-size: 12px; line-height: 1.4; text-align: left; text-shadow: none; pointer-events: none; }
  #tip div + div { margin-top: 3px; }
  #tip .tipName { font-size: 14px; font-weight: bold; color: #ffdf75; }
  #tip .tipFrom { color: #ffb347; }
  #tip .tipAbout { font-style: italic; color: #e6e0c8; }
  #tip .tipFacts { margin-top: 6px; color: #a8dfff; }
  #tip .tipTags { color: #93a39b; }
  #fixes { position: absolute; left: 14px; top: 118px; width: 300px; padding: 9px 10px; pointer-events: auto; border: 2px solid #ff9c8a; border-radius: 8px; background: #2a1917f2; text-shadow: none; font-size: 13px; }
  #fixText { margin: 6px 0; padding: 6px; border: 1px solid #7a4a44; border-radius: 4px; background: #160e0d; color: #ffe9e4; font-size: 12px; line-height: 1.4; white-space: pre-wrap; user-select: text; cursor: text; }
  #fixes button { padding: 4px 9px; border: 1px solid #ff9c8a; border-radius: 4px; background: #5a2a25; color: #fff; font: inherit; cursor: pointer; }
  #fixClose { float: right; }
  .pick { width: 150px; height: auto; padding: 12px 6px; margin: 4px; font-size: 16px; }
  #bagButton { position: absolute; right: 14px; bottom: 14px; pointer-events: auto; padding: 8px 12px; border: 2px solid #b9a269; border-radius: 6px; background: #26302c; color: #fff; font: inherit; cursor: pointer; }
  #bag { position: absolute; right: 14px; bottom: 60px; width: 260px; padding: 10px; pointer-events: auto; border: 2px solid #b9a269; border-radius: 8px; background: #1b2420ee; text-shadow: none; }
  #bag button { display: block; width: 100%; margin: 3px 0; padding: 5px 6px; border: 1px solid #55615b; border-radius: 4px; background: #2d3833; color: #fff; font: inherit; font-size: 12px; text-align: left; cursor: pointer; }
  #bag button:hover { border-color: #ffdf75; }
  #bag .bagRow { display: flex; gap: 4px; }
  #bag .bagRow button { width: auto; }
  #bag .bagRow button:first-child { flex: 1; }
  #bag .discard { flex: none; min-width: 28px; text-align: center; color: #ff9c8a; }
  #bag .discard.sure { background: #7a2620; border-color: #ff9c8a; color: #fff; }
  #stats { margin-top: 6px; font-size: 12px; color: #cfe; }
  #overlay { position: fixed; inset: 0; z-index: 100000; display: grid; place-items: center; padding: 30px; background: #101a20cc; font-size: 28px; font-weight: bold; text-align: center; }
  .nameplate { width: 120px; text-align: center; font-size: 12px; font-weight: bold; text-shadow: 1px 1px 2px #000; }
  .nameplate i { display: block; height: 6px; margin-top: 2px; border: 1px solid #000; background: #df3e3e; }
  .nameplate small { display: block; font-weight: normal; color: #ffe9a8; }
  .float { font-size: 19px; font-weight: bold; text-shadow: 2px 2px 2px #000; white-space: nowrap; }
`;
const HUD = `
<div id="hud">
  <div id="heroFrame" class="frame"><b id="heroName"></b>
    <div class="bar"><i id="healthBar"></i><span id="healthText"></span></div>
    <div class="bar"><i id="energyBar"></i><span id="energyText"></span></div>
    <div id="heroStatus"></div>
  </div>
  <div id="targetFrame" class="frame" hidden><b id="targetName"></b><div class="bar"><i id="targetBar"></i><span id="targetText"></span></div></div>
  <div id="corner" class="frame"></div>
  <div id="message"></div>
  <div id="note"></div>
  <div id="bottom"><div id="hotbar"></div><div id="hint">Click the game first · WASD move · Drag mouse to look · Wheel zoom · Click or Tab to target · Number keys for abilities</div></div>
  <button id="bagButton" hidden>Bag (I)</button>
  <div id="tip" hidden></div>
  <div id="fixes" hidden><b>Something needs fixing</b><button id="fixClose" title="Close">✕</button><div id="fixText"></div><button id="fixCopy">Copy for the AI</button></div>
  <div id="bag" hidden><b>Wearing</b> <small>(click to take off)</small><div id="gearBox"></div><b>Bag</b> <small>(click to put on, ✕ to throw away)</small><div id="bagBox"></div><div id="stats"></div></div>
</div>
<div id="overlay"></div>`;

export function startGame(game = {}) {
  const CONFIG = { ...DEFAULTS, ...game.CONFIG };
  const CLASSES = game.CLASSES || {}, ENEMY_TYPES = game.ENEMY_TYPES || {}, SPAWNS = game.SPAWNS || [], ITEMS = game.ITEMS || {}, QUESTS = game.QUESTS || [];
  const hasItems = Object.keys(ITEMS).length > 0;
  const $ = id => document.getElementById(id);
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);   // distance ignoring height
  const place = thing => thing.group ? thing.group.position : thing.position || thing;

  document.head.insertAdjacentHTML("beforeend", "<style>" + STYLE + "</style>");
  document.body.insertAdjacentHTML("beforeend", HUD);
  document.title = CONFIG.title;

  // ---- Your own rules: game.on("defeat", enemy => ...) ----
  const listeners = {};
  function emit(name, ...details) {
    for (const rule of listeners[name] || []) {
      try { rule(...details); }
      catch (error) { console.error(error); say(`Your "${name}" rule has a mistake: ${error.message}`, 8); note(`Your "${name}" rule has a mistake: ${error.message}.`); }
    }
  }
  // Notes about wrong guesses. Each one shows once.
  // They collect in a box that stays on screen, with a button to copy them for the AI. Each one is listed once.
  const fixes = [];
  function note(text) {
    if (fixes.includes(text)) return;
    fixes.push(text); console.warn(text);
    $("fixText").textContent = "Please fix this in my game:\n" + fixes.map(fix => "- " + fix).join("\n");
    $("fixes").hidden = false;
  }
  $("fixClose").onclick = () => { $("fixes").hidden = true; };
  $("fixCopy").onclick = async () => {
    const box = $("fixText");
    getSelection().selectAllChildren(box);                 // left selected, so Ctrl+C works even where copying is blocked
    let copied = false;
    try { copied = document.execCommand("copy"); } catch (error) { copied = false; }
    if (!copied) try { await navigator.clipboard.writeText(box.textContent); copied = true; } catch (error) { copied = false; }
    $("fixCopy").textContent = copied ? "Copied" : "Now press Ctrl+C";
  };
  // Reading a wrongly guessed name shows a note. It still reads as "nothing", and your own code may give the name a value.
  function guard(object, label, names) {
    for (const [wrong, right] of Object.entries(names)) {
      if (wrong in object) continue;
      Object.defineProperty(object, wrong, { configurable: true, enumerable: false,
        get() { note(`${label}.${wrong} is not an engine name. Use ${right}.`); return undefined; },
        set(value) { Object.defineProperty(object, wrong, { value, writable: true, configurable: true, enumerable: true }); } });
    }
  }
  function checkSettings(kind, row, where) {
    for (const key in row || {}) if (WRONG_SETTINGS[kind][key]) note(`"${key}" is not a setting for ${kind}${where ? " (" + where + ")" : ""}. Use ${WRONG_SETTINGS[kind][key]}.`);
  }
  function checkLists() {
    checkSettings("CONFIG", game.CONFIG);
    for (const key in CLASSES) { checkSettings("a class", CLASSES[key], key); for (const ability of CLASSES[key].abilities || []) checkSettings("an ability", ability, ability.name); }
    for (const key in ENEMY_TYPES) checkSettings("an enemy type", ENEMY_TYPES[key], key);
    for (const key in ITEMS) { checkSettings("an item", ITEMS[key], key); for (const ability of [].concat(ITEMS[key].grants || [])) checkSettings("an ability", ability, ability.name); }
    for (const quest of QUESTS) checkSettings("a quest", quest, quest.title);
  }
  // A mistake anywhere else in the page's own code (a timer, a button, a block outside a rule) is shown too.
  addEventListener("error", event => { if (event.message) note("A mistake in this page's code: " + event.message + "."); });
  addEventListener("unhandledrejection", event => note("A mistake in this page's code: " + ((event.reason && event.reason.message) || event.reason) + "."));

  // ---- Scene, camera and the two renderers (3D picture + floating labels) ----
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(CONFIG.skyColor);
  scene.fog = new THREE.Fog(CONFIG.skyColor, 50, 150);
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 300);
  camera.position.set(0, 14, 34); camera.lookAt(0, 2, 0);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const labels = new CSS2DRenderer();
  labels.domElement.id = "labels";
  document.body.prepend(renderer.domElement, labels.domElement);
  function resize() {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight); labels.setSize(innerWidth, innerHeight);
  }
  resize(); addEventListener("resize", resize);
  scene.add(new THREE.HemisphereLight(0xe6f1ff, 0x4a5a3a, 2.4));
  const sun = new THREE.DirectionalLight(0xfff1cf, 2.2);
  sun.position.set(35, 55, 20);
  scene.add(sun);

  // ---- The ground ----
  const noise = new ImprovedNoise();
  function heightAt(x, z) {
    return noise.noise(x * 0.035, z * 0.035, 0.4) * CONFIG.hillHeight + noise.noise(x * 0.09 + 30, z * 0.09 + 30, 1.7) * 0.9;
  }
  (function buildWorld() {
    const size = CONFIG.mapSize, edge = size / 2 - 4;
    const ground = new THREE.PlaneGeometry(size, size, 100, 100);
    ground.rotateX(-Math.PI / 2);
    const spot = ground.attributes.position;
    for (let i = 0; i < spot.count; i++) spot.setY(i, heightAt(spot.getX(i), spot.getZ(i)));
    ground.computeVertexNormals();
    scene.add(new THREE.Mesh(ground, new THREE.MeshLambertMaterial({ color: CONFIG.grassColor })));
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.3, 2.4, 6), new THREE.MeshLambertMaterial({ color: 0x5d3822 }), CONFIG.treeCount);
    const tops = new THREE.InstancedMesh(new THREE.ConeGeometry(1.5, 3.8, 7), new THREE.MeshLambertMaterial({ color: 0x285c35 }), CONFIG.treeCount);
    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0x697066 }), CONFIG.rockCount);
    const at = new THREE.Object3D();
    const randomSpot = () => { let x, z; do { x = (Math.random() * 2 - 1) * edge; z = (Math.random() * 2 - 1) * edge; } while (Math.hypot(x, z) < 12); return [x, z]; };
    for (let i = 0; i < CONFIG.treeCount; i++) {
      const [x, z] = randomSpot(), s = 0.7 + Math.random() * 0.6, y = heightAt(x, z);
      at.rotation.set(0, Math.random() * 6, 0); at.scale.setScalar(s);
      at.position.set(x, y + 1.2 * s, z); at.updateMatrix(); trunks.setMatrixAt(i, at.matrix);
      at.position.set(x, y + 3.6 * s, z); at.updateMatrix(); tops.setMatrixAt(i, at.matrix);
    }
    for (let i = 0; i < CONFIG.rockCount; i++) {
      const [x, z] = randomSpot(), s = 0.3 + Math.random() * 0.9;
      at.rotation.set(Math.random(), Math.random() * 6, Math.random()); at.scale.set(s * 1.2, s * 0.7, s);
      at.position.set(x, heightAt(x, z) + s * 0.4, z); at.updateMatrix(); rocks.setMatrixAt(i, at.matrix);
    }
    scene.add(trunks, tops, rocks);
  })();

  // ---- Loading 3D files by name. Each file is fetched once and then copied ----
  const loader = new GLTFLoader(), loaded = {}, loading = {};
  function load(name, url) {
    if (!loading[name]) loading[name] = loader.loadAsync(url).then(gltf => {
      gltf.height = new THREE.Box3().setFromObject(gltf.scene).max.y;
      loaded[name] = gltf;
    }, () => { throw new Error(`"${name}" did not load. Check the spelling and your internet connection.`); });
    return loading[name];
  }
  const handsOf = holds => !holds ? {} : typeof holds === "string" ? { r: holds } : holds;
  const modelOf = type => type.model || "Skeleton_Minion";
  function loadEnemyType(type) {
    return Promise.all([load(modelOf(type), characterUrl(modelOf(type))), ...Object.values(handsOf(type.holds)).map(name => load(name, propUrl(name)))]);
  }

  // ---- Game state ----
  let hero = null, ME = null, target = null;
  let T = 0, defeated = 0, questIndex = 0, questCount = 0, gotFirstDrop = false, cornerIsMine = false;
  const enemies = [], effects = [], keys = {};
  let camYaw = 0, camPitch = 0.42, camDistance = 12;

  // ---- Characters and their animations ----
  function makeActor(modelName, size, tint) {
    const source = loaded[modelName], moves = modelName.startsWith("Skeleton") ? MOVES.skeleton : MOVES.hero;
    const group = SkeletonUtils.clone(source.scene);
    group.scale.setScalar(size);
    const parts = [];                               // the gear this model carries, hidden until worn
    group.traverse(part => { if (part.isMesh && !part.isSkinnedMesh) { part.visible = false; parts.push({ mesh: part, slot: SLOT_OF_BONE[part.parent.name] }); } });
    if (tint) group.traverse(part => {
      if (part.isMesh) { part.material = part.material.clone(); part.material.color.multiply(new THREE.Color(tint)); }
    });
    const mixer = new THREE.AnimationMixer(group), actions = {};
    for (const move in moves) { const clip = THREE.AnimationClip.findByName(source.animations, moves[move]); if (clip) actions[move] = mixer.clipAction(clip); }
    const actor = { group, mixer, actions, parts, size, height: source.height * size, anim: "", acting: false, alive: true, held: {} };
    mixer.addEventListener("finished", event => {
      if (event.action === actions[actor.anim] && actor.alive) { actor.acting = false; play(actor, "idle"); }
    });
    play(actor, "idle");
    scene.add(group);
    return actor;
  }
  // once = play a single time (a swing). Always fade the old move out, or the two poses stay mixed.
  function play(actor, move, once = false) {
    const next = actor.actions[move];
    if (!next || (actor.anim === move && !once)) return;
    const old = actor.actions[actor.anim];
    if (old && old !== next) old.fadeOut(0.2);
    next.reset();
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    next.clampWhenFinished = once;
    if (old !== next) next.fadeIn(0.2);
    next.play();
    actor.anim = move; actor.acting = once;
  }
  // Put a loose item in a hand ("r" or "l"), placed the way the characters' own gear is.
  function tinted(material, tint) {                      // a recoloured, softly glowing copy of a material
    const copy = material.clone();
    copy.color.set(tint);
    if (copy.emissive) { copy.emissive.set(tint); copy.emissiveIntensity = 0.45; }
    return copy;
  }
  function hold(actor, hand, propName, tint) {
    if (actor.held[hand]) actor.held[hand].removeFromParent();
    actor.held[hand] = null;
    if (!propName || !loaded[propName]) return;
    const item = loaded[propName].scene.clone(true);
    if (tint) item.traverse(part => { if (part.isMesh) part.material = tinted(part.material, tint); });
    if (hand === "r") { item.rotation.y = Math.PI; item.position.y = 0.03; }
    actor.group.getObjectByName("handslot" + hand).add(item);
    actor.held[hand] = item;
  }
  function face(actor, dx, dz) { if (Math.abs(dx) + Math.abs(dz) > 0.001) actor.group.rotation.y = Math.atan2(dx, dz); }
  function walkToward(actor, goal, speed, dt) {
    const pos = actor.group.position, dx = goal.x - pos.x, dz = goal.z - pos.z, gap = Math.hypot(dx, dz);
    if (gap < 0.3) return true;
    const step = Math.min(speed * dt, gap);
    pos.x += dx / gap * step; pos.z += dz / gap * step; pos.y = heightAt(pos.x, pos.z);
    face(actor, dx, dz);
    if (!actor.acting) play(actor, "run");
    return false;
  }

  // ---- Status effects: burn, slow, stun, weaken. They work on enemies and on the hero ----
  const STATUS_WORDS = { burn: "burning", slow: "slowed", stun: "stunned", weaken: "weakened" };
  function affect(who, name, seconds = 3, amount = 2) {
    if (!who || !STATUS_WORDS[name] || who.alive === false) return;
    who.status = who.status || {};
    who.status[name] = { until: T + seconds, amount, nextTick: T + 1 };
    if (name === "stun" && who.pound) endPound(who, false);          // a stun interrupts a boss's wind-up
    if (who !== hero && who.state === "idle") wake(who);
  }
  const has = (who, name) => !!(who && who.status && who.status[name] && who.status[name].until > T);
  const statusText = who => Object.keys(STATUS_WORDS).filter(name => has(who, name)).map(name => STATUS_WORDS[name]).join(" · ");
  function tickBurn(who, hurt) {                                      // burning hurts once a second
    const burn = who.status && who.status.burn;
    if (!burn || T < burn.nextTick || burn.nextTick > burn.until + 0.001) return;     // one tick for each second it lasts
    burn.nextTick += 1;
    hurt(Math.max(1, Math.round(burn.amount)));
  }

  // ---- The hero ----
  function makeHero() {
    hero = makeActor(ME.file, 1, null);
    guard(hero, "game.hero", WRONG_HERO);
    Object.defineProperty(hero, "maxHealth", { get: maxHealth, configurable: true });   // the class's health plus what the gear adds
    Object.assign(hero, { health: ME.health, energy: ME.energy, lift: 0, lastHit: -99, respawnAt: 0,
      abilities: [...ME.abilities], cooldowns: ME.abilities.map(() => 0),
      shield: 0, shieldUntil: 0, empowerUntil: 0, charging: null, status: {},
      bag: [], gear: { weapon: null, offhand: null, head: null, back: null } });
    hero.group.position.set(0, heightAt(0, 0), 0);
    for (const part of hero.parts) part.mesh.visible = (ME.wears || []).includes(part.mesh.name);
  }
  function gearBonus(stat) { return Object.values(hero.gear).reduce((sum, id) => sum + (id ? ITEMS[id][stat] || 0 : 0), 0); }
  function maxHealth() { return ME.health + gearBonus("health"); }
  function updateHero(dt) {
    hero.mixer.update(dt);
    const pos = hero.group.position;
    if (!hero.alive) {
      if (T < hero.respawnAt) return;
      hero.alive = true; hero.health = maxHealth(); hero.energy = ME.energy; hero.lift = 0; hero.status = {}; hero.shield = 0; hero.empowerUntil = 0;
      pos.set(0, heightAt(0, 0), 0);
      play(hero, "idle"); $("overlay").hidden = true; say("You are back on your feet.");
      return;
    }
    tickBurn(hero, amount => damageHero(amount));
    if (!hero.alive) return;
    if (hero.shield > 0 && T > hero.shieldUntil) hero.shield = 0;
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), stunned = has(hero, "stun");
    let mx = 0, mz = 0;
    if (keys.KeyW && !stunned) { mx += fx; mz += fz; }
    if (keys.KeyS && !stunned) { mx -= fx; mz -= fz; }
    if (keys.KeyD && !stunned) { mx -= fz; mz += fx; }
    if (keys.KeyA && !stunned) { mx += fz; mz -= fx; }
    const length = Math.hypot(mx, mz), edge = CONFIG.mapSize / 2 - 2, speed = ME.speed * (has(hero, "slow") ? 0.5 : 1);
    if (length > 0) {
      pos.x = THREE.MathUtils.clamp(pos.x + mx / length * speed * dt, -edge, edge);
      pos.z = THREE.MathUtils.clamp(pos.z + mz / length * speed * dt, -edge, edge);
      face(hero, mx, mz);
      if (!hero.acting) play(hero, "run");
    } else if (!hero.acting) play(hero, "idle");
    pos.y = heightAt(pos.x, pos.z) + (hero.lift || 0);           // lift lets your own rules raise the hero (a jump)
    hero.energy = Math.min(ME.energy, hero.energy + CONFIG.energyPerSecond * dt);
    if (T - hero.lastHit >= CONFIG.restSeconds) hero.health = Math.min(maxHealth(), hero.health + CONFIG.healthPerSecond * dt);
  }
  function damageHero(amount) {
    if (!hero || !hero.alive) return;
    let hurt = Math.max(1, Math.round(amount - gearBonus("armor")));
    const blocked = Math.min(hero.shield, hurt);                    // a shield soaks up damage first
    hero.shield -= blocked; hurt -= blocked;
    if (hurt === 0) { floatText(hero, "blocked", "#9fd8ff"); return; }
    hero.health = Math.max(0, hero.health - hurt);
    hero.lastHit = T;
    floatText(hero, "-" + hurt, "#ff9a9a");
    emit("hurt", hurt);
    if (hero.health > 0) return;
    hero.alive = false; hero.respawnAt = T + CONFIG.heroRespawnSeconds;
    play(hero, "death", true);
    $("overlay").textContent = "You fell"; $("overlay").hidden = false;
    emit("fall");
  }
  // Gives back how much health was really added: 0 means the hero was already full.
  function healHero(amount) {
    if (!hero || !hero.alive) return 0;
    const before = hero.health;
    hero.health = Math.min(maxHealth(), hero.health + amount);
    floatText(hero, "+" + amount, "#8dff98");
    return hero.health - before;
  }
  function shieldHero(amount, seconds = 8) {
    if (!hero || !hero.alive) return;
    hero.shield += amount; hero.shieldUntil = T + seconds;
    floatText(hero, "+" + amount + " shield", "#9fd8ff");
  }

  // ---- Enemies. Each is always in one state: "idle", "chase", "home" or "dead" ----
  async function spawnEnemy(typeKey, x, z, withBeacon) {
    const type = ENEMY_TYPES[typeKey];
    if (!type) { note(`There is no enemy type called "${typeKey}". The enemy types are: ${Object.keys(ENEMY_TYPES).join(", ")}.`); return say(`There is no enemy type called "${typeKey}"`, 6); }
    try { await loadEnemyType(type); } catch (error) { return say(error.message, 8); }
    const enemy = makeActor(modelOf(type), type.size || 1, type.tint);
    Object.assign(enemy, { typeKey, type, health: type.health, state: "idle", home: new THREE.Vector3(x, heightAt(x, z), z), nextAttack: 0, nextPound: 0, pound: null, diedAt: 0 });
    enemy.group.position.copy(enemy.home);
    enemy.group.userData.enemy = enemy;
    guard(enemy, "enemy", WRONG_ENEMY);
    const hands = handsOf(type.holds);
    for (const hand in hands) hold(enemy, hand, hands[hand]);
    const plate = document.createElement("div");
    plate.className = "nameplate";
    plate.innerHTML = "<div></div><i></i><small></small>";
    plate.firstChild.textContent = type.name;
    enemy.bar = plate.children[1]; enemy.statusLine = plate.lastChild;
    enemy.label = new CSS2DObject(plate);
    enemy.label.position.y = enemy.height / enemy.size + 0.5;
    enemy.group.add(enemy.label);
    if (withBeacon) {
      enemy.beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 70, 12), new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.35, depthWrite: false }));
      enemy.beacon.position.set(x, enemy.home.y + 35, z);
      scene.add(enemy.beacon);
    }
    enemies.push(enemy);
    return enemy;
  }
  function wake(enemy) {
    enemy.state = "chase";
    enemy.nextPound = T + (enemy.type.pound ? enemy.type.pound.every : 0);
    if (enemy.beacon) { enemy.beacon.removeFromParent(); enemy.beacon = null; }
  }
  function damageEnemy(enemy, amount) {
    if (!enemy || enemy.state === "dead") return;
    enemy.health = Math.max(0, enemy.health - amount);
    floatText(enemy, "-" + amount, "#fff4ae");
    if (enemy.state !== "chase") wake(enemy);
    if (enemy.health > 0) return;
    enemy.state = "dead"; enemy.alive = false; enemy.diedAt = T;
    play(enemy, "death", true);
    endPound(enemy, false);
    if (target === enemy) setTarget(null);
    defeated++;
    dropLoot(enemy);
    questProgress(enemy.typeKey);
    drawCorner();
    emit("defeat", enemy);
  }
  function updateEnemy(enemy, dt) {
    enemy.mixer.update(dt);
    const type = enemy.type, pos = enemy.group.position;
    enemy.bar.style.width = (enemy.health / type.health * 100) + "%";
    if (enemy.state === "dead") {
      const deadFor = T - enemy.diedAt;
      if (deadFor > 3) enemy.group.visible = false;
      if (type.respawn && deadFor > type.respawn) {
        enemy.state = "idle"; enemy.alive = true; enemy.health = type.health; enemy.status = {};
        pos.copy(enemy.home); enemy.group.visible = true;
        if (enemy.actions.rise) play(enemy, "rise", true); else play(enemy, "idle");
      }
      return;
    }
    tickBurn(enemy, amount => damageEnemy(enemy, amount));
    if (enemy.state === "dead") return;
    enemy.statusLine.textContent = statusText(enemy);
    const toHero = flat(pos, hero.group.position), pace = has(enemy, "slow") ? 0.5 : 1;
    enemy.label.visible = toHero < 45;
    if (has(enemy, "stun")) { if (!enemy.acting) play(enemy, "idle"); return; }      // stunned: lose your turn
    if (enemy.state === "idle") {
      if (hero.alive && toHero < (type.wakeRange || 12)) wake(enemy);
      else if (!enemy.acting) play(enemy, "idle");
      return;
    }
    if (enemy.state === "chase" && (!hero.alive || (type.leash && flat(pos, enemy.home) > type.leash))) {
      enemy.state = "home";
      endPound(enemy, false);
    }
    if (enemy.state === "home") {
      if (walkToward(enemy, enemy.home, type.speed * pace, dt)) { enemy.state = "idle"; enemy.health = type.health; }
      return;
    }
    if (type.pound) {
      if (enemy.pound) { if (T >= enemy.pound.landsAt) endPound(enemy, true); return; }
      if (T >= enemy.nextPound) { startPound(enemy); return; }
    }
    if (toHero <= (type.attackRange || 2.5)) {
      face(enemy, hero.group.position.x - pos.x, hero.group.position.z - pos.z);
      if (T >= enemy.nextAttack) {
        enemy.nextAttack = T + (type.attackEvery || 2) / pace;
        play(enemy, "attack", true);
        damageHero(type.damage * (has(enemy, "weaken") ? 0.5 : 1));
        for (const name of [].concat(type.inflicts || [])) affect(hero, name, type.seconds || 3, type.burn || 2);   // attacks can burn, slow, stun or weaken
      } else if (!enemy.acting) play(enemy, "idle");
    } else walkToward(enemy, hero.group.position, type.speed * pace, dt);
  }
  // A boss attack with a warning: a red circle appears, then everyone still inside is hit.
  function startPound(enemy) {
    const pound = enemy.type.pound, spot = enemy.group.position.clone();
    const circle = new THREE.Mesh(new THREE.CircleGeometry(pound.radius, 48), new THREE.MeshBasicMaterial({ color: 0xff2222, transparent: true, opacity: 0.35, depthTest: false }));
    circle.rotation.x = -Math.PI / 2;
    circle.position.set(spot.x, spot.y + 0.2, spot.z);
    scene.add(circle);
    enemy.pound = { landsAt: T + pound.warning, spot, circle };
    play(enemy, "warn", true);
    alert("Get out of the red circle!", pound.warning);
  }
  function endPound(enemy, lands) {
    if (!enemy.pound) return;
    const pound = enemy.type.pound;
    if (lands) {
      ringEffect(enemy.pound.spot, pound.radius, 0xff2222);
      if (flat(hero.group.position, enemy.pound.spot) <= pound.radius) damageHero(pound.damage);
    }
    enemy.pound.circle.removeFromParent();
    enemy.pound = null;
    enemy.nextPound = T + pound.every;
  }

  // ---- Targeting ----
  const targetRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 32), new THREE.MeshBasicMaterial({ color: 0xff2222, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthTest: false }));
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.visible = false;
  scene.add(targetRing);
  function setTarget(enemy) {
    target = enemy && enemy.state !== "dead" ? enemy : null;
    targetRing.visible = !!target;
    if (target) targetRing.scale.setScalar(target.size);
  }
  function nextTarget() {
    const near = enemies.filter(e => e.state !== "dead" && flat(e.group.position, hero.group.position) <= 40)
      .sort((a, b) => flat(a.group.position, hero.group.position) - flat(b.group.position, hero.group.position));
    if (near.length) setTarget(near[(near.indexOf(target) + 1) % near.length]); else hint("No enemy nearby");
  }

  // ---- Abilities are built from tags. Each tag adds one piece of behaviour ----
  const TAGS = ["melee", "bolt", "single", "area", "self", "chain", "strike", "heal", "shield", "empower", "cure",
    "burn", "slow", "stun", "weaken", "knockback", "dash", "swap", "execute", "desperate", "opener", "combo", "charge"];
  const OLD_TYPES = { melee: ["melee", "single", "strike"], bolt: ["bolt", "single", "strike"], area: ["area", "strike"], heal: ["self", "heal"] };
  const NEEDS_TARGET = ["single", "melee", "bolt", "chain", "strike", "burn", "slow", "stun", "weaken", "knockback", "dash", "swap"];
  function checkTags(ability, palette, owner) {
    ability.tags = ability.tags || OLD_TYPES[ability.type] || [];
    for (const tag of ability.tags) {
      if (!TAGS.includes(tag)) say(`${ability.name} has a tag the engine does not know: "${tag}"`, 6);
      else if (palette && !palette.includes(tag)) say(`${ability.name} uses "${tag}", which is outside the ${owner} palette`, 6);
    }
  }
  function checkAbilities(cls) {
    for (const ability of cls.abilities) checkTags(ability, cls.palette, cls.name);
    // Abilities that come from items may use any tag: stepping outside the palette is what makes them special.
    for (const item of Object.values(ITEMS)) for (const ability of [].concat(item.grants || [])) checkTags(ability, null, item.name);
  }
  // The hero's abilities are the class's own plus whatever the gear being worn grants.
  function refreshAbilities(announce) {
    const before = hero.abilities;
    before.forEach((ability, index) => { ability.readyAt = hero.cooldowns[index]; });       // a wait survives taking the item off
    const granted = Object.values(hero.gear).flatMap(id => (id && ITEMS[id].grants ? [].concat(ITEMS[id].grants) : []));
    hero.abilities = [...ME.abilities, ...granted];
    hero.cooldowns = hero.abilities.map(ability => ability.readyAt || 0);
    if (announce) {
      for (const ability of hero.abilities) if (!before.includes(ability)) say(`New ability: ${ability.name} (key ${hero.abilities.indexOf(ability) + 1})`, 3);
      for (const ability of before) if (!hero.abilities.includes(ability)) say(`${ability.name} is gone`, 2);
    }
    drawHotbar();
  }
  function useAbility(index) {
    const ability = hero && hero.abilities[index];
    if (!ability || !hero.alive) return;
    if (has(hero, "stun")) return hint("You are stunned");
    if (hero.charging) return hint("Still charging " + hero.charging);
    if (T < hero.cooldowns[index]) return hint(ability.name + " is not ready yet");
    if (hero.energy < (ability.energy || 0)) return hint("Not enough energy");
    const tags = ability.tags, pos = hero.group.position;
    const aimed = !tags.includes("area") && tags.some(tag => NEEDS_TARGET.includes(tag));
    if (aimed) {
      if (!target) return hint("No target. Click an enemy or press Tab.");
      if (flat(pos, target.group.position) > (ability.range || 3)) return hint("Too far away");
      face(hero, target.group.position.x - pos.x, target.group.position.z - pos.z);
    }
    hero.energy -= ability.energy || 0;
    hero.cooldowns[index] = T + (ability.cooldown || 0);
    play(hero, ability.move || "attack", true);
    const aim = aimed ? target : null;
    if (!tags.includes("charge")) return resolve(ability, aim);
    hero.charging = ability.name;                                  // a charged ability goes off after a wait
    let wait = ability.chargeSeconds || 1.5;
    hint("Charging " + ability.name + "...");
    effects.push(dt => {
      wait -= dt;
      if (wait > 0 && hero.alive) return false;
      hero.charging = null;
      if (hero.alive) resolve(ability, aim);
      return true;
    });
  }
  function resolve(ability, aim) {
    const tags = ability.tags, pos = hero.group.position, amount = ability.amount || 0, reach = ability.range || 3;
    // what happens to the hero
    if (tags.includes("heal")) healHero(ability.heal ?? amount);
    if (tags.includes("shield")) shieldHero(ability.shield ?? amount, ability.seconds ?? 8);
    if (tags.includes("empower")) { hero.empowerUntil = T + (ability.seconds ?? 6); floatText(hero, "empowered", "#ffd27a"); }
    if (tags.includes("cure")) { hero.status = {}; floatText(hero, "cured", "#8dff98"); }
    // what happens to enemies
    if (tags.includes("area")) {
      ringEffect(pos, reach, ability.color);
      for (const enemy of [...enemies]) if (enemy.state !== "dead" && flat(pos, enemy.group.position) <= reach) hit(enemy, ability, 1);
    } else if (aim && aim.state !== "dead") {
      if (tags.includes("swap")) {                                 // trade places with the target
        const a = pos, b = aim.group.position, ax = a.x, az = a.z;
        ringEffect(a, 2, ability.color); ringEffect(b, 2, ability.color);
        a.x = b.x; a.z = b.z; b.x = ax; b.z = az; b.y = heightAt(b.x, b.z);
      }
      if (tags.includes("dash")) slide(hero, aim.group.position, flat(pos, aim.group.position) - 2);
      const jumps = tags.includes("chain") ? (ability.chain ?? 2) : 0;
      if (tags.includes("bolt")) launch(hero, aim, ability, 1, jumps, [aim]);
      else { hit(aim, ability, 1); if (jumps) chainOn(aim, ability, 0.5, jumps, [aim]); }
    }
    emit("ability", ability, aim);
  }
  // One enemy takes one ability: damage first, then any status effects, then a push.
  function hit(enemy, ability, scale) {
    if (enemy.state === "dead") return;
    const tags = ability.tags, amount = ability.amount || 0, seconds = ability.seconds ?? 3;
    if (tags.includes("strike")) {
      let damage = (ability.damage ?? amount) + gearBonus("damage");
      const bonus = ability.bonus ?? Math.round(amount / 2);
      if (tags.includes("execute") && enemy.health < enemy.type.health * 0.3) damage += bonus;       // target nearly beaten
      if (tags.includes("desperate") && hero.health < maxHealth() / 2) damage += bonus;              // hero badly hurt
      if (tags.includes("opener") && enemy.health >= enemy.type.health) damage += bonus;             // target untouched
      if (tags.includes("combo") && statusText(enemy)) damage += bonus;                              // target already has a status effect
      if (T < hero.empowerUntil) damage *= 1.5;
      if (has(hero, "weaken")) damage *= 0.5;
      damageEnemy(enemy, Math.max(1, Math.round(damage * scale)));
    }
    if (enemy.state === "dead") return;
    if (tags.includes("burn")) affect(enemy, "burn", seconds, ability.burn ?? Math.max(1, Math.round(amount / 4)));
    if (tags.includes("slow")) affect(enemy, "slow", seconds);
    if (tags.includes("weaken")) affect(enemy, "weaken", seconds);
    if (tags.includes("stun")) affect(enemy, "stun", ability.stun ?? 2);
    if (tags.includes("knockback")) slide(enemy, hero.group.position, -(ability.push ?? 5));
    if (enemy.state === "idle") wake(enemy);
  }
  // A ball flies from one character to an enemy, hits, and may jump on to others.
  function launch(from, enemy, ability, scale, jumps, seen) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.25 * Math.sqrt(scale), 12, 8), new THREE.MeshBasicMaterial({ color: ability.color || 0xffffff }));
    ball.position.copy(from.group.position); ball.position.y += from.height * 0.6;
    scene.add(ball);
    effects.push(dt => {
      const aim = enemy.group.position.clone(); aim.y += enemy.height / 2;
      const gap = aim.sub(ball.position), step = 30 * dt;
      if (enemy.state !== "dead" && gap.length() > step) { ball.position.addScaledVector(gap.normalize(), step); return false; }
      ball.removeFromParent();
      hit(enemy, ability, scale);
      if (jumps) chainOn(enemy, ability, scale * 0.5, jumps, seen);
      return true;
    });
  }
  function chainOn(from, ability, scale, jumps, seen) {            // jump to the nearest enemy not hit yet, at half strength
    const next = enemies.filter(e => e.state !== "dead" && !seen.includes(e) && flat(e.group.position, from.group.position) <= 8)
      .sort((a, b) => flat(a.group.position, from.group.position) - flat(b.group.position, from.group.position))[0];
    if (next) { seen.push(next); launch(from, next, ability, scale, jumps - 1, seen); }
  }
  // Slide a character toward a place (or away from it, with a negative distance). Used for dash and knockback.
  function slide(actor, toward, distance) {
    const pos = actor.group.position, dx = toward.x - pos.x, dz = toward.z - pos.z, gap = Math.hypot(dx, dz) || 1;
    const way = Math.sign(distance), edge = CONFIG.mapSize / 2 - 2;
    let left = Math.abs(distance);
    effects.push(dt => {
      const step = Math.min(left, 40 * dt); left -= step;
      pos.x = THREE.MathUtils.clamp(pos.x + dx / gap * step * way, -edge, edge);
      pos.z = THREE.MathUtils.clamp(pos.z + dz / gap * step * way, -edge, edge);
      if (actor !== hero) pos.y = heightAt(pos.x, pos.z);
      return left <= 0 || actor.alive === false;
    });
  }

  // ---- Small visual effects ----
  function ringEffect(where, radius, color = 0xffffff) {
    const at = place(where);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, depthTest: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(at.x, at.y + 0.2, at.z);
    scene.add(ring);
    let age = 0;
    effects.push(dt => {
      age += dt * 2; ring.scale.setScalar(Math.max(0.01, age * radius)); ring.material.opacity = 1 - age;
      if (age < 1) return false;
      ring.removeFromParent(); return true;
    });
  }
  function floatText(where, text, color = "#ffffff") {
    const at = place(where), div = document.createElement("div");
    div.className = "float"; div.textContent = text;
    div.style.color = typeof color === "number" ? "#" + color.toString(16).padStart(6, "0") : color;   // 0xffdf63 and "#ffdf63" both work
    const label = new CSS2DObject(div);
    label.position.set(at.x, at.y + (where.height || 2), at.z);
    scene.add(label);
    let age = 0;
    effects.push(dt => {
      age += dt; label.position.y += dt * 1.4; div.style.opacity = 1 - age;
      if (age < 1) return false;
      label.removeFromParent(); return true;
    });
  }
  // Put any prop on the ground by name. Resolves to the object so your rules can move or remove it.
  async function addProp(name, x, z, scale = 1) {
    try { await load(name, propUrl(name)); } catch (error) { say(error.message, 8); return null; }
    const prop = loaded[name].scene.clone(true);
    prop.scale.setScalar(scale);
    prop.position.set(x, heightAt(x, z), z);
    scene.add(prop);
    return prop;
  }

  // ---- Loot, bag and gear ----
  const drops = [];                                       // chests lying in the world
  function randomItem() {                                // rarer items come up less often
    const pool = Object.keys(ITEMS).filter(key => !ITEMS[key].bossOnly);
    const weights = pool.map(key => ITEMS[key].weight ?? RARITY[rarityOf(ITEMS[key])].weight);
    let roll = Math.random() * weights.reduce((sum, weight) => sum + weight, 0);
    for (let i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll < 0) return pool[i]; }
    return pool[pool.length - 1];
  }
  function dropLoot(enemy) {
    if (!hasItems) return;
    let id = enemy.type.drops;
    if (!id && !gotFirstDrop) { id = CONFIG.firstDrop || Object.keys(ITEMS).find(key => !ITEMS[key].bossOnly); gotFirstDrop = true; }
    else if (!id && Math.random() < CONFIG.lootChance) id = randomItem();
    if (!id || !ITEMS[id] || !loaded.chest) return;
    const legendary = rarityOf(ITEMS[id]) === "legendary";
    const at = enemy.group.position, chest = (legendary && loaded.chest_gold ? loaded.chest_gold : loaded.chest).scene.clone(true);
    chest.scale.setScalar(0.6);
    chest.position.set(at.x + 1.2, heightAt(at.x + 1.2, at.z), at.z);
    if (legendary) {                                      // a beam of light marks a legendary drop
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 40, 12), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.4, depthWrite: false }));
      beam.position.y = 20;
      chest.add(beam);
      alert("A legendary item dropped!", 2.5);
    }
    scene.add(chest);
    const drop = { id, chest, legendary };
    drops.push(drop);
    const gone = () => { chest.removeFromParent(); drops.splice(drops.indexOf(drop), 1); return true; };
    let age = 0, nextNag = 0;
    effects.push(dt => {
      age += dt; chest.rotation.y = age * 1.2;
      if (age > 60) return gone();
      if (!hero.alive || flat(hero.group.position, chest.position) > 2) return false;
      if (hero.bag.length >= CONFIG.bagSize) { if (T > nextNag) { hint("Your bag is full. Open it and press ✕ to throw something away."); nextNag = T + 2; } return false; }
      gone(); giveItem(id); return true;
    });
  }
  function giveItem(id) {                                // gives true if the item went into the bag, false if it could not
    if (!hero || !ITEMS[id]) { note(`There is no item called "${id}". The items are: ${Object.keys(ITEMS).join(", ")}.`); say(`There is no item called "${id}"`, 6); return false; }
    if (hero.bag.length >= CONFIG.bagSize) { say("Your bag is full"); return false; }
    hero.bag.push(id);
    say("Looted: " + ITEMS[id].name + (rarityOf(ITEMS[id]) === "common" ? "" : " (" + rarityOf(ITEMS[id]) + ")") + ". Press I to open your bag.", 3);
    drawBag();
    emit("loot", id);
    return true;
  }
  function discard(bagIndex) {                           // the player throws an item away for good
    const id = hero.bag[bagIndex];
    if (!id) return;
    hero.bag.splice(bagIndex, 1);
    say("Threw away: " + ITEMS[id].name, 2);
    drawBag();
    emit("discard", id);
  }
  function removeItem(id) {                              // for rules: quietly take one of an item out of the bag
    const index = hero ? hero.bag.indexOf(id) : -1;
    if (index < 0) return false;
    hero.bag.splice(index, 1);
    drawBag();
    return true;
  }
  function equip(bagIndex) {
    const id = hero.bag[bagIndex], slot = ITEMS[id].slot, old = hero.gear[slot];
    hero.gear[slot] = id;
    if (old) hero.bag[bagIndex] = old; else hero.bag.splice(bagIndex, 1);
    gearChanged(slot);
    if (old) emit("unequip", old, slot);
    emit("equip", id, slot);
  }
  function unequip(slot) {
    if (!hero.gear[slot]) return;
    if (hero.bag.length >= CONFIG.bagSize) return say("Your bag is full");
    const id = hero.gear[slot];
    hero.bag.push(id); hero.gear[slot] = null;
    gearChanged(slot);
    emit("unequip", id, slot);
  }
  function gearChanged(slot) {
    dressSlot(slot);
    hero.health = Math.min(hero.health, maxHealth());
    refreshAbilities(true);
    drawBag();
  }
  // Show what is worn in one slot. With no item there, the class's own starting gear comes back.
  function dressSlot(slot) {
    const item = ITEMS[hero.gear[slot]], words = item ? [].concat(item.show || []) : [];
    for (const part of hero.parts) {
      if (part.slot !== slot) continue;
      part.base = part.base || part.mesh.material;
      part.mesh.visible = item ? words.some(word => part.mesh.name.includes(word)) : (ME.wears || []).includes(part.mesh.name);
      part.mesh.material = item && item.tint && part.mesh.visible ? tinted(part.base, item.tint) : part.base;
    }
    if (HAND_OF_SLOT[slot]) hold(hero, HAND_OF_SLOT[slot], item && item.hold, item && item.tint);
  }
  function describe(item) {
    const bonuses = ["damage", "health", "armor"].filter(stat => item[stat]).map(stat => "+" + item[stat] + " " + stat);
    if (item.grants) bonuses.push("grants " + [].concat(item.grants).map(ability => ability.name).join(" and "));
    return bonuses.join(", ");
  }
  function itemTip(item) {                               // an item's tooltip: its bonuses, then each ability it grants
    const bonuses = ["damage", "health", "armor"].filter(stat => item[stat]).map(stat => "+" + item[stat] + " " + stat).join(", ");
    const parts = [tipLine("tipName", item.name, RARITY[rarityOf(item)].color), tipLine("tipFacts", [rarityOf(item), SLOT_NAMES[item.slot], bonuses].filter(Boolean).join(" · "))];
    const worn = ITEMS[hero.gear[item.slot]];             // damage is shown as it will be with this item on
    const gear = gearBonus("damage") - (worn ? worn.damage || 0 : 0) + (item.damage || 0);
    for (const ability of [].concat(item.grants || [])) { const lines = abilityTip(ability, "", gear); lines[0].textContent = "Grants " + ability.name; lines[0].style.marginTop = "8px"; parts.push(...lines); }
    return parts;
  }
  function drawBag() {
    $("bagButton").hidden = !hasItems;
    if (!hero) return;
    $("gearBox").innerHTML = ""; $("bagBox").innerHTML = "";
    for (const slot in SLOT_NAMES) {
      const item = ITEMS[hero.gear[slot]], button = document.createElement("button");
      button.textContent = SLOT_NAMES[slot] + ": " + (item ? item.name + " (" + describe(item) + ")" : "nothing extra");
      button.style.color = RARITY[rarityOf(item)].color;
      button.onclick = () => unequip(slot);
      if (item && item.grants) addTip(button, () => itemTip(item));
      $("gearBox").append(button);
    }
    hero.bag.forEach((id, index) => {
      const button = document.createElement("button");
      button.textContent = ITEMS[id].name + " (" + describe(ITEMS[id]) + ")";
      button.style.color = RARITY[rarityOf(ITEMS[id])].color;
      button.onclick = () => equip(index);
      if (ITEMS[id].grants) addTip(button, () => itemTip(ITEMS[id]));
      // The ✕ button throws the item away. It asks "Sure?" first, so one slip does not lose an item.
      const cross = document.createElement("button");
      cross.className = "discard"; cross.textContent = "✕"; cross.title = "Throw away " + ITEMS[id].name;
      cross.onclick = () => {
        if (cross.classList.contains("sure")) return discard(index);
        cross.classList.add("sure"); cross.textContent = "Sure?";
        setTimeout(() => { cross.classList.remove("sure"); cross.textContent = "✕"; }, 3000);
      };
      const row = document.createElement("div");
      row.className = "bagRow";
      row.append(button, cross);
      $("bagBox").append(row);
    });
    tidyTip();
    $("stats").textContent = `Damage +${gearBonus("damage")} · Max health ${maxHealth()} · Armor ${gearBonus("armor")} · Bag ${hero.bag.length}/${CONFIG.bagSize}`;
  }
  function toggleBag() { if (hasItems) { $("bag").hidden = !$("bag").hidden; hideTip(); } }

  // ---- Quests ----
  function questProgress(typeKey) {
    const quest = QUESTS[questIndex];
    if (!quest || quest.kill !== typeKey) return;
    if (++questCount < quest.count) return;
    if (quest.spawn) spawnEnemy(quest.spawn[0], quest.spawn[1], quest.spawn[2], true);
    say("Quest complete: " + quest.title + ". " + (quest.message || ""), 6);
    for (const id of [].concat(quest.reward || [])) giveItem(id);          // a reward goes straight into the bag
    questIndex++; questCount = 0;
    emit("quest", quest);
  }
  function drawCorner() {
    if (cornerIsMine) return;
    const quest = QUESTS[questIndex];
    $("corner").textContent = quest ? `Quest: ${quest.title}  ${questCount} / ${quest.count}` : QUESTS.length ? "All quests complete!" : "Defeated: " + defeated;
  }
  function corner(text) { cornerIsMine = true; $("corner").textContent = text; }      // your rules can take over the corner text

  // ---- Messages take turns. say() waits its turn, alert() shows right now, hint() is a small second line ----
  const waiting = [];
  let showing = null, hintUntil = 0;
  function show(message) { showing = message; message.until = T + message.seconds; $("message").textContent = message.text; }
  function say(text, seconds = 1.5) {
    text = String(text);
    if ((showing && showing.text === text) || waiting.some(message => message.text === text)) return;
    waiting.push({ text, seconds });
    if (waiting.length > 5) waiting.shift();
  }
  function alert(text, seconds = 2) {
    if (showing && showing.until - T > 0.5) waiting.unshift({ text: showing.text, seconds: showing.until - T });   // the interrupted message comes back after
    show({ text: String(text), seconds });
  }
  function hint(text) { $("note").textContent = String(text); hintUntil = T + 1.4; }
  function updateMessages() {
    if (showing && T >= showing.until) { showing = null; $("message").textContent = ""; }
    if (!showing && waiting.length) show(waiting.shift());
    if (hintUntil && T >= hintUntil) { hintUntil = 0; $("note").textContent = ""; }
  }
  // ---- Tooltips: what an ability does, worked out from its tags and numbers ----
  // Returns { lines, facts }. The numbers come from the same places the fight code reads them.
  function explain(ability, gear = gearBonus("damage")) {
    const tags = ability.tags || [], is = tag => tags.includes(tag), amount = ability.amount || 0, lines = [];
    const seconds = ability.seconds ?? 3, bonus = ability.bonus ?? Math.round(amount / 2);
    const area = is("area"), aimed = !area && tags.some(tag => NEEDS_TARGET.includes(tag)), reaches = area || aimed;
    if (is("charge")) lines.push(`Takes ${ability.chargeSeconds || 1.5} seconds to go off.`);
    if (area) lines.push("Reaches every enemy in range of you.");
    else if (is("bolt")) lines.push("Throws a bolt at your target.");
    if (aimed && is("swap")) lines.push("You trade places with your target.");
    if (aimed && is("dash")) lines.push("You leap to your target.");
    if (reaches && is("strike")) {
      const base = ability.damage ?? amount;
      lines.push(`Deals ${base + gear} damage` + (gear ? ` (${base} + ${gear} from your gear).` : "."));
      if (is("execute")) lines.push(`+${bonus} if the target is under 30% health.`);
      if (is("desperate")) lines.push(`+${bonus} if you are under half health.`);
      if (is("opener")) lines.push(`+${bonus} if the target is at full health.`);
      if (is("combo")) lines.push(`+${bonus} if the target already has a status effect.`);
    }
    if (aimed && is("chain")) { const jumps = ability.chain ?? 2; lines.push(`Jumps on to ${jumps} more ${jumps === 1 ? "enemy" : "enemies"}, each hit half as strong as the last.`); }
    if (reaches && is("burn")) lines.push(`Burns for ${ability.burn ?? Math.max(1, Math.round(amount / 4))} damage a second, for ${seconds} seconds.`);
    if (reaches && is("slow")) lines.push(`Slows to half speed for ${seconds} seconds.`);
    if (reaches && is("weaken")) lines.push(`Weakens to half damage for ${seconds} seconds.`);
    if (reaches && is("stun")) lines.push(`Stuns for ${ability.stun ?? 2} seconds.`);
    if (reaches && is("knockback")) lines.push("Pushes the enemy away from you.");
    if (is("heal")) lines.push(`Heals you for ${ability.heal ?? amount}.`);
    if (is("shield")) lines.push(`Shields you from ${ability.shield ?? amount} damage for ${ability.seconds ?? 8} seconds.`);
    if (is("empower")) lines.push(`You deal 50% more damage for ${ability.seconds ?? 6} seconds.`);
    if (is("cure")) lines.push("Clears the status effects on you.");
    if (!lines.length) lines.push("A custom ability: your own rules decide what it does.");
    const facts = [];
    if (aimed) facts.push("Needs a target");
    if (reaches) facts.push("Range " + (ability.range || 3));
    if (ability.cooldown) facts.push(`Cooldown ${ability.cooldown}s`);
    facts.push(ability.energy ? ability.energy + " energy" : "Free");
    return { lines, facts: facts.join(" · ") };
  }
  function tipLine(kind, text, color) {
    const div = document.createElement("div");
    div.className = kind; div.textContent = text; if (color) div.style.color = color;
    return div;
  }
  function abilityTip(ability, from, gear) {             // the lines of one ability's tooltip
    const { lines, facts } = explain(ability, gear), parts = [tipLine("tipName", ability.name)];
    if (from) parts.push(tipLine("tipFrom", "From " + from));
    if (ability.about) parts.push(tipLine("tipAbout", ability.about));
    for (const line of lines) parts.push(tipLine("", line));
    parts.push(tipLine("tipFacts", facts));
    if (ability.tags && ability.tags.length) parts.push(tipLine("tipTags", "Tags: " + ability.tags.join(" + ")));
    return parts;
  }
  // Show a tooltip above something while the mouse is over it. build() makes the lines when it opens, so numbers are current.
  let tipOwner = null;
  function addTip(element, build) {
    element.addEventListener("mouseenter", () => {
      const tip = $("tip");
      tip.replaceChildren(...build()); tip.hidden = false; tipOwner = element;
      const box = element.getBoundingClientRect();
      tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, box.left + box.width / 2 - tip.offsetWidth / 2)) + "px";
      tip.style.bottom = innerHeight - box.top + 8 + "px";
    });
    element.addEventListener("mouseleave", () => { if (tipOwner === element) hideTip(); });
  }
  function hideTip() { $("tip").hidden = true; tipOwner = null; }
  function tidyTip() { if (tipOwner && !tipOwner.isConnected) hideTip(); }   // its button was redrawn away
  function grantedBy(ability) {                          // the name of the worn item an ability comes from, if any
    const id = Object.values(hero.gear).find(id => id && [].concat(ITEMS[id].grants || []).includes(ability));
    return id ? ITEMS[id].name : "";
  }
  function drawHotbar() {
    $("hotbar").innerHTML = "";
    hero.abilities.forEach((ability, index) => {
      const button = document.createElement("button");
      button.className = "ability" + (ME.abilities.includes(ability) ? "" : " granted");     // gold edge = comes from an item
      button.innerHTML = `<b>${index + 1}</b> <span></span><small>${ability.energy ? ability.energy + " energy" : "free"}</small><i></i>`;
      button.children[1].textContent = ability.name;
      button.onclick = () => { useAbility(hero.abilities.indexOf(ability)); button.blur(); };
      ability.cover = button.lastChild;
      addTip(button, () => abilityTip(ability, grantedBy(ability)));
      $("hotbar").append(button);
    });
    tidyTip();
  }
  function buildHud() {
    $("heroName").textContent = ME.name;
    drawHotbar();
    $("bagButton").onclick = () => { toggleBag(); $("bagButton").blur(); };
    drawBag(); drawCorner();
  }
  function setBar(name, value, max) { $(name + "Bar").style.width = (value / max * 100) + "%"; $(name + "Text").textContent = Math.ceil(value) + " / " + max; }
  function updateHud() {
    setBar("health", hero.health, maxHealth());
    setBar("energy", hero.energy, ME.energy);
    $("targetFrame").hidden = !target;
    if (target) {
      $("targetName").textContent = target.type.name;
      setBar("target", target.health, target.type.health);
      const at = target.group.position;
      targetRing.position.set(at.x, at.y + 0.15, at.z);
    }
    hero.abilities.forEach((ability, index) => { ability.cover.style.height = Math.max(0, (hero.cooldowns[index] - T) / (ability.cooldown || 1) * 100) + "%"; });
    $("heroStatus").textContent = [hero.shield > 0 && "Shield " + Math.ceil(hero.shield), T < hero.empowerUntil && "empowered", hero.charging && "charging", statusText(hero)].filter(Boolean).join(" · ");
    updateMessages();
  }

  // ---- Camera: it circles the hero ----
  function updateCamera() {
    const pos = hero.group.position, reach = Math.cos(camPitch) * camDistance;
    camera.position.set(pos.x + Math.sin(camYaw) * reach, pos.y + 1.5 + Math.sin(camPitch) * camDistance, pos.z + Math.cos(camYaw) * reach);
    camera.position.y = Math.max(camera.position.y, heightAt(camera.position.x, camera.position.z) + 0.6);
    camera.lookAt(pos.x, pos.y + 1.5, pos.z);
  }

  // ---- Mouse and keyboard ----
  const canvas = renderer.domElement, raycaster = new THREE.Raycaster();
  let drag = null;
  canvas.addEventListener("pointerdown", event => { drag = { x: event.clientX, y: event.clientY, moved: false }; canvas.setPointerCapture(event.pointerId); });
  canvas.addEventListener("pointermove", event => {
    if (!drag) return;
    if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) >= 5) drag.moved = true;
    if (!drag.moved) return;
    camYaw -= event.movementX * 0.008;
    camPitch = THREE.MathUtils.clamp(camPitch + event.movementY * 0.008 * (CONFIG.invertCameraY ? -1 : 1), 0.1, 1.3);
  });
  canvas.addEventListener("pointerup", event => {
    const wasClick = drag && !drag.moved && event.button === 0;
    drag = null;
    if (!wasClick || !hero) return;
    raycaster.setFromCamera(new THREE.Vector2(event.clientX / innerWidth * 2 - 1, -(event.clientY / innerHeight) * 2 + 1), camera);
    let part = raycaster.intersectObjects(enemies.filter(e => e.state !== "dead").map(e => e.group), true)[0]?.object;
    while (part && !part.userData.enemy) part = part.parent;
    if (part) setTarget(part.userData.enemy);
  });
  canvas.addEventListener("wheel", event => { event.preventDefault(); camDistance = THREE.MathUtils.clamp(camDistance + event.deltaY * 0.012, 5, 20); }, { passive: false });
  document.addEventListener("contextmenu", event => event.preventDefault());
  addEventListener("keydown", event => {
    if (["Tab", "Space"].includes(event.code) || event.code.startsWith("Arrow")) event.preventDefault();
    keys[event.code] = true;
    if (!hero || event.repeat) return;
    if (event.code === "Tab") nextTarget();
    if (event.code === "KeyI" || event.code === "KeyB") toggleBag();
    if (event.code === "Escape") { if (!$("bag").hidden) toggleBag(); else setTarget(null); }
    if (event.code.startsWith("Digit")) useAbility(Number(event.code.slice(5)) - 1);
    emit("key", event.code);
  });
  addEventListener("keyup", event => { keys[event.code] = false; });
  addEventListener("blur", () => { for (const code in keys) keys[code] = false; });

  // ---- The game loop ----
  let lastFrame = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    if (hero) {
      T += dt;
      updateHero(dt);
      for (const enemy of [...enemies]) updateEnemy(enemy, dt);
      for (let i = effects.length - 1; i >= 0; i--) if (effects[i](dt)) effects.splice(i, 1);
      emit("update", dt);
      updateCamera();
      updateHud();
    }
    renderer.render(scene, camera);
    labels.render(scene, camera);
  }
  requestAnimationFrame(frame);

  // ---- Start: pick a class, load what this game uses, then begin ----
  async function begin(key) {
    ME = CLASSES[key];
    $("overlay").textContent = "Loading the world...";
    try {
      const props = Object.values(ITEMS).map(item => item.hold).filter(Boolean);
      if (hasItems) props.push("chest");
      if (Object.values(ITEMS).some(item => rarityOf(item) === "legendary")) props.push("chest_gold");
      await Promise.all([load(ME.file, characterUrl(ME.file)), ...Object.values(ENEMY_TYPES).map(loadEnemyType), ...props.map(name => load(name, propUrl(name)))]);
      checkAbilities(ME);
      makeHero();
      await Promise.all(SPAWNS.map(spawn => spawnEnemy(spawn[0], spawn[1], spawn[2], false)));
      buildHud();
      $("overlay").hidden = true;
      emit("start", api);
    } catch (error) { console.error(error); $("overlay").textContent = error.message; }
  }
  const classKeys = Object.keys(CLASSES);
  if (classKeys.length === 0) $("overlay").textContent = "This game needs at least one class in CLASSES.";
  else if (classKeys.length === 1) begin(classKeys[0]);
  else {
    $("overlay").innerHTML = "<div>Choose your class<br><br></div>";
    for (const key of classKeys) {
      const button = document.createElement("button");
      button.className = "ability pick";
      button.innerHTML = "<b></b><small></small>";
      button.firstChild.textContent = CLASSES[key].name; button.lastChild.textContent = CLASSES[key].about || "";
      button.onclick = () => begin(key);
      $("overlay").firstChild.append(button);
    }
  }

  // ---- What your own rules can use ----
  const api = {
    VERSION, THREE, scene, camera, enemies, CONFIG, CLASSES, ENEMY_TYPES, ITEMS, QUESTS,
    on(name, rule) {
      if (!EVENTS.includes(name)) note(`There is no "${name}" event, so that rule will never run. ` + (WRONG_EVENTS[name] ? `Use ${WRONG_EVENTS[name]}.` : "The events are: " + EVENTS.join(", ") + "."));
      (listeners[name] = listeners[name] || []).push(rule); return api;
    },
    get hero() { return hero; }, get me() { return ME; }, get target() { return target; }, get time() { return T; },
    get defeated() { return defeated; }, get quest() { return [questIndex, questCount]; }, get keys() { return keys; },
    get abilities() { return hero ? hero.abilities : []; }, get drops() { return drops; }, randomItem,
    get fixes() { return fixes; },
    get messages() { return [showing && showing.text, ...waiting.map(message => message.text)].filter(Boolean); },
    say, alert, hint, corner, heightAt, distance: (a, b) => flat(place(a), place(b)),
    spawnEnemy: (typeKey, x, z) => spawnEnemy(typeKey, x, z, false), damageEnemy, damageHero, healHero, shieldHero, affect, has, giveItem, removeItem, discard, equip, unequip, useAbility, setTarget,
    addProp, remove: thing => thing && (thing.group || thing).removeFromParent(), ring: ringEffect, floatText,
    playMove: (move, once = true) => hero && play(hero, move, once),
  };
  guard(api, "game", WRONG_GAME);
  checkLists();
  return api;
}
