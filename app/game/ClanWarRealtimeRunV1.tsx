"use client";
/**
 * Full-screen host of one real-time run opened from a legacy V114 / V115 screen
 * (see ClanWarRealtimeChoiceV1.tsx). Lazy-loaded: it is the only part that uses
 * react-dom (portal), the hunt engine and the command canvas.
 */
import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ClanWarFieldActionV1 } from "./ClanWarFieldActionV1";
import { ClanWarCommandV1 } from "./ClanWarCommandV1";
import type { ClanWarRealtimeRunRequestV1 } from "./ClanWarRealtimeChoiceV1";
import type { ClanWarRealtimeResultV1 } from "./systems/clanWarRealtimeChoiceV1";

const LAYER: CSSProperties = { position: "fixed", inset: 0, zIndex: 2147483000, background: "#000", overflow: "auto" };
const COMMAND_LAYER: CSSProperties = { ...LAYER, background: "#05090b", padding: "16px", boxSizing: "border-box" };

export default function ClanWarRealtimeRunV1({ request, onComplete, onExit }: {
  request: ClanWarRealtimeRunRequestV1; onComplete: (result: ClanWarRealtimeResultV1) => void; onExit: () => void;
}) {
  const { choice, save } = request;
  const body = choice.via === "field" && save
    ? <div style={LAYER} data-war-realtime-run="field">
      <ClanWarFieldActionV1 kind={choice.kind} seed={request.seed} regionName={request.regionName} enemyClanName={request.enemyClanName}
        biome={request.biome} threat={request.threat} save={save} encounterRun={request.encounterRun ?? 0}
        onComplete={result => onComplete({ outcome: result.outcome, dishonour: result.dishonour })} onExit={onExit}/>
    </div>
    : <div style={COMMAND_LAYER} data-war-realtime-run="command">
      <ClanWarCommandV1 seed={request.seed} regionName={request.regionName} enemyClanName={request.enemyClanName}
        onComplete={result => onComplete({ outcome: result.outcome, dishonour: result.dishonour })} onExit={onExit}/>
    </div>;
  return typeof document === "undefined" ? null : createPortal(body, document.body);
}
