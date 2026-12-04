"use client";

import { useMemo, useState } from "react";
import SpaceBoardingV216 from "../game/SpaceBoardingV216";
import OriginCompanionsPanelO6M27, { type O6M27ActionV217 } from "../game/OriginCompanionsPanelO6M27";
import HomeworldOpenWorldV225, { type OpenWorldExitV225 } from "../game/HomeworldOpenWorldV225";
import { o6M27ChooseV217, o6M27StepV217, o6M27ViewV217, o6M28UnlockedV217 } from "../game/systems/originCompanionsO6M27";
import { rankAtLeastV149 } from "../game/systems/residenceV149";
import { CLAN_SHIP_SPACE_KINDS, type ClanShipSpaceKind } from "../game/systems/clanShipSpaceEncounter";
import { spaceBoardingObjectiveV216 } from "../game/systems/spaceBoardingV216";
import { OPEN_FOOT_ID_V227, OPEN_REGIONS_V225, createOpenWorldV225, openRegionsForV231, type OpenCompanionV225 } from "../game/systems/homeworldOpenWorldV225";
import { regionDistrictsV231, terrainDistrictApproachV231 } from "../game/systems/homeworldTerrainV231";
import type { HomeworldRegionIdV68 } from "../game/systems/homeworldRegionsV68";
import { MOBILITY_CATALOGUE, SAND_SKIMMER_MODEL } from "../game/systems/mobility/catalogue";
import type { SaveGame } from "../game/types";
import styles from "./session.module.css";

