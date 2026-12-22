"""Rebuild the SPEE 15 manual tracker. Requires Python 3.10+, openpyxl and Node 24."""
from io import BytesIO
import json
from pathlib import Path
import re
import runpy
import subprocess
from xml.etree import ElementTree
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from openpyxl import load_workbook
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / 'app/game/spee'
ARCHIVE = ROOT / 'docs/spee-livraison/SPEE-14-suivi.xlsx'
OUTPUT = ARCHIVE.with_name('SPEE-15-suivi.xlsx')
previous = runpy.run_path(str(ROOT / 'scripts/build-spee-14-tracker.py'))
require, span, jump, dropdown = (previous[k] for k in ('require', 'span', 'jump', 'dropdown'))
NAVY, TEAL, BLUE, VIOLET, GOLD, INK, LIGHT, WHITE = (
    previous[k] for k in ('NAVY', 'TEAL', 'BLUE', 'VIOLET', 'GOLD', 'INK', 'LIGHT', 'WHITE'))
VERDICTS = previous['RESULTS']
HOME = 'SPEE 15'
MAPS, LIFE, SKY, DIG = 'Cartes 15', 'Biosphère 15', 'Rendu 15', 'Extraction 15'
WORLDS, QA = 'Mondes 15', 'Recette 15'
AXES = [MAPS, LIFE, SKY, DIG]
PANELS = [HOME, *AXES, WORLDS, QA]

NODE = """
import {BODY} from './solar.ts';
import {SOLID_IDS, WORLD_SITES, profile} from './worlds.ts';
import {hasBodyDEM} from './bodyDEM.ts';
import {RAMP, SECTION, DEPTH, MAX_SECTIONS} from './gallery.ts';
const worlds = SOLID_IDS.map(id=>{
  const {name,gravity,radius}=BODY[id];
  const {composition,hazard}=profile(id);
  const {name:site,lat,lon}=WORLD_SITES.find(s=>s.bodyId===id);
  return {id,name,gravity,radius,composition,hazard,site,lat,lon,dem:hasBodyDEM(id)};
});
console.log(JSON.stringify({worlds,RAMP,SECTION,DEPTH,MAX_SECTIONS}));
"""


def sources():
    data = json.loads(subprocess.check_output(
        ['node', '--experimental-strip-types', '--input-type=module', '-e', NODE],
        cwd=APP, encoding='utf-8'))
    worlds = data['worlds']
    require(len(worlds) == len({w['id'] for w in worlds}) == 29 and
            not any(w['id'] == 'earth' for w in worlds), 'Périmètre des mondes solides')
    require(sum(w['dem'] for w in worlds) == 6, 'Grilles de mission')
    require([data[k] for k in ('RAMP', 'SECTION', 'DEPTH', 'MAX_SECTIONS')] == [12, 7, 5.2, 6],
            'Géométrie des galeries à actualiser')
    return worlds


def table(book, title, caption, tip, headings, widths, rows, color, formats=None):
    sheet = previous['table'](book, title, caption, tip, headings, widths, rows, color, 1, formats)
    sheet['A1'].value = '‹ SPEE 15'
    jump(sheet['A1'], HOME)
    sheet.oddFooter.left.text = 'SPEE 15  /  ' + title
    sheet.row_dimensions[2].height = 44
    return sheet


def axis(book, title, caption, tip, entries, color):
    rows = []
    for subject, action, result, limit, source in entries:
        require((APP / source).is_file(), source)
        rows.append((subject, action, result, limit, source, VERDICTS[0], None))
    sheet = table(book, title, caption, tip,
                  'Sujet|Manipulation|Signe attendu|Limite à contrôler|Module de référence|Verdict|Date et observation',
                  [22, 38, 42, 40, 30, 18, 30], rows, color)
    dropdown(sheet, 'F', VERDICTS, 'G')


