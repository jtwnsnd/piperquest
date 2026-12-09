# Piper Quest: Echoes

The survey ship *Lumen* is wrecked. Its core has shattered across five worlds, and the
ship's computer puts the odds of fixing it at **0.3%**. Piper, the ship's engineer, and KIT,
a sarcastic maintenance robot, go after the shards anyway.

Something else is out there. **The Hush** is a vast machine that judges everything it finds,
takes ships apart and keeps their crews. Its drones, the **Echoes**, carry its voice. It wants
the *Lumen* gone, and it would very much like Piper to join it.

**Controls:** left/right to run · hold **A** to fly the jetpack · **B** to fire the laser · **DOWN** to use terminals ·
**MENU** to pause (resume, restart, or go back to the main menu).
The jetpack has a fuel gauge at the top of the screen. It drains while you fly and refills when you land. Everything works with the
Retro Arcade's buttons; no keyboard needed.

## Main menu

- **Story**: play the worlds in order, or replay any world you've already reached. Unlocked worlds
  are remembered even after the console is switched off.
- **Battle Royale**: endless waves of Echoes in an arena, and these ones hunt you down. Each wave tells you how many to destroy, and
  KIT counts down as you go. Every 5th wave the Hush itself shows up. Each wave is faster and meaner
  than the last, and clearing one gives back a heart. How far can you get? The game remembers your
  best score.

## The worlds

1. **The Green Moon**: the crash site. Shards, Echoes, a keycard and a locked door.
2. **The Crystal Caves**: shoot a switch to swap which coloured blocks are solid.
3. **Drift Station**: find the digits painted on the walls to crack a door code.
4. **The Undertow**: gravity pads turn the ceiling into the floor.
5. **The Mothership**: everything at once. Remember the ship's hull number.
6. **The Hush**: shoot the nodes to drop its shield, then shoot the Hush.

Code doors open with a dial: LEFT/RIGHT picks a digit, UP/DOWN changes it, A tries the code.

Beacons save your progress. Running out of hearts sends you back to the last beacon.
Each world also hides a log terminal from a crew that met the Hush first. See if you can find all five.

## Open it in MakeCode

1. Go to <https://arcade.makecode.com>.
2. Click **Import**, then **Import URL**, and paste this repository's GitHub link.
3. The game opens in **Blocks**. The **JavaScript** button at the top switches to the code view.

## Play it on the Elecfreaks Retro Arcade

1. Connect the Retro Arcade to the computer with a USB cable and switch it on.
2. In MakeCode, click **Download** and choose the **ELECFREAKS Retro Arcade** hardware.
3. Drag the downloaded `.uf2` file onto the drive that appears (or use the
   one-click download if MakeCode offers it). The game starts by itself.

## Things to try changing

The numbers at the top of the code control how the game feels:

| Try this | What happens |
| --- | --- |
| Set `JET_FUEL` to `300` | A huge fuel tank: fly much higher |
| Set `JET_SPEED` to `150` | A faster jetpack |
| Set `GRAVITY` to `150` | Floaty low gravity |
| Set `RUN_SPEED` to `120` | Piper runs really fast |
| Set `ECHO_SPEED` to `60` | Faster Echoes (harder) |
| Set `HEARTS` to `5` | More hearts |
| Set `BOSS_EVERY` to `2` | Battle Royale: the Hush every 2nd wave |
| Set `FIRST_WAVE_ECHOES` to `20` | Battle Royale: a huge first wave |

More ideas:

- **Write your own Echo lines.** Find the `ECHO_LINES` list near the top and add your own.
- **Change KIT's jokes.** Look for `kitSays` and `KIT_QUIPS`.
- **Change how Battle Royale gets harder.** Look in `startWave`, `spawnEchoes` and `volleyGap`.
  Each one uses the wave number in a little formula, like `2200 - 150 * wave`.
- **Change the door code.** The `accessCode` function holds the answers (386 and 472).
  Change the digits painted in `level3` to match.
- **Draw your own hero.** Open **Assets**, find `heroIdleR`, and redraw it. (The left-facing and
  upside-down versions are separate pictures: `heroIdleL`, `heroIdleRU`, `heroIdleLU`.)
- **Change a level.** Open `level1` in the Assets tab with the tilemap editor. The yellow-cornered
  tiles are "spots" that the game swaps for shards, Echoes, keys, switches, beacons and so on.
  Remember to use the **wall** tool on ground tiles so Piper can stand on them.

## For grown-ups: how it was made

All the pictures and levels are ordinary MakeCode assets, so they can be edited inside MakeCode.
They were first generated from text files by a small Python script:

- `tools/art.txt`: hand-drawn sprites, written one row of pixels per line
- `tools/levels/level*.txt`: level maps drawn with letters (the key is at the top of `level1.txt`)
- `tools/build_assets.py`: draws the tiles and backgrounds with code, sets the colour palette in
  `pxt.json`, and writes `images.g.*` and `tilemap.g.*`. Run `py tools/build_assets.py` (Python 3,
  no packages needed). It also saves preview pictures in `tools/preview/`.
- `tools/check_blocks.js`: after `pxt build`, run `node tools/check_blocks.js` to confirm every line
  of `main.ts` still turns into proper Blocks. Exactly 3 grey JavaScript-only blocks are expected:
  `loadProgress` and `saveProgress` use MakeCode's `settings` code, which has no Blocks.
- The MENU button opens the game's own pause menu, which replaces MakeCode's built-in one
  (volume and brightness).

Running the script overwrites any art changes made in MakeCode, so after editing in MakeCode, keep
editing there.
