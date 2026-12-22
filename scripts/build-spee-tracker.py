"""Rebuild docs/spee-livraison/SPEE-13-suivi.xlsx from repository data.

Requires Python 3.10+, openpyxl, Node and the repository's esbuild dependency.
Run from any directory. No external workbook, network or generated TS file needed.
"""
from collections import Counter
from datetime import datetime
from io import BytesIO
import json
from pathlib import Path
import re
import subprocess
from textwrap import wrap
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.hyperlink import Hyperlink
from openpyxl.worksheet.page import PageMargins
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/spee-livraison/SPEE-13-suivi.xlsx'
EARTH = 'docs/YAUTJA_TERRE_ISLES_SUIVI_20261122.xlsx'
CARDS = 'docs/campagne/TERRE_FICHES_MISSIONS_20261122.md'
REGISTER = 'app/game/spee/data/earthRegister.json'
QA = 'docs/spee/SPEE_Matrice_V11.xlsx'
NODE = """
import {build} from 'esbuild';
const {outputFiles} = await build({stdin:{resolveDir:process.cwd(),contents:`
  export {STAR_SYSTEMS,STAR_MODEL} from './app/game/spee/starCatalog';
  export {GALAXY_SYSTEM_REGISTRY,GALAXY_SECTOR_REGISTRY} from './app/game/galaxyRegistry';
  export {PLANETARY_DESTINATIONS_V1,validatePlanetaryDestinationsV1}
    from './app/game/systems/planetaryDestinationsV1';
  export {surveyRange} from './app/game/spee/galaxyRoutes';
`},platform:'node',bundle:true,format:'esm',write:false});
const {STAR_SYSTEMS:systems,STAR_MODEL:model,GALAXY_SYSTEM_REGISTRY:registry,
  GALAXY_SECTOR_REGISTRY:sectors,PLANETARY_DESTINATIONS_V1:destinations,
  validatePlanetaryDestinationsV1, surveyRange}=await import(
  'data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const errors=validatePlanetaryDestinationsV1(registry,sectors);
if(errors.length)throw Error(errors.join(', '));
const ranges=Object.fromEntries(systems.flatMap(s=>s.bodies.map(b=>[b.id,surveyRange(b)])));
process.stdout.write(JSON.stringify({systems,model,registry,sectors,destinations,ranges}));
"""


def require(ok, message):
    if not ok:
        raise ValueError(message)


def sources():
    data = json.loads((ROOT / REGISTER).read_text(encoding='utf-8'))
    wb = load_workbook(ROOT / EARTH, data_only=True, read_only=True)
    for key, tab, n in [('sites', 'Terre_Sites', 20), ('contracts', 'Terre_Contrats', 59),
                        ('threads', 'Terre_Annexes', 28)]:
        items = data[key]
        rows = list(wb[tab].iter_rows(min_row=9, values_only=True))
        rows = [r for r in rows if r[0] is not None]
        require(len(items) == len(rows) == len({x['id'] for x in items}) == n, tab)
        for i, (item, row) in enumerate(zip(items, rows), 9):
            # The extractor appends coordinates and the story after source columns.
            require(list(map(str, row[:-2])) == list(map(str, item.values()))[:len(row)-2],
                    f'Divergence entre {REGISTER} et {tab}!{i}')
            item.update(source=f'{tab}!{i}', bible=row[-2], production=row[-1])
    wb.close()
    require([s['id'] for s in data['sites']] == list(range(1, 21)), 'Ordre des sites')
    require(sum(c['site'].isdigit() for c in data['contracts']) == 56, 'Contrats locaux')
    require(sum(c['site'].isdigit() for c in data['threads']) == 20, 'Annexes locales')
    wb = load_workbook(ROOT / QA, data_only=True, read_only=True)
    checks = list(wb['Essais'].iter_rows(min_row=18, max_row=21, values_only=True))
    wb.close()
    require([r[1] for r in checks] == [f'QA-0{i}' for i in range(13, 17)], 'Essais V11')
    stars = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', NODE], cwd=ROOT, text=True, encoding='utf-8'))
    systems = stars['systems']
    registry = {s['id']: s for s in stars['registry']}
    require(len(systems) == len(registry) == 18, 'Systèmes')
    for s in systems:
        r = registry[s['id']]
        ids = {x['id']: x['name'] for x in s['bodies']}
        require(s['name'] == r['name'] and s['entry'] in ids and
                ids == {x['id']: x['name'] for x in r['bodies']}, s['id'])
    require(len(stars['ranges']) == len(stars['destinations']) == 92, 'Destinations')
    return data, stars, checks


