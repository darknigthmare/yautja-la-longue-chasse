"use client";
/* eslint-disable @next/next/no-img-element -- clan house portraits are existing local bitmap resources. */
/**
 * Clan war battle campaigns — the war-table console of the clan ship.
 * Implements the 2026-12-05 conquest request (see systems/clanWarConquestV1.ts
 * for the rules and formulas). Each mission point launches an existing game
 * mode and maps its own callback to ConquestMissionResultV1.
 */
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import type { SaveGame } from "./types";
import ClanWarConsoleArt from "./ClanWarConsoleArt";
import ClanWarAssaultV106 from "./ClanWarAssaultV106";
import ClanWarConvoyRouteV105 from "./ClanWarConvoyRouteV105";
import ClanWarEvacuationV100 from "./ClanWarEvacuationV100";
import styles from "./ClanWarConquestV1.module.css";
import v114 from "./ClanWarMissionsV114.module.css";
import { MISSIONS } from "./data";
import homeworldCasting from "./data/homeworldClanCastingV115.json";
import { DEFAULT_WAR_RULES_V6 } from "./systems/clanWarBibleV6";
import { createWarFencePortV94 } from "./systems/clanWarFenceV94";
import { emptyCustomizationV146, outfitForModeV146 } from "./systems/hunterCustomizationV146";
import { normalizeHunterAppearanceV146 } from "./save";
import {
  CHIEF_DUEL_MODE_ID_V1, CONQUEST_CLANS_V1, CONQUEST_DATA_V1, applyConquestMissionResultV1, chiefDuelUnlockedV1,
  conquestClanV1, conquestHeldShareV1, conquestModeV1, conquestPlanetV1, conquestPointLaunchIssueV1, conquestRankLabelV1,
  createConquestCampaignV1, startConquestDispatchV1,
  type ConquestCampaignV1, type ConquestClanV1, type ConquestLauncherV1, type ConquestOutcomeV1, type ConquestPointV1, type ConquestRegionV1,
} from "./systems/clanWarConquestV1";
import { createConquestStoreV1, type ConquestLoadStatusV1, type ConquestStoreV1 } from "./systems/clanWarConquestStoreV1";
import {
  advanceConquestTheatreV1, conquestAssaultDraftV1, conquestDispatchDurationV1, conquestEvacuationDraftV1,
  conquestHuntMissionIdV1, conquestOutcomeFromHuntV1, conquestOutcomeFromPitV1, conquestOutcomeFromSiegeV1, conquestOffersCommandV1, conquestOutcomeFromCommandV1,
  conquestOutcomeFromV114V1, conquestOutcomeFromV115V1, conquestPointSeedV1, conquestTheatreOutcomeV1,
  conquestTheatreSiteNameV1, conquestV114TemplateV1, createConquestTheatreV1, queueConquestEvacuationV1,
  conquestOutcomeFromRaidV1, conquestRaidThreatV1, resolveConquestDispatchV1, type ConquestTheatreKindV1, type ConquestTheatreV1,
  conquestDispatchOffersCommandV1, conquestOutcomeFromDispatchCommandV1, conquestOutcomeFromTheatreFieldV1,
} from "./systems/clanWarConquestTheatreV1";
import { queuePreparedWarAssaultV106 } from "./systems/clanWarAssaultV106";
import {
  WAR_LINE_ROSTER_V114, WAR_RTS_HEIGHT_V114, WAR_RTS_WIDTH_V114, WAR_STEALTH_HEIGHT_V114, WAR_STEALTH_WIDTH_V114,
  actWarStealthV114, activateWarLineSupportV114, createWarLineV114, createWarRtsV114, createWarStealthV114,
  deployWarLineV114, deployWarRtsV114, orderWarRtsV114, stepWarLineV114, stepWarRtsV114, warStealthVisibleCellV114,
  type WarStealthActionV114,
} from "./systems/clanWarMissionModesV114";
import type { WarMissionModeV115 } from "./systems/clanWarOperationsV115";
import type { PitNarrativeResultInput } from "./systems/pitNarrativeTrialsV57";
import type { PitVersusFighterId } from "./systems/pitRosterExpansion";
import type { PitArenaId } from "./systems/pitCombat";
import { clanWarFieldActionKindForModeV1, clanWarFieldActionRaidKindForModeV1, clanWarFieldActionTheatreKindForModeV1 } from "./systems/clanWarFieldActionV1";
import type { MissionResult } from "./types";
import { wornTrophyHuntV1 } from "./systems/wornTrophyHuntV1";

const HuntCanvas = lazy(() => import("./HuntCanvas"));
const PitCanvas = lazy(() => import("./PitCanvas"));
const ClanWarOperationsV115 = lazy(() => import("./ClanWarOperationsV115"));
// Siege contract (built separately): { seed, regionName, enemyClanName, onComplete({outcome}), onExit? }.
const ClanWarSiegeV1 = lazy(() => import("./ClanWarSiegeV1").then(module => ({ default: module.ClanWarSiegeV1 })));
// Real-time command contract: { seed, regionName, enemyClanName, onComplete({outcome, dishonour}), onExit? }.
// Field action contract (hunt engine on a generated war level): { kind, seed, regionName, enemyClanName, biome?, save, encounterRun?, onComplete({outcome}), onExit? }.
const ClanWarFieldActionV1 = lazy(() => import("./ClanWarFieldActionV1").then(module => ({ default: module.ClanWarFieldActionV1 })));
const ClanWarCommandV1 = lazy(() => import("./ClanWarCommandV1").then(module => ({ default: module.ClanWarCommandV1 })));

type SlotState = { status: ConquestLoadStatusV1 | "loading"; campaign: ConquestCampaignV1 | null; message: string };
interface Run { pointId: string; outcome: ConquestOutcomeV1 | null }

