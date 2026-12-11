/**
 * One appearance, independent view assets. V187 remains the source of the
 * canonical views/layers/statuses; this registry adds the two FPS contexts.
 * A logical equipment ID never changes because an image is redrawn.
 */
import {
  HUNTER_VIEWS_V187, PIECE_LAYERS_V187, PIECE_STATUS_V187,
  validatePieceManifestV187,
  type HunterViewV187, type PieceLayerV187, type PieceManifestV187,
  type PieceStatusV187, type PieceViewEntryV187,
} from "./hunterPartViewsV187.ts";
import { ALIEN_BASE_HUNTER_IDS_V1 } from "./alienBaseYautjaBindingsV1.ts";
import type { HunterAppearance, Loadout } from "./types.ts";
import type { HunterAppearanceIdentityV3, HunterAppearanceVisualOptionsV3 } from "./systems/hunterAppearanceIdentityV3.ts";

export const HUNTER_APPEARANCE_VIEWS_V3 = [...HUNTER_VIEWS_V187, "FPS-PLAYER", "FPS-OBSERVED"] as const;
export type HunterAppearanceViewV3 = typeof HUNTER_APPEARANCE_VIEWS_V3[number];
export const HUNTER_APPEARANCE_VIEW_LABELS_V3: Readonly<Record<HunterAppearanceViewV3, string>> = Object.freeze({
  SR: "Profil droit", SL: "Profil gauche", F: "Face", B: "Dos",
  F34R: "Trois-quarts avant droit", F34L: "Trois-quarts avant gauche",
  B34R: "Trois-quarts arrière droit", B34L: "Trois-quarts arrière gauche",
  T: "Dessus zénithal", T25: "Plongée 2.5D", PF: "Portrait face", P34: "Portrait trois-quarts",
  "CU-FACE": "Gros plan visage", "CU-ARM": "Gros plan bras", "CU-BACK": "Gros plan dos",
  "FPS-PLAYER": "FPS joueur", "FPS-OBSERVED": "Personnage observé en FPS",
});

/** Near/far rig slots are not anatomical sides. Unknown stays unspecified. */
export type HunterAnatomicalSideV3 = "left" | "right" | "center" | "bilateral" | "unspecified";
export type HunterViewReadinessV3 = "missing" | "incompatible" | "unreviewed" | "ready";

/** Preview removal is valid; the campaign's fixed two-slot Loadout stays unchanged. */
export interface HunterViewLoadoutV3 {
  readonly armorId: Loadout["armorId"];
  readonly weaponIds: readonly Loadout["weaponIds"][number][];
  readonly gearIds: readonly Loadout["gearIds"][number][];
}

export interface HunterAppearanceChoicesV3 extends HunterAppearanceVisualOptionsV3 {
  readonly appearance: HunterAppearance;
  readonly loadout: HunterViewLoadoutV3 | null;
  readonly identity?: HunterAppearanceIdentityV3;
  /** Full canonical content key from hunterAppearanceIdentityV3, when supplied. */
  readonly visualKey?: string;
  /** Diagnostic only: a short signature is not an authoritative cache key. */
  readonly visualSignature?: string;
}

function freezeSnapshot<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freezeSnapshot);
    Object.freeze(value);
  }
  return value;
}

/** Capture once per edit, then share this exact snapshot across every view. */
export function captureHunterAppearanceChoicesV3(
  appearance: HunterAppearance, loadout?: HunterViewLoadoutV3 | null,
  context: Pick<HunterAppearanceChoicesV3, "identity" | "visualKey" | "visualSignature" | "gauntletVariantId" | "heavyWearV146"> = {},
): HunterAppearanceChoicesV3 {
  return freezeSnapshot(structuredClone({ appearance, loadout: loadout ?? null, ...context }));
}

