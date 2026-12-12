import type { HuntTrophySpriteRegistrationV284 } from './huntTrophySpriteArtV284.ts';
import { HUNT_TROPHY_SPRITE_DATA_V285 } from './huntTrophySpriteDataV285.ts';
import { HUNT_TROPHY_SPRITE_DATA_V286 } from './huntTrophySpriteDataV286.ts';
import { HUNT_TROPHY_SPRITE_DATA_V287 } from './huntTrophySpriteDataV287.ts';
import { HUNT_TROPHY_SPRITE_OVERRIDES_V288 } from './huntTrophySpriteDataV288.ts';

const preparedStages = ['cleaned', 'treated', 'dried', 'mounted'] as const;

/** Eight original generated bases, measured without retouching their PNGs.
 * Prepared stages share one cleaned base per piece; these are adaptations of
 * project references, not source-cell cutouts or certified canon anatomy.
 * Heights follow the existing V282 procedural pieces at a 62-unit field size.
 * Provenance: production/hunt-feedback-v284/art/{raw,cleaned}-*.json. */
export const HUNT_TROPHY_SPRITE_BASES_V284: readonly HuntTrophySpriteRegistrationV284[] = Object.freeze([
  {
    id: 'raw-badblood-left-mandible', speciesId: 'bad-blood-duelist', partId: 'mandible', stages: ['raw'],
    imageSrc: '/game/assets/v284/hunt-trophy-art/raw-badblood-left-mandible.png',
    sha256: '2e02768c99bccee73dedae66709502837cb17ebc6fcfebb138b690d6c13e5a58',
    imageWidth: 1024, imageHeight: 1536, alphaBounds: {left:267,top:124,width:408,height:1155},
    pivot: {x:520,y:238}, tip: {x:400,y:1260}, referenceHeightAtSize62: 9.98293,
    artStatus: 'generated-review-draft',
  },
  {
    id: 'raw-xeno-drone-inner-jaw', speciesId: 'xeno-drone', partId: 'jaw', stages: ['raw'],
    imageSrc: '/game/assets/v284/hunt-trophy-art/raw-xeno-drone-inner-jaw.png',
    sha256: 'ac70a1cd88586663e4d69d4f782eb993fd605af333f7017dd573d056024c3c2c',
    imageWidth: 1024, imageHeight: 1536, alphaBounds: {left:339,top:134,width:376,height:1219},
    pivot: {x:496,y:300}, tip: {x:621,y:1260}, referenceHeightAtSize62: 12.727825,
    artStatus: 'generated-review-draft',
  },
  {
    id: 'raw-weyland-synth-optic', speciesId: 'weyland-synth', partId: 'eye', stages: ['raw'],
    imageSrc: '/game/assets/v284/hunt-trophy-art/raw-weyland-synth-optic.png',
    sha256: '45f1309c62302aee4ffea6ef08dcb391a396645478f9777b3222abef30ee2416',
    imageWidth: 1199, imageHeight: 1312, alphaBounds: {left:296,top:121,width:600,height:978},
    pivot: {x:575,y:436}, tip: {x:631,y:989}, referenceHeightAtSize62: 6.88045,
    artStatus: 'generated-review-draft',
  },
  {
    id: 'raw-weyland-synth-secondary-coupler', speciesId: 'weyland-synth', partId: 'component', stages: ['raw'],
    imageSrc: '/game/assets/v284/hunt-trophy-art/raw-weyland-synth-secondary-coupler.png',
    sha256: '59b29bba141d714f072542e749b4ce3b3067353a6510656bef5f0c0d3a763ec9',
    imageWidth: 1312, imageHeight: 1199, alphaBounds: {left:310,top:148,width:662,height:940},
    pivot: {x:626,y:196}, tip: {x:543,y:1020}, referenceHeightAtSize62: 18.110975,
    artStatus: 'generated-review-draft',
  },
  {
    id: 'cleaned-weyland-synth-head', speciesId: 'weyland-synth', partId: 'head', stages: preparedStages,
    imageSrc: '/game/assets/v284/hunt-trophy-art/cleaned-weyland-synth-head.png',
    sha256: 'dc6afc4e1e5a92ea28ab893327cac7bbdf92f49fbd3dba724596d45d6c66f8ef',
    imageWidth: 1254, imageHeight: 1254, alphaBounds: {left:348,top:138,width:507,height:887},
    pivot: {x:601,y:744}, tip: {x:602,y:295}, referenceHeightAtSize62: 23.208925,
    artStatus: 'generated-review-draft',
  },
  {
    id: 'cleaned-hell-hound-lower-jaw', speciesId: 'hell-hound-stalker', partId: 'jaw', stages: preparedStages,
    imageSrc: '/game/assets/v284/hunt-trophy-art/cleaned-hell-hound-lower-jaw.png',
    sha256: '6ff636e06cb2d91f86fa58fab4a89c339a374b14f427ee9a38ea97c358e9cfab',
    imageWidth: 1254, imageHeight: 1254, alphaBounds: {left:201,top:110,width:940,height:943},
    pivot: {x:565,y:155}, tip: {x:408,y:990}, referenceHeightAtSize62: 10.38655,
    artStatus: 'generated-review-draft',
  },
  {
    id: 'cleaned-badblood-left-mandible', speciesId: 'bad-blood-duelist', partId: 'mandible', stages: preparedStages,
    imageSrc: '/game/assets/v284/hunt-trophy-art/cleaned-badblood-left-mandible.png',
    sha256: 'd227b652da406e3435099f6b3b3bd092d999048a613e209bcfbb16e2a6cdaeda',
    imageWidth: 1024, imageHeight: 1536, alphaBounds: {left:268,top:122,width:408,height:1157},
    pivot: {x:520,y:238}, tip: {x:400,y:1260}, referenceHeightAtSize62: 9.98293,
    artStatus: 'generated-review-draft',
  },
  {
    id: 'cleaned-xeno-drone-inner-jaw', speciesId: 'xeno-drone', partId: 'jaw', stages: preparedStages,
    imageSrc: '/game/assets/v284/hunt-trophy-art/cleaned-xeno-drone-inner-jaw.png',
    sha256: '34e78f5b198e60d865c7821ea2ae95ffdd406aaae32b1dd21702a2731e3c6470',
    imageWidth: 1024, imageHeight: 1536, alphaBounds: {left:341,top:136,width:371,height:1217},
    pivot: {x:496,y:300}, tip: {x:621,y:1260}, referenceHeightAtSize62: 12.727825,
    artStatus: 'generated-review-draft',
  },
] satisfies readonly HuntTrophySpriteRegistrationV284[]);

/** Cumulative data behind the existing V284 renderer API. */
export const HUNT_TROPHY_SPRITE_DATA_V284: readonly HuntTrophySpriteRegistrationV284[] = Object.freeze([
  ...HUNT_TROPHY_SPRITE_BASES_V284, ...HUNT_TROPHY_SPRITE_DATA_V285, ...HUNT_TROPHY_SPRITE_DATA_V286,
  ...HUNT_TROPHY_SPRITE_DATA_V287,
].map(entry=>HUNT_TROPHY_SPRITE_OVERRIDES_V288.find(replacement=>replacement.id===entry.id)??entry));