type CampaignExercise = "space-boarding" | "origin-companions" | "open-world";
interface Props {
  exercise: CampaignExercise; save: SaveGame; readSave: () => SaveGame;
  replaceSave: (next: SaveGame) => void; suspended: boolean; onNotify: (message: string) => void;
}
const EXPEDITIONS: Readonly<Record<string, unknown>> = {};
const mount = MOBILITY_CATALOGUE.find(item => item.kind === "mount");
const MODELS = [
  { id: OPEN_FOOT_ID_V227, label: "À pied" },
  { id: SAND_SKIMMER_MODEL, label: "Skimmer des dunes · engin d’essai" },
  ...(mount ? [{ id: mount.id, label: mount.name + " · monture d’essai" }] : []),
];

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
  const [withHound, setWithHound] = useState(false);
  const companions = useMemo<OpenCompanionV225[]>(() => withHound
    ? [{ kind: "hound", id: "dev-traversal-hound", name: "Pisteur d’essai", bond: 100 }] : [], [withHound]);
  const isMount = MOBILITY_CATALOGUE.find(item => item.id === modelId)?.kind === "mount";
  const initialState = useMemo(() => {
    if (startRegion === "capital") return undefined;
    const state = createOpenWorldV225(modelId, { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241, isMount, energy: 100, condition: 100,
      companions, expeditions: EXPEDITIONS, mountBond: isMount ? 80 : 0 });
    const district = regionDistrictsV231(startRegion).find(item => item.id === startDistrict);
    const point = district ? terrainDistrictApproachV231(district) : openRegionsForV231(231).find(item => item.id === startRegion)!.gate;
    return { ...state, ...point,
      companions: state.companions.map(companion => ({ ...companion, x: companion.x + point.x - state.x, y: companion.y + point.y - state.y })),
      log: "Départ de contrôle · " + (district?.name ?? openRegionsForV231(231).find(item => item.id === startRegion)!.name) };
  }, [modelId, isMount, startRegion, startDistrict, companions]);
  const reset = () => { setReceipt(null); setRegionId(null); setRevision(value => value + 1); };
  return <section className={styles.campaignLab} data-dev-homeworld-open>
    <p>Le véhicule ou la monture est mis à disposition dans ce registre d’essai. Le réseau comprend des voies larges, des sentiers à pied, des passages de monture et des traversées sans trace. Choisis un sentier piéton depuis un transport : le guidage propose une dépose accessible, puis la suite à pied. À l’arrêt, F permet de descendre ; la destination reste active et le transport attend sur place. Départ réel des Forges, énergie et état à 100 ; lien de monture de test à 80. Aucun transport n’est ajouté à une campagne.</p>
    <p>Les vigies complètent l’atlas avec les six secteurs de leur région et leurs approches. Le carnet sépare les lieux à explorer, les relevés de la sortie et les découvertes déjà rapportées. Examine les quatre types de sites pour voir leur confirmation ; chaque halte offre un repos par sortie.</p>
    <p>Les grottes, les maisons de clan et l’accueil de la capitale ont maintenant leurs seuils sur la carte. Entre à pied avec E : le lieu charge son propre décor, sa carte et ses collisions. Les dix grottes possèdent une galerie haute et une chambre profonde reliées par un escalier. Dans les halls, distingue la sortie vers la traversée de l’accès au village ou au monde natal. Le transport et les compagnons attendent dehors.</p>
    <label>Mode de traversée<select data-dev-open-world-model value={modelId} disabled={suspended} onChange={event => {
      if (MODELS.some(item => item.id === event.target.value)) { setModelId(event.target.value); setReceipt(null); setRegionId(null); setRevision(value => value + 1); }
    }}>{MODELS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
    <label>Compagnon d’essai<select data-dev-open-world-companion value={withHound ? "hound" : "none"} disabled={suspended} onChange={event => {
      setWithHound(event.target.value === "hound"); reset();
    }}><option value="none">Sans compagnon</option><option value="hound">Chien de chasse · lien d’essai à 100</option></select></label>
    <label>Départ d’essai<select data-dev-open-world-region value={startRegion} disabled={suspended} onChange={event => {
      const selected = openRegionsForV231(231).find(item => item.id === event.target.value);
      if (event.target.value === "capital" || selected) { setStartRegion(selected?.id ?? "capital"); setStartDistrict(""); reset(); }
    }}><option value="capital">Forges · départ de campagne</option>{openRegionsForV231(231).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    {startRegion !== "capital" && <label>Secteur à parcourir<select data-dev-open-world-district value={startDistrict} disabled={suspended} onChange={event => {
      if (!event.target.value || regionDistrictsV231(startRegion).some(item => item.id === event.target.value)) { setStartDistrict(event.target.value); reset(); }
    }}><option value="">Porte régionale</option>{regionDistrictsV231(startRegion).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
    {startRegion !== "capital" && <p>Départ de contrôle en région : ce parcours temporaire sert à examiner le relief, les passages et les sprites ; il n’accorde aucune récompense de campagne.</p>}
    {!receipt ? <HomeworldOpenWorldV225 key={modelId + ":" + revision} modelId={modelId} isMount={isMount}
      initialState={initialState}
      mountBond={isMount ? 80 : 0} companions={companions} expeditions={EXPEDITIONS} energy={100} condition={100} suspended={suspended}
      onEnterRegion={(id, exit) => { setRegionId(id); setReceipt(exit); return true; }} onExit={exit => { setRegionId(null); setReceipt(exit); }} /> :
      <div data-dev-open-world-receipt data-region={regionId ?? "capital"}>
        <h3>{regionId ? "Porte atteinte · " + (OPEN_REGIONS_V225.find(region => region.id === regionId)?.name ?? regionId) : "Retour à la capitale"}</h3>
        <dl><dt>Distance jouée</dt><dd>{Math.round(receipt.distance)}</dd><dt>Énergie restante</dt><dd>{Math.round(receipt.energy)}</dd>
          <dt>État</dt><dd>{Math.round(receipt.condition)}</dd><dt>Régions visitées</dt><dd>{receipt.visited.join(", ") || "Aucune"}</dd>
          <dt>Segments d’ordres natifs</dt><dd>{receipt.segments.length}</dd><dt>Lieux découverts</dt><dd>{receipt.discovered.length}</dd></dl>
        <p>Ce relevé vient du moteur natif. Il reste local à l’essai et n’attribue ni territoire, ni prise, ni marques à une campagne.</p>
      </div>}
    <button type="button" data-dev-open-world-reset disabled={suspended} onClick={() => { setReceipt(null); setRegionId(null); setRevision(value => value + 1); }}>Recommencer la traversée</button>
  </section>;
}

export default function DevCampaignExercise(props: Props) {
  if (props.exercise === "space-boarding") return <BoardingExercise suspended={props.suspended} />;
  if (props.exercise === "origin-companions") return <CompanionsExercise {...props} />;
  return <OpenWorldExercise suspended={props.suspended} />;
}
