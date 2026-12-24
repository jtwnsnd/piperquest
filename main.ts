// =========================================================
//  PIPER QUEST: ECHOES
//  Left/Right: move   hold A: jetpack   B: laser   DOWN: read logs
//  MENU: pause menu (sound, brightness and vibration are in SETTINGS)
//
//  The survey ship Lumen is wrecked. Its core is scattered across
//  two worlds, and the Hush wants what's left of it.
//
//  CONSOLE EDITION: trimmed to fit the Retro Arcade's memory.
//  The full version (more worlds and art) is on the full-edition branch.
// =========================================================

namespace SpriteKind {
    export const Shard = SpriteKind.create()
    export const Portal = SpriteKind.create()
    export const Drone = SpriteKind.create()
    export const EnemyShot = SpriteKind.create()
    export const Key = SpriteKind.create()
    export const Switch = SpriteKind.create()
    export const Log = SpriteKind.create()
    export const Beacon = SpriteKind.create()
    export const Node = SpriteKind.create()
    export const Boss = SpriteKind.create()
    export const Helper = SpriteKind.create()
    export const Decor = SpriteKind.create()
    export const MenuItem = SpriteKind.create()
}

// ---------- Try changing these! ----------
let GRAVITY = 400
// Jetpack: how fast Piper rises, how big the tank is,
// how fast it empties while flying, and how fast it refills on the ground
let JET_SPEED = 90
let JET_FUEL = 100
let JET_BURN = 7
let JET_REFILL = 20
let BOUNCE_SPEED = 220
let RUN_SPEED = 75
let LASER_SPEED = 170
let ECHO_SPEED = 25
let HEARTS = 3
// Battle Royale: how hard each wave gets
let FIRST_WAVE_ECHOES = 6
let EXTRA_ECHOES_PER_WAVE = 2
let BOSS_EVERY = 5
let MAX_HEARTS = 5

// ---------- Things the game keeps track of ----------
let mode = "story"
let level = 1
let unlockedLevel = 1
let vibrationOn = true
let motor: DigitalInOutPin = null
let buzzUntil = 0
let playing = false
let levelDone = false
let shardsLeft = 0
let facingRight = true
let frame = 0
let heroPictures: Image[] = []
let flamePictures: Image[] = []
let tealSwitchPicture: Image = null
let gaugePicture: Image = null
let logo: Sprite = null
let subtitle: Sprite = null
let shieldPictures: Image[] = []
let safeUntil = 0
let useReadyAt = 0
let hintReadyAt = 0
let nextVolleyAt = 0
let respawnX = 0
let respawnY = 0
let hasKey = false
let violetSolid = true
let logRead = false
let logsFound = 0
let echoSpeed = 25
let bossAlive = false
let bossPhase = 0
let bossHits = 0
let bossHealth = 3
let bossVX = 0
let bossVY = 0
let bossSpeed = 0
let nodesLeft = 0
let lastOfferMade = false
let wave = 0
let waveTarget = 0
let waveKills = 0
let spawned = 0
let nextSpawnAt = 0
let bossesBeaten = 0
let groundSpots: tiles.Location[] = []
let airSpots: tiles.Location[] = []
let bossSpots: tiles.Location[] = []
let hero: Sprite = null
let kit: Sprite = null
let keyIcon: Sprite = null
let jetFlame: Sprite = null
let fuelGauge: Sprite = null
let fuel = 100
let thrusting = false
let boss: Sprite = null
let ECHO_LINES = ["Inferior.", "Unworthy.", "Insufficient.", "Obsolete.", "Your ship is already dead.", "Resistance is noise.", "You will fail.", "Submit.", "Irrelevant."]
let KIT_QUIPS = ["Rebooting Piper. Please hold.", "Walk it off.", "That looked expensive.", "Again. Smarter this time.", "I'll pretend I didn't see that."]

// =========================================================
//  SAVING PROGRESS
//  These two functions use "settings", which has no blocks,
//  so they show up as grey JavaScript blocks. That's expected.
// =========================================================
function loadProgress () {
    if (settings.exists("unlocked")) {
        unlockedLevel = settings.readNumber("unlocked")
    }
}

function saveProgress () {
    settings.writeNumber("unlocked", unlockedLevel)
}

// Lock the worlds again and forget the Battle Royale best score
function resetProgress () {
    unlockedLevel = 1
    saveProgress()
    settings.remove("high-score")
}

// =========================================================
//  VIBRATION
//  The Retro Arcade has a vibration motor. The "controller"
//  extension has a vibrate block, but it is too big to fit,
//  so this switches the motor's pin on and the 150 ms timer
//  switches it off. These are grey JavaScript blocks too.
// =========================================================
// Vibration is on unless Piper turned it off in SETTINGS
function loadVibration () {
    motor = pins.pinByCfg(DAL.CFG_PIN_VIBRATION)
    if (settings.exists("vibrate")) {
        vibrationOn = settings.readNumber("vibrate") == 1
    }
}

// Shake the console for about ms milliseconds
function buzz (ms: number) {
    if (motor) {
        motor.digitalWrite(true)
        buzzUntil = game.runtime() + ms
    }
}

// Called by the 150 ms timer: switch off once time is up
function stopBuzz () {
    if (buzzUntil > 0 && game.runtime() >= buzzUntil) {
        motorOff()
    }
}

// The game over screen stops the timer, so switch off first
function motorOff () {
    if (motor) {
        motor.digitalWrite(false)
    }
    buzzUntil = 0
}

// =========================================================
//  MENUS (d-pad to move, A to pick, B to go back)
// =========================================================
// Wait until every button is let go, so one press only counts once
function waitForRelease () {
    while (controller.A.isPressed() || controller.B.isPressed() || controller.up.isPressed() || controller.down.isPressed() || controller.left.isPressed() || controller.right.isPressed() || controller.menu.isPressed()) {
        pause(20)
    }
}

