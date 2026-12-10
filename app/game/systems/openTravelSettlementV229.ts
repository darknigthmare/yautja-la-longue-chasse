/** One terminal receipt covers the wilds report and the vehicle or mount register. */
import type { OpenWorldExitV225 } from "../HomeworldOpenWorldV225";
import type { SaveGame } from "../types";
import { OPEN_FOOT_ID_V227, replayOpenTravelV227, validTravelSegmentsV227, validTravelSetupV227 } from "./homeworldOpenWorldV225";
import { normalizeWildsV229, settleWildsV229 } from "./homeworldWildsV229";
import { emptyEndgameV213 } from "./endgameV213";
import { activeHoundV147, gainBondV147, woundHoundV147 } from "./huntingHoundsV147";
import { actMobility } from "./mobility/ledger";
import { actMountsV153 } from "./mobility/mountsV153";

/** Created once at departure. A refused gate does not consume this identity. */
export interface OpenTravelDepartureV229 {
  runId: string;
  ownerCreatedAt: string;
  modelId: string;
  isMount: boolean;
  expectedRevision: number | null;
}
export type OpenTravelSaveUpdateV229 = Partial<Pick<SaveGame,
  "homeworldWildsV229" | "profile" | "houndsV147" | "endgameV213" | "mobilityV1" | "mountsV153">>;
export type PreparedOpenTravelV229 =
  | { status: "ready"; update: OpenTravelSaveUpdateV229; lines: string[] }
  | { status: "already-settled" }
  | { status: "refused"; message: string };

/** No writes here: the caller persists this complete update, together with any
 * accepted region entry. Historical travel rules and ledger schemas are unchanged. */
export function prepareOpenTravelSettlementV229(
  current: SaveGame, exit: OpenWorldExitV225, travel: OpenTravelDepartureV229,
): PreparedOpenTravelV229 {
  const refuse = (message: string): PreparedOpenTravelV229 => ({ status: "refused", message });
  if (travel.ownerCreatedAt !== current.createdAt || !/^[\w-]{8,64}$/.test(travel.runId))
    return refuse("Cette traversée appartient à une autre campagne ou son relevé est invalide.");
  if (current.homeworldWildsV229 && !normalizeWildsV229(current.homeworldWildsV229, current.createdAt))
    return refuse("Le registre des terres sauvages est incompatible ; il reste protégé.");
  // Check before the mobility revision: a successful transaction advances it.
  if (current.homeworldWildsV229?.settledRuns.includes(travel.runId)) return { status: "already-settled" };
  if (!validTravelSetupV227(exit.setup) || !Array.isArray(exit.segments) ||
      !Number.isFinite(Date.parse(exit.completedAt))) return refuse("Relevé de traversée invalide : rien n’est réglé.");
  if (!exit.segments.length) return { status: "ready", update: {}, lines: [] };
  if (!validTravelSegmentsV227(exit.segments, exit.setup)) return refuse("Relevé de traversée invalide : rien n’est réglé.");

  const update: OpenTravelSaveUpdateV229 = {};
  const lines: string[] = [];
  const owned = current.mobilityV1?.owned.find(vehicle => vehicle.id === travel.modelId);
  const mount = current.mountsV153?.mounts.find(animal => animal.id === travel.modelId);
  const start = travel.modelId === OPEN_FOOT_ID_V227 ? { energy: 100, condition: 100 }
    : travel.isMount ? (mount ? { isMount: true, energy: 100 - mount.fatigue, condition: 100 - mount.injury } : null)
    : owned ? { energy: owned.energy, condition: owned.condition } : null;
  if (!start) return refuse("Engin ou monture introuvable : rien n’est réglé.");
  if (travel.modelId === OPEN_FOOT_ID_V227) {
    if (travel.isMount || travel.expectedRevision !== null) return refuse("Le départ à pied ne correspond pas à ce relevé.");
  } else {
    if (!Number.isSafeInteger(travel.expectedRevision) || travel.expectedRevision === null || travel.expectedRevision < 0)
      return refuse("La révision du registre au départ est invalide.");
    const result = travel.isMount
      ? actMountsV153(current, { type: "open-ride", mountId: travel.modelId, ownerCreatedAt: travel.ownerCreatedAt,
        expectedRevision: travel.expectedRevision, setup: exit.setup, segments: exit.segments })
      : actMobility(current, { type: "open-travel", modelId: travel.modelId, ownerCreatedAt: travel.ownerCreatedAt,
        expectedRevision: travel.expectedRevision, setup: exit.setup, segments: exit.segments });
    if (!result.accepted || !result.state) return refuse(result.message);
    if (travel.isMount) update.mountsV153 = result.state as NonNullable<SaveGame["mountsV153"]>;
    else update.mobilityV1 = result.state as NonNullable<SaveGame["mobilityV1"]>;
    lines.push(result.message);
  }

  const end = replayOpenTravelV227(travel.modelId, start, exit.setup, exit.segments, travel.isMount ? undefined : owned?.upgrades);
  const settled = settleWildsV229(current.homeworldWildsV229, current.createdAt, travel.runId, end,
    { reserveCeded: !!current.clanLeaderV212?.reserveCeded });
  if (!settled) return refuse("Ce relevé ne peut pas être réglé.");
  update.homeworldWildsV229 = settled.state;
  update.profile = { ...current.profile, honor: current.profile.honor + settled.honorDelta };
  let hounds = current.houndsV147 ?? undefined;
  const active = activeHoundV147(hounds);
  if (hounds && active && exit.setup.companions.some(companion => companion.kind === "hound" && companion.id === active.id)) {
    const bond = gainBondV147(hounds, active.id, "wilds-" + travel.runId, settled.houndBond);
    if (bond.ok) hounds = bond.state;
    if (settled.houndWounded) {
      const wounded = woundHoundV147(hounds, active.id, exit.completedAt);
      if (wounded.ok) hounds = wounded.state;
    }
  }
  if (hounds && hounds !== current.houndsV147) update.houndsV147 = hounds;
  if (settled.capturedForReserve.length) {
    const endgame = current.endgameV213 ?? emptyEndgameV213(current.createdAt);
    update.endgameV213 = { ...endgame,
      wildReserve: [...(endgame.wildReserve ?? []), ...settled.capturedForReserve] };
  }
  return { status: "ready", update, lines: [...lines, ...settled.lines] };
}
