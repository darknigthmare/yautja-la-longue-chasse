"use client";
import { resolveHunterPresentationV3 } from "./systems/hunterAppearanceIdentityV3";
import { normalizeHunterAppearanceV146 } from "./save";

/* eslint-disable @next/next/no-img-element -- keep the original transparent source image */
import { LastLooksPanel } from "./LastLooksPanel";
import React, { Suspense, useMemo, useRef, useState } from "react";
import { useWarpPlayableV206 } from "./useWarpPlayableV206";
import type { YautjaVocalFactory } from "./systems/yautjaVocalAudio";
import type { GameSfxId } from "./sound";
import type { MissionResult, SaveGame } from "./types";
import type { ChronicleAccessContext } from "./systems/clanChronicle";
import { MISSIONS } from "./data";
import {
  WARP_BRANCHES_V165, WARP_COMPONENTS_V165, WARP_PROTOTYPE_ARC_V165, WARP_W02_CONTRACTS_V165, WARP_W02_STEPS_V165,
  W02_HUNT_BASE_MISSION_ID_V165, WARP_W02_BONSHO_V165, WARP_W02_TERRACE_ALERT_V165,
  actWarpVillageV165, advanceWarpAirfieldW05, advanceWarpBranchEncounterV165, advanceWarpGreybackWGB, advanceWarpHarborW03, advanceWarpPlainsW04, warpHarborAlertedW03, advanceWarpCliffW01, advanceWarpCommonRouteV165, advanceWarpFjordW01, advanceWarpFortressW01, advanceWarpSurveyR2, applyW02HuntResultV165, branchVisitV165, canLaunchW02HuntV165, canReturnFromWarpV165,
  advanceWarpContractV165, advanceWarpPrototypeLeadV9, advanceWarpPrototypeSearchV10, createWarpEpochsV165, departWarpContractV165, departWarpV165, evaluateWarpDepartureV165, installWarpModuleV165, inspectWarpEpochsV165, normalizeWarpEpochsV165, warpContractAvailableV165,
  resolveW02StepV165, returnFromWarpV165, selectWarpBranchV165, verifyWarpComponentV165,
  warpAccessContextFromSaveV165, warpConditionsV165, warpVillageRankAllowed, warpW02HuntMissionV165,
  type WarpEpochsStateV165, type WarpUpdateV165,
} from "./systems/warpEpochsV165";
import { mergeLegacyTantalusV167 } from "./systems/tantalusV164";
import { warpVillageView, type WarpVillageOrder, type WarpVillageRecord } from "./systems/warpVillageR2M048";
import TantalusPanelV164 from "./TantalusPanelV164";
import { shipReceiptV161 } from "./systems/shipReceiptV161";
import { warpCommonViewR2 } from "./systems/warpCommonRouteR2";
import WarpCommonSceneR2, { WarpSurveySceneR2 } from "./WarpCommonSceneR2";
import WarpPrototypeLeadSceneV9 from "./WarpPrototypeLeadSceneV9";
import { warpPrototypeLeadContextV9 } from "./systems/warpPrototypeLeadCampaignV9";
import WarpPrototypeSearchSceneV10 from "./WarpPrototypeSearchSceneV10";
import { activeWarpPrototypeSearchV10, warpPrototypeSearchContextV10 } from "./systems/warpPrototypeSearchCampaignV10";
import { exileFinaleBlockedV1 } from "./systems/exileFinaleV1";
import { shipPaintForHullV15 } from "./systems/shipAppearance";
import WarpFjordScene from "./WarpFjordScene";
import WarpFortressScene from "./WarpFortressScene";
import WarpCliffScene from "./WarpCliffScene";
import WarpHarborScene from "./WarpHarborScene";
import { W03_HARBOR_BRANCH } from "./systems/warpHarborW03";
import WarpPlainsScene from "./WarpPlainsScene";
import WarpAirfieldScene from "./WarpAirfieldScene";
import WarpGreybackScene from "./WarpGreybackScene";
import WarpBranchEncounterV165 from "./WarpBranchEncounterV165";
import WarpContractSceneR2 from "./WarpContractSceneR2";
import WarpBranchActionChooserV1 from "./WarpBranchActionChooserV1";
import { warpContractRoute, type WarpContractBranch } from "./systems/warpContractsR2";
import { isWarpEncounterBranch, warpEncounterView, type WarpEncounterBranch } from "./systems/warpBranchEncounterV165";
import { readWarpFieldRecord, W05_AIRFIELD_JOURNAL, WGB_GREYBACK_JOURNAL } from "./systems/warpFieldJournalV165";
import { W04_PLAINS_BRANCH } from "./systems/warpPlainsW04";
import { cliffView } from "./systems/warpCliffW01";
import { W01_FJORD_BRANCH, W01_FJORD_ROUTES } from "./systems/warpFjordW01";
import TroisCendresExpedition from "./TroisCendresExpedition";
import styles from "./WarpEpochsPanelV165.module.css";

