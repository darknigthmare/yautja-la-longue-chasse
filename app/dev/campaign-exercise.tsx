"use client";

import { useMemo, useState } from "react";
import SpaceBoardingV216 from "../game/SpaceBoardingV216";
import OriginCompanionsPanelO6M27, { type O6M27ActionV217 } from "../game/OriginCompanionsPanelO6M27";
import HomeworldOpenWorldV225, { type OpenWorldExitV225 } from "../game/HomeworldOpenWorldV225";
import { o6M27ChooseV217, o6M27StepV217, o6M27ViewV217, o6M28UnlockedV217 } from "../game/systems/originCompanionsO6M27";
import { rankAtLeastV149 } from "../game/systems/residenceV149";
import { CLAN_SHIP_SPACE_KINDS, type ClanShipSpaceKind } from "../game/systems/clanShipSpaceEncounter";
import { spaceBoardingObjectiveV216 } from "../game/systems/spaceBoardingV216";
import { OPEN_FOOT_ID_V227, OPEN_REGIONS_V225, createOpenWorldV225, openRegionsForV231, stepOpenWorldV225, type OpenCompanionV225, type OpenWorldStateV225 } from "../game/systems/homeworldOpenWorldV225";
import { regionDistrictsV231, terrainDistrictApproachV231 } from "../game/systems/homeworldTerrainV231";
import { HOMEWORLD_REGIONS_V68, type HomeworldRegionIdV68 } from "../game/systems/homeworldRegionsV68";
import { activeInstanceZoneV241, instanceCollisionV241, instanceEntrancesV241 } from "../game/systems/homeworldInstancesV241";
import { sampleRoadTerrainV237 } from "../game/systems/homeworldRoadNetworkV237";
import { huntDiscoverySitesV243 } from "../game/systems/homeworldHuntDiscoveryV243";
import { regionalQuestByIdV245 } from "../game/systems/homeworldQuestCatalogueV245";
import { questStageSiteV245 } from "../game/systems/homeworldQuestsV245";
import type { HuntRoleV242, HuntsSetupV242 } from "../game/systems/homeworldHuntsV242";
import { MOBILITY_CATALOGUE, SAND_SKIMMER_MODEL } from "../game/systems/mobility/catalogue";
import type { SaveGame } from "../game/types";
import styles from "./session.module.css";

