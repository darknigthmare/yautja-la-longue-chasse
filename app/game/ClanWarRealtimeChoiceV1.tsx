"use client";
/**
 * Real-time choice for the legacy V114 / V115 war screens (2026-12-06 request).
 * The grid/button version stays; this adds a launch-time alternative that reuses
 * the Conquest screen's real-time modes — the hunt-engine field action
 * (ClanWarFieldActionV1) or real-time squad command (ClanWarCommandV1). The choice
 * is never stored. Rules and result adapters: systems/clanWarRealtimeChoiceV1.ts.
 *
 * This file stays light and imports no react-dom: the run itself (portal,
 * hunt engine, command canvas) is lazy-loaded inside Suspense.
 */
import { Suspense, lazy } from "react";
import type { SaveGame } from "./types";
import type { ClanWarRealtimeChoiceV1, ClanWarRealtimeResultV1 } from "./systems/clanWarRealtimeChoiceV1";

const ClanWarRealtimeRunV1 = lazy(() => import("./ClanWarRealtimeRunV1"));

/** Player-facing text of each real-time counterpart. */
export const CLAN_WAR_REALTIME_TEXT_V1 = {
  field: { label: "Mener soi-même · temps réel", detail: "Votre chasseur sur le terrain : lames, plasma et camouflage." },
  command: { label: "Commander en temps réel", detail: "Carte du champ, escouades et brouillard de guerre : les ordres se donnent pendant la bataille." },
} as const;

/** One real-time run to open. */
export interface ClanWarRealtimeRunRequestV1 {
  choice: ClanWarRealtimeChoiceV1; seed: number; regionName: string; enemyClanName: string;
  biome?: string; threat?: number; save?: SaveGame | null; encounterRun?: number;
}

/** Button offering the real-time counterpart next to a screen's existing launch button. */
export function ClanWarRealtimeButtonV1({ choice, save, disabled, onPick }: {
  choice: ClanWarRealtimeChoiceV1 | null; save?: SaveGame | null; disabled?: boolean; onPick: () => void;
}) {
  if (!choice) return null;
  const text = CLAN_WAR_REALTIME_TEXT_V1[choice.via];
  const needsHunter = choice.via === "field" && !save;
  return <button type="button" data-war-realtime-choice={choice.via} data-war-realtime-kind={choice.via === "field" ? choice.kind : "command"}
    disabled={disabled || needsHunter} onClick={onPick}
    title={needsHunter ? "Ouvrez la guerre des clans depuis votre partie pour mener vous-même ce mandat." : text.detail}>
    <strong>{text.label}</strong>{" "}<small>{needsHunter ? "chasseur de campagne requis" : text.detail}</small>
  </button>;
}

/** Hosts the lazily-loaded full-screen run; renders nothing without a request. */
export function ClanWarRealtimeStageV1({ request, onComplete, onExit }: {
  request: ClanWarRealtimeRunRequestV1 | null; onComplete: (result: ClanWarRealtimeResultV1) => void; onExit: () => void;
}) {
  if (!request) return null;
  return <Suspense fallback={<p role="status">Ouverture du mode temps réel…</p>}>
    <ClanWarRealtimeRunV1 request={request} onComplete={onComplete} onExit={onExit}/>
  </Suspense>;
}
