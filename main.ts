// =========================================================
//  PIPER QUEST - a space adventure
//  Move: left / right    Jump: A    Laser: B
//  Collect every star crystal to open the warp portal!
// =========================================================

namespace SpriteKind {
    export const Crystal = SpriteKind.create()
    export const Portal = SpriteKind.create()
    export const Zapper = SpriteKind.create()
    export const EnemyShot = SpriteKind.create()
}

// ---------- Try changing these numbers! ----------
let GRAVITY = 400
let JUMP_SPEED = 220
let RUN_SPEED = 70
let LASER_SPEED = 160
let ALIEN_SPEED = 25
let LIVES = 3

// ---------- Things the game keeps track of ----------
let level = 1
let crystalsLeft = 0
let facingRight = true
let heroLook = ""
let safeUntil = 0
let levelDone = false
let playing = false
let hero: Sprite = null
let portal: Sprite = null

// ---------- Start a level ----------
function loadLevel () {
    levelDone = false
    // clear away everything from the last level
    sprites.destroyAllSpritesOfKind(SpriteKind.Enemy)
    sprites.destroyAllSpritesOfKind(SpriteKind.Zapper)
    sprites.destroyAllSpritesOfKind(SpriteKind.Crystal)
    sprites.destroyAllSpritesOfKind(SpriteKind.Portal)
    sprites.destroyAllSpritesOfKind(SpriteKind.Projectile)
    sprites.destroyAllSpritesOfKind(SpriteKind.EnemyShot)
    if (level == 1) {
        scene.setBackgroundImage(assets.image`bgMoon`)
        tiles.setCurrentTilemap(tilemap`level1`)
    } else if (level == 2) {
        scene.setBackgroundImage(assets.image`bgCave`)
        tiles.setCurrentTilemap(tilemap`level2`)
    } else {
        scene.setBackgroundImage(assets.image`bgShip`)
        tiles.setCurrentTilemap(tilemap`level3`)
    }
    placeThings()
    if (level == 1) {
        game.splash("Level 1", "The Green Moon")
    } else if (level == 2) {
        game.splash("Level 2", "The Crystal Caves")
    } else {
        game.splash("Level 3", "The Alien Mothership")
    }
}

// The level maps have special "spot" tiles that show where things go.
// Here we swap each spot for the real sprite.
function placeThings () {
    for (let startTile of tiles.getTilesByType(assets.tile`startSpot`)) {
        tiles.placeOnTile(hero, startTile)
        tiles.setTileAt(startTile, assets.tile`transparency16`)
    }
    for (let crystalTile of tiles.getTilesByType(assets.tile`crystalSpot`)) {
        let crystal = sprites.create(assets.image`crystal1`, SpriteKind.Crystal)
        animation.runImageAnimation(crystal, [assets.image`crystal1`, assets.image`crystal2`, assets.image`crystal3`, assets.image`crystal2`], 150, true)
        tiles.placeOnTile(crystal, crystalTile)
        tiles.setTileAt(crystalTile, assets.tile`transparency16`)
    }
    for (let blobTile of tiles.getTilesByType(assets.tile`blobSpot`)) {
        let blob = sprites.create(assets.image`blob1`, SpriteKind.Enemy)
        animation.runImageAnimation(blob, [assets.image`blob1`, assets.image`blob2`], 300, true)
        tiles.placeOnTile(blob, blobTile)
        tiles.setTileAt(blobTile, assets.tile`transparency16`)
        blob.ay = GRAVITY
        blob.vx = ALIEN_SPEED
    }
    for (let zapperTile of tiles.getTilesByType(assets.tile`zapperSpot`)) {
        let zapper = sprites.create(assets.image`zapper1`, SpriteKind.Zapper)
        animation.runImageAnimation(zapper, [assets.image`zapper1`, assets.image`zapper2`], 200, true)
        tiles.placeOnTile(zapper, zapperTile)
        tiles.setTileAt(zapperTile, assets.tile`transparency16`)
    }
    for (let portalTile of tiles.getTilesByType(assets.tile`portalSpot`)) {
        portal = sprites.create(assets.image`portalClosed`, SpriteKind.Portal)
        tiles.placeOnTile(portal, portalTile)
        tiles.setTileAt(portalTile, assets.tile`transparency16`)
    }
    crystalsLeft = sprites.allOfKind(SpriteKind.Crystal).length
}

