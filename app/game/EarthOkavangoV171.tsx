"use client";

import { Suspense, lazy, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { drawEarthReferenceV147, EARTH_REFERENCE_SOURCE_V147, validEarthLandGeoJsonV147 } from "./earthGeoReferenceV147";
import {
  canPreparePantanal, canPrepareSundarbans, earthFieldAvailableAtRegistry, earthPriorSurveyIds, earthOkavangoCanExtractV171, earthOkavangoAtPickup, earthOkavangoMoveV171, earthOkavangoTraceAtV171, earthOkavangoTraceLocationsV171,
  earthOkavangoWalkableV171, earthOkavangoWaterV171, OKAVANGO_ORBIT_SITES_V171, OKAVANGO_SECTORS_V171, OKAVANGO_ZONES_V171,
  type EarthOkavangoOrderV171, type EarthOkavangoViewV171, type EarthOrbitManeuverV171, type EarthOrbitViewV171,
} from "./systems/earthOkavangoV171";
import {
  LION_SURVEY_DEPOSIT_V174, LION_SURVEY_MARKERS_V174, LION_SURVEY_WIDTH_V174, LION_SURVEY_WINDOWS_V174,
  lionSurveyCanExtractV174, lionSurveyCanObserveV174, lionSurveyFloodedV174, lionSurveyMarkerV174,
  lionSurveyMoveV174, type LionSurveyOrderV174, type LionSurveyViewV174,
} from "./systems/earthLionSurveyV174";
import {
  SUNDARBANS_LANES, SUNDARBANS_LANDMARKS, SUNDARBANS_WIDTH, sundarbansBankExposed,
  sundarbansCanDisableCamera, sundarbansCanExtract, sundarbansCanListen, sundarbansCanRecon, sundarbansCanWait, sundarbansCanWithdraw,
  sundarbansFisherman, sundarbansMove, sundarbansTide, type SundarbansOrder, type SundarbansView,
} from "./systems/earthSundarbans";
import {
  PANTANAL_DEPOSITS, PANTANAL_FARM, PANTANAL_MODES, PANTANAL_TRACK, PANTANAL_WIDTH,
  pantanalCanExtract, pantanalCanUseValve, pantanalCanWithdraw, pantanalExtraction, pantanalFireAt,
  pantanalFireFront, pantanalMove, pantanalReading, pantanalThermalBlocked, type PantanalOrder, type PantanalView,
} from "./systems/earthPantanal";
import { homeworldHeroPlate } from "./systems/homeworldCity";
import HomeworldModularHunter from "./HomeworldModularHunter";
import EarthFieldPanel, { EarthFieldRegistry } from "./EarthFieldPanel";
import { EarthSign } from "./EarthInstrumentsV210";
import SundarbansWitnessHud from "./SundarbansWitnessHud";
import EarthExtractionClock from "./EarthExtractionClock";
import EarthArgosEscape, { EarthArgosReportPanel } from "./EarthArgosEscape";
import { BLOODED_FIELD_ADMISSION, earthFieldContract, type EarthFieldAdmission } from "./systems/earthFieldJournal";
import { shipTopAssetPath } from "./shipCatalogue";
import { SHIP_ACQUISITION_BINDING_V89 } from "./systems/shipAcquisitionV89";
import { resolveShipFlightKeyboardV87 } from "./systems/shipFlightV87";
import type { SaveGame } from "./types";
import styles from "./EarthOkavangoV171.module.css";
import type { EarthRealtimeHunterV1 } from "./EarthRealtimeHandoffV1";
import type { EarthRealtimeRequestV1 } from "./EarthRealtimeV1";
import { earthArgosActionAvailableV1, earthOkavangoActionAvailableV1, type EarthRealtimeResultV1 } from "./systems/earthRealtimeV1";

const EarthRealtimeHandoffV1 = lazy(() => import("./EarthRealtimeHandoffV1"));

/** Real-time play offered next to the buttons (V1). The owner settles the receipt into `save.earthV171`. */
export type EarthRealtimeOfferV1 = { hunter: EarthRealtimeHunterV1; onSettle(receipt: EarthRealtimeResultV1): boolean };

const globeView = { projection: "globe", width: 320, height: 320, longitude: 22.8, latitude: -19.4 } as const;

function EarthGlobe() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [drawn, setDrawn] = useState<"loading" | "ready" | "unavailable">("loading");
  useEffect(() => {
    const ctl = new AbortController();
    void fetch(EARTH_REFERENCE_SOURCE_V147.url, { signal: ctl.signal }).then(async response => {
      if (!response.ok) throw Error("Géographie indisponible.");
      const geography: unknown = await response.json();
      if (ctl.signal.aborted || !canvas.current) return;
      if (!validEarthLandGeoJsonV147(geography)) throw Error("Géographie illisible.");
      drawEarthReferenceV147(canvas.current, geography, globeView);
      const context = canvas.current.getContext("2d");
      if (!context) throw Error("Globe indisponible.");
      context.beginPath();
      context.arc(globeView.width / 2, globeView.height / 2, 5, 0, Math.PI * 2);
      context.fillStyle = "#fbd481";
      context.strokeStyle = "#232318";
      context.lineWidth = 2;
      context.fill();
      context.stroke();
      setDrawn("ready");
    }).catch(() => { if (!ctl.signal.aborted) setDrawn("unavailable"); });
    return () => ctl.abort();
  }, []);
  return <figure className={styles.globe} data-okavango-globe={drawn}>
    <canvas ref={canvas} width={globeView.width} height={globeView.height} role="img"
      aria-label="Globe terrestre centré sur le delta de l’Okavango au Botswana" />
    <figcaption>Delta de l’Okavango · Botswana{drawn === "unavailable" ? " · globe indisponible" : ""}</figcaption>
  </figure>;
}

const moveLabels = {
  west: "Reculer vers le dépôt", east: "Longer le chenal", north: "Monter sur la piste haute", south: "Revenir sur la berge",
} as const;
const directionKeys = { ArrowLeft: "west", ArrowRight: "east", ArrowUp: "north", ArrowDown: "south" } as const;
const directionNames = Object.keys(moveLabels) as (keyof typeof moveLabels)[];
const waterNotices = {
  low: "Eau basse · le gué est ouvert.",
  rising: "L’eau monte · termine la traversée ou monte sur la levée.",
  high: "Gué submergé · la levée reste praticable entre les deux rives.",
} as const;
function coordinate(x: number, lane: number, width = 10): CSSProperties {
  return { left: `${(x + .5) * 100 / width}%`, top: lane === 0 ? "64%" : "81%" };
}