// Shows a list of choices as speech bubbles. The chosen one is
// marked > like this <. Returns the number picked (0 = first),
// or -1 if B was pressed.
function chooseOption (options: string[], top: number): number {
    waitForRelease()
    let items: Sprite[] = []
    for (let index = 0; index <= options.length - 1; index++) {
        let item = sprites.create(image.create(1, 1), SpriteKind.MenuItem)
        item.setFlag(SpriteFlag.RelativeToCamera, true)
        item.setPosition(80, top + index * 14)
        items.push(item)
    }
    let selected = 0
    let choice = -2
    let moved = true
    while (choice == -2) {
        if (moved) {
            moved = false
            for (let index3 = 0; index3 <= options.length - 1; index3++) {
                if (index3 == selected) {
                    items[index3].sayText("> " + options[index3] + " <")
                } else {
                    items[index3].sayText(options[index3])
                }
            }
        }
        if (controller.up.isPressed() && selected > 0) {
            selected += -1
            moved = true
            waitForRelease()
        } else if (controller.down.isPressed() && selected < options.length - 1) {
            selected += 1
            moved = true
            waitForRelease()
        } else if (controller.A.isPressed()) {
            choice = selected
            waitForRelease()
        } else if (controller.B.isPressed()) {
            choice = -1
            waitForRelease()
        }
        pause(20)
    }
    sprites.destroyAllSpritesOfKind(SpriteKind.MenuItem)
    return choice
}

function mainMenu () {
    playing = false
    clearLevel()
    hideCrew()
    scene.setBackgroundColor(15)
    tiles.setCurrentTilemap(tilemap`menu`)
    logo.setFlag(SpriteFlag.Invisible, false)
    subtitle.setFlag(SpriteFlag.Invisible, false)
    let picking = true
    while (picking) {
        let choice = chooseOption(["STORY", "BATTLE ROYALE", "SETTINGS"], 62)
        if (choice == 2) {
            settingsMenu(62)
        } else if (choice == 0) {
            let world = chooseWorld()
            if (world > 0) {
                picking = false
                startStory(world)
            }
        } else if (choice == 1) {
            picking = false
            startBattle()
        }
    }
}

// Returns the world number picked, or 0 for "go back"
function chooseWorld (): number {
    let worldNames = ["1 GREEN MOON", "2 CRYSTAL CAVES", "3 THE HUSH"]
    let options: string[] = []
    for (let index2 = 0; index2 <= 2; index2++) {
        if (index2 + 1 <= unlockedLevel) {
            options.push(worldNames[index2])
        } else {
            options.push("LOCKED")
        }
    }
    let world = -1
    while (world == -1) {
        let choice = chooseOption(options, 62)
        if (choice == -1) {
            world = 0
        } else if (choice + 1 <= unlockedLevel) {
            world = choice + 1
        } else {
            music.play(music.melodyPlayable(music.buzzer), music.PlaybackMode.InBackground)
        }
    }
    return world
}

// SOUND, BRIGHTNESS, VIBRATION and RESET PROGRESS. UP/DOWN picks
// a line, LEFT/RIGHT changes it, A or B goes back (A on RESET
// PROGRESS asks first). Choices are saved, and MakeCode loads
// sound and brightness again at start-up.
function settingsMenu (top: number) {
    waitForRelease()
    let items: Sprite[] = []
    for (let index4 = 0; index4 <= 3; index4++) {
        let item2 = sprites.create(image.create(1, 1), SpriteKind.MenuItem)
        item2.setFlag(SpriteFlag.RelativeToCamera, true)
        item2.setPosition(80, top + index4 * 14)
        items.push(item2)
    }
    // sound goes 0 (off) to 8, brightness 1 to 10
    let soundLevel = Math.round(music.volume() / 32)
    let lightLevel = Math.round(screen.brightness() / 10)
    let selected = 0
    let done = false
    let changed = true
    while (!(done)) {
        if (changed) {
            changed = false
            let lines = ["SOUND " + soundLevel + "/8", "BRIGHTNESS " + lightLevel + "/10", "VIBRATION OFF", "RESET PROGRESS"]
            if (vibrationOn) {
                lines[2] = "VIBRATION ON"
            }
            for (let index5 = 0; index5 <= 3; index5++) {
                if (index5 == selected) {
                    items[index5].sayText("< " + lines[index5] + " >")
                } else {
                    items[index5].sayText(lines[index5])
                }
            }
        }
        let step = 0
        if (controller.left.isPressed()) {
            step = -1
        } else if (controller.right.isPressed()) {
            step = 1
        }
        if (controller.up.isPressed() && selected > 0) {
            selected += -1
            changed = true
            waitForRelease()
        } else if (controller.down.isPressed() && selected < 3) {
            selected += 1
            changed = true
            waitForRelease()
        } else if (step != 0 && selected < 3) {
            changed = true
            if (selected == 0) {
                soundLevel = Math.constrain(soundLevel + step, 0, 8)
                music.setVolume(soundLevel * 32)
                settings.writeNumber("#volume", music.volume())
                music.play(music.melodyPlayable(music.baDing), music.PlaybackMode.InBackground)
            } else if (selected == 1) {
                lightLevel = Math.constrain(lightLevel + step, 1, 10)
                screen.setBrightness(lightLevel * 10)
                settings.writeNumber("#brightness", lightLevel * 10)
            } else {
                vibrationOn = !(vibrationOn)
                if (vibrationOn) {
                    settings.writeNumber("vibrate", 1)
                    buzz(150)
                } else {
                    settings.writeNumber("vibrate", 0)
                }
            }
            waitForRelease()
        } else if (controller.A.isPressed() && selected == 3) {
            done = true
            sprites.destroyAllSpritesOfKind(SpriteKind.MenuItem)
            if (chooseOption(["NO, KEEP IT", "YES, RESET"], top) == 1) {
                resetProgress()
                music.play(music.melodyPlayable(music.powerDown), music.PlaybackMode.InBackground)
            }
        } else if (controller.A.isPressed() || controller.B.isPressed()) {
            done = true
            waitForRelease()
        }
        pause(20)
    }
    sprites.destroyAllSpritesOfKind(SpriteKind.MenuItem)
}

// The MENU button pauses the game
controller.menu.onEvent(ControllerButtonEvent.Pressed, function () {
    if (playing) {
        pauseMenu()
    }
})

function pauseMenu () {
    freezePlay()
    let choice = chooseOption(["RESUME", "SETTINGS", "RESTART", "MAIN MENU"], 46)
    while (choice == 1) {
        settingsMenu(46)
        choice = chooseOption(["RESUME", "SETTINGS", "RESTART", "MAIN MENU"], 46)
    }
    if (choice == 2) {
        info.setLife(HEARTS)
        if (mode == "battle") {
            startBattle()
        } else {
            startLevel()
        }
    } else if (choice == 3) {
        mainMenu()
    } else {
        resumePlay()
    }
}

