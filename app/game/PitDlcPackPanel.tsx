"use client";
/* eslint-disable @next/next/no-img-element -- installed local DLC panoramas */
import { useState } from "react";
import { getPitDlcChallengeAvailability, getPitDlcChallengeCombatOptions } from "./systems/pitDlcChallenges";
import { PIT_DLC_CATALOGUE, PIT_OPTIONAL_DLC_PACKS, getPitDlcPack, getPitDlcStagePack, pitDlcStageArtUrl, type PitDlcChallenge, type PitDlcPack } from "./systems/pitDlcCatalogue";
import { isPitDlcArenaAvailable, isPitDlcFighterAvailable, refreshAfterWebPackChange } from "./systems/pitDlcRuntime";
import { isPitVersusFighterId, canPitFighterEnterMode, type PitVersusFighterId } from "./systems/pitRosterExpansion";
import { type PitArenaId, type PitFighterId } from "./systems/pitCombat";
import { installPitWebPack, removePitWebPack } from "./systems/pitWebPackInstall";
import { usePitDlc } from "./usePitDlc";
import PitDlcSilhouette from "./PitDlcSilhouette";
import { resolvePitArenaProductionKit } from "./pitArenaProduction";
import { PIT_ARENA_ART_DEFINITIONS } from "./pitArenaRendering";
import styles from "./PitSelectionFlow.module.css";

export function pitStageThumbnail(id: PitArenaId): string | undefined {
  const runtimeArena = (getPitDlcStagePack(id)?.runtimeArenaId ?? id) as PitArenaId;
  return pitDlcStageArtUrl(id) ?? resolvePitArenaProductionKit(runtimeArena)?.planes.find(plane => plane.id === "P0")?.assets[0]?.frames[0]?.path ?? PIT_ARENA_ART_DEFINITIONS[runtimeArena]?.backdrop;
}

interface Props {
  fighterId: PitVersusFighterId;
  mode: "cpu" | "local" | "training" | "arcade" | "circuit" | "descent";
  locked: boolean;
  onFighterChange: (id: PitVersusFighterId) => void;
  onStageChange: (id: PitArenaId) => void;
  onChallenge?: (pack: PitDlcPack, challenge: PitDlcChallenge) => void;
  completedChallengeIds?: readonly string[];
  unlockedCosmeticIds?: readonly string[];
  equippedRewardIds?: readonly string[];
  progressionReady: boolean;
  notice: string;
  onEquipReward?: (id: string) => void;
}

