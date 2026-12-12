import type { HuntTrophySpriteRegistrationV284 } from './huntTrophySpriteArtV284.ts';

const preparedStages = ['cleaned', 'treated', 'dried', 'mounted'] as const;

/** Three byte-preserved image-generation edits complete the corresponding
 * V284 raw/prepared pairs. A prepared base serves four explicit stages;
 * preservation does not grant another harvest or restore missing anatomy. */
export const HUNT_TROPHY_SPRITE_DATA_V285: readonly HuntTrophySpriteRegistrationV284[] = Object.freeze([
  {
    id: 'cleaned-weyland-synth-optic', speciesId: 'weyland-synth', partId: 'eye', stages: preparedStages,
    imageSrc: '/game/assets/v285/hunt-trophy-art/cleaned-weyland-synth-optic.png',
    sha256: '11910d596051d1be48c64b126e60e6adfe802092f6889f8db41de85e80fed370',
    imageWidth: 1199, imageHeight: 1312, alphaBounds: {left:298,top:131,width:611,height:979},
    pivot: {x:575,y:436}, tip: {x:631,y:989}, referenceHeightAtSize62: 6.88045,
    artStatus: 'generated-review-draft',
  },
  {
    id: 'cleaned-weyland-synth-secondary-coupler', speciesId: 'weyland-synth', partId: 'component', stages: preparedStages,
    imageSrc: '/game/assets/v285/hunt-trophy-art/cleaned-weyland-synth-secondary-coupler.png',
    sha256: '8ca34fb4275c5e51769d84596bab332daa3a390d7799be7672f950160e75d91e',
    imageWidth: 1312, imageHeight: 1199, alphaBounds: {left:307,top:146,width:666,height:927},
    pivot: {x:626,y:196}, tip: {x:543,y:1020}, referenceHeightAtSize62: 18.110975,
    artStatus: 'generated-review-draft',
  },
  {
    id: 'raw-hell-hound-lower-jaw', speciesId: 'hell-hound-stalker', partId: 'jaw', stages: ['raw'],
    imageSrc: '/game/assets/v285/hunt-trophy-art/raw-hell-hound-lower-jaw.png',
    sha256: '8fb5971eacd713d23b0df630fd0da4841cda2a9f5be40c2b6e8979e2042a5918',
    imageWidth: 1254, imageHeight: 1254, alphaBounds: {left:200,top:103,width:946,height:955},
    pivot: {x:565,y:155}, tip: {x:408,y:990}, referenceHeightAtSize62: 10.38655,
    artStatus: 'generated-review-draft',
  },
] satisfies readonly HuntTrophySpriteRegistrationV284[]);
