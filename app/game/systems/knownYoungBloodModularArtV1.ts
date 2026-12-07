/**
 * Source-grounded, distinct modular sprite piece requirements.
 * ZERO new images are claimed; all sourceAssetPath/pivot/scale fields must
 * remain null until a per-part genuine image source is validated in the game.
 * Never pretend that a 6-morph overlay equals 6 validated rig adaptations.
 */
export const KNOWN_HUNTER_MODULAR_ART_V1 = [
  {
    "id": "exalted-dual-swords",
    "actorId": "phg-exalted-guest",
    "source": "Predator: Hunting Grounds — Exalted One",
    "primary": "https://forum.predator.illfonic.com/t/exalted-predator-is-here/36265",
    "style": "paired-swords",
    "fallback": [
      "wristblades",
      "combistick"
    ],
    "parts": [
      {
        "id": "right-hilt",
        "attachment": "hand-front",
        "purpose": "rig hand at wrist",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "right-blade",
        "attachment": "right-hilt",
        "purpose": "hinge, swing and parry",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "left-hilt",
        "attachment": "hand-back",
        "purpose": "other hand independent axis",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "left-blade",
        "attachment": "left-hilt",
        "purpose": "independent attack offset",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "blade-light-front",
        "attachment": "right-blade",
        "purpose": "emitter VFX, front, back",
        "requiresRig": false,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "blade-light-back",
        "attachment": "left-blade",
        "purpose": "separate trail VFX",
        "requiresRig": false,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      }
    ],
    "actions": [
      "dual-idle",
      "cross-slash",
      "side-lunge",
      "aerial-dual",
      "guard-cross",
      "parry",
      "throw-recovery",
      "flinch",
      "holster",
      "unsheathe",
      "finish"
    ],
    "sourceNeeds": [
      "front, back, maskless, both side views",
      "PHG DLC Exalted two sword variants, material and color",
      "independently keyed hand poses and hitboxes"
    ],
    "sourceStatus": "official-game-reference",
    "status": "unimplemented-art-and-hitboxes",
    "compatibleBodyMorphs": {
      "classic": "needs-per-actor-overlay",
      "elder": "needs-per-actor-overlay",
      "super": "needs-per-actor-overlay",
      "feral": "needs-per-actor-overlay",
      "huntress": "needs-per-actor-overlay",
      "young": "needs-per-actor-overlay"
    },
    "requiredViews": [
      "left-profile",
      "right-profile",
      "back",
      "front",
      "maskless"
    ],
    "recommendedFrameLimits": {
      "clipsPerAtlas": 4,
      "maxFramesPerClip": 16,
      "minFramesPerClip": 6,
      "allowPerClipSeparateImages": true
    },
    "assetProductionStatus": "NOT_GENERATED",
    "rigValidationStatus": "UNVERIFIED",
    "gameplayUpgradeStatus": "PLANNED",
    "note": "A source-aligned blueprint, not a newly generated raster, GIF, atlas, weapon grant or real 1:1 animation."
  },
  {
    "id": "dark-avp2010-rig",
    "actorId": "avp-dark-guest",
    "source": "Aliens vs. Predator (2010) — Dark",
    "primary": "https://en.wikipedia.org/wiki/Aliens_vs._Predator_(2010_video_game)",
    "style": "wristblades-and-shoulder-caster",
    "fallback": [
      "combistick",
      "wristblades"
    ],
    "parts": [
      {
        "id": "biomask",
        "attachment": "head",
        "purpose": "camera/eye alignment",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "shoulder-mount",
        "attachment": "upper-arm-back",
        "purpose": "separate weapon support",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "caster-hinge",
        "attachment": "shoulder-mount",
        "purpose": "upper-arm pivot",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "caster-barrel",
        "attachment": "caster-hinge",
        "purpose": "aim pivots",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "left-gauntlet",
        "attachment": "lower-arm-back",
        "purpose": "match body morphology",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "left-wristblade-a",
        "attachment": "left-gauntlet",
        "purpose": "retractable first blade",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "left-wristblade-b",
        "attachment": "left-gauntlet",
        "purpose": "retractable second blade",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "right-gauntlet",
        "attachment": "lower-arm-front",
        "purpose": "separate gauntlet",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "caster-plasma",
        "attachment": "caster-barrel",
        "purpose": "projectile emitter",
        "requiresRig": false,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      }
    ],
    "actions": [
      "wrist-retract",
      "aim-caster",
      "caster-discharge",
      "melee-3-hit",
      "dodge",
      "climb",
      "vault",
      "camouflage-phg",
      "mask-vision",
      "stealth-kill",
      "stun",
      "injured",
      "return"
    ],
    "sourceNeeds": [
      "capture each equipment state from AVP2010 campaign",
      "match base classic rig and scale",
      "save separate visor, helmet, shoulder armature sprites"
    ],
    "sourceStatus": "game-reference-secondary-images-needed",
    "status": "unimplemented-art-and-hitboxes",
    "compatibleBodyMorphs": {
      "classic": "needs-per-actor-overlay",
      "elder": "needs-per-actor-overlay",
      "super": "needs-per-actor-overlay",
      "feral": "needs-per-actor-overlay",
      "huntress": "needs-per-actor-overlay",
      "young": "needs-per-actor-overlay"
    },
    "requiredViews": [
      "left-profile",
      "right-profile",
      "back",
      "front",
      "maskless"
    ],
    "recommendedFrameLimits": {
      "clipsPerAtlas": 4,
      "maxFramesPerClip": 16,
      "minFramesPerClip": 6,
      "allowPerClipSeparateImages": true
    },
    "assetProductionStatus": "NOT_GENERATED",
    "rigValidationStatus": "UNVERIFIED",
    "gameplayUpgradeStatus": "PLANNED",
    "note": "A source-aligned blueprint, not a newly generated raster, GIF, atlas, weapon grant or real 1:1 animation."
  },
  {
    "id": "scar-avp2004-youngblood",
    "actorId": "avp-scar-pre2004",
    "source": "Alien vs. Predator (2004) — Scar",
    "primary": "https://www.20thcenturystudios.com/movies/alien-vs-predator",
    "style": "historical-preset",
    "fallback": [
      "wristblades",
      "combistick"
    ],
    "parts": [
      {
        "id": "mask-shell",
        "attachment": "head",
        "purpose": "face/mandibles overlay",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "mask-eye-left",
        "attachment": "mask-shell",
        "purpose": "eye VFX independent",
        "requiresRig": false,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "mask-eye-right",
        "attachment": "mask-shell",
        "purpose": "independent blink",
        "requiresRig": false,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "chest-plate",
        "attachment": "torso",
        "purpose": "hunting-rig chest",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "gauntlet-main",
        "attachment": "lower-arm-front",
        "purpose": "wrist pivot",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "wristblade-left",
        "attachment": "gauntlet-main",
        "purpose": "extend/retract",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "netgun",
        "attachment": "lower-arm-back",
        "purpose": "full net projectile",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "combistick-rod",
        "attachment": "hand-front",
        "purpose": "separate handle",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "combistick-head",
        "attachment": "combistick-rod",
        "purpose": "front blade piece",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      }
    ],
    "actions": [
      "young-idle",
      "mask-vision",
      "cloak",
      "wrist-extend",
      "net-fire",
      "spear-spin",
      "blood-mark",
      "wounded",
      "leave-for-rite"
    ],
    "sourceNeeds": [
      "source state is PRE-Blooding before AVP2004 event",
      "mask scarification occurs only during film, not in 1986",
      "exact cinematic silhouette and set for both side and back"
    ],
    "sourceStatus": "film-hero-source",
    "status": "existing-film-preset-only",
    "compatibleBodyMorphs": {
      "classic": "needs-per-actor-overlay",
      "elder": "needs-per-actor-overlay",
      "super": "needs-per-actor-overlay",
      "feral": "needs-per-actor-overlay",
      "huntress": "needs-per-actor-overlay",
      "young": "needs-per-actor-overlay"
    },
    "requiredViews": [
      "left-profile",
      "right-profile",
      "back",
      "front",
      "maskless"
    ],
    "recommendedFrameLimits": {
      "clipsPerAtlas": 4,
      "maxFramesPerClip": 16,
      "minFramesPerClip": 6,
      "allowPerClipSeparateImages": true
    },
    "assetProductionStatus": "NOT_GENERATED",
    "rigValidationStatus": "UNVERIFIED",
    "gameplayUpgradeStatus": "PLANNED",
    "note": "A source-aligned blueprint, not a newly generated raster, GIF, atlas, weapon grant or real 1:1 animation."
  },
  {
    "id": "celtic-avp2004-youngblood",
    "actorId": "avp-celtic-pre2004",
    "source": "Alien vs. Predator (2004) — Celtic",
    "primary": "https://www.20thcenturystudios.com/movies/alien-vs-predator",
    "style": "heavy-celtic-armor",
    "fallback": [
      "wristblades",
      "combistick"
    ],
    "parts": [
      {
        "id": "head-and-mandibles",
        "attachment": "head",
        "purpose": "open biomask",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "celtic-mask",
        "attachment": "head",
        "purpose": "mask geometry",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "armored-torso",
        "attachment": "torso",
        "purpose": "large heavy armor",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "net-launcher",
        "attachment": "lower-arm-front",
        "purpose": "net deployment",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "net-layer",
        "attachment": "net-launcher",
        "purpose": "separate evolving net",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "wrist-blades",
        "attachment": "lower-arm-back",
        "purpose": "impact slash",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "belt-trophy",
        "attachment": "pelvis",
        "purpose": "hanging parts",
        "requiresRig": false,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      }
    ],
    "actions": [
      "heavy-run",
      "net-gun",
      "net-capture",
      "wrist-attack",
      "celtic-guard",
      "grapple",
      "heavy-fall",
      "leave-for-rite"
    ],
    "sourceNeeds": [
      "do not transform Celtic into generic heavy body",
      "net animation segments and 3D-to-2D perspective alignment"
    ],
    "sourceStatus": "film-hero-source",
    "status": "existing-film-preset-only",
    "compatibleBodyMorphs": {
      "classic": "needs-per-actor-overlay",
      "elder": "needs-per-actor-overlay",
      "super": "needs-per-actor-overlay",
      "feral": "needs-per-actor-overlay",
      "huntress": "needs-per-actor-overlay",
      "young": "needs-per-actor-overlay"
    },
    "requiredViews": [
      "left-profile",
      "right-profile",
      "back",
      "front",
      "maskless"
    ],
    "recommendedFrameLimits": {
      "clipsPerAtlas": 4,
      "maxFramesPerClip": 16,
      "minFramesPerClip": 6,
      "allowPerClipSeparateImages": true
    },
    "assetProductionStatus": "NOT_GENERATED",
    "rigValidationStatus": "UNVERIFIED",
    "gameplayUpgradeStatus": "PLANNED",
    "note": "A source-aligned blueprint, not a newly generated raster, GIF, atlas, weapon grant or real 1:1 animation."
  },
  {
    "id": "chopper-avp2004-youngblood",
    "actorId": "avp-chopper-pre2004",
    "source": "Alien vs. Predator (2004) — Chopper",
    "primary": "https://www.20thcenturystudios.com/movies/alien-vs-predator",
    "style": "dorsal-blades",
    "fallback": [
      "wristblades",
      "combistick"
    ],
    "parts": [
      {
        "id": "chopper-mask",
        "attachment": "head",
        "purpose": "distinct mandible helmet",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "dorsal-blade-left",
        "attachment": "torso",
        "purpose": "back strap and sway pivot",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "dorsal-blade-right",
        "attachment": "torso",
        "purpose": "separate back perspective",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "left-gauntlet",
        "attachment": "lower-arm-back",
        "purpose": "independent arm socket",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "right-wrist",
        "attachment": "lower-arm-front",
        "purpose": "attack blade",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      },
      {
        "id": "chest-plate",
        "attachment": "torso",
        "purpose": "armor perspective",
        "requiresRig": true,
        "sourceAssetPath": null,
        "sourceScale": null,
        "sourcePerspective": null,
        "pivotX": null,
        "pivotY": null,
        "frameCount": 0,
        "status": "unreviewed",
        "certified1to1": false
      }
    ],
    "actions": [
      "blade-idle",
      "walk-covered",
      "wrist-attack",
      "crouch",
      "react-rear",
      "jump",
      "fall",
      "leave-for-rite"
    ],
    "sourceNeeds": [
      "tall back blades must not disappear in profile",
      "do not invent surviving film Chopper after 2004"
    ],
    "sourceStatus": "film-hero-source",
    "status": "existing-film-preset-only",
    "compatibleBodyMorphs": {
      "classic": "needs-per-actor-overlay",
      "elder": "needs-per-actor-overlay",
      "super": "needs-per-actor-overlay",
      "feral": "needs-per-actor-overlay",
      "huntress": "needs-per-actor-overlay",
      "young": "needs-per-actor-overlay"
    },
    "requiredViews": [
      "left-profile",
      "right-profile",
      "back",
      "front",
      "maskless"
    ],
    "recommendedFrameLimits": {
      "clipsPerAtlas": 4,
      "maxFramesPerClip": 16,
      "minFramesPerClip": 6,
      "allowPerClipSeparateImages": true
    },
    "assetProductionStatus": "NOT_GENERATED",
    "rigValidationStatus": "UNVERIFIED",
    "gameplayUpgradeStatus": "PLANNED",
    "note": "A source-aligned blueprint, not a newly generated raster, GIF, atlas, weapon grant or real 1:1 animation."
  }
] as const;
export const knownHunterModularArtV1=(actorId:string)=>
  KNOWN_HUNTER_MODULAR_ART_V1.find(assembly=>assembly.actorId===actorId);
export const KNOWN_HUNTER_MODULAR_ART_SUMMARY_V1 = Object.freeze({
  assemblies:KNOWN_HUNTER_MODULAR_ART_V1.length,
  pieces:KNOWN_HUNTER_MODULAR_ART_V1.reduce((sum,assembly)=>sum+assembly.parts.length,0),
  generatedSprites:0,validated1to1:0,
  existingPresets:["scar","celtic","chopper"],
  candidateEquipment:["dual-swords","wristblades","plasma-caster","netgun"],
});
