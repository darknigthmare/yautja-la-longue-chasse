"""Exercise the standalone design dossier. Requires Python Playwright/Chromium.

This never starts the game or treats a browser viewport as a physical phone.
Put captures and the report outside the repository, via --output.
"""

from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

from playwright.sync_api import sync_playwright


def run(path: Path, output: Path) -> dict:
    output.mkdir(parents=True, exist_ok=True)
    report = {
        'scope': 'Navigation du dossier documentaire autonome, pas du jeu.',
        'timestamp': datetime.now(timezone.utc).isoformat(),
        'status': 'PASS', 'viewports': [], 'errors': [],
    }
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True, args=['--no-sandbox'])
        report['browser'] = browser.version
        for width, height in [(1280, 960), (390, 844)]:
            record = {'width': width, 'height': height, 'kind': 'viewport émulé', 'checks': []}
            context = browser.new_context(viewport={'width': width, 'height': height}, reduced_motion='reduce')
            page = context.new_page()
            errors, external_requests = [], []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.on('request', lambda request: external_requests.append(request.url) if request.url.startswith(('https://', 'http://')) else None)

            def check(condition, label):
                assert condition, f'{width}px : {label}'
                record['checks'].append(label)

            page.goto(path.resolve().as_uri(), wait_until='load')
            page.wait_for_function("document.querySelectorAll('#content article.card').length === 36")
            check(page.locator('#content article.card').count() == 36, '36 domaines visibles à l’ouverture')
            check(page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), 'aucun débordement horizontal du document')
            page.screenshot(path=str(output / f'dossier-{width}.png'), full_page=False)
            page.locator('#content details summary').first.click()
            check(page.locator('#content details[open]').count() == 1, 'ouverture d’une spécification détaillée')

            page.locator('#tab-register').click()
            check(page.locator('#content article.card').count() == 206, '206 entrées de registre')
            page.locator('#status-filter').select_option('PARTIEL_MISSION')
            check(page.locator('#content article.card').count() == 94, '94 lignes historiquement partielles')
            page.locator('#search').fill('R2-M017')
            check(page.locator('#content article.card').count() == 1, 'recherche du Temple par identifiant')
            check('Acteurs et animations' in page.locator('#content').inner_text(), 'reste natif du Temple conservé')
            page.locator('#content details summary').click()
            check('HuntCanvas' in page.locator('#content details[open]').inner_text(), 'recette propre au rite accessible')

            page.locator('#tab-levels').click()
            world_checks = 0
            graphs = page.evaluate('D.levels.graphs.map(g=>({id:g.id,rooms:g.rooms.length,states:g.states.map(s=>s.id)}))')
            for index, graph in enumerate(graphs):
                page.get_by_label('Planète', exact=True).select_option(str(index))
                for state in graph['states']:
                    page.get_by_label('État du terrain', exact=True).select_option(state)
                    check(page.locator('#content .room-button').count() == graph['rooms'], graph['id'] + '/' + state + ' : lieux consultables')
                    world_checks += 1
            check(world_checks == 23, '23 états de terrain consultés')
            page.get_by_label('Planète', exact=True).select_option('0')
            page.locator('.room-buttons').get_by_role('button', name='Archives du clan', exact=True).click()
            check('jungle-pilot-archive' in page.locator('#content code').inner_text(), 'sélection d’une salle pilote conservée')
            check(page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), 'le grand graphe reste dans son conteneur défilant')
            page.locator('#content').scroll_into_view_if_needed()
            page.screenshot(path=str(output / f'plan-{width}.png'), full_page=False)

            page.locator('#tab-scenes').click()
            check(page.locator('#content article.card').count() == 10, '10 scripts de scènes')
            page.locator('#content details summary').first.click()
            check(page.locator('#content details[open] .shot').count() == 4, 'quatre plans de la première scène')

            page.locator('#tab-audio').click()
            check(page.locator('#content article.card').count() == 40, '40 événements audio et visuels')
            page.locator('#content details summary').first.click()
            check('Fin naturelle' in page.locator('#content details[open]').inner_text(), 'condition d’arrêt sonore lisible')

            page.locator('#tab-assets').click()
            check(page.locator('#content article.card').count() == 336, '336 briefs V19')
            asset_filter = page.get_by_label('Disponibilité des décors dans la PR')
            cards = page.locator('#content article.card')
            present = page.evaluate('D.assets.filter(asset => asset.available).length')
            for status, total, label in [('missing', 336 - present, 'Absent du catalogue'), ('present', present, 'Présent au catalogue')]:
                asset_filter.select_option(status)
                check(cards.count() == total and cards.filter(has_text=label).count() == total,
                      f'{total} décors avec le statut « {label} »')
            asset_filter.select_option('all')
            aid = page.evaluate('D.assets[0].id')
            page.locator('#search').fill(aid)
            check(page.locator('#content article.card').count() == 1, 'recherche d’un asset exact')
            page.locator('#content details summary').click()
            check('Primary request:' in page.locator('#content .prompt').inner_text(), 'prompt source complet disponible')

            page.locator('#tab-sources').click()
            check(page.locator('#content article.card').count() == 28, '14 sources et 14 arbitrages')
            page.locator('#tab-sources').focus()
            page.keyboard.press('ArrowRight')
            check(page.locator('#tab-domains').get_attribute('aria-selected') == 'true', 'navigation clavier entre onglets avec retour au début')
            page.locator('#search').fill('codex-aucun-résultat-00000')
            check('Aucun résultat' in page.locator('#content').inner_text(), 'état de recherche vide explicite')
            page.locator('#search').fill('')
            check(page.locator('#content article.card').count() == 36, 'retour des résultats après effacement')
            check(not errors, 'aucune erreur JavaScript')
            check(not external_requests, 'aucune requête réseau pour consulter le dossier')
            record['checksCount'] = len(record['checks'])
            report['viewports'].append(record)
            context.close()
        browser.close()
    return report


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--path', type=Path, default=Path(__file__).resolve().parents[1] / 'docs/campagne/complements-20261203/DOSSIER.html')
    parser.add_argument('--output', type=Path, required=True)
    arguments = parser.parse_args()
    try:
        result = run(arguments.path, arguments.output)
    except Exception as error:
        result = {'scope': 'Navigation du dossier documentaire autonome, pas du jeu.', 'status': 'FAIL', 'error': str(error)}
    arguments.output.mkdir(parents=True, exist_ok=True)
    (arguments.output / 'browser-report.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(result, ensure_ascii=False, indent=2))
    raise SystemExit(0 if result['status'] == 'PASS' else 1)