type CampaignExercise = "space-boarding" | "origin-companions" | "open-world";
interface Props {
  exercise: CampaignExercise; save: SaveGame; readSave: () => SaveGame;
  replaceSave: (next: SaveGame) => void; suspended: boolean; onNotify: (message: string) => void;
}
const mount = MOBILITY_CATALOGUE.find(item => item.kind === "mount");
const MODELS = [
  { id: OPEN_FOOT_ID_V227, label: "À pied" },
  { id: SAND_SKIMMER_MODEL, label: "Skimmer des dunes · engin d’essai" },
  ...(mount ? [{ id: mount.id, label: mount.name + " · monture d’essai" }] : []),
];
type OpenWorldSceneV243 = "surface" | "quest-discovery" | "cave-entry" | "cave-upper" | "cave-lower" | "elite-entry" | "elite-boss" | "elite-giant" | "elite-world-boss" | "elite-discovery";
const OPEN_WORLD_SCENES_V243: readonly { id: OpenWorldSceneV243; label: string; note: string }[] = [
  { id: "surface", label: "Parcours libre · départ extérieur", note: "Le trajet et les accès se jouent avec les commandes natives depuis le départ choisi." },
  { id: "quest-discovery", label: "Scène isolée · début d’une histoire régionale", note: "Le chasseur commence à pied près de la première piste de la région. Aucune découverte ni décision n’est acquise. E ouvre la piste ou avance une conversation. Le carnet J mène aux prochaines chasses ; X frappe, C tire et V esquive." },
  { id: "cave-entry", label: "Seuil de grotte · entrée à jouer", note: "Le chasseur est placé devant la grotte régionale. À pied, E franchit le seuil ; les deux niveaux et leur sortie restent à parcourir." },
  { id: "cave-upper", label: "Scène isolée · galerie haute", note: "L’entrée de grotte est préparée à pied. Les trois prédateurs, le relevé et le trajet jusqu’à l’escalier restent à jouer." },
  { id: "cave-lower", label: "Scène isolée · dominant souterrain", note: "L’entrée et l’escalier sont préparés à pied, puis le chasseur est placé près du dominant. Aucun adversaire n’est déjà vaincu." },
  { id: "elite-entry", label: "Passage élite · accès à vérifier", note: "Le départ est placé au passage extérieur. Change les prérequis d’essai pour vérifier chaque motif de refus, puis franchis le passage avec E." },
  { id: "elite-boss", label: "Scène isolée · dominant élite", note: "Les prérequis de cette région et son entrée sont préparés. Le dominant et toutes les autres rencontres restent à combattre." },
  { id: "elite-giant", label: "Scène isolée · géant", note: "Les prérequis et le voyage jusqu’au géant sont préparés. Sa santé complète, ses phases et les autres rencontres restent à jouer." },
  { id: "elite-discovery", label: "Scène isolée · première piste régionale", note: "Les prérequis, le passage et la position près du premier indice sont préparés. Aucune découverte ni victoire n’est acquise : examine la piste avec E maintenu, puis poursuis les objectifs du carnet." },
  { id: "elite-world-boss", label: "Scène isolée · boss mondial éveillé", note: "Les prérequis et le voyage sont préparés ; le dominant et le géant sont retirés pour éveiller le boss mondial. Ces deux défaites ne comptent pas comme des victoires jouées ni comme des objectifs accomplis." },
];
type HuntPrerequisitesV242 = "blooded" | "elite" | "expedition" | "prepared";
const IDLE_TRAVERSAL_V243 = { throttle: 0, steer: 0, brake: false, boost: false, interact: false } as const;
/** These positions exist only in the temporary /dev exercise. They are never a campaign baseline. */
function prepareHuntExerciseV243(state: OpenWorldStateV225, scene: OpenWorldSceneV243, region: HomeworldRegionIdV68): OpenWorldStateV225 {
  if (scene === "surface") return state;
  if (scene === "quest-discovery") {
    const quest = regionalQuestByIdV245(region + "-q01")!, site = questStageSiteV245(quest)!;
    let local = state;
    if (site.zoneId) {
      const entrance = instanceEntrancesV241(state).find(item => item.zoneId === site.zoneId
        || item.kind === 'cave' && item.region === region);
      if (!entrance) throw new Error('Lieu de découverte introuvable.');
      Object.assign(local, { x: entrance.x, y: entrance.y, speed: 0 });
      local.enemies = {}; local.patrols = {};
      local = stepOpenWorldV225(local, { ...IDLE_TRAVERSAL_V243, interact: true }).state;
      local = stepOpenWorldV225(local, IDLE_TRAVERSAL_V243).state;
    }
    const dx = site.x - local.x, dy = site.y - local.y;
    Object.assign(local, { x: site.x, y: site.y, elevation: site.zoneId ? 0 : sampleRoadTerrainV237(site).elevation, speed: 0 });
    local.companions = local.companions.map(companion => ({ ...companion, x: companion.x + dx, y: companion.y + dy }));
    local.log = "Scène isolée · une aventure encore inconnue. Le voyage jusqu’à son premier lieu est préparé ; tous ses actes restent à jouer.";
    return local;
  }
  const entrance = instanceEntrancesV241(state).find(item => item.id === (scene.startsWith("elite-") ? "elite-" : "cave-") + region)!;
  const dx = entrance.x - state.x, dy = entrance.y - state.y;
  Object.assign(state, { x: entrance.x, y: entrance.y, elevation: sampleRoadTerrainV237(entrance).elevation, speed: 0 });
  state.companions = state.companions.map(companion => ({ ...companion, x: companion.x + dx, y: companion.y + dy }));
  state.log = "Scène isolée · " + entrance.label;
  if (scene.endsWith("entry")) return state;
  // The preparation removes unrelated surface actors before using the real portal interaction.
  state.enemies = {}; state.patrols = {};
  let local = stepOpenWorldV225(state, { ...IDLE_TRAVERSAL_V243, interact: true }).state;
  local = stepOpenWorldV225(local, IDLE_TRAVERSAL_V243).state;
  if (scene === "cave-lower") {
    const descent = activeInstanceZoneV241(local)?.portals.find(portal => portal.kind === "stairs-down");
    if (descent) {
      local.x = descent.x; local.y = descent.y; local.speed = 0;
      local = stepOpenWorldV225(local, { ...IDLE_TRAVERSAL_V243, interact: true }).state;
      local = stepOpenWorldV225(local, IDLE_TRAVERSAL_V243).state;
    }
  }
  const zone = activeInstanceZoneV241(local);
  const enemies = zone ? local.huntsV242?.zones[zone.id]?.enemies : undefined;
  const role: HuntRoleV242 | null = scene === "elite-world-boss" ? "world-boss" : scene === "elite-giant" ? "giant"
    : scene === "elite-boss" || scene === "cave-lower" ? "boss" : null;
  if (scene === "elite-world-boss" && enemies) {
    for (const enemy of enemies) if (enemy.role === "boss" || enemy.role === "giant") { enemy.hp = 0; enemy.phase = "down"; }
    // No kill receipt is inserted: the prepared absence does not complete either objective.
    local = stepOpenWorldV225(local, IDLE_TRAVERSAL_V243).state;
  }
  const target = role && zone ? local.huntsV242?.zones[zone.id]?.enemies.find(enemy => enemy.role === role) : null;
  if (target && zone) {
    const separation = role === "world-boss" ? 760 : role === "giant" ? 620 : 430;
    placement: for (const offset of [Math.PI, Math.PI / 2, -Math.PI / 2, 0, Math.PI * .75, -Math.PI * .75]) {
      const point = { x: target.x + Math.cos(offset) * separation, y: target.y + Math.sin(offset) * separation };
      if (instanceCollisionV241(zone, point, local.mode === "foot" ? 12 : 24)) continue;
      if (local.huntsV242!.zones[zone.id].enemies.some(enemy => enemy.hp > 0 && Math.hypot(enemy.x - point.x, enemy.y - point.y) < enemy.radius + 100)) continue;
      local.x = point.x; local.y = point.y; local.heading = Math.atan2(target.y - point.y, target.x - point.x); local.speed = 0; break placement;
    }
  }
  if (scene === "elite-discovery" && zone) {
    const site = huntDiscoverySitesV243(zone.id)[0];
    if (site) { local.x = site.x - 42; local.y = site.y; local.heading = 0; local.speed = 0; }
  }
  local.log = "Scène isolée · " + (target?.label ?? zone?.label ?? entrance.label) + ". Aucun règlement de campagne dans cet essai.";
  return local;
}