// Stop everything moving while a menu is open
function freezePlay () {
    playing = false
    controller.moveSprite(hero, 0, 0)
    sprites.destroyAllSpritesOfKind(SpriteKind.Projectile)
    sprites.destroyAllSpritesOfKind(SpriteKind.EnemyShot)
    for (let walker of sprites.allOfKind(SpriteKind.Enemy)) {
        walker.vx = 0
    }
    for (let drone of sprites.allOfKind(SpriteKind.Drone)) {
        drone.follow(hero, 0)
        drone.vx = 0
        drone.vy = 0
    }
    thrusting = false
    jetFlame.setFlag(SpriteFlag.Invisible, true)
    if (bossAlive) {
        boss.follow(hero, 0)
        bossVX = boss.vx
        bossVY = boss.vy
        boss.vx = 0
        boss.vy = 0
    }
}

function resumePlay () {
    controller.moveSprite(hero, RUN_SPEED, 0)
    for (let walker2 of sprites.allOfKind(SpriteKind.Enemy)) {
        if (Math.percentChance(50)) {
            walker2.vx = echoSpeed
        } else {
            walker2.vx = 0 - echoSpeed
        }
    }
    if (mode == "battle") {
        for (let drone5 of sprites.allOfKind(SpriteKind.Drone)) {
            drone5.follow(hero, echoSpeed)
        }
    }
    if (bossAlive) {
        if (mode == "battle") {
            boss.follow(hero, bossSpeed)
        } else {
            boss.vx = bossVX
            boss.vy = bossVY
        }
    }
    safeUntil = game.runtime() + 1000
    waitForRelease()
    playing = true
}

function hideCrew () {
    hero.setFlag(SpriteFlag.Invisible, true)
    kit.setFlag(SpriteFlag.Invisible, true)
    keyIcon.setFlag(SpriteFlag.Invisible, true)
    jetFlame.setFlag(SpriteFlag.Invisible, true)
    fuelGauge.setFlag(SpriteFlag.Invisible, true)
    controller.moveSprite(hero, 0, 0)
    hero.ay = 0
    hero.setVelocity(0, 0)
}

function showCrew () {
    hero.setFlag(SpriteFlag.Invisible, false)
    kit.setFlag(SpriteFlag.Invisible, false)
    fuelGauge.setFlag(SpriteFlag.Invisible, false)
    logo.setFlag(SpriteFlag.Invisible, true)
    subtitle.setFlag(SpriteFlag.Invisible, true)
    controller.moveSprite(hero, RUN_SPEED, 0)
    fuel = JET_FUEL
}

// =========================================================
//  STORY
// =========================================================
function kitSays (line: string) {
    game.showLongText("KIT: " + line, DialogLayout.Bottom)
}

function hushSays (line: string) {
    game.showLongText("THE HUSH: " + line, DialogLayout.Bottom)
}

function piperSays (line: string) {
    game.showLongText("PIPER: " + line, DialogLayout.Bottom)
}

function startStory (world: number) {
    mode = "story"
    level = world
    info.setScore(0)
    info.setLife(HEARTS)
    logsFound = 0
    if (level == 1) {
        logo.setFlag(SpriteFlag.Invisible, true)
        subtitle.setFlag(SpriteFlag.Invisible, true)
        game.showLongText("SHIP: Core destroyed. Hull breached. Odds of getting the Lumen home: 0.3%.", DialogLayout.Bottom)
        kitSays("Good news: you're alive. Bad news: everything else.")
        kitSays("The core blew apart across two worlds. Find every shard, fly home. Simple. Ha.")
        hushSays("Small ship. Inferior crew. Lie still and be... improved.")
        piperSays("Pass.")
    }
    startLevel()
}

function levelIntro () {
    if (level == 1) {
        game.splash("WORLD 1", "THE GREEN MOON")
        kitSays("Hold A to fly. Land to refuel. B fires. DOWN reads logs. MENU pauses. Don't shoot me.")
        kitSays("Every shard brings a ship system back. Get them all and the gate opens.")
    } else if (level == 2) {
        game.splash("WORLD 2", "THE CRYSTAL CAVES")
        kitSays("Shoot a switch and the violet and teal blocks swap. Only one colour is ever solid.")
        kitSays("Fun fact: I was rated 'defective, excessive personality'. They kept me anyway.")
    } else {
        game.splash("THE HUSH", "")
        hushSays("Unworthy. Inferior. Inevitable.")
        kitSays("Three nodes feed its shield. Shoot them, then shoot it. Genius, I know.")
        offerAssimilation("Last offer. Join us. You lose nothing but yourself.", "That's everything.")
    }
}

function levelOutro () {
    if (level == 1) {
        kitSays("Navigation restored. Odds revised: 4%. Stay humble.")
    } else {
        hushSays("You persist. Persistence is a malfunction.")
        offerAssimilation("Stop. Join us. Become worthy. You will no longer be Piper.", "I like being Piper.")
        kitSays("Core assembled. Odds: 31%. Only the Hush stands between us and home.")
    }
}

// The Hush offers to take Piper in. Saying yes ends the game.
function offerAssimilation (offer: string, refusal: string) {
    hushSays(offer)
    pause(500)
    if (game.ask("JOIN THE HUSH?", "A = join   B = refuse")) {
        hushSays("Welcome. You are... sufficient. The Lumen goes dark.")
        motorOff()
        game.setGameOverMessage(false, "ASSIMILATED.")
        game.gameOver(false)
    } else {
        piperSays(refusal)
    }
}

function readLog () {
    if (level == 1) {
        game.showLongText("LOG / Meridian, day 3: Something answered our signal. It called us 'insufficient'. We laughed. Then we stopped.", DialogLayout.Center)
    } else if (level == 2) {
        game.showLongText("LOG / Meridian, day 9: It keeps the crews. It calls it an upgrade. Kessler went over. He has no name now.", DialogLayout.Center)
    } else {
        game.showLongText("LOG / Unknown: Every ship it found joined it or broke. Not one simply refused.", DialogLayout.Center)
    }
    if (!(logRead)) {
        logRead = true
        logsFound += 1
    }
}

// =========================================================
//  LEVELS
// =========================================================
function startLevel () {
    playing = false
    mode = "story"
    clearLevel()
    resetHero()
    echoSpeed = ECHO_SPEED
    violetSolid = true
    logRead = false
    if (level > unlockedLevel) {
        unlockedLevel = level
        saveProgress()
    }
    // plain background colours (full-screen pictures don't fit in the console's memory)
    if (level == 1) {
        scene.setBackgroundColor(15)
        tiles.setCurrentTilemap(tilemap`level1`)
    } else if (level == 2) {
        scene.setBackgroundColor(12)
        tiles.setCurrentTilemap(tilemap`level2`)
    } else {
        scene.setBackgroundColor(15)
        tiles.setCurrentTilemap(tilemap`level3`)
    }
    placeThings()
    respawnX = hero.x
    respawnY = hero.y
    kit.setPosition(hero.x - 14, hero.y - 14)
    levelIntro()
    waitForRelease()
    playing = true
}