def variants(contracts):
    # Preserve grouped rows in Contrats. Only expand named entries in the bible.
    groups = {c['id'].split(' →')[0]: c['id'] for c in contracts if ' →' in c['id']}
    rows = []
    for line, text in enumerate((ROOT / CARDS).read_text(encoding='utf-8').splitlines(), 1):
        if not re.match(r'^\| (20[A-E] — |T-CT-[EPC]\d+ )', text):
            continue
        key, *detail = [v.strip() for v in text.strip('|').split('|')]
        if key.startswith('20'):
            code, title = key.split(' — ')
            group, uid = 'T-CT-20A', 'T-CT-' + code
            context = 'Condition'
        else:
            group, uid = key[:-1] + '1', key
            title = detail.pop(0)
            context = {'E': 'Site conseillé', 'P': 'Proie et danger', 'C': 'Objectif'}[key[-2]]
        rows.append((uid, groups[group], title, context, ' • '.join(detail), TODO, line))
    require(len({x[0] for x in rows}) == len(rows) == 25, 'Variantes des quatre groupes')
    return rows


NAVY, TEAL, BLUE, GOLD = '10273B', '08695E', '215883', '955309'
LIGHT, WHITE, INK = 'F0F5F8', 'FFFFFF', '1A3446'
PLAY, REF, TODO = 'Jouable', 'Repère', 'À produire'
STATUS = {PLAY: ('D9F3E9', TEAL), REF: ('DFEDFD', BLUE), TODO: ('FFF0D7', GOLD)}


def paint(c, bg, fg=INK, size=10, bold=False, align='left'):
    c.fill = PatternFill('solid', fgColor=bg)
    c.font = Font(name='Calibri', size=size, bold=bold, color=fg)
    c.alignment = Alignment(horizontal=align, vertical='center', wrap_text=True, indent=0 if align == 'center' else 1)


def link(c, tab):
    c.hyperlink = Hyperlink(ref=c.coordinate, location=f"'{tab}'!A1", display=str(c.value))


def span(ws, row, start, end, value, bg, fg=WHITE, size=11, bold=False):
    if end > start:
        ws.merge_cells(start_row=row, end_row=row, start_column=start, end_column=end)
    c = ws.cell(row, start, value)
    paint(c, bg, fg, size, bold)
    return c


def configure(ws, color, width=1):
    ws.sheet_view.showGridLines = False
    ws.sheet_view.zoomScale = 85
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.sheet_properties.tabColor = color
    ws.page_setup.orientation = 'landscape'
    ws.page_setup.paperSize = ws.PAPERSIZE_A3
    ws.page_setup.fitToWidth = width
    ws.page_setup.fitToHeight = 0
    ws.page_margins = PageMargins(left=.28, right=.28, top=.48, bottom=.48, header=.22, footer=.22)
    ws.oddFooter.left.text = 'SPEE 13  /  ' + ws.title
    ws.oddFooter.right.text = 'Page &P / &N'


def table(book, title, caption, tip, headings, widths, rows, color=TEAL, freeze=2, formats=None):
    rows = list(rows)
    names = headings.split('|')
    require(len(names) == len(widths) and rows, title)
    ws = book.create_sheet(title)
    configure(ws, color, 2 if sum(widths) > 320 else 1)
    ws.print_title_rows = '1:4'
    ws.print_title_cols = 'A:' + get_column_letter(freeze)
    ws.freeze_panes = f'{get_column_letter(freeze+1)}5'
    end = get_column_letter(len(names))
    ws.auto_filter.ref = f'A4:{end}{4+len(rows)}'
    ws.print_area = f'A1:{end}{4+len(rows)}'
    link(span(ws, 1, 1, 1, '‹ Index', color, size=10, bold=True), 'Synthèse')
    span(ws, 2, 1, 1, f'{len(rows)} lignes', color, size=9)
    span(ws, 1, 2, len(names), caption, NAVY, size=16, bold=True)
    span(ws, 2, 2, len(names), tip, LIGHT, INK, size=10)
    for i, h in enumerate([34, 31, 5, 33], 1):
        ws.row_dimensions[i].height = h
    for j, (name, width) in enumerate(zip(names, widths), 1):
        ws.column_dimensions[get_column_letter(j)].width = width
        paint(ws.cell(4, j, name), color, WHITE, bold=True)
    for i, row in enumerate(rows, 5):
        require(len(row) == len(names), f'{title} ligne {i}')
        height = 1
        for j, value in enumerate(row, 1):
            c = ws.cell(i, j, value)
            if isinstance(value, str):
                c.data_type = 's'
                height = max(height, len(wrap(value, max(6, int(widths[j-1]*.86)-2))))
            numeric = isinstance(value, (int, float))
            bg, fg = STATUS.get(value, (WHITE if i%2 else LIGHT, color if j == 1 else INK))
            paint(c, bg, fg, bold=j == 1 or value in STATUS, align='center' if numeric or value in STATUS else 'left')
            if formats and j in formats:
                c.number_format = formats[j]
        ws.row_dimensions[i].height = max(31, 13.8*height + 10)
    return ws