const OUTCOME_LABEL: Record<ConquestOutcomeV1, string> = { victory: "Victoire", defeat: "Défaite", retreat: "Repli" };
const RTS_CHOICE_BUTTON: React.CSSProperties = { display: "grid", gap: 6, alignContent: "start", textAlign: "left", padding: "14px 16px" };
/** What each theatre mission plays as in real time (choice button detail). */
const THEATRE_FIELD_TEXT: Record<string, string> = {
  "assault-v106": "Votre chasseur mène l’assaut : batteries, garnison, capitaine, puis extraction.",
  "convoy-v105": "Ouvrez la route devant le convoi : il roule derrière vous et s’arrête sous le feu.",
  "evacuation-v100": "Tenez les points d’embarquement pendant que les blessés partent, sous les assauts.",
  "canyon-m037": "Escortez le convoi jusqu’au passage, puis inspectez les deux balises du canyon.",
};
const FAMILY_GLYPH: Record<string, string> = { operation: "◆", hunt: "✶", duel: "⚔", siege: "▣" };
/** Wall clock read only from event handlers (campaign timestamps). */
const wallClock = () => Date.now();
const entropy = () => { const value = new Uint32Array(1); globalThis.crypto.getRandomValues(value); return value[0]; };
const project = (longitude: number, latitude: number) => ({ x: (longitude + 180) / 360 * 100, y: (90 - latitude) / 180 * 100 });
const portraitFor = (clan: ConquestClanV1) => clan.homeRegionId
  ? (homeworldCasting.bindings as readonly { regionId: string; role: string; src: string }[]).find(item => item.regionId === clan.homeRegionId && item.role === "clan-representative")?.src ?? null
  : null;