function EarthHunter({ point, appearance, loadout }: {
  point: CSSProperties; appearance: SaveGame["appearance"]; loadout: SaveGame["loadout"];
}) {
  const plate = homeworldHeroPlate(appearance.presetId);
  if (plate.status === "custom-modular-body") return <div className={styles.actor} style={point}>
    <HomeworldModularHunter animated worldMorphology className={styles.actorParts} appearance={appearance} morphId={appearance.bodyMorphId}
      dreadStyleId={appearance.dreadStyleId} showArmor armorId={loadout.armorId} hasWristblades={loadout.weaponIds.includes("wristblades")} />
  </div>;
  // eslint-disable-next-line @next/next/no-img-element -- Existing native game sprite projected at its ground contact.
  return <img className={styles.actor} src={plate.src} alt="" draggable={false} style={point} />;
}

function EarthOrbitPanel({ orbit, blocked, onOrder }: {
  orbit: EarthOrbitViewV171; blocked: boolean; onOrder(order: EarthOkavangoOrderV171): boolean;
}) {
  const consoleRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!blocked) consoleRef.current?.focus({ preventScroll: true });
  }, [blocked, orbit.stage]);
  const { flight, stage, scannedZone } = orbit;
  const pilot = (action: EarthOrbitManeuverV171) => onOrder({ kind: "pilot-orbit", action });
  const onPilotKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const action = resolveShipFlightKeyboardV87(flight.phase, {
      key: event.key, open: true, paused: blocked, checkpointValid: true,
      documentFocused: document.hasFocus(), documentVisible: !document.hidden,
      consoleFocused: document.activeElement === event.currentTarget, targetIsConsole: event.target === event.currentTarget,
      repeat: event.repeat, modified: event.altKey || event.ctrlKey || event.metaKey || event.shiftKey,
      defaultPrevented: event.defaultPrevented,
    });
    if (!action || (action.type !== "lateral" && action.type !== "align" && action.type !== "speed" &&
        action.type !== "advance" && action.type !== "retreat")) return;
    event.preventDefault();
    event.stopPropagation();
    pilot(action);
  };
  const windowReached = flight.phase === "locks";
  return <section className={styles.orbit} data-okavango-orbit={stage} data-okavango-flight={flight.phase}
    data-okavango-orbit-distance={flight.distance} data-okavango-orbit-lateral={flight.lateral}
    data-okavango-orbit-speed={flight.speed} data-okavango-orbit-setbacks={flight.setbacks} aria-label="Survol de Sol">
    <EarthGlobe />
    <div>
      <h2><EarthSign id="orbite" /> {stage === "return" ? "Approche de la balise de retour" : "Fenêtre d’observation de l’Okavango"}</h2>
      <div ref={consoleRef} className={styles.orbitConsole} tabIndex={blocked ? -1 : 0} onKeyDown={onPilotKey}
        role="group" aria-label="Poste de pilotage du survol">
        <div className={styles.orbitBeacon} aria-hidden="true" />
        {/* eslint-disable-next-line @next/next/no-img-element -- Original overhead ship asset, as used in the stellar map. */}
        <img className={styles.orbitShip} src={shipTopAssetPath(SHIP_ACQUISITION_BINDING_V89.shipId)}
          alt="" draggable={false} style={{ left: `${50 + flight.lateral * 6}%`, top: `${41 + flight.distance * .38}%` }} />
        <p className={styles.orbitMeters}>Écart <strong>{flight.lateral}</strong> · Distance <strong>{flight.distance}</strong> · Vitesse <strong>{flight.speed}</strong></p>
      </div>
      {flight.phase === "alignment" && <p>Flèches gauche et droite pour superposer les balises, Entrée pour maintenir l’alignement.</p>}
      {flight.phase === "approach" && <p>Flèches haut et bas pour ajuster la vitesse, Entrée pour avancer et R pour reprendre au point sûr. Termine au cran 1.</p>}
      {!!flight.setbacks && <p data-okavango-orbit-recovery role="status">Fermeture trop rapide. Reculs au point sûr consignés · {flight.setbacks}.</p>}
      <div className={styles.actions}>
        {flight.phase === "alignment" && <>
          <button type="button" className="ghost-button" disabled={blocked || flight.lateral <= -6}
            onClick={() => pilot({ type: "lateral", direction: -1 })}>Balise à gauche</button>
          <button type="button" className="ghost-button" disabled={blocked || flight.lateral >= 6}
            onClick={() => pilot({ type: "lateral", direction: 1 })}>Balise à droite</button>
          <button type="button" className="alien-button" disabled={blocked || flight.lateral !== 0}
            onClick={() => pilot({ type: "align" })}>Maintenir l’alignement</button>
        </>}
        {flight.phase === "approach" && <>
          <button type="button" className="ghost-button" disabled={blocked || flight.speed === 0}
            onClick={() => pilot({ type: "speed", direction: -1 })}>Freiner</button>
          <button type="button" className="ghost-button" disabled={blocked || flight.speed === 3}
            onClick={() => pilot({ type: "speed", direction: 1 })}>Accélérer</button>
          <button type="button" className="ghost-button" disabled={blocked || flight.speed === 0}
            onClick={() => pilot({ type: "advance" })}>Avancer vers la balise</button>
          <button type="button" className="ghost-button" disabled={blocked}
            onClick={() => pilot({ type: "retreat" })}>Reprendre au point sûr</button>
        </>}
        {stage === "outbound" && windowReached && Object.entries(OKAVANGO_ZONES_V171).map(([id, zone]) =>
          <button type="button" key={id} className="alien-button" disabled={blocked} data-okavango-orbit-scan={id}
            onClick={() => onOrder({ kind: "scan-orbit", zone: id as keyof typeof OKAVANGO_ZONES_V171 })}>
            Observer · {zone.name}
          </button>,
        )}
        {stage === "observed" && <button type="button" className="alien-button" data-okavango-orbit-return disabled={blocked}
          onClick={() => onOrder({ kind: "return-orbit" })}>Engager la manœuvre de retour</button>}
        {stage === "return" && windowReached && <button type="button" className="alien-button" data-okavango-orbit-finish
          disabled={blocked} onClick={() => onOrder({ kind: "finish-orbit" })}>Clore le survol au point de retour</button>}
      </div>
      {scannedZone && <p data-okavango-orbit-observed={scannedZone}>{OKAVANGO_ORBIT_SITES_V171[scannedZone]}</p>}
    </div>
  </section>;
}