export default function PitDlcPackPanel(props: Props) {
  const [browsedPack, setBrowsedPack] = useState<string | null>(null);
  const dlc = usePitDlc();
  const [busy, setBusy] = useState(false);
  const [installMessage, setInstallMessage] = useState("");
  const pack = getPitDlcPack(browsedPack ?? props.fighterId) ?? PIT_DLC_CATALOGUE.packs[0];
  if (!pack) return null;
  const available = isPitDlcFighterAvailable(pack.fighterId);
  const distribution = dlc.packs[pack.id];
  async function changeInstallation(action: "install" | "remove") {
    if (busy || props.locked) return;
    setBusy(true);
    setInstallMessage(action === "install" ? "Téléchargement et vérification du DLC…" : "Retrait du DLC…");
    try {
      if (action === "install") await installPitWebPack(pack);
      else await removePitWebPack(pack);
      const refreshed = await refreshAfterWebPackChange();
      if (action === "install" && refreshed.packs[pack.id]?.status !== "installed") {
        throw new Error("Installation non confirmée. Actualise les packs pour réessayer.");
      }
      setInstallMessage(action === "install" ? "DLC installé sur ce navigateur." : "DLC retiré de ce navigateur.");
    } catch (error) {
      setInstallMessage(error instanceof Error ? error.message : "La modification du DLC a échoué.");
    } finally {
      setBusy(false);
    }
  }
  const canChoose = isPitVersusFighterId(pack.fighterId) && canPitFighterEnterMode(pack.fighterId, props.mode);
  const canChooseStage = props.mode === "cpu" || props.mode === "local" || props.mode === "training";
  return <details className={styles.dlcPackPanel} data-pit-dlc-catalogue>
    <summary>DLC et défis</summary>
    <div className={styles.dlcPackHeading}>
      <label>Explorer un DLC
        <select value={pack.id} onChange={event => { setBrowsedPack(event.target.value); setInstallMessage(""); }} disabled={props.locked || busy}>
          {PIT_OPTIONAL_DLC_PACKS.map(entry => <option key={entry.id} value={entry.id}>{entry.title}{isPitDlcFighterAvailable(entry.fighterId) ? " · installé" : " · non installé"}</option>)}
        </select>
      </label>
      <span>{available ? "DLC INSTALLÉ" : "DLC NON INSTALLÉ"}</span>
    </div>
    <h3>{pack.title}</h3>
    {distribution?.webOffered !== undefined && <div className={styles.dlcPackHeading}>
      {distribution.webOffered && !available && <button type="button" data-pit-install-web-pack={pack.id} disabled={busy || props.locked}
        onClick={() => void changeInstallation("install")}>{distribution.webSelected ? "Réparer ce DLC" : "Installer ce DLC"}</button>}
      {distribution.webSelected && <button type="button" data-pit-remove-web-pack={pack.id} disabled={busy || props.locked}
        onClick={() => void changeInstallation("remove")}>Retirer ce DLC</button>}
      {!distribution.webOffered && <span>Ce DLC est indisponible sur ce serveur.</span>}
    </div>}
    {installMessage && <p role="status" aria-live="polite">{installMessage}</p>}
    <p>{pack.intro}</p>
    {props.notice && <p role="status">{props.notice}</p>}
    {!props.progressionReady && <p>Les défis nécessitent la progression de ton profil pour enregistrer leurs récompenses.</p>}
    <p className={styles.dlcPackSource}>{pack.sourceWork} · {pack.continuityNote}</p>
    {pack.role === "boss" && <p>Jouable en duel, en versus local et en entraînement. Pour ses défis, affronte ce boss avec un autre chasseur.</p>}
    <button type="button" disabled={props.locked || !available || !canChoose} onClick={() => { if (isPitVersusFighterId(pack.fighterId) && isPitDlcFighterAvailable(pack.fighterId)) props.onFighterChange(pack.fighterId); }}>Choisir ce combattant</button>
    <div className={styles.dlcPackStages}>
      {pack.stages.map(stage => {
        const installed = isPitDlcArenaAvailable(stage.id);
        const thumbnail = installed && pitStageThumbnail(stage.id);
        return <article key={stage.id} data-pit-dlc-pack-stage={stage.id}>
          <div>{thumbnail ? <img src={thumbnail} alt="" loading="lazy" decoding="async" style={{ objectPosition: stage.sector === 1 ? "right" : "left" }} /> : !installed && <PitDlcSilhouette stage />}</div>
          <h4>{stage.name}</h4>
          <p>{stage.setting}</p>
          <button type="button" disabled={props.locked || !installed || !canChooseStage} onClick={() => { if (isPitDlcArenaAvailable(stage.id)) props.onStageChange(stage.id); }}>{installed ? "Choisir cette arène" : "Pack requis"}</button>
        </article>;
      })}
    </div>
    <div className={styles.dlcPackChallenges}>
      {pack.challenges.map(challenge => {
        const support = getPitDlcChallengeAvailability(challenge, pack.role === 'boss' ? props.fighterId : pack.fighterId as PitFighterId);
        return <article key={challenge.id} data-pit-dlc-challenge={challenge.id}>
        <h4>{challenge.title}{props.completedChallengeIds?.includes(challenge.id) ? " · ACCOMPLI" : ""}</h4>
        <p>{challenge.objective}</p>
        {getPitDlcChallengeCombatOptions(challenge, pack.fighterId as PitFighterId).trackerTechnique && <p data-pit-tracker-challenge-technique>Ce défi sélectionne le Contre au gantelet du pack. À courte portée, utilisez Technique juste avant l’attaque adverse ; les gardes seules ne comptent pas.</p>}
        <small>Récompense : {pack.rewardDefinitions.find(reward => reward.id === challenge.cosmeticReward)?.label ?? challenge.cosmeticReward}</small>
        {!support.available && <p data-pit-dlc-challenge-unavailable>{support.reason} L’objectif d’origine est conservé.</p>}
        {props.onChallenge ? <button type="button" disabled={props.locked || !available || !props.progressionReady || !support.available} onClick={() => props.onChallenge?.(pack, challenge)}>Relever le défi</button> : null}
      </article>;
      })}
    </div>
    {pack.challenges.some(challenge => props.completedChallengeIds?.includes(challenge.id)) && <p data-pit-dlc-ending={pack.id}>{pack.ending}</p>}
    {pack.rewardDefinitions.length ? <div className={styles.dlcPackRewards} aria-label="Récompenses du pack">
      <p>Collection du pack · les titres, bannières et cadres s’équipent pour cette session.</p>
      {pack.rewardDefinitions.map(reward => <button type="button" key={reward.id}
        disabled={props.locked || !available || !props.unlockedCosmeticIds?.includes(reward.id)}
        aria-pressed={props.equippedRewardIds?.includes(reward.id) ?? false}
        onClick={() => props.onEquipReward?.(reward.id)}>
        {reward.label} · {props.equippedRewardIds?.includes(reward.id) ? "équipé" : props.unlockedCosmeticIds?.includes(reward.id) ? "équiper" : "à débloquer"}
      </button>)}
    </div> : null}
  </details>;
}