const HuntCanvas = React.lazy(() => import("./HuntCanvas"));

export interface WarpEpochsPanelV165Props {
  save: SaveGame;
  createYautjaVocalAudio?: YautjaVocalFactory;
  onSound?: (sound: GameSfxId) => void;
  /** Disponibilité réelle du vaisseau, lue par le client (jamais devinée ici). */
  shipContext?: ChronicleAccessContext;
  /** Settings, archive transfers and another unconfirmed scene suspend input. */
  suspended?: boolean;
  /** Écrit l'état dans la sauvegarde ; false si l'écriture est refusée.
   * `clearLegacyTantalus` (V167) : l'ancien dossier `tantalusV164` est repris
   * dans `state` et doit être effacé dans la même écriture. */
  onPersist(state: WarpEpochsStateV165, clearLegacyTantalus?: boolean): boolean;
  onClose(): void;
  onOpenNavigation?(): void;
  /** Opens the Bad Blood endings; the panel only says whether the way is open. */
  onOpenExileFinale?(): void;
}

function WarpVillage({ record, inBranch, eligible, onOrder }: {
  record: WarpVillageRecord | undefined;
  inBranch: boolean;
  eligible: boolean;
  onOrder: (order: WarpVillageOrder) => void;
}) {
  const view = warpVillageView(record?.orders ?? []);
  if (!inBranch && !record) return null;
  const stage = !record || record.orders.length < 2 ? "Reconnaissance" : record.orders.length < 4 ? "Passage" : "Rassemblement";
  return <article className={styles.section} aria-labelledby="warp-village-title" data-warp-village
    data-warp-village-place={view.location} data-warp-village-completed={view.complete} data-warp-village-choice={view.choice}>
    <h4 id="warp-village-title">La branche qu’on ne possède pas</h4>
    <p>Hameau des Cèdres · {view.complete ? "Trajet consigné" : stage}</p>
    {inBranch ? <><h5>{view.site.name}</h5><p>{view.site.ground}</p></> :
      !view.complete && <p>Reprends le relevé lors de ton prochain voyage vers W-02.</p>}
    {(inBranch || view.complete) && <p aria-live="polite">{view.note}</p>}
    {inBranch && !eligible && !view.complete && <p className={styles.missing}>Une expédition Elite peut reprendre ce relevé.</p>}
    {inBranch && !view.complete && <div className={styles.actions}>
      {view.options.map(option => <button key={option.id} type="button" disabled={!eligible}
        data-warp-village-order={option.id} onClick={() => onOrder(option.id)}>{option.label}</button>)}
    </div>}
  </article>;
}