function resetHero () {
    showCrew()
    hero.ay = GRAVITY
    hero.setVelocity(0, 0)
    hasKey = false
    keyIcon.setFlag(SpriteFlag.Invisible, true)
    bossAlive = false
}

function clearLevel () {
    sprites.destroyAllSpritesOfKind(SpriteKind.Enemy)
    sprites.destroyAllSpritesOfKind(SpriteKind.Drone)
    sprites.destroyAllSpritesOfKind(SpriteKind.Shard)
    sprites.destroyAllSpritesOfKind(SpriteKind.Portal)
    sprites.destroyAllSpritesOfKind(SpriteKind.Projectile)
    sprites.destroyAllSpritesOfKind(SpriteKind.EnemyShot)
    sprites.destroyAllSpritesOfKind(SpriteKind.Key)
    sprites.destroyAllSpritesOfKind(SpriteKind.Switch)
    sprites.destroyAllSpritesOfKind(SpriteKind.Log)
    sprites.destroyAllSpritesOfKind(SpriteKind.Beacon)
    sprites.destroyAllSpritesOfKind(SpriteKind.Node)
    sprites.destroyAllSpritesOfKind(SpriteKind.Boss)
    sprites.destroyAllSpritesOfKind(SpriteKind.Decor)
    bossAlive = false
}

// Each level map has "spot" tiles (with yellow corners) that show
// where things go. Here every spot is swapped for the real sprite.
// In Battle Royale the Echo spots are remembered as spawn points instead.
function placeThings () {
    groundSpots = []
    airSpots = []
    bossSpots = []
    for (let spot of tiles.getTilesByType(assets.tile`startSpot`)) {
        tiles.placeOnTile(hero, spot)
        tiles.setTileAt(spot, assets.tile`transparency16`)
    }
    placeSprites(assets.tile`shardSpot`, assets.image`shard1`, SpriteKind.Shard)
    for (let spot3 of tiles.getTilesByType(assets.tile`walkerSpot`)) {
        if (mode == "story") {
            spawnWalker(spot3)
        } else {
            groundSpots.push(spot3)
        }
        tiles.setTileAt(spot3, assets.tile`transparency16`)
    }
    for (let spot4 of tiles.getTilesByType(assets.tile`droneSpot`)) {
        if (mode == "story") {
            spawnDrone(spot4)
        } else {
            airSpots.push(spot4)
        }
        tiles.setTileAt(spot4, assets.tile`transparency16`)
    }
    placeSprites(assets.tile`portalSpot`, assets.image`portalClosed`, SpriteKind.Portal)
    placeSprites(assets.tile`keySpot`, assets.image`keycard`, SpriteKind.Key)
    placeSprites(assets.tile`switchSpot`, assets.image`switchA`, SpriteKind.Switch)
    placeSprites(assets.tile`logSpot`, assets.image`logTerm`, SpriteKind.Log)
    placeSprites(assets.tile`beaconSpot`, assets.image`beaconOff`, SpriteKind.Beacon)
    for (let spot14 of tiles.getTilesByType(assets.tile`bossSpot`)) {
        bossSpots.push(spot14)
        tiles.setTileAt(spot14, assets.tile`transparency16`)
        if (mode == "story") {
            boss = sprites.create(shieldPictures[0], SpriteKind.Boss)
            tiles.placeOnTile(boss, spot14)
            startBoss()
        }
    }
    shardsLeft = sprites.allOfKind(SpriteKind.Shard).length
}

// Put a sprite on every spot tile of one type, then clear the spot
function placeSprites (spotTile: Image, picture: Image, kind: number) {
    for (let spot15 of tiles.getTilesByType(spotTile)) {
        let thing = sprites.create(picture, kind)
        tiles.placeOnTile(thing, spot15)
        tiles.setTileAt(spot15, assets.tile`transparency16`)
    }
}

// =========================================================
//  PIPER
// =========================================================
// The jetpack: hold A to fly. It burns fuel while flying
// and refills when Piper is standing on something.
game.onUpdateInterval(50, function () {
    if (playing) {
        updateJetpack()
    }
})

function updateJetpack () {
    thrusting = false
    if (controller.A.isPressed() && fuel > 0) {
        thrusting = true
        fuel = Math.max(0, fuel - JET_BURN)
        hero.vy = 0 - JET_SPEED
    } else if (onGround()) {
        fuel = Math.min(JET_FUEL, fuel + JET_REFILL)
    }
    jetFlame.setFlag(SpriteFlag.Invisible, !(thrusting))
    if (thrusting) {
        // the flame flickers between 2 pictures
        jetFlame.setImage(flamePictures[frame % 2])
    }
    drawFuelGauge()
}

// The fuel gauge is drawn with rectangles: green when full, amber, then red
function drawFuelGauge () {
    let width = Math.round(fuel * 22 / JET_FUEL)
    let colour = 7
    if (fuel < JET_FUEL * 2 / 10) {
        colour = 2
    } else if (fuel < JET_FUEL / 2) {
        colour = 4
    }
    gaugePicture.fill(15)
    gaugePicture.fillRect(1, 1, 22, 3, 12)
    gaugePicture.fillRect(1, 1, width, 3, colour)
}

controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    if (playing) {
        shootLaser()
    }
})

function shootLaser () {
    let laser: Sprite = null
    if (facingRight) {
        laser = sprites.createProjectileFromSprite(assets.image`laser`, hero, LASER_SPEED, 0)
    } else {
        laser = sprites.createProjectileFromSprite(assets.image`laser`, hero, 0 - LASER_SPEED, 0)
    }
    laser.y = hero.y + 2
    laser.setFlag(SpriteFlag.DestroyOnWall, true)
    music.play(music.melodyPlayable(music.pewPew), music.PlaybackMode.InBackground)
}

// Is Piper standing on something?
function onGround (): boolean {
    return hero.isHittingTile(CollisionDirection.Bottom)
}

game.onUpdate(function () {
    if (playing) {
        updateHero()
    }
})

