import { parseSaveImport, SAVE_STORAGE_KEY } from "../save";
import type { SaveGame } from "../types";
import { loadActiveHuntSave, type ActiveHuntStorage } from "./activeHuntSave";
import { activeLifeActivityV2 } from "./lifeActivitiesV2";
import { lifePathRetiredV1 } from "./lifePathsV1";
import { PIT_CAREER_EVENTS, pitCareerVerdict, startPitCareerAttempt, type PitCareerAttempt } from "./pitCampaignCareer";
import { PIT_CAREER_RULES_VERSION } from "./pitCampaignCareerSave";
import { getPitCampaignRival } from "./pitCampaignRivals";
import { PIT_ARENAS, PIT_FIGHTERS } from "./pitCombat";
import { getPitDlcBlockReason } from "./pitDlcRuntime";
import { inspectPlayerProstheticsV1, playerLimbNeedsCareV1 } from "./playerProstheticsV1";
import { spaceRescuePlayerPresenceR1EE } from "./spaceRescuePresenceR1EE";
import { activeSpaceRescuePresenceR1EF } from "./spaceRescuePresenceR1EF";
import { currentSpaceRescueRecoveryR1EH, spaceRescueRecoveryActiveR1EH } from "./spaceRescueRecoveryPresenceR1EH";

export function pitCareerAbsence(save: SaveGame): string | null {
  if (save.hardcoreV155?.death || save.blackGodV162?.sacrifice || save.exileFinaleV1?.lastHunt || lifePathRetiredV1(save))
    return "La carrière de ce chasseur est close.";
  if (activeLifeActivityV2(save)) return "Terminez votre activité de campagne avant de rejoindre le cercle.";
  if (save.planetaryExpeditionsV1?.active || save.planetArrival || save.planetArrivalRun || save.amengiCampaignV1?.activeRun)
    return "Confirmez votre retour d’expédition avant de rejoindre le cercle.";
  if (save.reserveHuntV1?.active || (save.reserveCaptureExpeditionV2 && save.reserveCaptureExpeditionV2.status !== "settled"))
    return "Une mission de réserve attend votre retour.";
  if (save.biomaskCampaignV2?.activeSortie) return "Terminez la sortie du biomasque avant de vous inscrire.";
  if (save.spaceBoardingResumeV4) return "Un abordage est en cours.";
  const presence = spaceRescuePlayerPresenceR1EE(save);
  if (presence.activeTransfer || presence.clanArrival || activeSpaceRescuePresenceR1EF(save)?.interventionActive ||
      spaceRescueRecoveryActiveR1EH(currentSpaceRescueRecoveryR1EH(save)))
    return "Terminez le secours et le retour à votre coque avant de rejoindre le cercle.";
  const body = inspectPlayerProstheticsV1(save.prostheticsV1, save.createdAt);
  if (!body.state && body.status !== "legacy") return "Le dossier de soins ne peut pas être vérifié.";
  if (body.state && Object.values(body.state.limbs).some(limb => !limb.stabilized && playerLimbNeedsCareV1(limb)))
    return "Faites stabiliser votre blessure à la loge ou à l’infirmerie avant le duel.";
  return null;
}

const unreadable = "Campagne inaccessible. Vérifiez la sauvegarde et réessayez.";
const busy = "Ce chasseur est déjà inscrit. Terminez ou quittez son autre épreuve.";
const outdated = "L’inscription ne correspond plus à la campagne. Rechargez votre carrière.";

function refusal(owner: string, completed: number, storage?: ActiveHuntStorage): string | null {
  try {
    const disk = storage ?? window.localStorage;
    const raw = disk.getItem(SAVE_STORAGE_KEY);
    if (!raw) return unreadable;
    const { save } = parseSaveImport(raw);
    if (!save) return unreadable;
    if (save.createdAt !== owner) return "Une autre campagne est chargée. Revenez avec le chasseur inscrit.";
    if ((save.pitCareer?.completedEvents ?? 0) !== completed) return outdated;
    const hunt = loadActiveHuntSave({ storage: disk });
    if (hunt.failure) return "La chasse en cours ne peut pas être vérifiée. Vérifiez sa sauvegarde.";
    if (hunt.save?.ownerSaveCreatedAt === owner) return "Une chasse attend votre retour. Terminez-la avant de vous inscrire.";
    return pitCareerAbsence(save);
  } catch {
    return unreadable;
  }
}

