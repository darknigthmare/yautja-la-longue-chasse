#!/usr/bin/env python3
"""Mechanical extraction of the reviewed green-axe kit; no art repainting.

Creates a documented alpha-only hollow-mask derivative and the owned layout.
Does not invoke the shared compiler or modify catalogues.
"""
from pathlib import Path
import hashlib
import importlib.util
import json
import shutil

import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent
ROOT = OUT.parents[3]
PROD = ROOT / "production/user-variants-series03"
IDENT = "series03-green-axe-warrior"
NATIVE = PROD / f"generated/{IDENT}-kit-20261207b.png"
ALIAS = PROD / f"generated/{IDENT}-kit.png"
MASK = PROD / f"generated/{IDENT}-mask-empty-20261207b.png"
spec = importlib.util.spec_from_file_location("green_axe_crop_review", ROOT / "scripts/build-user-variants-20261205.py")
extract = importlib.util.module_from_spec(spec)
spec.loader.exec_module(extract)

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

if ALIAS.exists() and sha(ALIAS) != sha(NATIVE):
    raise ValueError("An existing different kit alias must not be overwritten")
shutil.copyfile(NATIVE, ALIAS)
native = Image.open(NATIVE).convert("RGBA")
kit = extract.clean(native, 16)
mask_rect = [1024, 0, 179, 217]
mask = kit.crop((1024, 0, 1203, 217))
# Crop-local coordinates. Clear the complete exposed orange mouth and tusks,
# with a narrow conservative clearance at the opening. The green shell remains.
removed_polygon = [
    [84,145], [94,145], [100,150], [108,152], [115,154],
    [117,160], [116,174], [113,183], [114,196], [112,203],
    [105,208], [76,208], [68,203], [66,192], [64,179],
    [62,166], [62,156], [70,153], [78,150]
]
deletion = Image.new("L", mask.size)
ImageDraw.Draw(deletion).polygon([tuple(point) for point in removed_polygon], fill=255)
array = np.array(mask)
deleted_visible = int(np.count_nonzero((np.asarray(deletion)>0) & (array[:,:,3]>0)))
array[np.asarray(deletion)>0] = 0
mask = Image.fromarray(array)
mask.save(MASK)
original_crop = np.asarray(native.crop((1024,0,1203,217)))
surviving = array[:,:,3]>0
if not np.array_equal(array[:,:,:3][surviving], original_crop[:,:,:3][surviving]):
    raise ValueError("The alpha derivative changed surviving source colors")
mask.resize((716,868),Image.Resampling.NEAREST).save(OUT / "mask-empty-enlarged-review.png")

# Explicit targets retain a uniform scale in source pixels before the existing
# renderer rotation. All coordinates are normalized to the 430x855 body crop.
specs = [
    {"slot":"mask", "name":"Biomasque vert à cornes et viseur rouge, ouverture vide", "crop":[0,0,179,217], "sourceFile":str(MASK.relative_to(PROD)), "cx":.5, "top":-.029, "width":.30},
    {"slot":"dreads", "name":"Dreadlocks sombres libres", "crop":[1226,9,223,243], "cx":.5, "top":.025, "width":.46, "z":39},
    {"slot":"chest", "name":"Plastron vert articulé ouvert", "crop":[1175,218,213,182], "cx":.5, "top":.205, "width":.43},
    {"slot":"shoulder-back", "name":"Épaulière verte arrondie arrière", "crop":[1030,223,130,113], "cx":.25, "top":.185, "width":.23},
    {"slot":"shoulder-front", "name":"Épaulière verte stratifiée avant", "crop":[1410,221,147,120], "cx":.75, "top":.185, "width":.24},
    {"slot":"gauntlet-back", "name":"Gantelet mécanique vert arrière", "crop":[1030,363,92,156], "cx":.115, "cy":.41, "width":.19, "rotationDegrees":-12},
    {"slot":"gauntlet-front", "name":"Gantelet mécanique vert avant", "crop":[1426,368,89,148], "cx":.885, "cy":.41, "width":.19, "rotationDegrees":12},
    {"slot":"belt", "name":"Ceinture verte à boucles", "crop":[1167,417,226,71], "cx":.5, "cy":.414, "width":.45},
    {"slot":"loincloth", "name":"Tablier blindé vert et pagne sombre", "crop":[1203,505,154,332], "cx":.5, "top":.435, "width":.28},
    {"slot":"thigh-armor-back", "name":"Cuissard vert arrière", "crop":[1102,487,98,141], "cx":.275, "top":.48, "width":.20},
    {"slot":"thigh-armor-front", "name":"Cuissard vert avant", "crop":[1357,487,104,141], "cx":.725, "top":.48, "width":.20},
    {"slot":"greave-back", "name":"Genouillère et jambière vertes arrière", "crop":[1030,628,100,232], "cx":.22, "top":.67, "width":.20, "rotationDegrees":-4},
    {"slot":"greave-front", "name":"Genouillère et jambière vertes avant", "crop":[1356,628,107,231], "cx":.78, "top":.67, "width":.20, "rotationDegrees":4},
    {"slot":"backpack", "name":"Support mécanique d’épaule", "crop":[1502,12,190,208], "cx":.77, "top":.11, "width":.20, "z":6},
]

