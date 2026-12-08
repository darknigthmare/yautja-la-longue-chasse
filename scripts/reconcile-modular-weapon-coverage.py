#!/usr/bin/env python3
"""Read the current project evidence; write only the two continuation reports."""
import collections
import hashlib
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'production/modular-weapons-20261207/research'
REFS = ROOT / 'production/modular-weapons-20261207/research/continuation-references'
INPUTS = {
    'films-neca': 'production/modular-weapons-20261207/research/films-neca.json',
    'games-comics': 'production/modular-weapons-20261207/research/games-comics.json',
    'catalogue': 'app/game/data/producedArsenal.json',
    'kits': 'app/game/data/modularWeaponKits.json',
    'spec': 'production/modular-weapons-20261207/spec.json',
    'next-wave-generations': 'production/modular-weapons-20261207/next-wave-generations.json',
    'continuation-generations': 'production/modular-weapons-20261207/continuation-20261208/generations.json',
    'continuation-generations-more': 'production/modular-weapons-20261207/continuation-20261208/generations-more.json',
    'capture-jaw-manifest': 'production/modular-weapons-20261207/continuation-20261208/capture-jaw/manifest.json',
}
raw = {k: (ROOT / p).read_bytes() for k, p in INPUTS.items()}
data = {k: json.loads(v) for k, v in raw.items()}
entries = {e['id']: e for e in data['catalogue']['entries']}
assets = {e['id']: e for e in data['catalogue']['assets']}
kits = {e['id']: e for e in data['kits']['kits']}
specs = {e['id']: e for e in data['spec']['weapons']}
kits_by_model = collections.defaultdict(list)
specs_by_model = collections.defaultdict(list)
for kit in kits.values():
    kits_by_model[kit['modelId']].append(kit)
for spec in specs.values():
    specs_by_model[spec.get('modelId', spec['id'])].append(spec)

ALIASES = {
    'jungle-wrist-computer': {
        'target': 'jungle-wrist-gauntlet',
        'proof': 'Le spec prend explicitement jungle-wrist-computer-closed-r2.png comme source du gantelet autonome; le catalogue conserve aussi un état ouvert.',
        'sourcePath': 'public/assets/produced-arsenal/jungle-wrist-computer-closed-r2.png',
    },
    'city-wrist-computer': {
        'target': 'city-wrist-gauntlet',
        'proof': 'Le spec prend explicitement city-wrist-computer-open.png comme source du gantelet à volet autonome.',
        'sourcePath': 'public/assets/produced-arsenal/city-wrist-computer-open.png',
    },
    'feral-shield': {
        'target': 'feral-wrist-shield',
        'proof': 'Le spec prend explicitement feral-shield-deployed.png comme source; le catalogue conserve un état replié. Cet alias film/NECA ne prouve pas une identité de géométrie avec PHG.',
        'sourcePath': 'public/assets/produced-arsenal/feral-shield-deployed.png',
    },
    'lasershot-claw-neca': {
        'target': 'lasershot-cyber-claw',
        'proof': 'Même griffe articulée Lasershot NECA identifiée par la source fabricant et la note du spec; nouvelle interprétation du raccord de poignet explicitement signalée. Alias d’identité, pas identité pixel à pixel avec ancien sprite.',
        'sourceUrl': 'https://necaonline.com/2019/05/predator-7-scale-action-figure-ultimate-lasershot-predator/',
    },
}
PARTIAL_GAUNTLETS = {
    'scar-gauntlet': 'scar-wrist-blades-avp',
    'celtic-gauntlet': 'celtic-wrist-blades-avp',
    'chopper-gauntlet': 'chopper-right-gauntlet-avp',
}
SUBMODELS = {
    'blade-fighter-wing-gun-neca': ['blade-fighter-wing-gun-a-neca', 'blade-fighter-wing-gun-b-neca'],
}
generation_blocks = {
    record['id']: {
        'tool': record['tool'], 'status': 'moderation_blocked',
        **record['error'], 'outputProduced': False,
        'evidencePath': INPUTS['next-wave-generations'],
    }
    for record in data['next-wave-generations']['generations']
    if record.get('status') == 'moderation-blocked'
}
for input_id in ['continuation-generations', 'continuation-generations-more']:
    for record in data[input_id]['jobs']:
        if record.get('status') == 'moderation-blocked':
            error = record.get('error', record)
            generation_blocks[record['id']] = {
                'tool': 'image_gen.imagegen', 'status': 'moderation_blocked',
                'stage': error['stage'], 'categories': error.get('categories', [error.get('category')]),
                'requestId': error['requestId'], 'outputProduced': False,
                'evidencePath': INPUTS[input_id],
            }
IN_PROGRESS = {'wolf-combistick-avpr', 'wolf-shuriken-avpr'}
SESSION_BLOCKS = {
    'wolf-laser-mine-avpr': {
        'tool': 'image_gen.imagegen',
        'status': 'moderation_blocked',
        'stage': 'output',
        'category': 'illicit',
        'outputProduced': False,
        'evidence': 'Retour explicite du responsable de génération dans la session du 7 décembre 2026; reçu conservé dans continuation-generated.json, requête c94fa764-e344-4315-86f0-b2182bfef1ca.',
    },
}
STATUS = {
    'kit_modulaire_disponible': 'Entrée exacte ou alias démontré, master présent et kit avec fichiers de pièces présents. Ne signifie ni fidélité canonique certifiée, ni tous états/côtés achevés.',
    'integre_catalogue': 'Entrée et PNG présents dans le catalogue; aucun kit complet correspondant vérifié.',
    'genere_non_integre': 'PNG de production présent; entrée de catalogue correspondante non vérifiée.',
    'generation_en_cours': 'Travail explicitement en cours dans cette continuation; les preuves généré/catalogué/kit sont relevées séparément.',
    'modele_existant_a_comparer': 'Modèle apparenté disponible, mais identité de variante, édition, côté ou périmètre non suffisamment démontrée pour clore le candidat.',
    'couverture_partielle': 'Le candidat regroupe plusieurs modèles identifiés; au moins un kit existe, mais un autre modèle reste absent ou bloqué.',
    'reference_insuffisante': 'Identité, mécanisme ou source connus; vue finale complète, détails, état ou correspondance nécessaires encore manquants.',
    'moderation_bloquee': 'Un refus automatique de génération est conservé avec ses preuves; aucune nouvelle tentative après ce refus.',
}

