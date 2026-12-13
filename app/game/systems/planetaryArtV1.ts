import { GALAXY_V10_AUXILIARY_IDS, GALAXY_V10_PLANET_IDS } from '../galaxyVisuals';

/**
 * Atlas identities and source frames used by the orbital map and dossiers.
 * Derived from atlas-production-recovery-v2.json, 2026-12-10.
 * Explicit project-original identities only; historical portraits keep their paths.
 */
export interface PlanetaryBodyArtV1 {
  readonly bodyId: string;
  readonly atlasId: string;
  readonly src: string;
  readonly atlasWidth: number;
  readonly atlasHeight: number;
  readonly sourceRect: Readonly<{ x: number; y: number; width: number; height: number }>;
  readonly pivot: Readonly<{ x: number; y: number }>;
  /** Cell-local source units; transparent margins do not shrink the marker. */
  readonly viewport: Readonly<{ x: number; y: number; width: number; height: number }>;
  readonly discEllipse: PlanetaryArtEllipseV1 | null;
  readonly ringMask?: Readonly<{
    disc: PlanetaryArtEllipseV1;
    ring: PlanetaryArtEllipseV1 & { readonly rotationDegrees: number };
  }>;
  readonly shape: 'disc' | 'ringed';
  readonly origin: 'project-original';
  readonly productionStatus: 'integrated';
  readonly humanArtValidated: false;
}

/** All units are normalized within sourceRect. Masks are measured against the
 * actual opaque globe, not assumed from the full atlas cell. */
export interface PlanetaryArtEllipseV1 {
  readonly centerX: number;
  readonly centerY: number;
  readonly radiusX: number;
  readonly radiusY: number;
}

export const PLANETARY_ART_MANIFEST_V1 =
  '/game/planetary-v1/manifest-v1.json';

export const PLANETARY_PRESERVED_HISTORICAL_SURVEY_BODIES_V1: readonly string[] =
  Object.freeze([
  "planet-oseris-ii",
  "planet-nivalis-c",
  "planet-ferrum-6",
  "planet-naraka-theta",
  "planet-serekh-prime",
  "planet-thalassa-8",
  "planet-mycora-nox",
  "planet-acheron-tau",
  "planet-kaail-prime",
  "planet-kaail-rook",
  "planet-vardos-iii",
  "planet-carcer-7",
  "planet-umbra-terminus",
  "planet-noctis-4",
  "planet-aeris",
  "planet-fulmen"
]);

export const PLANETARY_PRESERVED_CAMPAIGN_BODIES_V1: readonly string[] =
  Object.freeze([
  "planet-oseris-iv",
  "planet-nivalis-k",
  "planet-cinder-12",
  "planet-naraka-delta",
  "planet-serekh-9",
  "planet-pelagos-m",
  "planet-mycora-v",
  "planet-acheron-sigma"
]);