// All opponents are roster incarnations in this campaign. Reserving its single
// J1 slot also reserves the whole bracket. No actor is moved between saves.
const occupied = new Set<string>();
type Release = () => void;

// Returning from the lock callback starts the release. A new request in this
// same realm must wait for its completion, or ifAvailable can reject our own
// immediate re-entry. Never wait for another tab's active reservation.
const releasing = new Map<string, Promise<void>>();

async function claim(owner: string): Promise<Release | null> {
  const prior = releasing.get(owner);
  if (prior) await prior;
  if (typeof navigator === "undefined" || !navigator.locks) {
    if (occupied.has(owner)) return null;
    occupied.add(owner);
    return () => { occupied.delete(owner); };
  }
  return new Promise<Release | null>(resolve => {
    const finished: Promise<void> = navigator.locks.request("pit-career:" + owner, { ifAvailable: true }, lock => {
      if (!lock) return resolve(null);
      return new Promise<void>(unlock => resolve(() => {
        releasing.set(owner, finished);
        unlock();
      }));
    }).then(() => undefined, () => resolve(null));
    void finished.then(() => {
      if (releasing.get(owner) === finished) releasing.delete(owner);
    });
  });
}

export interface PitRegistration {
  enter: (attempt: PitCareerAttempt, completed: number) => string | PitCareerAttempt;
  verdict: (fight: PitCareerAttempt, won: boolean, health: number) => PitCareerAttempt | null;
  release: Release;
}

export async function registerPitCareer(
  owner: string, completed: number, eventIndex: number, storage?: ActiveHuntStorage,
): Promise<{ reason: string } | { ticket: PitRegistration; attempt: PitCareerAttempt }> {
  const initial = startPitCareerAttempt(completed, eventIndex);
  if (!initial || !owner) return { reason: outdated };
  const event = PIT_CAREER_EVENTS[eventIndex];
  const ids = event.rivals.map(rival => rival.id);
  const arenas = event.rivals.map(rival => rival.stageId);
  if (ids.length !== (event.kind === "relay" || event.kind === "melee" ? 3 : 1) || new Set(ids).size !== ids.length)
    return { reason: "La liste des adversaires est incomplète ou contient un doublon." };

  const unlock = await claim(owner);
  if (!unlock) return { reason: busy };
  let released = false;
  function check() {
    const reason = refusal(owner, completed, storage);
    if (reason) return reason;
    if (event.rivals.length !== ids.length || event.rivals.some((rival, i) =>
      rival.id !== ids[i] || rival.stageId !== arenas[i] || getPitCampaignRival(rival.id) !== rival ||
      !PIT_FIGHTERS[rival.id] || !PIT_ARENAS[rival.stageId])) return "Un adversaire ou une arène est indisponible.";
    try {
      return getPitDlcBlockReason(ids, arenas);
    } catch {
      return "Les contenus de l’épreuve ne peuvent pas être vérifiés.";
    }
  }
  const reason = check();
  if (reason) {
    unlock();
    return { reason };
  }
  let currentAttempt: PitCareerAttempt = Object.freeze({ ...initial, phase: "registered" });
  const ticket: PitRegistration = {
    enter(attempt, current) {
      if (released || current !== completed || attempt !== currentAttempt || attempt.rules !== PIT_CAREER_RULES_VERSION ||
          (attempt.phase !== "registered" && attempt.phase !== "between")) return outdated;
      const denied = check();
      if (denied) return denied;
      currentAttempt = Object.freeze({ ...attempt, phase: "fight" });
      return currentAttempt;
    },
    verdict(fight, won, health) {
      if (released || fight !== currentAttempt || fight.phase !== "fight") return null;
      currentAttempt = Object.freeze(pitCareerVerdict(fight, won, health));
      return currentAttempt;
    },
    release() {
      if (released) return;
      released = true;
      unlock();
    },
  };
  return { ticket, attempt: currentAttempt };
}