def features(book):
    axis(book, MAPS, '01    /    Terre • données et relief',
         'La Terre est protégée. Seuls les anciens cratères de la version 14 restent lisibles. '
         'Un niveau de zoom décrit la pyramide des fichiers, sans garantir la précision de la source.', [
        ('Fond hors ligne', 'Couper le réseau puis zoomer sur deux continents et traverser le méridien de 180°.',
         'Les détails de Blue Marble se raccordent. Couverture mondiale de 21 600 × 10 800 pixels.',
         'NASA, mai 2004. Imagerie historique, sans suivi satellite en direct.', 'blueMarble.ts'),
        ('Photos XYZ', 'Charger un extrait en JPEG, PNG ou WebP, puis s’approcher en vol.',
         'Fenêtre locale aux niveaux 3 à 22. Vérifier la priorité du niveau disponible.',
         'Contrôler la couverture réelle du dossier et une sortie de zone.', 'orthophotos.ts'),
        ('Bâtiments et voies', 'Importer des tuiles OpenMapTiles locales .pbf ou .mvt et parcourir une rue.',
         'La source locale la plus fine au centre est retenue entre z14 et z17.',
         'Les extraits OSM intégrés ou importés ont priorité.', 'planetStreets.ts'),
        ('Altitude Terrarium', 'Importer une pyramide locale de PNG 256 × 256 et cibler son niveau le plus fin.',
         'Jusqu’au niveau z20 local. Contrôler la hauteur au centre et le retour au relief embarqué en bordure.',
         'Vérifier le zoom actif séparément du plafond du service en ligne.', 'planetTerrarium.ts'),
        ('HGT', 'Importer des grilles locales voisines, dont une à 0,5 seconde d’arc. Franchir une frontière de degré.',
         'Les lectures suivent la position et les échantillons manquants retrouvent le relief de référence.',
         'La mesure de hauteur dépend de la maille disponible.', 'planetDemWindow.ts'),
        ('Protection terrestre', 'Charger une ancienne partie, rejoindre un ancien creux puis actionner les outils.',
         'Les creux importés restent praticables. Aucun nouveau chantier terrestre ne peut être créé.',
         'Les instructions des feuilles SPEE 14 décrivent le comportement historique.', 'planetFlight.ts'),
    ], BLUE)
    axis(book, LIFE, '02    /    Biosphère • traces et populations',
         'Suivre une même parcelle avant et après perturbation. Les comportements et populations relèvent de la simulation.', [
        ('Migration terrestre', 'Comparer une étape libre à une étape inaccessible pour le même troupeau.',
         'Le groupe conserve son identité et attend au dernier camp libre.',
         'Consigner le site et le jour de la simulation.', 'planetEcology.ts'),
        ('Pâturage', 'Approcher deux fois un groupe puis reprendre le même lieu après une sauvegarde.',
         'Le stress et le fourrage évoluent avec les perturbations et la repousse.',
         'Les réactions sont simulées, sans recensement réel.', 'planetBiosphere.ts'),
        ('Cycle trophique', 'Observer une prédation et revenir pendant la décomposition.',
         'Une dépouille est localisée. La fertilité évolue sans dupliquer la trace.',
         'Distinguer l’événement persistant des effets de pollen.', 'planetLife.ts'),
        ('Vie extrasolaire', 'Observer les groupes sur un monde habité, miner et revenir.',
         'La proximité du forage modifie la nourriture et le comportement des individus.',
         'Le rétablissement du milieu conserve la coupe dans le sol.', 'biosphere.ts'),
        ('Régions actives', 'Traverser un pôle ou la ligne de date et faire demi-tour.',
         'Les régions proches sont réutilisées sans dupliquer les groupes.',
         'Vérifier la limite de résidence et les changements de carte.', 'habitatCells.ts'),
    ], TEAL)
    axis(book, SKY, '03    /    Rendu • atmosphère et océan',
         'Documenter la machine, le mode de qualité et la résolution de rendu. Comparer les mêmes coordonnées et la même date.', [
        ('Couche nuageuse', 'Descendre au travers des nuages de 6 580 à 1 580 m.',
         'La densité évolue dans le volume. Les passages sous et au-dessus de la couche restent lisibles.',
         'Météo simulée, sans récupération de prévisions réelles.', 'planetWeather.ts'),
        ('Qualité', 'Comparer les modes économique, automatique et élevé à altitude constante.',
         'La définition du rendu des nuages et le nombre de pas suivent le budget du mode.',
         'Chronométrer les images sur la machine cible.', 'PlanetClouds.ts'),
        ('Houle', 'Survoler une baie puis provoquer un changement d’origine.',
         'Les phases des vagues restent continues. Observer les reflets dans le champ de la caméra.',
         'Éviter toute confusion entre animation de surface et niveau physique de l’eau.', 'planetOcean.ts'),
        ('Éclairage local', 'Suivre une côte avec le soleil rasant puis de nuit.',
         'L’éclairage du relief, de la mer et de la couche de nuages reste cohérent.',
         'Conserver les mêmes réglages d’exposition pour les captures.', 'PlanetShader.ts'),
        ('Transition orbitale', 'Basculer de l’atlas à l’approche et comparer les mêmes repères.',
         'Le fond, les détails et la couverture nuageuse restent alignés pendant la descente.',
         'Signaler tout saut de texture ou de coordonnées.', 'OrbitSurface.ts'),
    ], VIOLET)
    axis(book, DIG, '04    /    Extraction hors Terre • du sol au sous-sol',
         'Les commandes N et J concernent les 29 mondes solides du système solaire hors Terre. '
         'Sur les mondes générés, G creuse et B perce ou prolonge la galerie.', [
        ('Fosse solaire', 'À pied, viser le même point à 6,5 m et presser N quatre fois.',
         'Paliers de 1,2 à 4,8 m, rayon de 5,5 m, 4 unités de charge par palier.',
         'Retour à bord, dépôts et autres chantiers protégés.', 'solarExcavation.ts'),
        ('Rampe', 'En terrain libre, presser J et suivre la pente à pied.',
         'Rampe de 12 m. Deux niveaux de marche coexistent sous la voûte.',
         'Un forage ne franchit pas le bord du secteur jouable.', 'gallery.ts'),
        ('Prolongement', 'Approcher à moins de 5 m du front et presser J.',
         'Jusqu’à six tronçons droits de 7 m, soit 54 m de longueur avec la rampe.',
         '7 unités de charge par opération. Profondeur relative de 5,2 m.', 'solarExcavation.ts'),
        ('Éboulement', 'Avancer jusqu’aux troisième et cinquième tronçons. Reculer avant un éboulement manuel.',
         'Les gravats ferment la galerie. N ou J à proximité permet de déblayer.',
         'Le pilote doit rester du côté praticable. Le treuil exige une sortie à ciel ouvert.', 'GalleryMesh.ts'),
        ('Persistance', 'Sauvegarder sous terre, recharger puis revenir après un changement de carte.',
         'La coupe suit son corps céleste et son repère géographique.',
         '128 chantiers, dont 16 galeries au total, au plus 32 fosses par astre.', 'terrainModel.ts'),
        ('Monde généré', 'À pied sur une exoplanète solide, utiliser le panneau de forage.',
         'Le passage et ses collisions sont accessibles sur le monde choisi.',
         'Le journal extrasolaire et les commandes de la navette sont distincts.', 'exoGalleries.ts'),
    ], GOLD)


