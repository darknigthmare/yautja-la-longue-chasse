import { huntSupportSpriteV1, type HuntSupportSpriteV1 } from "./huntSupportArtV1";

export interface HuntHoundIdentityV1 {
  readonly catalogueId: string;
  readonly name: string;
  readonly sourceWork: string;
  readonly assetPrefix: string;
  readonly description: string;
  readonly catalogueAction: "add" | "preserve-existing";
  readonly sourceUrls: readonly string[];
  readonly fidelity: "generated-unvalidated";
}
/** Identity metadata only. Pixel dimensions and bounds come exclusively from
 * the delivered bitmap manifest; planned art cannot unlock an invisible hound. */
export const HUNT_HOUND_IDENTITIES_V1: readonly HuntHoundIdentityV1[] = Object.freeze([
  Object.freeze({ catalogueId: "tracker-hound-2010", name: "Tracker — molosse 2010", sourceWork: "Predators (2010)",
    assetPrefix: "tracker-hound-2010",
    description: "Molosse de chasse du Tracker dans Predators (2010), aux longues pointes dorsales et à la gueule dentée. Pisteur recruté au chenil ; sprites générés depuis des références licenciées, fidélité artistique à valider.",
    catalogueAction: "add", sourceUrls: Object.freeze(["https://www.sideshow.com/collectibles/predator-tracker-hot-toys-901303"]),
    fidelity: "generated-unvalidated" }),
  Object.freeze({ catalogueId: "user-preddog-2018", name: "Chien yautja — The Predator (2018)", sourceWork: "The Predator (2018)",
    assetPrefix: "assassin-hound-2018",
    description: "Identité de compagnon 2018 déjà possédée dans le catalogue V56. Les nouvelles poses de chasse utilisent la même identité et conservent son historique, son lien et son état de santé.",
    catalogueAction: "preserve-existing", sourceUrls: Object.freeze([]), fidelity: "generated-unvalidated" }),
]);

export function huntHoundIdentityV1(catalogueId: string | null | undefined): HuntHoundIdentityV1 | null {
  return HUNT_HOUND_IDENTITIES_V1.find(identity => identity.catalogueId === catalogueId) ?? null;
}

export interface HuntHoundCatalogueAdditionV1 {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly imagePath: string;
  readonly facing: "left" | "right";
  readonly width: number;
  readonly height: number;
  readonly alphaBounds: readonly [number, number, number, number];
}
function deliveredIdle(identity: HuntHoundIdentityV1): HuntSupportSpriteV1 | null {
  const asset = huntSupportSpriteV1(`${identity.assetPrefix}-idle-right`);
  if (!asset || asset.src !== `/assets/hunt-support-v1/${identity.assetPrefix}-idle-right.png` ||
    !/^[a-f0-9]{64}$/.test(asset.sha256) || !Number.isInteger(asset.width) || !Number.isInteger(asset.height) ||
    asset.width <= 0 || asset.height <= 0 || asset.nativeFacing !== "right") return null;
  const b = asset.bounds;
  if (![b.x, b.y, b.width, b.height].every(Number.isFinite) || b.x < 0 || b.y < 0 || b.width <= 0 || b.height <= 0 ||
    b.x + b.width > asset.width || b.y + b.height > asset.height) return null;
  return asset;
}

/** Additions only: the existing 2018 row is never duplicated or overwritten. */
export function huntHoundCatalogueAdditionsV1(): readonly HuntHoundCatalogueAdditionV1[] {
  return HUNT_HOUND_IDENTITIES_V1.filter(identity => identity.catalogueAction === "add").flatMap(identity => {
    const asset = deliveredIdle(identity);
    if (!asset) return [];
    const b = asset.bounds;
    return [Object.freeze({ id: identity.catalogueId, name: identity.name, description: identity.description,
      imagePath: asset.src, facing: "right" as const, width: asset.width, height: asset.height,
      alphaBounds: Object.freeze([b.x, b.y, b.x + b.width, b.y + b.height]) as readonly [number, number, number, number] })];
  });
}
