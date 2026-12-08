/** Visual and navigation extension of the actual native host fixture. Controlled
 * initial poses isolate art/navigation; this is not a full campaign playthrough. */
import "./ship-boarding-v13";
import { BOARDING_ART_SPRITES_V16, boardingCaptivePoseV16, drawBoardingCaptivesV16,
  type BoardingArtImagesV16, type BoardingArtSceneV16 } from "../../app/game/shipBoardingArtV16";
import { boardingDeckClimbingV16 } from "../../app/game/systems/shipBoardingDeckNavigationV16";
import { BOARDING_RETURN_CLIMB_SPEED_V7 } from "../../app/game/systems/shipBoardingReturnPhysicsV7";
import { hurtBoardingCaptiveV12 } from "../../app/game/systems/shipBoardingCaptivesV10";
import type { BoardingNativeActorsV13, BoardingNativeSessionV13 } from "../../app/game/systems/shipBoardingNativeSessionV13";

type State = BoardingNativeActorsV13 & { phase: string; cameraX: number; cameraY: number;
  paused: boolean; boardingReturnV13?: BoardingNativeSessionV13 };
const state = () => {
  const game = [...document.querySelectorAll<HTMLCanvasElement & { __huntQaState?: State }>("canvas")]
    .find(canvas => canvas.__huntQaState)?.__huntQaState;
  if (!game) throw new Error("Actual native Canvas unavailable");
  return game;
};
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
const place = (body: { x: number; y: number; width: number; height: number }, x: number, feetY: number) => {
  Object.assign(body, { x: x - body.width / 2, y: feetY - body.height, velocityX: 0, velocityY: 0, grounded: true });
  if ("climbing" in body) Object.assign(body, { climbing: false });
};
let originalPerson: object | null = null;
const qa16 = {
  catalogue: BOARDING_ART_SPRITES_V16,
  arrangeRestrained() {
    const game = state(), person = game.boardingCaptivesV10![0];
    originalPerson = person;
    place(person, game.player.x + game.player.width / 2 + 72, game.world.floorY);
    for (const enemy of game.enemies) enemy.active = false;
    return this.observe();
  },
  arrangeDeckJourney() {
    const game = state(), person = game.boardingCaptivesV10![0];
    if (person.status !== "freed") throw new Error("Release the real person through the native control first");
    const catwalks = game.world.platforms.filter(p => p.collision === "one-way" && p.y === 404).sort((a, b) => a.x - b.x);
    const left = catwalks.find(p => p.id.includes("s3")) ?? catwalks.at(-2);
    const right = catwalks.find(p => p.id.includes("s4")) ?? catwalks.at(-1);
    if (!left || !right || right.x <= left.x + left.width) throw new Error("Two actual separate catwalks are required");
    place(person, left.x + 80, left.y);
    for (const [index, member] of game.insertion.companions.entries()) {
      place(member, left.x + 80 - index * 36, left.y); member.order = index === 0 ? "follow" : "hold";
    }
    place(game.player, right.x + Math.min(122, right.width - 50), right.y);
    for (const enemy of game.enemies) enemy.active = false;
    game.cameraX = left.x - 180;
    return clone({ from: left, to: right, player: game.player });
  },
  focusCaptive() { const game = state(); game.cameraX = Math.max(0, game.boardingCaptivesV10![0].x - 340); },
  arrangeExtractionPoint() {
    const game = state();
    if (game.phase !== "extraction") throw new Error("The controlled objective prerequisites must already be arranged");
    place(game.player, game.world.extraction.x, game.world.extraction.y);
  },
  woundCaptive() {
    const person = state().boardingCaptivesV10![0];
    if (!hurtBoardingCaptiveV12(person, person.maxHealth)) throw new Error("Native injury was not applied");
    return this.observe();
  },
  arrangeCrewAtHatch() {
    const game = state();
    for (const [index, member] of game.insertion.companions.entries()) {
      place(member, game.insertion.origin.x - 24 - index * 24, game.world.floorY); member.order = "hold";
    }
  },
  observe() {
    const game = state(), person = game.boardingCaptivesV10![0];
    return clone({ elapsed: game.elapsed, sameActor: originalPerson === person,
      pose: boardingCaptivePoseV16(person, game), person, player: game.player,
      crew: game.insertion.companions, phase: game.phase, paused: game.paused,
      climbing: boardingDeckClimbingV16(person, game.world, BOARDING_RETURN_CLIMB_SPEED_V7.up, BOARDING_RETURN_CLIMB_SPEED_V7.down) });
  },
  async gallery() {
    const images: BoardingArtImagesV16 = {};
    for (const sprite of BOARDING_ART_SPRITES_V16) {
      const image = new Image(); image.src = sprite.runtimeUrl; await image.decode(); images[sprite.runtimeUrl] = image;
    }
    const canvas = document.createElement("canvas"); canvas.dataset.boardingArtGalleryV16 = "true";
    canvas.width = 1440; canvas.height = 630; canvas.style.width = "100%";
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#11191e"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#dfd2b2"; ctx.font = "bold 24px system-ui";
    ctx.fillText("ABORDAGE V16 · poses originales · revue artistique humaine en attente", 24, 34);
    const poses = ["restrained", "idle", "walk-01", "walk-02", "walk-03", "walk-04", "climb-01", "climb-02", "downed", "carried"];
    for (const [index, label] of poses.entries()) {
      const x = 20 + index % 5 * 284, y = 55 + Math.floor(index / 5) * 280;
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, 270, 270); ctx.clip();
      ctx.fillStyle = index % 2 ? "#253037" : "#1c272d"; ctx.fillRect(x, y, 270, 270);
      ctx.fillStyle = "#d8ceb6"; ctx.font = "16px system-ui"; ctx.fillText(label, x + 12, y + 22);
      ctx.translate(x + 135, y + 239); ctx.scale(1.75, 1.75);
      const person = clone(state().boardingCaptivesV10![0]);
      Object.assign(person, { x: -person.width / 2, y: -person.height, status: label === "restrained" ? "restrained" : label === "downed" ? "downed" : "freed",
        health: label === "downed" ? 0 : person.maxHealth, velocityX: label.startsWith("walk") ? 115 : 0,
        velocityY: label.startsWith("climb") ? -BOARDING_RETURN_CLIMB_SPEED_V7.up : 0, grounded: !label.startsWith("climb") });
      const game = state(), ladder = game.world.climbables[0];
      const preview: BoardingArtSceneV16 = { world: { ...game.world, climbables: [{ ...ladder, x: -20, width: 40, y: -200, height: 300 }] },
        player: { ...game.player, x: -32, y: -game.player.height, facing: 1 }, insertion: game.insertion, cameraX: -600,
        elapsed: label.endsWith("02") ? .125 : label.endsWith("03") ? .25 : label.endsWith("04") ? .375 : 0,
        boardingCaptivesV10: [person], boardingReturnV13: label === "carried" && game.boardingReturnV13 ? {
          ...game.boardingReturnV13, escape: { ...game.boardingReturnV13.escape!, captivesV10: [{ ...game.boardingReturnV13.escape!.captivesV10![0], status: "carried" }] },
        } : undefined };
      drawBoardingCaptivesV16(ctx, preview, images, "ground", !label.startsWith("walk") && !label.startsWith("climb"));
      drawBoardingCaptivesV16(ctx, preview, images, "carried");
      ctx.restore();
    }
    document.body.append(canvas);
    return BOARDING_ART_SPRITES_V16.map(sprite => ({ id: sprite.id, loaded: images[sprite.runtimeUrl]?.naturalWidth === sprite.width }));
  },
};
(window as unknown as { qa16: typeof qa16 }).qa16 = qa16;
