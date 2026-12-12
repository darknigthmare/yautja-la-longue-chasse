import type { GearId, HunterAppearance, WeaponId } from "../types";
import type { ProducedArsenalRegistration, ProducedArsenalVisualState } from "../producedArsenal";
import type { FpsHandPoseV1, FpsHandSideV1 } from "./fpsHandAssetsV1";
import { resolveFpsArsenalItemV1, type FpsActiveItemV1 } from "./fpsArsenalV1";

/** A grip describes the real contact and finger task, not ownership or weapon power.
 * Distinct roles require distinct inspected art; a legacy fist is not that art.
 */
export const FPS_GRIP_ROLES_V1 = [
  "free-open", "mounted-relaxed", "wrist-braced-fist", "wrist-control",
  "pistol-trigger", "rifle-trigger", "rifle-support", "vertical-foregrip",
  "shaft-rear", "shaft-forward", "blade-hilt", "disc-rim", "shuriken-hub",
  "bow-grip", "bow-string", "whip-handle", "hook-handle", "palm-device",
  "syringe-pinch", "canister-grip", "launcher-grip", "transverse-bar",
  "axial-stock", "organic-wrap", "curved-wrap", "cylinder-cradle",
] as const;
export type FpsGripRoleV1 = typeof FPS_GRIP_ROLES_V1[number];
export type FpsGripSocketV1 = "none" | "shaft" | "pistol" | "rim" | "pinch" | "palm" | "bar" | "organic";
export interface FpsGripHandV1 {
  readonly role: FpsGripRoleV1;
  readonly fallbackPose: FpsHandPoseV1;
  readonly contact: "primary" | "support" | "none";
  readonly socket: FpsGripSocketV1;
}
export interface FpsGripContactV1 {
  readonly visualId: string; readonly x: number; readonly y: number;
  readonly evidence: "native-pivot" | "inspected-handle";
  readonly uncertaintyPx: number | null;
  readonly sourceSha256?: string;
  /** Longitudinal handle centreline and cross-section, in the same master pixels. */
  readonly axis?: readonly [Readonly<{x:number;y:number}>,Readonly<{x:number;y:number}>];
  readonly widthPx?: number;
  readonly usage?: "handle" | "string-nock" | "trigger";
}
export interface FpsGripProfileV1 {
  readonly id: string;
  readonly kind: "weapon" | "gear";
  readonly itemId: WeaponId | GearId;
  readonly modelId: string | null;
  readonly resolvedState: ProducedArsenalVisualState;
  readonly mount: ProducedArsenalRegistration["anchor"];
  readonly sourceVisualId: string;
  readonly primarySide: FpsHandSideV1 | null;
  readonly hands: Readonly<{ left: FpsGripHandV1; right: FpsGripHandV1 }>;
  /** null is an explicit missing measurement, never a guessed fraction of a tube. */
  readonly sourceContacts: Readonly<{ primary: FpsGripContactV1 | null; support: FpsGripContactV1 | null; trigger: FpsGripContactV1 | null }>;
  readonly morphology: string;
  readonly evidence: "mount-registration" | "family-working-profile" | "inspected-model";
  readonly missingMeasurements: readonly ("primary-handle" | "support-handle")[];
  readonly status: "working-pose-not-certified-1to1";
}

interface Shape {
  readonly morphology: string;
  readonly primarySide: FpsHandSideV1 | null;
  readonly left: FpsGripHandV1;
  readonly right: FpsGripHandV1;
}
const hand = (role: FpsGripRoleV1, fallbackPose: FpsHandPoseV1, contact: FpsGripHandV1["contact"] = "none", socket: FpsGripSocketV1 = "none"): FpsGripHandV1 =>
  Object.freeze({ role, fallbackPose, contact, socket });
const free = hand("free-open", "open");
const relaxed = hand("mounted-relaxed", "open");
const one = (morphology: string, role: FpsGripRoleV1, socket: FpsGripSocketV1, fallbackPose: FpsHandPoseV1 = "grip"): Shape =>
  Object.freeze({ morphology, primarySide: "right", left: free, right: hand(role, fallbackPose, "primary", socket) });
const shaft: Shape = Object.freeze({ morphology: "two-handed-shaft", primarySide: "right",
  left: hand("shaft-forward", "grip", "support", "shaft"), right: hand("shaft-rear", "grip", "primary", "shaft") });