def earth_tabs(book, data):
    sites = {x['id']: x for x in data['sites']}
    ct = data['contracts']
    variants_list = variants(ct)
    sizes = Counter(r[1] for r in variants_list)
    def area(x):
        return sites[int(x['site'])]['name'] if x['site'].isdigit() else x['site']
    def mark(s):
        return {14: 'Inscrire', 19: 'Constater l’absence'}.get(s['id'], 'Observer')

    table(book, 'Sites', '01    Terre   /   Registre des Anciens',
          'T-AN-30  •  Coordonnées de jeu indicatives. Relevé au masque puis retour à bord. Le rang de campagne ne bloque pas la reconnaissance libre.',
          'Site nº|Lieu|Relevé|Geste|Latitude °|Longitude °|Sensibilité|Marque de la bible|Histoire du registre|Source',
          [14, 33, 15, 20, 15, 16, 16, 42, 64, 23],
          [(s['id'], s['name'], PLAY, mark(s), s['lat'], s['lon'], s['sensitivity'], s['mark'],
            s['history'], s['source']) for s in sites.values()], formats={5:'0.0000', 6:'0.0000'})
    table(book, 'Terrains', '02    Terre   /   Fiches de campagne',
          'Prescriptions de la bible. Les deux dernières colonnes conservent les statuts du classeur Terre du 22 novembre 2026.',
          'Site nº|Lieu|Palier|Rang|Saison|Configuration|Proies|Opposition|Règle de terrain|Trophée|Évolution|Bible source|Production source',
          [14, 33, 12, 16, 30, 38, 40, 35, 44, 37, 46, 16, 18],
          [[s[k] for k in ('id', 'name', 'tier', 'rank', 'season', 'layout', 'apex', 'opponents',
                           'rule', 'trophy', 'evolution', 'bible', 'production')] for s in sites.values()])
    table(book, 'Contrats', '03    Terre   /   Les 59 lignes de contrats',
          '56 lignes de sites et 3 de rang. Les quatre groupes sont détaillés dans Variantes. Les objectifs de campagne restent à produire dans SPEE.',
          'Référence|Site ou famille|Contrat ou groupe|Cible|Honneur|Entrées|Atlas|Mission SPEE|Bible source|Production source|Source',
          [23, 30, 51, 35, 43, 13, 15, 19, 16, 18, 24],
          [(x['id'], area(x), x['name'], x['objective'], x['honor'], sizes.get(x['id'], 1),
            REF, TODO, x['bible'], x['production'], x['source']) for x in ct])
    table(book, 'Variantes', '04    Terre   /   Détail des quatre groupes',
          'Ces lignes explicitent les séries déjà présentes dans Contrats. Les numéros de ligne renvoient à TERRE_FICHES_MISSIONS_20261122.md.',
          'Référence|Groupe source|Titre, site ou condition|Détail|Contenu de la fiche|Mission SPEE|Ligne bible',
          [18, 23, 38, 22, 65, 20, 16], variants_list)
    table(book, 'Annexes', '05    Terre   /   Missions annexes et fils transversaux',
          '20 annexes locales et 8 fils transversaux. Pour T-AN-30, le relevé et le rapport sont jouables. La récompense de campagne reste à produire.',
          'Référence|Site ou fil|Description|Récompense prévue|SPEE|Reste à produire|Bible source|Production source|Source',
          [17, 33, 60, 39, 16, 36, 16, 18, 23],
          [(x['id'], area(x), x['name'], x['reward'], PLAY if x['id']=='T-AN-30' else REF,
            'Récompense de campagne' if x['id']=='T-AN-30' else 'Mission et récompense de campagne',
            x['bible'], x['production'], x['source']) for x in data['threads']])


