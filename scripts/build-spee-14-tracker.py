"""Generate and validate the SPEE 14 workbook from the frozen SPEE 13 archive.

Run with Python 3.10+, openpyxl, Node 24 and the project's esbuild dependency.
No network, live player record or development server is used.
"""
from io import BytesIO
import json
from math import tau
from pathlib import Path
import re
import runpy
import subprocess
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo
from xml.etree import ElementTree

from openpyxl import load_workbook
from openpyxl.formatting.rule import CellIsRule, FormulaRule
from openpyxl.styles import Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.worksheet.hyperlink import Hyperlink
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / 'app/game/spee'
ARCHIVE = ROOT / 'docs/spee-livraison/SPEE-13-suivi.xlsx'
OUT = ARCHIVE.with_name('SPEE-14-suivi.xlsx')
# Use the same typography, page setup and table colours as the archive.
base = runpy.run_path(str(ROOT / 'scripts/build-spee-tracker.py'))
require, paint, span = (base[k] for k in ('require', 'paint', 'span'))
NAVY, TEAL, BLUE, GOLD, INK, LIGHT, WHITE = (
    base[k] for k in ('NAVY', 'TEAL', 'BLUE', 'GOLD', 'INK', 'LIGHT', 'WHITE'))
VIOLET, EDIT = '574386', 'FFF3D6'
HOME, ORDERS, GATES, CLUES = 'SPEE 14', 'Contrats 14', 'Épreuves 14', 'Traces 14'
PORTS, VIEW, MAPS, QA = 'Stations 14', 'Visibilité 14', 'Reliefs 14', 'Recette 14'
PANELS = [HOME, ORDERS, GATES, CLUES, PORTS, VIEW, MAPS, QA]
RESULTS = ['À vérifier', 'Validé', 'À corriger', 'Bloqué']

NODE = r"""
import {build} from 'esbuild';
import {hasBodyDEM} from './bodyDEM.ts';
import {BODIES} from './solar.ts';
import {orders,qualifications,trials,qualification} from './earthOrders.ts';
import {fieldPoint,floodFor} from './earthFlood.ts';
import data from './data/earthRegister.json' with {type:'json'};
// Exclude the kit and its terrain rasters. The layout and cargo timing
// exports are independent of inventory transactions.
const {outputFiles}=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export {STAR_SYSTEMS} from './starCatalog';
    export {FRONTIER_SIZE} from './frontier';
    export {stationJob,surveyRange} from './galaxyRoutes';
    export {cargoSide,loadTime} from './stationInterior';
  `},plugins:[{name:'kit',setup(ctx){
    ctx.onResolve({filter:/fieldKit$/},()=>({sideEffects:false,external:true,path:new URL('./fieldKit.ts',import.meta.url).href}));
  }}],bundle:true,format:'esm',platform:'node',write:false,
});
const {STAR_SYSTEMS,FRONTIER_SIZE,stationJob,surveyRange,cargoSide,loadTime}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const ports=[];
for(const s of STAR_SYSTEMS)for(const b of s.bodies){
  if(b.kind!=='station')continue;
  const job=stationJob({interstellar:{mode:'docked',systemId:s.id,target:b.id}});
  ports.push({id:b.id,name:b.name,system:s.name,side:cargoSide({station:b.id}),
    contacts:s.pilots.length,job:job.name,object:job.id,km:surveyRange(job)/1000});
}
const sites=data.sites.map(s=>{
  const f=floodFor({trip:{id:s.id,elapsed:0}});
  return {id:s.id,name:s.name,cycle:f?.name,period:f?.period};
});
const clues=orders.flatMap(o=>o.clues.map((c,i)=>({
  ...c,key:o.id,site:o.site,num:i+1,...fieldPoint(data.sites[o.site-1],c.east,c.south)
})));
const branch=(keys,peak)=>qualification({
  dossier:{peak,records:keys.map(code=>({order:'T-CT-'+code})),faults:0}
}).finale;
const branches=[branch(['19A','17A'],80),branch(['17A'],80),branch([],39),branch([],40)];
const bodies=BODIES.filter(b=>hasBodyDEM(b.id));
process.stdout.write(JSON.stringify({orders,qualifications,trials,sites,clues,branches,
  ports,loadTime,bodies,addresses:FRONTIER_SIZE}));
"""


