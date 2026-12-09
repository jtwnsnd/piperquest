// =========================================================
//  PIPER QUEST: ECHOES
//  Left/Right: move   hold A: jetpack   B: laser   DOWN: use terminals
//  MENU: pause menu
//
//  The survey ship Lumen is wrecked. Its core is scattered across
//  five worlds, and the Hush wants what's left of it.
// =========================================================

namespace SpriteKind {
    export const Shard = SpriteKind.create()
    export const Portal = SpriteKind.create()
    export const Drone = SpriteKind.create()
    export const EnemyShot = SpriteKind.create()
    export const Key = SpriteKind.create()
    export const Switch = SpriteKind.create()
    export const Pad = SpriteKind.create()
    export const Terminal = SpriteKind.create()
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
let playing = false
let levelDone = false
let shardsLeft = 0
let facingRight = true
let gravityUp = false
let heroLook = ""
let safeUntil = 0
let padReadyAt = 0
let useReadyAt = 0
let hintReadyAt = 0
let nextVolleyAt = 0
let respawnX = 0
let respawnY = 0
let hasKey = false
let violetSolid = true
let codeSolved = false
let wrongCodes = 0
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
let portal: Sprite = null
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

// =========================================================
//  MENUS (d-pad to move, A to pick, B to go back)
// =========================================================
// Wait until every button is let go, so one press only counts once
function waitForRelease () {
    while (controller.A.isPressed() || controller.B.isPressed() || controller.up.isPressed() || controller.down.isPressed() || controller.left.isPressed() || controller.right.isPressed() || controller.menu.isPressed()) {
        pause(20)
    }
}

// Shows a list of option pictures. Returns the number picked
// (0 = first), or -1 if B was pressed.
function chooseOption (options: Image[], top: number): number {
    waitForRelease()
    for (let index = 0; index <= options.length - 1; index++) {
        let item = sprites.create(options[index], SpriteKind.MenuItem)
        item.setFlag(SpriteFlag.RelativeToCamera, true)
        item.setPosition(80, top + index * 12)
        item.z = 100
    }
    let cursor = sprites.create(assets.image`menuCursor`, SpriteKind.MenuItem)
    cursor.setFlag(SpriteFlag.RelativeToCamera, true)
    cursor.z = 101
    let selected = 0
    let choice = -2
    while (choice == -2) {
        cursor.setPosition(23, top + selected * 12)
        if (controller.up.isPressed() && selected > 0) {
            selected += -1
            waitForRelease()
        } else if (controller.down.isPressed() && selected < options.length - 1) {
            selected += 1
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
    scene.setBackgroundImage(assets.image`bgMenu`)
    tiles.setCurrentTilemap(tilemap`menu`)
    let picking = true
    while (picking) {
        let choice = chooseOption([assets.image`optStory`, assets.image`optBattle`], 60)
        if (choice == 0) {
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
    let worldLabels = [assets.image`optWorld1`, assets.image`optWorld2`, assets.image`optWorld3`, assets.image`optWorld4`, assets.image`optWorld5`, assets.image`optWorld6`]
    let options: Image[] = []
    for (let index2 = 0; index2 <= 5; index2++) {
        if (index2 + 1 <= unlockedLevel) {
            options.push(worldLabels[index2])
        } else {
            options.push(assets.image`optLocked`)
        }
    }
    let world = -1
    while (world == -1) {
        let choice = chooseOption(options, 48)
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

// The MENU button pauses the game
controller.menu.onEvent(ControllerButtonEvent.Pressed, function () {
    if (playing) {
        pauseMenu()
    }
})

function pauseMenu () {
    freezePlay()
    let choice = chooseOption([assets.image`optResume`, assets.image`optRestart`, assets.image`optQuit`], 48)
    if (choice == 1) {
        info.setLife(HEARTS)
        if (mode == "battle") {
            startBattle()
        } else {
            startLevel()
        }
    } else if (choice == 2) {
        mainMenu()
    } else {
        resumePlay()
    }
}

// Stop everything moving while a menu or the code dial is open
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
        scene.setBackgroundImage(assets.image`bgTitle`)
        game.showLongText("SHIP COMPUTER: Core destroyed. Hull breached. Probability of restoring the Lumen: 0.3%.", DialogLayout.Bottom)
        kitSays("Good news: you're alive. Bad news: everything else.")
        kitSays("The core blew apart across five worlds. Recover every shard, rebuild it, fly home. Simple. Ha.")
        hushSays("Small ship. Small crew. Inferior. Lie still and you will be... improved.")
        piperSays("Pass.")
    }
    startLevel()
}

function levelIntro () {
    if (level == 1) {
        game.splash("WORLD 1", "THE GREEN MOON")
        kitSays("Controls check. Hold A to fly. The jetpack refills when you land. B fires. DOWN uses terminals. MENU pauses. Try not to shoot me.")
        kitSays("Every shard we recover brings a ship system back online. Find them all and the gate opens.")
    } else if (level == 2) {
        game.splash("WORLD 2", "THE CRYSTAL CAVES")
        kitSays("See those switches? Shoot one and the violet and teal blocks swap. One colour is solid, never both.")
    } else if (level == 3) {
        game.splash("WORLD 3", "DRIFT STATION")
        kitSays("The bulkhead wants a three-digit code. Someone painted digits on the walls. The dots say which place each digit goes.")
        kitSays("Fun fact: I was rated 'defective, excessive personality'. They kept me anyway. Best decision they ever made.")
    } else if (level == 4) {
        game.splash("WORLD 4", "THE UNDERTOW")
        kitSays("Gravity pads. Step on one and the ceiling becomes the floor. The jetpack always pushes you away from whatever you're standing on.")
    } else if (level == 5) {
        game.splash("WORLD 5", "THE MOTHERSHIP")
        hushSays("You persist. Persistence is a malfunction.")
        kitSays("Its own ship. The last shards are in here. The door wants our hull number. Hope you were paying attention when we crashed.")
    } else {
        game.splash("THE HUSH", "")
        hushSays("Unworthy. Inferior. Inevitable.")
        kitSays("Three nodes feed its shield. Shoot the nodes, then shoot it. Tactical genius, I know.")
        offerAssimilation("Last offer. Join us. You lose nothing but yourself.", "That's everything.")
    }
}

function levelOutro () {
    if (level == 1) {
        kitSays("Navigation restored. Odds revised: 2%. That's almost seven times better. Stay humble.")
    } else if (level == 2) {
        kitSays("Shields online. Odds: 9%. I checked the maths twice. Still bad. Less bad.")
    } else if (level == 3) {
        kitSays("Life support restored. Odds: 21%. Breathing is overrated, but I'm glad you're doing it.")
    } else if (level == 4) {
        kitSays("Engines online. Odds: 38%. I would celebrate, but I'm programmed not to.")
    } else {
        offerAssimilation("Stop. Join us. Become worthy. You will no longer be Piper.", "I like being Piper.")
        kitSays("Core assembled. Odds: 61%. The Hush is the only thing between us and home. Of course it is.")
    }
}

// The Hush offers to take Piper in. Saying yes ends the game.
function offerAssimilation (offer: string, refusal: string) {
    hushSays(offer)
    pause(500)
    if (game.ask("JOIN THE HUSH?", "A = join   B = refuse")) {
        hushSays("Welcome. You are... sufficient. The Lumen goes dark.")
        game.setGameOverMessage(false, "ASSIMILATED.")
        game.gameOver(false)
    } else {
        piperSays(refusal)
    }
}

function readLog () {
    if (level == 1) {
        game.showLongText("LOG / Survey ship Meridian, day 3: Something answered our signal. It called us 'insufficient'. We laughed. We stopped laughing.", DialogLayout.Center)
    } else if (level == 2) {
        game.showLongText("LOG / Meridian, day 9: It takes ships apart and keeps the crews. It calls joining an upgrade. Kessler went over. He doesn't use his name any more.", DialogLayout.Center)
    } else if (level == 3) {
        game.showLongText("LOG / Station Vael: The Hush doesn't hate anything. It measures. And everything it measures comes up short.", DialogLayout.Center)
    } else if (level == 4) {
        game.showLongText("LOG / Undertow relay: Its drones bend gravity. The captain says we can't win. The captain is probably right.", DialogLayout.Center)
    } else {
        game.showLongText("LOG / Unknown: Every ship it found either joined it or broke. In all those years, not one of them simply refused.", DialogLayout.Center)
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
    codeSolved = false
    wrongCodes = 0
    logRead = false
    if (level > unlockedLevel) {
        unlockedLevel = level
        saveProgress()
    }
    if (level == 1) {
        scene.setBackgroundImage(assets.image`bgMoon`)
        tiles.setCurrentTilemap(tilemap`level1`)
    } else if (level == 2) {
        scene.setBackgroundImage(assets.image`bgCave`)
        tiles.setCurrentTilemap(tilemap`level2`)
    } else if (level == 3) {
        scene.setBackgroundImage(assets.image`bgStation`)
        tiles.setCurrentTilemap(tilemap`level3`)
    } else if (level == 4) {
        scene.setBackgroundImage(assets.image`bgAbyss`)
        tiles.setCurrentTilemap(tilemap`level4`)
    } else if (level == 5) {
        scene.setBackgroundImage(assets.image`bgHive`)
        tiles.setCurrentTilemap(tilemap`level5`)
    } else {
        scene.setBackgroundImage(assets.image`bgHive`)
        tiles.setCurrentTilemap(tilemap`level6`)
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
    gravityUp = false
    hero.ay = GRAVITY
    hero.setVelocity(0, 0)
    heroLook = ""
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
    sprites.destroyAllSpritesOfKind(SpriteKind.Pad)
    sprites.destroyAllSpritesOfKind(SpriteKind.Terminal)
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
    for (let spot2 of tiles.getTilesByType(assets.tile`shardSpot`)) {
        let shard = sprites.create(assets.image`shard1`, SpriteKind.Shard)
        animation.runImageAnimation(shard, [assets.image`shard1`, assets.image`shard2`, assets.image`shard3`, assets.image`shard2`], 150, true)
        tiles.placeOnTile(shard, spot2)
        tiles.setTileAt(spot2, assets.tile`transparency16`)
    }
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
    for (let spot5 of tiles.getTilesByType(assets.tile`portalSpot`)) {
        portal = sprites.create(assets.image`portalClosed`, SpriteKind.Portal)
        tiles.placeOnTile(portal, spot5)
        tiles.setTileAt(spot5, assets.tile`transparency16`)
    }
    for (let spot6 of tiles.getTilesByType(assets.tile`keySpot`)) {
        let keycard = sprites.create(assets.image`keycard`, SpriteKind.Key)
        tiles.placeOnTile(keycard, spot6)
        tiles.setTileAt(spot6, assets.tile`transparency16`)
    }
    for (let spot7 of tiles.getTilesByType(assets.tile`switchSpot`)) {
        let colourSwitch = sprites.create(assets.image`switchA`, SpriteKind.Switch)
        tiles.placeOnTile(colourSwitch, spot7)
        tiles.setTileAt(spot7, assets.tile`transparency16`)
    }
    for (let spot8 of tiles.getTilesByType(assets.tile`padSpot`)) {
        let pad = sprites.create(assets.image`padFloor`, SpriteKind.Pad)
        tiles.placeOnTile(pad, spot8)
        tiles.setTileAt(spot8, assets.tile`transparency16`)
    }
    for (let spot9 of tiles.getTilesByType(assets.tile`padTopSpot`)) {
        let pad2 = sprites.create(assets.image`padCeiling`, SpriteKind.Pad)
        tiles.placeOnTile(pad2, spot9)
        tiles.setTileAt(spot9, assets.tile`transparency16`)
    }
    for (let spot10 of tiles.getTilesByType(assets.tile`termSpot`)) {
        let terminal = sprites.create(assets.image`codeTerm`, SpriteKind.Terminal)
        tiles.placeOnTile(terminal, spot10)
        tiles.setTileAt(spot10, assets.tile`transparency16`)
    }
    for (let spot11 of tiles.getTilesByType(assets.tile`logSpot`)) {
        let logTerminal = sprites.create(assets.image`logTerm`, SpriteKind.Log)
        tiles.placeOnTile(logTerminal, spot11)
        tiles.setTileAt(spot11, assets.tile`transparency16`)
    }
    for (let spot12 of tiles.getTilesByType(assets.tile`beaconSpot`)) {
        let beacon = sprites.create(assets.image`beaconOff`, SpriteKind.Beacon)
        tiles.placeOnTile(beacon, spot12)
        tiles.setTileAt(spot12, assets.tile`transparency16`)
    }
    for (let spot13 of tiles.getTilesByType(assets.tile`wreckSpot`)) {
        let wreck = sprites.create(assets.image`wreck`, SpriteKind.Decor)
        tiles.placeOnTile(wreck, spot13)
        tiles.setTileAt(spot13, assets.tile`transparency16`)
    }
    for (let spot14 of tiles.getTilesByType(assets.tile`bossSpot`)) {
        bossSpots.push(spot14)
        tiles.setTileAt(spot14, assets.tile`transparency16`)
        if (mode == "story") {
            boss = sprites.create(assets.image`hushShield1`, SpriteKind.Boss)
            tiles.placeOnTile(boss, spot14)
            startBoss()
        }
    }
    shardsLeft = sprites.allOfKind(SpriteKind.Shard).length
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
        // push away from whatever Piper is standing on
        if (gravityUp) {
            hero.vy = JET_SPEED
        } else {
            hero.vy = 0 - JET_SPEED
        }
    } else if (onGround()) {
        fuel = Math.min(JET_FUEL, fuel + JET_REFILL)
    }
    jetFlame.setFlag(SpriteFlag.Invisible, !(thrusting))
    if (thrusting) {
        if (gravityUp) {
            if (game.runtime() % 200 < 100) {
                jetFlame.setImage(assets.image`jetFlame1U`)
            } else {
                jetFlame.setImage(assets.image`jetFlame2U`)
            }
        } else {
            if (game.runtime() % 200 < 100) {
                jetFlame.setImage(assets.image`jetFlame1`)
            } else {
                jetFlame.setImage(assets.image`jetFlame2`)
            }
        }
    }
    fuelGauge.setImage(fuelImage(Math.round(fuel * 10 / JET_FUEL)))
}

function fuelImage (level: number): Image {
    let pictures2 = [assets.image`fuel0`, assets.image`fuel1`, assets.image`fuel2`, assets.image`fuel3`, assets.image`fuel4`, assets.image`fuel5`, assets.image`fuel6`, assets.image`fuel7`, assets.image`fuel8`, assets.image`fuel9`, assets.image`fuel10`]
    return pictures2[level]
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
    if (gravityUp) {
        laser.y = hero.y - 2
    } else {
        laser.y = hero.y + 2
    }
    laser.setFlag(SpriteFlag.DestroyOnWall, true)
    music.play(music.melodyPlayable(music.pewPew), music.PlaybackMode.InBackground)
}

// Is Piper standing on something? (the ceiling counts when gravity is flipped)
function onGround (): boolean {
    if (gravityUp) {
        return hero.isHittingTile(CollisionDirection.Top)
    }
    return hero.isHittingTile(CollisionDirection.Bottom)
}

function flipGravity () {
    gravityUp = !(gravityUp)
    if (gravityUp) {
        hero.ay = 0 - GRAVITY
    } else {
        hero.ay = GRAVITY
    }
    hero.vy = 0
    music.play(music.melodyPlayable(music.sonar), music.PlaybackMode.InBackground)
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
    if (gravityUp) {
        kitY = hero.y + 14
    }
    kit.x += (kitX - kit.x) / 8
    kit.y += (kitY - kit.y) / 8
    // the jetpack flame sits under the pack on Piper's back
    if (facingRight) {
        jetFlame.x = hero.x - 5
    } else {
        jetFlame.x = hero.x + 5
    }
    if (gravityUp) {
        jetFlame.y = hero.y - 5
    } else {
        jetFlame.y = hero.y + 5
    }
    updateHeroLook()
}

// Pick the right picture for what Piper is doing
function updateHeroLook () {
    let look = "Idle"
    if (!(onGround())) {
        look = "Jump"
    } else if (hero.vx != 0) {
        look = "Walk"
    }
    if (facingRight) {
        look = look + "R"
    } else {
        look = look + "L"
    }
    if (gravityUp) {
        look = look + "U"
    }
    if (look != heroLook) {
        heroLook = look
        animation.stopAnimation(animation.AnimationTypes.All, hero)
        if (look == "IdleR") {
            hero.setImage(assets.image`heroIdleR`)
        } else if (look == "IdleL") {
            hero.setImage(assets.image`heroIdleL`)
        } else if (look == "JumpR") {
            hero.setImage(assets.image`heroJumpR`)
        } else if (look == "JumpL") {
            hero.setImage(assets.image`heroJumpL`)
        } else if (look == "WalkR") {
            animation.runImageAnimation(hero, [assets.image`heroWalkR1`, assets.image`heroIdleR`, assets.image`heroWalkR2`, assets.image`heroIdleR`], 100, true)
        } else if (look == "WalkL") {
            animation.runImageAnimation(hero, [assets.image`heroWalkL1`, assets.image`heroIdleL`, assets.image`heroWalkL2`, assets.image`heroIdleL`], 100, true)
        } else if (look == "IdleRU") {
            hero.setImage(assets.image`heroIdleRU`)
        } else if (look == "IdleLU") {
            hero.setImage(assets.image`heroIdleLU`)
        } else if (look == "JumpRU") {
            hero.setImage(assets.image`heroJumpRU`)
        } else if (look == "JumpLU") {
            hero.setImage(assets.image`heroJumpLU`)
        } else if (look == "WalkRU") {
            animation.runImageAnimation(hero, [assets.image`heroWalkR1U`, assets.image`heroIdleRU`, assets.image`heroWalkR2U`, assets.image`heroIdleRU`], 100, true)
        } else {
            animation.runImageAnimation(hero, [assets.image`heroWalkL1U`, assets.image`heroIdleLU`, assets.image`heroWalkL2U`, assets.image`heroIdleLU`], 100, true)
        }
    }
}

// Ouch! Lose a heart, then blink for a moment so Piper can escape
function hurtHero () {
    if (playing && game.runtime() > safeUntil) {
        safeUntil = game.runtime() + 1500
        info.changeLifeBy(-1)
        scene.cameraShake(4, 300)
        music.play(music.melodyPlayable(music.powerDown), music.PlaybackMode.InBackground)
        if (mode == "story" && level == 6 && bossPhase == 2 && info.life() == 1 && !(lastOfferMade)) {
            lastOfferMade = true
            offerAssimilation("You are failing. Join us, and the struggle ends.", "Not today.")
        }
    }
}

// Out of hearts: in the story, go back to the last checkpoint.
// In Battle Royale, it's game over.
info.onLifeZero(function () {
    if (mode == "battle") {
        game.setGameOverMessage(false, "REACHED WAVE " + wave)
        game.gameOver(false)
    } else {
        respawn()
        kit.sayText(KIT_QUIPS._pickRandom(), 1500, false)
    }
})

function respawn () {
    gravityUp = false
    hero.ay = GRAVITY
    hero.setPosition(respawnX, respawnY)
    hero.vy = 0
    heroLook = ""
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
scene.onOverlapTile(SpriteKind.Player, assets.tile`hazardTop`, function (sprite, location) {
    hero.vy = BOUNCE_SPEED
    hurtHero()
})

sprites.onOverlap(SpriteKind.Player, SpriteKind.Pad, function (sprite, otherSprite) {
    if (game.runtime() > padReadyAt) {
        padReadyAt = game.runtime() + 700
        flipGravity()
    }
})

// =========================================================
//  SHARDS AND THE EXIT GATE
// =========================================================
sprites.onOverlap(SpriteKind.Player, SpriteKind.Shard, function (sprite, otherSprite) {
    sprites.destroy(otherSprite, effects.halo, 300)
    info.changeScoreBy(1)
    shardsLeft += -1
    music.play(music.melodyPlayable(music.baDing), music.PlaybackMode.InBackground)
    if (shardsLeft == 0) {
        animation.runImageAnimation(portal, [assets.image`portalOpen1`, assets.image`portalOpen2`, assets.image`portalOpen3`], 120, true)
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
    } else if (tiles.tileAtLocationEquals(location, assets.tile`codeDoor`) && game.runtime() > hintReadyAt) {
        hintReadyAt = game.runtime() + 2500
        hero.sayText("Needs a code.", 1500, false)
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
            colourSwitch2.setImage(assets.image`switchB`)
        }
    }
    music.play(music.melodyPlayable(music.zapped), music.PlaybackMode.InBackground)
    // a block appeared inside Piper? back to the checkpoint
    if (tiles.tileAtLocationIsWall(hero.tilemapLocation())) {
        respawn()
    }
}

// Terminals: stand in front and press DOWN
sprites.onOverlap(SpriteKind.Player, SpriteKind.Terminal, function (sprite, otherSprite) {
    if (playing && !(codeSolved) && game.runtime() > useReadyAt) {
        if (controller.down.isPressed()) {
            useReadyAt = game.runtime() + 1000
            useTerminal()
        } else if (game.runtime() > hintReadyAt) {
            hintReadyAt = game.runtime() + 2500
            otherSprite.sayText("DOWN: use", 1200, false)
        }
    }
})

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

function accessCode (): number {
    if (level == 5) {
        return 472
    }
    return 386
}

function useTerminal () {
    freezePlay()
    let answer = enterCode()
    if (answer == accessCode()) {
        codeSolved = true
        openDoors(assets.tile`codeDoor`)
        kit.sayText("Access granted. Show-off.", 1500, false)
    } else if (answer >= 0) {
        wrongCodes += 1
        music.play(music.melodyPlayable(music.buzzer), music.PlaybackMode.InBackground)
        if (wrongCodes >= 2) {
            if (level == 5) {
                kitSays("Our hull number. It's painted on the Lumen. Big pink digits. Next to the hole.")
            } else {
                kitSays("Three signs on this station. One dot means first digit, two dots second, three dots third.")
            }
        } else {
            hero.sayText("ACCESS DENIED", 1200, false)
        }
    }
    resumePlay()
}

// The code dial: LEFT/RIGHT pick a digit, UP/DOWN change it,
// A tries the code, B walks away. Returns -1 for B.
function enterCode (): number {
    waitForRelease()
    let digits = [0, 0, 0]
    let frame = sprites.create(assets.image`dialFrame`, SpriteKind.MenuItem)
    frame.setFlag(SpriteFlag.RelativeToCamera, true)
    frame.setPosition(80, 60)
    frame.z = 100
    let digitSprites: Sprite[] = []
    for (let index3 = 0; index3 <= 2; index3++) {
        let digitSprite = sprites.create(digitImage(0), SpriteKind.MenuItem)
        digitSprite.setFlag(SpriteFlag.RelativeToCamera, true)
        digitSprite.setPosition(56 + index3 * 24, 62)
        digitSprite.z = 101
        digitSprites.push(digitSprite)
    }
    let selector = sprites.create(assets.image`dialSelect`, SpriteKind.MenuItem)
    selector.setFlag(SpriteFlag.RelativeToCamera, true)
    selector.z = 102
    let place = 0
    let result = -2
    while (result == -2) {
        selector.setPosition(56 + place * 24, 62)
        if (controller.left.isPressed() && place > 0) {
            place += -1
            waitForRelease()
        } else if (controller.right.isPressed() && place < 2) {
            place += 1
            waitForRelease()
        } else if (controller.up.isPressed()) {
            digits[place] = (digits[place] + 1) % 10
            digitSprites[place].setImage(digitImage(digits[place]))
            waitForRelease()
        } else if (controller.down.isPressed()) {
            digits[place] = (digits[place] + 9) % 10
            digitSprites[place].setImage(digitImage(digits[place]))
            waitForRelease()
        } else if (controller.A.isPressed()) {
            result = digits[0] * 100 + digits[1] * 10 + digits[2]
            waitForRelease()
        } else if (controller.B.isPressed()) {
            result = -1
            waitForRelease()
        }
        pause(20)
    }
    sprites.destroyAllSpritesOfKind(SpriteKind.MenuItem)
    return result
}

function digitImage (digit: number): Image {
    let pictures = [assets.image`digit0`, assets.image`digit1`, assets.image`digit2`, assets.image`digit3`, assets.image`digit4`, assets.image`digit5`, assets.image`digit6`, assets.image`digit7`, assets.image`digit8`, assets.image`digit9`]
    return pictures[digit]
}

// =========================================================
//  ECHOES
// =========================================================
function spawnWalker (spot: tiles.Location) {
    let walker3 = sprites.create(assets.image`walker1`, SpriteKind.Enemy)
    animation.runImageAnimation(walker3, [assets.image`walker1`, assets.image`walker2`], 250, true)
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
    animation.runImageAnimation(drone2, [assets.image`drone1`, assets.image`drone2`], 200, true)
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
    sprites.destroy(otherSprite, effects.disintegrate, 300)
    music.play(music.melodyPlayable(music.smallCrash), music.PlaybackMode.InBackground)
    echoDestroyed()
})
sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Drone, function (sprite, otherSprite) {
    sprites.destroy(sprite)
    sprites.destroy(otherSprite, effects.fire, 300)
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
    if (gravityUp) {
        hero.vy = 100
    } else {
        hero.vy = -100
    }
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
    animation.runImageAnimation(boss, [assets.image`hushShield1`, assets.image`hushShield2`], 200, true)
}

sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Node, function (sprite, otherSprite) {
    sprites.destroy(sprite)
    sprites.destroy(otherSprite, effects.fire, 300)
    nodesLeft += -1
    music.play(music.melodyPlayable(music.smallCrash), music.PlaybackMode.InBackground)
    if (nodesLeft == 0) {
        animation.runImageAnimation(boss, [assets.image`hush1`, assets.image`hush2`], 200, true)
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
                hushSays("Recalibrating. You will fall up.")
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

// In phase 2 the Hush keeps flipping gravity
game.onUpdateInterval(5000, function () {
    if (playing && mode == "story" && bossAlive && bossPhase == 2) {
        flipGravity()
        kit.sayText("Gravity!", 800, false)
    }
})

function defeatBoss () {
    playing = false
    bossAlive = false
    sprites.destroyAllSpritesOfKind(SpriteKind.EnemyShot)
    let lastX = boss.x
    let lastY = boss.y
    sprites.destroy(boss, effects.disintegrate, 1500)
    scene.cameraShake(8, 1500)
    music.play(music.melodyPlayable(music.bigCrash), music.PlaybackMode.UntilDone)
    pause(1600)
    let lastEcho = sprites.create(assets.image`drone1`, SpriteKind.Decor)
    animation.runImageAnimation(lastEcho, [assets.image`drone1`, assets.image`drone2`], 300, true)
    lastEcho.setPosition(lastX, lastY)
    game.showLongText("The Hush collapses... into one small, flickering Echo.", DialogLayout.Bottom)
    lastEcho.sayText("...insufficient...", 2000, false)
    pause(2000)
    if (game.ask("DESTROY THE LAST ECHO?", "A = destroy   B = leave it")) {
        sprites.destroy(lastEcho, effects.fire, 500)
        piperSays("You don't get to measure anyone again.")
    } else {
        lastEcho.vy = -20
        piperSays("You're not worth the shot.")
    }
    kitSays("For the record, the odds were 0.3%.")
    piperSays("Then I was the 0.3.")
    kitSays("...I'm putting that on a mug.")
    game.splash("LOGS RECOVERED", "" + logsFound + " of 5")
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
    scene.setBackgroundImage(assets.image`bgHive`)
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
    animation.runImageAnimation(boss, [assets.image`hush1`, assets.image`hush2`], 200, true)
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
    sprites.destroy(boss, effects.disintegrate, 800)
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
//  TITLE AND START
// =========================================================
game.setDialogFrame(assets.image`dialogFrame`)
game.setDialogTextColor(1)
hero = sprites.create(assets.image`heroIdleR`, SpriteKind.Player)
scene.cameraFollowSprite(hero)
kit = sprites.create(assets.image`kit1`, SpriteKind.Helper)
kit.setFlag(SpriteFlag.Ghost, true)
animation.runImageAnimation(kit, [assets.image`kit1`, assets.image`kit1`, assets.image`kit1`, assets.image`kit2`], 300, true)
keyIcon = sprites.create(assets.image`keycard`, SpriteKind.Helper)
keyIcon.setFlag(SpriteFlag.RelativeToCamera, true)
keyIcon.setFlag(SpriteFlag.Ghost, true)
keyIcon.setPosition(102, 5)
jetFlame = sprites.create(assets.image`jetFlame1`, SpriteKind.Helper)
jetFlame.setFlag(SpriteFlag.Ghost, true)
jetFlame.z = -1
fuelGauge = sprites.create(assets.image`fuel10`, SpriteKind.Helper)
fuelGauge.setFlag(SpriteFlag.RelativeToCamera, true)
fuelGauge.setFlag(SpriteFlag.Ghost, true)
fuelGauge.setPosition(80, 5)
hideCrew()
loadProgress()
tiles.setCurrentTilemap(tilemap`menu`)
scene.setBackgroundImage(assets.image`bgTitle`)
music.play(music.stringPlayable("A3 C4 E4 D4 C4 - E4 A4 G4 E4 D4 - C4 D4 B3 - ", 90), music.PlaybackMode.LoopingInBackground)
while (!(controller.A.isPressed())) {
    pause(20)
}
mainMenu()