def space_tabs(book, stars):
    raw = {b['id']: b for s in stars['registry'] for b in s['bodies']}
    catalog = {b['bodyId']: b for b in stars['destinations']}
    kinds = {'planet':'Planète', 'moon':'Lune', 'gas-giant':'Géante', 'station':'Station',
             'anomaly':'Anomalie', 'asteroid-belt':'Ceinture'}
    access = {'campaign-hunt':'Chasse de campagne', 'survey-expedition':'Reconnaissance locale',
              'orbital-only':'Orbite seule'}
    destinations, entries, orbits, traffic, suns = [], [], [], [], []
    for s in stars['systems']:
        n = s['name']
        entries.append((n, s['sector'], PLAY, raw[s['entry']]['name'], s['starName'], s['starClass'],
                        len(s['bodies']), sum(x['kind']=='station' for x in s['bodies']),
                        len(s['pilots']), s['summary'], s['id']))
        for b in s['bodies']:
            uid = b['id']
            d, r = catalog[uid], raw[uid]
            action = 'Relevé et amarrage' if b['kind']=='station' else 'Approche et relevé'
            destinations.append((b['name'], n, kinds[b['kind']], PLAY, action, stars['ranges'][uid]/1000,
                                 'Oui' if uid==s['entry'] else 'Non', r['status'], access[d['access']],
                                 d['missionId'], b['environment'], b['hazard'], b['signal'], uid))
            parent = raw[b['parentId']]['name'] if b['parentId'] else s['starName']
            orbits.append((b['name'], n, parent, b['radius']/1000, b['axis']/1000, abs(b['period'])/86400,
                           'Direct' if b['period']>0 else 'Rétrograde', b['eccentricity'], b['summary'], uid))
        suns.extend((x['name'], n, REF, s['starClass'], x['radius']/1000, x['mass'], x['id']) for x in s['suns'])
        traffic.extend((p['label'], n, REF, p['role'], p['id']) for p in s['pilots'])
    require(len(traffic) == 54 and len(suns) == 19, 'Étoiles et trafic')
    table(book, 'Systèmes', '06    Navigation   /   Les 18 systèmes du registre',
          'Transit et pilotage locaux. Le point d’entrée est la destination initiale choisie par starCatalog. Les étoiles sont comptées séparément.',
          'Système|Secteur|Transit|Arrivée|Étoile ou paire|Classe|Objets|Stations|Contacts|Présentation|Identifiant',
          [25, 27, 15, 29, 22, 18, 12, 13, 14, 53, 26], entries, BLUE)
    table(book, 'Objets', '07    Navigation   /   Destinations locales',
          'Portée du scan depuis le centre. Le statut du registre et l’accès en campagne sont distincts du vol et du relevé SPEE.',
          'Destination|Système|Type|SPEE|Action SPEE|Portée km|Arrivée|Statut registre|Accès campagne|ID mission|Environnement|Danger|Signal|Identifiant',
          [31, 25, 16, 15, 24, 16, 13, 18, 25, 23, 35, 38, 35, 36], destinations, BLUE, formats={6:'#,##0.000'})
    table(book, 'Orbites', '08    Navigation   /   Paramètres de simulation',
          f"Modèle {stars['model']}. Valeurs de jeu synthétiques. Le sens vient du signe de la période. Les jours valent 86 400 secondes.",
          'Destination|Système|Centre orbital|Rayon km|Demi-grand axe km|Période jours|Sens|Excentricité|Description|Identifiant',
          [31, 25, 28, 16, 23, 18, 19, 17, 58, 35], orbits, BLUE, formats={4:'#,##0.000', 5:'#,##0.0', 6:'0.00000', 8:'0.000'})
    table(book, 'Étoiles', '09    Navigation   /   Sources stellaires',
          'La classe provient de la fiche du système. La paire stellaire possède deux lignes. Ces repères ne font pas partie des 92 destinations.',
          'Étoile|Système|Rôle|Classe du système|Rayon km|Masse kg|Identifiant',
          [26, 27, 17, 25, 20, 22, 35], suns, BLUE, formats={5:'#,##0.000', 6:'0.0000E+00'})
    table(book, 'Trafic', '10    Navigation   /   Contacts en vol',
          'Les noms et rôles sont ceux du catalogue de trafic. Une ligne correspond à un contact simulé. Elle ne représente pas un appareil pilotable.',
          'Contact|Système|Rôle SPEE|Fonction source|Identifiant du contact',
          [38, 30, 18, 24, 49], traffic, BLUE)