REASONS = {
    'city-articulated-arm': 'Les vues NECA q3/4/5/8/9/10/14 montrent surtout le canon et masquent le support par la tête et les dreadlocks. Un montage court sur rail est documenté sur la figurine; profil complet, raccord et face arrière manquent. Ne pas substituer le long bras Jungle/Wolf ni les pieds du présentoir HCG.',
    'wolf-combistick-avpr': 'Master déployé intégré en neuf pièces natives. Courses télescopiques proposées de 130 et 140 pixels par étage. La nouvelle vue compacte a été bloquée à l’entrée le 8 décembre (violence, requête 8f6a9013-743f-4430-b752-655ec9892af6) ; aucun PNG compact et aucune relance. Le kit déployé reste présent. Les sections cachées et le repli complet ne sont pas validés.',
    'wolf-shuriken-avpr': 'Master V2 intégré en treize pièces après restitution des douze ajours des bras. Six pivots recalibrés sur les rivets; démonstration limitée de rotation −12° à 0°, sans validation du repli complet ni des faces cachées. Voir qa/continuation/art-review.md.',
    'wolf-laser-mine-avpr': 'Cinq photos du prop HeroProp obtenues, mais génération refusée par le contrôle automatique en sortie (illicit), selon le retour du responsable de session. Aucun visuel produit ni kit de mine à compter; aucun contournement. Gameplay préparé et testé séparément, sans visuel sélectionnable; cet audit documentaire ne remplace pas le rapport des tests. Les références montrent trois branches; les artifices électriques de tournage ne sont pas des commandes Yautja attestées.',
    'blade-fighter-wing-gun-neca': 'La planche officielle distingue deux fusils amovibles : A de 4,5 pouces et B de 4 pouces à l’échelle du jouet. Le modèle A reprend le profil S après rejet de la première silhouette. La génération B a été refusée en sortie (illicit), requête 2bd9e004-b91b-414a-8437-ced2970eb98a; aucun PNG ni contournement. Les détails fins et la finition de A restent interprétés depuis le petit dessin; aucune affectation gauche/droite ni double montage simultané n’est certifiée.',
    'blade-fighter-articulated-cannon-neca': 'Canon pivotant attesté par le fabricant. Il reste à photographier le canon et son socle hors occultation; articulation de jouet et mécanique du véhicule restent distinctes.',
    'blade-fighter-side-blade-neca': 'Lames détachables attestées. Vues isolées complètes, points de fixation et distinction gauche/droite encore à contrôler.',
    'blade-fighter-launcher-neca': 'Lance-projectile attesté comme fonction du jouet. Corps et projectile doivent être isolés; ne pas transformer le ressort du jouet en mécanisme canonique.',
    'renegade-rifle-neca': 'Fusil confirmé sur la fiche du fabricant; vue complète assez détaillée, face opposée et éventuel composant réellement amovible non validés.',
    'renegade-battle-blade-neca': 'Lame confirmée par le fabricant; silhouette complète, poignée et éventuel fourreau à relever avant génération.',
    'scout-long-range-blaster-neca': 'L’index Toy Fair identifie la sortie; il manque une galerie finale reliant sans ambiguïté le fusil au Scout et montrant son profil complet.',
    'armored-lost-sword-neca': 'L’index Toy Fair identifie la sortie; il manque une galerie finale détaillée de l’épée Armored Lost, sans la confondre avec un autre modèle NECA.',
    'machiko-rifle-neca': 'Le fabricant confirme le fusil de Machiko. Le fusil Broken Tusk est déjà au catalogue; comparaison de géométrie non achevée. Ni doublon ni identité commune affirmés sur le seul nom.',
    'golden-angel-plasma-caster-neca': 'Accessoire attesté par le fabricant; canon et support de cette édition restent à isoler et comparer aux autres canons. Une couleur dorée ne prouve pas un modèle commun.',
    'golden-angel-smart-disc-neca': 'Accessoire attesté par le fabricant; faces et états ouvert/replié à comparer avant de réutiliser un autre disque.',
    'falconer-drone': 'Un kit Hot Toys MMS137 est présent. Le candidat historique cite NECA Series 7, dont les ailes diffèrent visiblement. L’identité de drone Falconer est couverte par le modèle Hot Toys, mais la géométrie NECA reste à comparer; aucun alias entre éditions n’est certifié.',
    'falconer-wrist-blade': 'Lame et compatibilité avec deux accessoires du drone attestées pour la figurine NECA. Vue opaque complète du gantelet et de la lame, côté et état rétracté à isoler; la compatibilité du jouet ne prouve pas une transformation dans le film.',
    'feral-detonator-gauntlet': 'Un gantelet détaché de la Camo Reveal 2024 est désormais produit sous feral-gauntlet-neca. Son identité exacte de détonateur et son mécanisme ne sont pas prouvés par cette vue. Aucun alias avec le candidat détonateur, les lames ou le bouclier n’est déclaré.',
    'feral-net-ball': 'Boule-filet attestée; vue fermée complète, déploiement et points de liaison du filet encore à documenter.',
    'dek-organic-gauntlet-badlands': 'Les fabricants emploient des noms différents (vulture beak / Luna Bug fang). Il reste à arbitrer l’identité à l’écran et isoler la silhouette organique finale, sans fusionner les interprétations.',
    'dek-squirt-badlands': 'Squirt attesté par NECA et Hot Toys; vues complètes du corps, cou, tête et bouche nécessaires. L’émission de gameplay ne justifie pas un mécanisme métallique inventé.',
    'dek-cryo-grenade-badlands': 'Grenade cryogénique listée par Hot Toys; coque finale, état armé et éventuelles parties mobiles à documenter.',
    'badlands-grappling-cannon-concept': 'Concept officiel de Wētā; correspondance avec une arme du film final non établie. Conserver le statut concept et rechercher la silhouette finale avant art canonique.',
    'badlands-rifle-concept': 'Concept officiel de Wētā; présence et géométrie dans le montage final non établies.',
    'badlands-plasma-caster': 'Plan de conception officiel; confirmer le modèle et le porteur à l’écran, puis relever canon, support et fixations. Le titre d’une image ne certifie pas son adoption au film.',
    'badlands-net-ball': 'Variantes de conception officielles; apparition et version finale doivent être distinguées avant génération.',
    'grendel-sonic-prosthetic-kok': 'L’arme sonique est confirmée dans l’entretien du réalisateur; les concepts de prothèse restent exploratoires. Vue finale complète et raccords de la version animée encore nécessaires; le gantelet PHG Jotun ne la remplace pas.',
    'oni-weapons-kok': 'Arsenal à individualiser depuis le film final. Les alternatives du concepteur ne sont pas toutes des armes apparues à l’écran; le fouet Oni PHG conserve sa provenance propre.',
    'pilot-ship-weapons-kok': 'Combat du pilote à bord du vaisseau attesté; armes embarquées finales et vues de leurs supports doivent être relevées séparément des armes portatives.',
}

