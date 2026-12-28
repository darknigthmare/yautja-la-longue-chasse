"""Generate the chapter 19 field workbook from the hull maintenance stations and the chapter 18 archive."""
from io import BytesIO
import json
from pathlib import Path
import runpy
import subprocess
from zipfile import ZipFile

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
TOOLS = runpy.run_path(str(ROOT / 'scripts/build-spee-15-tracker.py'))
ARCHIVE = TOOLS['OUTPUT'].with_name('SPEE-18-suivi.xlsx')
OUTPUT = ARCHIVE.with_name('SPEE-19-suivi.xlsx')
HOME, STOPS = 'SPEE 19', 'Relais extérieurs 19'
CHECKS = [
    ('Escalier', 'Approcher une porte indiquée par le masque et suivre les marches.', 'Le niveau change sur le palier. Le corps reste sur les marches.', 'planetRooms.ts'),
    ('Reprise', 'Sauvegarder au milieu de l’escalier puis revenir.', 'Le bon appui revient, sans projection sur le toit.', 'planetWalk.ts'),
    ('Extraction', 'Appeler le treuil à couvert puis à ciel ouvert.', 'L’appel à couvert est refusé. Un espace dégagé est requis.', 'planetFlight.ts'),
    ('Voie unique', 'Observer une voie OSM orientée à rebours.', 'La circulation respecte le sens importé.', 'planetTraffic.ts'),
    ('Passage protégé', 'S’approcher à pied d’un véhicule, puis s’écarter.', 'Le véhicule ralentit ou s’arrête puis repart.', 'planetTraffic.ts'),
    ('Tablier', 'Comparer un pont coté et un pont sans hauteur.', 'La cote cohérente prime. Sinon le tablier utilise une estimation.', 'planetObstacles.ts'),
    ('Photogrammétrie', 'Approcher un relevé PLY puis faire demi-tour.', 'Les données locales sont préparées selon la trajectoire.', 'PlanetCity.ts'),
    ('Intendance', 'Activer l’intendance et attendre huit secondes.', 'Un manque est comblé si la réserve suffit. Aucune duplication.', 'shipLife.ts'),
    ('Gravité', 'Aux machines, essayer 0,38 g puis 0 g, monter et relâcher.', 'La dérive persiste à 0 g. Le sas garde son sol.', 'simulation.ts'),
    ('Sas', 'Essayer de sortir avant le joint puis après sa pose en vol libre.', 'Sortie autorisée sous masque, sans pression et hors saut.', 'hullWalk.ts'),
    ('Relais', 'Cliquer pour ouvrir les coordonnées de la dorsale.', 'Trois postes sont accessibles dans le rayon de la longe.', 'HullWalkView.ts'),
    ('Dérive', 'Décrocher les semelles et pousser au-delà de 19 mètres.', 'La longe limite la distance et conserve la vitesse tangentielle.', 'hullWalk.ts'),
    ('Bouclier', 'Monter de 3 m, se stabiliser puis presser E.', 'L’alignement prend trois secondes. S’éloigner l’interrompt.', 'hullWalk.ts'),
    ('Réparation', 'Intervenir sur le circuit endommagé après alignement.', 'Un renfort est consommé si la réparation réussit.', 'starDamageSession.ts'),
    ('Rappel', 'Sauvegarder hors coque puis reprendre et demander R.', 'Retour au caisson. Le sas permet de rétablir la pression.', 'hullWalk.ts'),
    ('Croisement solaire', 'Relier deux galeries voisines sur Mars avec O.', 'Un aller-retour est possible par le raccord.', 'solarExcavation.ts'),
    ('Croisement lointain', 'Faire la même opération sur une exoplanète avec I.', 'Les accès persistent après export et reprise.', 'exoGalleries.ts'),
    ('Refuge', 'Provoquer un éboulement à proximité d’un troupeau.', 'Des animaux fuient, le sol garde une trace.', 'biosphere.ts'),
    ('Lignée', 'Suivre un adulte et un jeune dans une zone fertile.', 'La filiation et la génération survivent à la reprise.', 'biosphere.ts'),
    ('Sol ancien', 'Revenir après plus de 128 régions forées.', 'Le journal secondaire restaure les anciens sols dans ses limites.', 'biosphere.ts'),
    ('Rendu indirect', 'Sur machine WebGPU, observer ville, arbres et troupeau à l’arrêt.', 'Mesurer les triangles retenus et les temps de copie.', 'VisibilitySurface.ts'),
    ('Changement de vue', 'Tourner brusquement la caméra et activer la vision thermique.', 'WebGL reprend sans conserver une image ancienne.', 'PlanetView.ts'),
    ('Compatibilité', 'Lancer sur une machine sans WebGPU.', 'La surface et les trois familles restent visibles.', 'Visibility.ts'),
]
NODE = """
import {build} from 'esbuild';
const {outputFiles} = await build({stdin:{resolveDir:process.cwd(),contents:
  "export {stations,tether} from './hullWalk';"
},bundle:true,format:'esm',platform:'node',write:false});
const {stations,tether} = await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
console.log(JSON.stringify(stations.map(({name,x,y,z})=>[name,x,y,z,Math.round((tether-Math.hypot(x,y,z))*100)/100])));
"""