/** Diegetic entry: war table of the clan ship, one battle campaign per enemy clan. */
export default function ClanWarConquestV1({ save, active }: { save: SaveGame; active: boolean }) {
  const stores = useMemo<Record<string, ConquestStoreV1>>(() => Object.fromEntries(CONQUEST_CLANS_V1.map(clan => [clan.id,
    createConquestStoreV1(clan.id, () => typeof window === "undefined" ? null : window.localStorage,
      typeof window === "undefined" ? null : createWarFencePortV94())])), []);
  const [slots, setSlots] = useState<Record<string, SlotState>>(() => Object.fromEntries(CONQUEST_CLANS_V1.map(clan => [clan.id, { status: "loading", campaign: null, message: "" }])));
  const [clanId, setClanId] = useState(CONQUEST_CLANS_V1[0].id);
  const [view, setView] = useState<"table" | "campaign">("table");
  const [pointId, setPointId] = useState<string | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [notice, setNotice] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      for (const clan of CONQUEST_CLANS_V1) {
        const loaded = await stores[clan.id].load();
        if (cancelled) return;
        setSlots(current => ({ ...current, [clan.id]: { status: loaded.status, campaign: loaded.campaign, message: loaded.message } }));
      }
    })();
    return () => { cancelled = true; };
  }, [stores]);

  const clan = conquestClanV1(clanId)!;
  const slot = slots[clanId];
  const campaign = slot.campaign;
  const planet = useMemo(() => campaign ? conquestPlanetV1(campaign.planetId) : undefined, [campaign]);

  const persist = useCallback(async (next: ConquestCampaignV1, replace = false) => {
    setSlots(current => ({ ...current, [next.clanId]: { ...current[next.clanId], campaign: next } }));
    const result = await stores[next.clanId].save(next, replace);
    setSlots(current => ({ ...current, [next.clanId]: { ...current[next.clanId], status: result.ok ? "ready" : current[next.clanId].status, message: result.ok ? "" : result.message } }));
    return result.ok;
  }, [stores]);

  function declareWar() {
    if (slot.status === "loading" || slot.status === "conflict" || slot.status === "unreadable") return;
    const next = createConquestCampaignV1(clan.id, entropy(), wallClock());
    setConfirmReset(false); setPointId(null); setRun(null);
    void persist(next, true).then(ok => setNotice(ok ? `Monde de bataille généré : ${conquestPlanetV1(next.planetId)?.name ?? next.planetId}.` : "Campagne générée en mémoire ; archive non confirmée."));
    setView("campaign");
  }
  function record(outcome: ConquestOutcomeV1, id = run?.pointId) {
    if (!campaign || !id) return;
    const update = applyConquestMissionResultV1(campaign, { pointId: id, outcome }, wallClock());
    setNotice(update.message);
    setRun(null);
    if (update.accepted) void persist(update.campaign);
  }
  const conclude = useCallback((outcome: ConquestOutcomeV1) => setRun(current => current && !current.outcome ? { ...current, outcome } : current), []);

  const points = campaign?.regions.flatMap(region => region.points) ?? [];
  const point = points.find(item => item.id === pointId) ?? null;
  const region = point ? campaign!.regions.find(item => item.id === point.regionId)! : null;
  const runPoint = run ? points.find(item => item.id === run.pointId) ?? null : null;
  const writable = slot.status !== "conflict" && slot.status !== "unreadable" && slot.status !== "incompatible";

  if (run && runPoint && campaign) return <MissionRunner key={`${runPoint.id}#${runPoint.attempts}`} save={save} campaign={campaign} clan={clan}
    point={runPoint} region={campaign.regions.find(item => item.id === runPoint.regionId)!} biome={planet?.landBiome ?? "temperate"}
    outcome={run.outcome} active={active} onConclude={conclude} onRecord={record} onPersist={persist} onAbandon={() => setRun(null)}/>;

  return <section className={styles.table} data-testid="clan-war-conquest-v1" data-conquest-view={view} aria-labelledby="conquest-v1-title">
    <ClanWarConsoleArt art="council-table" className={styles.backdrop} decorative/>
    <header className={styles.header}>
      <div><p className={styles.kicker}>TABLE DE GUERRE · PONT DU NAVIRE DE CLAN</p><h3 id="conquest-v1-title">Campagnes de bataille</h3>
        <p>Choisissez un clan à défier. Les anciens tracent un monde inconnu sur la table ; chaque région tombe point par point, et seul le duel des chefs tranche la guerre.</p></div>
      {view === "campaign" && <button type="button" className={styles.ghost} onClick={() => { setView("table"); setPointId(null); }}>↶ Dossiers des clans</button>}
    </header>
    {notice && <p className={styles.notice} role="status">{notice}</p>}
    {slot.message && <p className={styles.warning} role="alert">{slot.message}</p>}

    {view === "table" && <div className={styles.dossiers}>
      <nav className={styles.clanList} aria-label="Clans ennemis">
        {CONQUEST_CLANS_V1.map(item => {
          const state = slots[item.id];
          const held = state.campaign ? Math.round(conquestHeldShareV1(state.campaign) * 100) : null;
          return <button key={item.id} type="button" aria-pressed={item.id === clanId} data-conquest-clan={item.id} onClick={() => { setClanId(item.id); setConfirmReset(false); }}>
            <strong>{item.name}</strong>
            <small>{item.chief.name} · {conquestRankLabelV1(item.chief.rankId)}</small>
            <span className={styles.slotState}>{state.status === "loading" ? "lecture…" : state.campaign ? state.campaign.status === "victory" ? "monde conquis" : `campagne · ${held} % tenu` : state.status === "empty" ? "aucune guerre" : "archive verrouillée"}</span>
          </button>;
        })}
      </nav>
      <article className={styles.dossier} data-conquest-dossier={clan.id}>
        <div className={styles.dossierHead}>
          {portraitFor(clan) ? <figure className={styles.portrait}><img src={portraitFor(clan)!} alt="" width={120} height={180} loading="lazy"/><figcaption>Représentant de la maison · n’établit ni l’identité ni le rang du chef</figcaption></figure>
            : <div className={styles.sigil} aria-hidden="true"><span/><span/><span/></div>}
          <div>
            <p className={styles.kicker}>DOSSIER DU CLAN · {clan.status === "bible" ? "BIBLE" : "CRÉATION DU PROJET"}</p>
            <h4>{clan.name}</h4>
            <p>{clan.statusNote}</p>
            <p className={styles.sigilText}>{clan.sigil}</p>
          </div>
        </div>
        <dl className={styles.chief}>
          <div><dt>Chef</dt><dd>{clan.chief.name}</dd></div>
          <div><dt>Rang</dt><dd>{conquestRankLabelV1(clan.chief.rankId)} · Level 7</dd></div>
          <div><dt>Titre</dt><dd>{clan.chief.title}</dd></div>
          <div><dt>Source</dt><dd>{clan.chief.status === "project" ? "invention du projet" : clan.chief.status === "bible-proposed" ? "Bible · proposition" : "Bible"}</dd></div>
        </dl>
        {clan.chief.statusNote && <p className={styles.small}>{clan.chief.statusNote}</p>}
        <p className={styles.small}>Terrains favoris : {clan.preferredBiomes.join(", ")}. Les modes de mission sont tirés selon la doctrine du clan.</p>
        <div className={styles.actions}>
          {slot.campaign && <button type="button" data-conquest-open onClick={() => setView("campaign")}>Ouvrir la campagne</button>}
          {!slot.campaign && <button type="button" data-conquest-declare disabled={!active || slot.status === "loading" || slot.status === "conflict" || slot.status === "unreadable"} onClick={declareWar}>Déclarer la guerre · générer un monde</button>}
          {slot.campaign && !confirmReset && <button type="button" className={styles.ghost} disabled={!active || !writable} onClick={() => setConfirmReset(true)}>Nouvelle campagne…</button>}
          {slot.campaign && confirmReset && <button type="button" className={styles.danger} onClick={declareWar}>Confirmer : abandonner ce monde et en tracer un autre</button>}
          {slot.status === "incompatible" && <button type="button" className={styles.danger} onClick={declareWar}>Remplacer l’archive illisible par une nouvelle campagne</button>}
        </div>
      </article>
    </div>}

    {view === "campaign" && campaign && planet && <div className={styles.campaign}>
      <div className={styles.worldHead}>
        <div><p className={styles.kicker}>MONDE DE BATAILLE · {planet.landBiome.toUpperCase()}</p><h4>{planet.name}</h4><p className={styles.small}>{planet.subtitle}</p></div>
        <div className={styles.readouts}>
          <span>Régions tenues <strong>{campaign.regions.filter(item => item.owner === "player").length}/{campaign.regions.length}</strong></span>
          <span>Duel des chefs <strong>{campaign.status === "victory" ? "remporté" : chiefDuelUnlockedV1(campaign) ? "ouvert" : "scellé"}</strong></span>
          <span>Archive <strong>{slot.status === "ready" ? "confirmée" : "en mémoire"}</strong></span>
        </div>
      </div>
      {campaign.status === "victory" && <p className={styles.victory} role="status">{planet.name} est conquis. {clan.chief.name} a été vaincu dans The Pit ; les Matriarches fixeront les termes (G-8).</p>}
      <div className={styles.mapFrame}>
        <svg className={styles.map} viewBox="0 0 360 180" preserveAspectRatio="none" role="img" aria-label={`Carte des régions de ${planet.name}`}>
          <rect width="360" height="180" className={styles.ocean}/>
          {planet.territories.map(territory => {
            const owner = campaign.regions.find(item => item.id === territory.regionId);
            const lons = territory.points.map(p => p[0]);
            if (Math.max(...lons) - Math.min(...lons) > 180) return null;
            const d = territory.points.map((p, i) => `${i ? "L" : "M"}${(p[0] + 180).toFixed(2)} ${(90 - p[1]).toFixed(2)}`).join("") + "Z";
            return <path key={territory.id} d={d} className={owner?.owner === "player" ? styles.held : owner?.capital ? styles.capital : styles.enemy}
              style={{ "--control": (owner?.controlPercent ?? 0) / 100 } as CSSProperties}/>;
          })}
        </svg>
        {campaign.regions.map(item => { const source = planet.regions.find(r => r.id === item.id); if (!source) return null; const at = project(source.longitude, source.latitude);
          return <span key={item.id} className={styles.regionTag} style={{ left: `${at.x}%`, top: `${at.y}%` }} aria-hidden="true">{item.controlPercent} %</span>; })}
        {points.map(item => { const at = project(item.longitude, item.latitude); const mode = conquestModeV1(item.modeId)!;
          return <button key={item.id} type="button" className={styles.point} data-conquest-point={item.id} data-family={mode.family} data-status={item.status}
            aria-pressed={pointId === item.id} style={{ left: `${at.x}%`, top: `${at.y}%` }} onClick={() => setPointId(item.id)}
            aria-label={`${mode.label} · ${campaign.regions.find(r => r.id === item.regionId)?.name} · ${item.status === "done" ? "accompli" : "ouvert"}`}>
            <span aria-hidden="true">{item.status === "done" ? "✓" : FAMILY_GLYPH[mode.family]}</span></button>; })}
      </div>
      <div className={styles.lower}>
        <ol className={styles.regions} aria-label="Contrôle des régions">
          {campaign.regions.map(item => <li key={item.id} data-conquest-region={item.id} data-owner={item.owner}>
            <span className={styles.regionName}>{item.capital ? "⚑ " : ""}{item.name}</span>
            <span className={styles.bar} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={item.controlPercent} aria-label={`Contrôle de ${item.name}`}><i style={{ width: `${item.controlPercent}%` }}/></span>
            <strong>{item.controlPercent} %</strong>
            <small>{item.capital ? `Capitale · ${clan.chief.name}` : `${item.points.filter(p => p.status === "done").length}/${item.points.length} points`}</small>
          </li>)}
        </ol>
        <aside className={styles.briefing} aria-live="polite">
          {point && region ? <PointBriefing campaign={campaign} clan={clan} point={point} region={region} disabled={!active || !writable}
            onLaunch={() => { const issue = conquestPointLaunchIssueV1(campaign, point.id); if (issue) { setNotice(issue); return; } setNotice(""); setRun({ pointId: point.id, outcome: null }); }}/>
            : <p>Sélectionnez un point de mission sur la carte. ◆ opération · ✶ chasse · ▣ siège · ⚔ duel du chef.</p>}
        </aside>
      </div>
      <details className={styles.log}><summary>Chronique de la campagne ({campaign.log.length})</summary>
        {campaign.log.slice().reverse().map((entry, index) => <p key={`${entry.at}-${index}`}>{entry.text}</p>)}</details>
      <p className={styles.small}>Règle : contrôle d’une région = points accomplis ÷ points de la région. Une défaite rouvre un point déjà pris (pression adverse), jamais une région conquise. Monde généré aléatoirement à la déclaration de guerre ; archive séparée par clan, sans effet sur la chronique principale.</p>
    </div>}
  </section>;
}