def sources():
    data = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', NODE], cwd=APP, encoding='utf-8'))
    orders = data['orders']
    codes = {o['id'] for o in orders}
    require(len(orders) == len(codes) == 26 and len(data['sites']) == 20, 'Registre 14')
    require({o['site'] for o in orders} == set(range(1, 21)), 'Couverture des sites')
    require(data['trials'] == ['T-CT-06C', 'T-CT-12C', 'T-CT-18C'], 'Épreuves')
    require(data['branches'] == [o['id'] for o in orders[-4:]] ==
            ['T-CT-20A', 'T-CT-20B', 'T-CT-20C', 'T-CT-20E'], 'Priorité des finales')
    require(all(set(o['needs']) <= codes for o in orders), 'Prérequis')
    require(len(data['ports']) == 13 and data['loadTime'] == 2, 'Quais')
    require(len(data['bodies']) == 6 and data['addresses'] == 2**48, 'Surfaces et adresses')
    return data


def jump(cell, tab, row=1, column='A'):
    cell.hyperlink = Hyperlink(ref=cell.coordinate, location=f"'{tab}'!{column}{row}",
                               display=str(cell.value))


def lookup(sheet, column=1):
    return {sheet.cell(i, column).value: i for i in range(5, sheet.max_row+1)}


def table(book, title, caption, tip, headings, widths, rows, color=TEAL, freeze=2, formats=None):
    sheet = base['table'](book, title, caption, tip, headings, widths, rows, color, freeze, formats)
    jump(sheet['A1'], HOME)
    sheet['A1'].value = '‹ SPEE 14'
    sheet['A1'].hyperlink.display = sheet['A1'].value
    sheet.oddFooter.left.text = 'SPEE 14  /  ' + title
    sheet.row_dimensions[2].height = 38
    sheet.row_dimensions[4].height = 39
    for i in range(5, sheet.max_row+1):
        sheet.row_dimensions[i].height += 8
    return sheet


def dropdown(sheet, column, values, note=None):
    area = f'{column}5:{column}{sheet.max_row}'
    validation = DataValidation(type='list', formula1='"' + ','.join(values) + '"',
                                showErrorMessage=True, errorStyle='stop')
    validation.errorTitle = 'État inconnu'
    validation.error = 'Sélectionnez un état dans la liste.'
    sheet.add_data_validation(validation)
    validation.add(area)
    for i in range(5, sheet.max_row+1):
        paint(sheet[f'{column}{i}'], EDIT, GOLD, bold=True)
        if note:
            paint(sheet[f'{note}{i}'], 'FFFAEC')
    for status, bg, fg in [('Déposé', 'D9F3E9', TEAL), ('Validé', 'D9F3E9', TEAL),
                           ('En cours', 'DFEDFD', BLUE), ('À corriger', 'FFDAD9', '8C2822'),
                           ('À reprendre', 'FFDAD9', '8C2822'), ('Bloqué', 'EDE5F7', VIOLET)]:
        if status in values:
            sheet.conditional_formatting.add(area, CellIsRule(
                operator='equal', formula=[f'"{status}"'], font=Font(color=fg, bold=True),
                fill=PatternFill('solid', fgColor=bg)))


