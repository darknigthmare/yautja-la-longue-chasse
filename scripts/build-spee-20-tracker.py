"""Generate the chapter 20 field workbook from the wrist controls and the chapter 19 archive."""
from io import BytesIO
import json
from pathlib import Path
import runpy
from zipfile import ZipFile

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
TOOLS = runpy.run_path(str(ROOT / 'scripts/build-spee-15-tracker.py'))
ARCHIVE = TOOLS['OUTPUT'].with_name('SPEE-19-suivi.xlsx')
OUTPUT = ARCHIVE.with_name('SPEE-20-suivi.xlsx')
HOME, STOPS = 'SPEE 20', 'Bracelet 20'

CHECKS = [
    ('Bâtiment irrégulier', 'Entrer par la porte du masque et monter un étage.', 'Le palier reste dans la bonne aile.', 'planetRooms.ts'),
    ('Seuil', 'Charger une entrée publique partagée avec le contour OSM.', 'Le cadre est calé sur le bon mur.', 'osmImport.ts'),
    ('Accès', 'Approcher une résidence avec accès privé.', 'Le masque ne propose aucune visite.', 'planetObstacles.ts'),
    ('Passage protégé', 'Observer un feu de carrefour et les piétons.', 'Les véhicules attendent la libération de la voie.', 'planetCrossings.ts'),
    ('Sens interdit', 'Comparer une rue normale et une rue en sens inverse.', 'Les véhicules suivent les voies autorisées.', 'planetTraffic.ts'),
    ('Relevés locaux', 'Survoler plusieurs zones PLY et changer de cap.', 'Trois anticipations au plus, plafonnées à 20 Mio.', 'planetScans.ts'),
    ('Coque', 'Sortir en vol libre, puis choisir G au caisson.', 'Bâbord se présente au bout du rail.', 'hullRail.ts'),
    ('Longe', 'Décrocher avec B et monter avec Espace.', 'Le harnais retient le corps à 4 m. H stabilise.', 'hullWalk.ts'),
    ('Secours', 'Rejoindre le blessé à 46 m, puis presser E.', 'L’équipier sort et ramène la civière.', 'hullRail.ts'),
    ('Remorquage', 'Sauvegarder et reprendre pendant le retour du blessé.', 'La progression du secours est conservée.', 'hullWalk.ts'),
    ('Tribord', 'Choisir F à la trappe, rejoindre le second harnais.', 'Le blessé attend à 63 m, indépendamment du premier.', 'hullRail.ts'),
    ('Canon', 'Examiner la prise à 92 m, intervenir sur un canon endommagé.', 'La réparation débite un renfort si le circuit est rétabli.', 'starDamageSession.ts'),
    ('Propulsion', 'Parcourir 152 m, contrôler le propulseur puis rappeler.', 'La trappe et le sas redeviennent accessibles.', 'hullWalk.ts'),
    ('Registre', 'Dans la pause, déplier Mémoire des mondes.', 'Sélection, compteurs et jauge utilisent la même mission.', 'Archives.tsx'),
    ('Survol', 'Passer dans un autre système sans se poser.', 'La zone active ne change pas.', 'systemMemory.ts'),
    ('Creusement', 'Forer hors Terre, changer de système puis revenir.', 'Les profondeurs initiales sont restituées.', 'exoSurface.ts'),
    ('Accès', 'Reprendre un réseau après plusieurs descentes.', 'Les deux extrémités restent reliées.', 'systemMemory.ts'),
    ('Filiation', 'Revenir après plusieurs générations de simulation.', 'Le registre indique les nouvelles naissances.', 'biosphere.ts'),
    ('Archivage', 'Exporter puis examiner la copie avant de la charger.', 'Toutes les pages restent consultables.', 'storage.ts'),
    ('Bracelet', 'En chasse à pied, presser 7 puis deux fois Tab.', 'Dix commandes occupent la troisième page.', 'ExoTechHud.tsx'),
    ('Faucon', 'Choisir les trois ordres en vol.', 'Le rayon et le centre changent, l’autonomie ne remonte pas.', 'exoField.ts'),
    ('Sillage', 'Poser un brouilleur puis le reprendre.', 'La détection revient à la sortie du brouillage.', 'exoTechRules.ts'),
    ('Protection', 'Viser une proie protégée avec la cosse.', 'La capsule reste en réserve.', 'exoField.ts'),
    ('Énergie', 'Poser un émetteur puis le reprendre après un transfert.', 'La cellule usée ne se remplit pas.', 'exoField.ts'),
    ('Graphismes', 'Tourner en ville à moins de 750 m.', 'Comparer les surfaces indirectes aux lots WebGL.', 'VisibilitySurface.ts'),
    ('Repli', 'Relancer dans un navigateur sans WebGPU.', 'La surface et les collisions restent disponibles.', 'PlanetView.ts'),
    ('Banc', 'Comparer trois trajectoires fixes et mobiles sur GPU physique.', 'Noter les temps et les images réellement composées.', 'VisibilityCanvas.ts'),
]