const ENTRIES_V1: readonly PlanetaryBodyArtV1[] = [
  {"bodyId":"planet-oseris-vi","atlasId":"planetary-new-worlds-a-v1","src":"/game/planetary-v1/planetary-new-worlds-a-v1.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":0,"y":0,"width":443,"height":443},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":30,"y":33,"width":387,"height":388},"discEllipse":{"centerX":0.5033860045146726,"centerY":0.5112866817155757,"radiusX":0.3899548532731377,"radiusY":0.39108352144469527}},
  {"bodyId":"planet-nivalis-r","atlasId":"planetary-new-worlds-a-v1","src":"/game/planetary-v1/planetary-new-worlds-a-v1.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":443,"y":0,"width":444,"height":443},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":24,"y":33,"width":389,"height":391},"discEllipse":{"centerX":0.49099099099099097,"centerY":0.5146726862302483,"radiusX":0.39132882882882886,"radiusY":0.39446952595936796}},
  {"bodyId":"planet-cinder-ashen","atlasId":"planetary-new-worlds-a-v1","src":"/game/planetary-v1/planetary-new-worlds-a-v1.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":887,"y":0,"width":443,"height":443},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":21,"y":32,"width":392,"height":391},"discEllipse":{"centerX":0.4887133182844244,"centerY":0.5124153498871332,"radiusX":0.3955981941309255,"radiusY":0.39446952595936796}},
  {"bodyId":"planet-naraka-rho","atlasId":"planetary-new-worlds-a-v1","src":"/game/planetary-v1/planetary-new-worlds-a-v1.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":1330,"y":0,"width":444,"height":443},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":21,"y":31,"width":390,"height":392},"discEllipse":{"centerX":0.48536036036036034,"centerY":0.5112866817155757,"radiusX":0.39245495495495497,"radiusY":0.3955981941309255}},
  {"bodyId":"planet-serekh-kyre","atlasId":"planetary-new-worlds-a-v1","src":"/game/planetary-v1/planetary-new-worlds-a-v1.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":0,"y":443,"width":443,"height":444},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":30,"y":32,"width":388,"height":391},"discEllipse":{"centerX":0.5045146726862303,"centerY":0.5112612612612613,"radiusX":0.39108352144469527,"radiusY":0.3935810810810811}},
  {"bodyId":"planet-pelagos-n","atlasId":"planetary-new-worlds-a-v1","src":"/game/planetary-v1/planetary-new-worlds-a-v1.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":443,"y":443,"width":444,"height":444},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":22,"y":29,"width":396,"height":397},"discEllipse":{"centerX":0.49436936936936937,"centerY":0.5112612612612613,"radiusX":0.3969594594594595,"radiusY":0.3980855855855856}},
  {"bodyId":"planet-mycora-delta","atlasId":"planetary-new-worlds-a-v1","src":"/game/planetary-v1/planetary-new-worlds-a-v1.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":887,"y":443,"width":443,"height":444},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":19,"y":30,"width":398,"height":398},"discEllipse":{"centerX":0.4909706546275395,"centerY":0.5146396396396397,"radiusX":0.40011286681715574,"radiusY":0.3992117117117117}},
  {"bodyId":"planet-acheron-eta","atlasId":"planetary-new-worlds-a-v1","src":"/game/planetary-v1/planetary-new-worlds-a-v1.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":1330,"y":443,"width":444,"height":444},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":20,"y":30,"width":396,"height":398},"discEllipse":{"centerX":0.48986486486486486,"centerY":0.5146396396396397,"radiusX":0.3969594594594595,"radiusY":0.3992117117117117}},
  {"bodyId":"planet-kaail-mora","atlasId":"planetary-new-worlds-b-v1","src":"/game/planetary-v1/planetary-new-worlds-b-v1.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":0,"y":0,"width":443,"height":443},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":21,"y":27,"width":406,"height":410},"discEllipse":{"centerX":0.5045146726862303,"centerY":0.5225733634311512,"radiusX":0.40914221218961627,"radiusY":0.4136568848758465}},
  {"bodyId":"planet-vardos-vii","atlasId":"planetary-new-worlds-b-v1","src":"/game/planetary-v1/planetary-new-worlds-b-v1.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":443,"y":0,"width":444,"height":443},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":17,"y":28,"width":410,"height":411},"discEllipse":{"centerX":0.4988738738738739,"centerY":0.5259593679458239,"radiusX":0.4127252252252252,"radiusY":0.41478555304740405}},
  {"bodyId":"planet-umbra-vesper","atlasId":"planetary-new-worlds-b-v1","src":"/game/planetary-v1/planetary-new-worlds-b-v1.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":887,"y":0,"width":443,"height":443},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":15,"y":27,"width":409,"height":412},"discEllipse":{"centerX":0.49435665914221216,"centerY":0.5248306997742663,"radiusX":0.41252821670428896,"radiusY":0.4159142212189616}},
  {"bodyId":"planet-tempest-ravel","atlasId":"planetary-new-worlds-b-v1","src":"/game/planetary-v1/planetary-new-worlds-b-v1.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":1330,"y":0,"width":444,"height":443},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":14,"y":27,"width":410,"height":413},"discEllipse":{"centerX":0.49211711711711714,"centerY":0.5259593679458239,"radiusX":0.4127252252252252,"radiusY":0.4170428893905192}},
  {"bodyId":"planet-eryndor-ii","atlasId":"planetary-new-worlds-b-v1","src":"/game/planetary-v1/planetary-new-worlds-b-v1.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":0,"y":443,"width":443,"height":444},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":16,"y":22,"width":414,"height":418},"discEllipse":{"centerX":0.5022573363431151,"centerY":0.5191441441441441,"radiusX":0.4159142212189616,"radiusY":0.419481981981982}},
  {"bodyId":"planet-sequoia-vi","atlasId":"planetary-new-worlds-b-v1","src":"/game/planetary-v1/planetary-new-worlds-b-v1.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":443,"y":443,"width":444,"height":444},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":16,"y":22,"width":415,"height":418},"discEllipse":{"centerX":0.5022522522522522,"centerY":0.5191441441441441,"radiusX":0.4161036036036036,"radiusY":0.419481981981982}},
  {"bodyId":"planet-khar-sul-vesh","atlasId":"planetary-new-worlds-b-v1","src":"/game/planetary-v1/planetary-new-worlds-b-v1.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":887,"y":443,"width":443,"height":444},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":15,"y":23,"width":413,"height":416},"discEllipse":{"centerX":0.49887133182844245,"centerY":0.5191441441441441,"radiusX":0.41478555304740405,"radiusY":0.4172297297297297}},
  {"bodyId":"planet-aruun-sere","atlasId":"planetary-new-worlds-b-v1","src":"/game/planetary-v1/planetary-new-worlds-b-v1.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":1330,"y":443,"width":444,"height":444},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":13,"y":23,"width":411,"height":416},"discEllipse":{"centerX":0.49099099099099097,"centerY":0.5191441441441441,"radiusX":0.4115990990990991,"radiusY":0.4172297297297297}},
  {"bodyId":"planet-velsith-iv","atlasId":"planetary-new-worlds-c-v1","src":"/game/planetary-v1/planetary-new-worlds-c-v1.png","atlasWidth":1254,"atlasHeight":1254,"sourceRect":{"x":0,"y":0,"width":627,"height":627},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":45,"y":43,"width":555,"height":560},"discEllipse":{"centerX":0.5135566188197768,"centerY":0.5143540669856459,"radiusX":0.3951355661881978,"radiusY":0.3991228070175439}},
  {"bodyId":"planet-velsith-rim","atlasId":"planetary-new-worlds-c-v1","src":"/game/planetary-v1/planetary-new-worlds-c-v1.png","atlasWidth":1254,"atlasHeight":1254,"sourceRect":{"x":627,"y":0,"width":627,"height":627},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":21,"y":43,"width":562,"height":561},"discEllipse":{"centerX":0.48086124401913877,"centerY":0.5151515151515151,"radiusX":0.4007177033492823,"radiusY":0.39992025518341306}},
  {"bodyId":"planet-thren-ii","atlasId":"planetary-new-worlds-c-v1","src":"/game/planetary-v1/planetary-new-worlds-c-v1.png","atlasWidth":1254,"atlasHeight":1254,"sourceRect":{"x":0,"y":627,"width":627,"height":627},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":44,"y":25,"width":559,"height":567},"discEllipse":{"centerX":0.5151515151515151,"centerY":0.49122807017543857,"radiusX":0.39832535885167464,"radiusY":0.4047049441786284}},
  {"bodyId":"planet-thren-vaal","atlasId":"planetary-new-worlds-c-v1","src":"/game/planetary-v1/planetary-new-worlds-c-v1.png","atlasWidth":1254,"atlasHeight":1254,"sourceRect":{"x":627,"y":627,"width":627,"height":627},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":20,"y":25,"width":562,"height":567},"discEllipse":{"centerX":0.47926634768740034,"centerY":0.49122807017543857,"radiusX":0.4007177033492823,"radiusY":0.4047049441786284}},
  {"bodyId":"planet-eryndor-v","atlasId":"planetary-bodies-cleanup-v2","src":"/game/planetary-v1/planetary-bodies-atlas-cleanup-v2.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":0,"y":0,"width":443,"height":443},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":71,"y":72,"width":304,"height":310},"discEllipse":{"centerX":0.5022573363431151,"centerY":0.5112866817155757,"radiusX":0.30530474040632055,"radiusY":0.31207674943566593}},
  {"bodyId":"planet-sequoia-ix","atlasId":"planetary-bodies-cleanup-v2","src":"/game/planetary-v1/planetary-bodies-atlas-cleanup-v2.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":443,"y":0,"width":444,"height":443},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":70,"y":72,"width":305,"height":310},"discEllipse":{"centerX":0.5,"centerY":0.5112866817155757,"radiusX":0.30574324324324326,"radiusY":0.31207674943566593}},
  {"bodyId":"planet-khar-sul","atlasId":"planetary-bodies-cleanup-v2","src":"/game/planetary-v1/planetary-bodies-atlas-cleanup-v2.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":887,"y":0,"width":443,"height":443},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":69,"y":72,"width":306,"height":310},"discEllipse":{"centerX":0.5,"centerY":0.5112866817155757,"radiusX":0.30756207674943564,"radiusY":0.31207674943566593}},
  {"bodyId":"planet-aruun-prime","atlasId":"planetary-bodies-cleanup-v2","src":"/game/planetary-v1/planetary-bodies-atlas-cleanup-v2.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":1330,"y":0,"width":444,"height":443},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":69,"y":72,"width":305,"height":310},"discEllipse":{"centerX":0.49774774774774777,"centerY":0.5112866817155757,"radiusX":0.30574324324324326,"radiusY":0.31207674943566593}},
  {"bodyId":"moon-aruun-vel","atlasId":"planetary-bodies-cleanup-v2","src":"/game/planetary-v1/planetary-bodies-atlas-cleanup-v2.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":887,"y":443,"width":443,"height":444},"pivot":{"x":0.5,"y":0.5},"shape":"disc","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":70,"y":75,"width":304,"height":307},"discEllipse":{"centerX":0.5,"centerY":0.5135135135135135,"radiusX":0.30530474040632055,"radiusY":0.3079954954954955}},
  {"bodyId":"giant-aruun-nacre","atlasId":"planetary-bodies-cleanup-v2","src":"/game/planetary-v1/planetary-bodies-atlas-cleanup-v2.png","atlasWidth":1774,"atlasHeight":887,"sourceRect":{"x":1330,"y":443,"width":444,"height":444},"pivot":{"x":0.5,"y":0.5},"shape":"ringed","origin":"project-original","productionStatus":"integrated","humanArtValidated":false,"viewport":{"x":46,"y":90,"width":341,"height":275},"discEllipse":null,"ringMask":{"disc":{"centerX":0.47184684684684686,"centerY":0.5067567567567568,"radiusX":0.2747747747747748,"radiusY":0.27927927927927926},"ring":{"centerX":0.48761261261261263,"centerY":0.5180180180180181,"radiusX":0.40540540540540543,"radiusY":0.07432432432432433,"rotationDegrees":-30.5}}}
];

const BODY_ART_V1 = new Map<string, PlanetaryBodyArtV1>();
for (const entry of ENTRIES_V1) {
  BODY_ART_V1.set(entry.bodyId, Object.freeze({
    ...entry,
    sourceRect: Object.freeze({ ...entry.sourceRect }),
    pivot: Object.freeze({ ...entry.pivot }),
    viewport: Object.freeze({ ...entry.viewport }),
    discEllipse: entry.discEllipse ? Object.freeze({ ...entry.discEllipse }) : null,
    ringMask: entry.ringMask ? Object.freeze({
      disc: Object.freeze({ ...entry.ringMask.disc }),
      ring: Object.freeze({ ...entry.ringMask.ring }),
    }) : undefined,
  }));
}

export const PLANETARY_ART_BODY_IDS_V1: readonly string[] =
  Object.freeze(Array.from(BODY_ART_V1.keys()));

/** No biome, name or color fallback can substitute another world's portrait. */
export function planetaryBodyArtV1(bodyId: unknown): PlanetaryBodyArtV1 | null {
  return typeof bodyId === 'string' ? BODY_ART_V1.get(bodyId) ?? null : null;
}

const HISTORICAL_ART_IDS_V1 = new Set<string>([...GALAXY_V10_PLANET_IDS, ...GALAXY_V10_AUXILIARY_IDS]);

/** A generic navigation symbol is never presented as another body's portrait. */
export function planetaryBodyVisualKindV1(bodyId: unknown): 'atlas-original' | 'historical-portrait' | 'schematic' {
  if (planetaryBodyArtV1(bodyId)) return 'atlas-original';
  return typeof bodyId === 'string' && HISTORICAL_ART_IDS_V1.has(bodyId) ? 'historical-portrait' : 'schematic';
}

/** Native disc mask. Ringed bodies have a separately measured disc/ring union.
 * Explicit null disables clipping; invalid overrides fall back to the full cell. */
export function planetaryArtEllipseV1(
  art: PlanetaryBodyArtV1,
  ellipse?: PlanetaryArtEllipseV1 | null,
): PlanetaryArtEllipseV1 | null {
  if (art.shape === 'ringed') return null;
  if (ellipse === undefined) ellipse = art.discEllipse;
  if (!ellipse) return null;
  const { centerX, centerY, radiusX, radiusY } = ellipse;
  if (![centerX, centerY, radiusX, radiusY].every(Number.isFinite) ||
      radiusX <= 0 || radiusY <= 0 ||
      centerX - radiusX < 0 || centerX + radiusX > 1 ||
      centerY - radiusY < 0 || centerY + radiusY > 1) return null;
  return { centerX, centerY, radiusX, radiusY };
}