function PointBriefing({ campaign, clan, point, region, disabled, onLaunch }: {
  campaign: ConquestCampaignV1; clan: ConquestClanV1; point: ConquestPointV1; region: ConquestRegionV1; disabled: boolean; onLaunch: () => void;
}) {
  const mode = conquestModeV1(point.modeId)!;
  const issue = conquestPointLaunchIssueV1(campaign, point.id);
  const template = mode.launcher === "v114" || mode.launcher === "dispatch" ? conquestV114TemplateV1(mode.id, point.difficulty) : null;
  return <div data-conquest-briefing={point.id}>
    <p className={styles.kicker}>{region.name} · menace {point.difficulty}/{CONQUEST_DATA_V1.tuning.difficulty.max}</p>
    <h5>{mode.id === CHIEF_DUEL_MODE_ID_V1 ? `Duel des chefs contre ${clan.chief.name}` : template?.title ?? mode.label}</h5>
    <p>{mode.id === CHIEF_DUEL_MODE_ID_V1 ? `Le ${clan.name} accepte un duel sanctionné dans The Pit (G-7). La victoire livre la capitale et met fin à la guerre.` : template?.briefing ?? `Mode : ${mode.label}.`}</p>
    <p className={styles.small}>Mode tiré : {mode.label} · tentatives {point.attempts} · {point.status === "done" ? "accompli" : "ouvert"}</p>
    {issue && <p className={styles.warning}>{issue}</p>}
    <button type="button" data-conquest-launch disabled={disabled || Boolean(issue)} onClick={onLaunch}>{mode.id === CHIEF_DUEL_MODE_ID_V1 ? "Descendre dans The Pit" : "Lancer la mission"}</button>
  </div>;
}

