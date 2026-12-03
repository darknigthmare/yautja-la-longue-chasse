"use client";
/* eslint-disable @next/next/no-img-element -- installed local DLC panoramas */
import { useState } from "react";
import { PIT_DLC_CATALOGUE, getPitDlcPack, getPitDlcStagePack, pitDlcStageArtUrl, type PitDlcChallenge, type PitDlcPack } from "./systems/pitDlcCatalogue";
import { isPitDlcArenaAvailable, isPitDlcFighterAvailable } from "./systems/pitDlcRuntime";
import { isPitVersusFighterId, canPitFighterEnterMode, type PitVersusFighterId } from "./systems/pitRosterExpansion";
import { type PitArenaId } from "./systems/pitCombat";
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
  onEquipReward?: (id: string) => void;
}

export default function PitDlcPackPanel(props: Props) {
  const [browsedPack, setBrowsedPack] = useState<string | null>(null);
  const pack = getPitDlcPack(browsedPack ?? props.fighterId) ?? PIT_DLC_CATALOGUE.packs[0];
  if (!pack) return null;
  const available = isPitDlcFighterAvailable(pack.fighterId);
  const canChoose = isPitVersusFighterId(pack.fighterId) && canPitFighterEnterMode(pack.fighterId, props.mode);
  const canChooseStage = props.mode === "cpu" || props.mode === "local" || props.mode === "training";
  return <details className={styles.dlcPackPanel} data-pit-dlc-catalogue>
    <summary>Les packs THE PIT · personnages, lieux et défis</summary>
    <div className={styles.dlcPackHeading}>
      <label>Explorer un pack
        <select value={pack.id} onChange={event => setBrowsedPack(event.target.value)} disabled={props.locked}>
          {PIT_DLC_CATALOGUE.packs.map(entry => <option key={entry.id} value={entry.id}>{entry.title}{isPitDlcFighterAvailable(entry.fighterId) ? " · installé" : " · non installé"}</option>)}
        </select>
      </label>
      <span>{available ? "INSTALLÉ" : "NON INSTALLÉ"}</span>
    </div>
    <h3>{pack.title}</h3>
    <p>{pack.intro}</p>
    <p className={styles.dlcPackSource}>{pack.sourceWork} · {pack.continuityNote}</p>
    {pack.role === "boss" && <p>Jouable en duel, en versus local et en entraînement. Pour ses défis, affronte ce boss avec un autre chasseur.</p>}
    <button type="button" disabled={props.locked || !available || !canChoose} onClick={() => { if (isPitVersusFighterId(pack.fighterId) && isPitDlcFighterAvailable(pack.fighterId)) props.onFighterChange(pack.fighterId); }}>Choisir ce combattant</button>
    <div className={styles.dlcPackStages}>
      {pack.stages.map(stage => {
        const installed = isPitDlcArenaAvailable(stage.id);
        const thumbnail = installed && pitStageThumbnail(stage.id);
        return <article key={stage.id} data-pit-dlc-pack-stage={stage.id}>
          <div>{thumbnail ? <img src={thumbnail} alt="" loading="lazy" decoding="async" /> : !installed && <PitDlcSilhouette stage />}</div>
          <h4>{stage.name}</h4>
          <p>{stage.setting}</p>
          <button type="button" disabled={props.locked || !installed || !canChooseStage} onClick={() => { if (isPitDlcArenaAvailable(stage.id)) props.onStageChange(stage.id); }}>{installed ? "Choisir cette arène" : "Pack requis"}</button>
        </article>;
      })}
    </div>
    <div className={styles.dlcPackChallenges}>
      {pack.challenges.map(challenge => <article key={challenge.id} data-pit-dlc-challenge={challenge.id}>
        <h4>{challenge.title}{props.completedChallengeIds?.includes(challenge.id) ? " · ACCOMPLI" : ""}</h4>
        <p>{challenge.objective}</p>
        <small>Récompense : {pack.rewardDefinitions.find(reward => reward.id === challenge.cosmeticReward)?.label ?? challenge.cosmeticReward}</small>
        {props.onChallenge ? <button type="button" disabled={props.locked || !available} onClick={() => props.onChallenge?.(pack, challenge)}>Relever le défi</button> : null}
      </article>)}
    </div>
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
