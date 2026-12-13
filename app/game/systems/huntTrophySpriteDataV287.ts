import type { HuntTrophySpriteRegistrationV284 } from './huntTrophySpriteArtV284.ts';

/** Visible crown landmarks measured on the exact intact parent images. These
 * are calibration/provenance, not hidden roots, a corpse mask or harvest rights. */
export const HUNT_TROPHY_TOOTH_REFERENCES_V287 = Object.freeze([
  {
    "spriteId": "raw-badblood-selected-tooth",
    "parentSpriteId": "raw-badblood-left-mandible",
    "sourcePivot": {
      "x": 592,
      "y": 902
    },
    "sourceTip": {
      "x": 392,
      "y": 1272
    }
  },
  {
    "spriteId": "cleaned-badblood-selected-tooth",
    "parentSpriteId": "cleaned-badblood-left-mandible",
    "sourcePivot": {
      "x": 592,
      "y": 902
    },
    "sourceTip": {
      "x": 392,
      "y": 1272
    }
  },
  {
    "spriteId": "raw-xeno-drone-selected-tooth",
    "parentSpriteId": "raw-xeno-drone-inner-jaw",
    "sourcePivot": {
      "x": 624,
      "y": 1213
    },
    "sourceTip": {
      "x": 621,
      "y": 1229
    }
  },
  {
    "spriteId": "cleaned-xeno-drone-selected-tooth",
    "parentSpriteId": "cleaned-xeno-drone-inner-jaw",
    "sourcePivot": {
      "x": 624,
      "y": 1213
    },
    "sourceTip": {
      "x": 621,
      "y": 1229
    }
  },
  {
    "spriteId": "raw-hell-hound-selected-tooth",
    "parentSpriteId": "raw-hell-hound-lower-jaw",
    "sourcePivot": {
      "x": 415,
      "y": 943
    },
    "sourceTip": {
      "x": 464,
      "y": 707
    }
  },
  {
    "spriteId": "cleaned-hell-hound-selected-tooth",
    "parentSpriteId": "cleaned-hell-hound-lower-jaw",
    "sourcePivot": {
      "x": 415,
      "y": 943
    },
    "sourceTip": {
      "x": 464,
      "y": 707
    }
  }
] as const);

/** Original generated tooth PNGs, retained byte-for-byte. Native physical size
 * follows the visible crown in its parent reference, not the generic procedural
 * tooth height. One cleaned base serves the four prepared stages.
 * Provenance and measured calibration: production/hunt-feedback-v287/art/. */