function MissionRunner({ save, campaign, clan, point, region, biome, outcome, active, onConclude, onRecord, onPersist, onAbandon }: {
  save: SaveGame; campaign: ConquestCampaignV1; clan: ConquestClanV1; point: ConquestPointV1; region: ConquestRegionV1; biome: string;
  outcome: ConquestOutcomeV1 | null; active: boolean; onConclude: (outcome: ConquestOutcomeV1) => void;
  onRecord: (outcome: ConquestOutcomeV1, pointId?: string) => void; onPersist: (next: ConquestCampaignV1) => Promise<boolean>; onAbandon: () => void;
}) {
  const mode = conquestModeV1(point.modeId)!;
  // RTS-type points: the war chief first chooses real time (new) or order cycles (existing version, unchanged).
  const offersCommand = conquestOffersCommandV1(mode.id);
  const [rtsChoice, setRtsChoice] = useState<"command" | "cycles" | null>(null);
  // Assault, front and infiltration points: the hunter can lead the action in person (hunt engine) or command the original version.
  const fieldKind = clanWarFieldActionKindForModeV1(mode.id);
  const [fieldChoice, setFieldChoice] = useState<"field" | "command" | null>(null);
  // Detached operation: « Mener le raid » (field-action raid) beside « Envoyer le détachement »; never while a detachment is en route.
  const raidKind = clanWarFieldActionRaidKindForModeV1(mode.id);
  const [raid, setRaid] = useState(false);
  // Detached operation commanded remotely (2026-12-06): real-time squad command, same dispatch result path; same rule as the raid.
  const offersRemote = conquestDispatchOffersCommandV1(mode.id);
  const [remote, setRemote] = useState(false);
  // Theatre missions (2026-12-06): played in real time on the hunt engine, or the original order-cycle version.
  const theatreKind = mode.launcher === "theatre" ? clanWarFieldActionTheatreKindForModeV1(mode.id) : null;
  const [theatreChoice, setTheatreChoice] = useState<"field" | "cycles" | null>(null);
  const choosingField = fieldKind !== null && fieldChoice === null && !outcome;
  const choosingTheatre = theatreKind !== null && theatreChoice === null && !outcome;
  const choosing = (offersCommand && rtsChoice === null && !outcome) || choosingField || choosingTheatre;
  const launcher: ConquestLauncherV1 = (offersCommand && rtsChoice === "command") || (offersRemote && remote) ? "command"
    : (fieldKind !== null && fieldChoice === "field") || (raidKind !== null && raid) || (theatreKind !== null && theatreChoice === "field") ? "field" : mode.launcher;
  const seed = conquestPointSeedV1(campaign.entropy, point);
  const fullScreen = !outcome && !choosing && (launcher === "hunt" || launcher === "pit" || launcher === "field");
  const conclusion = <div className={styles.conclusion} data-conquest-outcome={outcome ?? "pending"}>
    {outcome ? <>
      <strong>Résultat : {OUTCOME_LABEL[outcome]}</strong>
      <button type="button" data-conquest-record onClick={() => onRecord(outcome, point.id)}>Consigner sur la table de guerre</button>
    </> : <>
      <span>Mission en cours · {mode.label} · {region.name}</span>
      <button type="button" className={styles.ghost} data-conquest-retreat onClick={() => onConclude("retreat")}>Ordonner le repli</button>
    </>}
  </div>;
  let body: React.ReactNode = null;
  if (choosingField) body = <div data-conquest-field-choice role="group" aria-label="Façon de mener cette mission" style={{ display: "grid", gap: 12 }}>
    <p style={{ margin: 0 }}>Deux façons de mener cette mission. Le résultat compte de la même manière sur la table de guerre.</p>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
      <button type="button" data-conquest-field="field" style={RTS_CHOICE_BUTTON} onClick={() => setFieldChoice("field")}><strong>Mener soi-même</strong>
        <small>Votre chasseur sur le terrain : lames, plasma et camouflage, en temps réel.</small></button>
      <button type="button" data-conquest-field="command" style={RTS_CHOICE_BUTTON} onClick={() => setFieldChoice("command")}><strong>Commander</strong>
        <small>La version d’origine : ordres donnés depuis le poste, {mode.label}.</small></button>
    </div>
  </div>;
  else if (choosingTheatre) body = <div data-conquest-theatre-choice role="group" aria-label="Façon de mener cette opération" style={{ display: "grid", gap: 12 }}>
    <p style={{ margin: 0 }}>Deux façons de mener cette opération. Le résultat compte de la même manière sur la table de guerre.</p>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
      <button type="button" data-conquest-theatre-mode="field" style={RTS_CHOICE_BUTTON} onClick={() => setTheatreChoice("field")}><strong>Mener sur le terrain · temps réel</strong>
        <small>{THEATRE_FIELD_TEXT[mode.id] ?? "Votre chasseur sur le terrain, en temps réel."}</small></button>
      <button type="button" data-conquest-theatre-mode="cycles" style={RTS_CHOICE_BUTTON} onClick={() => setTheatreChoice("cycles")}><strong>Ordres par cycles</strong>
        <small>La version d’origine : ordres du front et cycles résolus, {mode.label}.</small></button>
    </div>
  </div>;
  else if (launcher === "field" && theatreKind && theatreChoice === "field") body = <Suspense fallback={<p role="status">Insertion sur le théâtre…</p>}>
    <ClanWarFieldActionV1 kind={theatreKind} seed={seed} regionName={region.name} enemyClanName={clan.name} biome={biome} save={save}
      encounterRun={point.attempts} onComplete={result => onConclude(conquestOutcomeFromTheatreFieldV1(result))} onExit={() => setTheatreChoice(null)}/></Suspense>;
  else if (launcher === "command" && remote) body = <Suspense fallback={<p role="status">Liaison avec le détachement…</p>}>
    <ClanWarCommandV1 seed={seed} regionName={region.name} enemyClanName={clan.name}
      onComplete={result => onConclude(conquestOutcomeFromDispatchCommandV1(result))} onExit={() => setRemote(false)}/></Suspense>;
  else if (launcher === "field" && raid && raidKind) body = <Suspense fallback={<p role="status">Le détachement embarque…</p>}>
    <ClanWarFieldActionV1 kind={raidKind} seed={seed} regionName={region.name} enemyClanName={clan.name} biome={biome} save={save}
      threat={conquestRaidThreatV1(mode.id, point.difficulty)} encounterRun={point.attempts}
      onComplete={result => onConclude(conquestOutcomeFromRaidV1(result))} onExit={() => setRaid(false)}/></Suspense>;
  else if (launcher === "field" && fieldKind) body = <Suspense fallback={<p role="status">Insertion sur le terrain…</p>}>
    <ClanWarFieldActionV1 kind={fieldKind} seed={seed} regionName={region.name} enemyClanName={clan.name} biome={biome} save={save}
      encounterRun={point.attempts} onComplete={result => onConclude(result.outcome)} onExit={() => setFieldChoice(null)}/></Suspense>;
  else if (choosing) body = <div data-conquest-rts-choice role="group" aria-label="Façon de commander cette bataille" style={{ display: "grid", gap: 12 }}>
    <p style={{ margin: 0 }}>Deux façons de mener cette bataille. Le résultat compte de la même manière sur la table de guerre.</p>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
      <button type="button" data-conquest-rts="command" style={RTS_CHOICE_BUTTON} onClick={() => setRtsChoice("command")}><strong>Commander en temps réel</strong>
        <small>Carte du champ, escouades, brouillard de guerre : vous donnez les ordres pendant que la bataille se joue.</small></button>
      <button type="button" data-conquest-rts="cycles" style={RTS_CHOICE_BUTTON} onClick={() => setRtsChoice("cycles")}><strong>Ordres par cycles</strong>
        <small>La version d’origine : ordres donnés par cycles, {mode.label}.</small></button>
    </div>
  </div>;
  else if (launcher === "command") body = <Suspense fallback={<p role="status">Ouverture du poste de commandement…</p>}>
    <ClanWarCommandV1 seed={seed} regionName={region.name} enemyClanName={clan.name}
      onComplete={result => onConclude(conquestOutcomeFromCommandV1(result))} onExit={() => setRtsChoice(null)}/></Suspense>;
  else if (launcher === "v114") body = <V114Mission engine={mode.engine as "line" | "stealth" | "rts"} difficulty={point.difficulty} seed={seed} active={active && !outcome} onConclude={onConclude}/>;
  else if (launcher === "dispatch") body = <DispatchMission campaign={campaign} point={point} seed={seed} onConclude={onConclude} onPersist={onPersist}
    onRaid={raidKind && !outcome ? () => setRaid(true) : undefined} onRemote={offersRemote && !outcome ? () => setRemote(true) : undefined}/>;
  else if (launcher === "v115") body = <Suspense fallback={<p role="status">Ouverture du poste d’opérations…</p>}>
    <ClanWarOperationsV115 rules={DEFAULT_WAR_RULES_V6} persist={false} offerRealtime={false} active={active && !outcome} initialMode={mode.engine as WarMissionModeV115}
      onOutcome={report => onConclude(conquestOutcomeFromV115V1(report))}/></Suspense>;
  else if (launcher === "theatre") body = <TheatreMission kind={mode.engine as ConquestTheatreKindV1} seed={seed} active={active && !outcome} onConclude={onConclude}/>;
  else if (launcher === "siege") body = <Suspense fallback={<p role="status">Préparation du siège…</p>}>
    <ClanWarSiegeV1 seed={seed} regionName={region.name} enemyClanName={clan.name}
      onComplete={result => onConclude(conquestOutcomeFromSiegeV1(result))} onExit={() => onConclude("retreat")}/></Suspense>;
  else if (launcher === "hunt") body = <HuntMission save={save} biome={biome} point={point} onConclude={onConclude}/>;
  else if (launcher === "pit") body = <ChiefDuel save={save} clan={clan} point={point} onConclude={onConclude}/>;
  return <section className={styles.runner} data-conquest-run={point.id} data-conquest-launcher={choosing ? "choice" : launcher} aria-label={`Mission · ${mode.label}`}>
    <header className={styles.header}><div><p className={styles.kicker}>MISSION DE CAMPAGNE · {region.name.toUpperCase()}</p><h3>{mode.id === CHIEF_DUEL_MODE_ID_V1 ? `Duel des chefs · ${clan.chief.name}` : mode.label}</h3></div>
      <button type="button" className={styles.ghost} onClick={onAbandon} disabled={!outcome && launcher !== "dispatch"} title="Revenir sans consigner">↶ Table de guerre</button></header>
    {conclusion}
    {fullScreen && typeof document !== "undefined" ? createPortal(<div className={styles.fullscreen} data-war-realtime-run="conquest">{body}</div>, document.body) : body}
  </section>;
}

