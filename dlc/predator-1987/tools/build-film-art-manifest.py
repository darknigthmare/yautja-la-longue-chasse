"""Index existing PNGs without editing their pixels or upgrading artistic approval."""
import hashlib
import json
import math
from pathlib import Path
from PIL import Image

PACK = Path(__file__).resolve().parents[1] / 'v0.4.0'
LABELS = {
    'huey-bell212': 'Bell 212 / UH-1N — arrivée et extraction',
    'bell206-jetranger': 'Bell 206 JetRanger — poste côtier',
    'beach-coast': 'Plage et baie de l’arrivée',
    'heliport-ground': 'Plateforme de l’héliport',
    'canvas-truck': 'Camion militaire bâché de la base',
    'palapa-command-post': 'Palapa du poste de Phillips',
    'military-jeep': 'Jeep du poste côtier',
    'palm-tree': 'Palmier côtier',
    'civilian-adult': 'Habitant adulte — poste côtier',
    'civilian-young': 'Jeune habitant en T-shirt blanc',
    'dutch-civilian': 'Dutch — polo rouge',
    'mac-civilian': 'Mac — costume',
    'blain-civilian': 'Blain — T-shirt noir et jean',
    'billy-civilian': 'Billy — veste claire et rouge',
    'poncho-civilian': 'Poncho — polo rayé',
    'hawkins-civilian': 'Hawkins — débardeur et jean',
    'dillon-civilian': 'Dillon — chemise du briefing',
    'phillips': 'Général Phillips',
    'command-desk': 'Bureau du poste de commandement',
    'briefing-interior-background': 'Intérieur du poste de Phillips',
    'jungle-background': 'Jungle — progression de jour',
    'river-background': 'Rivière et berge',
    'waterfall-background': 'Cascade et bassin',
    'night-jungle-background': 'Jungle — chasse nocturne',
    'guerrilla-hut': 'Hutte du camp guérillero',
    'guerrilla-pickup': 'Pick-up du camp guérillero',
    'crashed-helicopter': 'Épave d’hélicoptère',
    'log-bridge': 'Tronc franchissant le ravin',
    'trap-net': 'Filet-piège',
    'counterweight-log': 'Tronc de contrepoids',
    'jungle-hunter': 'Jungle Hunter — masqué',
    'jungle-hunter-unmasked': 'Jungle Hunter — duel sans masque',
    'dutch-mud': 'Dutch — camouflage de boue',
    'dutch-river': 'Dutch — sortie de la rivière, gilet mouillé',
    'dutch-mud-vest': 'Dutch — premier camouflage, gilet couvert de boue',
    'dutch-hunt': 'Dutch — gilet et T-shirt de la traque',
    'dutch-hunt-late': 'Dutch — gilet sur torse nu',
    'dutch-extraction': 'Dutch — extraction',
    'guerrilla-rifle': 'Guérillero armé',
    'anna': 'Anna',
    'anna-captured': 'Anna — chemise au départ du camp',
    'billy-challenge': 'Billy — défi sur le tronc',
    'mud-bank': 'Berge boueuse',
    'recon-photographs': 'Photographies de reconnaissance — briefing',
    'briefing-hanging-cable': 'Câble suspendu — poste de Phillips',
    'camp-storage-crates-stack': 'Caisses empilées — stockage du camp',
    'barrage-smoke-puff': 'Barrage — panache de fumée bref',
    'barrage-smoke-haze': 'Barrage — voile de fumée résiduelle',
    'barrage-cut-palm': 'Barrage — palme et tige brisées',
    'barrage-aftermath-background': 'Jungle endommagée après le barrage',
    'anna-gathered-vines': 'Anna — lianes rassemblées pour le piège',
    'dutch-duel-wet': 'Dutch — garde du duel, torse lavé',
    'dutch-root-crawl': 'Dutch — ramper sous les racines',
    'dutch-final-run': 'Dutch — fuite après le compte à rebours',
}
NOTES = {
    'canvas-truck': ['Bâche et silhouette arrière visibles; cabine et modèle précis non confirmés, reconstruits pour le jeu.'],
    'palapa-command-post': ['Architecture guidée par la palapa côtière et l’intérieur du poste; façade complète et projection latérale reconstruites.'],
    'military-jeep': ['Avant observé; parties arrière et marquage incomplet non certifiés.'],
    'beach-coast': ['Décor reconstitué en plan latéral; les distances et la géométrie métrique du tournage ne sont pas attestées.'],
    'palm-tree': ['Type de végétation de la côte, pas copie métrique d’un arbre individuel.'],
    'guerrilla-pickup': ['Avant et fragments de caisse observés; silhouette arrière et porte du sprite reconstruites, courroie de pompe non incluse.'],
    'phillips': ['Bas du corps reconstruit; les petits marquages et insignes générés ne sont pas validés par la capture.'],
    'dillon-civilian': ['Pose debout et chaussures reconstruites depuis une référence assise.'],
    'command-desk': ['Table et lampe guidées par le plan; proportions complètes et supports masqués reconstruits.'],
    'dutch-mud': ['État torse nu destiné à la préparation nocturne; ne remplace pas le gilet encore porté lors de la première cache dans la boue.'],
    'dutch-extraction': ['Pose debout reconstruite depuis un plan assis; blessures et salissures restent des approximations à valider.'],
    'briefing-interior-background': ['Disposition latérale reconstruite depuis deux angles partiels; la métrique intérieure ne peut pas être certifiée.'],
}

