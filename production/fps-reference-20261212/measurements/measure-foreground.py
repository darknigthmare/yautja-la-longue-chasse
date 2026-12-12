"""Read-only measurements of native transparent foreground sources.

No image is cropped, repainted, resampled, or overwritten. Hand landmarks and
the rifle's apparent external spine are inspected 2D estimates; alpha/edge
measurements and source identity are reproduced from the original bytes.
"""
from collections import Counter
import hashlib
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent
SPECS = {
    'classic-rifle': {
        'mode': 'rifle',
        'originalGenerationPath': '/workspace/generated_images/exec-dc689944-6e85-4370-9e76-cd15e930cf73.png',
        'sourceAim': [366, 681],
        'sourceAimMeaning': 'Declared layout anchor one full apparent axis step beyond the front point. It is not a painted point, a certified internal bore, or proof of the true 3D vanishing distance.',
        'sourceAimDerivation': {'formula': 'muzzle + 1 * (muzzle - rear)', 'coefficient': 1},
        'recommendedAuthoredRotationRadians': 0.3,
        'sourceBore': {'rear': [542, 767], 'muzzle': [454, 724], 'uncertaintyPx': 14,
                       'scope': 'Inspected apparent axis of the narrow ribbed upper spine in the authored perspective image; does not certify mechanical muzzle depth or franchise dimensions.'},
        'hands': {
            'left': {'grip': [493, 946], 'wrist': [351, 1067],
                     'cutBoundary': [[0, 1445], [0, 1535], [321, 1535]],
                     'contactMeaning': 'Visible forward-handle clasp centre; fingers and thumb surround the green forward grip.'},
            'right': {'grip': [700, 1140], 'wrist': [828, 1275],
                      'cutBoundary': [[756, 1535], [1023, 1535], [1023, 1393]],
                      'contactMeaning': 'Rear-handle clasp centre under the curled hand; the contact is partly occluded by fingers.'},
        },
        'landmarkUncertaintyPx': 18,
    },
    'classic-computer': {
        'mode': 'wrist-computer',
        'originalGenerationPath': '/workspace/generated_images/exec-d3ff9a06-a87b-4356-b218-f0384b9b249a.png',
        'sourceAim': [512, 600],
        'sourceAimMeaning': 'Authored body-relative layout anchor in transparent space; it is not a weapon bore or measured target.',
        'hands': {
            'left': {'grip': [426, 780], 'wrist': [295, 874],
                     'cutBoundary': [[0, 1339], [0, 1535], [254, 1535]],
                     'contactMeaning': 'Curled left palm and anatomical wrist; computer is mounted to this forearm, not held as a separate object.'},
            'right': {'grip': [567, 1270], 'wrist': [766, 1350],
                      'interactionTip': [322, 1157],
                      'cutBoundary': [[684, 1535], [1023, 1535], [1023, 1533]],
                      'contactMeaning': 'Right palm anchor is distinct from the index tip touching the left computer button.'},
        },
        'landmarkUncertaintyPx': 18,
    },
    'classic-wristblades': {
        'mode': 'wristblades',
        'originalGenerationPath': '/workspace/generated_images/exec-21c0dec8-f13b-4936-8886-c02af00fa445.png',
        'sourceAim': [450, 720],
        'sourceAimMeaning': 'Declared melee layout anchor in transparent space; the blades may extend above this point. It is not a firearm bore.',
        'hands': {
            'left': {'grip': [280, 1060], 'wrist': [169, 1195],
                     'cutBoundary': [[0, 1492], [0, 1535], [233, 1535]],
                     'contactMeaning': 'Free curved left palm, not a held object.'},
            'right': {'grip': [545, 1010], 'wrist': [660, 1140],
                      'cutBoundary': [[703, 1535], [1023, 1535], [1023, 1494]],
                      'contactMeaning': 'Closed right fist beyond a mounted two-blade housing; wrist location is estimated beneath attached gauntlet hardware and is not fully exposed.'},
        },
        'landmarkUncertaintyPx': 22,
    },
    'classic-medicomp': {
        'mode': 'medicomp',
        'originalGenerationPath': '/workspace/generated_images/exec-322015e6-14b5-4fbf-9a90-ed22860b5cee.png',
        'sourceAim': [512, 600],
        'sourceAimMeaning': 'Declared body-relative layout anchor in transparent space. The paired tools depict an adaptation of the existing healing action, not new equipped weapons.',
        'hands': {
            'left': {'grip': [372, 942], 'wrist': [254, 1088],
                     'cutBoundary': [[0, 1535], [241, 1535]],
                     'contactMeaning': 'Ribbed medical applicator grip centre within curled fingers; contact is partly hidden by the closed hand.'},
            'right': {'grip': [649, 944], 'wrist': [789, 1090],
                      'cutBoundary': [[784, 1535], [1023, 1535], [1023, 1528]],
                      'contactMeaning': 'Opposite ribbed applicator grip within curled fingers; the blue curved tip is a visual medical-tool study.'},
        },
        'landmarkUncertaintyPx': 18,
    },
    'avp-rifle': {
        'family': 'avp', 'mode': 'rifle',
        'originalGenerationPath': '/workspace/generated_images/exec-38c7a263-0f89-442d-8206-b846455a6ef3.png',
        'sourceAim': [364, 681],
        'sourceAimMeaning': 'Declared layout anchor one full apparent axis step beyond the front point. It is not a painted point, a certified internal bore, or proof of the true 3D vanishing distance.',
        'sourceAimDerivation': {'formula': 'muzzle + 1 * (muzzle - rear)', 'coefficient': 1},
        'recommendedAuthoredRotationRadians': 0.3,
        'sourceBore': {'rear': [542, 765], 'muzzle': [453, 723], 'uncertaintyPx': 14,
                       'scope': 'Independently inspected apparent axis of the narrow ribbed upper spine in the AvP-family authored perspective image; does not certify mechanical muzzle depth or franchise dimensions.'},
        'hands': {
            'left': {'grip': [491, 946], 'wrist': [352, 1065],
                     'cutBoundary': [[0, 1461], [0, 1535], [305, 1535]],
                     'contactMeaning': 'Visible forward-handle clasp centre in this source; fingers and thumb surround the green forward grip.'},
            'right': {'grip': [700, 1137], 'wrist': [825, 1270],
                      'cutBoundary': [[762, 1535], [1023, 1535], [1023, 1413]],
                      'contactMeaning': 'Rear-handle clasp centre under the curled hand; the contact is partly occluded by fingers.'},
        },
        'landmarkUncertaintyPx': 18,
    },
    'avp-computer': {
        'family': 'avp', 'mode': 'wrist-computer',
        'originalGenerationPath': '/workspace/generated_images/exec-fbd492d0-357e-4f02-8dc7-88ee428e5e16.png',
        'sourceAim': [512, 600],
        'sourceAimMeaning': 'Authored body-relative layout anchor in transparent space; it is not a weapon bore or measured target.',
        'hands': {
            'left': {'grip': [423, 777], 'wrist': [296, 877],
                     'cutBoundary': [[0, 1376], [0, 1535], [250, 1535]],
                     'contactMeaning': 'Curled left palm and wrist in this independently inspected source; terminal is mounted to the forearm.'},
            'right': {'grip': [567, 1267], 'wrist': [762, 1350],
                      'interactionTip': [319, 1154],
                      'cutBoundary': [[690, 1535], [1023, 1535], [1023, 1526]],
                      'contactMeaning': 'Right palm anchor is distinct from the index tip touching the left computer button.'},
        },
        'landmarkUncertaintyPx': 18,
    },
    'avp-wristblades': {
        'family': 'avp', 'mode': 'wristblades',
        'originalGenerationPath': '/workspace/generated_images/exec-0c5fc3e2-bb15-4ebc-9bdc-a9fda9cbff0f.png',
        'sourceAim': [450, 720],
        'sourceAimMeaning': 'Declared melee layout anchor in transparent space; the blades may extend above this point. It is not a firearm bore.',
        'hands': {
            'left': {'grip': [286, 1065], 'wrist': [198, 1192],
                     'cutBoundary': [[0, 1490], [0, 1535], [239, 1535]],
                     'contactMeaning': 'Free extended left palm, not a held object; this pose differs from the curled Classic free hand.'},
            'right': {'grip': [545, 1009], 'wrist': [647, 1130],
                      'cutBoundary': [[703, 1535], [1023, 1535], [1023, 1499]],
                      'contactMeaning': 'Closed right fist beyond a mounted two-blade housing; wrist location is estimated beneath attached gauntlet hardware.'},
        },
        'landmarkUncertaintyPx': 22,
    },
    'avp-medicomp': {
        'family': 'avp', 'mode': 'medicomp',
        'originalGenerationPath': '/workspace/generated_images/exec-2c74190e-efb1-4fee-a205-824084c45599.png',
        'sourceAim': [512, 600],
        'sourceAimMeaning': 'Declared body-relative layout anchor in transparent space. The paired tools depict an adaptation of the existing healing action, not new equipped weapons.',
        'hands': {
            'left': {'grip': [373, 943], 'wrist': [248, 1083],
                     'cutBoundary': [[0, 1525], [0, 1535], [246, 1535]],
                     'contactMeaning': 'Ribbed medical applicator grip centre within curled fingers; contact is partly hidden by the closed hand.'},
            'right': {'grip': [648, 944], 'wrist': [785, 1083],
                      'cutBoundary': [[779, 1535], [1023, 1535], [1023, 1488]],
                      'contactMeaning': 'Opposite ribbed applicator grip within curled fingers; the blue curved tip is a visual medical-tool study.'},
        },
        'landmarkUncertaintyPx': 18,
    },
    'feral-rifle': {
        'family': 'feral', 'mode': 'rifle',
        'originalGenerationPath': '/workspace/generated_images/exec-3b245a68-f0a5-4463-aede-83eb0f20e2c0.png',
        'sourceAim': [364, 524],
        'sourceAimMeaning': 'Declared layout anchor one full apparent axis step beyond the front point. It is not a painted point, a certified internal bore, or proof of the true 3D vanishing distance.',
        'sourceAimDerivation': {'formula': 'muzzle + 1 * (muzzle - rear)', 'coefficient': 1},
        'recommendedAuthoredRotationRadians': 0.3,
        'sourceBore': {'rear': [544, 608], 'muzzle': [454, 566], 'uncertaintyPx': 14,
                       'scope': 'Independently inspected apparent axis of the narrow ribbed upper spine in the Feral-family authored perspective image. Weapon and hands sit about160px higher than Classic; no inherited Y coordinates or certified mechanical bore.'},
        'hands': {
            'left': {'grip': [493, 789], 'wrist': [352, 909],
                     'cutBoundary': [[0, 1329], [0, 1535], [268, 1535]],
                     'contactMeaning': 'Visible forward-handle clasp centre in this source; fingers and thumb surround the green forward grip.'},
            'right': {'grip': [700, 980], 'wrist': [825, 1110],
                      'cutBoundary': [[749, 1535], [1023, 1535], [1023, 1274]],
                      'contactMeaning': 'Rear-handle clasp centre under the curled hand; the contact is partly occluded by fingers.'},
        },
        'landmarkUncertaintyPx': 18,
    },
    'feral-computer': {
        'family': 'feral', 'mode': 'wrist-computer',
        'originalGenerationPath': '/workspace/generated_images/exec-9d1f4713-233e-455c-909c-0200e441c4ea.png',
        'sourceAim': [512, 600],
        'sourceAimMeaning': 'Authored body-relative layout anchor in transparent space; it is not a weapon bore or measured target.',
        'hands': {
            'left': {'grip': [423, 777], 'wrist': [296, 877],
                     'cutBoundary': [[0, 1429], [0, 1535], [264, 1535]],
                     'contactMeaning': 'Curled left palm and wrist in this independently inspected source; terminal is mounted to the forearm.'},
            'right': {'grip': [568, 1269], 'wrist': [764, 1354],
                      'interactionTip': [319, 1155],
                      'cutBoundary': [[701, 1535], [1011, 1535]],
                      'contactMeaning': 'Right palm anchor is distinct from the index tip touching the left computer button. This forearm leaves only through the bottom; no right-edge cut or opaque corner is invented.'},
        },
        'landmarkUncertaintyPx': 18,
    },
    'feral-wristblades': {
        'family': 'feral', 'mode': 'wristblades',
        'originalGenerationPath': '/workspace/generated_images/exec-62ffd700-3f61-4c4d-91f7-f31efb2f3e0e.png',
        'sourceAim': [450, 720],
        'sourceAimMeaning': 'Declared melee layout anchor in transparent space; the blades may extend above this point. It is not a firearm bore.',
        'hands': {
            'left': {'grip': [286, 1064], 'wrist': [199, 1186],
                     'cutBoundary': [[0, 1487], [0, 1535], [239, 1535]],
                     'contactMeaning': 'Free curved left palm, not a held object; landmarks were inspected on the pale scaled Feral-family source.'},
            'right': {'grip': [546, 1011], 'wrist': [651, 1137],
                      'cutBoundary': [[702, 1535], [1023, 1535], [1023, 1488]],
                      'contactMeaning': 'Closed right fist beyond a mounted two-blade housing; wrist location is estimated beneath attached gauntlet hardware.'},
        },
        'landmarkUncertaintyPx': 22,
    },
    'feral-medicomp': {
        'family': 'feral', 'mode': 'medicomp',
        'originalGenerationPath': '/workspace/generated_images/exec-81f43438-a44e-488f-9645-8e48ab7df27d.png',
        'sourceAim': [512, 600],
        'sourceAimMeaning': 'Declared body-relative layout anchor in transparent space. The paired tools depict an adaptation of the existing healing action, not new equipped weapons.',
        'hands': {
            'left': {'grip': [372, 943], 'wrist': [249, 1088],
                     'cutBoundary': [[0, 1525], [0, 1535], [256, 1535]],
                     'contactMeaning': 'Ribbed medical applicator grip centre within curled fingers; contact is partly hidden by the closed hand.'},
            'right': {'grip': [650, 944], 'wrist': [788, 1086],
                      'cutBoundary': [[767, 1535], [1023, 1535], [1023, 1509]],
                      'contactMeaning': 'Opposite ribbed applicator grip within curled fingers; the blue curved tip is a visual medical-tool study.'},
        },
        'landmarkUncertaintyPx': 18,
    },
}