gear, records = [], []
atlas = Image.new("RGBA",(1040,1360),(33,39,48,255))
draw = ImageDraw.Draw(atlas)
try:
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",14)
except OSError:
    font = ImageFont.load_default()
for index, item in enumerate(specs):
    source = mask if item.get("sourceFile") else kit
    part, bounds = extract.crop(source,item["crop"],primary=True)
    part = part.crop(bounds)
    width = item["width"]
    height = width*430*part.height/part.width/855
    top = item["top"] if "top" in item else item["cy"]-height/2
    result = {"slot":item["slot"],"name":item["name"],"crop":item["crop"],
        "target":[round(item["cx"]-width/2,8),round(top,8),width,round(height,8)],
        "rotationDegrees":item.get("rotationDegrees",0)}
    for key in ("sourceFile","z"):
        if key in item: result[key]=item[key]
    gear.append(result)
    thumb=part.copy();thumb.thumbnail((240,285),Image.Resampling.LANCZOS)
    x,y=index%4*260,index//4*340
    atlas.alpha_composite(thumb,(x+(260-thumb.width)//2,y+36+(285-thumb.height)//2))
    draw.text((x+10,y+8),item["slot"],font=font,fill=(235,239,244))
    draw.text((x+10,y+320),f"{part.width} x {part.height}",font=font,fill=(177,192,208))
    records.append({"slot":item["slot"],"sourceFile":item.get("sourceFile",str(NATIVE.relative_to(PROD))),
        "sourceCrop":item["crop"],"localTrimBounds":list(bounds),"size":[part.width,part.height],
        "target":result["target"],"rotationDegrees":result["rotationDegrees"],"uniformScaleBeforeRotation":width*430/part.width})
atlas.save(OUT/"equipment-extraction-review.png")

layout={
    "id":IDENT,"full":[35,8,439,865],"body":[518,18,430,855],"alphaCutoff":16,"rigHeight":342,
    "bodyHandSideBoundary":.19,
    "bodyHeadPolygon":[[.35,0],[.65,0],[.65,.12],[.62,.15],[.59,.17],[.57,.185],[.43,.185],[.41,.17],[.38,.15],[.35,.12]],
    "sourceBindPoints":{
        "head":{"x":.5,"y":.175},"torso":{"x":.5,"y":.41},"pelvis":{"x":.5,"y":.41},
        "armBackUpper":{"x":.27,"y":.225},"armFrontUpper":{"x":.73,"y":.225},
        "armBackLower":{"x":.175,"y":.35},"armFrontLower":{"x":.825,"y":.35},
        "handBack":{"x":.085,"y":.48},"handFront":{"x":.915,"y":.48},
        "legBackUpper":{"x":.34,"y":.50},"legFrontUpper":{"x":.66,"y":.50},
        "legBackLower":{"x":.30,"y":.67},"legFrontLower":{"x":.70,"y":.67},
        "footBack":{"x":.22,"y":.91},"footFront":{"x":.78,"y":.91}
    },
    "sourceJointCapRadii":{"head":.025},
    "gear":gear,
    "weapons":[{"type":"heavy-melee","name":"Hache à disque rouge et lame ajourée","crop":[1557,282,208,585],"pivot":[.44,.68],"longSideRigPx":180,"rotationDegrees":90}],
    "notes":[
        "Identité canonique inconnue. Adaptation de la référence utilisateur au masque vert cornu, viseur rouge, peau orange tachetée et hache à disque rouge ; aucun titre canonique n’est attribué.",
        "Le master natif suffixé 20261207b est intact. L’alias kit.png en est une copie exacte. Les anciennes sorties refusées et leurs reçus restent conservés.",
        "La bouche orange et ses dents présentes dans l’image du masque détaché ont été retirées uniquement par alpha dans une copie dérivée sourceFile. Le polygone et les empreintes sont documentés dans continuation-20261207b/green-axe/extraction-review.json ; aucun pixel de peau n’est présenté comme équipement.",
        "La base corporelle garde son vêtement opaque permanent, sa tête non humaine et ses quinze segments. Le contour anatomique et un petit cap de cou préservent les mandibules sans recopier la bouche sur le torse. Les pivots source sont normalisés dans la bbox alpha à l’intérieur du rectangle body.",
        "L’étude équipée comporte de la maille ; cette maille contenant de la peau n’est pas admise comme une pièce autonome. La base et le montage modulaire de ce lot restent sans maille.",
        "Deux jambières sont retenues, une par côté. La troisième pièce centrale x1138,y633 est exclue comme doublon non confirmé. La séparation cuissard/jambière avant est à y628, sans pixel source partagé entre leurs rectangles.",
        "Le dispositif d’épaule est conservé comme support mécanique backpack ; sa fonction de tir n’est pas établie. La hache est la seule arme ajoutée, dans la famille heavy-melee existante ; prise et orientation restent des placements de travail.",
        "Les dreadlocks sont placées derrière la tête biologique pour garder le visage et les yeux lisibles sans masque. Les autres équipements suivent les membres avec un facteur d’échelle uniforme, puis les rotations techniques documentées.",
        "Le visage sous le masque, les bas de jambes, les pieds et une partie du manche de hache sont reconstruits. Les pans du vêtement de base partagés avec les cuisses demandent une revue en mouvement.",
        "Statut generated-unvalidated ; fidélité 1:1 non certifiée. La reconstruction exacte au repos ne certifie pas tous les cycles d’animation."
    ]
}
layout_path=PROD/f"layouts/{IDENT}.json"
layout_path.write_text(json.dumps(layout,ensure_ascii=False,indent=2)+"\n")
report={
    "schemaVersion":1,"id":IDENT,"nativeMaster":{"path":str(NATIVE.relative_to(ROOT)),"sha256":sha(NATIVE),"size":list(native.size)},
    "kitAlias":{"path":str(ALIAS.relative_to(ROOT)),"sha256":sha(ALIAS),"byteIdentical":sha(NATIVE)==sha(ALIAS)},
    "maskDerivative":{"path":str(MASK.relative_to(ROOT)),"sha256":sha(MASK),"nativeCrop":mask_rect,"removedPolygonInCrop":removed_polygon,
        "removedVisiblePixels":deleted_visible,"survivingRgbPixelsUnchanged":True,"onlyCropAndAlphaEdits":True,"nativeMasterModified":False},
    "alphaCleanup":{"discardBelow":16,"makeOpaqueAbove":240},"bodyRectangle":layout["body"],"fullRectangle":layout["full"],
    "gearCount":len(gear),"weaponCount":1,"gear":records,
    "excludedDuplicate":{"kind":"third-greave","approximateNativeOrigin":[1138,633],"reason":"extra duplicated component not established by the reference"},
    "frontLegSplit":{"thighExclusiveBottomY":628,"greaveInclusiveTopY":628,"sourcePixelOverlap":0},
    "scope":"owned layout and extraction proofs only; no shared catalogue/compiler write",
    "artStatus":"generated-unvalidated","canonicalFidelity":"not-certified-1-to-1"
}
(OUT/"extraction-review.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
print(json.dumps({"layout":str(layout_path.relative_to(ROOT)),"gearCount":len(gear),"weaponCount":1,"maskDeletedVisiblePixels":deleted_visible,"nativeSha256":sha(NATIVE)},ensure_ascii=False))