def checked_sequences(assets):
    """Validate explicit native-sheet cells; a file count never implies a cycle."""
    path = PACK / 'src/art-sequences.json'
    if not path.is_file():
        return []
    source = json.loads(path.read_text())
    if source.get('schemaVersion') != 1 or not isinstance(source.get('sequences'), list):
        raise RuntimeError('Invalid articulated-sequence source schema')
    by_id = {asset['id']: asset for asset in assets}
    seen, result, native_cells = set(), [], {}
    def finite(value):
        return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)
    for sequence in source['sequences']:
        sid = sequence.get('id')
        if not isinstance(sid, str) or not sid or sid in seen:
            raise RuntimeError('Missing or duplicate articulated-sequence id')
        seen.add(sid)
        asset, base = by_id.get(sequence.get('asset')), by_id.get(sequence.get('baseAsset'))
        if not asset or not base or asset['kind'] == 'background':
            raise RuntimeError('Unknown sequence sheet/base asset: ' + sid)
        if not asset['enabled'] or asset['runtimeUsage'] == 'gallery-only':
            raise RuntimeError('Sequence sheet is not active: ' + sid)
        if sequence.get('motion') not in ('walk', 'swim', 'punch'):
            raise RuntimeError('Unsupported articulated motion: ' + sid)
        action_sequence = sequence.get('clock') == 'action'
        if action_sequence != (sequence.get('motion') == 'punch'):
            raise RuntimeError('Action and locomotion clocks must stay separate: ' + sid)
        for key in (('referenceHeight', 'durationSeconds') if action_sequence else ('referenceHeight', 'stridePixels')):
            if not finite(sequence.get(key)) or sequence[key] <= 0:
                raise RuntimeError('Invalid sequence scale/stride: ' + sid)
        frames = sequence.get('frames')
        if not isinstance(frames, list) or not 2 <= len(frames) <= 32:
            raise RuntimeError('An articulated sequence needs 2–32 explicit frames: ' + sid)
        if action_sequence:
            starts = sequence.get('frameStarts')
            if not isinstance(starts, list) or len(starts) != len(frames) or starts[0] != 0:
                raise RuntimeError('Action sequence needs a start fraction for each frame: ' + sid)
            if not all(finite(value) and 0 <= value < 1 and (i == 0 or value > starts[i-1])
                       for i, value in enumerate(starts)):
                raise RuntimeError('Action frame fractions must increase within the action: ' + sid)
        cells = []
        for frame in frames:
            rect, anchor = frame.get('rect', {}), frame.get('anchor', {})
            if not all(isinstance(rect.get(k), int) and not isinstance(rect[k], bool) for k in ('x', 'y', 'width', 'height')):
                raise RuntimeError('Sequence cells must use integer native pixels: ' + sid)
            x, y, width, height = (rect[k] for k in ('x', 'y', 'width', 'height'))
            if min(x, y) < 0 or min(width, height) <= 0 or x + width > asset['width'] or y + height > asset['height']:
                raise RuntimeError('Sequence cell escapes the native image: ' + sid)
            if not all(finite(anchor.get(k)) for k in ('x', 'y')) or not (0 <= anchor['x'] <= width and 0 <= anchor['y'] <= height):
                raise RuntimeError('Sequence contact point escapes its cell: ' + sid)
            cell = (x, y, width, height)
            if cell in cells:
                raise RuntimeError('A repeated rectangle is not a new drawn frame: ' + sid)
            cells.append(cell)
        idle = sequence.get('idleFrame', 0)
        if not isinstance(idle, int) or isinstance(idle, bool) or not 0 <= idle < len(frames):
            raise RuntimeError('Invalid resting frame: ' + sid)
        for key in ('chapterIds', 'stepIndices'):
            if key in sequence and not isinstance(sequence[key], list):
                raise RuntimeError('Invalid sequence state binding: ' + sid)
        with Image.open(PACK / asset['path']) as image:
            alpha = image.getchannel('A')
            for x, y, width, height in cells:
                cell_alpha = alpha.crop((x, y, x + width, y + height))
                if cell_alpha.getextrema()[1] < 128:
                    raise RuntimeError('Sequence frame has no visible pixels: ' + sid)
        native_cells.setdefault(asset['id'], set()).update(cells)
        result.append({**sequence, 'humanValidated': False, 'canonical1to1Validated': False,
                       'status': 'articulated-cycle-candidate'})
    for asset in assets:
        cells = native_cells.get(asset['id'])
        if cells:
            if asset['frames'] != len(cells):
                raise RuntimeError('Native frame count differs from measured cells: ' + asset['id'])
            asset['animationStatus'] = 'articulated-cycle-candidate'
            asset['layout'] = 'native-sheet'
        elif asset['frames'] != 1:
            raise RuntimeError('Multi-frame asset has no durable cell definition: ' + asset['id'])
    return result