export default function WarpEpochsPanelV165({ save, createYautjaVocalAudio, onSound, shipContext = { personalShipAvailable: false }, suspended = false, onPersist, onClose, onOpenNavigation, onOpenExileFinale }: WarpEpochsPanelV165Props) {
  const wornAppearance = useMemo(() => resolveHunterPresentationV3(save, "campaign", normalizeHunterAppearanceV146).appearance, [save]);
  // V167 : un ancien dossier `tantalusV164` est relu dans l'état Warp commun.
  const merged = useMemo(() => mergeLegacyTantalusV167(save.warpEpochsV165, save.tantalusV164, save.createdAt), [save]);
  const state = useMemo(() => merged.state ?? normalizeWarpEpochsV165(save.warpEpochsV165, save.createdAt) ?? createWarpEpochsV165(save.createdAt), [merged, save]);
  const ctx = useMemo(() => warpAccessContextFromSaveV165(save, shipContext), [save, shipContext]);
  const leadContext = useMemo(() => warpPrototypeLeadContextV9(save, shipContext), [save, shipContext]);
  const searchContext = useMemo(() => warpPrototypeSearchContextV10(save, shipContext), [save, shipContext]);
  const exileBlocked = useMemo(() => exileFinaleBlockedV1(save), [save]);
  const searchActive = useMemo(() => activeWarpPrototypeSearchV10(save), [save]);
  const ownedHull = useMemo(() => shipReceiptV161(save).receipt, [save]);
  const warpInspection = useMemo(() => inspectWarpEpochsV165(save.warpEpochsV165, save.createdAt), [save]);
  const playRootV206 = useRef<HTMLElement>(null);
  useWarpPlayableV206(playRootV206, !!state.activeWarpTripId);
  const [message, setMessage] = useState("");
  const [hunting, setHunting] = useState(false);
  const base = MISSIONS.find(mission => mission.id === W02_HUNT_BASE_MISSION_ID_V165);
  const w02 = branchVisitV165(state, "W-02");
  const terraceAlerted = w02.alertedPassages.includes(WARP_W02_TERRACE_ALERT_V165);
  const huntMissions = useMemo(() => base ? {
    initial: warpW02HuntMissionV165(base),
    alerted: warpW02HuntMissionV165(base, true),
  } : null, [base]);
  const huntMission = (terraceAlerted ? huntMissions?.alerted : huntMissions?.initial) ?? null;

  const apply = (update: WarpUpdateV165) => {
    if (!update.accepted) { setMessage(update.message); return false; }
    if (update.changed && !onPersist(update.state, merged.importedLegacy)) { setMessage("Sauvegarde refusée : aucun changement appliqué."); return false; }
    setMessage(update.message); return true;
  };
  const finishHunt = (result: MissionResult, aborted: boolean) => {
    setHunting(false);
    apply(applyW02HuntResultV165(state, result, aborted));
  };

  if (warpInspection.status === "future-version" || warpInspection.status === "invalid-save") return (
    <section className={styles.panel} role="alert" data-warp-epochs-protected-v9>
      <h2>Registre Warp protégé</h2>
      <p>Cette archive ne peut pas être relue avec la campagne actuelle. Son contenu reste conservé ; aucune nouvelle enquête ne le remplace.</p>
      <button type="button" onClick={onClose}>Revenir au dossier de campagne</button>
    </section>
  );

  const searchScene = ownedHull && <WarpPrototypeSearchSceneV10 record={state.prototypeSearchV10}
    context={searchContext} shipId={ownedHull.shipId}
    shipHullPaint={shipPaintForHullV15(save.shipAppearance, ownedHull.shipId, ownedHull.instanceId).hull}
    suspended={suspended} onCommand={command => apply(advanceWarpPrototypeSearchV10(state, command, searchContext))}
    {...(!searchActive ? { onLeave: onClose } : {})} />;

  if (hunting && huntMission) {
    return <div className={styles.hunt} data-warp-hunt-v165="W-02">
      <Suspense fallback={<p className={styles.notice} role="status">Ouverture du seuil…</p>}>
        <HuntCanvas createYautjaVocalAudio={createYautjaVocalAudio} onSound={onSound} mission={huntMission} encounterRun={branchVisitV165(state, "W-02").huntRuns}
          loadout={save.loadout} inventory={save.inventory} explorationProgress={save.exploration}
          appearance={wornAppearance} difficulty={save.settings.difficultyId} controlBindings={save.settings.controlBindings}
          huntAccessibility={save.settings.huntAccessibility} reducedGore={save.settings.reducedGore}
          screenShake={save.settings.screenShake} highContrastVision={save.settings.highContrastVision}
          onFinish={result => finishHunt(result, false)} onAbort={result => finishHunt(result, true)} />
      </Suspense>
    </div>;
  }

  const conditions = warpConditionsV165(state, ctx);
  const departure = evaluateWarpDepartureV165(state, ctx);
  const spatialRoute = !!state.commonRouteR2 || state.warpQuestOutcome === "non_commence";
  const commonView = warpCommonViewR2(state.commonRouteR2);
  const hull = shipReceiptV161(save).receipt;
  const canWork = !!hull && ctx.blooded && ctx.adjutant && !state.activeWarpTripId;
  const inW02 = state.activeTripBranchId === "W-02";
  const inW01 = state.activeTripBranchId === W01_FJORD_BRANCH;
  const inW03 = state.activeTripBranchId === W03_HARBOR_BRANCH;
  const inW04 = state.activeTripBranchId === W04_PLAINS_BRANCH;
  const { plainsW04: plains } = branchVisitV165(state, W04_PLAINS_BRANCH);
  const inW05 = state.activeTripBranchId === W05_AIRFIELD_JOURNAL.branch;
  const airfield = readWarpFieldRecord(W05_AIRFIELD_JOURNAL, branchVisitV165(state, W05_AIRFIELD_JOURNAL.branch).fieldSurvey);
  const inGreyback = state.activeTripBranchId === WGB_GREYBACK_JOURNAL.branch;
  const greyback = readWarpFieldRecord(WGB_GREYBACK_JOURNAL, branchVisitV165(state, WGB_GREYBACK_JOURNAL.branch).fieldSurvey);
  const fieldRetreat = (inW05 && airfield?.stage !== "returned") || (inGreyback && greyback?.stage !== "returned");
  const { harborW03: harbor } = branchVisitV165(state, W03_HARBOR_BRANCH);
  const { fjordW01: fjord, fortressW01: fortress, cliffW01: cliff } = branchVisitV165(state, W01_FJORD_BRANCH);
  const cliffArchived = cliff && cliffView(cliff).phase === "complete";
  const huntLaunch = canLaunchW02HuntV165(state);
  const renderEncounter = (branch: WarpEncounterBranch, surveyed: boolean) => {
    if (!surveyed) return null;
    const visit = branchVisitV165(state, branch);
    if (visit.branchEncounter && warpEncounterView(branch, visit.branchEncounter).phase === "complete") {
      return <article data-warp-encounter-register={branch}>
        <h4>Trophée archivé · {visit.trophy?.name}</h4>
        <p>{visit.trophy?.circumstances}</p>
      </article>;
    }
    return state.activeTripBranchId === branch
      ? <WarpBranchActionChooserV1 key={state.activeWarpTripId ?? "none"} sceneId="encounter" branch={branch} state={state} identity={save} onApply={apply}><WarpBranchEncounterV165 key={state.activeWarpTripId} branch={branch} record={visit.branchEncounter}
          identity={save} onAction={action => apply(advanceWarpBranchEncounterV165(state, branch, action))}
          onRetreat={() => apply(returnFromWarpV165(state))} /></WarpBranchActionChooserV1>
      : <p>Engage un nouveau voyage dans cette branche pour suivre le relevé jusqu’au champion.</p>;
  };
  const renderContracts = (branch: WarpContractBranch) => {
    if (!warpContractAvailableV165(state, branch)) return null;
    const active = state.contractsR2?.active;
    const reports = state.contractsR2?.reports.filter(report => report.branch === branch) ?? [];
    return <article data-warp-contracts={branch}>
      <h4>Contrats rejouables</h4>
      {active?.branch === branch
        ? <WarpContractSceneR2 run={active} onOrder={order => apply(advanceWarpContractV165(state, order))} />
        : <>
          <button type="button" disabled={!departure.allowed || state.warpBranchId !== branch}
            data-warp-contract-start={branch} onClick={() => apply(departWarpContractV165(state, ctx))}>Engager un contrat {branch}</button>
          {!state.activeWarpTripId && state.warpBranchId !== branch && <p>Choisis {branch} sur la carte pour y repartir.</p>}
        </>}
      {reports.length > 0 && <details data-warp-contract-reports={branch}>
        <summary>Rapports de contrat · {reports.length}</summary>
        <ul>{[...reports].reverse().map(report => {
          const route = warpContractRoute(report);
          return <li key={report.tripId} data-warp-contract-archived={report.tripId}>
            {route.title} · {route.posts.map(post => post.label).join(" / ")} · {report.tripId}
          </li>;
        })}</ul>
      </details>}
    </article>;
  };
  const conditionRows = [
    ["blooded", "Rang Blooded"], ["ship", "Vaisseau personnel possédé"], ["adjutant", "Fonction Adjutant"],
    ["quest", "Quête commune réussie"], ["module", "Module installé"],
  ] as const;

  return <section ref={playRootV206} className={styles.panel}
    aria-labelledby={searchActive ? "warp-prototype-v10-title" : "warp-v165-title"} data-warp-epochs-v165
    data-warp-prototype-active-v10={searchActive || undefined}
    data-warp-quest={state.warpQuestOutcome} data-warp-module={String(state.warpModuleInstalled)}
    data-warp-branch={state.warpBranchId ?? "none"} data-warp-trip={state.activeWarpTripId ?? "none"}
    data-warp-return={state.warpReturnReservation}>
    {!searchActive && <>
    {state.activeWarpTripId && <p className={styles.controlsHintV206} aria-hidden="true"><kbd>A</kbd><kbd>D</kbd> marcher · <kbd>E</kbd> agir · <kbd>C</kbd> s’accroupir</p>}
    <header className={styles.header}>
      <div><p className={styles.eyebrow}>WARP · ÉPOQUES · V165</p><h2 id="warp-v165-title">Le Warp</h2></div>
      <button type="button" onClick={onClose} disabled={!!state.activeWarpTripId} title={state.activeWarpTripId ? "Reviens d'abord par le retour réservé" : undefined}>Retour</button>
    </header>
    <p className={styles.notice}>Chapitre facultatif : aucune mission Warp ne valide un rang (WARP-R02, WARP-R24). Expéditions ouvertes : le fjord et la forteresse en 841, le Japon féodal en 1629, le port en 1715, les Grandes Plaines en 1719, la piste de Greyback au XVIIIᵉ siècle, le hangar en 1942 et Tantalus en 2204.</p>
    <p className={styles.message} role="status" aria-live="polite">{message}</p>

    <div className={styles.section}>
      <h3>Conditions de départ (WARP-R01)</h3>
      <ul className={styles.list}>
        {conditionRows.map(([id, label]) => {
          const miss = conditions.find(entry => entry.id === id);
          return <li key={id} className={miss ? styles.missing : styles.ok} data-warp-condition={id} data-met={String(!miss)}>
            {miss ? "✗" : "✓"} {label}{miss ? ` — ${miss.where}` : ""}
          </li>;
        })}
      </ul>
    </div>

    <TroisCendresExpedition key={save.createdAt} owner={save.createdAt}
      available={conditions.length === 0 && !state.activeWarpTripId} chapter={state.cinderChapter ?? 0} verdict={state.cinderVerdict}
      onProgress={(chapter, verdict) => {
        if (state.cinderVerdict) return state.cinderVerdict === verdict;
        if (conditions.length || state.activeWarpTripId) return false;
        return onPersist({ ...state, cinderChapter: chapter, ...(verdict ? { cinderVerdict: verdict } : {}) }, merged.importedLegacy);
      }} />

    <div className={styles.section} data-warp-common-quest>
      <h3>Quête commune (R2-M030 → R2-M032)</h3>
      {spatialRoute && <>
        {!canWork && commonView.section !== "ready" && <p className={styles.missing}>
          L’accès à l’observatoire exige Blooded, le dossier Adjutant et la coque remise au chantier naval.
        </p>}
        <WarpCommonSceneR2 key={commonView.section} view={commonView} identity={save} disabled={!canWork}
          onCommand={command => apply(advanceWarpCommonRouteV165(state, ctx, hull?.instanceId, command))} />
      </>}
      {!spatialRoute && state.warpQuestOutcome === "en_cours" && <>
        <p>Les pièces d’un retour : chaque pièce est testée avant transport.</p>
        <ul className={styles.list}>{WARP_COMPONENTS_V165.map(component => <li key={component.id} data-warp-component={component.id}>
          {component.label} : {state.components[component.id] ? `testée (${state.components[component.id] === "reparer" ? "réparée" : "variante"})` : <>
            <button type="button" onClick={() => apply(verifyWarpComponentV165(state, component.id, "reparer"))}>Réparer</button>{" "}
            <button type="button" onClick={() => apply(verifyWarpComponentV165(state, component.id, "variante"))}>Acquérir une variante</button></>}
        </li>)}</ul>
        <div className={styles.actions}>
          <button type="button" onClick={() => apply(installWarpModuleV165(state, "marge"))}>Installer : marge de stabilité</button>
          <button type="button" onClick={() => apply(installWarpModuleV165(state, "fenetre-courte"))}>Installer : fenêtre courte</button>
        </div>
      </>}
      {!spatialRoute && state.warpQuestOutcome === "reussi" && <p className={styles.ok}>Quête réussie. Module installé et calibré.</p>}
    </div>

    <div className={styles.section}>
      <h3>Branches (L-10)</h3>
      <div className={styles.cards}>{WARP_BRANCHES_V165.map(branch => <article key={branch.id} data-warp-branch-card={branch.id} data-status={branch.status}>
        <span className={styles.badge}>{branch.id === W01_FJORD_BRANCH ? "Deux relevés et une contre-chasse" : branch.id === W05_AIRFIELD_JOURNAL.branch ? "Reconnaissance et duel aérien" : isWarpEncounterBranch(branch.id) ? "Reconnaissance et duel" : branch.status === "jouable" ? "jouable" : "non implémentée"}</span>
        <h4>{branch.id} · {branch.label}</h4>
        <p>{branch.canonFrame}</p>
        <p>Scène proposée : {branch.proposedScene}</p>
        {branch.canonHeroes.length > 0 && <p>Héros canon intouchable : {branch.canonHeroes.map(hero => hero.name).join(", ")}</p>}
        <button type="button" disabled={branch.status !== "jouable" || !!state.activeWarpTripId} aria-pressed={state.warpBranchId === branch.id}
          onClick={() => apply(selectWarpBranchV165(state, branch.id))}>{state.warpBranchId === branch.id ? "Choisie" : "Choisir"}</button>
      </article>)}</div>
      <div className={styles.actions}>
        <button type="button" disabled={!departure.allowed} onClick={() => apply(departWarpV165(state, ctx))}>Engager le voyage</button>
        <button type="button" disabled={!canReturnFromWarpV165(state)} onClick={() => apply(returnFromWarpV165(state))}>{state.contractsR2?.active || (inW01 && !cliffArchived) || (inW04 && plains?.stage !== "returned") || fieldRetreat ? "Repli d’urgence (retour réservé)" : "Revenir (retour réservé)"}</button>
      </div>
      {!departure.allowed && !state.activeWarpTripId && <p className={styles.missing}>Départ impossible : {departure.missing.map(m => m.label).join(" · ")}</p>}
      {state.activeWarpTripId && <p>Voyage {state.activeWarpTripId} engagé vers {state.activeTripBranchId}. Le retour reste réservé même si une condition de départ se perd.</p>}
      {state.firstSurveyR2?.stage === "complete" ? <p className={styles.ok} data-warp-survey-complete>
        Le relevé du col est archivé. {state.firstSurveyR2.nicheVisited ? "L’alcôve figure dans le rapport." : "Retour direct par la fenêtre."}
      </p> : inW02 && <WarpBranchActionChooserV1 key={state.activeWarpTripId ?? "none"} sceneId="survey" state={state} identity={save} onApply={apply}><WarpSurveySceneR2 key={state.activeWarpTripId} survey={state.firstSurveyR2} identity={save}
        onAction={action => apply(advanceWarpSurveyR2(state, action))} /></WarpBranchActionChooserV1>}
    </div>

    {state.activeWarpTripId && state.activeTripBranchId && <LastLooksPanel sector="warp" site={state.activeTripBranchId} />}
    {(inW01 || fjord?.returned) && <div className={styles.section} data-warp-w01>
      <h3>W-01 · Scandinavie, 841</h3>
      {fjord?.returned ? <article data-warp-fjord-register data-route={fjord.route}>
        <h4>Registre du vaisseau · Une voile dans la brume</h4>
        <p>{W01_FJORD_ROUTES[fjord.route].label} · {W01_FJORD_ROUTES[fjord.route].finding}</p>
        <p>Voyage {fjord.tripId} · Retour par la fenêtre réservée</p>
      </article> : <WarpBranchActionChooserV1 key={state.activeWarpTripId ?? "none"} sceneId="fjord" state={state} identity={save} onApply={apply}><WarpFjordScene key={state.activeWarpTripId} record={fjord} identity={save}
        onAction={action => apply(advanceWarpFjordW01(state, action))} /></WarpBranchActionChooserV1>}
      {fortress?.stage === "returned" ? <article data-warp-fortress-register>
        <h4>Registre du vaisseau · La forteresse des marées</h4>
        <p>Les marques de relève relient la halle du guet à la tour du guerrier.</p>
        <p>Voyage {fortress.tripId} · Retour par la fenêtre réservée</p>
      </article> : inW01 && fjord?.returned ? <WarpBranchActionChooserV1 key={state.activeWarpTripId ?? "none"} sceneId="fortress" state={state} identity={save} onApply={apply}><WarpFortressScene key={state.activeWarpTripId} record={fortress}
        route={fjord.route} identity={save} onAction={action => apply(advanceWarpFortressW01(state, action))} /></WarpBranchActionChooserV1>
        : fjord?.returned && <p>Engage un nouveau voyage W-01 pour atteindre la forteresse avec ce relevé.</p>}
      {cliffArchived ? <article data-warp-cliff-register>
        <h4>Registre du vaisseau · Le champion de la falaise</h4>
        <p>Agrafe du guet scellée · {cliff.tripId} · Retour par la fenêtre réservée.</p>
      </article> : fortress?.stage === "returned" && (inW01 && fjord ? <WarpBranchActionChooserV1 key={state.activeWarpTripId ?? "none"} sceneId="cliff" state={state} identity={save} onApply={apply}><WarpCliffScene key={state.activeWarpTripId}
        record={cliff} identity={save} onAction={action => apply(advanceWarpCliffW01(state, action))} /></WarpBranchActionChooserV1>
        : <p>Le relevé de la halle indique une troisième visite au guet de la falaise.</p>)}
      {renderContracts("W-01")}
    </div>}

    {(inW03 || harbor?.stage === "returned") && <div className={styles.section} data-warp-w03>
      <h3>W-03 · Le port des Caraïbes, 1715</h3>
      {harbor?.stage === "returned" ? <article data-warp-harbor-register data-harbor-alerted={String(harbor.alerted)}>
        <h4>Registre du vaisseau · Signal d’amarrage</h4>
        <p>{harbor.alerted ? "Relevé par le ponton bas" : "Relevé par le quai principal"} · Voyage {harbor.tripId}</p>
      </article> : <WarpBranchActionChooserV1 key={state.activeWarpTripId ?? "none"} sceneId="harbor" state={state} identity={save} onApply={apply}><WarpHarborScene key={state.activeWarpTripId} record={harbor} alerted={warpHarborAlertedW03(state)}
        identity={save} onAction={action => apply(advanceWarpHarborW03(state, action))} /></WarpBranchActionChooserV1>}
      {renderEncounter(W03_HARBOR_BRANCH, harbor?.stage === "returned")}
      {renderContracts(W03_HARBOR_BRANCH)}
    </div>}

    {(inW04 || plains?.stage === "returned") && <div className={styles.section} data-warp-w04>
      <h3>W-04 · Grandes Plaines, 1719</h3>
      {plains?.stage === "returned" ? <article data-warp-plains-register>
        <h4>Registre du vaisseau · La piste sous le vent</h4>
        <p>Empreintes de la coulée et piste de la lisière · Voyage {plains.tripId}</p>
      </article> : <WarpBranchActionChooserV1 key={state.activeWarpTripId ?? "none"} sceneId="plains" state={state} identity={save} onApply={apply}><WarpPlainsScene key={state.activeWarpTripId} record={plains}
        identity={save} onAction={action => apply(advanceWarpPlainsW04(state, action))} /></WarpBranchActionChooserV1>}
      {renderEncounter(W04_PLAINS_BRANCH, plains?.stage === "returned")}
      {renderContracts(W04_PLAINS_BRANCH)}
    </div>}

    {(inW05 || airfield?.stage === "returned") && <div className={styles.section} data-warp-w05>
      <h3>W-05 · Le hangar et la piste, 1942</h3>
      {airfield?.stage === "returned" ? <article data-warp-airfield-register>
        <h4>Registre du vaisseau · Le carnet des trois feux</h4>
        <p>Carnet du hangar et trois repères aériens · Voyage {airfield.tripId}</p>
      </article> : <WarpBranchActionChooserV1 key={state.activeWarpTripId ?? "none"} sceneId="airfield" state={state} identity={save} onApply={apply}><WarpAirfieldScene key={state.activeWarpTripId} record={airfield}
        identity={save} onAction={action => apply(advanceWarpAirfieldW05(state, action))} /></WarpBranchActionChooserV1>}
      {renderEncounter(W05_AIRFIELD_JOURNAL.branch, airfield?.stage === "returned")}
      {renderContracts(W05_AIRFIELD_JOURNAL.branch)}
    </div>}

    {(inGreyback || greyback?.stage === "returned") && <div className={styles.section} data-warp-wgb>
      <h3>W-GB · La crique des Deux Feux</h3>
      {greyback?.stage === "returned" ? <article data-warp-greyback-register>
        <h4>Registre du vaisseau · La piste de Greyback</h4>
        <p>Relevé de la crique et signe de Greyback · Voyage {greyback.tripId}</p>
      </article> : <WarpGreybackScene key={state.activeWarpTripId} record={greyback}
        identity={save} onAction={action => apply(advanceWarpGreybackWGB(state, action))} />}
      {renderEncounter(WGB_GREYBACK_JOURNAL.branch, greyback?.stage === "returned")}
      {renderContracts(WGB_GREYBACK_JOURNAL.branch)}
    </div>}

    <div className={styles.section} data-warp-w02 data-visits={w02.visits}>
      <h3>W-02 · Japon féodal, 1629</h3>
      <p>Visites : {w02.visits} · morts dans la branche : {w02.deadIds.length + w02.localKills} · objets prélevés : {w02.takenObjectIds.length}{w02.alertedPassages.length ? " · passages alertés : " + w02.alertedPassages.join(", ") : ""}</p>
      <WarpVillage record={w02.r2M048} inBranch={inW02} eligible={warpVillageRankAllowed(save)}
        onOrder={order => { apply(actWarpVillageV165(state, save, order)); }} />
      <h4>Mini-arc (fiches V6 WARP-M16 → M18, rattachement proposé)</h4>
      {WARP_W02_STEPS_V165.map(step => {
        const done = w02.steps[step.id];
        return <article key={step.id} className={styles.section} data-warp-step={step.id} data-resolved={String(!!done?.resolved)}>
          <h4>{step.title}</h4><p>{step.scene}</p>
          {inW02 && step.id === "WARP-M16" && <img className={styles.bonsho} data-warp-bonsho
            src={WARP_W02_BONSHO_V165} alt="Cloche de bronze suspendue à un portique de bois" width={1536} height={1024} />}
          {done?.resolved ? <p className={styles.ok}>Résolue : {step.choices.find(c => c.id === done.choice)?.label} · {done.success ? "réussie" : "sans réussite"}</p>
            : <div className={styles.actions}>{step.choices.map(choice => <button key={choice.id} type="button" disabled={!inW02}
              onClick={() => apply(resolveW02StepV165(state, step.id, choice.id))}>{choice.label}</button>)}</div>}
        </article>;
      })}
      <h4>Chasse complète (mission existante adaptée)</h4>
      <p>Le panorama du col des cèdres situe le duel en 1629. Le terrain et les sprites viennent de « Sang dans la canopée ». Les trophées restent rattachés à la branche W-02.</p>
      {renderContracts("W-02")}
      {terraceAlerted && <p>La cloche a détourné un garde de la terrasse vers le camp. Attends-toi à le retrouver près de la lame.</p>}
      <button type="button" disabled={!huntLaunch.allowed || !huntMission} onClick={() => { setMessage(""); setHunting(true); }}>Lancer la chasse</button>
      {!huntLaunch.allowed && <p className={styles.missing}>{huntLaunch.reason}</p>}
      {w02.trophy && <p className={styles.ok}>Trophée : {w02.trophy.name} — {w02.trophy.circumstances}</p>}
      <h4>Contrats rejouables</h4>
      <ul className={styles.list}>{WARP_W02_CONTRACTS_V165.map(contract => <li key={contract.id}>{contract.label} — non implémenté. {contract.note}</li>)}</ul>
      {w02.epochCompleted && <p className={styles.ok}>Époque terminée dans cette branche.</p>}
    </div>

    <TantalusPanelV164 state={state} onApply={apply} pendingLegacy={merged.pendingLegacy} />

    {state.echoes.length > 0 && <div className={styles.section} data-warp-echoes={state.echoes.length}>
      <h3>Échos temporels</h3>
      <ul className={styles.list}>{state.echoes.map(echo => <li key={echo.id}>{echo.fromBranchId} → {echo.toBranchId} : {echo.text} {echo.effect}</li>)}</ul>
    </div>}

    <div className={styles.section}>
      <WarpPrototypeLeadSceneV9 record={state.prototypeLeadV9} identity={save} context={leadContext}
        onCommand={command => apply(advanceWarpPrototypeLeadV9(state, leadContext, leadContext.hullInstanceId, command, leadContext.blockedReason))} />
    </div>
    </>}
    {searchActive && <h2 id="warp-prototype-v10-title">La signature dans Saal</h2>}
    <div className={styles.section}>
      {!searchActive && state.prototypeLeadV9?.status === "reported" &&
        searchContext.currentSystemId !== "system-oseris" && onOpenNavigation &&
        <button type="button" onClick={onOpenNavigation}>Carte spatiale · rejoindre Oseris</button>}
      {(state.prototypeLeadV9?.status === "reported" || state.prototypeSearchV10) && searchScene}
    </div>
    {searchActive && message && <p role="status">{message}</p>}
    {!searchActive && <div className={styles.section}>
      <h4>La suite de l’arc du prototype</h4>
      <p>Le relevé OR-7 ouvre une sortie de recherche dans Saal. Après le contact et le retour, un chasseur déclaré Bad Blood peut rejoindre les exilés à bord du prototype. La voie Enforcer reste à réaliser.</p>
      {onOpenExileFinale && <><button type="button" data-open-exile-finale disabled={!!exileBlocked || suspended} onClick={onOpenExileFinale}>{save.exileFinaleV1 ? "Reprendre le récit des exilés" : "Rejoindre les exilés"}</button>
        {exileBlocked && <p className={styles.missing}>{exileBlocked}</p>}</>}
      <p>{WARP_PROTOTYPE_ARC_V165.source}</p>
      <ul className={styles.list}>{WARP_PROTOTYPE_ARC_V165.figures.map(figure => <li key={figure.id}>{figure.name} : {figure.role}</li>)}</ul>
    </div>}
  </section>;
}