const rifle: Shape = Object.freeze({ morphology: "long-gun-working-grip", primarySide: "right",
  left: hand("rifle-support", "grip", "support", "palm"), right: hand("rifle-trigger", "grip", "primary", "pistol") });
const bow: Shape = Object.freeze({ morphology: "bow-and-draw-string", primarySide: "left",
  left: hand("bow-grip", "grip", "primary", "shaft"), right: hand("bow-string", "pinch", "support", "pinch") });
const familyShapes: Readonly<Partial<Record<WeaponId | GearId, Shape>>> = Object.freeze({
  combistick: shaft, polearm: shaft, rifle, "energy-rifle": rifle, "spear-gun": rifle,
  sword: one("single-blade-hilt", "blade-hilt", "shaft"),
  "heavy-melee": one("heavy-weapon-hilt", "blade-hilt", "shaft"),
  "smart-disc": one("disc-handhold", "disc-rim", "rim"),
  shuriken: one("shuriken-safe-hub", "shuriken-hub", "rim"),
  "yautja-bow": bow,
  whip: one("flexible-weapon-handle", "whip-handle", "shaft"),
  hook: one("hook-handle", "hook-handle", "shaft"),
  "grappling-hook": one("held-grapple", "curved-wrap", "palm"),
  netgun: one("handheld-net-launcher", "launcher-grip", "palm"),
  "motion-sensor": one("small-palm-device", "palm-device", "palm"),
  "audio-decoy": one("small-palm-device", "palm-device", "palm"),
  snare: one("palm-trap-base", "palm-device", "palm"),
  "wolf-trace-syringe": one("sample-syringe", "syringe-pinch", "pinch", "pinch"),
  "wolf-cleaner": one("chemical-container", "canister-grip", "palm"),
});

/** Identity overrides, never regular expressions over a model label. Contact
 * coordinates are added only after inspection of that exact native view.
 */
const modelShapes: Readonly<Record<string, Shape>> = Object.freeze({
  "user-series03-sun-crown-dual-pistols-weapon-1": one("pistol", "pistol-trigger", "pistol"),
  "user-series03-sun-crown-dual-pistols-weapon-2": one("pistol", "pistol-trigger", "pistol"),
  "wolf-plasma-pistol-avpr": one("pistol", "pistol-trigger", "pistol"),
  "user-ref06-polearm-partner-weapon-2": one("pistol", "pistol-trigger", "pistol"),
  "anubis-eye-of-ra-phg": one("pistol", "pistol-trigger", "pistol"),
  "handheld-plasma-caster-phg": one("pistol", "pistol-trigger", "pistol"),
  "user-observations-bone-crown-weapon-4": one("curved-leather-wrap-no-visible-trigger", "curved-wrap", "palm"),
  "broken-tusk-rifle-neca": Object.freeze({ morphology: "two-vertical-grips", primarySide: "right",
    left: hand("vertical-foregrip", "grip", "support", "pistol"), right: hand("vertical-foregrip", "grip", "primary", "pistol") }),
  "scarface-spear-gun": one("transverse-bar-between-branches", "transverse-bar", "bar"),
  "feral-spear-gun-neca": one("axial-rear-stock", "axial-stock", "shaft"),
  "ahab-engineer-gun": Object.freeze({ morphology: "organic-integrated-handle", primarySide: "right",
    left: hand("rifle-support", "grip", "support", "palm"), right: hand("organic-wrap", "grip", "primary", "organic") }),
  "city-net-launcher": one("underside-net-launcher-tab-no-visible-trigger", "launcher-grip", "palm"),
  "net-gun-phg": one("cylindrical-launcher-no-visible-pistol-handle", "cylinder-cradle", "palm"),
  "blade-fighter-wing-gun-a-neca": Object.freeze({ morphology: "wing-gun-without-attested-handgrip", primarySide: null, left: free, right: free }),
  "emissary-neca-rifle": Object.freeze({ morphology: "pistol-rear-and-vertical-forward-grip", primarySide: "right",
    left: hand("vertical-foregrip", "grip", "support", "pistol"), right: hand("rifle-trigger", "grip", "primary", "pistol") }),
  "emissary2-neca-rifle-view": Object.freeze({ morphology: "pistol-rear-and-vertical-forward-grip", primarySide: "right",
    left: hand("vertical-foregrip", "grip", "support", "pistol"), right: hand("rifle-trigger", "grip", "primary", "pistol") }),
  "fugitive-lab-rifle-neca": Object.freeze({ morphology: "pistol-rear-and-inclined-forward-grip", primarySide: "right",
    left: hand("rifle-support", "grip", "support", "bar"), right: hand("rifle-trigger", "grip", "primary", "pistol") }),
  "scout-long-range-blaster-neca": Object.freeze({ morphology: "rear-thumbhole-and-vertical-forward-grip", primarySide: "right",
    left: hand("vertical-foregrip", "grip", "support", "pistol"), right: hand("curved-wrap", "grip", "primary", "palm") }),
  "renegade-rifle-neca": one("organic-pistol-rear-without-attested-foregrip", "organic-wrap", "organic"),
  "feral-crossbolt-gun-phg": one("axial-stock-without-visible-trigger", "axial-stock", "shaft"),
});