def body_register(book, worlds):
    rows = []
    for w in worlds:
        model = 'Mission · 0,25°' if w['dem'] else 'Géologie simulée'
        rows.append((w['name'], w['radius']/1000, w['gravity'], model, w['site'], w['lat'], w['lon'],
                     w['hazard'], VERDICTS[0], VERDICTS[0], VERDICTS[0], None))
    sheet = table(book, WORLDS, '05    /    Fiche de contrôle des 29 mondes solides hors Terre',
                  'Choisir une aire sûre près du repère proposé. Latitude nord et longitude est positives. '
                  'Valider séparément la fosse, la galerie et la reprise de partie. La Terre et les géantes gazeuses sont exclues.',
                  'Astre|Rayon (km)|Gravité (m/s²)|Relief|Repère suggéré|Lat. (°)|Lon. (°)|Risque local|Fosse|Galerie|Reprise|Observations',
                  [19, 16, 16, 21, 28, 12, 12, 28, 18, 18, 18, 30], rows, TEAL,
                  {2: '#,##0.0', 3: '0.00000', 6: '0.000', 7: '0.000'})
    for column in ('I', 'J', 'K'):
        dropdown(sheet, column, VERDICTS, 'L' if column == 'K' else None)


def checks(book):
    entries = [
        (MAPS, 'Couper le réseau, observer les détails NASA puis traverser la ligne de date.',
         'Les détails se chargent localement et le globe reste continu.', 'globe-detail'),
        (MAPS, 'Combiner deux niveaux XYZ, une image corrompue et des fichiers sans rapport.',
         'Vérifier le zoom actif et la conservation d’un fond lisible.', 'orthophotos'),
        (MAPS, 'Charger une rue locale en z14 et z17 puis croiser une limite de tuile.',
         'Les routes et les volumes voisins restent raccordés.', 'planet-vector'),
        (MAPS, 'Cibler un relief Terrarium z20 et quitter la couverture locale.',
         'Le relief retrouve la source de secours sans altitude aberrante.', 'planet-terrarium'),
        (MAPS, 'Reprendre une partie 14 avec un creux et essayer de creuser sur terre ferme.',
         'Relief historique présent et accès à toute nouvelle destruction terrestre refusé.', 'earth-cuts'),
        (LIFE, 'Bloquer une étape de migration et suivre le même animal après reprise.',
         'L’animal conserve son identité et reste à un emplacement accessible.', 'planet-biosphere'),
        (LIFE, 'Observer une prédation, la décomposition puis le retour du fourrage.',
         'Une seule trace et évolution locale de la ressource.', 'planet-biosphere'),
        (LIFE, 'Miner près de la faune générée puis revenir dans la région.',
         'Des réactions sont observables et le cratère demeure après repousse.', 'biosphere'),
        (SKY, 'Traverser la couche nuageuse dans les trois modes de qualité.',
         'Noter les temps d’image et tout défaut de raccord à l’horizon.', 'atmosphere'),
        (SKY, 'Filmer une crête de houle pendant un changement de carte locale.',
         'La phase reste continue. Les reflets restent dans les limites du champ.', 'atmosphere'),
        (SKY, 'Comparer l’approche et le décollage à la même date.',
         'Le repère au sol et l’orientation du soleil restent cohérents.', 'planet-view'),
        (DIG, 'Avec un même cap, creuser les quatre paliers sur chaque astre puis tenter le cinquième.',
         'Profondeur maximale de 4,8 m et absence de dépense supplémentaire.', 'solar-excavation'),
        (DIG, 'Entrer dans une galerie sur Mars puis sur Europe. Vérifier le dessus du tunnel.',
         'Deux planchers au même X/Z et aucune traversée de la voûte.', 'solar-excavation-view'),
        (DIG, 'Déclencher un éboulement, exporter sous terre, réimporter et déblayer.',
         'Le front, la position et la dépense de charge survivent. Sortie à pied possible.', 'solar-excavation-view'),
        (DIG, 'Sur un monde généré, prolonger six tronçons et déblayer les deux chutes de roche.',
         'Le dernier front est accessible et le retour en orbite est possible.', 'exo-galeries'),
        (DIG, 'Tenter un treuillage sous terre puis à ciel ouvert après sortie.',
         'La roche empêche le premier rappel. Le second dépend du dégagement de la zone.', 'winch-clearance'),
    ]
    rows = []
    for i, (axis_name, action, result, suite) in enumerate(entries, 1):
        path = f'tests/spee-{suite}.test.mjs'
        require((ROOT / path).is_file(), path)
        rows.append((f'S15-{i:02d}', axis_name, action, result, path, VERDICTS[0], None))
    sheet = table(book, QA, '06    /    Recette manuelle • parcours et reprise',
                  'Consigner la date, la machine et la preuve. Les tests cités portent sur des mécanismes associés. '
                  'Ils ne valident pas automatiquement l’intégralité d’un scénario visuel.',
                  'Essai|Fiche|Manipulation|Résultat observable|Contrôle associé|Verdict|Date, machine et preuve',
                  [16, 20, 46, 46, 39, 18, 32], rows, GOLD)
    for i, row in enumerate(rows, 5):
        jump(sheet[f'B{i}'], row[1])
    dropdown(sheet, 'F', VERDICTS, 'G')