export const HUNT_TROPHY_SPRITE_DATA_V287: readonly HuntTrophySpriteRegistrationV284[] = Object.freeze([
  {
    "id": "raw-badblood-selected-tooth",
    "speciesId": "bad-blood-duelist",
    "partId": "tooth",
    "stages": [
      "raw"
    ],
    "imageSrc": "/game/assets/v287/hunt-trophy-art/raw-badblood-selected-tooth.png",
    "sha256": "19ed686f5bc6ef6a40869c8caa0b9084c686033063427e63759e87acdcad7882",
    "imageWidth": 1024,
    "imageHeight": 1536,
    "alphaBounds": {
      "left": 386,
      "top": 897,
      "width": 273,
      "height": 379
    },
    "pivot": {
      "x": 592,
      "y": 902
    },
    "tip": {
      "x": 392,
      "y": 1272
    },
    "referenceHeightAtSize62": 3.8707179104271328,
    "artStatus": "generated-review-draft"
  },
  {
    "id": "cleaned-badblood-selected-tooth",
    "speciesId": "bad-blood-duelist",
    "partId": "tooth",
    "stages": [
      "cleaned",
      "treated",
      "dried",
      "mounted"
    ],
    "imageSrc": "/game/assets/v287/hunt-trophy-art/cleaned-badblood-selected-tooth.png",
    "sha256": "86b9ea8328df9d61b933ff422dea44feddf1b2a32b14267b83a9057db73a6e2f",
    "imageWidth": 1024,
    "imageHeight": 1536,
    "alphaBounds": {
      "left": 385,
      "top": 888,
      "width": 275,
      "height": 390
    },
    "pivot": {
      "x": 592,
      "y": 902
    },
    "tip": {
      "x": 392,
      "y": 1272
    },
    "referenceHeightAtSize62": 3.952951759053241,
    "artStatus": "generated-review-draft"
  },
  {
    "id": "raw-xeno-drone-selected-tooth",
    "speciesId": "xeno-drone",
    "partId": "tooth",
    "stages": [
      "raw"
    ],
    "imageSrc": "/game/assets/v287/hunt-trophy-art/raw-xeno-drone-selected-tooth.png",
    "sha256": "244c79442596099be78b059a473421e97979b33adcc39f0c945bcfbc4627c317",
    "imageWidth": 1254,
    "imageHeight": 1254,
    "alphaBounds": {
      "left": 452,
      "top": 213,
      "width": 354,
      "height": 727
    },
    "pivot": {
      "x": 645,
      "y": 215
    },
    "tip": {
      "x": 498,
      "y": 938
    },
    "referenceHeightAtSize62": 0.17487419975778695,
    "artStatus": "generated-review-draft"
  },
  {
    "id": "cleaned-xeno-drone-selected-tooth",
    "speciesId": "xeno-drone",
    "partId": "tooth",
    "stages": [
      "cleaned",
      "treated",
      "dried",
      "mounted"
    ],
    "imageSrc": "/game/assets/v287/hunt-trophy-art/cleaned-xeno-drone-selected-tooth.png",
    "sha256": "8558feb00592420ef53b3aa30df2ac8a9e70be31dcc0f3d7a1405a9594f5d01f",
    "imageWidth": 1254,
    "imageHeight": 1254,
    "alphaBounds": {
      "left": 452,
      "top": 279,
      "width": 362,
      "height": 664
    },
    "pivot": {
      "x": 650,
      "y": 281
    },
    "tip": {
      "x": 496,
      "y": 941
    },
    "referenceHeightAtSize62": 0.17759741735752943,
    "artStatus": "generated-review-draft"
  },
  {
    "id": "raw-hell-hound-selected-tooth",
    "speciesId": "hell-hound-stalker",
    "partId": "tooth",
    "stages": [
      "raw"
    ],
    "imageSrc": "/game/assets/v287/hunt-trophy-art/raw-hell-hound-selected-tooth.png",
    "sha256": "701dec172be64a6b51bb41ad71482d30ed92c081bf96f2e603056faf322cff94",
    "imageWidth": 1254,
    "imageHeight": 1254,
    "alphaBounds": {
      "left": 383,
      "top": 702,
      "width": 92,
      "height": 268
    },
    "pivot": {
      "x": 408,
      "y": 959
    },
    "tip": {
      "x": 464,
      "y": 707
    },
    "referenceHeightAtSize62": 2.452673825702297,
    "artStatus": "generated-review-draft"
  },
  {
    "id": "cleaned-hell-hound-selected-tooth",
    "speciesId": "hell-hound-stalker",
    "partId": "tooth",
    "stages": [
      "cleaned",
      "treated",
      "dried",
      "mounted"
    ],
    "imageSrc": "/game/assets/v287/hunt-trophy-art/cleaned-hell-hound-selected-tooth.png",
    "sha256": "04cdea22fa0416b49c7e581a16c639fd1f42eeb3972dfde7f98e3fb1c1194ec0",
    "imageWidth": 1254,
    "imageHeight": 1254,
    "alphaBounds": {
      "left": 382,
      "top": 703,
      "width": 87,
      "height": 264
    },
    "pivot": {
      "x": 406,
      "y": 956
    },
    "tip": {
      "x": 461,
      "y": 708
    },
    "referenceHeightAtSize62": 2.4769023912162575,
    "artStatus": "generated-review-draft"
  }
] satisfies readonly HuntTrophySpriteRegistrationV284[]);
