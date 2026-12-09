/** Native-host extension. Initial objective/body poses and one incoming shot
 * are disclosed preparations; movement, damage, holds, pause and reload are
 * the production game. No world geometry or damage immunity is changed. */
import "./ship-boarding-v13";
import { planBoardingCaptiveProtectionV17 } from "../../app/game/systems/shipBoardingProtectionV17";
import type { BoardingNativeActorsV13, BoardingNativeSessionV13 } from "../../app/game/systems/shipBoardingNativeSessionV13";

type Projectile = {
  id: number; x: number; y: number; velocityX: number; velocityY: number;
  radius: number; damage: number; hostile: boolean; color: string; life: number;
  source: "enemy"; weaponId: null; coverGraceSeconds: number;
};
type State = Omit<BoardingNativeActorsV13, "enemies" | "brokenPillarIds"> & {
  phase: string; paused: boolean; cameraX: number; cameraY: number;
  boardingCheckpointBlockedV13?: boolean;
  boardingReturnV13?: BoardingNativeSessionV13;
  enemies: (BoardingNativeActorsV13["enemies"][number] & { attackCooldown: number; waveActivationAt: number | null })[];
  projectiles: Projectile[]; nextProjectileId: number; brokenPillarIds: Set<string>;
};
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
const state = (): State => {
  const game = [...document.querySelectorAll<HTMLCanvasElement & { __huntQaState?: State }>("canvas")]
    .find(canvas => canvas.__huntQaState)?.__huntQaState;
  if (!game) throw new Error("Actual native Canvas unavailable");
  return game;
};
function place(body: { x: number; y: number; width: number; height: number }, centerX: number, feetY: number) {
  Object.assign(body, { x: centerX - body.width / 2, y: feetY - body.height, velocityX: 0, velocityY: 0, grounded: true });
  if ("climbing" in body) Object.assign(body, { climbing: false });
}
function quiet() {
  const game = state();
  for (const enemy of game.enemies) { enemy.active = false; enemy.waveActivationAt = null; enemy.attackCooldown = 60; }
  game.projectiles.length = 0;
}
const qa17 = {
  quiet,
  observe() {
    const game = state();
    const captive = game.boardingCaptivesV10?.[0];
    return clone({ elapsed: game.elapsed, phase: game.phase, paused: game.paused,
      checkpointBlocked: game.boardingCheckpointBlockedV13 === true,
      player: game.player, captive, crew: game.insertion.companions,
      session: game.boardingReturnV13 ?? null, projectiles: game.projectiles,
      protection: captive ? planBoardingCaptiveProtectionV17(captive, game.world, game.player, game.elapsed,
        { enemies: game.enemies, projectiles: game.projectiles, brokenCoverIds: game.brokenPillarIds }) : null });
  },
  placeExposure() {
    const game = state(), breach = game.boardingReturnV13?.escape?.breaches[0];
    if (!breach) throw new Error("A real armed or disarmed breach is required");
    const centerX = game.world.width - (breach.from + breach.to) / 2;
    place(game.player, centerX, game.world.floorY);
    game.cameraX = Math.max(0, centerX - 600);
    quiet();
    return clone({ breach, centerX, floorY: game.world.floorY,
      overlappingAuthoredHazards: game.world.hazards.filter(hazard => centerX >= hazard.x && centerX <= hazard.x + hazard.width) });
  },
  placeValve() {
    const game = state(), breach = game.boardingReturnV13?.escape?.breaches[0];
    if (!breach) throw new Error("A real breach valve is required");
    place(game.player, game.world.width - (breach.from - 24), game.world.floorY);
    game.cameraX = Math.max(0, game.player.x - 600);
    quiet();
  },
  arrangeProtection() {
    const game = state(), person = game.boardingCaptivesV10?.[0];
    if (!person) throw new Error("The original captive must exist");
    const cover = game.world.covers.find(item => item.id.endsWith("s2-crate-0"));
    if (!cover) throw new Error("Original cargo crate missing");
    quiet();
    place(person, cover.x + cover.width + person.width / 2 + 24, game.world.floorY);
    place(game.player, person.x + person.width / 2 + 72, game.world.floorY);
    game.cameraX = Math.max(0, cover.x - 500);
    return clone({ captiveId: person.id, cover, player: game.player, captive: person,
      preparation: "Only body poses moved beside an unchanged authored crate; native UI must release the captive." });
  },
  arrangeSeekProtection() {
    const game = state(), person = game.boardingCaptivesV10?.[0];
    const cover = game.world.covers.find(item => item.id.endsWith("s2-crate-0"));
    if (!person || !cover || person.status !== "freed") throw new Error("Release the real captive before seeking cover");
    quiet();
    place(person, cover.x - 40, game.world.floorY);
    // The ordinary escort goal is left. A move right can therefore be
    // attributed to seeking cover, rather than following the player.
    place(game.player, cover.x - 260, game.world.floorY);
    game.cameraX = Math.max(0, cover.x - 500);
    return clone({ captiveId: person.id, cover, player: game.player, captive: person,
      preparation: "Only native body poses changed: captive in front of original crate, leader on the opposite side from its cover goal." });
  },
  shootAtProtection(target: "chest" | "head" | "seek") {
    const game = state(), person = game.boardingCaptivesV10?.[0];
    const cover = game.world.covers.find(item => item.id.endsWith("s2-crate-0"));
    if (!person || !cover || person.status !== "freed") throw new Error("Release the real captive before the shot");
    const id = Math.max(game.nextProjectileId, 917_000);
    const shot: Projectile = { id, x: cover.x - 210,
      y: target === "head" ? person.y + 3 : person.y + person.height * .55,
      velocityX: 500, velocityY: 0, radius: 2, damage: 17, hostile: true,
      color: "#ffe4a0", life: 3, source: "enemy", weaponId: null, coverGraceSeconds: 0 };
    game.projectiles.push(shot); game.nextProjectileId = id + 1;
    return clone({ shot, cover, before: this.observe(),
      preparation: "One controlled hostile projectile enters the production swept collision solver." });
  },
};
(window as unknown as { qa17: typeof qa17 }).qa17 = qa17;
