import type { HuntTrophySpriteRegistrationV284 } from './huntTrophySpriteArtV284.ts';
export { HUNT_TROPHY_TOOTH_REFERENCES_V287 as HUNT_TROPHY_TOOTH_REFERENCES_V288 } from './huntTrophySpriteDataV287.ts';

/** V288 replaces three visual registrations only. IDs, anatomical footprints
 * and preparation stages remain stable. Hell-Hound crowns reuse their exact
 * parent PNG pixels under measured contours; they are not new generated PNGs. */
export const HUNT_TROPHY_SPRITE_OVERRIDES_V288:readonly HuntTrophySpriteRegistrationV284[] = Object.freeze([
  {
    "id": "raw-badblood-selected-tooth",
    "speciesId": "bad-blood-duelist",
    "partId": "tooth",
    "stages": [
      "raw"
    ],
    "imageSrc": "/game/assets/v288/hunt-trophy-art/raw-badblood-selected-tooth.png",
    "sha256": "b8f394b8b95f8003bcce3761bc98718959fbb6cd1c3a65adbf0b6ba8536d325e",
    "imageWidth": 1024,
    "imageHeight": 1536,
    "alphaBounds": {
      "left": 385,
      "top": 883,
      "width": 278,
      "height": 395
    },
    "pivot": {
      "x": 592,
      "y": 902
    },
    "tip": {
      "x": 392,
      "y": 1272
    },
    "referenceHeightAtSize62": 4.008198626642067,
    "artStatus": "generated-review-draft"
  },
  {
    "id": "raw-hell-hound-selected-tooth",
    "speciesId": "hell-hound-stalker",
    "partId": "tooth",
    "stages": [
      "raw"
    ],
    "imageSrc": "/game/assets/v285/hunt-trophy-art/raw-hell-hound-lower-jaw.png",
    "sha256": "8fb5971eacd713d23b0df630fd0da4841cda2a9f5be40c2b6e8979e2042a5918",
    "imageWidth": 1254,
    "imageHeight": 1254,
    "alphaBounds": {
      "left": 392,
      "top": 701,
      "width": 80,
      "height": 252
    },
    "pivot": {
      "x": 415,
      "y": 943
    },
    "tip": {
      "x": 464,
      "y": 707
    },
    "referenceHeightAtSize62": 2.453538133293984,
    "artStatus": "generated-review-draft",
    "sourceClip": {
      "referenceId": "raw-hell-hound-lower-jaw",
      "polygon": [
        [
          462.75,
          700
        ],
        [
          468.25,
          701
        ],
        [
          470.25,
          703
        ],
        [
          471.25,
          705
        ],
        [
          472.25,
          707
        ],
        [
          472.25,
          710
        ],
        [
          472.25,
          715
        ],
        [
          472.25,
          720
        ],
        [
          471.25,
          730
        ],
        [
          470.25,
          740
        ],
        [
          469.25,
          750
        ],
        [
          468.25,
          760
        ],
        [
          467.25,
          770
        ],
        [
          467.25,
          780
        ],
        [
          467.25,
          790
        ],
        [
          467.25,
          800
        ],
        [
          467.25,
          805
        ],
        [
          467.25,
          810
        ],
        [
          468.25,
          815
        ],
        [
          467.75,
          820
        ],
        [
          466.5,
          825
        ],
        [
          467.3,
          834
        ],
        [
          468,
          843
        ],
        [
          468,
          855
        ],
        [
          465.5,
          868
        ],
        [
          461.5,
          877
        ],
        [
          454.5,
          887
        ],
        [
          449,
          898
        ],
        [
          443,
          909
        ],
        [
          437.5,
          919
        ],
        [
          431,
          931
        ],
        [
          425,
          941
        ],
        [
          420,
          948
        ],
        [
          416,
          952
        ],
        [
          411,
          953
        ],
        [
          407,
          950
        ],
        [
          404,
          945
        ],
        [
          400.5,
          938
        ],
        [
          397,
          927
        ],
        [
          394.5,
          915
        ],
        [
          393,
          902
        ],
        [
          392.5,
          887
        ],
        [
          392.5,
          870
        ],
        [
          393.5,
          853
        ],
        [
          395,
          836
        ],
        [
          397,
          821
        ],
        [
          397,
          820
        ],
        [
          397.75,
          815
        ],
        [
          398.75,
          810
        ],
        [
          400.75,
          805
        ],
        [
          402.75,
          800
        ],
        [
          405.75,
          790
        ],
        [
          409.75,
          780
        ],
        [
          413.75,
          770
        ],
        [
          418.75,
          760
        ],
        [
          423.75,
          750
        ],
        [
          429.75,
          740
        ],
        [
          435.75,
          730
        ],
        [
          443.75,
          720
        ],
        [
          446.75,
          715
        ],
        [
          451.75,
          710
        ],
        [
          454.75,
          707
        ],
        [
          456.75,
          705
        ],
        [
          458.75,
          703
        ]
      ]
    }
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
    "imageSrc": "/game/assets/v284/hunt-trophy-art/cleaned-hell-hound-lower-jaw.png",
    "sha256": "6ff636e06cb2d91f86fa58fab4a89c339a374b14f427ee9a38ea97c358e9cfab",
    "imageWidth": 1254,
    "imageHeight": 1254,
    "alphaBounds": {
      "left": 392,
      "top": 702,
      "width": 80,
      "height": 249
    },
    "pivot": {
      "x": 415,
      "y": 943
    },
    "tip": {
      "x": 464,
      "y": 707
    },
    "referenceHeightAtSize62": 2.4545801682133415,
    "artStatus": "generated-review-draft",
    "sourceClip": {
      "referenceId": "cleaned-hell-hound-lower-jaw",
      "polygon": [
        [
          461.75,
          701
        ],
        [
          467.25,
          702
        ],
        [
          469.25,
          703
        ],
        [
          470.25,
          705
        ],
        [
          471.25,
          707
        ],
        [
          472.25,
          710
        ],
        [
          472.25,
          715
        ],
        [
          472.25,
          720
        ],
        [
          471.25,
          730
        ],
        [
          469.25,
          740
        ],
        [
          468.25,
          750
        ],
        [
          467.25,
          760
        ],
        [
          466.25,
          770
        ],
        [
          466.25,
          780
        ],
        [
          465.25,
          790
        ],
        [
          465.25,
          800
        ],
        [
          465.25,
          805
        ],
        [
          465.25,
          810
        ],
        [
          466.25,
          815
        ],
        [
          465.5,
          820
        ],
        [
          464.5,
          825
        ],
        [
          465.5,
          834
        ],
        [
          467,
          843
        ],
        [
          467,
          855
        ],
        [
          464.5,
          868
        ],
        [
          460,
          876
        ],
        [
          453.5,
          885
        ],
        [
          448.5,
          893
        ],
        [
          443.5,
          901
        ],
        [
          438.5,
          910
        ],
        [
          433.5,
          920
        ],
        [
          427.5,
          931
        ],
        [
          422,
          941
        ],
        [
          416.5,
          947
        ],
        [
          413,
          950.5
        ],
        [
          409,
          949
        ],
        [
          405,
          944
        ],
        [
          401.5,
          937
        ],
        [
          398,
          925
        ],
        [
          395,
          913
        ],
        [
          393.5,
          900
        ],
        [
          392.5,
          884
        ],
        [
          392.5,
          870
        ],
        [
          393.5,
          853
        ],
        [
          395.5,
          835
        ],
        [
          398,
          821
        ],
        [
          398,
          820
        ],
        [
          397.75,
          815
        ],
        [
          398.75,
          810
        ],
        [
          400.75,
          805
        ],
        [
          402.75,
          800
        ],
        [
          405.75,
          790
        ],
        [
          409.75,
          780
        ],
        [
          414.75,
          770
        ],
        [
          419.75,
          760
        ],
        [
          424.75,
          750
        ],
        [
          430.75,
          740
        ],
        [
          436.75,
          730
        ],
        [
          443.75,
          720
        ],
        [
          447.75,
          715
        ],
        [
          451.75,
          710
        ],
        [
          454.75,
          707
        ],
        [
          456.75,
          705
        ],
        [
          459.75,
          703
        ]
      ]
    }
  }
]);
