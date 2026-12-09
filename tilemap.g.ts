// Auto-generated code. Do not edit.
namespace myTiles {
    //% fixedInstance jres blockIdentity=images._tile
    export const transparency16 = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const moonTop = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const moonRock = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const moonPlant = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const caveTop = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const caveRock = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const caveCrystals = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const hiveTop = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const hiveWall = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const hazard = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const violetOn = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const violetOff = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const tealOn = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const tealOff = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const lockDoor = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const nodeSocket = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const star1 = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const star2 = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const star3 = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const startSpot = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const shardSpot = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const walkerSpot = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const droneSpot = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const portalSpot = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const keySpot = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const switchSpot = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const logSpot = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const beaconSpot = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const bossSpot = image.ofBuffer(hex``);

    helpers._registerFactory("tilemap", function(name: string) {
        switch(helpers.stringTrim(name)) {
            case "arena":return tiles.createTilemap(hex`1e000a00020202020202020202020202020202020202020202020202020202020202020004000000000000000000000005000000000005000300000000000302020000080000000000000000000009000000000000000000080000000002020000000000000700000000000000000000000000070000000000000002020000000000010101010000000000000000000001010101000000000002020000000000000000000000000000000003000000000000000000000002020000000000000000000000010101010101000000000005000000000002020000070000000000060000000000000000000000000000000007000002020101010101010101010101010101010101010101010101010101010102020202020202020202020202020202020202020202020202020202020202`, img`
2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2
2 . . . . . . . . . . . . . . . . . . . . . . . . . . . . 2
2 . . . . . . . . . . . . . . . . . . . . . . . . . . . . 2
2 . . . . . . . . . . . . . . . . . . . . . . . . . . . . 2
2 . . . . . 2 2 2 2 . . . . . . . . . . 2 2 2 2 . . . . . 2
2 . . . . . . . . . . . . . . . . . . . . . . . . . . . . 2
2 . . . . . . . . . . . 2 2 2 2 2 2 . . . . . . . . . . . 2
2 . . . . . . . . . . . . . . . . . . . . . . . . . . . . 2
2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2
2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2
`, [myTiles.transparency16, myTiles.hiveTop, myTiles.hiveWall, myTiles.star1, myTiles.star2, myTiles.star3, myTiles.startSpot, myTiles.walkerSpot, myTiles.droneSpot, myTiles.bossSpot], TileScale.Sixteen);
            case "level1":return tiles.createTilemap(hex`38000c000000000007000008000600000000070000080000000000000000000000000000000000060000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000800000000000000000007000000000000060000000000000000000000060000000000000c0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000007000700000e0000000000000000050600000000000000000000000000000000000000000000000000000000000000000800000000000000000000000101010000000000000005000000070000000000000000060000000000000000000000000000000000000000000000000000000000000008000000000000000006000500000000080000000000000000000000000000000000000000070000000000000000080a000000000000000000000b00000a00000300000500000f000000000000000600060000000007000000000000000000000700000800000101010100000701010101010101010101010101010101010101010000000000000000060800000000000000000000000000000007000000000000000000010202020202020202020202020202020202020202000000000000000000000000000000000900000300000b000a000000000000060003100202020202020202020202020202020202020202020a000700060a00000d0001010101010101010101010101010104040101010101010101020202020202020202020202020202020202020202010104040101010101010202020202020202020202020202020202020202020202020202020202020202020202020202020202020202020202020202020202020202`, img`
. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 2 . . . . . . . . . . . . . . .
. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 2 2 2 . . . . . . . 2 . . . . . . . . . . . . . . .
. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 2 . . . . . . . . . . . . . . .
. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 2 . . . . . . . . . . . . . . .
. . . . . . . . . . . . . . . . . . . 2 2 2 2 . . . 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 . . . . . . . . . .
. . . . . . . . . . . . . . . . . . . . . . . . . 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 . . . . . . . . . .
. . . . . . . . . . . . . . . . . . . . . . . . . 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 . . . . . . . . . .
2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 . . 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 . . 2 2 2 2 2 2
2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2
`, [myTiles.transparency16, myTiles.moonTop, myTiles.moonRock, myTiles.moonPlant, myTiles.hazard, myTiles.lockDoor, myTiles.star1, myTiles.star2, myTiles.star3, myTiles.startSpot, myTiles.shardSpot, myTiles.walkerSpot, myTiles.droneSpot, myTiles.portalSpot, myTiles.keySpot, myTiles.logSpot, myTiles.beaconSpot], TileScale.Sixteen);
            case "level2":return tiles.createTilemap(hex`3c000e000202020202020202020202020202020202020202020202020202020202020202020202020202020202020202020202020202020202020202020202020008000900030000000000000000000000000000000003000000000000000000000000000000000003000000000000000800000b0000000000030000000000000000000000000000000000000000000000000007000000000000000000000008000000000000000000000007000001010108000009000000000000000000000000000000000000000000000000000000000d00000000000000000000000000000000000800000000000000000000000000000000000900000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000007000000000000000009000000000709000b00000000000000000000000000000000000000070000000f0000000000000606000000000008000000000000070000000000000000000800000006060000000000000000000000000000000000000000000000000000000001000000000000000000000000000000000000000000000000000000000000000000000b0000000000000000000000000000000000000000000000000000000000000000000000000000070000000000000000000005000700000800000000000000000000000000070f000c0b000000000000000007000b00000000000000000009000000000000000000000000000007050006060000000006060606010505050505010101010101010000000000000005050500000000090000080000000007000000000000000000070000050000000000000000000000020000000000020202020202020000000000000000000000000000000000000000000000000000070a0000000f00000005000000000000000000000002000000000002020202020202001100000000000000000000000000000000000c0010000e00010101010101010101010101010101010101040404040204040404040202020202020201010101010101010101010101010101010101010101010101020202020202020202020202020202020202020202020202020202020202020202020202020202020202020202020202020202020202020202020202`, img`
2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2
. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 2 2 2 . . . . . . .
. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 2 . . . . . . . . . . . . . .
. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
. . . . . . . . . . 2 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
. . . . . . . . . . 2 . . . . . . . . . . . 2 2 2 2 2 2 2 2 2 2 2 2 2 . . . . . . . 2 2 2 . . . . . . . . . . . . . . .
. . . . . . . . . . 2 . . . . . . . . . . . 2 . . . . . 2 2 2 2 2 2 2 . . . . . . . . . . . . . . . . . . . . . . . . .
. . . . . . . . . . 2 . . . . . . . . . . . 2 . . . . . 2 2 2 2 2 2 2 . . . . . . . . . . . . . . . . . . . . . . . . .
2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 . . . . 2 . . . . . 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2
2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2
`, [myTiles.transparency16, myTiles.caveTop, myTiles.caveRock, myTiles.caveCrystals, myTiles.hazard, myTiles.violetOn, myTiles.tealOff, myTiles.star1, myTiles.star2, myTiles.star3, myTiles.startSpot, myTiles.shardSpot, myTiles.walkerSpot, myTiles.droneSpot, myTiles.portalSpot, myTiles.switchSpot, myTiles.logSpot, myTiles.beaconSpot], TileScale.Sixteen);
            case "level3":return tiles.createTilemap(hex`14000e00020202020202020202020202020202020202020202000000000000000000000700000000000600020200060000000000000000000000000000000002020000000000000000000b0000000000000000020200000000000007000000000000000000000002020000000000000000010101000000000000000202000000000000000000000005000000000000020206050000000000000000000000000000050002020101010007000000000000000000000101010202000000000000070600000000000000060000020200000000030300000000000004040000000002020008000000000900000a00000000000000000202010101010101010101010101010101010101020202020202020202020202020202020202020202`, img`
2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2
2 . . . . . . . . . . . . . . . . . . 2
2 . . . . . . . . . . . . . . . . . . 2
2 . . . . . . . . . . . . . . . . . . 2
2 . . . . . . . . . . . . . . . . . . 2
2 . . . . . . . . 2 2 2 . . . . . . . 2
2 . . . . . . . . . . . . . . . . . . 2
2 . . . . . . . . . . . . . . . . . . 2
2 2 2 2 . . . . . . . . . . . . 2 2 2 2
2 . . . . . . . . . . . . . . . . . . 2
2 . . . . 2 2 . . . . . . . . . . . . 2
2 . . . . . . . . . . . . . . . . . . 2
2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2
2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2
`, [myTiles.transparency16, myTiles.hiveTop, myTiles.hiveWall, myTiles.violetOn, myTiles.tealOff, myTiles.nodeSocket, myTiles.star2, myTiles.star3, myTiles.startSpot, myTiles.switchSpot, myTiles.logSpot, myTiles.bossSpot], TileScale.Sixteen);
            case "menu":return tiles.createTilemap(hex`0a0008000000000300000000000000000000000000020000000000000000000100000000000100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000`, img`
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
`, [myTiles.transparency16, myTiles.star1, myTiles.star2, myTiles.star3], TileScale.Sixteen);
        }
        return null;
    })