EXTRA_SOURCES = {
    'wolf-combistick-avpr': ['https://jackjackv12.wixsite.com/mysite-2/hot-toys-cleaner-wolf-predator'],
    'wolf-shuriken-avpr': ['https://jackjackv12.wixsite.com/mysite-2/hot-toys-cleaner-wolf-predator'],
    'wolf-laser-mine-avpr': [
        'https://heroprop.com/product/hero-predator-wolf-claymore-mine-avpr-aliens-vs-predator-requiem/',
        'https://entertainment.ha.com/itm/movie-tv-memorabilia/props/aliens-vs-predator-requiem-tcf-2007-ian-whyte-predator-claymore-mine/a/7332-89947.s',
    ],
    'city-articulated-arm': ['https://www.toyark.com/2016/12/12/neca-14-scale-city-hunter-predator-toyark-photo-shoot-232880'],
    'falconer-drone': ['https://www.machinegun.fr/drone-de-surveillance-de-falconer-predator-bronze-p-53247'],
}

hash_cache = {}
def sha(path):
    path = Path(path)
    if path not in hash_cache:
        hash_cache[path] = hashlib.sha256(path.read_bytes()).hexdigest() if path.is_file() else None
    return hash_cache[path]

def public_file(src):
    return ROOT / 'public' / src.lstrip('/')

def kit_evidence(k):
    part_checks = []
    for part in k['parts']:
        path = public_file(part['src'])
        part_checks.append({'id': part['id'], 'src': part['src'], 'present': path.is_file(), 'sha256Matches': sha(path) == part.get('sha256')})
    return {
        'id': k['id'], 'visualId': k['visualId'], 'partCount': len(k['parts']), 'masterSrc': k['masterSrc'],
        'masterPresent': public_file(k['masterSrc']).is_file(),
        'masterHashMatches': sha(public_file(k['masterSrc'])) == k['masterSha256'],
        'parts': part_checks,
        'allPartsPresentAndHashesMatch': all(v['present'] and v['sha256Matches'] for v in part_checks),
        'sourceScale': k.get('sourceScale'), 'sourceView': k.get('sourceView'),
        'hiddenSurfaceStatus': k.get('hiddenSurfaceStatus'),
        'recordedMaxAlphaError': k.get('maxAlphaError'),
        'recordedMaxVisibleChannelError': k.get('maxVisibleChannelError'),
        'recompositionCheckedInThisAudit': False,
    }

def model_evidence(model_id):
    e = entries.get(model_id)
    model_kits = kits_by_model.get(model_id, [])
    k = next((kit for kit in model_kits if e and kit['visualId'] == e['defaultAssetId']), model_kits[0] if model_kits else None)
    a = assets.get(e.get('defaultAssetId')) if e else None
    details = {
        'modelId': model_id,
        'catalogueEntryPresent': bool(e),
        'defaultAssetId': a.get('id') if a else None,
        'defaultAssetPresent': bool(a and public_file(a['src']).is_file()),
        'artStatus': e.get('artStatus') if e else None,
        'canonicalFidelity': e.get('canonicalFidelity') if e else None,
        'specPresent': model_id in specs_by_model,
        'kitIds': [kit['id'] for kit in model_kits],
        'nativePartCountAcrossViews': sum(len(kit['parts']) for kit in model_kits),
    }
    if e:
        details.update(label=e['label'], sourceUrls=e.get('sourceUrls', []), note=e.get('note'))
    if a:
        details.update(assetSrc=a['src'], assetSha256=sha(public_file(a['src'])), assetHashMatchesCatalogue=sha(public_file(a['src'])) == a.get('sha256'))
    details['kits'] = [kit_evidence(kit) for kit in model_kits]
    details['kit'] = next((detail for detail in details['kits'] if k and detail['id'] == k['id']), None)
    return details

def kit_complete(m):
    k = m.get('kit') or {}
    return bool(m['catalogueEntryPresent'] and m['defaultAssetPresent'] and k.get('masterPresent') and k.get('masterHashMatches') and k.get('allPartsPresentAndHashesMatch'))