function updateHero () {
    if (controller.left.isPressed()) {
        facingRight = false
    } else if (controller.right.isPressed()) {
        facingRight = true
    }
    // blink while Piper is safe after getting hurt
    if (game.runtime() < safeUntil) {
        hero.setFlag(SpriteFlag.Invisible, game.runtime() % 200 < 100)
    } else {
        hero.setFlag(SpriteFlag.Invisible, false)
    }
    // KIT floats along behind Piper
    let kitX = hero.x - 14
    let kitY = hero.y - 14
    if (!(facingRight)) {
        kitX = hero.x + 14
    }
    kit.x += (kitX - kit.x) / 8
    kit.y += (kitY - kit.y) / 8
    // the jetpack flame sits under the pack on Piper's back
    if (facingRight) {
        jetFlame.x = hero.x - 5
    } else {
        jetFlame.x = hero.x + 5
    }
    jetFlame.y = hero.y + 5
    updateHeroLook()
}

// Pick the right picture for what Piper is doing.
// The list holds 4 poses (stand, step 1, step 2, flying) facing right,
// then the same 4 facing left.
function updateHeroLook () {
    let pose = 0
    if (!(onGround())) {
        pose = 3
    } else if (hero.vx != 0) {
        pose = [1, 0, 2, 0][frame % 4]
    }
    if (!(facingRight)) {
        pose += 4
    }
    hero.setImage(heroPictures[pose])
}

// Ouch! Lose a heart, then blink for a moment so Piper can escape
function hurtHero () {
    if (playing && game.runtime() > safeUntil) {
        safeUntil = game.runtime() + 1500
        info.changeLifeBy(-1)
        scene.cameraShake(4, 300)
        if (vibrationOn) {
            buzz(250)
        }
        music.play(music.melodyPlayable(music.powerDown), music.PlaybackMode.InBackground)
        if (mode == "story" && level == 3 && bossPhase == 2 && info.life() == 1 && !(lastOfferMade)) {
            lastOfferMade = true
            offerAssimilation("You are failing. Join us, and the struggle ends.", "Not today.")
        }
    }
}

// Out of hearts: in the story, go back to the last checkpoint.
// In Battle Royale, it's game over.
info.onLifeZero(function () {
    if (mode == "battle") {
        motorOff()
        game.setGameOverMessage(false, "REACHED WAVE " + wave)
        game.gameOver(false)
    } else {
        respawn()
        kit.sayText(KIT_QUIPS._pickRandom(), 1500, false)
    }
})

function respawn () {
    hero.ay = GRAVITY
    hero.setPosition(respawnX, respawnY)
    hero.vy = 0
    info.setLife(HEARTS)
    safeUntil = game.runtime() + 1500
}

sprites.onOverlap(SpriteKind.Player, SpriteKind.Beacon, function (sprite, otherSprite) {
    otherSprite.setImage(assets.image`beaconOn`)
    otherSprite.setKind(SpriteKind.Decor)
    respawnX = otherSprite.x
    respawnY = otherSprite.y
    info.setLife(HEARTS)
    music.play(music.melodyPlayable(music.baDing), music.PlaybackMode.InBackground)
    kit.sayText("Checkpoint saved.", 1200, false)
})

// Hazards bounce Piper away from them
scene.onOverlapTile(SpriteKind.Player, assets.tile`hazard`, function (sprite, location) {
    hero.vy = 0 - BOUNCE_SPEED
    hurtHero()
})

// =========================================================
//  SHARDS AND THE EXIT GATE
// =========================================================
sprites.onOverlap(SpriteKind.Player, SpriteKind.Shard, function (sprite, otherSprite) {
    sprites.destroy(otherSprite)
    info.changeScoreBy(1)
    shardsLeft += -1
    music.play(music.melodyPlayable(music.baDing), music.PlaybackMode.InBackground)
    if (shardsLeft == 0) {
        kit.sayText("That's all of them. Gate's open.", 2000, false)
        music.play(music.melodyPlayable(music.powerUp), music.PlaybackMode.InBackground)
    } else {
        kit.sayText("" + shardsLeft + " to go.", 900, false)
    }
})

sprites.onOverlap(SpriteKind.Player, SpriteKind.Portal, function (sprite, otherSprite) {
    if (playing && shardsLeft == 0 && !(levelDone)) {
        levelDone = true
        playing = false
        music.play(music.melodyPlayable(music.magicWand), music.PlaybackMode.UntilDone)
        levelOutro()
        level += 1
        startLevel()
        levelDone = false
    }
})

// =========================================================
//  PUZZLES
// =========================================================
// Keycards open the red-striped doors
sprites.onOverlap(SpriteKind.Player, SpriteKind.Key, function (sprite, otherSprite) {
    sprites.destroy(otherSprite)
    hasKey = true
    keyIcon.setFlag(SpriteFlag.Invisible, false)
    music.play(music.melodyPlayable(music.powerUp), music.PlaybackMode.InBackground)
    kit.sayText("Keycard. Shiny.", 1200, false)
})

scene.onHitWall(SpriteKind.Player, function (sprite, location) {
    if (tiles.tileAtLocationEquals(location, assets.tile`lockDoor`)) {
        if (hasKey) {
            hasKey = false
            keyIcon.setFlag(SpriteFlag.Invisible, true)
            openDoors(assets.tile`lockDoor`)
            kit.sayText("Door's open.", 1200, false)
        } else if (game.runtime() > hintReadyAt) {
            hintReadyAt = game.runtime() + 2500
            hero.sayText("Locked. Need a keycard.", 1500, false)
        }
    }
})

function openDoors (doorTile: Image) {
    for (let doorSpot of tiles.getTilesByType(doorTile)) {
        tiles.setTileAt(doorSpot, assets.tile`transparency16`)
        tiles.setWallAt(doorSpot, false)
    }
    scene.cameraShake(2, 300)
    music.play(music.melodyPlayable(music.bigCrash), music.PlaybackMode.InBackground)
}

// Shooting a switch swaps which colour of block is solid
sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Switch, function (sprite, otherSprite) {
    sprites.destroy(sprite)
    flipSwitches()
})