/** Keeps V187 piece IDs, slots, morph compatibility, layers and review stages. */
export type HunterPieceManifestV3 = Omit<PieceManifestV187, "views"> & {
  readonly views: Partial<Record<HunterAppearanceViewV3, PieceViewEntryV187>>;
};

/** Exact body plate used when drawing this detachable piece in place. */
export interface HunterBodyRegistrationV3 {
  readonly assetId: string;
  readonly version: string;
  readonly sha256: string;
  readonly width: number;
  readonly height: number;
}

export interface HunterRasterV3 {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly sha256: string;
}

/** Authored material map, never the temporary V148 luminance heuristic. */
export interface HunterMaterialZoneMaskV3 extends HunterRasterV3 {
  readonly schema: "rgb-material-zones-v1";
  readonly channels: { readonly red: "primary"; readonly green: "secondary"; readonly blue: "accent"; readonly black: "fixed" };
  readonly targetAssetSha256: string;
  readonly targetAssetVersion: string;
  readonly review: "art-reviewed";
}

export interface HunterPieceViewRequestV3 {
  readonly pieceId: string;
  readonly slot: string;
  readonly view: HunterAppearanceViewV3;
  readonly pose: string;
  readonly state: string;
  readonly frame: number;
  readonly morphId: string;
  readonly anatomicalSide: HunterAnatomicalSideV3;
  readonly body: HunterBodyRegistrationV3;
  readonly layer: PieceLayerV187;
  readonly tintRequested?: boolean;
}

export interface HunterPieceViewAssetV3 extends HunterRasterV3, Omit<HunterPieceViewRequestV3, "tintRequested"> {
  readonly kind: "isolated-piece";
  readonly assetId: string;
  readonly version: string;
  readonly status: PieceStatusV187;
  /** Integer offset on the unchanged body canvas; cutting a part never rescales it. */
  readonly offset: { readonly x: number; readonly y: number };
  readonly zoneMask?: HunterMaterialZoneMaskV3;
  readonly mirroredFromAssetId?: string;
}

export interface HunterAppearanceRegistryV3 {
  readonly pieces: readonly HunterPieceManifestV3[];
  readonly assets: readonly HunterPieceViewAssetV3[];
}

export interface HunterPieceViewResolutionV3 {
  readonly request: HunterPieceViewRequestV3;
  readonly status: HunterViewReadinessV3;
  readonly reason: string;
  /** Only a ready, exactly compatible asset may enter the game compositor. */
  readonly asset: HunterPieceViewAssetV3 | null;
  /** Review UI may inspect a candidate, but must not equip it as a fallback. */
  readonly candidate: HunterPieceViewAssetV3 | null;
  readonly tintable: boolean;
}

const validHash = (value: string) => /^[a-f\d]{64}$/i.test(value);
const validRaster = (raster: HunterRasterV3) =>
  raster.src.startsWith("/game/assets/") && !raster.src.includes("..") &&
  Number.isInteger(raster.width) && raster.width > 0 && Number.isInteger(raster.height) && raster.height > 0 && validHash(raster.sha256);
const sameBody = (a: HunterBodyRegistrationV3, b: HunterBodyRegistrationV3) =>
  a.assetId === b.assetId && a.version === b.version && a.sha256 === b.sha256 && a.width === b.width && a.height === b.height;
const validBody = (body: HunterBodyRegistrationV3) => !!body.assetId && !!body.version && validHash(body.sha256) &&
  Number.isInteger(body.width) && body.width > 0 && Number.isInteger(body.height) && body.height > 0;

/** A mask is usable only for the exact revision and dimensions it was reviewed on. */
export function hunterPieceHasMaterialMaskV3(asset: HunterPieceViewAssetV3): boolean {
  const mask = asset.zoneMask;
  return !!mask && asset.kind === "isolated-piece" && mask.schema === "rgb-material-zones-v1" &&
    mask.review === "art-reviewed" && validRaster(mask) && mask.width === asset.width && mask.height === asset.height &&
    mask.targetAssetSha256 === asset.sha256 && mask.targetAssetVersion === asset.version &&
    mask.channels?.red === "primary" && mask.channels.green === "secondary" &&
    mask.channels.blue === "accent" && mask.channels.black === "fixed";
}