function V114Mission({ engine, difficulty, seed, active, onConclude }: { engine: "line" | "stealth" | "rts"; difficulty: number; seed: number; active: boolean; onConclude: (o: ConquestOutcomeV1) => void }) {
  const tick = CONQUEST_DATA_V1.tuning.missionTickMs;
  const [line, setLine] = useState(() => createWarLineV114(seed, 50, difficulty, 0));
  const [stealth, setStealth] = useState(() => createWarStealthV114(0));
  const [rts, setRts] = useState(() => createWarRtsV114(50, 0, 0));
  const [squad, setSquad] = useState("own-1");
  const phase = engine === "line" ? line.phase : engine === "stealth" ? stealth.phase : rts.phase;
  const concluded = useRef(false);
  useEffect(() => {
    const result = conquestOutcomeFromV114V1(phase);
    if (result !== "pending" && !concluded.current) { concluded.current = true; onConclude(result); }
  }, [phase, onConclude]);
  useEffect(() => {
    if (!active || engine === "stealth") return;
    const timer = window.setInterval(() => engine === "line" ? setLine(stepWarLineV114) : setRts(stepWarRtsV114), engine === "line" ? tick.line : tick.rts);
    return () => window.clearInterval(timer);
  }, [active, engine, tick.line, tick.rts]);
  const act = (action: WarStealthActionV114) => { if (active) setStealth(state => actWarStealthV114(state, action)); };
  const keys: Record<string, WarStealthActionV114> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", z: "up", s: "down", q: "left", d: "right", w: "up", a: "left", e: "interact" };
  if (engine === "line") return <div data-testid="conquest-line-v114">
    <div className={v114.progress}><span>Poste allié {line.ownBase} PV</span><span>AP {line.ap}/160</span><span>Poste adverse {line.enemyBase} PV</span></div>
    <div className={v114.line} role="img" aria-label="Front latéral">
      <div className={v114.ownBase}>POSTE</div><div className={v114.enemyBase}>CIBLE</div>
      {line.actors.map(actor => <span key={actor.id} className={actor.side === "own" ? v114.ownUnit : v114.enemyUnit} style={{ left: actor.x + "%" }}>{actor.side === "own" ? "ᛉ" : "◆"}<small>{actor.hp}</small></span>)}
    </div>
    <div className={v114.deploy}>{WAR_LINE_ROSTER_V114.map((unit, index) => <button type="button" key={unit.id} disabled={!active || line.ap < unit.cost} onClick={() => setLine(state => deployWarLineV114(state, index))}><strong>{unit.title}</strong><small>{unit.cost} AP</small></button>)}</div>
    <button type="button" disabled={!active || line.tick - line.lastSpecial < 22} onClick={() => setLine(activateWarLineSupportV114)}>Appui coordonné</button>
  </div>;
  if (engine === "stealth") return <div data-testid="conquest-stealth-v114">
    <div className={v114.progress}><span>Alarme {stealth.alarm}/4</span><span>Énergie {stealth.energy}/10</span><span>Relais {stealth.planted ? "neutralisé" : "actif"}</span></div>
    <div className={v114.stealthField} role="group" tabIndex={0} aria-label="Terrain d’infiltration : flèches, ZQSD ou WASD, E pour neutraliser"
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => { const action = keys[event.key]; if (action) { event.preventDefault(); act(action); } }}>
      <div className={v114.stealthMap} aria-hidden="true">{Array.from({ length: WAR_STEALTH_WIDTH_V114 * WAR_STEALTH_HEIGHT_V114 }, (_, index) => {
        const cell = warStealthVisibleCellV114(stealth, index % WAR_STEALTH_WIDTH_V114, Math.floor(index / WAR_STEALTH_WIDTH_V114));
        const glyph = { wall: "■", hero: "H", guard: "S", relay: "R", exit: "E", floor: "·" }[cell];
        const kind = { wall: v114.wall, hero: v114.hero, guard: v114.guard, relay: v114.objective, exit: v114.exit, floor: v114.floor }[cell];
        return <span key={index} className={kind}>{glyph}</span>; })}</div>
    </div>
    <div className={v114.arrows}>{(["up", "left", "down", "right"] as const).map(action => <button key={action} type="button" disabled={!active} onClick={() => act(action)}>{{ up: "↑ Haut", left: "← Gauche", down: "↓ Bas", right: "→ Droite" }[action]}</button>)}</div>
    <div className={v114.actions}><button type="button" disabled={!active} onClick={() => act("crouch")}>Profil bas</button><button type="button" disabled={!active} onClick={() => act("cloak")}>Camouflage</button><button type="button" disabled={!active} onClick={() => act("interact")}>Neutraliser le relais</button></div>
  </div>;
  return <div data-testid="conquest-rts-v114">
    <div className={v114.progress}><span>PC {rts.points}</span><span>Ouest {rts.leftCapture}/7</span><span>Est {rts.rightCapture}/7</span><span>Tenue {rts.hold}/6</span></div>
    <div className={v114.rtsMap} role="group" aria-label="Bataille vue de dessus">{Array.from({ length: WAR_RTS_WIDTH_V114 * WAR_RTS_HEIGHT_V114 }, (_, index) => {
      const x = index % WAR_RTS_WIDTH_V114, y = Math.floor(index / WAR_RTS_WIDTH_V114);
      const own = rts.units.find(u => u.side === "own" && u.x === x && u.y === y), enemy = rts.units.find(u => u.side === "enemy" && u.x === x && u.y === y);
      const post = y === 3 && (x === 3 || x === 7);
      return <button type="button" key={index} className={own ? v114.rtsOwn : enemy ? v114.rtsEnemy : post ? v114.rtsPoint : v114.rtsGround} aria-label={`Case ${x}, ${y}`}
        disabled={!active} onClick={() => own ? setSquad(own.id) : setRts(state => orderWarRtsV114(state, squad, x, y))}>{own ? "A" : enemy ? "E" : post ? "◉" : "·"}</button>; })}</div>
    <button type="button" disabled={!active || rts.points < 35} onClick={() => setRts(deployWarRtsV114)}>Renfort · 35 PC</button>
  </div>;
}

