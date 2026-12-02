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
   Do not change, shorten, summarise or improve anything. Produce the file as a playable output.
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
| See what an ability does | Hover over it |
| Throw an item away | ✕ beside it in the bag, then click again on "Sure?" |

## The engine address

The starter game already contains this line. It only needs changing if you host your own copy of the engine.

```js
import { startGame } from "https://cdn.jsdelivr.net/gh/tzarosinski/HoA-RPG-Engine@v1.5/rpg-engine.js";
```

`@v1.5` pins the version. Games built on an earlier version keep working unchanged, and they can move to `v1.5` by changing only this line.

## Students just ask for a feature

Students do not need to know the engine to prompt well. Two things do that work for them.

**The file tells the AI where things go.** The comment at the top of `index.html` is written to the AI helper, which re-reads it on every change. It says to look for a setting in a list first, then to write a rule, and otherwise to build the feature as its own block under `MY OWN FEATURES`, and never to invent an engine name.

**Wrong guesses show up on screen.** The AI cannot see the engine, so it sometimes guesses a name that does not exist. The game lists each one in a "Something needs fixing" box, with the right name where it knows it and a button that copies the list. The student pastes that to the AI.

| What the AI guessed | What the box says |
|---|---|
| `game.on("death", ...)` | There is no "death" event, so that rule will never run. Use "defeat" (an enemy) or "fall" (the hero). |
| `game.hero.inventory` | game.hero.inventory is not an engine name. Use game.hero.bag. |
| `hp: 60` on an enemy type | "hp" is not a setting for an enemy type (bones). Use health. |
| A mistake in a rule or in the page's own code | The error message |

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
| `QUESTS` | Goals, in order, and what each one triggers. A quest is "defeat `count` of `kill`", and can carry a `reward` (an item id). |

### Abilities are built from tags

An ability is a short list of tags plus a few numbers. Each tag adds one piece of behaviour, and most abilities use two to four.

```js
{ name: "Fire Bolt", tags: ["bolt", "strike", "burn"], amount: 16, range: 28, cooldown: 2.5, energy: 15, move: "cast" }
```

| Group | Tag | What it adds |
|---|---|---|
| Reach | `melee` | Hits the target straight away |
| | `bolt` | A ball flies to the target |
| | `area` | Hits every enemy within `range` of the hero |
| | `chain` | Jumps on to two more enemies at half strength |
| Effect | `strike` | Deals damage |
| | `heal` | Heals the hero |
| | `shield` | Gives the hero a shield that soaks up damage |
| | `empower` | The hero deals 50% more damage for a while |
| | `cure` | Clears status effects on the hero |
| Status | `burn` | Damage every second |
| | `slow` | Half speed |
| | `stun` | Cannot act. A stun also interrupts a boss's warning-circle attack. |
| | `weaken` | Half damage |
| | `knockback` | Pushed away from the hero |
| Movement | `dash` | The hero leaps to the target |
| | `swap` | The hero and the target trade places |
| Bonus | `execute` | Extra damage when the target is under 30% health |
| | `desperate` | Extra damage when the hero is under half health |
| | `opener` | Extra damage when the target is at full health |
| | `combo` | Extra damage when the target already has a status effect |
| Timing | `charge` | Goes off after `chargeSeconds` |

The main numbers are `amount`, `range`, `cooldown` and `energy`. These are optional and override `amount` for one tag: `damage`, `heal`, `shield`, `burn`, `stun`, `seconds`, `bonus`, `push`, `chain`, `chargeSeconds`.

**Tooltips.** Hovering an ability in the game explains it. The engine works the text out from the tags and numbers, so a tooltip is always true to what the ability does, and it lists the tags underneath. To add a sentence of your own, give the ability `about: "..."`.

**Palettes.** A class can list the tags it is allowed to use in `palette`. That is what makes a Knight feel different from a Mage. An ability that steps outside its class's palette still works, and a note appears on screen.

**Custom abilities.** Give an ability a tag such as `"single"` and decide what it does in a rule:

```js
game.on("ability", (ability, enemy) => {
  if (ability.name === "Mark") game.affect(enemy, "weaken", 5);
});
```

**Enemy attacks.** Add `inflicts: "burn"` (or `"slow"`, `"stun"`, `"weaken"`) to an enemy type and its attacks do that to the hero.

### Special items

An item can be more than a bonus. Three optional fields make it special:

| Field | What it does |
|---|---|
| `rarity` | `"rare"` or `"legendary"`. Rarer items drop less often (common 6, rare 3, legendary 1) and their names are coloured. A legendary drop arrives in a gold chest under a beam of light. |
| `tint` | A colour for the item on the hero. |
| `grants` | An ability the hero has while wearing the item. It joins the hotbar with a gold edge and leaves when the item comes off. |

```js
emberblade: { name: "Emberblade", slot: "weapon", damage: 10, hold: "sword_2handed", rarity: "legendary", tint: 0xffa040,
              grants: { name: "Flame Wave", tags: ["area", "strike", "burn"], amount: 18, range: 7, cooldown: 10, energy: 30, move: "spin" } },
```