def ground(book, data):
    grades, trials = data['qualifications'], data['trials']
    sites = {s['id']: s for s in data['sites']}
    conditions = {'high': 'Marée haute', 'low': 'Basses eaux', 'thermal': 'T · thermique',
                  'clear': 'T · vision directe', None: 'Libre'}
    rules = {None: 'Observation et retour', 'unseen': 'Aucune image avant le dépôt',
             'uncloaked': 'Camouflage interdit', 'quiet': 'Indice inférieur à 60',
             'cleaner': 'Aucune image. Indice −12 au dépôt, plancher ARGOS maintenu.'}
    branches = {
        'T-CT-20A': '19A déposé, même si 17A est déposé.',
        'T-CT-20B': '17A déposé sans 19A.',
        'T-CT-20C': 'Ni 19A ni 17A. Pic historique inférieur à 40.',
        'T-CT-20E': 'Ni 19A ni 17A. Pic historique de 40 ou plus.',
    }
    rows = []
    for order in data['orders']:
        key = order['id']
        needs = branches.get(key) or ' + '.join(order['needs']) or '—'
        if order['site'] == 19:
            needs = 'Indice actuel de 80 ou plus'
        rows.append((key, sites[order['site']]['name'], order['name'], grades[order['level']],
                     needs, rules[order.get('rule')], len(order['clues']), 'À lancer', None))
    sheet = table(book, ORDERS, '01    /    Reconnaissances terrestres',
                  'Une copie par partie. Saisir le suivi en jaune. Choisir une seule finale. '
                  'Cliquer sur la référence pour ouvrir la bible, sur le nombre de traces pour voir le parcours.',
                  'Référence|Lieu|Reconnaissance|Qualification locale|Prérequis en plus du niveau|Consigne|Traces|Suivi|Notes de partie',
                  [18, 30, 34, 20, 32, 29, 13, 19, 30], rows)
    dropdown(sheet, 'H', ['À lancer', 'En cours', 'Déposé', 'À reprendre'], 'I')
    positions = lookup(sheet)
    legacy = {key: (tab, row) for tab in ['Contrats', 'Variantes']
              for key, row in lookup(book[tab]).items()}
    site_rows = lookup(book['Sites'])
    for order in data['orders']:
        key = order['id']
        i = positions[key]
        jump(sheet[f'A{i}'], *legacy[key])
        jump(sheet[f'B{i}'], 'Sites', site_rows[order['site']])
        jump(sheet[f'D{i}'], GATES, 5+order['level'])
        paint(sheet[f'G{i}'], 'E0F4EF', TEAL, bold=True, align='center')
        if key in trials or key in branches:
            paint(sheet[f'A{i}'], TEAL if key in trials else VIOLET, WHITE, bold=True)

    steps = []
    for i, clue in enumerate(data['clues'], 5):
        number, site, key = clue['num'], sites[clue['site']], clue['key']
        if number == 1:
            jump(sheet[f'G{positions[key]}'], CLUES, i)
        cycle = f"{site['cycle']} · {site['period']} s" if site.get('period') else '—'
        steps.append((key, number, clue['label'], conditions[clue.get('condition')], cycle,
                      clue['east'], clue['south'], clue['lat'], clue['lon'], site['name']))
    trace = table(book, CLUES, '03    /    Parcours à pied',
                  'L à moins de 7,5 m, masque actif et chargé. Viser la trace ou approcher à moins de 1,6 m. '
                  'Les décalages sont mesurés depuis le point du registre. Les cycles sont simulés.',
                  'Contrat|Étape|Observation|Condition|Cycle local|Est en m|Sud en m|Latitude en °|Longitude en °|Lieu',
                  [18, 12, 32, 23, 24, 13, 13, 19, 19, 32], steps, formats={8: '0.000000', 9: '0.000000'})
    for i, step in enumerate(steps, 5):
        jump(trace[f'A{i}'], ORDERS, positions[step[0]])
        if step[3] != 'Libre':
            paint(trace[f'D{i}'], 'DFEDFD', BLUE, bold=True)

    gates = [('Départ', grades[0], 'Ouvrir le registre terrestre.', 'Choisir une reconnaissance accessible.',
              'Les qualifications sont locales à SPEE. Le rang de campagne reste inchangé.')]
    for j, trial in enumerate(trials):
        row = rows[positions[trial]-5]
        gates.append((trial, grades[j+1], grades[j]+' · '+row[4], row[5],
                      'Valider les trois traces puis remonter à bord.'))
    for i, key in enumerate(data['branches'], 1):
        gates.append((key, 'Finale '+str(i), branches[key], rows[positions[key]-5][5],
                      'Une seule finale par dossier. La branche est conservée après le choix.'))
    gates.extend([
        ('Dépôt', 'Retour à bord', 'Relever les traces dans l’ordre.', 'Remonter à moins de 12 km du site.',
         'Une règle enfreinte entraîne un refus. Le dossier permet de réessayer.'),
        ('Honneur', 'Dossier local', 'Chaque dépôt rapporte 4 points.',
         'Ajouter 3 sans image et 2 sans camouflage.',
         'Retirer 2 par échec ou abandon après engagement. Un simple relevé libre ne vaut aucun dépôt.'),
        ('Indice', 'ARGOS', 'Une image ajoute 8 points, ou 16 sur le site 5.',
         'Dès 60, ARGOS maintient un minimum de 40.',
         'Un retour discret retire 5 points. Cleaner retire 12 points. Le pic historique est conservé.'),
        ('Passage', 'Refuge', 'La hauteur du passage varie avec la sortie.',
         'À partir de 0,42 m, contourner à l’est ou attendre au refuge.',
         'Huit sites ont un cycle local. Le geyser du site 10 produit de la vapeur.'),
    ])
    gates_sheet = table(book, GATES, '02    /    Qualifications, finales et retour',
                        'Les trois épreuves sont successives. Après Elder, la première condition satisfaite parmi les quatre finales fixe le parcours du site 20.',
                        'Repère|Résultat|Accès|Règle|Effet sur la partie',
                        [19, 22, 38, 40, 54], gates, freeze=1)
    for i, row in enumerate(gates, 5):
        if row[0] in positions:
            jump(gates_sheet[f'A{i}'], ORDERS, positions[row[0]])
            paint(gates_sheet[f'A{i}'], TEAL if row[0] in trials else VIOLET, WHITE, bold=True)