def references(book, checks):
    notes = [
        ('Terre', 'Référence de production', EARTH, 'Terre_Sites 9–28, Terre_Contrats 9–67, Terre_Annexes 9–36',
         '107 lignes comparées aux champs importés. Les statuts d’origine décrivent le suivi historique.'),
        ('Sites', 'Géographie', 'docs/campagne/TERRE_TERRAIN_DE_CHASSE_20261121.md', '§ 13',
         '20 fiches de sites. Les coordonnées indicatives sont ajoutées par scripts/import-spee-earth.py.'),
        ('Sites', 'Traces et histoires', 'docs/campagne/TERRE_MONDE_LEVEL_DESIGN_20261122.md', '§ 3',
         'Une chasse ancienne par site. Alang et Norilsk ont une action particulière.'),
        ('Contrats et annexes', 'Périmètre', 'docs/campagne/TERRE_PRODUCTION_COMPLETE_20261121.md', '§ 18 et § 19',
         'Les lignes de rang sont groupées. Les annexes passent de T-AN-20 à T-AN-30 dans le document.'),
        ('Variantes', 'Scénarios', CARDS, 'T-CT-20A à E et § 5',
         '5 fins, 6 épreuves, 6 sorties du pack et 8 contrats Cleaner sont détaillés sous quatre lignes du registre.'),
        ('Registre', 'Import', REGISTER, 'sites, contracts, threads',
         'Le script de génération ne modifie pas les données de campagne.'),
        ('Registre', 'Action', 'app/game/spee/earthRegister.ts', 'fieldReading, inspectMark, advanceRegister',
         'Approcher à pied à moins de 7,5 m, masque actif et chargé. Inspecter le point puis remonter à bord.'),
        ('Registre', 'Interface', 'app/game/spee/ExpeditionAtlas.tsx', 'EarthBook, Routes, StellarHud',
         'La reconnaissance libre ne valide ni le rang ni les objectifs des contrats de campagne.'),
        ('Systèmes', 'Identités', 'app/game/galaxyRegistry.ts', 'GALAXY_SYSTEM_REGISTRY',
         'Noms et catégories du registre. Les statuts active, surveyed et charted sont propres au registre.'),
        ('Objets', 'Campagne', 'app/game/systems/planetaryDestinationsV1.ts', 'PLANETARY_DESTINATIONS_V1',
         'Les ponts vers une mission et les parcours du registre ne garantissent pas une surface 3D continue en SPEE.'),
        ('Orbites et étoiles', 'Modèle', 'app/game/spee/starCatalog.ts', 'STAR_SYSTEMS, STAR_MODEL',
         'Les paramètres orbitaux sont construits pour le jeu. Les identités sont comparées au registre avant export.'),
        ('Vol et stations', 'Pilotage', 'app/game/spee/starflight.ts', 'starTarget, starCommand, stepStarflight',
         'Le pilote sélectionne un objet du système. Un amarrage demande une station, une approche alignée et au plus 35 m/s.'),
        ('Relevés', 'Commandes de station', 'app/game/spee/galaxyRoutes.ts', 'surveyRange, stationJob, logAction',
         'Un relevé coûte 2 unités. Le rapport commandé se dépose à la station de départ.'),
        ('Trafic', 'Contacts', 'app/game/spee/starTraffic.ts', 'localTraffic, stepTraffic',
         'Les contacts simulés proviennent du catalogue du système.'),
        ('Vaisseau', 'Bible V6', 'Yautja_V6_Bible_Cumulative_et_Dialogues.xlsx', 'Index V5, PSR-01-BASE et PSR-01-UP',
         'Carte galactique du vaisseau personnel. Correspondance de thème, sans équivalence des améliorations.'),
        ('Vaisseau', 'Bible V6', 'Yautja_V6_Bible_Cumulative_et_Dialogues.xlsx', 'Index V5, PSR-08-BASE et PSR-08-UP',
         'Sas de lancement. Les 54 entrées SHIP-01 à SHIP-54 du catalogue sont distinctes des 54 contacts de trafic.'),
        ('Abordage', 'Continuation R7', 'BIBLE_CONTINUATION_20261210.xlsx', 'Lots, SYS19-R6-02/06 et SYS19-R6-11',
         'Les passages et le suivi du sas concernent la chasse 2D. Le pilotage 3D ne certifie pas ces exigences.'),
    ]
    table(book, 'Sources', '11    Correspondance   /   Bible, registre et code',
          'Les chemins sont relatifs au dépôt. La bible V6 et la continuation R7 sont des références documentaires externes.',
          'Périmètre|Nature|Fichier|Repère|Lecture', [24, 25, 53, 41, 65], notes, NAVY)
    review = [
        ('Terre', 'Relevé des Anciens', PLAY, 'Vérifier le suivi à pied, la détection et le dépôt au retour à bord.', 'T-AN-30'),
        ('Terre', 'Récompense finale', TODO, 'Distinguer la fin du registre du déblocage de l’arme de clan.', 'T-AN-30'),
        ('Terre', 'Contrats de chasse', TODO, 'Relier les objectifs, règles d’honneur et conditions de fin aux lignes de campagne.', 'T-CT'),
        ('Terre', 'Autres annexes', TODO, 'Relier les scénarios et les récompenses aux entrées correspondantes.', 'T-AN hors T-AN-30'),
        ('Navigation', 'Transit et retour', PLAY, 'Vérifier le changement de cible, la réserve de retour et la reprise près de Sol.', 'starflight.ts'),
        ('Navigation', 'Commande de station', PLAY, 'Accepter à quai, relever la cible puis livrer le rapport à la station initiale.', 'galaxyRoutes.ts'),
    ] + [('Essais V11', r[2], REF, 'Scénario de référence à contrôler indépendamment du présent inventaire.',
          f'{r[1]} · Essais {i}') for i, r in enumerate(checks, 18)]
    ws = table(book, 'Revue', '12    Revue   /   Points à vérifier',
               'Compléter les deux colonnes jaunes sur une copie de travail. Les références QA proviennent de docs/spee/SPEE_Matrice_V11.xlsx.',
               'Domaine|Contrôle|Portée|Point à contrôler|Référence|Résultat|Preuve ou remarque',
               [21, 33, 18, 53, 25, 19, 36], [(*r, None, None) for r in review], GOLD)
    validation = DataValidation(type='list', formula1='"Conforme,À corriger,Bloqué,Non testé"', allow_blank=True)
    validation.showErrorMessage = True
    ws.add_data_validation(validation)
    validation.add(f'F5:F{ws.max_row}')
    for row in ws.iter_rows(min_row=5, min_col=6, max_col=7):
        for c in row:
            paint(c, 'FFF4D9')