export interface HunterRegistryIssueV3 { readonly assetId: string; readonly code: string }

function assetIssues(asset: HunterPieceViewAssetV3, piece: HunterPieceManifestV3 | undefined): HunterRegistryIssueV3[] {
  const issues: HunterRegistryIssueV3[] = [];
  const add = (code: string) => issues.push({ assetId: asset.assetId, code });
  if (!asset.assetId || asset.assetId === asset.pieceId) add("asset-id-not-distinct");
  if (asset.kind !== "isolated-piece") add("not-an-isolated-piece");
  if (!asset.version || !validRaster(asset) || !validBody(asset.body)) add("invalid-raster-registration");
  if (!asset.offset || !Number.isInteger(asset.offset.x) || !Number.isInteger(asset.offset.y) || asset.offset.x < 0 || asset.offset.y < 0 ||
    asset.offset.x + asset.width > asset.body.width || asset.offset.y + asset.height > asset.body.height) add("invalid-canvas-offset");
  if (!["left", "right", "center", "bilateral", "unspecified"].includes(asset.anatomicalSide)) add("invalid-anatomical-side");
  if (!HUNTER_APPEARANCE_VIEWS_V3.includes(asset.view) || !PIECE_LAYERS_V187.includes(asset.layer) ||
    !PIECE_STATUS_V187.includes(asset.status) || !Number.isInteger(asset.frame) || asset.frame < 0 || !asset.pose || !asset.state) add("invalid-view-key");
  if (!piece || piece.slot !== asset.slot) add("unknown-piece-or-slot");
  if (piece?.asymmetric && (piece.mirrorable || asset.mirroredFromAssetId)) add("mirrored-asymmetric-piece");
  if (piece && !piece.compatibleMorphs?.includes(asset.morphId)) add("morph-not-declared");
  const entry = piece?.views[asset.view];
  if (piece && (!entry || !entry.poses.includes(asset.pose) || !entry.layers.includes(asset.layer))) add("view-not-declared");
  if (asset.zoneMask && (!entry?.hasZoneMask || !hunterPieceHasMaterialMaskV3(asset))) add("invalid-material-zone-mask");
  return issues;
}

/** Authoring validation; no image files are fabricated and no IDs are rewritten. */
export function validateHunterAppearanceRegistryV3(registry: HunterAppearanceRegistryV3): HunterRegistryIssueV3[] {
  const issues: HunterRegistryIssueV3[] = [];
  const assetIds = new Set<string>();
  const pieceIds = new Set<string>();
  for (const piece of registry.pieces) {
    if (pieceIds.has(piece.pieceId)) issues.push({ assetId: piece.pieceId, code: "duplicate-piece-id" });
    pieceIds.add(piece.pieceId);
    const legacyViews = Object.fromEntries(Object.entries(piece.views).filter(([view]) =>
      (HUNTER_VIEWS_V187 as readonly string[]).includes(view)));
    for (const issue of validatePieceManifestV187({ ...piece, views: legacyViews })) {
      issues.push({ assetId: piece.pieceId, code: issue.code });
    }
  }
  for (const asset of registry.assets) {
    if (assetIds.has(asset.assetId)) issues.push({ assetId: asset.assetId, code: "duplicate-asset-id" });
    assetIds.add(asset.assetId);
    const piece = registry.pieces.find(item => item.pieceId === asset.pieceId);
    issues.push(...assetIssues(asset, piece));
    if (piece?.asymmetric && (asset.view === "SR" || asset.view === "SL") && registry.assets.some(other =>
      other !== asset && other.pieceId === asset.pieceId && other.slot === asset.slot && other.pose === asset.pose &&
      other.state === asset.state && other.frame === asset.frame && other.layer === asset.layer && other.morphId === asset.morphId &&
      other.view === (asset.view === "SR" ? "SL" : "SR") && other.sha256 === asset.sha256)) {
      issues.push({ assetId: asset.assetId, code: "identical-asymmetric-profiles" });
    }
  }
  return issues;
}