function LionSurveyPanel({ survey, appearance, loadout, blocked, onOrder }: {
  survey: LionSurveyViewV174; appearance: SaveGame["appearance"]; loadout: SaveGame["loadout"]; blocked: boolean;
  onOrder(order: LionSurveyOrderV174): boolean;
}) {
  const terrain = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (survey.stage === "survey" && !blocked) terrain.current?.focus({ preventScroll: true });
  }, [survey.stage, blocked]);

  const flooded = lionSurveyFloodedV174(survey);
  const surveyPoint = (x: number, lane: number) => coordinate(x, lane, LION_SURVEY_WIDTH_V174);
  const marker = lionSurveyMarkerV174(survey);
  const canScan = lionSurveyCanObserveV174(survey);
  const canExtract = lionSurveyCanExtractV174(survey);
  const onTerrainKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (blocked || event.repeat || event.target !== event.currentTarget) return;
    const direction = directionKeys[event.key as keyof typeof directionKeys];
    const key = event.key.toLowerCase();
    const order: LionSurveyOrderV174 | null = direction ? { kind: "lion-move", direction }
      : key === "r" ? { kind: "lion-analyse" } : (key === "e" || key === "enter")
        ? canScan ? { kind: "lion-observe" } : canExtract ? { kind: "lion-extract" } : null : null;
    if (!order) return;
    event.preventDefault();
    event.stopPropagation();
    onOrder(order);
  };

  return <section className={styles.lionSurvey} data-lion-survey={survey.stage} data-lion-window={survey.window ?? undefined}
    data-lion-position={survey.stage === "survey" ? `${survey.x}:${survey.lane}` : undefined}
    data-lion-readings={survey.readings.length}>
    {survey.stage === "planning" && <section className={styles.registry} aria-label="Fenêtre de reconnaissance">
      <EarthGlobe />
      <div>
        <h2>Choisir la fenêtre de descente</h2>
        <p>Repère les empreintes et la troupe depuis le couvert de la plaine, puis reviens au dépôt.</p>
        {(Object.keys(LION_SURVEY_WINDOWS_V174) as (keyof typeof LION_SURVEY_WINDOWS_V174)[]).map(window => {
          const timing = LION_SURVEY_WINDOWS_V174[window];
          return <button className="ghost-button" type="button" key={window} data-lion-choose={window}
            disabled={blocked} aria-pressed={survey.window === window}
            onClick={() => onOrder({ kind: "lion-window", window })}>{timing.label} · {timing.detail}</button>;
        })}
        <button className="alien-button" type="button" data-lion-land disabled={blocked || !survey.window}
          onClick={() => onOrder({ kind: "lion-land" })}>Descendre au dépôt de la plaine</button>
      </div>
    </section>}
    {survey.stage === "survey" && <>
      <div ref={terrain} className={styles.terrain} onKeyDown={onTerrainKey} data-lion-terrain
        data-lion-flooded={flooded} data-lion-night={survey.window === "night"}
        tabIndex={blocked ? -1 : 0} role="group" aria-label="Plaine des lions, avancer au clavier">
        <div className={styles.sky} aria-hidden="true" />
        <div className={styles.piste} aria-hidden="true" />
        <div className={styles.berge} aria-hidden="true" />
        {[2, 3, 4].map(x => <i key={x} className={styles.water} style={surveyPoint(x, 1)}
          data-passable={!flooded} aria-hidden="true" />)}
        <span className={styles.extraction} aria-hidden="true" style={surveyPoint(LION_SURVEY_DEPOSIT_V174.x, LION_SURVEY_DEPOSIT_V174.lane)}>⌂</span>
        {LION_SURVEY_MARKERS_V174.map(reading => <span key={reading.id} className={styles.marker}
          style={surveyPoint(reading.x, reading.lane)} data-read={survey.readings.includes(reading.id)} aria-hidden="true">
          {survey.readings.includes(reading.id) ? "✓" : "◇"}
        </span>)}
        <EarthHunter point={surveyPoint(survey.x, survey.lane)} appearance={appearance} loadout={loadout} />
      </div>
      <div className={styles.groundInfo}>
        <p><strong>{survey.x >= 5 ? "Lisière de la troupe" : "Talus de la plaine"}</strong> · {survey.lane === 0 ? "Levée" : "Contrebas"}</p>
        <p className={styles.waterNotice} role="status">
          {flooded ? "Bras d’eau submergé · contourne-le par la levée." : "Bras d’eau praticable · la crue gagne le contrebas."}
        </p>
        <p>Flèches pour marcher, R pour passer en Analyse, E pour observer ou remonter.</p>
        {marker && <p>{marker.name} · {survey.readings.includes(marker.id) ? "consigné" : "à observer"}</p>}
        {survey.readings.length === LION_SURVEY_MARKERS_V174.length && <p>Reviens à la balise du dépôt pour transmettre le relevé.</p>}
      </div>
      <div className={styles.actions}>
        {directionNames.map(direction => <button className="ghost-button" type="button" key={direction}
          data-lion-move={direction} disabled={blocked || !lionSurveyMoveV174(survey, direction)}
          onClick={() => onOrder({ kind: "lion-move", direction })}>
          {direction === "east" ? "Longer la lisière" : direction === "south" ? "Rejoindre le contrebas"
            : direction === "north" ? "Monter sur la levée" : moveLabels.west}
        </button>)}
        <button className="ghost-button" type="button" data-lion-analyse aria-pressed={survey.visor === "analyse"}
          disabled={blocked} onClick={() => onOrder({ kind: "lion-analyse" })}>Biomask · Analyse</button>
        <button className="alien-button" type="button" data-lion-observe disabled={blocked || !canScan}
          onClick={() => onOrder({ kind: "lion-observe" })}>Consigner l’observation</button>
        <button className="alien-button" type="button" data-lion-extract disabled={blocked || !canExtract}
          onClick={() => onOrder({ kind: "lion-extract" })}>Revenir à bord depuis le dépôt</button>
      </div>
    </>}
    {survey.stage !== "planning" && <section className={styles.log} aria-label="Relevé de la plaine">
      <h2>Observations de la plaine · {survey.readings.length} / {LION_SURVEY_MARKERS_V174.length}</h2>
      <ul>{LION_SURVEY_MARKERS_V174.filter(reading => survey.readings.includes(reading.id)).map(reading =>
        <li key={reading.id} data-lion-reading={reading.id}><strong>{reading.name}</strong> · {reading.detail}</li>,
      )}</ul>
      {survey.stage === "complete" && <p data-lion-receipt>Reconnaissance de la Plaine des lions consignée. La coque est revenue au pont.</p>}
    </section>}
  </section>;
}

