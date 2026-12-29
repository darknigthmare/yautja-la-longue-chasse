"""Build the SPEE 21 workbook from the actual atlas and the human QA routes."""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import runpy
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
TOOLS = runpy.run_path(str(ROOT / 'scripts/build-spee-15-tracker.py'))
ARCHIVE = TOOLS['OUTPUT'].with_name('SPEE-20-suivi.xlsx')
OUTPUT = ARCHIVE.with_name('SPEE-21-suivi.xlsx')
HOME, MAPS = 'SPEE 21', 'Atlas 21'
require = TOOLS['require']


def load(file):
    return json.loads(file.read_text(encoding='utf-8'))


def layers():
    records = []
    paths = set()
    for title, key, detail in [
        ('Relief', 'etopo2022', 'ETOPO 2022 • altitude signée, grille de 60 secondes d’arc.'),
        ('Eaux', 'surfaceWater', 'JRC 2021 • surface permanente, résolution adaptée à la zone.'),
        ('Bâti', 'fabric', 'DLR WSF 3D • fraction et hauteur moyenne, volumes estimés.'),
        ('Population', 'settlement', 'WorldPop 2020 • répartition statistique.'),
        ('Toponymes', 'gazetteer', 'GeoNames • localités, quartiers et recherche.'),
        ('Régions', 'countries', 'Natural Earth • index géographique des régions.'),
        ('Prises de vue', 'aerial', 'OpenAerialMap • empreintes des relevés consultables.')
    ]:
        source = TOOLS['APP'] / 'data' / (key + '.json')
        catalog = load(source)
        if key == 'gazetteer':
            rows = catalog['lex'] + list(catalog['geo'].values())
            detail += f" {catalog['stats']['places']:,} lieux.".replace(',', ' ')
        elif key in ('countries', 'aerial'):
            rows = [catalog]
        else:
            files = catalog['files']
            rows = [q for q in (files.values() if isinstance(files, dict) else files) if q]
        total = 0
        for row in rows:
            name = row['file']
            require(re.fullmatch(r'relief/[a-z0-9-]+\.bin', name) and name not in paths, name)
            data = (ROOT / 'public/game/spee' / name).read_bytes()
            require(len(data) == row['size'] and sha256(data).hexdigest() == row['sha256'], name)
            total += len(data)
            paths.add(name)
        records.append([title, source.name, len(rows), total, detail])
    require(len(paths) == 3642 and sum(row[3] for row in records) == 474116074, 'Atlas incomplet')
    return records


def panel(book, title, caption, tip, headings, widths, rows, color):
    tab = TOOLS['table'](book, title, caption, tip, headings, widths, rows, TOOLS[color])
    link = 'SPEE 20' if title == HOME else HOME
    tab['A1'].value = '‹ ' + link
    TOOLS['jump'](tab['A1'], link)
    tab['A1'].hyperlink.display = tab['A1'].value
    tab.oddFooter.left.text = 'SPEE 21  /  ' + title
    tab.row_dimensions[2].height = 56
    for i in range(5, tab.max_row + 1):
        tab.row_dimensions[i].height = max(76, tab.row_dimensions[i].height)
    return tab


def stable_content(book):
    # openpyxl drops the cached zeroes from the two historical dashboards.
    source, result = BytesIO(), BytesIO()
    book.save(source)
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
    return result.getvalue()


def generate():
    book = load_workbook(ARCHIVE)
    routes = load(ARCHIVE.with_name('parcours-21.json'))
    tabs = [HOME, MAPS]
    sections = []
    for i, group in enumerate(routes):
        title = group['tab']
        require(title not in tabs + book.sheetnames, title)
        tabs.append(title)
        checks = group['checks']
        sections.append([title, group['title'], len(checks), group['guide']])
        rows = []
        for name, action, result, module in checks:
            require((TOOLS['APP'] / module).is_file() and all((name, action, result)), module)
            rows.append([name, action, result, module, 'À vérifier', None])
        tab = panel(book, title, '21    /    ' + group['title'], group['guide'],
                    'Essai|Action|Résultat attendu|Module|Verdict|Date, machine et observations',
                    [20, 42, 48, 29, 19, 32], rows, ['TEAL', 'BLUE', 'VIOLET'][i % 3])
        TOOLS['dropdown'](tab, 'E', TOOLS['VERDICTS'], 'F')
    atlas = layers()
    total = sum(row[2] for row in sections)
    home = panel(book, HOME, '21    /    Méridiens',
                 f'{total} essais à mener sur la machine cible. Choisir la feuille en première colonne. '
                 'Inscrire le verdict et les conditions du test. Le lien supérieur ouvre les archives.',
                 'Feuille|Parcours|Essais|Avant de commencer', [24, 40, 16, 69],
                 sections + [[MAPS, 'Sources terrestres', 'Référence', 'Nombre de fragments et octets vérifiés lors de la génération du classeur.']],
                 'TEAL')
    for i in range(5, home.max_row + 1):
        cell = home.cell(i, 1)
        TOOLS['jump'](cell, cell.value)
        cell.hyperlink.display = cell.value
    sheet = panel(book, MAPS, '21    /    Couches terrestres',
                  'Chaque fichier de données a été comparé à l’empreinte de sa fiche. '
                  '3 642 fragments, 474 116 074 octets sur disque avant emballage. '
                  'Ces valeurs ne mesurent ni le téléchargement initial ni la mémoire vive.',
                  'Couche|Fiche|Fichiers|Octets|Données et limites', [22, 27, 16, 24, 60], atlas, 'BLUE')
    for col in ['C', 'D']:
        for c in sheet[col][4:]:
            c.number_format = '#,##0'
    for i, name in enumerate(tabs):
        book.move_sheet(name, i - book.sheetnames.index(name))
    book.active = 0
    book.properties.title = 'SPEE 21 • Méridiens'
    result = stable_content(book)
    original, check = load_workbook(ARCHIVE), load_workbook(BytesIO(result))
    require(check.sheetnames == tabs + original.sheetnames, 'Feuilles')
    for sheet in original:
        require(list(check[sheet.title].values) == list(sheet.values), sheet.title)
    for name in tabs:
        sheet = check[name]
        require(sheet.freeze_panes and sheet.auto_filter.ref, name)
        if name not in (HOME, MAPS):
            require(len(sheet.data_validations.dataValidation) == 1, name)
    OUTPUT.write_bytes(result)
    print(len(check.sheetnames), 'feuilles ·', total, 'essais ·', len(atlas), 'couches ·', len(result), 'octets')


if __name__ == '__main__':
    generate()