    helpers._registerFactory("tile", function(name: string) {
        switch(helpers.stringTrim(name)) {
            case "transparency16":return transparency16;
            case "moonTop":return moonTop;
            case "moonRock":return moonRock;
            case "moonPlant":return moonPlant;
            case "caveTop":return caveTop;
            case "caveRock":return caveRock;
            case "caveCrystals":return caveCrystals;
            case "hiveTop":return hiveTop;
            case "hiveWall":return hiveWall;
            case "hazard":return hazard;
            case "violetOn":return violetOn;
            case "violetOff":return violetOff;
            case "tealOn":return tealOn;
            case "tealOff":return tealOff;
            case "lockDoor":return lockDoor;
            case "nodeSocket":return nodeSocket;
            case "star1":return star1;
            case "star2":return star2;
            case "star3":return star3;
            case "startSpot":return startSpot;
            case "shardSpot":return shardSpot;
            case "walkerSpot":return walkerSpot;
            case "droneSpot":return droneSpot;
            case "portalSpot":return portalSpot;
            case "keySpot":return keySpot;
            case "switchSpot":return switchSpot;
            case "logSpot":return logSpot;
            case "beaconSpot":return beaconSpot;
            case "bossSpot":return bossSpot;
        }
        return null;
    })

}
// Auto-generated code. Do not edit.