def overview(book):
    ws = book.create_sheet(HOME, 0)
    previous['base']['configure'](ws, NAVY)
    ws.oddFooter.left.text = 'SPEE 15  /  Tableau de bord'
    ws.page_setup.fitToHeight = 1
    ws.print_area = 'A1:H24'
    ws.freeze_panes = 'A4'
    for i in range(1, 9):
        ws.column_dimensions[get_column_letter(i)].width = 20
    for i in range(1, 25):
        ws.row_dimensions[i].height = 36 if i not in (4, 7, 10, 15, 20) else 7
    span(ws, 1, 1, 8, 'SPEE    /    15       •       HORIZONS', NAVY, '7FF0D7', 12, True)
    span(ws, 2, 1, 8, 'De la cartographie terrestre aux galeries planétaires', NAVY, WHITE, 21, True)
    span(ws, 3, 1, 8, 'Fiches manuelles • Renseigner les cellules jaunes. Les compteurs suivent les verdicts de cette copie du classeur.', NAVY, 'CEE1EE', 11)
    formulas = {}

    def badge(row, col, formula, maximum, legend, color):
        cell = span(ws, row, col, col+1, formula, color, WHITE, 18, True)
        cell.number_format = f'0" / {maximum}"'
        formulas[cell.coordinate] = formula
        span(ws, row+1, col, col+1, legend, LIGHT, color, 11, True)

    def validated(tab, col='F'):
        return f"""=COUNTIF('{tab}'!${col}$5:${col}${book[tab].max_row},"Validé")"""

    for i, tab in enumerate(AXES):
        badge(5, 1+2*i, validated(tab), book[tab].max_row-4, tab[:-3], [BLUE, TEAL, VIOLET, GOLD][i])
    for i, name in enumerate(['Fosses', 'Galeries', 'Reprises']):
        badge(8, 1+2*i, validated(WORLDS, 'IJK'[i]), 29, name+' par astre', TEAL)
    badge(8, 7, validated(QA), book[QA].max_row-4, 'Essais validés', GOLD)
    span(ws, 11, 1, 8, 'ACCÈS DIRECT    /    Ouvrir une fiche, puis utiliser le lien en haut à gauche pour revenir ici.', NAVY, WHITE, 11, True)
    labels = ['Cartes et reliefs locaux', 'Faune, flore et migrations', 'Nuages, mer et éclairage',
              'Fosses, galeries et éboulements', 'Contrôle des 29 astres', 'Parcours de vérification']
    for i, (tab, caption) in enumerate(zip(PANELS[1:], labels)):
        row, c = 12+i%3, 1+4*(i//3)
        jump(span(ws, row, c, c, tab+'  ›', LIGHT, TEAL, 11, True), tab)
        span(ws, row, c+1, c+3, caption, WHITE, INK, 10)
    span(ws, 16, 1, 8, 'PÉRIMÈTRE    /    Ce qui change dans cette version', NAVY, WHITE, 11, True)
    for row, (title, tip) in enumerate([
        ('Terre protégée', 'Les anciens creux restent lisibles. Les commandes de destruction des archives ne s’appliquent plus à la Terre.'),
        ('Résolution', 'Distinguer le fond mondial NASA, les images locales et les hauteurs du terrain. Le niveau d’une tuile ne garantit pas sa précision.'),
        ('Échelle métrique', 'Les 29 astres ont leur propre rayon et gravité. Six reliefs utilisent des mesures de mission. La géologie des 23 autres est simulée.'),
    ], 17):
        span(ws, row, 1, 2, title, LIGHT, BLUE, 11, True)
        span(ws, row, 3, 8, tip, WHITE, INK, 10)
    span(ws, 21, 1, 8, 'ARCHIVES    /    21 feuilles historiques conservées', NAVY, WHITE, 11, True)
    for i, (tab, caption) in enumerate([('SPEE 14', 'Contrats, stations et reliefs'), ('Synthèse', 'SPEE 13 • sites et systèmes')]):
        c = 1+i*4
        jump(span(ws, 22, c, c, tab+'  ›', LIGHT, VIOLET, 11, True), tab)
        span(ws, 22, c+1, c+3, caption, WHITE, INK, 10)
    span(ws, 23, 1, 8, 'Un verdict « Validé » correspond à une observation de la personne qui remplit le classeur. '
         'Les résultats automatisés et les limites techniques figurent dans les documents de livraison.', LIGHT, INK, 10)
    span(ws, 24, 1, 8, 'SPEE 15    /    Contrôle manuel • Garder une copie par version du jeu et par configuration.', NAVY, WHITE, 10)
    return formulas


def serialize(book, formulas):
    # openpyxl clears cached values on save. The archive is a blank form
    # with four counters at zero. Preserve those and initialise the new eight.
    source, result = BytesIO(), BytesIO()
    book.save(source)
    cached = {1: len(formulas), book.sheetnames.index('SPEE 14')+1: 4}
    with ZipFile(source) as files, ZipFile(result, 'w') as archive:
        for path in sorted(files.namelist()):
            xml = files.read(path)
            if path == 'docProps/core.xml':
                xml = re.sub(rb'(<dcterms:modified[^>]*>).*?(</dcterms:modified>)',
                             rb'\g<1>2000-01-01T00:00:00Z\g<2>', xml)
            for index, total in cached.items():
                if path == f'xl/worksheets/sheet{index}.xml':
                    xml, count = re.subn(rb'</f><v></v>', b'</f><v>0</v>', xml)
                    require(count == total, 'Caches des compteurs')
            archive.writestr(ZipInfo(path), xml, compress_type=ZIP_DEFLATED)
    return result.getvalue()


def validate(binary, formulas):
    with ZipFile(BytesIO(binary)) as archive:
        require(archive.testzip() is None, 'Intégrité ZIP')
        for path in archive.namelist():
            if path.endswith(('.xml', '.rels')):
                ElementTree.fromstring(archive.read(path))
    original = load_workbook(ARCHIVE)
    book = load_workbook(BytesIO(binary))
    require(book.sheetnames == PANELS+original.sheetnames and book.active.title == HOME, 'Sommaire')
    for ws in original:
        copy = book[ws.title]
        require(list(copy.values) == list(ws.values) and copy.auto_filter.ref == ws.auto_filter.ref and
                copy.freeze_panes == ws.freeze_panes and copy.merged_cells == ws.merged_cells and
                copy.data_validations == ws.data_validations, ws.title)
    original.close()
    for title in PANELS[1:]:
        sheet = book[title]
        require(sheet.freeze_panes and sheet.auto_filter.ref and sheet.print_area, title)
        require(len(sheet.data_validations.dataValidation) == (3 if title == WORLDS else 1), title)
    links = 0
    for sheet in book:
        for row in sheet:
            for c in row:
                if c.hyperlink and c.hyperlink.location:
                    tab, address = c.hyperlink.location.rsplit('!', 1)
                    require(book[tab.strip("'")][address].value is not None, c.hyperlink.location)
                    links += 1
    require(all(book[HOME][cell].value == formula for cell, formula in formulas.items()), 'Formules')
    book.close()
    preview = load_workbook(BytesIO(binary), data_only=True, read_only=True)
    require(all(preview[HOME][address].value == 0 for address in formulas), 'Aperçu')
    require(all(preview['SPEE 14'][c].value == 0 for c in ('A5', 'C5', 'E5', 'G5')), 'Aperçu 14')
    preview.close()
    return links


if __name__ == '__main__':
    workbook = load_workbook(ARCHIVE)
    features(workbook)
    body_register(workbook, sources())
    checks(workbook)
    counters = overview(workbook)
    for i, title in enumerate(PANELS):
        workbook.move_sheet(title, i-workbook.sheetnames.index(title))
    workbook.active = 0
    workbook.properties.title = 'SPEE 15 • Horizons'
    workbook.calculation.calcMode = 'auto'
    workbook.calculation.fullCalcOnLoad = True
    content = serialize(workbook, counters)
    count = validate(content, counters)
    OUTPUT.write_bytes(content)
    print(f'{OUTPUT.relative_to(ROOT)} · {len(workbook.sheetnames)} feuilles · {count} liens · {len(content)} octets')