def stations(book, data):
    rows = []
    for p in data['ports']:
        right = p['side'] == 1
        rows.append((p['name'], p['system'], 'Gauche' if right else 'Droite',
                     'Droite' if right else 'Gauche', p['contacts'], p['job'], p['km'],
                     'À vérifier', None))
    ws = table(book, PORTS, '04    /    Quais et relevés orbitaux',
               'Gauche et droite en sortant du sas. La première cible suppose un journal vierge. '
               'Accepter à bord, faire un nouveau relevé avec L puis livrer au même quai. Le troc se fait à pied.',
               'Station|Système|Comptoir|Fret|Contacts|Première cible|Portée en km|Visite testée|Preuve ou anomalie',
               [32, 27, 16, 15, 15, 29, 22, 19, 36], rows, BLUE, formats={7: '#,##0.000'})
    objects = lookup(book['Objets'], 14)
    systems = lookup(book['Systèmes'])
    for i, p in enumerate(data['ports'], 5):
        jump(ws[f'A{i}'], 'Objets', objects[p['id']])
        jump(ws[f'B{i}'], 'Systèmes', systems[p['system']])
        jump(ws[f'F{i}'], 'Objets', objects[p['object']])
    dropdown(ws, 'H', RESULTS, 'I')


def engineering(book, data):
    rows = [
        ('Champ de vision', 'Sol et ville', 'Les six plans de la caméra filtrent les 16 tuiles de chaque anneau. '
         'Seuls les triangles retenus du sol sont soumis.', 'Tourner sur place sans reconstruire le voisinage.',
         'Les cellules hors champ restent en mémoire tant que le rayon et le budget le permettent.',
         'Visibility.ts, planetGrid.ts'),
        ('Niveaux de détail', 'Faune et décors', 'Pour les animaux, les seuils de 24 et 48 m ont une marge de 12 %.',
         'Faire un aller-retour lent sur un seuil, puis un saut de plusieurs niveaux.',
         'Faune jusqu’à 240 m et traces jusqu’à 18 m à pied. Animation sur processeur.', 'Visibility.ts, PlanetFauna.ts'),
        ('Chargement à 360°', 'Quartiers urbains', 'Rayon de 1 370 à 3 800 m, prolongé de 240 à 2 200 m selon la vitesse. '
         'L’orientation détermine les dessins.', 'Regarder derrière après stabilisation puis franchir une limite de secteur.',
         'Budget de 20 Mio et 90 éléments au maximum pour le cache de ville.', 'PlanetCity.ts'),
        ('Tuiles XYZ', 'Routes et bâtiments', 'Neuf tuiles au niveau 14. Deux lectures simultanées et trois anciennes tuiles gardées en réserve.',
         'Traverser l’antiméridien puis revenir. Comparer les lectures et la réserve.',
         'Une publication au plus par image. Une tuile en réserve ne participe plus aux collisions.',
         'planetStreets.ts'),
        ('Couvert', 'Végétation et galets terrestres', 'Le disque de 24 m garde les couleurs et les positions dans toutes les directions.',
         'Tourner à 180° et vérifier le retour des mêmes plantes.',
         'Le couvert proche s’efface progressivement jusqu’à 19 m de la caméra.', 'planetCover.ts'),
        ('Biosphère', 'Sols interstellaires', 'Rayon de 166 m autour du joueur. Trois niveaux de détail pour la flore et les roches.',
         'Forer puis vérifier la fuite des animaux pendant six secondes, y compris hors champ.',
         'Faune locale à la visite. La végétation et les pierres sont décoratives.',
         'ExoHabitat.ts, ExoGround.ts'),
        ('Préchargement', 'Géométrie proche', 'Les attributs de sommets des voisins peuvent être envoyés avant leur premier dessin.',
         'Comparer les transferts visibles et anticipés pendant une rotation.',
         'Deux géométries et 512 Kio au plus par image. Les index attendent le premier dessin.', 'Visibility.ts'),
        ('Occlusion', 'Volumes fixes', 'WebGL 2 interroge la profondeur déjà produite par les objets opaques.',
         'Masquer une cellule puis changer rapidement de point de vue.',
         '6 requêtes par image, 18 en attente, expiration après 24 images. Désactivé en rendu scindé.',
         'VisibilityPass.ts, PlanetView.ts'),
        ('Calcul asynchrone', 'Végétation terrestre et distante',
         'WebGPU classe les sphères par groupes de 64. Résultat accepté si la caméra et la révision restent compatibles.',
         'Comparer les modes WebGPU et processeur après un demi-tour et après changement de terrain.',
         'Lots admissibles de 512 à 1 048 576 sphères. Repli sur le processeur. Le plafond ne mesure aucun débit.',
         'FrustumBatch.ts, planetCover.ts, ExoHabitat.ts'),
        ('Occultations', 'Corps en orbite', 'Masquer un globe entièrement couvert si les distances le permettent.',
         'Tester une éclipse partielle, un chevauchement complet et des anneaux visibles.',
         'Un anneau transparent ne masque pas un autre corps.', 'stellarVisibility.ts, StarView.ts'),
        ('Détail orbital', 'Globe lointain', 'Trois niveaux selon le diamètre projeté. Seuils montants de 64 puis 340 pixels.',
         'Réduire le diamètre sous 280 puis 50 pixels.', 'Les seuils dépendent de la résolution du tampon de dessin.',
         'stellarVisibility.ts, StarView.ts'),
        ('Adresses', 'Systèmes générés', 'Un identifiant de 48 bits permet de régénérer les données à la demande.',
         'Revenir après éviction et comparer les identifiants, les positions et le contrat.',
         'Espace fini de 281 474 976 710 656 adresses. Une adresse ne garantit ni quai ni vie.',
         'frontier.ts, starCatalog.ts'),
    ]
    table(book, VIEW, '05    /    Visibilité et mémoire',
          'Les seuils viennent du code. Pour mesurer la fluidité, noter matériel, navigateur, résolution et temps par image. '
          'Le banc scripts/qa-spee-visibility.mjs mesure la sélection sur processeur.',
          'Mécanisme|Périmètre|Fonctionnement|À observer|Limites|Module sous app/game/spee',
          [24, 25, 45, 37, 46, 34], rows, VIOLET, freeze=1)
    raw = []
    for body in data['bodies']:
        key = body['id']
        source = json.loads((APP / f'data/{key}DEM.json').read_text(encoding='utf-8'))
        require(source['id'] == key and source['width'] == 2*source['height'], key)
        kind = 'Forme SPICE rapportée à la sphère moyenne' if 'frame' in source else 'Altitudes sur le repère de la mission'
        raw.append((body['name'], kind, body['radius']/1000, source['width'], source['height'],
                    360/source['width'], tau*body['radius']/source['width']/1000, source['scale'],
                    source['credit'], f'data/{key}DEM.json'))
    table(book, MAPS, '06    /    Reliefs du Système solaire',
          'Pas équatorial moyen = circonférence de la sphère ÷ colonnes. Le pas vertical est une unité de codage. '
          'Les ondulations ajoutées sous la maille sont synthétiques. Trois grilles décodées restent en cache.',
          'Corps|Référence|Rayon en km|Colonnes|Lignes|Pas en °|Pas à l’équateur en km|Unité verticale en m|Provenance|Fichier sous app/game/spee',
          [18, 30, 16, 15, 14, 14, 20, 19, 46, 31], raw, BLUE, freeze=1,
          formats={3: '#,##0.0', 6: '0.00', 7: '0.000', 8: '0.00'})


