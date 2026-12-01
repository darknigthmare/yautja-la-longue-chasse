/**
 * V187 — vues canoniques du chasseur, ordre des calques et contrat
 * d'interchangeabilité des pièces. Module pur (pas de React/Canvas/DOM).
 * Voir docs/customisation-yautja-v187-vues-interchangeabilite.md.
 *
 * Aucun asset n'est déclaré ici : le registre ne fait que décrire ce qu'une
 * pièce DOIT fournir et décider, à l'exécution, si une vue est affichable.
 */

export const HUNTER_VIEWS_V187 = [
  "SR", "SL", "F", "B", "F34R", "F34L", "B34R", "B34L",
  "T", "T25", "PF", "P34", "CU-FACE", "CU-ARM", "CU-BACK",
] as const;
export type HunterViewV187 = (typeof HUNTER_VIEWS_V187)[number];

/** Colonnes de la matrice familles × vues (doc §5). */
export const VIEW_GROUPS_V187 = {
  side: ["SR", "SL"],
  front: ["F"],
  back: ["B"],
  threeQuarter: ["F34R", "F34L", "B34R", "B34L"],
  top: ["T"],
  top25: ["T25"],
  portrait: ["PF", "P34"],
} as const satisfies Record<string, readonly HunterViewV187[]>;
export type ViewGroupV187 = keyof typeof VIEW_GROUPS_V187;

export interface ViewCanvasV187 { readonly width: number; readonly height: number; readonly anchor: "feet" | "pelvis" | "sternum" }

/** Toiles par vue. SR/SL = HUNTER_RIG_CANVAS (256×384, sol 366) inchangé. */
export const VIEW_CANVAS_V187: Readonly<Record<HunterViewV187, ViewCanvasV187>> = Object.freeze({
  SR: { width: 256, height: 384, anchor: "feet" }, SL: { width: 256, height: 384, anchor: "feet" },
  F: { width: 256, height: 384, anchor: "feet" }, B: { width: 256, height: 384, anchor: "feet" },
  F34R: { width: 256, height: 384, anchor: "feet" }, F34L: { width: 256, height: 384, anchor: "feet" },
  B34R: { width: 256, height: 384, anchor: "feet" }, B34L: { width: 256, height: 384, anchor: "feet" },
  T: { width: 128, height: 128, anchor: "pelvis" }, T25: { width: 192, height: 256, anchor: "feet" },
  PF: { width: 512, height: 640, anchor: "sternum" }, P34: { width: 512, height: 640, anchor: "sternum" },
  "CU-FACE": { width: 512, height: 512, anchor: "sternum" },
  "CU-ARM": { width: 512, height: 512, anchor: "sternum" },
  "CU-BACK": { width: 512, height: 512, anchor: "sternum" },
});

export const PIECE_LAYERS_V187 = ["far", "base", "near", "fx", "shadow"] as const;
export type PieceLayerV187 = (typeof PIECE_LAYERS_V187)[number];

export const COLOR_ZONES_V187 = ["primary", "secondary", "accent", "emissive"] as const;
export type ColorZoneV187 = (typeof COLOR_ZONES_V187)[number];

/** Ordre fixe de composition des surfaces (doc §3.4). */
export const SURFACE_ORDER_V187 = ["material", "pigment", "decals", "wear", "emissive"] as const;

export const PIECE_STATUS_V187 = ["planned", "generated", "integrated", "tech-tested", "art-reviewed"] as const;
export type PieceStatusV187 = (typeof PIECE_STATUS_V187)[number];

/** Ordre des calques (fond → avant) par vue de référence (doc §4). */
export const LAYER_ORDER_V187 = Object.freeze({
  side: ["shadow", "cape.far", "caster.far", "dreads.far", "arm.far", "leg.far", "backpack", "back-armor",
    "body", "pelvis", "torso", "trophies.torso", "head", "dreads.near", "biomask", "lenses", "leg.near",
    "arm.near", "shoulder.near", "caster", "cape.near", "fx"],
  front: ["shadow", "cape", "backpack", "dreads.back", "body", "pelvis.back", "legs", "pelvis.front", "torso",
    "arms", "shoulders", "trophies", "head", "dreads.front", "biomask", "lenses", "caster", "fx"],
  back: ["shadow", "arms", "legs", "body.back", "fishnet.back", "pelvis.back", "back-armor", "harness",
    "backpack", "shoulders", "caster", "dreads", "biomask.back", "cape", "fx"],
  top: ["shadow", "feet", "legs", "pelvis", "torso", "arms", "shoulders", "backpack", "caster", "dreads", "head"],
} as const);

export function layerOrderForViewV187(view: HunterViewV187): readonly string[] {
  if (view === "SR" || view === "SL") return LAYER_ORDER_V187.side;
  if (view === "B" || view === "B34R" || view === "B34L" || view === "CU-BACK") return LAYER_ORDER_V187.back;
  if (view === "T") return LAYER_ORDER_V187.top;
  return LAYER_ORDER_V187.front; // F, F34*, T25 (sens de marche avant), portraits, CU-FACE, CU-ARM
}