// ---------- Piper ----------
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    // only jump when standing on something
    if (playing && hero.isHittingTile(CollisionDirection.Bottom)) {
        hero.vy = 0 - JUMP_SPEED
        music.play(music.melodyPlayable(music.jumpUp), music.PlaybackMode.InBackground)
    }
})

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

// Pick the right picture for what Piper is doing
function updateHeroLook () {
    let look = "stand"
    if (!(hero.isHittingTile(CollisionDirection.Bottom))) {
        look = "jump"
    } else if (hero.vx != 0) {
        look = "walk"
    }
    if (facingRight) {
        look = look + "Right"
    } else {
        look = look + "Left"
    }
    // only change the animation when the look changes
    if (look != heroLook) {
        heroLook = look
        animation.stopAnimation(animation.AnimationTypes.All, hero)
        if (look == "standRight") {
            hero.setImage(assets.image`heroIdleR`)
        } else if (look == "standLeft") {
            hero.setImage(assets.image`heroIdleL`)
        } else if (look == "jumpRight") {
            hero.setImage(assets.image`heroJumpR`)
        } else if (look == "jumpLeft") {
            hero.setImage(assets.image`heroJumpL`)
        } else if (look == "walkRight") {
            animation.runImageAnimation(hero, [assets.image`heroWalkR1`, assets.image`heroIdleR`, assets.image`heroWalkR2`, assets.image`heroIdleR`], 100, true)
        } else {
            animation.runImageAnimation(hero, [assets.image`heroWalkL1`, assets.image`heroIdleL`, assets.image`heroWalkL2`, assets.image`heroIdleL`], 100, true)
        }
    }
}

// Ouch! Lose a life, then blink for a moment so you can escape
function hurtHero () {
    if (game.runtime() > safeUntil) {
        safeUntil = game.runtime() + 1500
        info.changeLifeBy(-1)
        scene.cameraShake(4, 300)
        music.play(music.melodyPlayable(music.powerDown), music.PlaybackMode.InBackground)
    }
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
    updateHeroLook()
}

// ---------- Crystals and the portal ----------
sprites.onOverlap(SpriteKind.Player, SpriteKind.Crystal, function (sprite, otherSprite) {
    sprites.destroy(otherSprite, effects.confetti, 300)
    info.changeScoreBy(1)
    crystalsLeft += -1
    music.play(music.melodyPlayable(music.baDing), music.PlaybackMode.InBackground)
    if (crystalsLeft == 0) {
        animation.runImageAnimation(portal, [assets.image`portalOpen1`, assets.image`portalOpen2`, assets.image`portalOpen3`], 120, true)
        hero.sayText("The portal is open!", 1500, true)
        music.play(music.melodyPlayable(music.powerUp), music.PlaybackMode.InBackground)
    } else {
        hero.sayText(crystalsLeft + " to go", 800, false)
    }
})

sprites.onOverlap(SpriteKind.Player, SpriteKind.Portal, function (sprite, otherSprite) {
    if (crystalsLeft == 0 && !(levelDone)) {
        levelDone = true
        music.play(music.melodyPlayable(music.magicWand), music.PlaybackMode.UntilDone)
        if (level == 3) {
            game.setGameOverMessage(true, "You saved the galaxy!")
            game.gameOver(true)
        } else {
            level += 1
            loadLevel()
        }
    }
})

// ---------- Aliens ----------
// Lasers zap aliens
sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Enemy, function (sprite, otherSprite) {
    sprites.destroy(sprite)
    sprites.destroy(otherSprite, effects.disintegrate, 300)
    info.changeScoreBy(5)
})
sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Zapper, function (sprite, otherSprite) {
    sprites.destroy(sprite)
    sprites.destroy(otherSprite, effects.fire, 300)
    info.changeScoreBy(10)
})