sources = {}
records = collections.OrderedDict()
for group, array_key in [('films-neca', 'entries'), ('games-comics', 'candidates')]:
    source_group = data[group]['sources']
    for sid, source in source_group.items():
        sources[group + ':' + sid] = source if isinstance(source, dict) else {'url': source, 'type': 'as-classified-in-original-research'}
    for index, original in enumerate(data[group][array_key]):
        rid = original['id']
        r = records.setdefault(rid, {'id': rid, 'label': original['label'], 'origins': [], 'sourceIds': [], 'sourceUrls': []})
        r['origins'].append({'file': INPUTS[group], 'array': array_key, 'index': index, 'originalRecord': original})
        ids = original.get('sourceIds') or [original.get('sourceId')]
        for sid in ids:
            key = group + ':' + sid
            r['sourceIds'].append(key)
            r['sourceUrls'].append(sources[key]['url'])
        r['sourceUrls'].extend(original.get('sourceUrls', []))

for rid, r in records.items():
    original_rows = [v['originalRecord'] for v in r['origins']]
    r['sourceUrls'] = list(dict.fromkeys(r['sourceUrls'] + EXTRA_SOURCES.get(rid, [])))
    r['sourceIds'] = list(dict.fromkeys(r['sourceIds']))
    target_id = ALIASES.get(rid, {}).get('target', rid)
    direct = model_evidence(target_id)
    r['sourceUrls'] = list(dict.fromkeys(r['sourceUrls'] + [url for spec in specs_by_model.get(target_id, []) for url in spec.get('sourceUrls', [])]))
    r['matchingRule'] = 'verified-identity-alias' if rid in ALIASES else 'exact-id-with-variant-scope-check'
    r['resolvedModelId'] = target_id if direct['catalogueEntryPresent'] else None
    r['modelEvidence'] = direct if direct['catalogueEntryPresent'] or direct['specPresent'] else None
    related = set()
    for o in original_rows:
        related.update(o.get('existingRelatedIds', []))
    if rid in PARTIAL_GAUNTLETS:
        related.add(PARTIAL_GAUNTLETS[rid])
        r['matchingRule'] = 'partial-right-gauntlet-coverage-no-unqualified-alias'
    if rid == 'feral-detonator-gauntlet':
        related.add('feral-gauntlet-neca')
        r['matchingRule'] = 'detached-cuff-not-certified-as-detonator'
    if rid == 'falconer-drone':
        related.add('falconer-drone')
        r['matchingRule'] = 'same-weapon-different-licensed-edition'
        r['coverageScope'] = 'Kit présent : Hot Toys MMS137. Source historique du candidat : NECA Series 7. Le kit ne valide pas les ailes de la version NECA.'
    r['relatedModelsToCompare'] = [model_evidence(i) for i in sorted(related) if i in entries]
    if rid in SUBMODELS:
        r['matchingRule'] = 'one-historical-candidate-subdivided-into-distinct-manufacturer-models'
        r['requiredSubmodelIds'] = SUBMODELS[rid]
        r['submodels'] = [model_evidence(mid) for mid in SUBMODELS[rid]]
        r['submodelToolBlocks'] = {mid: generation_blocks[mid] for mid in SUBMODELS[rid] if mid in generation_blocks}
        r['sourceUrls'] = list(dict.fromkeys(r['sourceUrls'] + [url for mid in SUBMODELS[rid] for url in specs.get(mid, {}).get('sourceUrls', [])]))
    generated_path = ROOT / 'production/modular-weapons-20261207/generated' / (target_id + '.png')
    dated_generated = ROOT / 'production/modular-weapons-20261207/continuation-20261208/generated' / (target_id + '.png')
    if not generated_path.is_file() and dated_generated.is_file():
        generated_path = dated_generated
    r['generationFile'] = str(generated_path.relative_to(ROOT)) if generated_path.is_file() else None
    r['generationFilePresent'] = generated_path.is_file()
    blocked = next((o for o in original_rows if o.get('productionStatus') == 'blocked-tool-moderation'), None)
    if rid in SESSION_BLOCKS:
        status = 'moderation_bloquee'
        r['toolBlock'] = SESSION_BLOCKS[rid]
        r['gameplayStatus'] = 'implementation-announced-separately-not-verified-by-this-audit'
    elif rid in generation_blocks:
        status = 'moderation_bloquee'
        r['toolBlock'] = generation_blocks[rid]
        r['gameplayStatus'] = 'excluded-no-generated-art'
    elif blocked:
        status = 'moderation_bloquee'
        r['toolBlock'] = blocked.get('toolBlock')
    elif rid in SUBMODELS and any(kit_complete(m) for m in r['submodels']):
        status = 'couverture_partielle'
    elif rid in PARTIAL_GAUNTLETS or rid == 'falconer-drone':
        status = 'modele_existant_a_comparer'
    elif kit_complete(direct):
        status = 'kit_modulaire_disponible'
    elif rid in IN_PROGRESS:
        status = 'generation_en_cours'
        r['inProgressEvidence'] = 'Continuation de session : le responsable annonce les visuels Wolf combistick/shuriken générés et leur intégration à suivre. Statut à rafraîchir depuis les fichiers, pas une promesse de résultat.'
    elif direct['catalogueEntryPresent'] and direct['defaultAssetPresent']:
        status = 'integre_catalogue'
    elif related:
        status = 'modele_existant_a_comparer'
    elif generated_path.is_file():
        status = 'genere_non_integre'
    else:
        status = 'reference_insuffisante'
    r['status'] = status
    r['canonicalFidelityCertified'] = False
    r['allRequestedViewsStatesAndVariantsComplete'] = False
    r['runtimeBehaviorTestedByThisAudit'] = False
    reason = REASONS.get(rid)
    if rid in generation_blocks:
        reason = 'Génération refusée par le système automatique, stade ' + generation_blocks[rid]['stage'] + ', catégories ' + ', '.join(generation_blocks[rid]['categories']) + ', requête ' + generation_blocks[rid]['requestId'] + '. Aucun PNG produit, aucun kit intégré et aucune nouvelle tentative. Les références restent des preuves de recherche seulement.'
    if status == 'kit_modulaire_disponible' and rid in {
        'renegade-rifle-neca', 'renegade-battle-blade-neca',
        'scout-long-range-blaster-neca', 'armored-lost-sword-neca',
        'golden-angel-smart-disc-neca', 'blade-fighter-launcher-neca',
    }:
        reason = specs[target_id]['note']
    if rid in PARTIAL_GAUNTLETS:
        reason = ('Le kit ' + PARTIAL_GAUNTLETS[rid] + ' prouve le gantelet offensif droit et ses lames. Le candidat d’origine ne précise pas le côté ni la fonction du gantelet. Délimiter le candidat avant un alias complet; l’autre côté et un éventuel gantelet de commande ne sont pas couverts par ce kit.')
        r['coverageScope'] = 'Gantelet offensif droit disponible; portée générale de l’ancien candidat non clôturée.'
    if not reason:
        previous_reasons = list(dict.fromkeys(o['remainingReason'] for o in original_rows if o.get('remainingReason')))
        reason = ' '.join(previous_reasons)
    if not reason and status == 'kit_modulaire_disponible':
        reason = (specs.get(target_id, {}).get('note') or 'Comparer le master aux références et contrôler silhouette, pivots, échelle sur le rig, états non visibles et revers avant validation artistique.')
    if not reason:
        reason = 'Obtenir une vue finale complète et détaillée, vérifier variante/côté et jonctions visibles avant génération. ' + ' '.join(o.get('partsPlan', '') for o in original_rows)
    r['remainingActionOrLimitation'] = reason
    if status == 'kit_modulaire_disponible':
        r['technicalScope'] = 'Master et pièces réellement présents; empreintes contrôlées dans cet audit. Les erreurs de recomposition sont des résultats enregistrés dans le kit, pas un nouveau test ici.'

