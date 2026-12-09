#!/usr/bin/env python3
"""Native cutout export for the 2026-12-07 fully equipped green-chitin study.

Uses the project's established alpha cleanup and connected-component extraction.
No source colors, shapes, textures or anatomy are repainted. Raw outputs remain
unchanged. This is an equipment/study export, not a playable body admission.
"""
from pathlib import Path
import hashlib
import importlib.util
import json
from PIL import Image

ROOT = Path(__file__).resolve().parents[4]
OUT = Path(__file__).resolve().parent
PROD = ROOT / "production/user-variants-series03"
spec = importlib.util.spec_from_file_location("chitin_existing_extract", ROOT / "scripts/build-user-variants-20261205.py")
extract = importlib.util.module_from_spec(spec)
spec.loader.exec_module(extract)

SOURCE = PROD / "generated/series03-green-chitin-warrior-gear-only-20261207.png"
EQUIPPED = PROD / "generated/series03-green-chitin-warrior-equipped-20261207.png"
# [x,y,width,height] includes eight transparent pixels around the measured component.
PARTS = [
 ("cranial-cap", "Plaque crânienne verte à bord épineux", [70,24,256,238], "armor-study"),
 ("dreads", "Dreadlocks aux bagues dorées", [420,2,256,306], "hair-study"),
 ("chest", "Cage pectorale verte creuse", [763,4,280,274], "armor-study"),
 ("shoulder-front", "Épaulière verte avant", [1135,17,249,272], "armor-study"),
 ("shoulder-back", "Épaulière verte arrière", [61,293,249,260], "armor-study"),
 ("gauntlet-back", "Gantelet vert arrière", [478,278,130,263], "armor-study"),
 ("gauntlet-front", "Gantelet vert avant", [819,283,136,258], "armor-study"),
 ("belt", "Ceinture verte à boucles", [1092,363,314,119], "armor-study"),
 ("loincloth", "Tablier protecteur articulé", [125,544,162,259], "armor-study"),
 ("thigh-armor-back", "Cuissard vert arrière", [468,548,148,266], "armor-study"),
 ("thigh-armor-front", "Cuissard vert avant", [818,548,150,266], "armor-study"),
 ("greave-back", "Genouillère et jambière arrière", [1188,535,125,268], "armor-study"),
 ("greave-front", "Genouillère et jambière avant", [120,811,130,270], "armor-study"),
 ("shoulder-cannon", "Canon d'épaule à carter organique", [397,847,298,204], "weapon-study"),
 ("curved-wristblade", "Lame de poignet courbe", [777,829,258,251], "weapon-study"),
 ("serrated-sword", "Épée dentelée à pointe bleue", [1109,816,291,270], "weapon-study"),
]

def digest(p):
 return hashlib.sha256(p.read_bytes()).hexdigest()

def inspect(p):
 with Image.open(p) as im:
  a=im.getchannel("A")
  hist=a.histogram()
  return {"path":str(p.relative_to(ROOT)), "width":im.width,"height":im.height,
    "mode":im.mode,"sha256":digest(p),"bytes":p.stat().st_size,
    "alphaExtrema":list(a.getextrema()),"transparentPixels":hist[0],
    "visiblePixels":im.width*im.height-hist[0],"bounds":list(a.getbbox())}

def main():
 parts_dir=OUT/"parts"
 parts_dir.mkdir(parents=True,exist_ok=True)
 master=extract.clean(Image.open(SOURCE).convert("RGBA"),16)
 results=[]
 for name,label,rect,kind in PARTS:
  piece,bbox=extract.crop(master,rect,primary=True)
  piece=piece.crop(bbox)
  p=parts_dir/(name+".png")
  piece.save(p)
  results.append({"id":name,"label":label,"kind":kind,
    "sourceCrop":rect,"localAlphaBounds":list(bbox),**inspect(p)})
 full=extract.clean(Image.open(EQUIPPED).convert("RGBA"),16)
 full=full.crop(full.getchannel("A").getbbox())
 p=OUT/"full-equipped.png"
 full.save(p)
 report={
  "schemaVersion":1,"id":"series03-green-chitin-warrior","date":"2026-12-07",
  "status":"equipped-study-and-standalone-equipment",
  "artStatus":"generated-unvalidated","canonicalFidelity":"not-certified-1-to-1",
  "playableCharacterAdmitted":False,
  "sourceEquipment":inspect(SOURCE),"sourceEquipped":inspect(EQUIPPED),
  "normalization":{"alphaCutoff":16,"opaqueThreshold":240,
    "extraction":"Existing clean() and crop(primary=True); crop and alpha only, no repainting or resampling."},
  "fullEquipped":inspect(p),"partCount":len(results),"parts":results,
  "limitations":[
   "The equipped figure is a single static sprite, not a new unarmored body or a new animation cycle.",
   "Armor and weapon objects use an independent generated sheet; shapes and placement require an in-game review.",
   "The cranial cap is a clean armor study; the source does not establish that the biological crown is removable.",
   "The green-axe subject was refused and has no delivered sprite in this continuation.",
   "No 1:1 human artistic certification is asserted."
  ]
 }
 (OUT/"exports.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
 print(json.dumps({"partCount":len(results),"fullEquipped":report["fullEquipped"]},ensure_ascii=False))
if __name__=="__main__":
 main()