interface InspectedContacts {readonly primary:readonly[number,number]|null;readonly support:readonly[number,number]|null;readonly trigger:readonly[number,number]|null;readonly uncertaintyPx:number;readonly sha256:string}
/** Closed source-space measurements. Native files/hash/alpha and individual
 * morphology review are recorded in production/fps-grips-20261210/grip-firearm-contacts.json.
 * A null entry must not fall back to a native point on an empty trigger guard.
 */
const inspectedContacts:Readonly<Record<string,InspectedContacts>>=Object.freeze({
  "golden-angel-sword-r2":{"primary":[800,255],"support":null,"trigger":null,"uncertaintyPx":10,"sha256":"35c3e806d1bd8b396fca5a08de547ca2e5f4f2aee2b8b7d22a99a8f5f6d81b27"},
  "broken-tusk-rifle-neca": {"primary":[315,435],"support":[724,468],"trigger":null,"uncertaintyPx":18,"sha256":"93fd143db8a7b368f81b0815aeb612cf35e6a43a3305f9085e36ff6279bcadab"},
  "emissary1-rifle-packout-view-neca": {"primary":[530,1327],"support":[246,918],"trigger":null,"uncertaintyPx":18,"sha256":"a83688e2e1db69a85bb162a14e98e165ac12a5c711a683e99cf0b636ef4fdaa9"},
  "emissary2-rifle-packout-view-neca": {"primary":[390,1233],"support":[675,846],"trigger":null,"uncertaintyPx":18,"sha256":"6f1056c7e886f224cb81408a90e78ffdea4abac9e541f09fe95a6425748fe486"},
  "fugitive-lab-rifle-neca": {"primary":[1335,550],"support":[590,470],"trigger":[1185,474],"uncertaintyPx":18,"sha256":"78d91fec7d6d06aeaa31daff530c8f21dedbac3375c7378bc2d9aa46d08b86d4"},
  "user-series03-sun-crown-dual-pistols-weapon-1": {"primary":[41.8,77],"support":null,"trigger":null,"uncertaintyPx":4,"sha256":"6e58095b2b45f5724abe32fb98369a8232ca8bf06b02d6e25c71600b110924d3"},
  "user-series03-sun-crown-dual-pistols-weapon-2": {"primary":[148.8,77],"support":null,"trigger":null,"uncertaintyPx":4,"sha256":"f66c39229329c60a92778115fcd781f7dc7ade24d5bfc9b929fb70ccdc1fa77e"},
  "scout-long-range-blaster-neca": {"primary":[470,394],"support":[1080,515],"trigger":null,"uncertaintyPx":24,"sha256":"e9f07ab435dd9002e959eb456fb5699426bdf4b2c8e7629975658d0e72a039dd"},
  "blade-fighter-wing-gun-a-neca": {"primary":null,"support":null,"trigger":null,"uncertaintyPx":0,"sha256":"83c48dc3644b01bc6c7a889ee988da23f61f6f37b2bb5babf48367cf2b6ff095"},
  "renegade-rifle-neca": {"primary":[277,611],"support":null,"trigger":null,"uncertaintyPx":20,"sha256":"5d413fc85ebbc1b768365b1d80c7bc5ffe705d0b2d20587e0e743afeb1c0f6eb"},
  "ahab-engineer-gun": {"primary":[365,1440],"support":null,"trigger":null,"uncertaintyPx":24,"sha256":"520e92df60f37b95c99c3e83ca6de3b7caf76dcbb99b709c689f456c52fa12c7"},
  "user-ref06-polearm-partner-weapon-2": {"primary":[225.5,110.76],"support":null,"trigger":null,"uncertaintyPx":5,"sha256":"37f79c0567b012fa9b649029c5afba5df73360bce2712ffbc2a7ccb6b6f45ada"},
  "handheld-plasma-caster-phg": {"primary":[360,1120],"support":null,"trigger":null,"uncertaintyPx":24,"sha256":"be28be68edff0e5699d7e2a3ecd7df916b895c3bd8d46b127530df8433ad5948"},
  "anubis-eye-of-ra-phg": {"primary":[587,678],"support":null,"trigger":null,"uncertaintyPx":22,"sha256":"c62501467cdd01ff1ebbdfd820acbdbd9c89584f517bdf3f0e0edbe5de1b1a94"},
  "wolf-plasma-pistol-avpr": {"primary":[262,636],"support":null,"trigger":null,"uncertaintyPx":22,"sha256":"db044473d493e97a9ba8e85becd049ba6dcff5373d12220d5b4c4472daa76199"},
  "feral-spear-gun-neca-r2": {"primary":[561,1050],"support":null,"trigger":null,"uncertaintyPx":18,"sha256":"081dec49e38338812c7eb224304f4539f9c23b660b08c2eeba2b086d42012d00"},
  "scarface-spear-gun-r2": {"primary":[565,1070],"support":null,"trigger":null,"uncertaintyPx":20,"sha256":"aef25ca777ea609a05c44edfb39bccac94e3a089e798c4e4f3aa3d865ed0031b"},
  "user-observations-bone-crown-weapon-4": {"primary":[19,46],"support":null,"trigger":null,"uncertaintyPx":5,"sha256":"7929a88dc5d3f2fd1fd7a4777f5a03779900108113ecf27fcc9dc288a89162da"},
  "feral-crossbolt-gun-phg": {"primary":[300,400],"support":null,"trigger":null,"uncertaintyPx":24,"sha256":"21cbe057d9c577abb1e4a713f8a8862eb5b7c50990b418463a3ddca09fdf28f0"},
  "city-net-launcher-r2": {"primary":[1250,615],"support":null,"trigger":null,"uncertaintyPx":25,"sha256":"dceffdc7902fa8603afdf9b168dfd9cec89e81789b06ec6823016609cf0e13c8"},
  "net-gun-phg": {"primary":null,"support":null,"trigger":null,"uncertaintyPx":0,"sha256":"811b1de87eec14b3e34dc4a4f88e94499983bc6924a23e56abd7a97feeacf5f4"},
  "legacy-netgun": {"primary":[103,218],"support":null,"trigger":null,"uncertaintyPx":3,"sha256":"bfa774c3256b06a24def682a4bf9a85334288e7b06595960b0eec1a1e28b0bac"},
});
interface HandleAxis {readonly axis:readonly[readonly[number,number],readonly[number,number]];readonly widthPx:number}
const handleAxes:Readonly<Record<string,{readonly primary:HandleAxis|null;readonly support:HandleAxis|null;readonly uncertaintyPx:number}>>=Object.freeze({
  "wolf-plasma-pistol-avpr":{"primary":{"axis":[[305,493],[222,773]],"widthPx":90},"support":null,"uncertaintyPx":12},
  "golden-angel-sword-r2":{"primary":{"axis":[[744,351],[851,146]],"widthPx":52},"support":null,"uncertaintyPx":10},
  "broken-tusk-rifle-neca":{"primary":{"axis":[[338,365],[295,505]],"widthPx":95},"support":{"axis":[[725,417],[720,539]],"widthPx":79},"uncertaintyPx":15},
  "emissary1-rifle-packout-view-neca":{"primary":{"axis":[[485,1297],[579,1345]],"widthPx":52},"support":{"axis":[[246,859],[246,979]],"widthPx":47},"uncertaintyPx":14},
  "emissary2-rifle-packout-view-neca":{"primary":{"axis":[[435,1204],[352,1263]],"widthPx":50},"support":{"axis":[[675,795],[675,896]],"widthPx":41},"uncertaintyPx":14},
});
const nocks:Readonly<Record<string,readonly[number,number]>>=Object.freeze({
  "legacy-bow":[192.5,231], "yautja-bow-phg":[368,775],
});