A granted ability is built from the same tags as any other, and it may use tags outside the class's palette. That is the point of a special item: a Knight holding a Frost Wand can throw a bolt.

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
| `"equip"` | An item is put on | the item's id and its slot |
| `"unequip"` | An item is taken off | the item's id and its slot |
| `"discard"` | The player throws an item away | the item's id |

Tools a rule can use:

| Tool | What it does |
|---|---|
| `game.hero` | The hero: `.health`, `.energy`, `.lift`, `.alive`, `.group.position`, `.bag` (a list of item ids), `.gear` (what is worn in each slot) |
| `game.enemies`, `game.target` | Every enemy, and the one currently targeted. An enemy has `.typeKey` (such as `"bones"`), `.type` (its row in `ENEMY_TYPES`), `.health` and `.group.position`. |
| `game.time`, `game.defeated` | Seconds played, and enemies beaten |
| `game.say(text, seconds)` | Show a message. Messages take turns, so one never hides another. |
| `game.alert(text, seconds)`, `game.hint(text)` | Show a message right now, or a small note under it |
| `game.corner(text)` | Replace the text in the top-right corner |
| `game.spawnEnemy(type, x, z)` | Add an enemy |
| `game.damageEnemy(enemy, amount)` | Hurt an enemy |
| `game.damageHero(amount)`, `game.healHero(amount)` | Hurt or heal the hero. `healHero` gives back how much it really healed (0 if the hero was already full). `game.hero.maxHealth` is the most health the hero can have. |
| `game.shieldHero(amount, seconds)` | Give the hero a shield |
| `game.affect(who, "stun", seconds)` | Put a status effect on an enemy or the hero |
| `game.giveItem(id)` | Put an item in the bag. Gives `false` if the bag is full or the item does not exist. |
| `game.removeItem(id)` | Take one of an item out of the bag. Gives `true` if there was one. |
| `game.equip(placeInBag)`, `game.unequip(slot)` | Put an item on, or take one off |
| `game.randomItem()` | Pick an item id the way a random drop would |
| `game.abilities` | The abilities on the hotbar right now, including any from items |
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

Design an ability from tags:

```
Give the Knight a fifth ability called Shield Slam that uses the tags melee, strike and knockback. Keep it inside the Knight's palette. Change nothing else.
```

```
Give the Mage an ability called Mark with only the tag single, and add a rule so that Mark weakens the target for 5 seconds. Change nothing else.
```

Make a special item:

```
Add a legendary item called Stormcaller. It is a staff with a blue tint, and it grants an ability called Storm that uses the tags bolt, strike and chain. Change nothing else.
```

```
Add a rule: when I put on a legendary item, heal me to full and show a message. Change nothing else.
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
| "The game could not start" | A mistake in the file stops it before the game begins | Copy the message to the AI and ask it to fix it. |
| A "Something needs fixing" box | The AI used a name the engine does not have | Press "Copy for the AI" and paste it into the chat. |
| "... did not load" | A name in a list is misspelt | Compare it with the manual inside `index.html`. |
| "Your ... rule has a mistake" | A rule has an error. The game keeps running. | Copy the message to the AI and ask it to fix that rule. |
| "... has a tag the engine does not know" | A tag is misspelt | Compare it with the tag table above. |
| The AI's new feature does nothing | It guessed a name the engine does not have, such as `hero.inventory` | Tell it to use only the names in the manual at the top of the file. The bag is `game.hero.bag`. |
| "... is outside the ... palette" | An ability uses a tag its class does not list | Add the tag to the palette, or pick a different tag. |

## What the engine cannot do from the game file

The AI helper cannot see or change the engine. A change to how enemies think, or a brand-new status effect, needs a new engine version. A new ability usually does not: combine tags, or write a custom one with a rule.

## Credits and licenses

- Engine code: MIT. See `LICENSE`.
- [three.js](https://threejs.org) 0.187.0: MIT.
- Characters, items and props: the [KayKit](https://kaylousberg.itch.io/kaykit-adventurers) Adventurers, Skeletons and Dungeon Remastered packs by Kay Lousberg, released as CC0.

## Versions

- **v1.5**: `game.giveItem` and `game.healHero` say whether they worked, `game.hero.maxHealth` is new, `game.floatText` takes a colour as a number or as text, guessed names on an enemy and unknown item or enemy ids are listed in the fix box, and the class picker sits above anything a page adds.
- **v1.4**: wrong guesses by the AI (events, tools, settings) and mistakes in the page's code are listed on screen with a copy button, and quests can give a `reward`. Games written for earlier versions run unchanged.
- **v1.3**: a ✕ in the bag to throw items away, the `"discard"` rule and `game.removeItem`, and tooltips that explain each ability from its tags. Games written for earlier versions run unchanged.
- **v1.2**: items that grant an ability while worn, item rarity (common, rare, legendary) with weighted drops, tints, a gold chest and beam for legendary drops, and `"equip"` / `"unequip"` rules. Games written for v1.0 and v1.1 run unchanged.
- **v1.1**: abilities built from tags, status effects (burn, slow, stun, weaken, knockback), shields, class palettes, custom abilities, enemy attacks that inflict effects, and messages that take turns. Games written for v1.0 run unchanged.
- **v1.0**: class picker, four classes, enemies that chase, leash and respawn, loot chests, bag and visible gear, quests, a boss attack with a warning circle, and the rules API.