def overview(ws, stars):
    configure(ws, NAVY)
    ws.sheet_view.zoomScale = 90
    ws.print_area = 'A1:H25'
    ws.page_setup.fitToHeight = 1
    for i in range(1, 9):
        ws.column_dimensions[get_column_letter(i)].width = 18
    span(ws, 1, 1, 8, 'SPEE    /    13       •       FRONTIÈRES', NAVY, '7FF0D7', 11, True)
    span(ws, 2, 1, 8, 'Registre terrestre et navigation interstellaire', NAVY, WHITE, 22, True)
    span(ws, 3, 1, 8, 'Périmètre de jeu et références de campagne   /   Sélectionnez un onglet ci-dessous pour ouvrir le détail.', NAVY, 'CEE1EE')
    for row, height in enumerate([26, 40, 30, 6, 34, 24, 6, 34, 24, 7], 1):
        ws.row_dimensions[row].height = height
    for start, color, values in [
        (5, TEAL, [(20, 'Sites à relever'), (59, 'Lignes de contrats'), (28, 'Annexes et fils'), (25, 'Variantes incluses')]),
        (8, BLUE, [(18, 'Systèmes'), (92, 'Destinations'), (19, 'Étoiles'), (54, 'Contacts simulés')])]:
        for j, (number, label) in enumerate(values):
            col = 1+2*j
            span(ws, start, col, col+1, number, color, WHITE, 20, True)
            span(ws, start+1, col, col+1, label, LIGHT, color, 11, True)
    for i, (name, hint) in enumerate([
        (PLAY, 'Action disponible dans SPEE. Chaque ligne précise sa portée. Ce statut ne certifie pas une recette complète.'),
        (REF, 'Information de la bible, du catalogue ou de la simulation. Une présence dans le registre ne débloque pas une chasse.'),
        (TODO, 'Contenu de campagne dont la mise en jeu dans SPEE reste à réaliser.')], 11):
        bg, fg = STATUS[name]
        span(ws, i, 1, 2, name, bg, fg, 11, True)
        span(ws, i, 3, 8, hint, WHITE, INK)
        ws.row_dimensions[i].height = 28
    span(ws, 15, 1, 4, 'TERRE    /    REGISTRE', TEAL, bold=True)
    span(ws, 15, 5, 8, 'ESPACE    /    CATALOGUE', BLUE, bold=True)
    ws.row_dimensions[15].height = 26
    for side, links in enumerate([
        [('Sites', 'Coordonnées et traces'), ('Terrains', 'Fiches de campagne'), ('Contrats', 'Lignes de la bible'),
         ('Variantes', 'Détail des groupes'), ('Annexes', 'Fils et récompenses'), ('Revue', 'Contrôles à documenter')],
        [('Systèmes', 'Secteurs et arrivées'), ('Objets', 'Portées et destinations'), ('Orbites', 'Paramètres de jeu'),
         ('Étoiles', 'Repères lumineux'), ('Trafic', 'Contacts locaux'), ('Sources', 'Correspondances de bible')]]):
        for i, (tab, text) in enumerate(links, 16):
            col = 1+side*4
            link(span(ws, i, col, col, f'{tab}  ›', LIGHT, TEAL if not side else BLUE, 11, True), tab)
            span(ws, i, col+1, col+3, text, WHITE, INK)
            ws.row_dimensions[i].height = 24
    counts = Counter(b['access'] for b in stars['destinations'])
    lines = [
        'Terre    /    55 lignes individuelles et 4 groupes. Les 25 variantes détaillent ces groupes. Un relevé libre ne valide pas un contrat.',
        f"Campagne    /    {counts['campaign-hunt']} chasses liées, {counts['survey-expedition']} reconnaissances locales et {counts['orbital-only']} accès orbitaux. Ces catégories sont distinctes du vol SPEE.",
        'Suivi    /    Enregistrer une copie avant annotation. Le script scripts/build-spee-tracker.py régénère entièrement ce classeur.']
    for i, line in enumerate(lines, 23):
        span(ws, i, 1, 8, line, LIGHT, INK, 10)
        ws.row_dimensions[i].height = 26


