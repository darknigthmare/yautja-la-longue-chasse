"""Generate the chapter 16 field workbook from the actual route board and the chapter 15 archive."""
from io import BytesIO
import json
from pathlib import Path
import runpy
import subprocess
from zipfile import ZipFile

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
TOOLS = runpy.run_path(str(ROOT / 'scripts/build-spee-15-tracker.py'))
ARCHIVE = TOOLS['OUTPUT']
OUTPUT = ARCHIVE.with_name('SPEE-16-suivi.xlsx')
HOME, SHIPMENTS = 'SPEE 16', 'Fret 16'
CHECKS = [
    ('Vol libre', 'Pousser puis relâcher et pivoter.', 'Les jets se coupent, les particules continuent de défiler.', 'Propulsion.ts'),
    ('Freinage', 'Freiner en déplacement latéral.', 'Le jet suit le déplacement à annuler.', 'SpaceTrails.ts'),
    ('Vaisseau de clan', 'Monter, reculer et dériver.', 'Impulsions distinctes aux évents opposés.', 'Carrier.ts'),
    ('Préparation', 'Sélectionner un site terrestre à grande distance.', 'Seul le centre est anticipé. Aucun clic fournisseur requis.', 'globeDetail.ts'),
    ('Approche', 'Passer sous 30 km puis sous 8,5 km.', 'La voirie passe de 1 à 3 puis 9 secteurs.', 'planetStreets.ts'),
    ('Économie', 'Faire demi-tour avec le profil économique.', 'Deux lectures distantes simultanées au plus pour les deux couches.', 'earthBudget.ts'),
    ('Réseau', 'Couper les sources puis relancer.', 'La préférence est conservée et le fond embarqué reste disponible.', 'earthSources.ts'),
    ('Photogrammétrie', 'Approcher un relevé PLY valide et repartir.', 'Affichage par niveaux, sans collision ajoutée.', 'planetScans.ts'),
    ('Forêt', 'Survoler une vallée puis rejoindre une crête.', 'La densité dépend du lieu et de la pente.', 'planetWoodland.ts'),
    ('Météo', 'Traverser des précipitations à deux altitudes.', 'Pluie ou neige suivant les conditions simulées.', 'PlanetPrecipitation.ts'),
    ('Biosphère', 'S’éloigner durant plusieurs cycles puis revenir.', 'Les secteurs mémorisés ont évolué pendant le voyage.', 'biosphere.ts'),
    ('Mars', 'Ouvrir une rampe avec J puis bifurquer avec O.', 'Forage dirigé dans le volume local.', 'solarExcavation.ts'),
    ('Exoplanète', 'Percer avec I sous terre, faire tomber puis déblayer les gravats.', 'La branche reste accessible après sauvegarde et reprise.', 'voxel.ts'),
    ('Terre', 'Essayer les commandes de forage.', 'Aucune nouvelle excavation.', 'Expedition.ts'),
    ('Fret', 'Cliquer pour ouvrir la liste des 13 trajets.', 'Une seule caisse chargée à la fois. Retour possible à l’origine.', 'freight.ts'),
    ('Bon', 'Livrer, décoller et utiliser le bon deux fois à 50 % de charge.', '75 % après le premier essai, le second est refusé.', 'ExpeditionAtlas.tsx'),
]
NODE = """
import {build} from 'esbuild';
const {outputFiles} = await build({stdin:{resolveDir:process.cwd(),contents:
  "export {consignment} from './freight'; export {STAR_SYSTEMS} from './starCatalog';"
},bundle:true,format:'esm',platform:'node',write:false});
const {consignment,STAR_SYSTEMS} = await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
console.log(JSON.stringify(STAR_SYSTEMS.map(s=>consignment(s.entry)).filter(Boolean)));
"""


def add_panel(book, title, caption, tip, headings, widths, rows, link, color):
    tab = TOOLS['table'](book, title, caption, tip, headings, widths, rows, color)
    tab['A1'].value = '‹ ' + link
    TOOLS['jump'](tab['A1'], link)
    tab['A1'].hyperlink.display = tab['A1'].value
    tab.oddFooter.left.text = 'SPEE 16  /  ' + title
    return tab


def generate():
    require = TOOLS['require']
    bills = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', NODE],
                                               cwd=TOOLS['APP'], encoding='utf-8'))
    require(len(bills) == len({b['id'] for b in bills}) == 13, 'Quais')
    book = load_workbook(ARCHIVE)
    rows = []
    for case, action, result, module in CHECKS:
        require((TOOLS['APP'] / module).is_file(), module)
        rows.append((case, action, result, module, 'À vérifier', None))
    home = add_panel(book, HOME, '16    /    De quai en quai',
                     'Recette manuelle. Choisir le verdict dans la colonne jaune. Cliquer sur Fret pour ouvrir les bordereaux. Le lien supérieur ouvre les archives.',
                     'Essai|Action|Résultat attendu|Module|Verdict|Date, machine et observations',
                     [23, 40, 45, 28, 20, 36], rows, TOOLS['HOME'], TOOLS['TEAL'])
    TOOLS['dropdown'](home, 'E', TOOLS['VERDICTS'], 'F')
    TOOLS['jump'](home['A' + str(5 + next(i for i, row in enumerate(rows) if row[0] == 'Fret'))], SHIPMENTS)
    routes = [(b['from'], b['item'], b['count'], b['target']['name'], b['target']['port'], 'À charger', None)
              for b in bills]
    board = add_panel(book, SHIPMENTS, '16    /    Bordereaux du registre',
                      'Une ligne par quai de départ. Une livraison donne un bon de 25 points. Les relais procéduraux supplémentaires ne figurent pas dans ce registre.',
                      'Départ|Contenu|Unités|Système cible|Quai de livraison|Suivi|Date et note',
                      [31, 25, 12, 30, 34, 20, 26], routes, HOME, TOOLS['BLUE'])
    TOOLS['dropdown'](board, 'F', ['À charger', 'À bord', 'Déposé', 'Bon utilisé'], 'G')
    for index, name in enumerate((HOME, SHIPMENTS)):
        book.move_sheet(name, index - book.sheetnames.index(name))
    book.active = 0
    book.properties.title = 'SPEE 16 • De quai en quai'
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
    require(check.sheetnames == [HOME, SHIPMENTS] + original.sheetnames, 'Feuilles')
    for sheet in original:
        require(list(check[sheet.title].values) == list(sheet.values), sheet.title)
    for title in [HOME, SHIPMENTS]:
        tab = check[title]
        require(tab.freeze_panes and tab.auto_filter.ref and len(tab.data_validations.dataValidation) == 1, title)
    OUTPUT.write_bytes(result.getvalue())
    print(len(check.sheetnames), 'feuilles ·', len(rows), 'essais ·', len(routes), 'livraisons')


if __name__ == '__main__':
    generate()