visual_findings = [
    {
        'subject': 'Viper — gantelets droit et gauche NECA Series 12',
        'modelIds': ['viper-wrist-gauntlet-right-neca', 'viper-wrist-gauntlet-left-neca'],
        'sources': [{'type': 'manufacturer-original-photographs', 'url': 'https://store.necaonline.com/blogs/behind-the-scenes/closer-look-viper-predator-action-figure-from-series-12'}],
        'localReferences': ['1300-Viper1.jpg', '1300-Viper4.jpg', '1300-Viper5.jpg', '1300-Viper.jpg'],
        'observed': ['Deux gantelets bordeaux, chacun avec deux lames; le bras droit du personnage apparaît à gauche de la photo frontale.', 'Photos 1 et 4 utiles pour le droit; photo 5 montre le gauche devant le torse; vue bras écartés confirme la paire des deux côtés.'],
        'notEstablished': ['Pas de dimensions physiques ni vue orthographique fournie.', 'Faces intérieures et cinématique interne non visibles; aucun miroir automatique d’un côté vers l’autre.'],
    },
    {
        'subject': 'Ahab — configuration droite à trois lames NECA Ultimate',
        'modelIds': ['ahab-wrist-blades-three-neca'],
        'sources': [
            {'type': 'manufacturer-identity-and-accessories', 'url': 'https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-ahab-ultimate-dream-sequence-jason-and-chucky-thanos-groot-head-knockers-1'},
            {'type': 'first-hand-collector-photographs', 'url': 'https://figurefanzero.com/2019/02/01/predator-ultimate-ahab-by-neca/'},
        ],
        'localReferences': ['ahab-review-9.jpg', 'ahab-review-10.jpg'],
        'observed': ['La photo 9 révèle trois tiges/lames séparées et le gantelet droit; la photo 10 confirme trois pointes distinctes.', 'Configuration distincte des deux lames déjà cataloguées sous ahab-wrist-blades-neca.'],
        'notEstablished': ['La plupart des photos fabricant seules montrent deux lames; la troisième ne devait pas être déduite d’une occultation.', 'Dos du boîtier, dimensions physiques et profil strict non mesurés.'],
    },
    {
        'subject': 'Falconer — drone Hot Toys MMS137 et comparaison NECA Series 7',
        'modelIds': ['falconer-drone'],
        'sources': [
            {'type': 'first-hand-retailer-loose-part-photographs', 'url': 'https://www.machinegun.fr/drone-de-surveillance-de-falconer-predator-bronze-p-53247'},
            {'type': 'manufacturer-different-edition', 'url': 'https://store.necaonline.com/blogs/news/closer-look-predators-series-7-camo-cloaked-falconer-predator-action-figure'},
        ],
        'localReferences': ['falconer-drone-1.jpg', 'falconer-drone-2.jpg', 'Falconer_06.jpg'],
        'observed': ['La pièce Hot Toys montre trois capteurs rouges à l’avant, un corps bronze/noir et deux ailes étagées; la deuxième vue donne l’arrière/dessus.', 'NECA montre d’autres découpes d’ailes et des accessoires pouvant se monter au poignet; le spec actuel choisit explicitement Hot Toys.'],
        'notEstablished': ['La fonction offensive, le repli exact et le drone devenant une lame dans le film ne sont pas attestés par la compatibilité de jouet.', 'Ne pas recopier le matériau translucide de la figurine camouflée sur un équipement opaque.', 'La lame de poignet Falconer reste un candidat séparé non produit par le drone.'],
    },
    {
        'subject': 'Wolf — combistick Hot Toys MMS443',
        'modelIds': ['wolf-combistick-avpr'],
        'sources': [
            {'type': 'licensed-manufacturer-distributor', 'url': 'https://www.sideshow.com/collectibles/aliens-vs-predator-requiem-wolf-predator-heavy-weaponry-hot-toys-903149/'},
            {'type': 'first-hand-collector-photographs', 'url': 'https://jackjackv12.wixsite.com/mysite-2/hot-toys-cleaner-wolf-predator'},
        ],
        'localReferences': ['wolf-review-combi2.jpg', 'wolf-review-combi1.jpg'],
        'observed': ['La photo combi2 montre la lance entière, presque de côté: poignée bronze centrale, sections métalliques épaisses, deux collerettes bronze à ailettes, sections fines et deux têtes perforées/barbelées.', 'La photo combi1 complète l’autre inclinaison; la poignée reste partiellement cachée par la main.'],
        'notEstablished': ['Sections internes et course exacte de rétraction non mesurées.', 'Les deux têtes ne doivent pas recevoir une même face par miroir si les références les montrent tournées différemment.'],
    },
    {
        'subject': 'Wolf — shuriken ouvert/replié Hot Toys MMS443',
        'modelIds': ['wolf-shuriken-avpr'],
        'sources': [
            {'type': 'licensed-manufacturer-distributor', 'url': 'https://www.sideshow.com/collectibles/aliens-vs-predator-requiem-wolf-predator-heavy-weaponry-hot-toys-903149/'},
            {'type': 'first-hand-collector-photographs', 'url': 'https://jackjackv12.wixsite.com/mysite-2/hot-toys-cleaner-wolf-predator'},
        ],
        'localReferences': ['wolf-wix-detail-1.jpg', 'wolf-wix-detail-2.jpg'],
        'observed': ['La photo detail1 montre l’arme entière posée: six lames courbes, racines perforées, moyeu, poignée décalée, trois zones bronze.', 'La photo detail2 montre un disque replié à la ceinture.'],
        'notEstablished': ['Le chemin de repli des six lames et les faces cachées ne sont pas un plan technique.', 'La photo de pièce ToyAnxiety est une édition antérieure; elle n’est plus la référence principale MMS443.', 'Le prop SFX vendu avec le torse de Jesse a quatre lames pour une mise en scène spécifique et ne remplace pas le shuriken standard à six lames.'],
    },
    {
        'subject': 'Wolf — mine laser, prop AVPR',
        'modelIds': ['wolf-laser-mine-avpr'],
        'sources': [
            {'type': 'first-hand-film-prop-seller-photographs', 'url': 'https://heroprop.com/product/hero-predator-wolf-claymore-mine-avpr-aliens-vs-predator-requiem/'},
            {'type': 'first-hand-auction-measurements-different-prop-instance', 'url': 'https://entertainment.ha.com/itm/movie-tv-memorabilia/props/aliens-vs-predator-requiem-tcf-2007-ian-whyte-predator-claymore-mine/a/7332-89947.s'},
        ],
        'localReferences': ['wolf-hero-mine-4.jpg', 'wolf-hero-mine-1.jpg', 'wolf-hero-mine-2.jpg', 'wolf-hero-mine-5.jpg', 'wolf-hero-mine-3.jpg'],
        'observed': ['Corps triangulaire à côtés très concaves, trois plots cylindriques percés, trois bandes rouges en Y et surfaces martelées.', 'Photo 4: face presque perpendiculaire; 1: lumières; 2: épaisseur; 5: dos; 3: capture du film avec mine au mur.', 'La fiche Heritage donne 5,5 × 5,25 × 1,25 pouces, soit 13,97 × 13,335 × 3,175 cm, pour un autre exemplaire physique. Ce repère ne calibre pas automatiquement les pixels du master généré.'],
        'notEstablished': ['Aucune ailette articulée ni charnière mécanique démontrée; corps, plots et overlays émissifs peuvent être séparés pour le rig sans inventer de mouvement.', 'Interrupteur, colle, ruban, vis et fils du dos servent au prop de tournage; leur fonction diégétique n’est pas attestée.', 'Exclure les filigranes du vendeur de toute génération.'],
    },
]
for finding in visual_findings:
    finding['localReferenceDirectory'] = REFS.relative_to(ROOT).as_posix()
    finding['localReferencePresence'] = {name: (REFS / name).is_file() for name in finding['localReferences']}