/** Strict lookup: unavailable equipment stays selected but produces no pretend fallback. */
export function resolveHunterPieceViewV3(
  registry: HunterAppearanceRegistryV3, request: HunterPieceViewRequestV3,
): HunterPieceViewResolutionV3 {
  const fail = (status: HunterViewReadinessV3, reason: string, candidate: HunterPieceViewAssetV3 | null = null): HunterPieceViewResolutionV3 =>
    ({ request, status, reason, asset: null, candidate, tintable: false });
  const pieces = registry.pieces.filter(piece => piece.pieceId === request.pieceId);
  if (!pieces.length) return fail("missing", "piece-not-registered");
  if (pieces.length !== 1 || pieces[0].slot !== request.slot) return fail("incompatible", "piece-slot-conflict");
  const piece = pieces[0];
  if (!piece.compatibleMorphs?.includes(request.morphId)) return fail("incompatible", "morph-not-declared");
  const candidates = registry.assets.filter(asset => asset.pieceId === request.pieceId && asset.slot === request.slot &&
    asset.view === request.view && asset.pose === request.pose && asset.state === request.state &&
    asset.frame === request.frame && asset.layer === request.layer);
  if (!candidates.length) return fail("missing", "view-pose-state-frame-not-produced");
  const matches = candidates.filter(asset => asset.morphId === request.morphId &&
    asset.anatomicalSide === request.anatomicalSide && sameBody(asset.body, request.body));
  if (!matches.length) return fail("incompatible", "body-morph-or-anatomical-side-mismatch");
  if (matches.length !== 1) return fail("incompatible", "ambiguous-asset-registration");
  const asset = matches[0];
  const issues = validateHunterAppearanceRegistryV3(registry).filter(issue =>
    issue.assetId === asset.assetId || issue.assetId === piece.pieceId);
  if (issues.length) return fail("incompatible", issues[0].code, asset);
  const entry = piece.views[request.view];
  if (asset.status !== "art-reviewed" || entry?.status !== "art-reviewed") return fail("unreviewed", "art-review-required", asset);
  const tintable = hunterPieceHasMaterialMaskV3(asset);
  if (request.tintRequested && !tintable) return fail("incompatible", "authored-material-zone-mask-required", asset);
  return { request, status: "ready", reason: "exact-reviewed-registration", asset, candidate: asset, tintable };
}

export interface HunterAppearanceViewPlanV3 {
  readonly view: HunterAppearanceViewV3;
  readonly choices: HunterAppearanceChoicesV3;
  readonly pieces: readonly HunterPieceViewResolutionV3[];
}

/** All views retain the same logical choices, colors, identity and visual signature. */
export function resolveHunterAppearanceViewV3({ choices, view, pieces, registry }: {
  readonly choices: HunterAppearanceChoicesV3;
  readonly view: HunterAppearanceViewV3;
  readonly pieces: readonly Omit<HunterPieceViewRequestV3, "view">[];
  readonly registry: HunterAppearanceRegistryV3;
}): HunterAppearanceViewPlanV3 {
  return { view, choices, pieces: pieces.map(piece => resolveHunterPieceViewV3(registry, { ...piece, view })) };
}