type Appearance = Pick<HunterAppearance, "producedArsenalSelections">;
export function resolveFpsGripProfileV1(item: FpsActiveItemV1, appearance: Appearance = {}): FpsGripProfileV1 | null {
  const resolved = resolveFpsArsenalItemV1(item, appearance);
  if (!resolved) return null;
  const visual = resolved.visuals[0], nativeMount = visual.registration.anchor;
  const mount = item.kind === "gear" && nativeMount === "gear-mount" ? "hand-grip" : nativeMount;
  const common = { kind: item.kind, itemId: item.id, modelId: resolved.modelId, resolvedState: resolved.resolvedState,
    mount, sourceVisualId: visual.id, status: "working-pose-not-certified-1to1" as const };
  if (mount !== "hand-grip") {
    const wrist = ["wrist-blades", "wrist-cannon", "wrist-gauntlet", "wrist-shield"].includes(mount);
    const side: FpsHandSideV1 = mount === "wrist-blades" ? visual.registration.wristSide ?? "right" : "left";
    const poseState = item.state && item.state !== "default" ? item.state : resolved.resolvedState;
    const braced = (mount === "wrist-blades" && poseState === "extended") ||
      (mount === "wrist-shield" && ["extended", "deployed"].includes(poseState));
    const controlsOpen = mount === "wrist-gauntlet" && resolved.modelId === "jungle-wrist-gauntlet" && resolved.resolvedState === "deployed";
    const wornHand = controlsOpen ? hand("wrist-control", "open") : braced ? hand("wrist-braced-fist", "fist") : relaxed;
    const otherHand = controlsOpen ? hand("wrist-control", "pinch") : relaxed;
    return Object.freeze({ ...common, id: `mounted:${mount}:${side}:${braced ? "braced" : controlsOpen ? "controls" : "relaxed"}`,
      morphology: mount, evidence: "mount-registration", primarySide: null,
      hands: Object.freeze(wrist ? { left: side === "left" ? wornHand : otherHand, right: side === "right" ? wornHand : otherHand }
        : { left: relaxed, right: relaxed }), sourceContacts: Object.freeze({ primary: null, support: null, trigger: null }), missingMeasurements: Object.freeze([]) });
  }
  const override = resolved.modelId ? modelShapes[resolved.modelId] : undefined;
  const shape = override ?? familyShapes[item.id];
  if (!shape) return null;
  const measured = inspectedContacts[visual.id];
  const contact = (point: readonly[number,number] | null, usage: FpsGripContactV1["usage"] = "handle"): FpsGripContactV1 | null => point ? Object.freeze({
    visualId: visual.id, x: point[0], y: point[1], evidence: "inspected-handle", uncertaintyPx: measured?.uncertaintyPx ?? 0,
    ...(measured ? {sourceSha256:measured.sha256} : {}), usage,
  }) : null;
  const addHandleAxis = (point:FpsGripContactV1|null, key:"primary"|"support"):FpsGripContactV1|null => {
    const geometry=handleAxes[visual.id]?.[key];
    return point&&geometry?Object.freeze({...point,axis:Object.freeze(geometry.axis.map(([x,y])=>Object.freeze({x,y}))) as FpsGripContactV1["axis"],widthPx:geometry.widthPx}):point;
  };
  const primaryBase: FpsGripContactV1 | null = shape.primarySide === null ? null : measured ? contact(measured.primary) : Object.freeze({
    visualId: visual.id, x: visual.pivot.x, y: visual.pivot.y, evidence: "native-pivot", uncertaintyPx: null, usage:"handle",
  });
  const primary = addHandleAxis(primaryBase,"primary");
  const nock = nocks[visual.id], support = addHandleAxis(nock ? contact(nock,"string-nock") : measured ? contact(measured.support) : null,"support");
  const trigger = measured ? contact(measured.trigger,"trigger") : null;
  const missing: ("primary-handle"|"support-handle")[] = [];
  if (!primary || primary.evidence === "native-pivot") missing.push("primary-handle");
  if (!support && (shape.left.contact === "support" || shape.right.contact === "support")) missing.push("support-handle");
  return Object.freeze({ ...common, id: `${item.kind}:${item.id}:${resolved.modelId ?? "legacy"}:${shape.morphology}`,
    morphology: shape.morphology, evidence: override ? "inspected-model" : "family-working-profile",
    primarySide: shape.primarySide, hands: Object.freeze({ left: shape.left, right: shape.right }),
    sourceContacts: Object.freeze({ primary, support, trigger }), missingMeasurements: Object.freeze(missing),
  });
}
