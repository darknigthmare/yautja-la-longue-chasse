"use client";

import { lazy, Suspense, useMemo, useRef, useState } from "react";
import type { SaveGame } from "../game/types";
import type { GameSfxId } from "../game/sound";
import type { RecordedSceneAudioPort } from "../game/systems/sceneAudio";
import { DEFAULT_WAR_RULES_V6 } from "../game/systems/clanWarBibleV6";
import { importWarHeroHunterV116 } from "../game/systems/clanWarHeroContractV116";
import { actSpaceRoutesV159 } from "../game/systems/spaceRoutesV159";
import { DEFAULT_SHIP_ID } from "../game/shipCatalogue";
import { DEV_ORBITAL_SYSTEMS, devOrbitalNavigation, devOrbitalRoutes, devOrbitalShip } from "./strategic-fixtures";
import styles from "./session.module.css";

const ClanWarOperationsV115 = lazy(() => import("../game/ClanWarOperationsV115"));
const GalaxyMapPanel = lazy(() => import("../game/GalaxyMapPanel"));

interface Props {
  exercise: "clan-war" | "orbital-signals";
  save: SaveGame;
  suspended: boolean;
  onClose: () => void;
  onNotify: (message: string) => void;
  onSound: (sound: GameSfxId) => void;
  createSceneAudio: () => RecordedSceneAudioPort | null;
}

function WarExercise({ save, suspended, onSound, createSceneAudio }: Props) {
  const heroHunter = useMemo(() => importWarHeroHunterV116(save, save.appearance), [save]);
  return <section data-dev-war-operations>
    <p className={styles.scope}>Les quatre modes utilisent leur simulation native. L’archive reste en mémoire pendant cet essai ; aucun résultat n’est transféré à ta campagne.</p>
    <ClanWarOperationsV115 rules={DEFAULT_WAR_RULES_V6} active={!suspended} persist={false}
      heroHunter={heroHunter} onHeroSound={onSound} createSceneAudio={createSceneAudio} />
  </section>;
}

function OrbitalExercise({ save, suspended, onClose, onNotify }: Props) {
  const [systemId, setSystemId] = useState("system-oseris");
  const [routes, setRoutes] = useState(() => devOrbitalRoutes(save.createdAt, "system-oseris"));
  const routesRef = useRef(routes);
  const ship = useMemo(() => devOrbitalShip(), []);
  const initialState = useMemo(() => devOrbitalNavigation(systemId), [systemId]);
  return <section data-dev-orbital-signals data-dev-orbital-system={systemId}>
    <div className={styles.form}>
      <label>Système de départ de l’essai
        <select data-dev-orbital-system-select value={systemId} disabled={suspended} onChange={event => {
          const id = event.target.value;
          const next = devOrbitalRoutes(save.createdAt, id, routesRef.current);
          routesRef.current = next;
          setRoutes(next);
          setSystemId(id);
        }}>
          {DEV_ORBITAL_SYSTEMS.map(system => <option key={system.id} value={system.id}>{system.name}</option>)}
        </select>
      </label>
    </div>
    <p className={styles.scope}>Une coque temporaire est préparée à portée du système choisi. Pilote jusqu’aux repères et effectue les gestes du relevé. Le journal reste dans cet essai ; changer de système le conserve, recommencer l’efface.</p>
    <GalaxyMapPanel key={systemId} missionProgress={save.missionProgress} selectedShipId={DEFAULT_SHIP_ID}
      controlBindings={save.settings.controlBindings} suspended={suspended} initialState={initialState}
      onBack={onClose} onChooseMission={() => onNotify("Pour une chasse, reviens au catalogue des lieux de test.")}
      orbitalLog={{ routes, ship, disabled: suspended, onAction: action => {
        if (suspended) return { accepted: false, changed: false, state: routesRef.current, message: "L’essai est suspendu." };
        const update = actSpaceRoutesV159(routesRef.current, action, { ownerCreatedAt: save.createdAt, ship });
        if (update.accepted && update.state) {
          routesRef.current = update.state;
          setRoutes(update.state);
        }
        return update;
      } }} />
  </section>;
}

export default function DevStrategicExercise(props: Props) {
  return <Suspense fallback={<p role="status">Ouverture du poste de test…</p>}>
    {props.exercise === "clan-war" ? <WarExercise {...props} /> : <OrbitalExercise {...props} />}
  </Suspense>;
}