export interface JungleHunterMasterStudyV3 extends HunterRasterV3 {
  readonly assetId: string;
  readonly sourceAssetId: string;
  readonly designId: typeof ALIEN_BASE_HUNTER_IDS_V1["jungle-hunter"];
  readonly sourceVersion: "independent-v2-20261211" | "independent-v3-20261211";
  readonly kind: "flattened-study";
  readonly view: HunterAppearanceViewV3;
  readonly state: string;
  readonly label: string;
  readonly notes: string;
  readonly status: "unreviewed";
  readonly tintable: false;
  readonly visualCertified1to1: false;
  readonly independentMaster: true;
  readonly resampled: false;
  readonly bodyRegistration: null;
}

/** Source manifests V2/V3: original bytes/dimensions, no detachable claim. */
const master = (
  sourceAssetId: string, view: HunterAppearanceViewV3, state: string, label: string,
  file: string, width: number, height: number, sha256: string, notes: string,
  sourceVersion: JungleHunterMasterStudyV3["sourceVersion"] = "independent-v2-20261211",
): JungleHunterMasterStudyV3 => Object.freeze({
  assetId: `jh87.master.${sourceAssetId}`, sourceAssetId,
  designId: ALIEN_BASE_HUNTER_IDS_V1["jungle-hunter"], sourceVersion,
  kind: "flattened-study", view, state, label, src: `/game/assets/jh87-standard-v3/${file}`,
  width, height, sha256, notes, status: "unreviewed", tintable: false, visualCertified1to1: false,
  independentMaster: true, resampled: false, bodyRegistration: null,
});