function DispatchMission({ campaign, point, seed, onConclude, onPersist, onRaid, onRemote }: { campaign: ConquestCampaignV1; point: ConquestPointV1; seed: number; onConclude: (o: ConquestOutcomeV1) => void; onPersist: (next: ConquestCampaignV1) => Promise<boolean>; onRaid?: () => void; onRemote?: () => void }) {
  const [now, setNow] = useState(0);
  useEffect(() => { const refresh = () => setNow(Date.now()); const first = window.setTimeout(refresh, 0); const timer = window.setInterval(refresh, 1000); return () => { window.clearTimeout(first); window.clearInterval(timer); }; }, []);
  const template = conquestV114TemplateV1(point.modeId, point.difficulty);
  const duration = conquestDispatchDurationV1(point.modeId, point.difficulty);
  if (!point.dispatch) return <div className={styles.panel} data-conquest-dispatch-choice role="group" aria-label="Façon de mener l’opération détachée"><p>{template?.briefing}</p>
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${1 + (onRaid ? 1 : 0) + (onRemote ? 1 : 0)}, minmax(0, 1fr))`, gap: 12 }}>
      <button type="button" data-conquest-dispatch style={RTS_CHOICE_BUTTON} onClick={() => { const update = startConquestDispatchV1(campaign, point.id, wallClock(), duration); if (update.accepted) void onPersist(update.campaign); }}>
        <strong>Envoyer le détachement</strong><small>Il part sans vous ; son rapport arrive après {Math.ceil(duration / 1000)} s. Vous pouvez quitter la table et revenir.</small></button>
      {onRaid && <button type="button" data-conquest-raid style={RTS_CHOICE_BUTTON} onClick={onRaid}>
        <strong>Mener le raid</strong><small>Vous prenez la tête du détachement, en temps réel : reconnaître, frapper la cible, puis regagner l’extraction avant la relève.</small></button>}
      {onRemote && <button type="button" data-conquest-dispatch-command style={RTS_CHOICE_BUTTON} onClick={onRemote}>
        <strong>Commander le détachement à distance</strong><small>Depuis le poste, en temps réel : carte du champ, escouades et brouillard de guerre. Vous donnez les ordres sans descendre.</small></button>}
    </div></div>;
  const left = point.dispatch.dueAt - now;
  return <div className={styles.panel}><p>Détachement en route · {template?.title}</p>
    <p role="status">{now === 0 ? "…" : left > 0 ? `Rapport attendu dans ${Math.ceil(left / 1000)} s.` : "Le rapport est arrivé."}</p>
    <button type="button" disabled={now === 0 || left > 0} onClick={() => onConclude(resolveConquestDispatchV1(point.modeId, point.difficulty, seed))}>Recevoir le rapport</button></div>;
}

function TheatreMission({ kind, seed, active, onConclude }: { kind: ConquestTheatreKindV1; seed: number; active: boolean; onConclude: (o: ConquestOutcomeV1) => void }) {
  const [theatre, setTheatre] = useState<ConquestTheatreV1>(() => createConquestTheatreV1(kind, seed));
  const [message, setMessage] = useState("");
  const concluded = useRef(false);
  const state = conquestTheatreOutcomeV1(theatre);
  useEffect(() => { if (state !== "pending" && !concluded.current) { concluded.current = true; onConclude(state); } }, [state, onConclude]);
  const apply = (operation: (current: ConquestTheatreV1["simulation"]) => { state: ConquestTheatreV1["simulation"]; accepted: boolean; message: string }) => {
    const result = operation(theatre.simulation); setMessage(result.message);
    if (result.accepted) setTheatre(current => ({ ...current, simulation: result.state }));
    return result.accepted;
  };
  const resolve = () => { const next = advanceConquestTheatreV1(theatre); setTheatre(next.theatre); setMessage(next.message); };
  const disabled = !active || state !== "pending";
  return <div className={styles.panel} data-conquest-theatre={kind}>
    <p className={styles.small}>Théâtre d’opération · cycle {theatre.cycles}/{theatre.maxCycles}. {kind === "assault-v106" ? `Objectif : prendre ${conquestTheatreSiteNameV1(theatre, theatre.targetId)}.` : kind === "convoy-v105" ? "Objectif : livrer un convoi sur une route d’au moins deux étapes." : kind === "evacuation-v100" ? `Objectif : évacuer les blessés vers ${conquestTheatreSiteNameV1(theatre, theatre.targetId)}.` : "Objectif : livrer le convoi au Passage des Lames Plates, puis inspecter le canyon."}</p>
    {kind === "assault-v106" && <ClanWarAssaultV106 simulation={theatre.simulation} draft={conquestAssaultDraftV1(theatre)} disabled={disabled}
      onReserve={plan => apply(current => queuePreparedWarAssaultV106(current, conquestAssaultDraftV1({ ...theatre, simulation: current }), plan))}
      onRecon={() => setMessage("La reconnaissance se prépare depuis la carte du front ; ici, l’assaut est le mandat.")}/>}
    {(kind === "convoy-v105" || kind === "canyon-m037") && <ClanWarConvoyRouteV105 simulation={theatre.simulation} fromId={theatre.fromId} disabled={disabled}
      onUpdate={operation => apply(operation)} onInspect={id => setMessage(`Site ${conquestTheatreSiteNameV1(theatre, id)} inspecté.`)}/>}
    {kind === "evacuation-v100" && <>
      <ClanWarEvacuationV100 simulation={theatre.simulation} draft={conquestEvacuationDraftV1(theatre)}/>
      <button type="button" disabled={disabled || theatre.simulation.orders.some(order => order.kind === "evacuate")} onClick={() => apply(() => queueConquestEvacuationV1(theatre))}>Ordonner l’évacuation</button>
    </>}
    <div className={styles.actions}><button type="button" data-conquest-resolve disabled={disabled} onClick={resolve}>Résoudre le cycle</button></div>
    {message && <p role="status" className={styles.small}>{message}</p>}
  </div>;
}

function HuntMission({ save, biome, point, onConclude }: { save: SaveGame; biome: string; point: ConquestPointV1; onConclude: (o: ConquestOutcomeV1) => void }) {
  const mission = MISSIONS.find(item => item.id === conquestHuntMissionIdV1(biome)) ?? MISSIONS[0];
  const outfit = outfitForModeV146(save.customizationV146 ?? emptyCustomizationV146(), "campaign");
  const appearance = outfit ? normalizeHunterAppearanceV146(outfit.appearance) : save.appearance;
  return <Suspense fallback={<p role="status">Insertion sur le territoire…</p>}>
    <HuntCanvas mission={mission} encounterRun={point.attempts} wornTrophiesV1={wornTrophyHuntV1(save)} loadout={save.loadout} inventory={save.inventory} appearance={appearance}
      difficulty={save.settings.difficultyId} controlBindings={save.settings.controlBindings} huntAccessibility={save.settings.huntAccessibility}
      reducedGore={save.settings.reducedGore} screenShake={save.settings.screenShake} highContrastVision={save.settings.highContrastVision}
      onFinish={(result: MissionResult) => onConclude(conquestOutcomeFromHuntV1(result))}
      onAbort={(result: MissionResult) => onConclude(conquestOutcomeFromHuntV1(result, true))}/>
  </Suspense>;
}

function ChiefDuel({ save, clan, point, onConclude }: { save: SaveGame; clan: ConquestClanV1; point: ConquestPointV1; onConclude: (o: ConquestOutcomeV1) => void }) {
  const leftId = CONQUEST_DATA_V1.duel.playerFighterId as PitVersusFighterId;
  const rightId = clan.chief.pitFighterId as PitVersusFighterId;
  const encounter = useMemo(() => ({ id: `conquest-${clan.id}-${point.id}-${point.attempts}`, leftId, rightId, arenaId: CONQUEST_DATA_V1.duel.arenaId as PitArenaId }), [clan.id, point.id, point.attempts, leftId, rightId]);
  const result = useRef<PitNarrativeResultInput | null>(null);
  return <Suspense fallback={<p role="status">Ouverture de The Pit…</p>}>
    <PitCanvas narrativeEncounter={encounter} controlBindings={save.settings.controlBindings} highContrast={save.settings.highContrastVision}
      reducedGore={save.settings.reducedGore} screenShake={save.settings.screenShake} exitLabel="Retour à la table de guerre"
      onNarrativeComplete={input => { result.current = input; }}
      onExit={() => onConclude(conquestOutcomeFromPitV1(result.current, leftId, rightId))}/>
  </Suspense>;
}
