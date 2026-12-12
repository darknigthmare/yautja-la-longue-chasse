"""Pure affine feasibility study; does not execute or qualify the game renderer."""
import json
import math
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent


def segment_intersects_rect(a, b, rect):
    t0, t1 = 0., 1.
    dx, dy = b[0] - a[0], b[1] - a[1]
    for u, v in [(-dx, a[0] - rect[0]), (dx, rect[2] - a[0]),
                 (-dy, a[1] - rect[1]), (dy, rect[3] - a[1])]:
        if abs(u) < 1e-12:
            if v < 0:
                return False
        else:
            t = v / u
            if u < 0:
                t0 = max(t0, t)
            else:
                t1 = min(t1, t)
            if t0 > t1:
                return False
    return True


family = sys.argv[1] if len(sys.argv) > 1 else 'classic'
assert family in ['classic', 'avp', 'feral']
cases = []
for key in [f'{family}-{mode}' for mode in ['rifle', 'computer', 'wristblades', 'medicomp']]:
    if not (OUT / f'{key}.json').exists():
        continue
    source = json.loads((OUT / f'{key}.json').read_text())
    rotation = source.get('recommendedAuthoredRotationRadians', 0)
    cosine, sine = math.cos(rotation), math.sin(rotation)
    source_aim = source['sourceAim']
    for width, height in [(640, 480), (1280, 720), (390, 844)]:
        aim = [width * .5, height * .44]
        margin = 8 * min(width / 390, height / 520)

        def transformed(point, scale):
            x, y = point[0] - source_aim[0], point[1] - source_aim[1]
            return [aim[0] + scale * (cosine * x - sine * y),
                    aim[1] + scale * (sine * x + cosine * y)]

        def candidate(scale):
            hands = {}
            for side, hand in source['hands'].items():
                grip = transformed(hand['grip'], scale)
                boundary = [transformed(point, scale) for point in hand['cutBoundary']]
                visible = margin < grip[0] < width - margin and margin < grip[1] < height - margin
                conservative = (all(p[1] > height + margin for p in boundary) or
                                all(p[0] < -margin for p in boundary) or
                                all(p[0] > width + margin for p in boundary))
                segments_outside = not any(segment_intersects_rect(a, b, [-margin, -margin, width + margin, height + margin])
                                           for a, b in zip(boundary, boundary[1:]))
                hands[side] = {'grip': grip, 'wrist': transformed(hand['wrist'], scale),
                               'cutBoundary': boundary, 'gripVisible': visible,
                               'allCutVerticesOutsideOneEdge': conservative,
                               'completeCutSegmentsOutside': segments_outside}
            return {'scale': scale, 'hands': hands,
                    'conservativePass': all(h['gripVisible'] and h['allCutVerticesOutsideOneEdge'] for h in hands.values()),
                    'segmentPass': all(h['gripVisible'] and h['completeCutSegmentsOutside'] for h in hands.values())}

        base = width / source['crop'][2]
        samples = [candidate(i / 1000) for i in range(10, int(base * 2.5 * 1000) + 1)]
        conservative = [sample for sample in samples if sample['conservativePass']]
        all_segments = [sample for sample in samples if sample['segmentPass']]
        chosen = min(conservative, key=lambda x: abs(x['scale'] - base)) if conservative else None
        cases.append({'source': source['src'], 'sourceSha256': source['sha256'],
                      'width': width, 'height': height, 'sourceAim': source_aim,
                      'rotationRadians': rotation, 'aimPixels': aim, 'margin': margin,
                      'scope': 'Grid1e-3 feasibility only. In-game scale solver and visual composition are not qualified by this mathematical study.',
                      'conservativeScaleInterval': [conservative[0]['scale'], conservative[-1]['scale']] if conservative else None,
                      'segmentScaleInterval': [all_segments[0]['scale'], all_segments[-1]['scale']] if all_segments else None,
                      'chosenClosestToWidthBase': chosen})

(OUT / f'{family}-layout-feasibility.json').write_text(json.dumps({'schema': 1, 'cases': cases}, indent=2) + '\n')
for case in cases:
    print(case['source'].split('/')[-1], case['width'], case['height'],
          'scales', case['conservativeScaleInterval'],
          'closest', case['chosenClosestToWidthBase']['scale'] if case['chosenClosestToWidthBase'] else None)