def add_panel(book, title, caption, tip, headings, widths, rows, link, color):
    tab = TOOLS['table'](book, title, caption, tip, headings, widths, rows, color)
    tab['A1'].value = '‹ ' + link
    TOOLS['jump'](tab['A1'], link)
    tab['A1'].hyperlink.display = tab['A1'].value
    tab.oddFooter.left.text = 'SPEE 20  /  ' + title
    return tab


def generate():
    require = TOOLS['require']
    data = json.loads((TOOLS['APP'] / 'data/exoTech.json').read_text())
    kinds = data['order'][20:]
    require(len(kinds) == len(set(kinds)) == 10, 'Bracelet')
    points = []
    for i, kind in enumerate(kinds, 1):
        device = data['devices'][kind]
        points.append((i % 10, device['name'], device['charge'], device.get('carry', 'Ordre'), device['note']))
    book = load_workbook(ARCHIVE)
    rows = []
    for case, action, result, module in CHECKS:
        require((TOOLS['APP'] / module).is_file(), module)
        rows.append((case, action, result, module, 'À vérifier', None))
    home = add_panel(book, HOME, '20    /    Horizons',
                     'Recette manuelle. Choisir le verdict dans la colonne jaune. Cliquer sur Bracelet pour ouvrir les commandes. Le lien supérieur ouvre les archives.',
                     'Essai|Action|Résultat attendu|Module|Verdict|Date, machine et observations',
                     [23, 40, 45, 28, 20, 36], rows, 'SPEE 19', TOOLS['TEAL'])
    TOOLS['dropdown'](home, 'E', TOOLS['VERDICTS'], 'F')
    TOOLS['jump'](home['A' + str(5 + next(i for i, row in enumerate(rows) if row[0] == 'Bracelet'))], STOPS)
    routes = [(*q, 'À vérifier') for q in points]
    board = add_panel(book, STOPS, '20    /    Ordinateur de poignet',
                      'Sur la troisième page, choisir un chiffre ou toucher son signe. Les ordres nécessitent un faucon en vol.',
                      'Touche|Commande|Charge|Stock|Utilisation|Verdict',
                      [13, 30, 13, 13, 62, 22], routes, HOME, TOOLS['BLUE'])
    TOOLS['dropdown'](board, 'F', TOOLS['VERDICTS'])
    for i in range(5, 15):
        board.row_dimensions[i].height = 70
    for index, name in enumerate((HOME, STOPS)):
        book.move_sheet(name, index - book.sheetnames.index(name))
    book.active = 0
    book.properties.title = 'SPEE 20 • Horizons'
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
    print(len(check.sheetnames), 'feuilles ·', len(rows), 'essais ·', len(routes), 'commandes')


if __name__ == '__main__':
    generate()