def ranges(values):
    result = []
    for value in values:
        if result and value == result[-1][1] + 1:
            result[-1][1] = value
        else:
            result.append([value, value])
    return result


def measure(key, spec):
    src = f'/game/assets/fps/reference-v1/{key}.png'
    path = ROOT / ('public' + src)
    raw = path.read_bytes()
    image = Image.open(path).convert('RGBA')
    alpha = image.getchannel('A')
    width, height = image.size
    histogram = Counter(alpha.get_flattened_data())
    edges = {}
    for threshold in (16, 200):
        edges[str(threshold)] = {
            'left': ranges(y for y in range(height) if alpha.getpixel((0, y)) >= threshold),
            'right': ranges(y for y in range(height) if alpha.getpixel((width - 1, y)) >= threshold),
            'top': ranges(x for x in range(width) if alpha.getpixel((x, 0)) >= threshold),
            'bottom': ranges(x for x in range(width) if alpha.getpixel((x, height - 1)) >= threshold),
        }
    hands = spec['hands']
    for hand in hands.values():
        hand['alphaWitnesses'] = {name: alpha.getpixel(tuple(hand[name]))
                                  for name in ('grip', 'wrist', 'interactionTip') if name in hand}
        hand['cutBoundaryAlpha'] = [alpha.getpixel(tuple(p)) for p in hand['cutBoundary']]
        assert hand['alphaWitnesses']['grip'] >= 200 and hand['alphaWitnesses']['wrist'] >= 200
        assert all(value >= 16 for value in hand['cutBoundaryAlpha'])
    segments = [(a, b) for hand in hands.values()
                for a, b in zip(hand['cutBoundary'], hand['cutBoundary'][1:])]
    actual_edge_pixels = ({(0, y) for y in range(height) if alpha.getpixel((0, y)) >= 16} |
                          {(width - 1, y) for y in range(height) if alpha.getpixel((width - 1, y)) >= 16} |
                          {(x, 0) for x in range(width) if alpha.getpixel((x, 0)) >= 16} |
                          {(x, height - 1) for x in range(width) if alpha.getpixel((x, height - 1)) >= 16})

    def on_segment(point, start, end):
        dx, dy = end[0] - start[0], end[1] - start[1]
        px, py = point[0] - start[0], point[1] - start[1]
        return (dx * py - dy * px == 0 and
                min(start[0], end[0]) <= point[0] <= max(start[0], end[0]) and
                min(start[1], end[1]) <= point[1] <= max(start[1], end[1]))

    missing_edge_pixels = [point for point in actual_edge_pixels
                           if not any(on_segment(point, a, b) for a, b in segments)]
    assert not missing_edge_pixels, (key, missing_edge_pixels[:10])
    bore = spec.get('sourceBore')
    if bore:
        ax, ay = bore['rear']; bx, by = bore['muzzle']; cx, cy = spec['sourceAim']
        cross = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
        beyond = (cx - bx) * (bx - ax) + (cy - by) * (by - ay)
        assert cross == 0 and beyond > 0
        bore['alphaWitnesses'] = {name: alpha.getpixel(tuple(bore[name])) for name in ('rear', 'muzzle')}
        bore['sourceAimCollinearityCross'] = cross
        bore['sourceAimBeyondMuzzleDot'] = beyond
    result = {
        'schema': 1, 'status': 'generated-unvalidated',
        'depiction': 'original-viewmodel-study-not-certified-1to1',
        'src': src, 'width': width, 'height': height, 'crop': [0, 0, width, height],
        'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest(),
        'originalGenerationPath': spec['originalGenerationPath'],
        'byteIdenticalToGeneration': raw == Path(spec['originalGenerationPath']).read_bytes(),
        'alphaAudit': {'thresholdForCompleteVisibleCuts': 16, 'transparentPixels': histogram[0],
                       'alphaGe200Pixels': sum(n for value, n in histogram.items() if value >= 200),
                       'maxAlpha': max(histogram), 'edgeRanges': edges,
                       'actualBorderPixelsAtThreshold': len(actual_edge_pixels),
                       'unrepresentedBorderPixels': len(missing_edge_pixels)},
        **{key: value for key, value in spec.items() if key != 'originalGenerationPath'},
        'limits': ['Landmarks are inspected 2D estimates from the generated study, not certified anatomy or franchise dimensions.',
                   'Both actual L-shaped boundary paths include their opaque corner; two endpoints alone are insufficient after rotation.',
                   'Technical alpha identity does not establish a correct in-game composition; the complete foreground still needs viewport review.'],
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f'{key}.json').write_text(json.dumps(result, indent=2) + '\n')
    print(key, result['sha256'], width, height)
    return result


