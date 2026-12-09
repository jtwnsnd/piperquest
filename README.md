# Piper Quest

Sneaky aliens stole the star crystals! Help Piper the astronaut collect
every crystal to open the warp portal, and blast aliens along the way.

**Controls:** left/right to run · **A** to jump · **B** to fire the laser

Three levels: **The Green Moon**, **The Crystal Caves** and **The Alien Mothership**.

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
| Set `JUMP_SPEED` to `300` | Super jumps! |
| Set `GRAVITY` to `150` | Floaty moon gravity |
| Set `RUN_SPEED` to `120` | Piper runs really fast |
| Set `ALIEN_SPEED` to `60` | Speedy aliens (harder!) |
| Set `LIVES` to `5` | More hearts |

More ideas:

- **Draw your own hero.** Open **Assets** (the "My Assets" tab), find `heroIdleR`, and redraw it.
- **Change a level.** Open `level1` in the Assets tab with the tilemap editor. Paint ground
  tiles, then use the **wall** tool on them so Piper can stand on them. The yellow-cornered
  tiles are "spots": the game swaps them for crystals, aliens, the start point and the portal.
- **Make lasers bounce.** Find `set laser destroy on wall` and turn it off, then add
  `set laser bounce on wall`.
- **Add a 4th level.** Make a new tilemap called `level4`, add another `else if` to
  `loadLevel`, and change `level == 3` in the portal code to `level == 4`.

## For grown-ups: how the art was made

All the pictures and levels are ordinary MakeCode assets, so they can be edited inside MakeCode.
They were first generated from text files by a small Python script:

- `tools/art.txt`: hand-drawn sprites, written one row of pixels per line
- `tools/levels/level*.txt`: level maps drawn with letters (key at the top of `level1.txt`)
- `tools/build_assets.py`: draws the tiles and backgrounds with code and writes
  `images.g.*` and `tilemap.g.*`. Run `py tools/build_assets.py` (Python 3, no packages needed).
  It also saves preview pictures in `tools/preview/`.

Running the script overwrites any art changes made in MakeCode, so after editing in MakeCode, keep
editing there.