matched_ids = {r['resolvedModelId'] for r in records.values() if r['status'] in {'kit_modulaire_disponible', 'integre_catalogue'} and r['resolvedModelId']}
additional_models = []
for mid in kits_by_model:
    if mid not in matched_ids:
        m = model_evidence(mid)
        m['reasonForSeparateListing'] = ('Édition Hot Toys disponible; candidat historique NECA conservé à comparer.' if mid == 'falconer-drone' else
            'Gantelet offensif droit disponible; ancien candidat non latéralisé conservé à comparer.' if mid in PARTIAL_GAUNTLETS.values() else
            'Un des deux fusils d’aile du groupe historique Blade Fighter. Modèle A présent; modèle B bloqué, donc groupe partiellement couvert.' if mid == 'blade-fighter-wing-gun-a-neca' else
            'Modèle modulaire présent mais aucun candidat exact dans les deux registres historiques. Complément de catalogue, sans prétention d’exhaustivité.')
        additional_models.append(m)

counts = collections.Counter(r['status'] for r in records.values())
vehicle = data['capture-jaw-manifest']
vehicle_directory = (ROOT / INPUTS['capture-jaw-manifest']).parent
vehicle_checks = [{'src': row['src'], 'sha256Matches': sha(vehicle_directory / row['src']) == row['sha256']}
                  for row in [{'src': vehicle['masterSrc'], 'sha256': vehicle['masterSha256']}, *vehicle['parts']]]