def add_panel(book, title, caption, tip, headings, widths, rows, link, color):
    tab = TOOLS['table'](book, title, caption, tip, headings, widths, rows, color)
    tab['A1'].value = '‹ ' + link
    TOOLS['jump'](tab['A1'], link)
    tab['A1'].hyperlink.display = tab['A1'].value
    tab.oddFooter.left.text = 'SPEE 19  /  ' + title
    return tab


def generate():
    require = TOOLS['require']
    points = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', NODE],
                                               cwd=TOOLS['APP'], encoding='utf-8'))
    require(len(points) == len({tuple(b[:3]) for b in points}) == 3 and all(q[4] > 0 for q in points), 'Repères')
    book = load_workbook(ARCHIVE)
    rows = []
    for case, action, result, module in CHECKS:
        require((TOOLS['APP'] / module).is_file(), module)
        rows.append((case, action, result, module, 'À vérifier', None))
    home = add_panel(book, HOME, '19    /    Liaisons',
                     'Recette manuelle. Choisir le verdict dans la colonne jaune. Cliquer sur Relais pour ouvrir les repères. Le lien supérieur ouvre les archives.',
                     'Essai|Action|Résultat attendu|Module|Verdict|Date, machine et observations',
                     [23, 40, 45, 28, 20, 36], rows, 'SPEE 18', TOOLS['TEAL'])
    TOOLS['dropdown'](home, 'E', TOOLS['VERDICTS'], 'F')
    TOOLS['jump'](home['A' + str(5 + next(i for i, row in enumerate(rows) if row[0] == 'Relais'))], STOPS)
    routes = [(*q, 'À vérifier') for q in points]
    board = add_panel(book, STOPS, '19    /    Sortie sur la dorsale',
                      'Origine au caisson. Y indique la hauteur. La marge correspond à la longueur restante de la longe de 19 m.',
                      'Relais|X (m)|Y (m)|Z (m)|Marge (m)|Verdict',
                      [32, 18, 18, 18, 24, 22], routes, HOME, TOOLS['BLUE'])
    TOOLS['dropdown'](board, 'F', TOOLS['VERDICTS'])
    for index, name in enumerate((HOME, STOPS)):
        book.move_sheet(name, index - book.sheetnames.index(name))
    book.active = 0
    book.properties.title = 'SPEE 19 • Liaisons'
    source, result = BytesIO(), BytesIO()
    book.save(source)
    # Copy the cached counter values in the two unmodified archive dashboards.
    from zipfile import ZIP_DEFLATED, ZipInfo
    import re
    with ZipFile(source) as files, ZipFile(result, 'w') as archive:
        dashboards = {f'xl/worksheets/sheet{book.sheetnames.index(k)+1}.xml': n
                      for k, n in [('SPEE 15', 8), ('SPEE 14', 4)]}
        for path in sorted(files.namelist()):
            xml = files.read(path)
            if path in dashboards:
                xml, count = re.subn(rb'</f><v></v>', b'</f><v>0</v>', xml)
                require(count == dashboards[path], path)
            if path == 'docProps/core.xml':
                xml = re.sub(rb'(<dcterms:modified[^>]*>).*?(</dcterms:modified>)',
                             rb'\g<1>2000-01-01T00:00:00Z\g<2>', xml)
            archive.writestr(ZipInfo(path), xml, compress_type=ZIP_DEFLATED)
    original, check = load_workbook(ARCHIVE), load_workbook(result)
    require(check.sheetnames == [HOME, STOPS] + original.sheetnames, 'Feuilles')
    for sheet in original:
        require(list(check[sheet.title].values) == list(sheet.values), sheet.title)
    for title in [HOME, STOPS]:
        tab = check[title]
        require(tab.freeze_panes and tab.auto_filter.ref and len(tab.data_validations.dataValidation) == 1, title)
    OUTPUT.write_bytes(result.getvalue())
    print(len(check.sheetnames), 'feuilles ·', len(rows), 'essais ·', len(routes), 'repères')


if __name__ == '__main__':
    generate()