function flipSwitches () {
    violetSolid = !(violetSolid)
    // find every block first, then change them
    let violetOn = tiles.getTilesByType(assets.tile`violetOn`)
    let violetOff = tiles.getTilesByType(assets.tile`violetOff`)
    let tealOn = tiles.getTilesByType(assets.tile`tealOn`)
    let tealOff = tiles.getTilesByType(assets.tile`tealOff`)
    for (let block of violetOn) {
        tiles.setTileAt(block, assets.tile`violetOff`)
        tiles.setWallAt(block, false)
    }
    for (let block2 of violetOff) {
        tiles.setTileAt(block2, assets.tile`violetOn`)
        tiles.setWallAt(block2, true)
    }
    for (let block3 of tealOn) {
        tiles.setTileAt(block3, assets.tile`tealOff`)
        tiles.setWallAt(block3, false)
    }
    for (let block4 of tealOff) {
        tiles.setTileAt(block4, assets.tile`tealOn`)
        tiles.setWallAt(block4, true)
    }
    for (let colourSwitch2 of sprites.allOfKind(SpriteKind.Switch)) {
        if (violetSolid) {
            colourSwitch2.setImage(assets.image`switchA`)
        } else {
            colourSwitch2.setImage(tealSwitchPicture)
        }
    }
    music.play(music.melodyPlayable(music.zapped), music.PlaybackMode.InBackground)
    // a block appeared inside Piper? back to the checkpoint
    if (tiles.tileAtLocationIsWall(hero.tilemapLocation())) {
        respawn()
    }
}

sprites.onOverlap(SpriteKind.Player, SpriteKind.Log, function (sprite, otherSprite) {
    if (playing && game.runtime() > useReadyAt) {
        if (controller.down.isPressed()) {
            useReadyAt = game.runtime() + 1000
            readLog()
        } else if (game.runtime() > hintReadyAt) {
            hintReadyAt = game.runtime() + 2500
            otherSprite.sayText("DOWN: read", 1200, false)
        }
    }
})

// =========================================================
//  ECHOES
// =========================================================
function spawnWalker (spot: tiles.Location) {
    let walker3 = sprites.create(assets.image`walker1`, SpriteKind.Enemy)
    tiles.placeOnTile(walker3, spot)
    walker3.ay = GRAVITY
    if (Math.percentChance(50)) {
        walker3.vx = echoSpeed
    } else {
        walker3.vx = 0 - echoSpeed
    }
}

function spawnDrone (spot: tiles.Location) {
    let drone2 = sprites.create(assets.image`drone1`, SpriteKind.Drone)
    tiles.placeOnTile(drone2, spot)
    if (mode == "battle") {
        // in Battle Royale, drones glide straight at Piper, even through walls
        drone2.setFlag(SpriteFlag.GhostThroughWalls, true)
        drone2.follow(hero, echoSpeed)
    }
}

// Lasers destroy Echoes
sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Enemy, function (sprite, otherSprite) {
    sprites.destroy(sprite)
    sprites.destroy(otherSprite)
    music.play(music.melodyPlayable(music.smallCrash), music.PlaybackMode.InBackground)
    echoDestroyed()
})
sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Drone, function (sprite, otherSprite) {
    sprites.destroy(sprite)
    sprites.destroy(otherSprite)
    music.play(music.melodyPlayable(music.smallCrash), music.PlaybackMode.InBackground)
    echoDestroyed()
})

// Echoes hurt Piper
sprites.onOverlap(SpriteKind.Player, SpriteKind.Enemy, function (sprite, otherSprite) {
    if (playing) {
        bounceHero()
        hurtHero()
    }
})
sprites.onOverlap(SpriteKind.Player, SpriteKind.Drone, function (sprite, otherSprite) {
    if (playing) {
        bounceHero()
        hurtHero()
    }
})
sprites.onOverlap(SpriteKind.Player, SpriteKind.EnemyShot, function (sprite, otherSprite) {
    sprites.destroy(otherSprite)
    hurtHero()
})

function bounceHero () {
    hero.vy = -100
}

// In the story, walkers turn around at walls...
scene.onHitWall(SpriteKind.Enemy, function (sprite, location) {
    if (mode == "story") {
        if (sprite.isHittingTile(CollisionDirection.Left)) {
            sprite.vx = echoSpeed
        } else if (sprite.isHittingTile(CollisionDirection.Right)) {
            sprite.vx = 0 - echoSpeed
        }
    }
})

game.onUpdateInterval(100, function () {
    if (playing) {
        moveEchoes()
        if (game.runtime() > nextVolleyAt) {
            nextVolleyAt = game.runtime() + volleyGap()
            fireVolley()
        }
    }
})

function moveEchoes () {
    // ...and at the edge of a drop
    for (let walker4 of sprites.allOfKind(SpriteKind.Enemy)) {
        if (mode == "battle") {
            chaseHero(walker4)
        } else {
            let ahead = walker4.tilemapLocation().getNeighboringLocation(CollisionDirection.Right)
            if (walker4.vx < 0) {
                ahead = walker4.tilemapLocation().getNeighboringLocation(CollisionDirection.Left)
            }
            if (walker4.isHittingTile(CollisionDirection.Bottom) && !(tiles.tileAtLocationIsWall(ahead.getNeighboringLocation(CollisionDirection.Bottom)))) {
                walker4.vx = 0 - walker4.vx
            }
        }
        if (Math.percentChance(2) && Math.abs(walker4.x - hero.x) < 70) {
            walker4.sayText(ECHO_LINES._pickRandom(), 1200, false)
        }
    }
    // In the story, drones drift toward Piper when she is close
    if (mode == "story") {
        for (let drone3 of sprites.allOfKind(SpriteKind.Drone)) {
            if (Math.abs(drone3.x - hero.x) > 100) {
                drone3.vx = 0
            } else if (drone3.x < hero.x - 4) {
                drone3.vx = echoSpeed
            } else if (drone3.x > hero.x + 4) {
                drone3.vx = 0 - echoSpeed
            } else {
                drone3.vx = 0
            }
        }
    }
}

// Battle Royale walkers run at Piper, and hop up after her
function chaseHero (walker5: Sprite) {
    if (walker5.x < hero.x - 6) {
        walker5.vx = echoSpeed
    } else if (walker5.x > hero.x + 6) {
        walker5.vx = 0 - echoSpeed
    } else {
        walker5.vx = 0
    }
    if (walker5.isHittingTile(CollisionDirection.Bottom) && Math.percentChance(10)) {
        if (hero.y < walker5.y - 24 || walker5.isHittingTile(CollisionDirection.Left) || walker5.isHittingTile(CollisionDirection.Right)) {
            walker5.vy = -220
        }
    }
}

// How long between shots. Battle Royale gets faster every wave.
function volleyGap (): number {
    if (mode == "battle") {
        return Math.max(700, 1500 - 60 * wave)
    }
    return 1500
}