report = {
    'schemaVersion': 1,
    'auditDate': '2026-12-08',
    'scope': 'Réconciliation intégrale de deux registres de recherche ciblés avec le catalogue local; pas un inventaire exhaustif de la franchise.',
    'notFranchiseExhaustive': True,
    'basis': {
        'branch': subprocess.check_output(['git', 'branch', '--show-current'], cwd=ROOT, text=True).strip(),
        'headCommit': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip(),
        'workingTreeSnapshot': True,
        'inputs': [{'id': key, 'path': INPUTS[key], 'sha256': hashlib.sha256(raw[key]).hexdigest()} for key in INPUTS],
        'catalogueEntryCount': len(entries), 'catalogueAssetCount': len(assets), 'modularKitCount': len(kits),
        'modularWeaponModelCount': len(kits_by_model),
        'modularPartCount': sum(len(k['parts']) for k in kits.values()),
        'sourceRegisterOccurrences': {'films-neca': len(data['films-neca']['entries']), 'games-comics': len(data['games-comics']['candidates'])},
        'uniqueCandidateCount': len(records),
        'duplicateCandidateIdsMergedWithoutDroppingOrigins': [k for k, v in records.items() if len(v['origins']) > 1],
    },
    'statusLegend': STATUS,
    'countsByStatus': dict(counts),
    'verifiedAliases': [{'candidateId': key, **value} for key, value in ALIASES.items()],
    'sources': sources,
    'records': list(records.values()),
    'additionalModularModelsAndScopedCoverage': additional_models,
    'additionalGenerationBlocks': generation_blocks,
    'standaloneVehicleModules': [{
        'id': vehicle['id'], 'status': vehicle['status'], 'runtimeEnabled': vehicle['runtimeEnabled'],
        'includedInPlayableKitCount': False, 'partCount': len(vehicle['parts']),
        'manifestPath': INPUTS['capture-jaw-manifest'], 'nativeFiles': vehicle_checks,
        'canonicalFidelityCertified': False,
    }],
    'visualFindings': visual_findings,
    'outstandingScopeFromOriginalResearch': data['games-comics']['additionalCoverageGaps'],
    'globalLimits': [
        '1:1 entre master et découpes décrit l’absence de redimensionnement de pixels. Cela ne certifie ni dimensions physiques, ni projection orthographique de la référence, ni surfaces cachées.',
        'Les catégories catalogue et kit décrivent des fichiers et leurs liens. Cet audit documentaire ne teste pas le comportement de chaque arme dans une chasse.',
        'Les quatre alias identitaires sont argumentés. Les ressemblances entre PHG/film/NECA, les côtés de gantelets et les variantes de jeu ne sont pas fusionnés automatiquement.',
        'Les entrées user-* non identifiées ne prouvent pas l’absence d’un équivalent visuel. Les statuts portent sur les identités documentées dans ce catalogue.',
        'Les sources des registres historiques sont conservées avec leur portée; une page de concept, un manuel ou un index de sortie n’est pas une vue de géométrie finale complète.',
        'Les refus de modération conservés ne sont pas réessayés par cet audit.',
        'Wolf : la fiche Hot Toys MMS443 annonce deux canons d’épaule, mais le kit actuel livre un canon unitaire avec une seule bouche. Le second côté et le montage simultané restent non couverts; aucune paire complète n’est déclarée.',
    ],
    'verification': {
        'sourceJsonParsed': True,
        'allOriginalOccurrencesPreserved': sum(len(r['origins']) for r in records.values()) == len(data['films-neca']['entries']) + len(data['games-comics']['candidates']),
        'everyCandidateHasSourceUrl': all(r['sourceUrls'] for r in records.values()),
        'assetAndPartExistenceAndHashesChecked': True,
        'newRecompositionTest': False, 'gameplayTests': False, 'browserInteraction': False, 'humanArtApproval': False,
        'modifiedProjectPaths': ['production/modular-weapons-20261207/research/continuation-coverage.json', 'production/modular-weapons-20261207/research/continuation-coverage.md'],
    },
}

def esc(v):
    return str(v or '').replace('|', '/').replace('\n', ' ')

def source_links(r):
    return ' · '.join('[source ' + str(i + 1) + '](' + url + ')' for i, url in enumerate(r['sourceUrls']))

md = [
    '# Couverture de la continuation — 8 décembre 2026', '',
    '**Ce rapport réconcilie tous les candidats des deux registres ciblés. Il ne prétend pas couvrir toutes les armes de toute la franchise.**', '',
    f"Base : branche `{report['basis']['branch']}`, commit `{report['basis']['headCommit']}`, avec les fichiers de travail présents lors de l’audit. Les SHA-256 exacts des {len(INPUTS)} entrées se trouvent dans le JSON compagnon.", '',
    f"Les registres contiennent **{len(data['films-neca']['entries'])} lignes films/NECA** et **{len(data['games-comics']['candidates'])} lignes jeux/comics**, soit **{len(records)} identités uniques**. `machiko-rifle-neca` apparaît deux fois; les deux preuves sont conservées. Le catalogue local contient {len(entries)} entrées et {len(assets)} assets; le fichier modulaire contient {len(kits)} kits et {report['basis']['modularPartCount']} pièces. Ces totaux sont ceux du catalogue, pas des armes distinctes attestées dans la franchise.", '',
    '## États réellement relevés', '',
    '| État du candidat | Nombre | Sens |', '| --- | ---: | --- |',
]
for state, definition in STATUS.items():
    md.append(f'| `{state}` | {counts.get(state, 0)} | {definition} |')
md += ['', '**Un kit disponible reste une production à valider artistiquement.** Les PNG et leurs empreintes sont contrôlés ici. Les erreurs nulles de recomposition sont recopiées depuis les kits; cet audit ne les re-mesure pas. Il ne déclare aucune arme entièrement certifiée en dimensions, perspective, tous côtés et états.', '',
       '## Alias démontrés et correspondances limitées', '', '| Candidat historique | Identité du catalogue | Preuve |', '| --- | --- | --- |']