def checks(book):
    # This is an empty acceptance log, independent of the player's progress.
    rows = [
        ('Départ', '01A et 01C', 'Essayer 01C puis déposer 01A à bord et relancer 01C.',
         'Le premier refus disparaît. Signaler tout double dépôt.', 'terre-orders'),
        ('Épreuves', '06C, 12C, 18C', 'Vérifier prérequis, qualification et reprise après chaque étape.',
         'Les trois passages ouvrent successivement Adjutant, Elite et Elder.', 'terre-orders'),
        ('Finales', 'Site 20', 'Comparer quatre dossiers séparés selon les conditions de la feuille Épreuves 14.',
         'Une seule finale par dossier. Le pic historique départage 20C et 20E.', 'terre-orders'),
        ('Crue', 'Refuge et passage', 'Attendre la fermeture puis rejoindre le refuge et attendre la décrue.',
         'Pouvoir regagner la rive. Vérifier la vapeur sur le site 10.', 'terre-orders'),
        ('Amarrage', 'Deux coques', 'I à quai, V pour la vue, R pour guider, H vers la cabine, E pour remonter.',
         'Le chariot freine. Le joueur retrouve la même coque amarrée. Le hall est commun aux quais.', 'station-interior'),
        ('Troc', 'Stock partagé', 'Céder deux fers puis commander du carbone. Attendre les deux secondes de chargement et la livraison.',
         'Un seul débit au retrait. Annuler avant retrait ne coûte rien. Les logements restent fermés.', 'station-interior'),
        ('Relevé', 'Quai d’origine', 'Accepter à bord, relever la cible dans la portée indiquée puis revenir au quai.',
         'Coût de 2 unités et recharge de 35 à la livraison, plafonnée à 100.', 'frontiers'),
        ('Visibilité', 'Terre', 'Tourner de 180° en ville et en forêt. Vérifier la reprise après une excavation.',
         'Les voisins restent disponibles. Les hauteurs excavées remplacent les anciennes.', 'visibility'),
        ('Rendu orbital', 'Planètes', 'Comparer éclipses partielles et totales et vérifier les changements de niveau.',
         'Les anneaux et les portions visibles sont conservés.', 'frontier-routes'),
        ('Jeu distant', 'Système généré', 'Revenir à la même adresse après des sauts puis livrer au quai initial.',
         'L’identité des corps et la cible du contrat restent stables.', 'frontier-routes'),
        ('Relief', 'Six grilles', 'Comparer la carte et la collision au sol au passage du méridien et des pôles.',
         'Pas de rupture à la couture. La grille ne résout pas les détails métriques.', 'body-dem'),
        ('Excavation', 'Terre', 'À pied hors mission, masque actif, N sur sol sec à 6 m devant soi. Sauvegarder puis reprendre.',
         '8 unités, rayon 4 m, profondeur 1,6 m, 48 creux par sortie. Rives, routes et constructions protégées.', 'earth-cuts'),
        ('Forage', 'Monde solide distant', 'N en orbite proche. E pour poser puis sortir. G à pied. Vérifier une nouvelle visite.',
         'Rayon 4,2 m, pas de 2 m jusqu’à 6 m. 128 traces au total. Train de pose protégé.', 'exo'),
        ('Navigation', 'Surface distante', 'Changer de cap en approche. Traverser un pôle puis rejoindre la navette à 12 m ou moins.',
         'Le cap reste continu. La reprise d’orbite conserve le monde actif. Le sol est procédural.', 'exo'),
    ]
    entries = []
    for area, scope, action, result, suite in rows:
        path = f'tests/spee-{suite}.test.mjs'
        require((ROOT / path).is_file(), path)
        entries.append((area, scope, action, result, path, RESULTS[0], None))
    sheet = table(book, QA, '07    /    Journal des essais',
                  'Grille de vérification manuelle, vierge à la génération. Conserver la date, la machine et la preuve. '
                  'Les suites citées couvrent des comportements associés. Un résultat visuel demande une observation en jeu.',
                  'Sujet|Périmètre|Mode opératoire|Résultat attendu et limites|Test associé|Verdict|Date, machine et preuve',
                  [19, 24, 46, 46, 34, 20, 35], entries, GOLD, freeze=1)
    dropdown(sheet, 'F', RESULTS, 'G')


