#!/usr/bin/env python3
"""Register the four new native action sheets without resampling any pixel.

Coordinates below were read in the native source cells. They are authored
image-plane contacts, not measurements of invisible anatomy. The pelvis and
hands follow the visible seat and pommel. Biomechanical foot points follow
the stirrup bars; rhinoceros flank contacts remain interpreted.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
LAYOUT = ROOT / "production/mount-animations-20261206/registrations.json"
REVIEW = HERE.relative_to(ROOT).as_posix() + "/review"


def point(pair):
    return {"x": pair[0], "y": pair[1]}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


# Each row: saddle, near hand, far hand, near foot/far foot if visible,
# local floor y, normalized saddle x, foreground pommel outline, observed pose.
DATA = {
    "series02-rhino-rider-attack": [
        ([215,110],[252,102],[275,92],None,None,468,289,[[243,123],[247,106],[261,92],[277,82],[288,82],[304,96],[308,108],[279,109],[253,129]],"Anticipation basse, quatre appuis, corne déjà légèrement inclinée."),
        ([253,136],[290,131],[313,121],None,None,468,296,[[278,148],[283,132],[299,119],[312,111],[326,116],[334,130],[334,140],[307,141],[286,155]],"Poussée brève du train arrière, tête et corne abaissées vers l’avant."),
        ([254,145],[291,145],[314,137],None,None,469,305,[[277,161],[289,146],[308,134],[322,132],[334,142],[336,153],[313,156],[291,169]],"Extension maximale de la poussée de corne, antérieurs bracés."),
        ([235,126],[273,121],[294,110],None,None,469,300,[[259,139],[269,119],[286,104],[300,104],[313,113],[317,127],[291,130],[272,145]],"Retour du cou, corne relevée et réception sur les antérieurs."),
        ([215,113],[252,102],[276,92],None,None,471,292,None,"Rééquilibrage, appui antérieur éloigné momentanément relevé."),
        ([212,111],[249,101],[273,91],None,None,472,289,None,"Reprise de la garde, retour des quatre appuis."),
    ],
    "series02-rhino-rider-hurt": [
        ([238,117],[275,106],[296,97],None,None,482,289,None,"Tension avant le choc, quatre appuis."),
        ([205,104],[242,89],[265,75],None,None,479,285,[[230,118],[239,89],[253,72],[270,64],[284,72],[291,87],[269,102],[246,122]],"Recul des épaules, tête et corne redressées."),
        ([202,145],[239,138],[261,121],None,None,478,282,[[226,159],[236,138],[250,119],[268,109],[281,115],[291,129],[267,147],[243,164]],"Fléchissement maximal, antérieur éloigné levé, antérieur proche en appui."),
        ([225,142],[262,134],[283,119],None,None,479,285,[[249,156],[260,134],[275,116],[287,108],[302,114],[311,128],[287,144],[267,160]],"Repose du membre éloigné et absorption du poids par les genoux."),
        ([222,119],[259,111],[280,101],None,None,478,287,None,"Redressement progressif et retour du museau vers l’avant."),
        ([216,117],[253,106],[274,98],None,None,479,289,None,"Appuis et garde rétablis."),
    ],
    "series02-biomech-rider-attack": [
        ([220,205],None,None,[202,335],[254,335],478,275,None,"Anticipation : cou incurvé vers l’arrière et postérieurs bracés."),
        ([208,212],None,None,[176,338],[233,339],476,282,None,"Ouverture de la mâchoire pendant l’avance du cou."),
        ([216,214],None,None,[173,338],[227,339],478,291,None,"Morsure : tête allongée vers l’avant, mâchoire refermée, antérieurs en appui."),
        ([211,205],None,None,[187,338],[241,337],476,284,None,"Retrait de la tête, antérieur proche fléchi et pied relevé."),
        ([210,205],None,None,[188,335],[245,334],480,278,None,"Cou redressé, reprise des appuis."),
        ([207,204],None,None,[181,336],[239,335],488,275,None,"Retour à la garde et aux quatre appuis."),
    ],
    "series02-biomech-rider-hurt": [
        ([247,205],None,None,[216,338],[273,340],483,275,None,"Appuis écartés et cou en tension."),
        ([248,203],None,None,[216,333],[270,337],483,271,None,"Recul du cou et flexion des antérieurs."),
        ([255,204],None,None,[224,338],[280,338],483,267,None,"Recul maximal, antérieur éloigné levé, queue en contrepoids."),
        ([255,205],None,None,[225,340],[279,341],488,270,None,"Repose des appuis et absorption de la charge."),
        ([234,204],None,None,[206,340],[262,341],485,273,None,"Redressement du cou et stabilisation du corps."),
        ([233,205],None,None,[204,340],[265,341],487,275,None,"Garde rétablie, quatre pieds au sol."),
    ],
}


def main():
    layout = json.loads(LAYOUT.read_text())
    rectangles = json.loads((HERE / "cell-rectangles.json").read_text())
    annotations = []
    for mount in layout["mounts"]:
        mount_id = mount["id"]
        # Existing contact boards are historical. The new boards record the
        # reviewed hand labels and the corrected rhinoceros near-flank contact.
        for clip in mount["clips"]:
            clip["contactReviewDirectory"] = REVIEW
        for clip_id in ("attack", "hurt"):
            key = mount_id + "-" + clip_id
            frames = []
            for index, row in enumerate(DATA[key]):
                saddle, near_hand, far_hand, near_foot, far_foot, floor, saddle_x, polygon, note = row
                sx, sy = saddle
                rhino = "rhino" in mount_id
                near_hand = near_hand or [sx + 36, sy - 18]
                far_hand = far_hand or [sx + 48, sy - 27]
                near_foot = near_foot or [sx - 50, sy + 166]
                far_foot = far_foot or [sx + 42, sy + 160]
                if polygon is None:
                    offsets = ([[24,9],[32,-16],[48,-31],[69,-31],[87,-15],[96,-2],[66,0],[38,13]] if rhino
                               else [[25,11],[30,-15],[40,-34],[57,-40],[63,-29],[53,-7],[55,6],[42,17]])
                    polygon = [[sx + dx, sy + dy] for dx, dy in offsets]
                anchors = {
                    "ground": point([sx + 320 - saddle_x, floor]),
                    "saddle": point(saddle),
                    "handBack": point(far_hand), "handFront": point(near_hand),
                    "footBack": point(far_foot), "footFront": point(near_foot),
                }
                frames.append({"id": f"frame-{index+1:02}", "rect": rectangles[key][index],
                               "anchors": anchors, "foregroundPolygons": [polygon], "poseNote": note})
            source = HERE / "raw" / (key + ".png")
            prompt = HERE / "prompts" / (key + ".txt")
            clip = {
                "id": clip_id, "loop": False, "fps": 10,
                "poseSource": "native-drawn-frames",
                "source": {"path": source.relative_to(ROOT).as_posix(), "sha256": digest(source), "role": "native-imagegen-output"},
                "prompt": {"path": prompt.relative_to(ROOT).as_posix(), "sha256": digest(prompt), "role": "exact-generation-prompt"},
                "alphaProcessing": {"cutoffBelow": 16, "opaqueAbove": 240},
                "registrationNote": "Translations entières uniquement. Sol pris sous les appuis visibles. Assise enregistrée dans un mouvement bref continu pour éliminer les écarts de mise en page de la planche ; aucun pixel rescalé, tourné ou repeint. Les mains sont repérées sur le pommeau ; les appuis rhinocéros restent interprétés.",
                "contactReviewDirectory": REVIEW, "previewDirectory": REVIEW,
                "frames": frames,
            }
            mount["clips"] = [c for c in mount["clips"] if c["id"] != clip_id] + [clip]
            annotations.append({"id": key, "coordinateSpace": "source cell local, before integer registration", "frames": frames})
    LAYOUT.write_text(json.dumps(layout, ensure_ascii=False, indent=2) + "\n")
    (HERE / "annotations.json").write_text(json.dumps({"artStatus": "generated-unvalidated", "frames": 24, "clips": annotations}, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"registeredClips": 4, "nativeFrames": 24, "reviewDirectory": REVIEW}))


if __name__ == "__main__":
    main()