function SundarbansSurveyPanel({ survey, appearance, loadout, blocked, onOrder }: {
  survey: SundarbansView; appearance: SaveGame["appearance"]; loadout: SaveGame["loadout"]; blocked: boolean;
  onOrder(order: SundarbansOrder): boolean;
}) {
  const terrain = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (survey.stage === "field" && !blocked) terrain.current?.focus({ preventScroll: true });
  }, [survey.stage, blocked]);

  const tide = sundarbansTide(survey);
  const fisherman = sundarbansFisherman(survey);
  const hasWitnessReading = survey.camera && survey.camera.state !== "waiting";
  const canListen = sundarbansCanListen(survey);
  const canRecon = sundarbansCanRecon(survey);
  const canExtract = sundarbansCanExtract(survey);
  const canWait = sundarbansCanWait(survey);
  const pointStyle = ({ x, lane }: { x: number; lane: number }): CSSProperties => ({
    left: `${(x + .5) * 100 / SUNDARBANS_WIDTH}%`, top: `${48 + lane * 18}%`,
  });

  const onTerrainKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (blocked || event.repeat || event.target !== event.currentTarget) return;
    const direction = directionKeys[event.key as keyof typeof directionKeys];
    const interact = event.key.toLowerCase() === "e" || event.key === "Enter";
    const order: SundarbansOrder | null = direction ? { kind: "sundarbans-move", direction }
      : event.key === " " ? { kind: "sundarbans-wait" }
        : interact && sundarbansCanDisableCamera(survey) ? { kind: "sundarbans-disable-camera" }
        : interact && canListen ? { kind: "sundarbans-listen" }
          : interact && canRecon ? { kind: "sundarbans-recon" }
            : interact && canExtract ? { kind: "sundarbans-extract" } : null;
    if (!order) return;
    event.preventDefault();
    event.stopPropagation();
    if ((direction && !sundarbansMove(survey, direction)) || (event.key === " " && !canWait)) return;
    onOrder(order);
  };

  if (survey.stage === "archived") return <section className={styles.log} aria-label="Archive des Sundarbans">
    <h2>Les peaux · Relevé archivé</h2>
    <SundarbansWitnessHud survey={survey} />
    <p>Ponton, horaire du rendez-vous et accès sous les pilotis consignés. {!hasWitnessReading && (survey.witnessed ? "Un pêcheur t’a aperçu." : "Aucun témoin civil.")}</p>
  </section>;

  return <section className={styles.sundarbans} data-sundarbans-stage={survey.stage}
    data-sundarbans-position={survey.stage === "field" ? `${survey.point.x}:${survey.point.lane}` : undefined}>
    {survey.stage === "briefing" && <section className={styles.log} aria-label="Briefing des Sundarbans">
      <h2>Les peaux · Repérage</h2>
      <SundarbansWitnessHud survey={survey} />
      <p>Repère le rendez-vous de Viktor Sahl. Passe au-dessus des pêcheurs, écoute au ponton à marée haute et trouve l’accès à l’entrepôt à marée basse.</p>
      <button type="button" className="alien-button" disabled={blocked}
        onClick={() => onOrder({ kind: "sundarbans-land" })}>Descendre aux racines de palétuviers</button>
    </section>}

    {survey.stage === "field" && <>
      <div ref={terrain} className={styles.terrain} onKeyDown={onTerrainKey}
        tabIndex={blocked ? -1 : 0} role="group" aria-label="Traverse des Sundarbans, avancer au clavier"
        data-sundarbans-tide={tide.high ? "high" : "low"}>
        <div className={styles.sky} aria-hidden="true" />
        <div className={styles.mangroveCanopy} aria-hidden="true" />
        <div className={styles.mangroveBank} aria-hidden="true" />
        <div className={styles.mangroveChannel} aria-hidden="true" />
        {Object.entries(SUNDARBANS_LANDMARKS).map(([id, point]) =>
          <span key={id} className={id === "landing" ? styles.extraction : styles.marker}
            style={pointStyle(point)} aria-hidden="true"
            data-read={id === "pontoon" ? survey.heardBuyer : id === "warehouse" ? survey.mappedWarehouse : undefined}>
            {id === "landing" ? "⌂" : id === "pontoon" ? "≈" : "▤"}
          </span>,
        )}
        {survey.camera?.state !== "escaped" && <span className={styles.fisherman} style={pointStyle(fisherman)} aria-hidden="true">
          {survey.camera?.state === "uploading" ? <EarthSign id="envoi" size={22} /> : "○"}
        </span>}
        <EarthHunter point={pointStyle(survey.point)} appearance={appearance} loadout={loadout} />
      </div>
      <div className={styles.groundInfo}>
        <p><strong>{SUNDARBANS_LANES[survey.point.lane]}</strong>
          {sundarbansBankExposed(survey.point) && " · chenal du village à découvert"}</p>
        <p className={styles.waterNotice} role="status">{tide.high ? "Marée haute" : "Marée basse"} · {tide.steps} temps avant l’inversion.</p>
        <SundarbansWitnessHud survey={survey} />
        <p>{!hasWitnessReading && (survey.witnessed ? "Le pêcheur t’a aperçu. " : "Aucun témoin sur la berge. ")}Les pas et l’attente font avancer la marée.</p>
        <p>Flèches pour avancer, E pour agir, Espace pour attendre à couvert.</p>
      </div>
      <div className={styles.actions}>
        {survey.camera?.state === "uploading" && <button type="button" className="alien-button" data-sundarbans-disable-camera
          disabled={blocked || !sundarbansCanDisableCamera(survey)} onClick={() => onOrder({ kind: "sundarbans-disable-camera" })}>
          Neutraliser l’appareil à portée</button>}
        {directionNames.map(direction => <button type="button" className="ghost-button" key={direction}
          disabled={blocked || !sundarbansMove(survey, direction)} onClick={() => onOrder({ kind: "sundarbans-move", direction })}>
          {direction === "north" ? "Monter d’un niveau" : direction === "south" ? "Descendre d’un niveau" : moveLabels[direction]}
        </button>)}
        <button type="button" className="ghost-button" disabled={blocked || !canWait}
          onClick={() => onOrder({ kind: "sundarbans-wait" })}>Attendre à couvert</button>
        <button type="button" className="alien-button" disabled={blocked || !canListen}
          onClick={() => onOrder({ kind: "sundarbans-listen" })}>Écouter au ponton</button>
        <button type="button" className="alien-button" disabled={blocked || !canRecon}
          onClick={() => onOrder({ kind: "sundarbans-recon" })}>Relever l’accès des pilotis</button>
        <button type="button" className="alien-button" disabled={blocked || !canExtract}
          onClick={() => onOrder({ kind: "sundarbans-extract" })}>Remonter à bord depuis les racines</button>
        {sundarbansCanWithdraw(survey) && <button type="button" className="ghost-button" disabled={blocked}
          onClick={() => onOrder({ kind: "sundarbans-withdraw" })}>Repli vers le briefing</button>}
      </div>
      <section className={styles.log} aria-label="Objectif du repérage">
        <h2>Relevé en cours</h2>
        <p>{survey.mappedWarehouse ? "Reviens aux racines de palétuviers."
          : survey.heardBuyer ? "Le rendez-vous à marée haute est confirmé. Attends le retrait de l’eau pour passer sous l’entrepôt."
            : "Le ponton se trouve après le chenal du village. Passe en canopée et attends la marée haute."}</p>
      </section>
    </>}
    {survey.stage === "returned" && <section className={styles.log} aria-label="Transmission à bord">
      <h2>Retour à bord · Relevé prêt</h2>
      <SundarbansWitnessHud survey={survey} />
      <p>Le rendez-vous à marée haute et l’accès sous les pilotis sont confirmés. {!hasWitnessReading && (survey.witnessed ? "Un témoin civil est signalé." : "Aucun témoin civil.")}</p>
      <button type="button" className="alien-button" disabled={blocked}
        onClick={() => onOrder({ kind: "sundarbans-archive" })}>Archiver le relevé des Sundarbans</button>
    </section>}
  </section>;
}

