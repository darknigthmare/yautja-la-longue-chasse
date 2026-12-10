import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { runInNewContext } from "node:vm";
import { build, stop } from "esbuild";

/** A declared initial body contact, derived from native body dimensions.
 * A silent stationary hunter three pixels outside contact is correctly
 * undetectable in Acheron's vacuum, so that is not an armed encounter. */
export function playerMedicalContactXFixtureV1(hunter, receiver) {
  return receiver.x - hunter.width + Math.min(12, hunter.width / 4);
}

/** Prepare one declared encounter checkpoint BEFORE the anatomical impact.
 * This helper never runs in the browser. The resumed browser keeps the original
 * world, enemies, collision, clocks, input, damage and campaign settlement. */
export async function playerProstheticsHuntFixtureV1(root) {
  const file = "app/game/HuntCanvas.tsx";
  const source = await readFile(path.join(root, file), "utf8");
  let bundle;
  try {
    bundle = await build({ stdin: { contents: `${source}
      import {defaultSave, normalizeSave, parseSaveImport} from './save';
      import {normalizeActiveHuntSave} from './systems/activeHuntSave';
      import {transactPlayerProstheticsV1} from './systems/playerProstheticsV1';
      import {MISSION_BY_ID} from './data';
      export function preparedMedicalEncounter() {
        const owner = '2026-12-09T10:00:00.000Z';
        const runId = 'declared-medical-browser-encounter';
        const mission = MISSION_BY_ID['ruins-ancient-guardian'];
        const declared = defaultSave(owner);
        declared.profile.hunterName = 'Retour de chasse — reconstruction';
        declared.profile.clanMarks = 0;
        declared.settings.masterVolume = 0;
        declared.settings.screenShake = false;
        declared.settings.reducedGore = true;
        // The late encounter is an explicit QA admission, not earned campaign progress.
        for (const [id,progress] of Object.entries(declared.missionProgress)) {
          if (id !== mission.id) { progress.completions = 1; progress.attempts = 1; }
        }
        const risk = transactPlayerProstheticsV1(null, {
          ownerCreatedAt: owner, now: owner, clanMarks: 0, isBadBlood: false,
          presence: {kind:'homeworld-interior',buildingId:'clan-lodge',pointId:'medbay-service',inInteractionRange:true},
        }, {id:'declared-risk-selection',expectedRevision:0,action:'set-mode',mode:'severe'});
        if (!risk.ok) throw new Error(risk.reason);
        declared.prostheticsV1 = risk.state;
        const save = normalizeSave(declared);
        if (!parseSaveImport(JSON.stringify(save)).save) throw new Error('Invalid declared medical campaign');
        if (save.missionProgress[mission.id].status === 'locked') throw new Error('Declared late encounter is unavailable');
        const game = makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance,
          true, false, 0, save.exploration, undefined, runId, undefined, null, undefined, [], 1,
          undefined, undefined, 'severe', true);
        game.phase = 'target';
        game.elapsed = 12;
        game.huntRites.elapsed = 12;
        game.boss.active = true;
        game.boss.attackCooldown = 1.5;
        game.boss.pendingAttackId = 'guardian-blade';
        game.boss.telegraph = 0.9;
        game.player.x = (${playerMedicalContactXFixtureV1.toString()})(game.player, game.boss);
        game.player.y = game.world.floorY - game.player.height;
        game.player.previousY = game.player.y;
        game.player.grounded = true;
        game.player.facing = 1;
        game.player.health = 8;
        game.player.medicomps = 1;
        game.player.invulnerability = 0;
        game.player.cloaked = false;
        const guardianSignal = acheronReceivedSignal({receiver:game.boss,hunter:game.player,
          grounded:game.player.grounded,speed:0,recentImpact:0,energyEmission:0,energyObstructed:true,
          floorY:game.world.floorY,platforms:game.world.platforms});
        const structuralBarrier = huntStructuralBarrierV94(
          {x:game.boss.x+game.boss.width/2,y:game.boss.y+game.boss.height/2},
          {x:game.player.x+game.player.width/2,y:game.player.y+game.player.height/2},game.world.platforms);
        if (guardianSignal?.kind !== 'contact' || structuralBarrier)
          throw new Error('The declared pre-impact encounter requires actual body contact and an unobstructed native strike');
        const snapshot = serializeActiveHuntCheckpoint(captureCheckpoint(game,'resume'),0);
        if (!deserializeActiveHuntCheckpoint(snapshot)) throw new Error('Invalid native encounter checkpoint');
        const configuration = {
          inventory:save.inventory,loadout:save.loadout,appearance:save.appearance,prostheticsV1:save.prostheticsV1,
          visualOptions:{screenShake:false,reducedGore:true,highContrastVision:save.settings.highContrastVision,
            huntAccessibility:save.settings.huntAccessibility}, elapsedSeconds:12,
        };
        const sidecar = normalizeActiveHuntSave({version:1,runtimeRevision:1,ownerSaveCreatedAt:owner,
          missionId:mission.id,difficultyId:'hunter',encounterRun:0,runId,sequence:1,
          startedAt:owner,savedAt:owner,configuration,snapshot,retryCheckpoint:null});
        if (!sidecar) throw new Error('Invalid native medical sidecar');
        return JSON.stringify({save,sidecar,setup:{missionId:mission.id,mode:'severe',health:8,
          medicomps:1,marks:0,elapsedSeconds:12,player:{x:game.player.x,y:game.player.y},
          boss:{x:game.boss.x,y:game.boss.y,attackId:game.boss.pendingAttackId,telegraphSeconds:game.boss.telegraph},
          originalWorld:true,originalEnemies:true,guardianSignal,structuralBarrier,
          traumasBefore:save.prostheticsV1.traumas.length,
          checkpointAnatomicalTrauma:snapshot.checkpoint.playerAnatomicalTraumaV1??null}});
      }
    `, resolveDir: path.join(root, "app/game"), loader: "tsx" }, bundle: true, write: false,
      format: "cjs", platform: "node", jsx: "automatic", target: "es2022", logLevel: "silent",
      loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"],
    });
  } finally { stop(); }
  const loaded = { exports: {} };
  runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports,
    require: createRequire(import.meta.url), structuredClone, TextEncoder, TextDecoder,
    document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
  const fixture = JSON.parse(loaded.exports.preparedMedicalEncounter());
  assert.equal(fixture.setup.traumasBefore, 0);
  assert.equal(fixture.setup.checkpointAnatomicalTrauma, null);
  return { ...fixture, source: { path: file, sha256: createHash("sha256").update(source).digest("hex") },
    limits: ["Late mission availability, low health, risk mode, initial body contact and a pending telegraph are declared encounter fixtures.",
      "The anatomical injury is absent from both campaign and checkpoint before browser play.",
      "This encounter does not establish a complete hunt, a full campaign, production hydration or artistic fidelity."] };
}