function BoardingExercise({ suspended }: Pick<Props, "suspended">) {
  const [kind, setKind] = useState<ClanShipSpaceKind>("recovery");
  const [revision, setRevision] = useState(0), [result, setResult] = useState<boolean | null>(null);
  return <section className={styles.campaignLab} data-dev-space-boarding>
    <p>Rencontre préparée uniquement pour cet essai. Les ordres et l’issue viennent du vrai abordage ; aucune prise ni récompense n’est accordée à une campagne.</p>
    <label>Objectif de la rencontre<select data-dev-boarding-kind disabled={suspended} value={kind} onChange={event => {
      const next = CLAN_SHIP_SPACE_KINDS.find(id => id === event.target.value);
      if (next) { setKind(next); setResult(null); setRevision(value => value + 1); }
    }}>{CLAN_SHIP_SPACE_KINDS.filter(id => id !== "escort").map(id => <option key={id} value={id}>{spaceBoardingObjectiveV216(id)}</option>)}</select></label>
    {result === null ? <SpaceBoardingV216 key={kind + ":" + revision} kind={kind} suspended={suspended} onDone={setResult} /> :
      <p role="status" data-dev-boarding-result={result ? "success" : "failed"}>{result ? "Objectif rapporté au sas." : "Retraite de l’équipe."} Résultat conservé uniquement dans cet essai.</p>}
    <button type="button" disabled={suspended} data-dev-boarding-reset onClick={() => { setResult(null); setRevision(value => value + 1); }}>Recommencer l’abordage</button>
  </section>;
}