function PantanalSurveyPanel({ survey, appearance, loadout, blocked, onOrder }: {
  survey: PantanalView; appearance: SaveGame["appearance"]; loadout: SaveGame["loadout"]; blocked: boolean;
  onOrder(order: PantanalOrder): boolean;
}) {
  const terrain = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (survey.stage === "field" && !blocked) terrain.current?.focus({ preventScroll: true });
  }, [survey.stage, blocked]);

  const front = pantanalFireFront(survey);
  const deposit = pantanalExtraction(survey);
  const readable = pantanalReading(survey);
  const extractable = pantanalCanExtract(survey);
  const valvable = pantanalCanUseValve(survey);
  const thermalBlocked = pantanalThermalBlocked(survey);
  const point = ({ x, lane }: { x: number; lane: number }) => coordinate(x, lane, PANTANAL_WIDTH);
  const onTerrainKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (blocked || event.repeat || event.target !== event.currentTarget) return;
    const direction = directionKeys[event.key as keyof typeof directionKeys];
    const interact = event.key.toLowerCase() === "e" || event.key === "Enter";
    const order: PantanalOrder | null = direction ? { kind: "pantanal-move", direction }
      : interact && readable ? { kind: "pantanal-read" }
        : interact && extractable ? { kind: "pantanal-extract" }
          : interact && valvable ? { kind: "pantanal-valve" } : null;
    if (!order) return;
    event.preventDefault();
    event.stopPropagation();
    if (!direction || pantanalMove(survey, direction)) onOrder(order);
  };

  if (survey.stage === "archived") return <section className={styles.log} aria-label="Archive du Pantanal">
    <h2>Les incendiaires · Relevé archivé</h2>
    <p>Bidons de la ferme et voie du pick-up consignés. {survey.irrigated ? "La vanne a arrêté le foyer." : "Le foyer est resté actif."}</p>
  </section>;
  return <section className={styles.pantanal} data-pantanal-stage={survey.stage}
    data-pantanal-position={survey.stage === "field" ? `${survey.point.x}:${survey.point.lane}` : undefined}>
    {survey.stage === "briefing" && <section className={styles.log} aria-label="Briefing du Pantanal">
      <h2>Les incendiaires · Repérage</h2>
      <p>Repère la ferme de Rourke et la piste de son pick-up. La fumée sature le thermique. Ouvre la vanne de la ferme avant que le feu atteigne la forêt ou contourne le front par le bras d’eau.</p>
      <div className={styles.actions}>
        {(Object.keys(PANTANAL_DEPOSITS) as (keyof typeof PANTANAL_DEPOSITS)[]).map(site =>
          <button key={site} type="button" className="ghost-button" disabled={blocked} aria-pressed={survey.site === site}
            onClick={() => onOrder({ kind: "pantanal-deposit", site })}>
            {PANTANAL_DEPOSITS[site].name} · {PANTANAL_DEPOSITS[site].detail}
          </button>)}
        <button type="button" className="alien-button" disabled={blocked || !survey.site}
          onClick={() => onOrder({ kind: "pantanal-land" })}>Descendre dans le Pantanal</button>
      </div>
    </section>}
    {survey.stage === "field" && <>
      <div ref={terrain} className={styles.terrain} onKeyDown={onTerrainKey}
        tabIndex={blocked ? -1 : 0} role="group" aria-label="Prairie du Pantanal, avancer au clavier"
        data-pantanal-fire={front ?? "extinguished"} data-pantanal-visor={survey.mode} data-pantanal-saturated={thermalBlocked}>
        <div className={styles.sky} aria-hidden="true" />
        <div className={styles.piste} aria-hidden="true" />
        <div className={styles.berge} aria-hidden="true" />
        {deposit && <span className={styles.extraction} style={point(deposit)} aria-hidden="true">⌂</span>}
        <span className={styles.marker} style={point(PANTANAL_FARM)} data-read={survey.sawFarm} aria-hidden="true">▥</span>
        <span className={styles.marker} style={point(PANTANAL_TRACK)} data-read={survey.sawTruck} aria-hidden="true">◇</span>
        {Array.from({ length: PANTANAL_WIDTH }, (_, x) => x).filter(x => pantanalFireAt(survey, { x, lane: 0 })).map(x =>
          <i key={x} className={styles.fire} style={point({ x, lane: 0 })} aria-hidden="true" />)}
        <EarthHunter point={point(survey.point)} appearance={appearance} loadout={loadout} />
      </div>
      <div className={styles.groundInfo}>
        <p><strong>{survey.point.lane === 0 ? "Prairie" : "Bras d’eau"}</strong> · {survey.irrigated ? "Foyer maîtrisé" : "Front de feu actif"}</p>
        {thermalBlocked && <p className={styles.waterNotice} role="status">Thermique saturée. Passe en vue normale ou Mouvement.</p>}
        {survey.site === "forest" && front === 0 && <p role="status">Le feu bloque la forêt. La balise de secours t’attend au bras de rivière.</p>}
        <p>{survey.sawTruck ? `Rejoins la balise · ${deposit?.name}.`
          : survey.sawFarm ? "Repère la piste du pick-up au bord du bras d’eau."
            : "Relève les bidons à la ferme. La vanne se trouve près de la prairie."}</p>
        <p>Flèches pour avancer. E pour relever, ouvrir la vanne ou extraire.</p>
      </div>
      <div className={styles.actions}>
        {directionNames.map(direction => <button type="button" className="ghost-button" key={direction}
          disabled={blocked || !pantanalMove(survey, direction)} onClick={() => onOrder({ kind: "pantanal-move", direction })}>
          {direction === "north" ? "Monter dans la prairie" : direction === "south" ? "Descendre au bras d’eau" : moveLabels[direction]}
        </button>)}
        {(Object.keys(PANTANAL_MODES) as (keyof typeof PANTANAL_MODES)[]).map(mode =>
          <button type="button" className="ghost-button" key={mode} disabled={blocked} aria-pressed={survey.mode === mode}
            onClick={() => onOrder({ kind: "pantanal-visor", mode })}>{PANTANAL_MODES[mode]}</button>)}
        <button type="button" className="alien-button" disabled={blocked || !readable}
          onClick={() => onOrder({ kind: "pantanal-read" })}>Consigner le repère</button>
        <button type="button" className="alien-button" disabled={blocked || !valvable}
          onClick={() => onOrder({ kind: "pantanal-valve" })}>Ouvrir la vanne d’irrigation</button>
        <button type="button" className="alien-button" disabled={blocked || !extractable}
          onClick={() => onOrder({ kind: "pantanal-extract" })}>Revenir à bord depuis la balise</button>
        {pantanalCanWithdraw(survey) && <button type="button" className="ghost-button" disabled={blocked}
          onClick={() => onOrder({ kind: "pantanal-withdraw" })}>Repli vers le briefing</button>}
      </div>
    </>}
    {survey.stage === "returned" && <section className={styles.log} aria-label="Transmission du Pantanal">
      <h2>Retour à bord · Relevé prêt</h2>
      <p>{survey.irrigated ? "La forêt-galerie est préservée." : "Le feu est signalé au registre."} La piste du pick-up est confirmée.</p>
      <button type="button" className="alien-button" disabled={blocked}
        onClick={() => onOrder({ kind: "pantanal-archive" })}>Archiver le relevé du Pantanal</button>
    </section>}
  </section>;
}

