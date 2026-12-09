import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import HomeworldRegionHuntV1, { homeworldRegionHunterFromSaveV1 } from "../../app/game/HomeworldRegionHuntV1";
import { defaultSave } from "../../app/game/save";
import type { HomeworldRegionHuntResultV1 } from "../../app/game/systems/homeworldRegionHuntV1";

/**
 * Scoped report-contract fixture. The region component, its mapper, debrief,
 * CSS and retry handler are original. The browser recipe explicitly replaces
 * only HuntCanvas with a declared result source and supplies the host callback.
 * This is neither a played victory nor a GameClient/storage integration run.
 */
const query = new URLSearchParams(location.search);
const acknowledgements = (query.get("sequence") ?? "refuse,throw,accept").split(",");
const keepMounted = query.has("keepMounted");
const save = defaultSave("2026-12-09T08:00:00.000Z");
const log = { completions: [] as HomeworldRegionHuntResultV1[], acknowledgements: [] as string[], accepted: 0, exits: 0 };
(window as unknown as { __homeworldRegionReturnQa: typeof log }).__homeworldRegionReturnQa = log;

function Host() {
  const [done, setDone] = useState<string | null>(null);
  return <>
    <aside data-qa-scope>
      Recette du rapport régional : résultat déclaré, callback de sauvegarde contrôlé.
      Aucun combat ni victoire réelle ne sont validés ici.
    </aside>
    {done ? <p data-qa-region-return-done={done}>Retour confirmé : {done}</p> :
      <HomeworldRegionHuntV1 regionId="cold-crown" seed={104729}
        {...homeworldRegionHunterFromSaveV1(save)} screenShake={false}
        onComplete={result => {
          log.completions.push(structuredClone(result));
          const acknowledgement = acknowledgements[log.completions.length - 1] ?? "accept";
          log.acknowledgements.push(acknowledgement);
          if (acknowledgement === "throw") throw Error("fixture interrupted host acknowledgement");
          if (acknowledgement !== "accept") return false;
          log.accepted += 1;
          if (!keepMounted) setDone(result.outcome);
          return true;
        }}
        onExit={() => { log.exits += 1; setDone("exit"); }} />}
  </>;
}
createRoot(document.getElementById("root")!).render(<Host />);