/** O = obligatoire, R = recommandé, - = non requis ; A = dessins G/D distincts. */
export type ViewRequirementV187 = "O" | "R" | "-";
export interface FamilyViewsV187 {
  readonly familyId: string;
  readonly label: string;
  readonly asymmetric: boolean;
  readonly views: Readonly<Record<ViewGroupV187, ViewRequirementV187>>;
  readonly closeUp?: { readonly view: HunterViewV187; readonly req: ViewRequirementV187 };
  readonly zones: readonly string[];
}

const f = (familyId: string, label: string, asymmetric: boolean, req: string,
  zones: string[], closeUp?: [HunterViewV187, ViewRequirementV187]): FamilyViewsV187 => {
  if (!/^[OR-]{7}$/.test(req)) throw new Error(`matrice V187 invalide pour ${familyId}: ${req}`);
  const [side, front, back, threeQuarter, top, top25, portrait] = req.split("") as ViewRequirementV187[];
  return Object.freeze({ familyId, label, asymmetric, zones,
    views: Object.freeze({ side, front, back, threeQuarter, top, top25, portrait }),
    closeUp: closeUp ? { view: closeUp[0], req: closeUp[1] } : undefined });
};

/** Les 26 familles de l'audit V177 (PHG_COSMETIC_GAPS_V177) × groupes de vues. */
export const FAMILY_VIEWS_V187: readonly FamilyViewsV187[] = Object.freeze([
  f("body", "Corpulence / silhouette", false, "OOOOOOO", ["skin"]),
  f("face", "Tête sans masque / mandibules / yeux", false, "OOOORRO", ["skin", "scars", "eyes"], ["CU-FACE", "O"]),
  f("skin", "Peau, tons et motifs", false, "OOOORRO", ["skin", "skin-pattern"], ["CU-FACE", "R"]),
  f("dreads", "Predlocks, longueurs et volumes", false, "OOOOOOO", ["dreads"]),
  f("dread-ornaments", "Anneaux, os, gaines, tresses par mèche", false, "OROR--O", ["primary", "accent"], ["CU-BACK", "R"]),
  f("biomask", "Biomask : formes et visière", false, "OOOOOOO", ["mask-tint", "emissive"], ["CU-FACE", "O"]),
  f("mask-surface", "Mask shaders, warpaints et scars", false, "OORO--O", ["mask-surface"], ["CU-FACE", "O"]),
  f("mask-lenses", "Verres, laser et détérioration du biomask", false, "OO-O-RO", ["lenses", "laser"], ["CU-FACE", "O"]),
  f("plastron", "Plastron / thorax / sangles", false, "OOOOOOO", ["primary", "secondary", "accent"]),
  f("epaules", "Épaulettes gauche et droite", true, "OOOOOOO", ["primary", "secondary", "accent"], ["CU-BACK", "R"]),
  f("dos", "Dorsale / backpack", false, "OROOOO-", ["primary", "secondary", "accent"], ["CU-BACK", "O"]),
  f("plasmacaster", "Plasmacaster / joug / bras", true, "OOOOOOR", ["caster", "emissive"], ["CU-BACK", "O"]),
  f("gauntlet", "Gauntlet : boîtier, capot, afficheur", true, "OOOORR-", ["primary", "accent", "display"], ["CU-ARM", "O"]),
  f("medicomp", "Medicomp / kit médical", false, "OR-R---", ["primary", "accent"], ["CU-ARM", "O"]),
  f("wristblades", "Wristblades / logement / lames", true, "OORORR-", ["primary", "accent"], ["CU-ARM", "O"]),
  f("shock-gauntlet", "Shock Gauntlet Jotun", true, "OOOORR-", ["primary", "emissive"], ["CU-ARM", "O"]),
  f("protheses", "Prothèses cybernétiques", true, "OOOOOOR", ["primary", "secondary", "emissive"], ["CU-ARM", "O"]),
  f("brassards", "Brassards des deux bras", true, "OOOORR-", ["primary", "secondary", "accent"], ["CU-ARM", "R"]),
  f("pagne", "Pagne avant / arrière", false, "OOOORO-", ["primary", "secondary"]),
  f("tabard", "Tabard, ceinture, suspentes", false, "OOOORO-", ["primary", "secondary", "accent"]),
  f("cuissard", "Cuissards gauche / droite", true, "OOOO-R-", ["primary", "secondary", "accent"]),
  f("genou", "Genouillères gauche / droite", true, "OOOO-R-", ["primary", "secondary", "accent"]),
  f("jambieres", "Jambières, tibias, bottes", true, "OOOORO-", ["primary", "secondary", "accent"]),
  f("filet", "Filet corporel", false, "OOOO-RO", ["fishnet"]),
  f("trophees", "Trophées et décorations portées", false, "OOOORRO", ["bone", "accent"], ["CU-BACK", "R"]),
  f("cape", "Cape et tissus dorsaux", false, "OOOOOOR", ["primary", "secondary"]),
]);

export function familyViewsV187(familyId: string): FamilyViewsV187 | undefined {
  return FAMILY_VIEWS_V187.find(item => item.familyId === familyId);
}