export const JUNGLE_HUNTER_MASTERS_V3: readonly JungleHunterMasterStudyV3[] = Object.freeze([
  master("v3_img_CU_FACE_v003", "CU-FACE", "unmasked_neutral_v003", "Gros plan visage démasqué — candidat V003", "masters/JH87_CU_FACE_unmasked_neutral_v003_candidate.png", 1254, 1254, "af9809868c93ba272f9c4c010487691d642d8c529c5665a1c5cf9aa449d12493", "Nouveau candidat individuel V3 ; anatomie, proportions et fidélité au Jungle Hunter à revoir. Aucun corps d'alignement, masque matériel ou calque détachable validé.", "independent-v3-20261211"),
  master("v2_img_F_r4", "F", "equipped_blades_extended_v04", "Face V04 — casque révisé", "masters/JH87_F_equipped_blades_extended_v04.png", 1024, 1536, "ddd4c75dba679a54567b7d79379a5c265fe8a5105177e1375639d38f1a2a6db8", "Continuité du biomask améliorée à partir du portrait P34. Plaques encore trop régulières ; nombre/forme des émetteurs et fidélité globale restent à vérifier. Version distincte du F V02 des tests de lames."),
  master("v2_img_F_r2", "F", "equipped_blades_extended_v02", "Face V02 — source du pilote de lames", "masters/JH87_F_equipped_blades_extended_v02.png", 1024, 1536, "e484ae9fa4f1d90fa617481f821108be4ffac549f767eefa908b356b44a22e60", "Masque et empilement des plaques trop interprétés ; triade peu lisible. Latéralité générale de face cohérente."),
  master("v2_img_B", "B", "equipped_blades_side_error", "Dos — candidat à corriger", "masters/JH87_B_equipped_blades_side_error.png", 1024, 1536, "078a298a88845a9af9942f7116d6dc2781aa953f938859b11e2068e22d9a5102", "Lames placées sur le bras gauche au lieu du droit ; orientation du canon vers l’arrière à corriger. Aucune correction par miroir global."),
  master("v2_img_FPS", "FPS-PLAYER", "neutral_panel_visible", "FPS joueur — panneau visible", "masters/JH87_FPS_PLAYER_neutral_panel_visible_master.png", 1672, 941, "9dde67936b413bd8bc93b34a0bf052ebd3f236f6f6e209811804fc8b751cad88", "Perspective des mains exploitable pour revue ; commandes visibles, état différent d’un couvercle fermé. Anatomie et boîtiers non certifiés1:1."),
  master("v2_img_SL", "SL", "neutral_panel_visible", "Profil gauche", "masters/JH87_SL_neutral_panel_visible.png", 1024, 1536, "998c77910b491e95f96a9a3cb53b89188dcd6df5a294e329315af582e79ad247", "Profil gauche distinct ; canon et ordinateur côté proche cohérents. Masque/plaques hérités de F, panneau visible et triade à corriger."),
  master("v2_img_SR_r2", "SR", "neutral_retracted", "Profil droit", "masters/JH87_SR_neutral_retracted.png", 1024, 1536, "0be7243c828c8e95b57dbf7898ee95949513c97fb13688521349c2d70ddfbf2f", "Profil droit redessiné séparément ; canon lointain occulté. Géométrie du bracelet droit, masque et plaques à confronter aux références."),
  master("v2_img_T25_r2", "T25", "neutral_high_view", "Plongée 2.5D", "masters/JH87_T25_neutral_high_view.png", 1024, 1536, "811e292c1df5054ed63d6c683f3dd3c4131dc4b433833cfbf3777b1ab37c8497", "Plongée présente ; élévation exacte de caméra non mesurée. Masque/plaques et état de l’ordinateur à corriger avant export."),
  master("v2_img_P34", "P34", "masked_portrait", "Portrait trois-quarts masqué", "masters/JH87_P34_masked_portrait.png", 1122, 1402, "46c3beb5afaf6317592b7a16a75588628a318fd924f4cba6ded0e6bce194e932", "Forme du masque plus proche des photographies d’atelier. L’émetteur montre quatre ouvertures au lieu d’une triade ; harmonisation avec corps à faire."),
  master("v2_img_CU_BACK", "CU-BACK", "backpack_detail", "Gros plan du dos et du support", "masters/JH87_CU_BACK_backpack_detail.png", 1254, 1254, "9b2449d8b83d2fc397f654bd41a72895727925c0bd8bc935cf92a4669e730f0e", "Arrière du canon et support lisibles. Géométrie du pack et plaques encore interprétées ; cadrage/dreads proches des limites, source non certifiée."),
  master("agent_CU_ARM", "CU-ARM", "left_computer_closed", "Gros plan bras gauche — ordinateur fermé", "masters/JH87_CU_ARM_left_computer_closed.png", 1254, 1254, "04df5f99a584736e5b16af9d65409be264623f1069d6a0b7416a242750c996b1", "Quatre doigts/griffes apparents ; anatomie à vérifier/corriger. Ensemble bras + boîtier, aucun calque de boîtier isolé."),
  master("agent_F34L", "F34L", "neutral_retracted", "Trois-quarts avant gauche", "masters/JH87_F34L_neutral_retracted.png", 1024, 1536, "9ded555fb529e71c40850c0dea17fcc62cde736424cbd07dd71400c2773ad271", "Tête et torse tournés, mais bassin/jambes trop frontaux. Angle45° non validé, états des bracelets à corriger."),
  master("v2_img_T_r3", "T", "zenithal_v03", "Dessus zénithal V03", "masters/JH87_T_zenithal_v03.png", 1254, 1254, "a56523959821b3490462466f28e28a8848e597c4614428617ee29fd33cfebf8f", "Projection zénithale nettement corrigée, face et torse occultés. Canon semblant pointer vers l’arrière à corriger ; forme du masque/plaques non certifiée."),
]);

/** The newest face candidate is listed first; missing views remain null. */
export function jungleHunterMasterForViewV3(view: HunterAppearanceViewV3): JungleHunterMasterStudyV3 | null {
  return JUNGLE_HUNTER_MASTERS_V3.find(asset => asset.view === view) ?? null;
}

/** Useful to callers that still take a V187 view; FPS contexts are explicit. */
export function isHunterCanonicalViewV187(view: HunterAppearanceViewV3): view is HunterViewV187 {
  return (HUNTER_VIEWS_V187 as readonly string[]).includes(view);
}