// Drones (and the Hush) fire static at Piper
function fireVolley () {
    for (let drone4 of sprites.allOfKind(SpriteKind.Drone)) {
        fireStaticFrom(drone4, 90)
    }
    if (bossAlive) {
        fireStaticFrom(boss, 200)
        if (bossPhase == 2) {
            fireStaticFrom(boss, 200)
        }
    }
}

function fireStaticFrom (shooter: Sprite, range: number) {
    let dx = hero.x - shooter.x + randint(-12, 12)
    let dy = hero.y - shooter.y
    let distance = Math.sqrt(dx * dx + dy * dy)
    if (distance < range && distance > 0) {
        let shot = sprites.createProjectileFromSprite(assets.image`static`, shooter, dx / distance * 60, dy / distance * 60)
        shot.setKind(SpriteKind.EnemyShot)
        shot.setFlag(SpriteFlag.DestroyOnWall, true)
    }
}

// =========================================================
//  THE HUSH
// =========================================================
function startBoss () {
    bossAlive = true
    bossPhase = 1
    bossHits = 0
    bossHealth = 3
    lastOfferMade = false
    boss.setBounceOnWall(true)
    boss.vx = 30
    boss.vy = 20
    spawnNodes()
}

function spawnNodes () {
    for (let socket of tiles.getTilesByType(assets.tile`nodeSocket`)) {
        let node = sprites.create(assets.image`nodeOrb`, SpriteKind.Node)
        tiles.placeOnTile(node, socket)
    }
    nodesLeft = sprites.allOfKind(SpriteKind.Node).length
}

sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Node, function (sprite, otherSprite) {
    sprites.destroy(sprite)
    sprites.destroy(otherSprite)
    nodesLeft += -1
    music.play(music.melodyPlayable(music.smallCrash), music.PlaybackMode.InBackground)
    if (nodesLeft == 0) {
        kit.sayText("Shield's down! Hit it!", 1500, false)
    }
})

sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Boss, function (sprite, otherSprite) {
    sprites.destroy(sprite)
    if (nodesLeft > 0) {
        music.play(music.melodyPlayable(music.thump), music.PlaybackMode.InBackground)
    } else {
        bossHits += 1
        scene.cameraShake(3, 200)
        music.play(music.melodyPlayable(music.bigCrash), music.PlaybackMode.InBackground)
        if (bossHits >= bossHealth) {
            if (mode == "battle") {
                battleBossDown()
            } else if (bossPhase == 1) {
                bossPhase = 2
                bossHits = 0
                hushSays("Recalibrating. You will be corrected.")
                spawnNodes()
                boss.vx = boss.vx * 1.5
                boss.vy = boss.vy * 1.5
            } else {
                defeatBoss()
            }
        }
    }
})

sprites.onOverlap(SpriteKind.Player, SpriteKind.Boss, function (sprite, otherSprite) {
    if (playing) {
        bounceHero()
        hurtHero()
    }
})

function defeatBoss () {
    playing = false
    bossAlive = false
    sprites.destroyAllSpritesOfKind(SpriteKind.EnemyShot)
    let lastX = boss.x
    let lastY = boss.y
    sprites.destroy(boss)
    scene.cameraShake(8, 1500)
    music.play(music.melodyPlayable(music.bigCrash), music.PlaybackMode.UntilDone)
    pause(1600)
    let lastEcho = sprites.create(assets.image`drone1`, SpriteKind.Decor)
    lastEcho.setPosition(lastX, lastY)
    game.showLongText("The Hush collapses into one flickering Echo.", DialogLayout.Bottom)
    lastEcho.sayText("...insufficient...", 2000, false)
    pause(2000)
    if (game.ask("DESTROY THE LAST ECHO?", "A = destroy   B = leave it")) {
        sprites.destroy(lastEcho)
        piperSays("You don't get to measure anyone again.")
    } else {
        lastEcho.vy = -20
        piperSays("You're not worth the shot.")
    }
    kitSays("For the record, the odds were 0.3%.")
    piperSays("Then I was the 0.3.")
    kitSays("...I'm putting that on a mug.")
    game.splash("LOGS RECOVERED", "" + logsFound + " of 3")
    motorOff()
    game.setGameOverMessage(true, "THE LUMEN FLIES HOME.")
    game.gameOver(true)
}

// =========================================================
//  BATTLE ROYALE
//  Endless waves. Every wave has more Echoes, faster Echoes,
//  more drones and quicker shots. Every few waves the Hush comes.
// =========================================================
function startBattle () {
    mode = "battle"
    playing = false
    clearLevel()
    resetHero()
    scene.setBackgroundColor(15)
    tiles.setCurrentTilemap(tilemap`arena`)
    placeThings()
    respawnX = hero.x
    respawnY = hero.y
    kit.setPosition(hero.x - 14, hero.y - 14)
    wave = 0
    bossesBeaten = 0
    info.setScore(0)
    info.setLife(HEARTS)
    game.splash("BATTLE ROYALE", "How long can you last?")
    startWave()
}

function startWave () {
    wave += 1
    waveKills = 0
    spawned = 0
    echoSpeed = ECHO_SPEED + 4 * wave
    nextSpawnAt = game.runtime() + 1000
    if (wave % BOSS_EVERY == 0) {
        waveTarget = 1
        game.splash("WAVE " + wave, "THE HUSH IS HERE")
        spawnBattleBoss()
    } else {
        waveTarget = FIRST_WAVE_ECHOES + EXTRA_ECHOES_PER_WAVE * (wave - 1)
        game.splash("WAVE " + wave, "DESTROY " + waveTarget + " ECHOES")
    }
    waitForRelease()
    playing = true
}

game.onUpdateInterval(200, function () {
    if (playing && mode == "battle") {
        spawnEchoes()
    }
})

function spawnEchoes () {
    let onScreen = sprites.allOfKind(SpriteKind.Enemy).length + sprites.allOfKind(SpriteKind.Drone).length
    if (!(bossAlive) && spawned < waveTarget && onScreen < 3 + wave && game.runtime() > nextSpawnAt) {
        spawned += 1
        nextSpawnAt = game.runtime() + Math.max(500, 2200 - 150 * wave)
        if (Math.percentChance(Math.min(60, 10 * wave))) {
            spawnDrone(airSpots._pickRandom())
        } else {
            spawnWalker(groundSpots._pickRandom())
        }
    }
}

function echoDestroyed () {
    if (mode == "battle") {
        info.changeScoreBy(1)
        waveKills += 1
        if (waveKills >= waveTarget) {
            waveCleared()
        } else {
            kit.sayText("" + (waveTarget - waveKills) + " left", 1000, false)
        }
    }
}