/** Vues individuelles obligatoires pour une famille (groupes O + gros plan O). */
export function requiredViewsForFamilyV187(familyId: string): HunterViewV187[] {
  const fam = familyViewsV187(familyId);
  if (!fam) return [];
  const out: HunterViewV187[] = [];
  for (const [group, req] of Object.entries(fam.views) as [ViewGroupV187, ViewRequirementV187][]) {
    if (req === "O") out.push(...VIEW_GROUPS_V187[group]);
  }
  if (fam.closeUp?.req === "O") out.push(fam.closeUp.view);
  return out;
}

// ---------------------------------------------------------------- manifeste

export interface PieceViewEntryV187 {
  readonly poses: readonly string[];
  readonly layers: readonly PieceLayerV187[];
  readonly status: PieceStatusV187;
  readonly hasZoneMask?: boolean;
  /** Empreinte du calque base, pour détecter un faux SL miroir de SR. */
  readonly baseHash?: string;
  readonly mirroredFrom?: HunterViewV187;
}

export interface PieceManifestV187 {
  readonly pieceId: string;
  readonly slot: string;
  readonly familyId: string;
  readonly asymmetric: boolean;
  readonly mirrorable: boolean;
  readonly compatibleMorphs?: readonly string[];
  readonly views: Partial<Record<HunterViewV187, PieceViewEntryV187>>;
  readonly zones: readonly string[];
  readonly visualCertified1to1: boolean;
}

const rank = (s: PieceStatusV187) => PIECE_STATUS_V187.indexOf(s);

/** Une vue est affichable seulement si ses calques sont au moins tech-tested. */
export function isViewRenderableV187(piece: PieceManifestV187, view: HunterViewV187): boolean {
  const entry = piece.views[view];
  return !!entry && entry.layers.includes("base") && rank(entry.status) >= rank("tech-tested");
}

export interface ResolvedPieceV187 { readonly pieceId: string; readonly fallback: boolean; readonly reason?: string }

/**
 * Choisit la pièce réellement dessinée pour une vue : la pièce équipée si elle
 * est affichable, sinon la pièce par défaut de l'emplacement. Jamais de chemin
 * vers une image inexistante.
 */
export function resolvePieceForViewV187(equipped: PieceManifestV187 | undefined,
  fallbackPieceId: string, view: HunterViewV187): ResolvedPieceV187 {
  if (equipped && isViewRenderableV187(equipped, view)) return { pieceId: equipped.pieceId, fallback: false };
  return { pieceId: fallbackPieceId, fallback: true,
    reason: equipped ? `vue ${view} non disponible pour ${equipped.pieceId}` : "aucune pièce équipée" };
}

export function pieceAssetPathV187(piece: Pick<PieceManifestV187, "slot" | "pieceId">, view: HunterViewV187,
  pose: string, frame: number, layer: PieceLayerV187): string {
  return `/game/assets/v187/actors/yautja/hunter/${piece.slot}/${piece.pieceId}/${view}/${pose}_${String(frame).padStart(2, "0")}_${layer}.png`;
}

export interface ManifestIssueV187 { readonly pieceId: string; readonly code: string; readonly detail: string }

/** Contrôles de la bible V187 §8 : complétude, masque de zones, asymétrie, 1:1. */
export function validatePieceManifestV187(piece: PieceManifestV187): ManifestIssueV187[] {
  const issues: ManifestIssueV187[] = [];
  const add = (code: string, detail: string) => issues.push({ pieceId: piece.pieceId, code, detail });
  const fam = familyViewsV187(piece.familyId);
  if (!fam) { add("unknown-family", piece.familyId); return issues; }
  if (fam.asymmetric && !piece.asymmetric) add("asymmetry-required", `famille ${fam.familyId} exige des dessins G/D distincts`);
  if (piece.asymmetric && piece.mirrorable) add("mirror-forbidden", "une pièce asymétrique ne peut pas être mirrorable");
  const entries = Object.entries(piece.views) as [HunterViewV187, PieceViewEntryV187][];
  const reviewed = entries.some(([, e]) => e.status === "art-reviewed");
  if (reviewed) {
    for (const v of requiredViewsForFamilyV187(fam.familyId)) {
      if (!piece.views[v]) add("missing-required-view", v);
    }
  }
  for (const [view, e] of entries) {
    if (rank(e.status) >= rank("integrated") && !e.hasZoneMask) add("missing-zone-mask", view);
    if (!e.layers.includes("base")) add("missing-base-layer", view);
  }
  if (piece.asymmetric) {
    const sr = piece.views.SR, sl = piece.views.SL;
    if (sl?.mirroredFrom === "SR" || (sr?.baseHash && sl?.baseHash && sr.baseHash === sl.baseHash)) {
      add("mirrored-asymmetric", "SL ne peut pas être un miroir de SR");
    }
  }
  if (piece.visualCertified1to1 && !entries.every(([, e]) => e.status === "art-reviewed")) {
    add("premature-1to1", "certification 1:1 sans revue artistique de toutes les vues");
  }
  return issues;
}
