"""Generate the chapter 17 field workbook from the actual route board and the chapter 16 archive."""
from io import BytesIO
import json
from pathlib import Path
import runpy
import subprocess
from zipfile import ZipFile

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
TOOLS = runpy.run_path(str(ROOT / 'scripts/build-spee-15-tracker.py'))
ARCHIVE = TOOLS['OUTPUT'].with_name('SPEE-16-suivi.xlsx')
OUTPUT = ARCHIVE.with_name('SPEE-17-suivi.xlsx')
HOME, SHIPMENTS = 'SPEE 17', 'Comptoirs 17'
CHECKS = [
    ('Bord', 'Depuis le hangar ouvrir le plan puis rejoindre les quartiers.', 'Le trajet traverse la salle des trophées, sans écran de chargement.', 'clanRoute.ts'),
    ('Interruption', 'Pendant le trajet, tourner la caméra puis repartir.', 'La marche guidée cesse dès le premier geste.', 'Expedition.ts'),
    ('Premier quart', 'Prendre le quart, forger puis fixer la bague en soute.', 'Une seule plaque débitée. Chaque poste exige la présence sur place.', 'clanWatch.ts'),
    ('Cercle', 'Présenter la bague, sauvegarder et reprendre après cinq secondes.', 'Gravure sur confirmation. Une unique ligne au registre.', 'clanWatch.ts'),
    ('Provenance', 'Présenter une prise accrochée, puis tenter une seconde présentation.', 'Aucun doublon et aucun point supplémentaire.', 'clanWatch.ts'),
    ('Équipage', 'Observer les deux ailes pendant trente secondes et rejoindre le cercle.', 'Deux allers-retours aux postes et un témoin à l’appel.', 'ClanWorkshop.ts'),
    ('Infirmerie', 'Demander des soins puis recommencer en pleine santé.', 'Le second essai ne consomme rien.', 'exoHuntSession.ts'),
    ('Comptoirs', 'Cliquer pour ouvrir les 39 cotations du registre.', 'Prix initiaux, variations et stocks des treize quais.', 'portMarket.ts'),
    ('Transaction', 'Acheter puis revendre une plaque au même quai dans la même période.', 'Perte de deux crédits. Stock et cale inchangés.', 'stationInterior.ts'),
    ('Déchargement', 'Transférer des marchandises dans les réserves du clan.', 'Douze unités maximum par catégorie. Le surplus reste à bord.', 'clanWatch.ts'),
    ('Capsule', 'Pendant la descente, V puis Espace et C.', 'Le hublot donne sur le terrain. Freinage et reprise de descente sans inversion.', 'Deployment.ts'),
    ('Visibilité', 'Tourner brusquement après une occultation derrière un mur.', 'La vue revient sans réutiliser une décision obsolète.', 'VisibilityDepth.ts'),
    ('Détail', 'Comparer l’approche et la pose en surveillant le compteur de rendu.', 'La pression sur le rendu ne modifie pas le relief de contact.', 'PlanetView.ts'),
    ('Relevé PLY', 'Approcher une façade mesurée à basse vitesse puis tenter un rappel.', 'La coque et le rappel tiennent compte de la face active.', 'planetScanContacts.ts'),
    ('Ville', 'Examiner les étages, passages et formes de toit disponibles.', 'Les données absentes ne sont pas annoncées comme mesurées.', 'cityArchitecture.ts'),
    ('Bois', 'Comparer verger, bois et pelouse à proximité du sol.', 'Distribution et densité adaptées au type de zone.', 'planetWoodland.ts'),
    ('Galeries', 'Relier deux puits puis sauvegarder au milieu du passage.', 'Le passage reste accessible par ses deux extrémités.', 'gallery.ts'),
    ('Biosphère', 'Changer de cellule et retrouver la trace d’un animal migrant.', 'L’individu conserve son identifiant de naissance.', 'biosphere.ts'),
    ('Terre protégée', 'Essayer de creuser sur Terre.', 'Aucune excavation créée.', 'Expedition.ts'),
]
NODE = """
import {build} from 'esbuild';
const {outputFiles} = await build({stdin:{resolveDir:process.cwd(),contents:
  "export * from './portMarket';"
},bundle:true,format:'esm',platform:'node',write:false});
const {commodity,ports,openExchange,portBoard} = await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const log={};
openExchange(log,0);
console.log(JSON.stringify(ports.flatMap(({station,port,name})=>{
  log.interior={station};
  return portBoard(log).lines.map(q=>[name,port,commodity[q.k],q.n,q.rate,q.ask,q.bid]);
})));
"""


def add_panel(book, title, caption, tip, headings, widths, rows, link, color):
    tab = TOOLS['table'](book, title, caption, tip, headings, widths, rows, color)
    tab['A1'].value = '‹ ' + link
    TOOLS['jump'](tab['A1'], link)
    tab['A1'].hyperlink.display = tab['A1'].value
    tab.oddFooter.left.text = 'SPEE 17  /  ' + title
    return tab


def generate():
    require = TOOLS['require']
    bills = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', NODE],
                                               cwd=TOOLS['APP'], encoding='utf-8'))
    require(len(bills) == len({tuple(b[:3]) for b in bills}) == 39, 'Quais')
    book = load_workbook(ARCHIVE)
    rows = []
    for case, action, result, module in CHECKS:
        require((TOOLS['APP'] / module).is_file(), module)
        rows.append((case, action, result, module, 'À vérifier', None))
    home = add_panel(book, HOME, '17    /    Sillage',
                     'Recette manuelle. Choisir le verdict dans la colonne jaune. Cliquer sur Comptoirs pour ouvrir les cotations. Le lien supérieur ouvre les archives.',
                     'Essai|Action|Résultat attendu|Module|Verdict|Date, machine et observations',
                     [23, 40, 45, 28, 20, 36], rows, 'SPEE 16', TOOLS['TEAL'])
    TOOLS['dropdown'](home, 'E', TOOLS['VERDICTS'], 'F')
    TOOLS['jump'](home['A' + str(5 + next(i for i, row in enumerate(rows) if row[0] == 'Comptoirs'))], SHIPMENTS)
    routes = [(*q, 'À vérifier') for q in bills]
    board = add_panel(book, SHIPMENTS, '17    /    Marchés à la première ouverture',
                      'Prix en crédits par unité. Variation toutes les 120 secondes de simulation, hors fret et transactions. Stock entre 0 et 48.',
                      'Système|Quai|Marchandise|Stock|Variation|Achat|Revente|Verdict',
                      [26, 32, 21, 12, 14, 12, 12, 18], routes, HOME, TOOLS['BLUE'])
    TOOLS['dropdown'](board, 'H', TOOLS['VERDICTS'])
    for index, name in enumerate((HOME, SHIPMENTS)):
        book.move_sheet(name, index - book.sheetnames.index(name))
    book.active = 0
    book.properties.title = 'SPEE 17 • Sillage'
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
    print(len(check.sheetnames), 'feuilles ·', len(rows), 'essais ·', len(routes), 'cotations')


if __name__ == '__main__':
    generate()