export default function EarthOkavangoV171({ view, appearance, loadout, fieldAdmission = BLOODED_FIELD_ADMISSION,
  blocked: blockedByOwner, notice, voiceVolume = 1, onOrder, onClose, onSettings, inPerson }: {
  view: EarthOkavangoViewV171; appearance: SaveGame["appearance"]; loadout: SaveGame["loadout"]; blocked: boolean; notice: string;
  fieldAdmission?: EarthFieldAdmission;
  voiceVolume?: number;
  onOrder(order: EarthOkavangoOrderV171): boolean; onClose(): void; onSettings(): void;
  /** When given, each Earth mission also offers its real-time version (launch-time choice, never stored). */
  inPerson?: EarthRealtimeOfferV1;
}) {
  const [realtime, setRealtime] = useState<EarthRealtimeRequestV1 | null>(null);
  // While a real-time mission runs, the button panels are frozen (the ARGOS clock does not tick under it).
  const blocked = blockedByOwner || realtime !== null;
  const terrain = useRef<HTMLDivElement>(null);
  const activeField = view.field.active;
  const activeContract = activeField && earthFieldContract(activeField.contractId, activeField.view.argosDuel);
  const argosOperation = view.field.argos.operation;
  useEffect(() => {
    if (view.phase === "ground" && !view.lionSurvey && !blocked) terrain.current?.focus({ preventScroll: true });
  }, [view.phase, view.lionSurvey, blocked]);
  const ground = view.phase === "ground" && !view.lionSurvey;
  const walking = view.phase === "ground";
  const returned = view.phase === "returned";
  const surveyingSundarbans = !!view.sundarbans && view.sundarbans.stage !== "archived";
  const surveyingPantanal = !!view.pantanal && view.pantanal.stage !== "archived";
  const surveyingEarthSite = surveyingSundarbans || surveyingPantanal;
  const sector = OKAVANGO_SECTORS_V171.find(row => view.x <= row.end);
  const site = view.zone ? OKAVANGO_ZONES_V171[view.zone] : null;
  const water = earthOkavangoWaterV171(view);
  const flooded = !earthOkavangoWalkableV171(view.x, view.lane, water);
  const traceLocations = earthOkavangoTraceLocationsV171(view);
  const trace = earthOkavangoTraceAtV171(view);
  const canScan = !!trace && view.visor === "analyse" && !view.traces.includes(trace.id);
  const canExtract = earthOkavangoCanExtractV171(view);

  const onTerrainKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (blocked || event.repeat || event.target !== event.currentTarget) return;
    const direction = directionKeys[event.key as keyof typeof directionKeys];
    const key = event.key.toLowerCase();
    const order: EarthOkavangoOrderV171 | null = direction ? { kind: "move", direction }
      : key === "r" ? { kind: "analyse" } : (key === "e" || key === "enter")
        ? canScan ? { kind: "scan" } : canExtract ? { kind: "extract" } : null : null;
    if (!order) return;
    event.preventDefault();
    event.stopPropagation();
    onOrder(order);
  };
  return <section className={styles.panel} aria-labelledby="earth-okavango-title"
    data-earth-okavango={view.phase} data-okavango-position={ground ? `${view.x}:${view.lane}` : undefined}
    data-okavango-traces={view.traces.length} data-okavango-water={ground ? water : undefined}>
    <header>
      <div><p className="eyebrow">Sol · Terre</p><h1 id="earth-okavango-title">
        {argosOperation ? "Base ARGOS" : activeContract ? activeContract.region : surveyingPantanal ? "Pantanal" : surveyingSundarbans ? "Sundarbans" : view.lionSurvey ? "Plaine des lions" : ground ? "Delta de l’Okavango" : returned ? "Relevé de l’Okavango" : view.orbit ? "Survol de Sol" : "Registre terrestre"}
      </h1></div>
      <div className={styles.actions}>
        <button type="button" className="ghost-button" onClick={onSettings}>Réglages et sauvegardes</button>
        {!walking && <button type="button" className="ghost-button" disabled={blocked}
          data-okavango-return={returned ? "deck" : "map"} onClick={onClose}>
          {argosOperation ? "Suspendre la sortie" : activeContract ? "Suspendre le contrat" : surveyingEarthSite ? "Suspendre le repérage" : returned ? "Retrouver le pont" : view.lionSurvey ? "Suspendre la reconnaissance" : view.orbit ? "Suspendre le survol" : "Revenir à la carte"}
        </button>}
      </div>
    </header>
    {inPerson && argosOperation && earthArgosActionAvailableV1(view) && <div className={styles.log} role="group"
      aria-label="Façon de mener l’évasion" data-earth-realtime-choice="argos">
      <p>Deux façons de t’évader. Le débrief ARGOS est inscrit de la même manière au registre.</p>
      <div className={styles.actions}>
        <button type="button" className="alien-button" data-earth-realtime-mode="action" disabled={blocked}
          onClick={() => setRealtime({ mission: "argos", priorSeconds: argosOperation.kind === "escape" ? argosOperation.seconds : 0 })}>
          S’évader soi-même · en temps réel</button>
        <span>ou la version d’origine ci-dessous, salle par salle.</span>
      </div>
    </div>}
    {argosOperation && <EarthArgosEscape journal={view.field.argos} blocked={blocked} onOrder={onOrder} />}
    {activeField && activeContract
      ? <>
        {activeField.view.argosHealth !== undefined && <p data-earth-argos-health={activeField.view.argosHealth}>
          Santé tactique · {activeField.view.argosHealth} / 100. Évite le feu de la patrouille ARGOS.
        </p>}
        <EarthFieldPanel journal={view.field} voiceVolume={voiceVolume} contract={activeContract} view={activeField.view} indice={view.field.indice} appearance={appearance} loadout={loadout} blocked={blocked} onOrder={onOrder} />
      </>
      : earthFieldAvailableAtRegistry(view) && <EarthFieldRegistry journal={view.field} admission={fieldAdmission}
        priorSurveys={earthPriorSurveyIds(view)} blocked={blocked} onOrder={onOrder}
        onRealtime={inPerson ? (contractId) => setRealtime({ mission: "contract", contractId }) : undefined} />}
    {!activeContract && !argosOperation && <>
    {earthFieldAvailableAtRegistry(view) && <EarthArgosReportPanel journal={view.field.argos} blocked={blocked} onOrder={onOrder} />}
    {view.sundarbans && <SundarbansSurveyPanel survey={view.sundarbans} appearance={appearance} loadout={loadout}
      blocked={blocked} onOrder={onOrder} />}
    {canPrepareSundarbans(view) && <section className={styles.log} aria-label="Contrats des Sundarbans">
      <h2>Sundarbans</h2>
      <p>Les peaux · Repérer le rendez-vous des trafiquants et l’entrepôt avant la chasse.</p>
      <button type="button" className="alien-button" disabled={blocked}
        onClick={() => onOrder({ kind: "sundarbans-prepare" })}>Préparer le repérage des Sundarbans</button>
    </section>}
    {view.pantanal && <PantanalSurveyPanel survey={view.pantanal} appearance={appearance} loadout={loadout}
      blocked={blocked} onOrder={onOrder} />}
    {canPreparePantanal(view) && <section className={styles.log} aria-label="Contrats du Pantanal">
      <h2>Pantanal</h2>
      <p>Les incendiaires · Examiner les bidons de la ferme et retrouver la piste du pick-up.</p>
      <button type="button" className="alien-button" disabled={blocked}
        onClick={() => onOrder({ kind: "pantanal-prepare" })}>Préparer le repérage du Pantanal</button>
    </section>}
    {!surveyingEarthSite && <>
    {view.lionSurvey && <LionSurveyPanel survey={view.lionSurvey} appearance={appearance} loadout={loadout}
      blocked={blocked} onOrder={onOrder} />}
    {view.orbit && !returned && !view.lionSurvey && <EarthOrbitPanel orbit={view.orbit} blocked={blocked} onOrder={onOrder} />}
    {!walking && !!view.emergencyReturns && <p data-earth-window-emergency-log>
      Rapatriements d’urgence · {view.emergencyReturns} · Dérive consignée · {view.emergencyReturns} an{view.emergencyReturns > 1 ? "s" : ""} ·
      Charges de brouilleur consignées comme perdues · {view.emergencyReturns}
    </p>}
    {!ground && !returned && !view.orbit && <div className={styles.registry}>
      <EarthGlobe />
      <div>
        <h2><EarthSign id="briefing" /> Repérage · Okavango</h2>
        <p>La réserve terrestre est ouverte. Observe les traces des chenaux avant de désigner une proie.</p>
        <p>Relève trois indices et rejoins ton dépôt pour remonter avec le relevé.</p>
        {water !== "historical" && <p>La montée des eaux modifie le gué pendant la marche. Repère la levée pour garder un retour.</p>}
        {Object.entries(OKAVANGO_ZONES_V171).map(([id, zone]) =>
          <button className="alien-button" type="button" key={id} data-okavango-zone={id}
            disabled={blocked || view.zone === id} aria-pressed={view.zone === id}
            onClick={() => onOrder({ kind: "choose-zone", zone: id as keyof typeof OKAVANGO_ZONES_V171 })}>
            {zone.name} · {zone.detail}
          </button>,
        )}
        {site && <button className="alien-button" type="button" data-okavango-insert disabled={blocked}
          onClick={() => onOrder({ kind: "window-insert" })}>Descendre · {site.name}{inPerson ? " · version d’origine" : ""}</button>}
        {inPerson && earthOkavangoActionAvailableV1(view) && <div role="group" aria-label="Repérage en temps réel" data-earth-realtime-choice="okavango">
          <p>Ou repère le delta toi-même, en temps réel : mêmes trois traces, même relevé au registre.</p>
          {Object.entries(OKAVANGO_ZONES_V171).map(([id, zone]) => <button key={id} type="button" className="ghost-button"
            data-earth-realtime-mode="action" data-earth-realtime-zone={id} disabled={blocked}
            onClick={() => setRealtime({ mission: "okavango", zone: id as keyof typeof OKAVANGO_ZONES_V171 })}>
            Repérer soi-même · {zone.name}</button>)}
        </div>}
      </div>
    </div>}
    {ground && <>
      {view.zone && view.extractionSeconds !== undefined && <EarthExtractionClock zone={view.zone} seconds={view.extractionSeconds}
        atPickup={earthOkavangoAtPickup(view)} blocked={blocked} onOrder={onOrder} />}
      <div ref={terrain} className={styles.terrain} onKeyDown={onTerrainKey} data-water={water}
        tabIndex={blocked ? -1 : 0} role="group" aria-label="Terrain du delta, avancer au clavier">
        <div className={styles.sky} aria-hidden="true" />
        <div className={styles.piste} aria-hidden="true" />
        <div className={styles.berge} aria-hidden="true" />
        {traceLocations.filter(row => earthOkavangoWalkableV171(row.x, row.lane, water)).map(row =>
          <span key={row.id} className={styles.marker} style={coordinate(row.x, row.lane)} data-okavango-marker={row.name}
            data-read={view.traces.includes(row.id)} aria-hidden="true">{view.traces.includes(row.id) ? "✓" : "◇"}</span>,
        )}
        {site && <span className={styles.extraction} aria-hidden="true" style={coordinate(site.x, site.lane)}>⌂</span>}
        {[4, 5, 6].map(x =>
          <i key={x} className={styles.water} aria-hidden="true" style={coordinate(x, 1)}
            data-okavango-channel={x} data-passable={earthOkavangoWalkableV171(x, 1, water)} />,
        )}
        <EarthHunter point={coordinate(view.x, view.lane)} appearance={appearance} loadout={loadout} />
      </div>
      <div className={styles.groundInfo}>
        <p><strong>{sector?.name}</strong> · {view.lane === 0 ? water === "historical" ? "Piste haute" : "Levée" : "Berge basse"}</p>
        {water !== "historical" && <p className={styles.waterNotice} data-okavango-water-notice role="status">
          {flooded ? "L’eau a atteint cette berge. Monte sur la levée à ta hauteur." : waterNotices[water]}
        </p>}
        {water === "high" && !view.traces.includes("tyres") && <p>La trace basse est recouverte. Cherche les ornières sur la levée.</p>}
        <p>Flèches pour marcher, R pour passer en Analyse, E pour examiner ou remonter.</p>
        {trace && <p>{trace.name} · {view.traces.includes(trace.id) ? "consigné" : "à analyser"}</p>}
        {view.traces.length === 3 && <p>Les traces convergent vers l’île du Baobab mort. Reviens au dépôt de {site?.name}.</p>}
      </div>
      <div className={styles.actions}>
        {directionNames.map(direction => <button className="ghost-button" type="button" key={direction}
          data-okavango-move={direction} disabled={blocked || !earthOkavangoMoveV171(view, direction)}
          onClick={() => onOrder({ kind: "move", direction })}>{direction === "north" && water !== "historical" ? "Monter sur la levée" : moveLabels[direction]}</button>)}
        <button className="ghost-button" type="button" data-okavango-analyse aria-pressed={view.visor === "analyse"}
          disabled={blocked} onClick={() => onOrder({ kind: "analyse" })}>Biomask · Analyse</button>
        <button className="alien-button" type="button" data-okavango-scan disabled={blocked || !canScan}
          onClick={() => onOrder({ kind: "scan" })}>Lire la trace</button>
        <button className="alien-button" type="button" data-okavango-extract disabled={blocked || !canExtract}
          onClick={() => onOrder({ kind: "extract" })}>Revenir à bord depuis le dépôt</button>
      </div>
    </>}
    {(ground || returned) && <section className={styles.log} aria-label="Relevé des indices">
      <h2>Indices consignés · {view.traces.length} / 3</h2>
      <ul>{traceLocations.filter(row => view.traces.includes(row.id)).map(row =>
        <li key={row.id} data-okavango-read={row.id}><strong>{row.name}</strong> · {row.detail}</li>,
      )}</ul>
      {returned && <p>Retour à bord consigné. Secteur probable : île du Baobab mort.</p>}
      {returned && !view.orbit && <button type="button" className="alien-button" data-okavango-orbit-start
        disabled={blocked} onClick={() => onOrder({ kind: "begin-orbit" })}>Préparer un survol orbital</button>}
      {returned && view.orbit?.stage === "complete" && !view.lionSurvey &&
        <button type="button" className="alien-button" data-lion-prepare disabled={blocked}
          onClick={() => onOrder({ kind: "lion-prepare" })}>Préparer la reconnaissance · Plaine des lions</button>}
      {returned && view.orbit?.scannedZone && <p data-okavango-orbit-complete={view.orbit.scannedZone}>
        Survol consigné · {OKAVANGO_ZONES_V171[view.orbit.scannedZone].name}. {OKAVANGO_ORBIT_SITES_V171[view.orbit.scannedZone]}
      </p>}
    </section>}
    </>}
    </>}
    {notice && <p role="status">{notice}</p>}
    {inPerson && realtime && <Suspense fallback={<p role="status">Insertion en cours…</p>}>
      <EarthRealtimeHandoffV1 key={JSON.stringify(realtime)} request={realtime} hunter={inPerson.hunter}
        onConclude={(receipt) => {
          if (!inPerson.onSettle(receipt)) return false;
          setRealtime(null); return true;
        }} onExit={() => setRealtime(null)} />
    </Suspense>}
  </section>;
}