// Aliens hurt Piper
sprites.onOverlap(SpriteKind.Player, SpriteKind.Enemy, function (sprite, otherSprite) {
    hero.vy = -100
    hurtHero()
})
sprites.onOverlap(SpriteKind.Player, SpriteKind.Zapper, function (sprite, otherSprite) {
    hero.vy = -100
    hurtHero()
})
sprites.onOverlap(SpriteKind.Player, SpriteKind.EnemyShot, function (sprite, otherSprite) {
    sprites.destroy(otherSprite)
    hurtHero()
})

// Lava! Bounce out of it
scene.onOverlapTile(SpriteKind.Player, assets.tile`lava`, function (sprite, location) {
    hero.vy = 0 - JUMP_SPEED
    hurtHero()
})

// Blob aliens turn around when they bump into a wall...
scene.onHitWall(SpriteKind.Enemy, function (sprite, location) {
    if (sprite.isHittingTile(CollisionDirection.Left)) {
        sprite.vx = ALIEN_SPEED
    } else if (sprite.isHittingTile(CollisionDirection.Right)) {
        sprite.vx = 0 - ALIEN_SPEED
    }
})

game.onUpdateInterval(100, function () {
    if (playing) {
        moveAliens()
    }
})

function moveAliens () {
    // ...or when they reach the edge of a cliff
    for (let blob of sprites.allOfKind(SpriteKind.Enemy)) {
        let ahead = blob.tilemapLocation().getNeighboringLocation(CollisionDirection.Right)
        if (blob.vx < 0) {
            ahead = blob.tilemapLocation().getNeighboringLocation(CollisionDirection.Left)
        }
        if (!(tiles.tileAtLocationIsWall(ahead.getNeighboringLocation(CollisionDirection.Bottom)))) {
            blob.vx = 0 - blob.vx
        }
    }
    // Zappers slowly follow Piper when she gets close
    for (let zapper of sprites.allOfKind(SpriteKind.Zapper)) {
        if (Math.abs(zapper.x - hero.x) > 100) {
            zapper.vx = 0
        } else if (zapper.x < hero.x - 4) {
            zapper.vx = ALIEN_SPEED
        } else if (zapper.x > hero.x + 4) {
            zapper.vx = 0 - ALIEN_SPEED
        } else {
            zapper.vx = 0
        }
    }
}

// Zappers drop plasma balls when Piper is underneath
game.onUpdateInterval(1200, function () {
    if (playing) {
        zappersShoot()
    }
})

function zappersShoot () {
    for (let shooter of sprites.allOfKind(SpriteKind.Zapper)) {
        if (Math.abs(shooter.x - hero.x) < 40 && shooter.y < hero.y) {
            let plasma = sprites.createProjectileFromSprite(assets.image`plasma`, shooter, 0, 70)
            plasma.setKind(SpriteKind.EnemyShot)
            plasma.setFlag(SpriteFlag.DestroyOnWall, true)
        }
    }
}

// ---------- Title screen ----------
scene.setBackgroundImage(assets.image`bgTitle`)
while (!(controller.A.isPressed())) {
    pause(20)
}
game.showLongText("Sneaky aliens stole the star crystals! Collect them all to open each warp portal and get home.", DialogLayout.Bottom)

// ---------- Let's go! ----------
hero = sprites.create(assets.image`heroIdleR`, SpriteKind.Player)
hero.ay = GRAVITY
controller.moveSprite(hero, RUN_SPEED, 0)
scene.cameraFollowSprite(hero)
info.setLife(LIVES)
info.setScore(0)
music.play(music.stringPlayable("E4 G4 A4 G4 E4 D4 E4 - C4 D4 E4 G4 A4 - G4 - ", 110), music.PlaybackMode.LoopingInBackground)
loadLevel()
playing = true
