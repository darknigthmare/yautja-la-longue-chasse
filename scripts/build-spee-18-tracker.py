"""Generate the chapter 18 field workbook from the actual route board and the chapter 17 archive."""
from io import BytesIO
import json
from pathlib import Path
import runpy
import subprocess
from zipfile import ZipFile

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
TOOLS = runpy.run_path(str(ROOT / 'scripts/build-spee-15-tracker.py'))
ARCHIVE = TOOLS['OUTPUT'].with_name('SPEE-17-suivi.xlsx')
OUTPUT = ARCHIVE.with_name('SPEE-18-suivi.xlsx')
HOME, STOPS = 'SPEE 18', 'Plan du bord 18'
CHECKS = [
    ('Plan du bord', 'Cliquer pour vérifier les treize repères du plan.', 'Le compteur de distance suit la marche. Une entrée manuelle rend la main.', 'clanRoute.ts'),
    ('Vol libre', 'Quitter le poste du vaisseau-mère et marcher en soute.', 'La trajectoire continue. Le hangar est isolé.', 'simulation.ts'),
    ('Transit', 'Quitter le poste après le départ vers C0DE-2A7B-104F.', 'Le saut se termine à destination. E à la table rend le contrôle.', 'shipLife.ts'),
    ('Armurerie', 'Changer les quatre armes puis rouvrir le jeu.', 'Les modèles du râtelier suivent la sélection.', 'ClanPlant.ts'),
    ('Archives', 'Consulter les livraisons, prises de quart et rapports.', 'Le registre est en lecture seule et ne verse aucune récompense.', 'ClanWatchHud.tsx'),
    ('Machines', 'Confier une plaque et sauvegarder pendant la fabrication.', 'Un renfort unique après 14 s. Trois places de stockage.', 'shipLife.ts'),
    ('Sas', 'Lancer un cycle puis essayer de franchir les deux portes.', 'Deux portes fermées 6 s. Reprise à la même pression.', 'clanDeck.ts'),
    ('Caisson', 'Poser le joint puis regonfler le sas.', 'Un renfort est consommé. Retour en 4 s.', 'clanWatch.ts'),
    ('Avarie', 'Avec un second renfort, réparer le vaisseau-mère endommagé.', 'Seule la pièce la plus atteinte du porteur est traitée.', 'starDamageSession.ts'),
    ('Cockpits', 'Comparer les consoles des quatre coques de chasse.', 'Les garnitures varient sans masquer les instruments.', 'Cockpit.ts'),
    ('Singapour', 'Suivre le tablier du chemin w21.0 depuis une rive.', 'La marche franchit la zone en eau puis rejoint le relief.', 'planetWalk.ts'),
    ('Deux niveaux', 'Passer sous un pont puis monter par une extrémité.', 'Le support conserve le bon niveau et les piles bloquent le passage.', 'planetObstacles.ts'),
    ('Toiture', 'Rejoindre le toit par une rampe du relevé PLY.', 'Pas de montée directe à travers une façade.', 'planetRoofs.ts'),
    ('Treuil', 'Appeler sur le toit puis interrompre la récupération.', 'L’appui et la hauteur du toit sont conservés.', 'planetWinch.ts'),
    ('Chantier', 'Sur Mars et Europe, ouvrir une branche latérale.', 'Traversée dans les deux sens. Aucun forage terrestre.', 'gallery.ts'),
    ('Gravats', 'Sauvegarder près d’une chute puis déblayer depuis l’autre côté.', 'Les deux accès voient le même éboulement.', 'exoGalleries.ts'),
    ('Biosphère', 'Forer un pâturage exoplanétaire et revenir après la phase pionnière.', 'La couverture se reconstitue progressivement en temps simulé.', 'biosphere.ts'),
    ('Ciel', 'Comparer le catalogue WebGPU et WebGL après un demi-tour.', 'Les étoiles restent alignées et le repli fonctionne.', 'VisibilityStars.ts'),
    ('Relief', 'Descendre en qualité haute puis économique.', 'Les anneaux préparent les données sans modifier le sol physique.', 'planetGrid.ts'),
]
NODE = """
import {build} from 'esbuild';
const {outputFiles} = await build({stdin:{resolveDir:process.cwd(),contents:
  "export {stops,places} from './clanWatch'; export {clanRoom} from './clanDeck';"
},bundle:true,format:'esm',platform:'node',write:false});
const {stops,places,clanRoom} = await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
console.log(JSON.stringify(Object.entries(stops).map(([id,{x,z}])=>[places[id],id,x,z,clanRoom(x,z)??'hangar'])));
"""


def add_panel(book, title, caption, tip, headings, widths, rows, link, color):
    tab = TOOLS['table'](book, title, caption, tip, headings, widths, rows, color)
    tab['A1'].value = '‹ ' + link
    TOOLS['jump'](tab['A1'], link)
    tab['A1'].hyperlink.display = tab['A1'].value
    tab.oddFooter.left.text = 'SPEE 18  /  ' + title
    return tab


def generate():
    require = TOOLS['require']
    points = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', NODE],
                                               cwd=TOOLS['APP'], encoding='utf-8'))
    require(len(points) == len({tuple(b[:3]) for b in points}) == 13, 'Repères')
    book = load_workbook(ARCHIVE)
    rows = []
    for case, action, result, module in CHECKS:
        require((TOOLS['APP'] / module).is_file(), module)
        rows.append((case, action, result, module, 'À vérifier', None))
    home = add_panel(book, HOME, '18    /    Traversées',
                     'Recette manuelle. Choisir le verdict dans la colonne jaune. Cliquer sur Plan du bord pour ouvrir les repères. Le lien supérieur ouvre les archives.',
                     'Essai|Action|Résultat attendu|Module|Verdict|Date, machine et observations',
                     [23, 40, 45, 28, 20, 36], rows, 'SPEE 17', TOOLS['TEAL'])
    TOOLS['dropdown'](home, 'E', TOOLS['VERDICTS'], 'F')
    TOOLS['jump'](home['A' + str(5 + next(i for i, row in enumerate(rows) if row[0] == 'Plan du bord'))], STOPS)
    routes = [(*q, 'À vérifier') for q in points]
    board = add_panel(book, STOPS, '18    /    Repères de marche',
                      'Coordonnées locales en mètres, depuis les commandes du jeu. Le sas doit être décompressé pour atteindre le caisson.',
                      'Destination|Identifiant|X (m)|Z (m)|Volume de collision|Verdict',
                      [32, 24, 16, 16, 32, 22], routes, HOME, TOOLS['BLUE'])
    TOOLS['dropdown'](board, 'F', TOOLS['VERDICTS'])
    for index, name in enumerate((HOME, STOPS)):
        book.move_sheet(name, index - book.sheetnames.index(name))
    book.active = 0
    book.properties.title = 'SPEE 18 • Traversées'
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
