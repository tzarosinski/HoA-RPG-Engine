# RPG Engine library: setup and use

Two files:

- `rpg-engine.js` is the library. It is hosted once and never pasted into HackStack.
- `index.html` is the game. It is about 9 KB, and it is the only file students and the AI work on.

## 1. Host the engine (once, about five minutes)

1. On github.com, create a **public** repository, for example `HoA-RPG-Engine`.
2. Choose **Add file → Upload files**, upload `rpg-engine.js`, and commit.
3. Choose **Releases → Draft a new release**, create the tag `v1.0`, and publish.
4. The engine's address is now:
   `https://cdn.jsdelivr.net/gh/tzarosinski/HoA-RPG-Engine@v1.0/rpg-engine.js`
5. Open that address in a browser. You should see the code.

A tag gives an address that never changes, so games built on `v1.0` keep working when the engine is updated later as `v1.1`.

## 2. Point the game at it (once)

In `index.html`, find the line that starts `import { startGame } from` and check it reads `tzarosinski/HoA-RPG-Engine@v1.0`.

## 3. Put the game into HackStack

Start a new project and send this as the first message, with the whole of `index.html` pasted in:

```
Here is a complete index.html. Save it exactly as written.
Do not change, shorten, summarise or improve anything.
```

Then click the preview once and play.

## 4. What students change

**Lists (no AI needed to understand them).** `CONFIG`, `CLASSES`, `ENEMY_TYPES`, `SPAWNS`, `ITEMS`, `QUESTS`. Every name they can use is in the manual at the top of the file.

**Rules (the part the AI writes).** At the bottom of the file, rules tell the engine what to do when something happens. The file ships with two: a welcome message and a jump.

## 5. Prompts that work with this setup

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

## 6. If something goes wrong

- **Blank screen.** The engine address is wrong, or the repository is not public. Open the address in a browser to check.
- **"... did not load"** on screen. A name in a list is misspelt. Compare it with the manual at the top of the file.
- **"Your ... rule has a mistake"** on screen. A rule the AI wrote has an error. The game keeps running. Copy the message to the AI and ask it to fix that rule.

## What the engine cannot do from the game file

The AI cannot see or change the engine. New kinds of ability beyond melee, bolt, area and heal, or changes to how enemies think, need a new engine version.