def build():
    assets = []
    for path in sorted((PACK / 'assets').glob('*.png')):
        asset_id = path.stem
        provenance = PACK / 'art-source' / (asset_id + '.json')
        if not provenance.is_file():
            raise RuntimeError('Missing provenance for ' + asset_id)
        source = json.loads(provenance.read_text())
        asset_hash = hashlib.sha256(path.read_bytes()).hexdigest()
        declared_hashes = [source.get('sha256'), source.get('file_verification', {}).get('sha256')]
        if any(declared and declared != asset_hash for declared in declared_hashes):
            raise RuntimeError('Source image differs from its provenance: ' + asset_id)
        with Image.open(path) as image:
            image.load()
            width, height = image.size
            alpha = image.getchannel('A') if 'A' in image.getbands() else None
            background = source.get('kind') == 'background' or asset_id.endswith('-background') or asset_id == 'beach-coast'
            box = (0, 0, width, height) if background else alpha.point(lambda value: 255 if value > 16 else 0).getbbox() if alpha else None
            if box is None or (not background and alpha.getextrema()[0] != 0):
                raise RuntimeError('Sprite has no usable transparency: ' + asset_id)
            if not background and alpha.getextrema()[1] < 128:
                raise RuntimeError('Sprite has no substantial visible pixels: ' + asset_id)
            entry = {
                'id': asset_id, 'label': source.get('label', LABELS.get(asset_id, asset_id.replace('-combat', ' — équipement de mission').replace('-', ' ').capitalize())),
                'path': 'assets/' + path.name, 'kind': 'background' if background else 'sprite',
                'status': source.get('status', 'generated-candidate'), 'pixelSource': source.get('pixelSource', 'image-generation'),
                'runtimeUsage': source.get('runtimeUsage', 'scene'), 'enabled': source.get('enabled', True),
                'width': width, 'height': height,
                'bounds': source.get('displayBounds', {'x': box[0], 'y': box[1], 'width': box[2]-box[0], 'height': box[3]-box[1]}),
                'sha256': asset_hash, 'bytes': path.stat().st_size,
                'frames': source.get('frames', 1), 'animationStatus': source.get('animationStatus', 'static-pose'), 'humanValidated': False, 'canonical1to1Validated': False,
                'provenance': 'art-source/' + provenance.name,
                'fidelityNotes': NOTES.get(asset_id, []) + source.get('inferences', []) + source.get('limitations', []),
            }
            if asset_id.startswith('civilian-'):
                known_civilian = asset_id in ('civilian-adult', 'civilian-young')
                entry.update({'onscreenVerified': source.get('onscreenVerified', known_civilian),
                              'onscreenReference': source.get('onscreenReference', 'https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-016.jpg' if known_civilian else None),
                              'combatRole': 'noncombatant', 'targetable': False})
            assets.append(entry)
    version = json.loads((PACK / 'src/game-data.json').read_text())['version']
    sequences = checked_sequences(assets)
    manifest = {'schemaVersion': 2, 'id': 'predator-1987-film-art-20261206', 'version': version, 'scope': 'Reference-guided stills and explicitly measured articulated sheets integrated into the existing dual campaign', 'fidelityGoal': 'Reference-guided film identity; no automatic 1:1 approval', 'assets': assets, 'sequences': sequences}
    target = PACK / 'src/art-manifest.json'
    temporary = target.with_suffix('.json.tmp')
    temporary.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    temporary.replace(target)
    print(json.dumps({'assets': len(assets), 'bytes': sum(a['bytes'] for a in assets), 'sprites': sum(a['kind'] == 'sprite' for a in assets), 'backgrounds': sum(a['kind'] == 'background' for a in assets), 'articulatedSequences': len(sequences), 'articulatedFrames': sum(a['frames'] for a in assets if a.get('layout') == 'native-sheet')}))

if __name__ == '__main__':
    build()