function CompanionsExercise({ save, readSave, replaceSave, suspended, onNotify }: Omit<Props, "exercise">) {
  const view = o6M27ViewV217(save.originV151), unlocked = o6M28UnlockedV217(save.originV151);
  const act = (action: O6M27ActionV217) => {
    const current = readSave(), origin = current.originV151;
    if (suspended || !origin) return { ok: false, message: "La rencontre est suspendue." };
    const elite = rankAtLeastV149(current.profile.rankId, "elite");
    const result = action.kind === "step" ? o6M27StepV217(origin, action.step, elite) : o6M27ChooseV217(origin, action.choice, elite);
    if (!result.ok) return { ok: false, message: result.reason };
    replaceSave({ ...current, originV151: result.state }); onNotify(result.message);
    return { ok: true, message: result.message };
  };
  return <section className={styles.campaignLab} data-dev-origin-companions>
    <p>Prérequis de test : voie O6 choisie à la création et rang Elite préparés pour le propriétaire temporaire. Aucun accord des compagnons n’est prérempli.</p>
    <OriginCompanionsPanelO6M27 origin={save.originV151} eliteReached={rankAtLeastV149(save.profile.rankId, "elite")} disabled={suspended} onAction={act} />
    <dl data-dev-origin-companions-receipt data-resolved={view.resolved} data-success={view.success ?? "pending"} data-choice={view.choice ?? "pending"} data-saar-unlocked={unlocked}>
      <dt>Ateliers accompagnés</dt><dd>{view.steps.join(", ") || "Aucun"}</dd>
      <dt>Choix</dt><dd>{view.choice ?? "À faire"}</dd>
      <dt>Rencontre résolue</dt><dd>{view.resolved ? "Oui" : "Non"}</dd>
      <dt>Préparatifs de Saar</dt><dd>{unlocked ? "Déverrouillés dans cet essai" : "Attendent la résolution de la rencontre"}</dd>
    </dl>
    {view.resolved && <p role="status">Le panneau natif est clos. Les gestes, l’issue et le choix restent séparés dans le registre temporaire. L’essai O6 · Terrasse permet ensuite de vérifier les préparatifs de Saar avec ses propres prérequis.</p>}
  </section>;
}