def overview(book, data):
    ws = book.create_sheet(HOME, 0)
    base['configure'](ws, NAVY)
    ws.sheet_view.zoomScale = 85
    ws.oddFooter.left.text = 'SPEE 14  /  Tableau de bord'
    ws.page_setup.fitToHeight = 1
    ws.print_area = 'A1:H25'
    ws.freeze_panes = 'A4'
    for i in range(1, 9):
        ws.column_dimensions[get_column_letter(i)].width = 19
    for i, height in enumerate([26, 42, 30, 7, 33, 25, 7, 29, 24, 8, 24, 33, 33,
                                33, 33, 8, 27, 35, 35, 35, 35, 8, 24, 33, 29], 1):
        ws.row_dimensions[i].height = height

    span(ws, 1, 1, 8, 'SPEE    /    14       •       CARNET D’EXPÉDITION', NAVY, '7FF0D7', 11, True)
    span(ws, 2, 1, 8, 'De la reconnaissance terrestre au quai orbital', NAVY, WHITE, 22, True)
    span(ws, 3, 1, 8, 'Suivi manuel    /    Conserver une copie par partie. Les cellules jaunes sont à renseigner. '
         'Les compteurs ci-dessous évoluent avec les menus déroulants.', NAVY, 'CEE1EE', 10)
    keys = f"'{ORDERS}'!$A$5:$A$30"
    progress = f"'{ORDERS}'!$H$5:$H$30"

    def deposits(key):
        return f'COUNTIFS({keys},"{key}",{progress},"Déposé")'

    checks = book[QA].max_row-4
    finals = deposits('T-CT-20*')
    kpis = [
        (f'=COUNTIF({progress},"Déposé")-MAX(0,{finals}-1)', 23, 'Dépôts en jeu', TEAL),
        ('=' + '+'.join(map(deposits, data['trials'])), 3, 'Épreuves déposées', TEAL),
        (f"""=COUNTIF('{PORTS}'!$H$5:$H$17,"Validé")""", 13, 'Quais vérifiés', BLUE),
        (f"""=COUNTIF('{QA}'!$F$5:$F${checks+4},"Validé")""", checks, 'Essais validés', GOLD),
    ]
    formulas = {}
    for i, (formula, limit, label, colour) in enumerate(kpis):
        col = 2*i+1
        cell = span(ws, 5, col, col+1, formula, colour, WHITE, 20, True)
        cell.number_format = f'0" / {limit}"'
        formulas[cell.coordinate] = formula
        span(ws, 6, col, col+1, label, LIGHT, colour, 11, True)
    for i, (n, label, color) in enumerate([
            (len(data['sites']), 'Sites terrestres', TEAL),
            (len(data['clues']), 'Traces ordonnées', TEAL),
            (len(data['ports']), 'Stations du registre', BLUE),
            (len(data['bodies']), 'Grilles de relief', BLUE)]):
        col = 2*i+1
        span(ws, 8, col, col+1, n, LIGHT, color, 18, True)
        span(ws, 9, col, col+1, label, LIGHT, INK, 10)
    for i, (title, color) in enumerate([('PARTIE    /    TERRE ET ESPACE', TEAL), ('TECHNIQUE    /    CONTRÔLES', VIOLET)]):
        span(ws, 11, 1+i*4, 4+i*4, title, color, WHITE, 10, True)

    links = [(ORDERS, '26 parcours et suivi des dépôts'), (GATES, 'Prérequis, Indice et finales'),
             (CLUES, 'Coordonnées et conditions de lecture'), (PORTS, 'Troc, trafic et première cible'),
             (VIEW, 'Budgets et limites du rendu'), (MAPS, 'Maille, sources et précision'),
             (QA, 'Scénarios et résultats à consigner'), ('Synthèse', 'Archive des 13 feuilles de SPEE 13')]
    for j, (tab, text) in enumerate(links):
        row, c = 12+j%4, 1+4*(j//4)
        color = (TEAL if j < 3 else BLUE if j in (3, 5) else GOLD if j == 6 else VIOLET)
        title = 'SPEE 13' if tab == 'Synthèse' else tab
        jump(span(ws, row, c, c, title+'  ›', LIGHT, color, 11, True), tab)
        span(ws, row, c+1, c+3, text, WHITE, INK, 10)
    span(ws, 17, 1, 8, 'LECTURE DU SUIVI', NAVY, WHITE, 11, True)
    notes = [
        ('Une finale par dossier', '22 reconnaissances et une finale parmi quatre donnent au maximum 23 dépôts. '
         'Le compteur ne retient qu’une finale. Le registre de jeu reste la référence.'),
        ('Honneur et rang', 'Les épreuves ouvrent des qualifications locales. Un dépôt atteste une reconnaissance et un retour à bord. '
         'Le rang de campagne et les trophées restent distincts.'),
        ('Portée des mesures', 'Quais et essais comptent les vérifications manuelles saisies. Les seuils de rendu et les limites de mémoire '
         'décrivent la configuration du jeu. Mesurer les performances sur la machine cible.'),
        ('Fidélité géographique', 'Les distances sont en mètres. La qualité locale dépend des données disponibles. '
         'Les détails sous la maille des grilles et les paysages des systèmes générés sont simulés.'),
    ]
    for row, (title, text) in enumerate(notes, 18):
        span(ws, row, 1, 2, title, LIGHT, NAVY, 11, True)
        span(ws, row, 3, 8, text, WHITE, INK, 10)
    ws.conditional_formatting.add('A18:B18', FormulaRule(
        formula=[finals+'>1'], fill=PatternFill('solid', fgColor='FFDAD9'),
        font=Font(color='8C2822', bold=True)))
    span(ws, 23, 1, 8, 'TRAÇABILITÉ', NAVY, WHITE, 10, True)
    span(ws, 24, 1, 8, 'Sources    /    SPEE-13-suivi.xlsx, earthOrders.ts, earthFlood.ts, stationInterior.ts, galaxyRoutes.ts et bodyDEM.ts. '
         'Les références bleues ou vertes mènent au détail.', LIGHT, INK, 10)
    span(ws, 25, 1, 8, 'Régénération    /    scripts/build-spee-14-tracker.py recrée ce fichier et efface les saisies. '
         'Conserver les annotations dans une copie.', LIGHT, GOLD, 10, True)
    return formulas


def serialize(book, formulas):
    """Provide numeric zero caches for the four counters of this blank form."""
    source, result = BytesIO(), BytesIO()
    book.save(source)
    with ZipFile(source) as files, ZipFile(result, 'w') as archive:
        for path in sorted(files.namelist()):
            xml = files.read(path)
            if path == 'docProps/core.xml':
                xml = re.sub(rb'(<dcterms:modified[^>]*>).*?(</dcterms:modified>)',
                             rb'\g<1>2000-01-01T00:00:00Z\g<2>', xml)
            if path == 'xl/worksheets/sheet1.xml':
                xml, count = re.subn(rb'</f><v></v>', b'</f><v>0</v>', xml)
                require(count == len(formulas), 'Caches du tableau de bord')
            archive.writestr(ZipInfo(path), xml, compress_type=ZIP_DEFLATED)
    return result.getvalue()


def validate(binary, formulas):
    with ZipFile(BytesIO(binary)) as archive:
        require(archive.testzip() is None, 'Archive ZIP')
        for path in archive.namelist():
            if path.endswith(('.xml', '.rels')):
                ElementTree.fromstring(archive.read(path))
    original = load_workbook(ARCHIVE)
    book = load_workbook(BytesIO(binary))
    require(book.sheetnames == PANELS+original.sheetnames and book.active.title == HOME, 'Sommaire')
    for ws in original:
        copy = book[ws.title]
        require(list(copy.values) == list(ws.values) and copy.auto_filter.ref == ws.auto_filter.ref and
                copy.freeze_panes == ws.freeze_panes and len(copy.data_validations.dataValidation) ==
                len(ws.data_validations.dataValidation), ws.title)
    original.close()
    for title in PANELS[1:]:
        ws = book[title]
        require(ws.freeze_panes and ws.auto_filter.ref and ws.print_area, title)
        require(len(ws.data_validations.dataValidation) == int(title in (ORDERS, PORTS, QA)), title)
    links = 0
    for ws in book:
        for row in ws:
            for c in row:
                if c.hyperlink and c.hyperlink.location:
                    tab, address = c.hyperlink.location.rsplit('!', 1)
                    require(book[tab.strip("'")][address].value is not None, c.hyperlink.location)
                    links += 1
    require(all(book[HOME][cell].value == formula for cell, formula in formulas.items()), 'Formules')
    book.close()
    preview = load_workbook(BytesIO(binary), data_only=True, read_only=True)
    require(all(preview[HOME][address].value == 0 for address in formulas), 'Aperçu')
    preview.close()
    return links


if __name__ == '__main__':
    data = sources()
    workbook = load_workbook(ARCHIVE)
    ground(workbook, data)
    stations(workbook, data)
    engineering(workbook, data)
    checks(workbook)
    counters = overview(workbook, data)
    for i, title in enumerate(PANELS):
        workbook.move_sheet(title, i-workbook.sheetnames.index(title))
    workbook.active = 0
    workbook.properties.title = 'SPEE 14 • Carnet d’expédition'
    workbook.calculation.calcMode = 'auto'
    workbook.calculation.fullCalcOnLoad = True
    content = serialize(workbook, counters)
    links = validate(content, counters)
    OUT.write_bytes(content)
    print(f'{OUT.relative_to(ROOT)} · {len(workbook.sheetnames)} feuilles · {links} liens · {len(content)} octets')
