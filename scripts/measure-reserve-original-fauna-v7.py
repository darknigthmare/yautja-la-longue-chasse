#!/usr/bin/env python3
"""Measure unchanged generated PNGs; write metadata only, never image pixels."""
from pathlib import Path
from PIL import Image
import hashlib, json, statistics
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "outputs/reserve-continuation-v7/art"
OUT.mkdir(parents=True, exist_ok=True)
old = json.loads((ROOT / "app/game/data/reserveEndgameArtV5.json").read_text())
v6 = {e["id"]: e for e in json.loads((ROOT / "app/game/data/reserveOriginalFaunaMotionV6.json").read_text())["entries"]}
measurements, entries, comparisons = [], [], []
def bounds(alpha, t):
    return alpha.point(lambda value: 255 if value >= t else 0).getbbox()
def height(b, w, h):
    return round((b[3]-b[1])*min(180/w, 160/h), 6)
def measure(path, columns, rows, cw, ch):
    with Image.open(path) as im:
        if im.mode != "RGBA" or im.size != (1536,1024):
            raise ValueError(f"Unexpected image: {path}")
        alpha, frames, cells = im.getchannel("A"), [], []
        for i in range(columns*rows):
            x,y=i%columns*cw,i//columns*ch
            ca=alpha.crop((x,y,x+cw,y+ch))
            bb={str(t):bounds(ca,t) for t in (1,8,32,128,240)}
            b=bb["32"]
            if not b or b[0]<=0 or b[1]<=0 or b[2]>=cw or b[3]>=ch:
                raise ValueError(f"Solid silhouette touches cell boundary {path}:{i} {b}")
            r=[max(0,b[0]-6),max(0,b[1]-6),min(cw,b[2]+6),min(ch,b[3]+6)]
            frames.append({"rect":[x+r[0],y+r[1],r[2]-r[0],r[3]-r[1]],"pivot":[cw/2-r[0],b[3]-r[1]]})
            cells.append({"cell":i,"sourceCell":[x,y,cw,ch],"alphaBoundsLocal":bb,"groundYLocal":b[3],
                          "solidMargin":[b[0],b[1],cw-b[2],ch-b[3]]})
        measured={"path":str(path.relative_to(ROOT)),"bytes":path.stat().st_size,"mode":im.mode,
                  "sourceWidth":im.width,"sourceHeight":im.height,"alphaRange":alpha.getextrema(),
                  "sha256":hashlib.sha256(path.read_bytes()).hexdigest(),"measurements":cells}
        measurements.append(measured)
        return frames,cells,measured
for src in old["entries"]:
    identity=src["id"]
    p=ROOT/f"public/game/reserve-v7/endgame/{identity}-actions.png"
    fs,cs,m=measure(p,4,3,384,341)
    # One shared scale per atlas. Individual cells never stretch or change zoom.
    rw=statistics.median(cs[i]["alphaBoundsLocal"]["32"][2]-cs[i]["alphaBoundsLocal"]["32"][0]+12 for i in (0,3,5))
    rh=round(rw*src["rect"][3]/src["rect"][2],8)
    en={k:src[k] for k in ("id","reserveDefinitionId","nativeFacing","origin","artisticStatus")}
    en.update({"sourceSprite":src["src"],"sourceRect":src["rect"],"src":"/"+str(p.relative_to(ROOT/"public")),
               "sourceWidth":m["sourceWidth"],"sourceHeight":m["sourceHeight"],"referenceBodyWidth":rw,"referenceBodyHeight":rh,
               "frames":{"attack":fs[:4],"hurt":fs[4:6],"fall":fs[6:10],"dead":fs[10:12]},"sha256":m["sha256"]})
    mp=ROOT/f"public/game/reserve-v7/endgame/{identity}-motion-capture.png"
    if mp.exists():
        mf,mc,mm=measure(mp,3,2,512,512)
        mw=statistics.median(mc[i]["alphaBoundsLocal"]["32"][2]-mc[i]["alphaBoundsLocal"]["32"][0]+12 for i in range(4))
        mh=round(mw*src["rect"][3]/src["rect"][2],8)
        en["motion"]={"src":"/"+str(mp.relative_to(ROOT/"public")),"sourceWidth":1536,"sourceHeight":1024,
                      "referenceBodyWidth":mw,"referenceBodyHeight":mh,"fps":6,
                      "frames":{"walk":mf[:4],"restrained":mf[4],"stasis":mf[5]},"sha256":mm["sha256"]}
    with Image.open(ROOT/"public"/src["src"].lstrip("/")) as image:
        sh=height(bounds(image.getchannel("A"),32),src["rect"][2],src["rect"][3])
    oe=v6[identity]; oldh=[]
    with Image.open(ROOT/"public"/oe["src"].lstrip("/")) as image:
        alpha=image.getchannel("A")
        for frame in oe["frames"]["walk"]:
            x,y,w,h=frame["rect"]
            oldh.append(height(bounds(alpha.crop((x,y,x+w,y+h)),32),oe["referenceBodyWidth"],oe["referenceBodyHeight"]))
    newh=oldh if "motion" not in en else [height(c["alphaBoundsLocal"]["32"],mw,mh) for c in mc[:4]]
    comparisons.append({"id":identity,"width":180,"maxHeight":160,"alphaThreshold":32,
                        "sourceIdleHeight":sh,"previousWalkHeights":oldh,"currentWalkHeights":newh,
                        "currentWalkRelativeHeightPercent":[round((h/sh-1)*100,4) for h in newh],
                        "actionHeights":[height(c["alphaBoundsLocal"]["32"],rw,rh) for c in cs],
                        "measurementLimit":"Alpha silhouette only, not anatomical or canonical fidelity approval."})
    entries.append(en)
    print(identity,"V5",sh,"V6",oldh,"V7",newh)
for path,data in [(ROOT/"app/game/data/reserveOriginalFaunaActionsV7.json",{"version":7,"entries":entries}),
                  (OUT/"measurements.json",measurements),(OUT/"continuity.json",comparisons)]:
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n")