function OpenWorldExercise({ suspended }: Pick<Props, "suspended">) {
  const [modelId, setModelId] = useState(SAND_SKIMMER_MODEL);
  const [revision, setRevision] = useState(0), [receipt, setReceipt] = useState<OpenWorldExitV225 | null>(null);
  const [regionId, setRegionId] = useState<string | null>(null);
  const [startRegion, setStartRegion] = useState<HomeworldRegionIdV68 | "capital">("capital");
  const [startDistrict, setStartDistrict] = useState("");
  const [scene, setScene] = useState<OpenWorldSceneV243>("surface");
  const [prerequisites, setPrerequisites] = useState<HuntPrerequisitesV242>("blooded");
  const [withHound, setWithHound] = useState(false);
  const companions = useMemo<OpenCompanionV225[]>(() => withHound
    ? [{ kind: "hound", id: "dev-traversal-hound", name: "Pisteur d’essai", bond: 100 }] : [], [withHound]);
  const selectedRegion = startRegion === "capital" ? "cold-crown" : startRegion;
  const preparedEliteFight = scene === "elite-boss" || scene === "elite-giant" || scene === "elite-world-boss" || scene === "elite-discovery";
  const effectivePrerequisites = preparedEliteFight ? "prepared" : prerequisites;
  const preparedCave = scene === "cave-upper" || scene === "cave-lower";
  const preparedFoot = preparedCave || scene === "quest-discovery";
  const effectiveModelId = preparedFoot ? OPEN_FOOT_ID_V227 : modelId;
  const isMount = MOBILITY_CATALOGUE.find(item => item.id === effectiveModelId)?.kind === "mount";
  const huntsSetupV242 = useMemo<HuntsSetupV242>(() => ({
    rankId: effectivePrerequisites === "blooded" ? "blooded" : "elite",
    expeditions: effectivePrerequisites === "expedition" || effectivePrerequisites === "prepared" ? [selectedRegion] : [],
    completedContracts: effectivePrerequisites === "prepared" ? ["cave-" + selectedRegion + "-guardian"] : [],
  }), [effectivePrerequisites, selectedRegion]);
  const expeditions = useMemo<Readonly<Record<string, unknown>>>(() => Object.fromEntries(huntsSetupV242.expeditions.map(id => [id, { reported: true }])), [huntsSetupV242]);
  const initialState = useMemo(() => {
    const state = createOpenWorldV225(effectiveModelId, { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241,
      huntsVersion: 242, huntsSetupV242, huntContentVersion: 243, huntContentSetupV243: { owner: "2026-12-05T12:00:00.000Z", completedStages: [], completedContracts: [] },
      questVersion: 245, questSetupV245: { owner: "2026-12-05T12:00:00.000Z", progress: {}, completed: [], legacyCompleted: [] },
      isMount, energy: 100, condition: 100, companions, expeditions, mountBond: isMount ? 80 : 0 });
    if (scene !== "surface") return prepareHuntExerciseV243(state, scene, selectedRegion);
    if (startRegion !== "capital") {
      const district = regionDistrictsV231(startRegion).find(item => item.id === startDistrict);
      const point = district ? terrainDistrictApproachV231(district) : openRegionsForV231(231).find(item => item.id === startRegion)!.gate;
      const dx = point.x - state.x, dy = point.y - state.y;
      Object.assign(state, point, { elevation: sampleRoadTerrainV237(point).elevation });
      state.companions = state.companions.map(companion => ({ ...companion, x: companion.x + dx, y: companion.y + dy }));
      state.log = "Départ de contrôle · " + (district?.name ?? HOMEWORLD_REGIONS_V68[startRegion].name);
    }
    return state;
  }, [effectiveModelId, isMount, startRegion, startDistrict, companions, scene, selectedRegion, huntsSetupV242, expeditions]);
  const reset = () => { setReceipt(null); setRegionId(null); setRevision(value => value + 1); };
  return <section className={styles.campaignLab} data-dev-homeworld-open data-dev-hunts-version="242" data-dev-hunt-content-version="243" data-dev-quest-version="245" data-dev-hunts-scene={scene}>
    <p>V245 · Cet essai utilise la traversée, les combats, les histoires régionales et les cartes du jeu dans un registre temporaire. Énergie et état commencent à 100 ; une monture d’essai a un lien à 80. Le parcours libre permet de jouer les trajets depuis les Forges ou un départ régional. Les scènes isolées préparent uniquement les accès et positions annoncés ci-dessous. Rien n’est attribué à une campagne.</p>
    <p>Les voies larges, sentiers piétons, passages de monture et traversées sans trace gardent leurs accès propres. M ouvre la carte, J le carnet ; F permet de descendre ou remonter à l’arrêt. Une destination piétonne propose une dépose puis la marche. Les vigies révèlent les secteurs, les haltes offrent un repos par sortie et les lieux de clan disposent de vrais seuils.</p>
    <p>Les dix grottes ont deux niveaux reliés par un escalier, des prédateurs, un dominant et deux contrats régionaux. Entre à pied avec E ; transport et compagnons restent dehors. Combats à pied avec X pour les lames, C pour le plasma et V pour l’esquive. Oriente le chasseur vers sa cible, évite les tracés orange et attaque pendant la récupération. Le carnet suit les objectifs et les récompenses à rapporter au clan.</p>
    <p>Chacune des dix régions possède aussi un territoire élite extérieur avec des voies locales, des rencontres, un dominant, un géant et un boss mondial. L’accès exige le rang Élite, le rapport d’expédition régional et le contrat du dominant souterrain déjà remis. Le boss mondial s’éveille après la chute du dominant et du géant dans la même sortie. Les transports autorisés franchissent ces passages ; descends pour combattre.</p>
    <p>Les dix biomes disposent de tactiques de combat propres : braises, nappes, seconde onde, charge prolongée ou garde frontale. Trente indices et dix contrats de piste complètent les grandes chasses. Maintiens E pendant 1,5 seconde à pied et immobile pour examiner un point ; une menace, un déplacement ou une autre action interrompt l’examen. Les étapes déjà rapportées au clan sont conservées entre les sorties de campagne.</p>
    <p>Deux cents histoires se découvrent dans les dix régions : vingt par région, dont huit histoires souterraines et quatre prolongements Élite. Chaque aventure compte cinq à huit actes et une décision qui change l’action suivante. Quarante séries comportent trois chapitres. Examine les repères avec E ; J conserve ce que tu as établi et guide vers l’acte courant. Sur un repère de décision, choisis avec les boutons ou les touches 1 et 2. Un retour vivant consigne les actes et les choix en campagne.</p>
    <label>Parcours ou scène<select data-dev-open-world-scene value={scene} disabled={suspended} onChange={event => {
      const selected = OPEN_WORLD_SCENES_V243.find(item => item.id === event.target.value);
      if (selected) { setScene(selected.id); if (selected.id !== "surface" && startRegion === "capital") setStartRegion("cold-crown"); setStartDistrict(""); reset(); }
    }}>{OPEN_WORLD_SCENES_V243.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
    <p data-dev-open-world-preparation>{OPEN_WORLD_SCENES_V243.find(item => item.id === scene)!.note}</p>
    <label>Mode de traversée<select data-dev-open-world-model value={modelId} disabled={suspended || preparedFoot} onChange={event => {
      if (MODELS.some(item => item.id === event.target.value)) { setModelId(event.target.value); reset(); }
    }}>{MODELS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
    {preparedCave && <p>Cette scène intérieure commence à pied. Le mode choisi reste disponible pour le parcours extérieur et les seuils à franchir.</p>}
    {scene === "quest-discovery" && <p>Cette amorce commence à pied pour examiner la piste. Le mode choisi reste disponible dans le parcours libre.</p>}
    <label>Compagnon d’essai<select data-dev-open-world-companion value={withHound ? "hound" : "none"} disabled={suspended} onChange={event => {
      setWithHound(event.target.value === "hound"); reset();
    }}><option value="none">Sans compagnon</option><option value="hound">Chien de chasse · lien d’essai à 100</option></select></label>
    <label>{scene === "surface" ? "Départ d’essai" : "Région de la scène"}<select data-dev-open-world-region value={startRegion} disabled={suspended} onChange={event => {
      const selected = openRegionsForV231(231).find(item => item.id === event.target.value);
      if (event.target.value === "capital" || selected) { setStartRegion(selected?.id ?? "capital"); setStartDistrict(""); reset(); }
    }}>{scene === "surface" && <option value="capital">Forges · départ de campagne</option>}{openRegionsForV231(231).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    {scene === "surface" && startRegion !== "capital" && <label>Secteur à parcourir<select data-dev-open-world-district value={startDistrict} disabled={suspended} onChange={event => {
      if (!event.target.value || regionDistrictsV231(startRegion).some(item => item.id === event.target.value)) { setStartDistrict(event.target.value); reset(); }
    }}><option value="">Porte régionale</option>{regionDistrictsV231(startRegion).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
    <label>Prérequis temporaires<select data-dev-open-world-prerequisites value={effectivePrerequisites} disabled={suspended || preparedEliteFight} onChange={event => {
      const selected = event.target.value;
      if (selected === "blooded" || selected === "elite" || selected === "expedition" || selected === "prepared") { setPrerequisites(selected); reset(); }
    }}><option value="blooded">Blooded · grottes accessibles</option><option value="elite">Élite · rapport régional manquant</option>
      <option value="expedition">Élite + rapport · contrat souterrain manquant</option><option value="prepared">Élite + rapport + contrat souterrain remis</option></select></label>
    <p data-dev-open-world-prerequisites-summary>Rang préparé : {huntsSetupV242.rankId === "blooded" ? "Blooded" : "Élite"}. Rapport et contrat concernent uniquement {HOMEWORLD_REGIONS_V68[selectedRegion].name} : rapport {huntsSetupV242.expeditions.length ? "préparé" : "absent"}, contrat souterrain remis {huntsSetupV242.completedContracts.length ? "préparé" : "absent"}.
      {preparedEliteFight && " Ces prérequis sont imposés par la scène isolée. Le passage élite permet de tester les refus."}</p>
    {!receipt ? <HomeworldOpenWorldV225 key={effectiveModelId + ":" + revision} modelId={effectiveModelId} isMount={isMount}
      initialState={initialState} huntsSetupV242={huntsSetupV242}
      mountBond={isMount ? 80 : 0} companions={companions} expeditions={expeditions} energy={100} condition={100} suspended={suspended}
      onEnterRegion={(id, exit) => { setRegionId(id); setReceipt(exit); return true; }} onExit={exit => { setRegionId(null); setReceipt(exit); }} /> :
      <div data-dev-open-world-receipt data-region={regionId ?? "capital"}>
        <h3>{regionId ? "Porte atteinte · " + (OPEN_REGIONS_V225.find(region => region.id === regionId)?.name ?? regionId) : "Retour à la capitale"}</h3>
        <dl><dt>Distance jouée</dt><dd>{Math.round(receipt.distance)}</dd><dt>Énergie restante</dt><dd>{Math.round(receipt.energy)}</dd>
          <dt>État</dt><dd>{Math.round(receipt.condition)}</dd><dt>Régions visitées</dt><dd>{receipt.visited.join(", ") || "Aucune"}</dd>
          <dt>Segments d’ordres natifs</dt><dd>{receipt.segments.length}</dd><dt>Lieux découverts</dt><dd>{receipt.discovered.length}</dd>
          <dt>Scène de départ</dt><dd>{OPEN_WORLD_SCENES_V243.find(item => item.id === scene)!.label}</dd></dl>
        <p>Ce relevé décrit les actions jouées depuis le départ préparé de cet essai. Les prérequis et déplacements préparés ne sont pas des accomplissements de campagne. Pour vérifier le règlement des prises et la reprise d’une sortie, utilise le Garage de campagne.</p>
      </div>}
    <button type="button" data-dev-open-world-reset disabled={suspended} onClick={() => { setReceipt(null); setRegionId(null); setRevision(value => value + 1); }}>Recommencer la traversée</button>
  </section>;
}

export default function DevCampaignExercise(props: Props) {
  if (props.exercise === "space-boarding") return <BoardingExercise suspended={props.suspended} />;
  if (props.exercise === "origin-companions") return <CompanionsExercise {...props} />;
  return <OpenWorldExercise suspended={props.suspended} />;
}
