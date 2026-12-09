/** Complete production HuntCanvas lifecycle plus explicitly staged render copies. */
import { createRoot } from "react-dom/client";
import HuntCanvas from "../../app/game/HuntCanvas";
import { defaultSave } from "../../app/game/save";
import { MISSION_BY_ID } from "../../app/game/data";
import { selectUserHunterVariant } from "../../app/game/userHunterVariants";
import { selectHunterEquipmentV254, hunterEquipmentLayersV254 } from "../../app/game/hunterEquipmentV254";
import { WRIST_COMPUTER_PROFILES_V254 } from "../../app/game/hunterWristComputerV254";
import { FERAL_SHIELD_V254 } from "../../app/game/hunterFeralShieldV254";
import { LASERSHOT_CLAW_V254 } from "../../app/game/hunterLasershotClawV254";
import { createHuntMeleeState } from "../../app/game/systems/huntMeleeCombat";

const save = defaultSave("2026-12-09T00:00:00.000Z"), body = new URL(location.href).searchParams.get("body") ?? "native";
let appearance = { ...save.appearance, bodyMorphId: "classic" as const, userVariant: undefined,
  trophyAdornmentId: "none" as const, biomaskId: null };
if (body !== "native") appearance = selectUserHunterVariant(appearance, body);
appearance = [WRIST_COMPUTER_PROFILES_V254[0].referenceId, FERAL_SHIELD_V254.referenceIds.deployed,
  LASERSHOT_CLAW_V254.referenceId].reduce((value, id) => selectHunterEquipmentV254(value, id), appearance);
const loadout = { ...save.loadout, weaponIds: ["wristblades", "combistick"] as typeof save.loadout.weaponIds, gearIds: [] };
const audit: { handle?: any; observations: unknown[] } = { observations: [] };
const clone = (value: unknown) => structuredClone(value);
Object.assign(window, {
  __onHunterEquipmentHuntV254(handle: unknown) { audit.handle = handle; },
  hunterHuntQA: {
    state() {
      const handle = audit.handle; if (!handle) return null;
      const game = handle.game;
      return clone({ alive: handle.alive, loaded: handle.loaded, elapsed: game.elapsed, paused: game.paused,
        x: game.player.x, y: game.player.y, health: game.player.health, energy: game.player.energy, stamina: game.player.stamina,
        melee: game.player.melee, gauntletOpen: game.player.gauntletOpen,
        appearance, loadout, inventory: save.inventory });
    },
    render(action: "idle" | "run" | "guard" | "climb" | "extract" | "scan", facing: -1 | 1 = 1) {
      const handle = audit.handle; if (!handle?.loaded) throw Error("Real Hunt assets must finish loading first");
      // These render-only copies do not move, equip, heal, spend or otherwise
      // change the live hunt. Command timing/resources have separate Node tests.
      const staged = clone(handle.game) as any;
      Object.assign(staged.player, { x: 100, y: 56, width: 72, height: 300, facing, grounded: true,
        climbing: action === "climb", canopySwing: null, velocityX: action === "run" ? 200 : 0, velocityY: 0,
        aiming: false, maskOn: false, activeWeaponSlot: 0, weaponCooldown: 0, gauntletOpen: action === "scan" || action === "extract" ? .8 : 0,
        melee: createHuntMeleeState(), bladeExtension: 1 });
      Object.assign(staged, { elapsed: .37, trophyExtracting: action === "extract", trophyExtraction: .4,
        trophyVictory: null, trophyCarried: false, trophyClaim: null, projectiles: [] });
      staged.huntRites.operation = null;
      if (action === "guard") handle.native.playerMeleeParry(staged);
      const a = document.querySelector<HTMLCanvasElement>("[data-proof-opaque]")!, b = document.querySelector<HTMLCanvasElement>("[data-proof-cloak]")!;
      for (const [canvas, alpha] of [[a, 1], [b, .27]] as const) {
        const context = canvas.getContext("2d")!; context.clearRect(0, 0, canvas.width, canvas.height);
        handle.native.drawHunterLayered(context, staged, loadout, appearance, handle.assets, alpha, false);
      }
      const left = a.getContext("2d")!.getImageData(0, 0, a.width, a.height).data;
      const right = b.getContext("2d")!.getImageData(0, 0, b.width, b.height).data;
      let pixels = 0, alphaError = 0, opaquePixels = 0, ghostPixels = 0;
      for (let i=3;i<left.length;i+=4) {
        if (left[i]) { pixels++; alphaError = Math.max(alphaError, Math.abs(right[i] - Math.round(left[i] * .27))); }
        if (left[i] >= 250) opaquePixels++;
        if (!left[i] && right[i]) ghostPixels++;
      }
      const frame = handle.native.solvePlayerRigFrame(staged, staged.player, undefined, undefined, appearance);
      const layers = hunterEquipmentLayersV254(appearance, frame, handle.native.huntEquipmentUseV254(staged));
      const result = { body, action, facing, pixels, opaquePixels, alphaError, ghostPixels,
        layers: layers.map(layer => ({ kind: layer.kind, source: layer.visual.id,
          state: layer.kind === "wrist-computer" ? layer.assembly.openProgress : layer.layer.state })) };
      audit.observations.push(result);
      document.querySelector("[data-proof-description]")!.textContent = `${body} · ${action} · ${facing === 1 ? "droite" : "gauche"}`;
      return result;
    },
  },
});

createRoot(document.getElementById("root")!).render(<>
  <h1>Raccord V254 dans la chasse réelle</h1>
  <p>Source native et équipement chargé par HuntCanvas. Reconstruction graphique non certifiée 1:1.</p>
  <section data-proof><h2 data-proof-description>Copie de rendu</h2><div className="proof-images">
    <figure><figcaption>Opaque</figcaption><canvas data-proof-opaque width={400} height={420}/></figure>
    <figure><figcaption>Camouflage à 0,27</figcaption><canvas data-proof-cloak width={400} height={420}/></figure>
  </div></section>
  <HuntCanvas mission={MISSION_BY_ID["jungle-vey"]} encounterRun={0} loadout={loadout} inventory={save.inventory}
    appearance={appearance} difficulty="hunter" reducedGore={true} screenShake={false} highContrastVision={false}
    explorationProgress={save.exploration} onFinish={() => undefined} onAbort={() => undefined}/>
</>);