for cid, v in ALIASES.items():
    md.append(f"| `{cid}` | `{v['target']}` | {v['proof']} |")
md += ['', 'Les candidats `scar-gauntlet`, `celtic-gauntlet` et `chopper-gauntlet` étaient sans côté précisé. Les nouveaux kits prouvent les gantelets offensifs droits; ils sont listés comme couverture partielle à comparer, sans transformer tous les gantelets de ces personnages en travail terminé.', '',
       'Le kit `falconer-drone` utilise **Hot Toys MMS137**. Le candidat historique cite **NECA Series 7**. Les deux géométries d’ailes restent distinctes; le même identifiant ne suffit pas à valider les deux éditions.', '',
       '## Registre complet des candidats', '',
       'Les colonnes « modèle / kit » décrivent le modèle correspondant ou le rapprochement à contrôler. Pour une correspondance à comparer, sa présence ne clôture pas le candidat.', '',
       '| Candidat exact | État | Modèle / kit observé | Source et suite nécessaire |', '| --- | --- | --- | --- |']
for r in records.values():
    m = r['modelEvidence']
    observed = ('`' + m['modelId'] + '`' + (f" — {m['nativePartCountAcrossViews']} pièces / {len(m['kitIds'])} vue(s)" if m.get('kit') else ' — sans kit')) if m else 'Aucun modèle exact'
    if not m and r['generationFilePresent']:
        observed = 'PNG généré présent; intégration catalogue/kit non constatée'
    if r['relatedModelsToCompare']:
        observed += '; comparer ' + ', '.join('`' + v['modelId'] + '`' for v in r['relatedModelsToCompare'])
    if r.get('submodels'):
        observed = '; '.join('`' + m['modelId'] + '` — ' + (str(m['kit']['partCount']) + ' pièces' if kit_complete(m) else 'absent / bloqué' if m['modelId'] in r['submodelToolBlocks'] else 'absent') for m in r['submodels'])
    md.append(f"| `{r['id']}`<br>{esc(r['label'])} | `{r['status']}` | {observed} | {source_links(r)}<br>{esc(r['remainingActionOrLimitation'])} |")
md += ['', '## Kits supplémentaires et couverture de portée limitée', '',
       'Ces modèles sont effectivement au catalogue modulaire. Ils complètent le suivi historique ou couvrent seulement une édition/un côté d’un candidat encore à comparer.', '',
       '| Modèle exact | Pièces | Portée |', '| --- | ---: | --- |']
for m in additional_models:
    md.append(f"| `{m['modelId']}` — {esc(m['label'])} | {m['nativePartCountAcrossViews']} / {len(m['kitIds'])} vue(s) | {esc(m['reasonForSeparateListing'])} |")
md += ['', '## Module véhicule séparé', '',
       f"La Capture Jaw du Blade Fighter possède un maître et {len(vehicle['parts'])} pièces natives dans `continuation-20261208/capture-jaw/`. Le manifeste indique `{vehicle['status']}` et `runtimeEnabled: false`. Les {len(vehicle_checks)} empreintes de fichiers natifs sont contrôlées ; ce module n’entre pas dans les totaux de kits équipables. Son gameplay est une proposition de conception et son montage véhicule reste à réaliser.", '',
       'La tentative d’état compact du combistick Wolf est bloquée séparément. Elle ne retire pas le kit déployé existant et ne crée pas une nouvelle arme dans le catalogue.', '']
md += ['', '## Références inspectées pendant la continuation', '',
       'Les photos restent des références originales; aucune modification de ces photos n’est nécessaire à ce rapport. Seules les références effectivement choisies par la production doivent être reprises dans son manifeste natif. Références conservées dans `production/modular-weapons-20261207/research/continuation-references/`.', '']
for v in visual_findings:
    md += ['### ' + v['subject'], '', 'Sources : ' + ' · '.join('[' + s['type'] + '](' + s['url'] + ')' for s in v['sources']) + '.', '',
           'Fichiers utiles : ' + ', '.join('`' + x + '`' for x in v['localReferences']) + '.', '',
           '**Visible :** ' + ' '.join(v['observed']), '', '**Limites :** ' + ' '.join(v['notEstablished']), '']
md += ['## Travail restant hors des candidats nommés', '']
for item in report['outstandingScopeFromOriginalResearch']:
    md.append('- ' + item)
md += ['', '## Limites et vérifications', '']
for item in report['globalLimits']:
    md.append('- ' + item)
md += ['', f'Vérifications effectuées : lecture des {len(INPUTS)} JSON, conservation des 104 occurrences historiques, source URL pour chaque candidat, présence des masters/pièces et comparaison de leurs empreintes. Les refus des nouvelles générations sont joints séparément aux candidats subdivisés. Aucun fichier de catalogue ou de spec n’est modifié par ce rapport. Aucun nouveau test de gameplay, parcours navigateur ou accord artistique humain n’est revendiqué.', '']

OUT.mkdir(parents=True, exist_ok=True)
(OUT / 'continuation-coverage.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
(OUT / 'continuation-coverage.md').write_text('\n'.join(md))
print(json.dumps({'countsByStatus': dict(counts), 'uniqueCandidates': len(records), 'originalOccurrences': sum(len(r['origins']) for r in records.values()), 'catalogueEntries': len(entries), 'catalogueAssets': len(assets), 'kits': len(kits), 'parts': report['basis']['modularPartCount'], 'extraOrScopedModels': len(additional_models), 'outputs': [str(OUT / 'continuation-coverage.json'), str(OUT / 'continuation-coverage.md')]}, ensure_ascii=False, indent=2))
