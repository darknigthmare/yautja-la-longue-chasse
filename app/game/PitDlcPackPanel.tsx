"use client";
/* eslint-disable @next/next/no-img-element -- installed local DLC panoramas */
import { useState } from "react";
import { PIT_DLC_CATALOGUE, getPitDlcPack, pitDlcStageArtUrl, type PitDlcChallenge, type PitDlcPack } from "./systems/pitDlcCatalogue";
import { isPitDlcArenaAvailable, isPitDlcPackAvailable, refreshPitDlc } from "./systems/pitDlcRuntime";
import { isPitVersusFighterId, canPitFighterEnterMode, type PitVersusFighterId } from "./systems/pitRosterExpansion";
import { type PitArenaId } from "./systems/pitCombat";
import { getPitDlcChallengeAvailability, getPitDlcChallengeCombatOptions } from "./systems/pitDlcChallenges";
import type { PitFighterId } from "./systems/pitCombat";
import { usePitDlc } from "./usePitDlc";
import PitDlcSilhouette from "./PitDlcSilhouette";
import styles from "./PitSelectionFlow.module.css";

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
  const detection = usePitDlc();
  const [browsedPack, setBrowsedPack] = useState<string | null>(null);
  const pack = getPitDlcPack(browsedPack ?? props.fighterId) ?? PIT_DLC_CATALOGUE.packs[0];
  if (!pack) return null;
  const available = isPitDlcPackAvailable(pack.fighterId);
  const canChoose = isPitVersusFighterId(pack.fighterId) && canPitFighterEnterMode(pack.fighterId, props.mode);
  const canChooseStage = props.mode === "cpu" || props.mode === "local" || props.mode === "training";
  return <details className={styles.dlcPackPanel} data-pit-dlc-catalogue>
    <summary>Packs THE PIT · décors et défis</summary>
    <div className={styles.dlcPackHeading}>
      <label>Explorer un pack
        <select value={pack.id} onChange={event => setBrowsedPack(event.target.value)} disabled={props.locked}>
          {PIT_DLC_CATALOGUE.packs.map(entry => <option key={entry.id} value={entry.id}>{entry.title}{isPitDlcPackAvailable(entry.fighterId) ? " · installé" : " · non installé"}</option>)}
        </select>
      </label>
      <span>{detection.phase === "loading" ? "VÉRIFICATION…" : available ? "INSTALLÉ" : "NON INSTALLÉ"}</span>
      <button type="button" disabled={props.locked || detection.phase === "loading"} onClick={() => { void refreshPitDlc(); }}>Actualiser les packs</button>
    </div>
    <h3>{pack.title}</h3>
    <p>{pack.intro}</p>
    {props.notice && <p role="status">{props.notice}</p>}
    {!props.progressionReady && <p>Les défis nécessitent la progression de ton profil pour enregistrer leurs récompenses.</p>}
    <p className={styles.dlcPackSource}>{pack.sourceWork} · {pack.continuityNote}</p>
    {pack.role === "boss" ? <p>Boss de parcours : les défis proposent un duel contre ce boss dans son décor.</p> : <button type="button" disabled={props.locked || !canChoose} onClick={() => { if (isPitVersusFighterId(pack.fighterId)) props.onFighterChange(pack.fighterId); }}>Choisir ce combattant</button>}
    <div className={styles.dlcPackStages}>
      {pack.stages.map(stage => {
        const installed = isPitDlcArenaAvailable(stage.id);
        return <article key={stage.id} data-pit-dlc-pack-stage={stage.id}>
          <div>{installed ? <img src={pitDlcStageArtUrl(stage.id)} alt="" loading="lazy" decoding="async" style={{ objectPosition: stage.sector === 1 ? "right" : "left" }} /> : <PitDlcSilhouette stage />}</div>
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
      <p>Collection du pack · titres, bannières textuelles et cadres de profil pour cette session.</p>
      {pack.rewardDefinitions.map(reward => <button type="button" key={reward.id}
        disabled={props.locked || !props.unlockedCosmeticIds?.includes(reward.id)}
        aria-pressed={props.equippedRewardIds?.includes(reward.id) ?? false}
        onClick={() => props.onEquipReward?.(reward.id)}>
        {reward.label} · {props.equippedRewardIds?.includes(reward.id) ? "équipé" : props.unlockedCosmeticIds?.includes(reward.id) ? "équiper" : "à débloquer"}
      </button>)}
    </div> : null}
  </details>;
}
