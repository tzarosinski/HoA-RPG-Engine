# HoA RPG Engine

A small 3D adventure engine for Hour of AI activities in CodeCombat AI HackStack.

The engine draws the world and runs the fights. Your game is one short file that lists the classes, enemies, items and quests, plus any rules you add. That file is small enough for an AI helper to rewrite as often as you like.

## What is in this repository

| File | What it is |
|---|---|
| `rpg-engine.js` | The engine. It is loaded from the web. You never paste it anywhere. |
| `index.html` | The starter game. This is the file you copy, change and share. |

## Quick start

1. Open `index.html` in this repository and copy all of it.
2. Start a new project in AI HackStack. Send this as the first message, followed by the file:

   ```
   Here is a complete index.html. Save it exactly as written.
   Do not change, shorten, summarise or improve anything.
   ```

3. Click the preview once, pick a class, and play.

### Controls

| Action | Control |
|---|---|
| Move | W, A, S, D |
| Look around | Drag the mouse |
| Zoom | Mouse wheel |
| Target an enemy | Click it, or press Tab |
| Use an ability | Number keys |
| Jump | Space |
| Open the bag | I |

## The engine address

The starter game already contains this line. It only needs changing if you host your own copy of the engine.

```js
import { startGame } from "https://cdn.jsdelivr.net/gh/tzarosinski/HoA-RPG-Engine@v1.0/rpg-engine.js";
```

`@v1.0` pins the version, so games built on it keep working when a newer engine is released.

## What students change

### Lists

Each list is plain data. Every name a list can use is in the manual inside `index.html`.

| List | What it controls |
|---|---|
| `CONFIG` | The world: its name, hills, trees, colours, how often loot drops |
| `CLASSES` | The classes a player can pick: health, energy, speed, look, abilities |
| `ENEMY_TYPES` | Kinds of enemy: size, health, damage, what they hold, boss attacks |
| `SPAWNS` | Where enemies start |
| `ITEMS` | Gear and its bonuses |
| `QUESTS` | Goals, in order, and what each one triggers |

### Rules

Rules go below the lists. A rule tells the engine what to do when something happens.

```js
game.on("defeat", enemy => {
  game.say("You beat a " + enemy.type.name + "!");
});
```

| Event | When it happens | What the rule is given |
|---|---|---|
| `"start"` | The game begins | nothing |
| `"update"` | Every frame | seconds since the last frame |
| `"key"` | A key is pressed | the key's code, such as `"Space"` |
| `"defeat"` | An enemy is beaten | the enemy |
| `"hurt"` | The hero takes damage | the amount |
| `"fall"` | The hero falls | nothing |
| `"loot"` | An item is picked up | the item's id |
| `"quest"` | A quest is completed | the quest |
| `"ability"` | An ability is used | the ability and its target |

Tools a rule can use:

| Tool | What it does |
|---|---|
| `game.hero` | The hero: `.health`, `.energy`, `.lift`, `.alive`, `.group.position` |
| `game.enemies`, `game.target` | Every enemy, and the one currently targeted |
| `game.time`, `game.defeated` | Seconds played, and enemies beaten |
| `game.say(text, seconds)` | Show a message |
| `game.corner(text)` | Replace the text in the top-right corner |
| `game.spawnEnemy(type, x, z)` | Add an enemy |
| `game.damageEnemy(enemy, amount)` | Hurt an enemy |
| `game.damageHero(amount)`, `game.healHero(amount)` | Hurt or heal the hero |
| `game.giveItem(id)` | Put an item in the bag |
| `game.addProp(name, x, z, scale)` | Place a prop, such as `"coin"` or `"chest"` |
| `game.remove(thing)` | Take a prop or enemy out of the world |
| `game.distance(a, b)`, `game.heightAt(x, z)` | Measure distance, and find the ground height |
| `game.ring(place, radius, color)`, `game.floatText(place, text, color)` | Small visual effects |
| `game.playMove(move)` | Play one of the hero's animations |

## Prompts that work

Change a list:

```
Add a fifth class called Ranger that uses the Rogue file, wears 1H_Crossbow, and has a long-range bolt ability. Change nothing else.
```

```
Add a tougher enemy type called Bone Captain that uses the Skeleton_Warrior model and holds Skeleton_Axe. Put two on the map. Change nothing else.
```

Add a rule:

```
Add a rule: every third enemy I defeat heals me by 20 and shows a message. Change nothing else.
```

```
Add a rule: when an enemy is defeated, drop a coin where it fell. Walking over the coin adds 1 to a coin count shown in the corner. Change nothing else.
```

```
Add a healing potion on the Q key that heals 30 and can be used once every 20 seconds. Change nothing else.
```

## If something goes wrong

| What you see | Likely cause | What to do |
|---|---|---|
| A blank screen | The engine address is wrong | Open the address in a browser. You should see code. |
| "... did not load" | A name in a list is misspelt | Compare it with the manual inside `index.html`. |
| "Your ... rule has a mistake" | A rule has an error. The game keeps running. | Copy the message to the AI and ask it to fix that rule. |

## What the engine cannot do from the game file

The AI helper cannot see or change the engine. A new kind of ability beyond melee, bolt, area and heal, or a change to how enemies think, needs a new engine version.

## Credits and licenses

- Engine code: MIT. See `LICENSE`.
- [three.js](https://threejs.org) 0.187.0: MIT.
- Characters, items and props: the [KayKit](https://kaylousberg.itch.io/kaykit-adventurers) Adventurers, Skeletons and Dungeon Remastered packs by Kay Lousberg, released as CC0.

## Versions

- **v1.0**: class picker, four classes, enemies that chase, leash and respawn, loot chests, bag and visible gear, quests, a boss attack with a warning circle, and the rules API.
