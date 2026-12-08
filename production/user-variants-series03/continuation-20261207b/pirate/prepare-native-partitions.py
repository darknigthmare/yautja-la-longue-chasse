"""Partition visible Pirate kit pixels; never paint or invent occluded surfaces."""
from pathlib import Path
import hashlib
import json

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

PROD = Path(__file__).resolve().parents[2]
REPORT = Path(__file__).resolve().parent
IDENT = 'series03-phg-halfmask-jade-sash'
MASTER = PROD / 'generated' / f'{IDENT}-kit-20261207b.png'
ALIAS = PROD / 'generated' / f'{IDENT}-kit.png'


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def components(alpha):
    labels, count = ndimage.label(alpha >= 16, np.ones((3, 3)))
    sizes = np.bincount(labels.ravel())
    sizes[0] = 0
    return labels, count, sizes


def normalized(image):
    array = np.array(image.convert('RGBA'))
    array[array[:, :, 3] < 16] = 0
    array[:, :, 3][array[:, :, 3] > 240] = 255
    return Image.fromarray(array)


image = normalized(Image.open(MASTER))
assert MASTER.read_bytes() == ALIAS.read_bytes(), 'Legacy alias must remain byte-identical'
partitions = [
    {
        'id': 'mask-and-eyepatch', 'crop': [1019, 28, 160, 205],
        'selected': 'eyepatch', 'remainder': 'halfmask',
        'polygon': [[1025,24],[1046,30],[1088,53],[1122,78],[1135,75],
                    [1155,79],[1167,86],[1170,96],[1161,105],[1144,112],
                    [1125,113],[1112,107],[1108,96],[1111,88],[1080,65],
                    [1044,45],[1025,35]],
        'remainderComponentsToKeep': 1,
        'limitation': 'Only visible eyepatch/strap and mask pixels are separated. Metal hidden under the eyepatch is not reconstructed.'
    },
    {
        'id': 'belt-and-jade-drape', 'crop': [1197, 536, 315, 336],
        'selected': 'jade-sash', 'remainder': 'belt',
        'polygon': [[1354,549],[1368,546],[1380,547],[1396,549],[1405,554],
                    [1408,564],[1409,582],[1410,605],[1412,635],[1414,660],
                    [1417,680],[1419,699],[1512,699],[1512,872],[1197,872],
                    [1197,699],[1357,699],[1356,680],[1358,660],[1360,640],
                    [1360,620],[1361,601],[1361,580],[1358,563]],
        'remainderComponentsToKeep': 2,
        'limitation': 'The hanging jade drape and its visible knot are separate. The narrow horizontal jade waist strip remains with the belt; occluded belt surfaces are not invented. The belt and pouch have a native transparent interval behind the drape.'
    }
]
derivatives = []
for spec in partitions:
    x, y, w, h = spec['crop']
    source = np.array(image.crop((x, y, x + w, y + h)))
    polygon_mask = Image.new('1', (w, h))
    ImageDraw.Draw(polygon_mask).polygon([(px - x, py - y) for px, py in spec['polygon']], fill=1)
    selected = np.array(polygon_mask, dtype=bool)
    # Keep the native main mask (or the belt and pouch) together. Residual
    # detached strap/cloth fringe pixels belong to the selected object.
    remaining_alpha = source[:, :, 3].copy()
    remaining_alpha[selected] = 0
    labels, _, sizes = components(remaining_alpha)
    largest = np.argsort(sizes)[-spec['remainderComponentsToKeep']:]
    remaining_component = np.isin(labels, largest) & (labels != 0)
    remaining_neighborhood = ndimage.binary_dilation(remaining_component, iterations=1)
    selected |= (source[:, :, 3] > 0) & ~remaining_neighborhood
    rebuilt = Image.new('RGBA', (w, h))
    pieces = []
    for name, mask in [(spec['selected'], selected), (spec['remainder'], ~selected)]:
        piece_array = source.copy()
        piece_array[~mask] = 0
        untrimmed = Image.fromarray(piece_array)
        rebuilt.alpha_composite(untrimmed)
        bounds = untrimmed.getchannel('A').getbbox()
        piece = untrimmed.crop(bounds)
        path = PROD / 'generated' / f'{IDENT}-{name}-20261207b.png'
        piece.save(path)
        _, count, sizes = components(np.array(piece)[:, :, 3])
        record = {
            'id': name, 'path': str(path.relative_to(PROD)),
            'sourceCropXYWH': [x + bounds[0], y + bounds[1], piece.width, piece.height],
            'trimWithinGroupXYXY': list(bounds), 'size': list(piece.size),
            'sha256': sha(path), 'bytes': path.stat().st_size,
            'visiblePixels': int((np.array(piece)[:, :, 3] >= 16).sum()),
            'components': int(count), 'largestComponentPixels': int(sizes.max()),
        }
        derivatives.append(record)
        pieces.append(record)
    error = int(np.abs(np.array(rebuilt).astype(int) - source.astype(int)).max())
    assert error == 0, f'{spec["id"]}: native pixel partition changed source'
    spec['reconstructionMaxRGBAError'] = error
    spec['pieces'] = pieces

receipt = {
    'subjectId': IDENT, 'source': str(MASTER.relative_to(PROD.parents[1])),
    'sourceSha256': sha(MASTER), 'kitAlias': str(ALIAS.relative_to(PROD.parents[1])),
    'aliasBytesEqual': True,
    'method': 'Native alpha normalization (<16 to zero, >240 to 255), explicit polygon partition with component ownership, crop only. No recoloring, resampling, repaint or hidden-surface fill. Complementary pixel masks reconstruct each normalized original group exactly.',
    'reproductionScript': str(Path(__file__).resolve().relative_to(PROD.parents[1])),
    'partitions': partitions, 'derivatives': derivatives,
    'status': 'native-partitions-technically-verified-art-review-pending',
    'artStatus': 'generated-unvalidated', 'canonicalFidelity': 'not-certified-1-to-1',
}
(REPORT / 'native-partitions.json').write_text(json.dumps(receipt, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'pieces': [{k: p[k] for k in ['id', 'size', 'components', 'visiblePixels']} for p in derivatives], 'nativeReconstructionError': 0}))