measured = [measure(key, spec) for key, spec in SPECS.items()]
assert len({entry['sha256'] for entry in measured}) == len(measured)
index = {
    'schema': 1, 'measurementIntegrityPassed': True,
    'artisticCertification': False, 'inGameQualification': False,
    'activeSources': len(measured), 'distinctSourceSha256': len({entry['sha256'] for entry in measured}),
    'handContacts': len(measured) * 2,
    'completeCutPaths': len(measured) * 2,
    'cutPathSegments': sum(len(hand['cutBoundary']) - 1 for entry in measured for hand in entry['hands'].values()),
    'apparentExternalBoreStudies': sum('sourceBore' in entry for entry in measured),
    'allNativeBytesPreserved': all(entry['byteIdenticalToGeneration'] for entry in measured),
    'allVisibleBorderPixelsRepresented': all(entry['alphaAudit']['unrepresentedBorderPixels'] == 0 for entry in measured),
    'scope': 'Read-only source identity, alpha and complete border-cut integrity. Hand landmarks are inspected 2D estimates; no anatomy, gameplay, all-angle perspective or franchise1:1 certification.',
    'measurements': {key: {'file': f'{key}.json', 'sourceSha256': entry['sha256']} for key, entry in zip(SPECS, measured)},
    'reproduce': ['python3 production/fps-reference-20261212/measurements/measure-foreground.py',
                  'python3 production/fps-reference-20261212/measurements/study-foreground-layout.py classic',
                  'python3 production/fps-reference-20261212/measurements/study-foreground-layout.py avp',
                  'python3 production/fps-reference-20261212/measurements/study-foreground-layout.py feral'],
}
(OUT / 'measurement-index.json').write_text(json.dumps(index, indent=2) + '\n')
