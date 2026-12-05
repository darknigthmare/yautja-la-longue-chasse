"""Index existing PNGs without editing their pixels or upgrading artistic approval."""
import hashlib
import json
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
                'frames': 1, 'animationStatus': 'static-pose', 'humanValidated': False, 'canonical1to1Validated': False,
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
    manifest = {'schemaVersion': 1, 'id': 'predator-1987-film-art-20261205', 'version': version, 'scope': 'Independent generated stills integrated into the existing dual campaign', 'fidelityGoal': 'Reference-guided film identity; no automatic 1:1 approval', 'assets': assets}
    target = PACK / 'src/art-manifest.json'
    temporary = target.with_suffix('.json.tmp')
    temporary.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    temporary.replace(target)
    print(json.dumps({'assets': len(assets), 'bytes': sum(a['bytes'] for a in assets), 'sprites': sum(a['kind'] == 'sprite' for a in assets), 'backgrounds': sum(a['kind'] == 'background' for a in assets)}))

if __name__ == '__main__':
    build()
