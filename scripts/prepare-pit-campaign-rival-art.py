"""Prepare native PIT plates and 24 rig poses from the project's full-body campaign drawings."""
import argparse
import hashlib
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

ROOT = Path(__file__).resolve().parents[1]
ROSTER = ROOT / 'app/game/data/pitCampaignRivals.json'
WIDTH, HEIGHT, GROUND = 256, 264, 248
# Poses correspond to pitCampaignRivalMotion.ts. Displacements are measured in atlas pixels.
# Each tuple: torso lean, hip drop, lead-hand reach and lift, trailing-hand reach, stride, knee bend.
POSES = [
    (0,0,0,0,0,0,0), (1,-2,2,2,0,0,0), (-1,2,-1,1,1,0,1),
    (4,2,5,4,-6,9,3), (2,-1,-5,2,7,-9,4), (-3,3,-4,6,5,-6,2), (-4,0,5,2,-4,7,3),
    (-4,5,-7,16,9,0,5), (-2,7,-10,22,11,0,7), (4,25,3,7,4,0,18), (-3,25,-7,18,9,0,20),
    (3,-4,6,10,-5,6,12), (-4,2,-4,8,7,-8,10),
    (-7,5,-8,9,-4,-2,5), (11,6,25,11,-9,5,5), (3,4,8,4,-4,2,3),
    (-11,12,-12,13,5,-5,8), (17,9,33,8,-11,8,5), (9,8,18,20,8,5,6),
    (-6,10,-8,16,12,-2,9), (14,7,27,16,-4,5,7),
    (-12,8,-9,1,6,-3,7), (12,15,18,20,14,4,12), (0,0,0,0,0,0,0),
]
Y, X = np.indices((HEIGHT, WIDTH), dtype=np.float32)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def save_webp(image, path, quality):
    image.save(path, 'WEBP', quality=quality, method=4, alpha_quality=100)
    return path.read_bytes()


def render_rival(rival, cache):
    art = rival['art']
    src = cache / (rival['id'] + '.png') if cache else ROOT / 'public' / art['source'].lstrip('/')
    raw = src.read_bytes()
    if art.get('sourceSha256') and digest(raw) != art['sourceSha256']:
        raise ValueError('Campaign source changed: ' + str(src))
    with Image.open(src) as image:
        source_width, source_height = image.size
        original = image.convert('RGBA')
    alpha = original.getchannel('A').point(lambda a: 0 if a <= 9 else a)
    original.putalpha(alpha)
    original = original.crop(alpha.point(lambda a: 255 if a >= 24 else 0).getbbox())
    # The atlas anchor is the midpoint of the foot contact, not the centre of an asymmetric weapon.
    original.thumbnail((180, 218), Image.Resampling.LANCZOS)
    iw, ih = original.size
    lower = np.asarray(original)[-max(3, ih // 35):, :, 3]
    xs = np.where(lower > 80)[1]
    sole = round(float(np.median(xs))) if xs.size else iw // 2
    left = min(WIDTH - iw - 25, max(24, WIDTH // 2 - sole))
    top = GROUND - ih
    canvas = Image.new('RGBA', (WIDTH, HEIGHT))
    canvas.alpha_composite(original, (left, top))
    directory = ROOT / 'public/game/the-pit/campaign-rivals' / rival['id']
    directory.mkdir(parents=True, exist_ok=True)
    stance = save_webp(canvas, directory / 'stance.webp', 94)
    # Head, chest, and signature shoulder shapes stay readable in a 96-pixel roster tile.
    skull = left + int(art.get('headX', .52) * iw)
    portrait = canvas.crop((skull-49, top-3, skull+47, top+93))
    icon = save_webp(portrait, directory / 'portrait.webp', 92)

    ax, ay = (X-left)/iw, (Y-top)/ih
    def weight(cx, cy, rx, ry):
        return np.exp(-((ax-cx)/rx)**2 - ((ay-cy)/ry)**2)
    upper = np.clip((.9-ay)/.68, 0, 1)
    knee = weight(.5,.72,.56,.23)
    lead = weight(.83, art.get('leadHandY',.53), .23,.21)
    back = weight(.22, art.get('rearHandY',.54), .21,.19)
    # Long tools follow the wrist. Four-arm lineages retain both independent arm pairs.
    if art.get('shaft'):
        lead = np.maximum(lead, weight(.91,.44,.11,.55))
    if rival['race'] == 'Quatre-bras':
        back = np.maximum(back, .8*weight(.2,.35,.18,.15))
        lead = np.maximum(lead, .8*weight(.86,.32,.18,.15))
    legs = np.tanh((ax-.49)*8) * np.clip((ay-.46)/.48,0,1)
    pixels = np.array(canvas.convert('RGBa'), dtype=np.float32)
    sheet = Image.new('RGBA', (WIDTH*6, HEIGHT*4))
    for i,(lean,drop,reach,lift,off,stride,bend) in enumerate(POSES):
        if i == 23:
            prone = original.rotate(77, resample=Image.Resampling.BICUBIC, expand=True)
            frame = Image.new('RGBA', (WIDTH, HEIGHT))
            frame.alpha_composite(prone, ((WIDTH-prone.width)//2, GROUND-prone.height))
        else:
            dx = lean*upper + reach*lead + off*back + stride*legs + bend*.23*knee
            dy = drop*upper - lift*lead - abs(off)*.25*back + bend*knee - abs(stride)*.35*np.maximum(legs,0)
            points = (Y-dy, X-dx)
            rgba = np.stack([map_coordinates(pixels[:,:,i], points, order=1, mode='constant') for i in range(4)],axis=-1)
            frame = Image.fromarray(np.uint8(rgba), 'RGBa').convert('RGBA')
        sheet.alpha_composite(frame, ((i%6)*WIDTH, (i//6)*HEIGHT))
    motion = save_webp(sheet, directory/'motion.webp', 82)
    art.update(width=WIDTH,height=HEIGHT,pivot=[left+sole,GROUND],bodyTopY=top,nativeFacing='right',
               sha256=digest(stance),portraitSha256=digest(icon),portraitBytes=len(icon),
               motion=art['src'].replace('stance.webp','motion.webp'),motionSha256=digest(motion),
               sourceSha256=digest(raw),sourceWidth=source_width,sourceHeight=source_height)
    return rival


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-cache',type=Path,help='Directory of source PNGs named by fighter ID')
    args=parser.parse_args()
    roster=json.loads(ROSTER.read_text())
    with ThreadPoolExecutor(max_workers=4) as pool:
        roster=list(pool.map(lambda r: render_rival(r,args.source_cache),roster))
    ROSTER.write_text(json.dumps(roster,ensure_ascii=False,indent=2)+'\n')