function spawnBattleBoss () {
    boss = sprites.create(assets.image`hush1`, SpriteKind.Boss)
    tiles.placeOnTile(boss, bossSpots._pickRandom())
    // the Hush drifts through walls straight at Piper
    boss.setFlag(SpriteFlag.GhostThroughWalls, true)
    bossSpeed = 20 + 5 * bossesBeaten
    boss.follow(hero, bossSpeed)
    bossAlive = true
    bossPhase = 2
    bossHits = 0
    bossHealth = 6 + 3 * bossesBeaten
    nodesLeft = 0
}

function battleBossDown () {
    bossAlive = false
    sprites.destroy(boss)
    bossesBeaten += 1
    info.changeScoreBy(10)
    waveCleared()
}

function waveCleared () {
    playing = false
    sprites.destroyAllSpritesOfKind(SpriteKind.EnemyShot)
    music.play(music.melodyPlayable(music.powerUp), music.PlaybackMode.InBackground)
    if (info.life() < MAX_HEARTS) {
        info.changeLifeBy(1)
    }
    kit.sayText("Wave " + wave + " cleared. +1 heart.", 1500, false)
    pause(1500)
    startWave()
}

// =========================================================
//  ANIMATION
//  Every few moments, flip each moving thing to its next picture.
// =========================================================
game.onUpdateInterval(150, function () {
    animateSprites()
    stopBuzz()
})

function animateSprites () {
    frame += 1
    let shardPictures = [assets.image`shard1`, assets.image`shard2`, assets.image`shard3`, assets.image`shard2`]
    for (let shard2 of sprites.allOfKind(SpriteKind.Shard)) {
        shard2.setImage(shardPictures[frame % 4])
    }
    for (let walker6 of sprites.allOfKind(SpriteKind.Enemy)) {
        if (frame % 2 == 0) {
            walker6.setImage(assets.image`walker1`)
        } else {
            walker6.setImage(assets.image`walker2`)
        }
    }
    for (let drone6 of sprites.allOfKind(SpriteKind.Drone)) {
        if (frame % 2 == 0) {
            drone6.setImage(assets.image`drone1`)
        } else {
            drone6.setImage(assets.image`drone2`)
        }
    }
    if (frame % 4 == 0) {
        kit.setImage(assets.image`kit2`)
    } else {
        kit.setImage(assets.image`kit1`)
    }
    if (mode == "story" && shardsLeft == 0) {
        let portalPictures = [assets.image`portalOpen1`, assets.image`portalOpen2`, assets.image`portalOpen3`]
        for (let gate of sprites.allOfKind(SpriteKind.Portal)) {
            gate.setImage(portalPictures[frame % 3])
        }
    }
    if (bossAlive) {
        if (nodesLeft > 0) {
            boss.setImage(shieldPictures[frame % 2])
        } else {
            if (frame % 2 == 0) {
                boss.setImage(assets.image`hush1`)
            } else {
                boss.setImage(assets.image`hush2`)
            }
        }
    }
}

// =========================================================
//  TITLE AND START
// =========================================================
game.setDialogFrame(assets.image`dialogFrame`)
game.setDialogTextColor(1)
hero = sprites.create(assets.image`heroIdleR`, SpriteKind.Player)
scene.cameraFollowSprite(hero)
kit = sprites.create(assets.image`kit1`, SpriteKind.Helper)
kit.setFlag(SpriteFlag.Ghost, true)
keyIcon = sprites.create(assets.image`keycard`, SpriteKind.Helper)
keyIcon.setFlag(SpriteFlag.RelativeToCamera, true)
keyIcon.setFlag(SpriteFlag.Ghost, true)
keyIcon.setPosition(102, 5)
jetFlame = sprites.create(assets.image`jetFlame1`, SpriteKind.Helper)
jetFlame.setFlag(SpriteFlag.Ghost, true)
jetFlame.z = -1
gaugePicture = image.create(24, 5)
fuelGauge = sprites.create(gaugePicture, SpriteKind.Helper)
fuelGauge.setFlag(SpriteFlag.RelativeToCamera, true)
fuelGauge.setFlag(SpriteFlag.Ghost, true)
fuelGauge.setPosition(80, 5)
// Make the left-facing pictures by flipping the right-facing ones
// (stored pictures take up memory on the console; flipped copies are made when the game starts)
let rightPictures = [assets.image`heroIdleR`, assets.image`heroWalkR1`, assets.image`heroWalkR2`, assets.image`heroJumpR`]
for (let picture of rightPictures) {
    heroPictures.push(picture)
}
for (let picture2 of rightPictures) {
    let leftPicture = picture2.clone()
    leftPicture.flipX()
    heroPictures.push(leftPicture)
}
flamePictures = [assets.image`jetFlame1`, assets.image`jetFlame2`]
tealSwitchPicture = assets.image`switchA`.clone()
tealSwitchPicture.replace(10, 6)
tealSwitchPicture.replace(14, 8)
// The Hush's shield: the same two pictures with the violet glow turned teal
for (let hushPicture of [assets.image`hush1`, assets.image`hush2`]) {
    let shielded = hushPicture.clone()
    shielded.replace(10, 6)
    shieldPictures.push(shielded)
}
logo = sprites.create(assets.image`titleLogo`, SpriteKind.Helper)
logo.setFlag(SpriteFlag.RelativeToCamera, true)
logo.setFlag(SpriteFlag.Ghost, true)
logo.setPosition(80, 22)
logo.scale = 2
subtitle = sprites.create(assets.image`titleSub`, SpriteKind.Helper)
subtitle.setFlag(SpriteFlag.RelativeToCamera, true)
subtitle.setFlag(SpriteFlag.Ghost, true)
subtitle.setPosition(80, 38)
hideCrew()
loadProgress()
loadVibration()
tiles.setCurrentTilemap(tilemap`menu`)
scene.setBackgroundColor(15)
let pressA = sprites.create(image.create(1, 1), SpriteKind.MenuItem)
pressA.setFlag(SpriteFlag.RelativeToCamera, true)
pressA.setPosition(80, 96)
pressA.sayText("PRESS A")
music.play(music.stringPlayable("A3 C4 E4 D4 C4 - E4 A4 G4 E4 D4 - C4 D4 B3 - ", 90), music.PlaybackMode.LoopingInBackground)
while (!(controller.A.isPressed())) {
    pause(20)
}
sprites.destroy(pressA)
mainMenu()
