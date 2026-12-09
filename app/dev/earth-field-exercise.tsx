"use client";

import { useId, useRef, useState } from "react";
import EarthFieldPanel, { EarthFieldArchive } from "../game/EarthFieldPanel";
import {
  advanceEarthField, createEarthFieldView,
  type EarthFieldContract, type EarthFieldView,
} from "../game/systems/earthFieldContracts";
import { EARTH_FIELD_CONTRACTS, EARTH_FIELD_ROUTES, earthFieldContract, type EarthFieldOrder } from "../game/systems/earthFieldJournal";
import type { SaveGame } from "../game/types";

type Session = { contract: EarthFieldContract; view: EarthFieldView };

function openContract(contract: EarthFieldContract): Session {
  return { contract, view: createEarthFieldView(contract, contract.argosDuel) };
}

export default function DevEarthFieldExercise({ save, suspended }: { save: SaveGame; suspended: boolean }) {
  const selectId = useId();
  const [session, setSession] = useState(() => openContract(EARTH_FIELD_CONTRACTS[0]));
  const current = useRef(session);
  const replaceSession = (next: Session) => {
    current.current = next;
    setSession(next);
  };
  const play = (order: EarthFieldOrder) => {
    if (suspended || order.kind !== "field-act") return false;
    const { contract, view } = current.current;
    const next = advanceEarthField(contract, view, order.command);
    if (!next) return false;
    replaceSession({ contract, view: next });
    return true;
  };
  const { contract, view } = session;

  return (
    <section data-dev-earth-contract={contract.id}>
      <div className="actions">
        <div>
          <label htmlFor={selectId}>Contrat terrestre</label>
          <select id={selectId} value={contract.id} disabled={suspended} onChange={event => {
            const selected = earthFieldContract(event.currentTarget.value, true);
            if (selected) replaceSession(openContract(selected));
          }}>
            {EARTH_FIELD_ROUTES.map(entry => (
              <option key={entry.id} value={entry.id}>{entry.id} · {entry.title}</option>
            ))}
          </select>
        </div>
        <button type="button" className="ghost-button" disabled={suspended}
          onClick={() => replaceSession(openContract(current.current.contract))}>Recommencer ce terrain</button>
      </div>
      {view.stage === "archived" ? <EarthFieldArchive contract={contract} view={view} /> :
        view.stage === "captured" ? <p role="status" data-dev-earth-captured>{view.lastEvent} Recommence ce terrain pour jouer une autre issue.</p> :
        <EarthFieldPanel voiceVolume={save.settings.masterVolume * save.settings.effectsVolume} key={contract.id} contract={contract} view={view} appearance={save.appearance}
          loadout={save.loadout} blocked={suspended} onOrder={play} />}
    </section>
  );
}