def write(book):
    # Stable archive and XML timestamps prevent a binary diff on every run.
    book.properties.creator = 'SPEE'
    book.properties.title = 'SPEE 13 • Registre et navigation'
    book.properties.created = datetime(2000, 1, 1)
    buf, stable = BytesIO(), BytesIO()
    book.save(buf)
    with ZipFile(buf) as source, ZipFile(stable, 'w') as archive:
        for path in sorted(source.namelist()):
            data = source.read(path)
            if path == 'docProps/core.xml':
                data = re.sub(rb'(<dcterms:modified[^>]*>).*?(</dcterms:modified>)',
                              rb'\g<1>2000-01-01T00:00:00Z\g<2>', data)
            archive.writestr(ZipInfo(path), data, compress_type=ZIP_DEFLATED)
    check = load_workbook(stable)
    for title, size in [('Sites',20), ('Contrats',59), ('Variantes',25), ('Annexes',28),
                        ('Systèmes',18), ('Objets',92), ('Trafic',54), ('Étoiles',19)]:
        sheet = check[title]
        require(sheet.max_row == size+4 and sheet.auto_filter.ref and sheet.freeze_panes, title)
    check.close()
    OUT.write_bytes(stable.getvalue())


if __name__ == '__main__':
    data, stars, checks = sources()
    book = Workbook()
    book.active.title = 'Synthèse'
    overview(book.active, stars)
    earth_tabs(book, data)
    space_tabs(book, stars)
    references(book, checks)
    write(book)
    print(f'{OUT.relative_to(ROOT)} • {len(book.worksheets)} onglets • {OUT.stat().st_size} octets')
