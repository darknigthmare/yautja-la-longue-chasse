#!/usr/bin/env python3
"""Build/check the standalone V3 art supplement without changing source pixels."""
import argparse
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import posixpath
import re
import shutil
from urllib.parse import unquote, urlsplit
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = 'public/game/amengi-v1/production-v3/'
PROVENANCE = 'art-source/amengi/20261209/production-v3/'
ARCHIVE = ROOT / PUBLIC / 'amengi-production-v3-20261209.zip'
REPORT = ROOT / PROVENANCE / 'package-report.json'
SCRIPT = 'scripts/package-amengi-production-v3.py'
TIMESTAMP = (2026, 12, 9, 12, 0, 0)
BASE = 'https://github.com/darknigthmare/yautja-la-longue-chasse/blob/feature/badlands-amengi-production-v3-20261209/'


def digest(content):
    return hashlib.sha256(content).hexdigest()


class HtmlLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag in {'a', 'img', 'script', 'link', 'source'}:
            self.links.extend(value for key, value in attrs if key in {'href', 'src'} and value)


def prepare():
    manifest = json.loads((ROOT / PUBLIC / 'manifest.json').read_text(encoding='utf-8'))
    assert manifest['summary']['originalPngCount'] == 13
    assert manifest['summary']['runtimeWebpCount'] == 13
    assert manifest['summary']['walkFrames'] == 8 and manifest['summary']['assemblyProps'] == 5
    paths = {ROOT / PUBLIC / 'manifest.json', ROOT / PUBLIC / 'index.html', ROOT / SCRIPT}
    image_hashes = {}
    repository_references = []
    for asset in manifest['assets']:
        for metadata in [asset['png'], asset['runtime']]:
            path = ROOT / metadata['path']
            assert digest(path.read_bytes()) == metadata['sha256'], asset['id'] + ' image changed'
            paths.add(path)
            image_hashes[metadata['path']] = metadata['sha256']
        repository_references.extend(reference for reference in asset['references'] if reference['kind'] == 'repository-image')
    master = ROOT / manifest['master']['path']
    assert digest(master.read_bytes()) == manifest['master']['sha256']
    paths.add(master)
    image_hashes[manifest['master']['path']] = manifest['master']['sha256']
    for path in (ROOT / PROVENANCE).rglob('*'):
        if (path.is_file() and path.name != 'package-report.json'
                and '__pycache__' not in path.parts and path.suffix not in {'.zip', '.tmp', '.b64', '.pyc'}):
            paths.add(path)
    files = sorted(paths, key=lambda path: path.relative_to(ROOT).as_posix())
    names = {path.relative_to(ROOT).as_posix() for path in files}
    for reference in repository_references:
        assert reference['path'] in names, 'Missing local generation reference: ' + reference['path']
        assert digest((ROOT / reference['path']).read_bytes()) == reference['sha256']
    for path in files:
        assert path.is_file(), 'Missing package input: ' + str(path)
    assert PUBLIC + 'amengi-production-v3-20261209.zip' not in names
    readme = (
        '# Amengi — Complément graphique V3\n\n'
        'Ouvrir la [galerie autonome](' + PUBLIC + 'index.html) après extraction complète. '
        'La boucle, la pause, les treize aperçus et les liens vers leurs sources fonctionnent sans accès réseau.\n\n'
        '## Contenu exact\n\n'
        '- Huit PNG individuels du cycle de marche AME-P01 et cinq PNG des objets A10, avec leurs treize WebP exacts.\n'
        '- Le PNG master AME-P01, nécessaire à la comparaison, conservé sans modification.\n'
        '- Les prompts exécutés, reçus, manifeste, calibration, références par URL et empreinte, scripts et revue.\n'
        '- Un premier essai de marche rejeté, isolé dans attempts et exclu de la galerie et du moteur.\n'
        '- Les captures techniques de revue : elles sont des preuves de rendu, pas des sprites supplémentaires.\n\n'
        'Les cinq objets sont la coque brute anonyme, la coque découpée, la carapace liée, le brassard d’os et le masque-trophée. '
        'Les trois états thoraciques restent des pièces isolées ; aucune carcasse ou nouveau corps Alpha complet n’est livré.\n\n'
        '## Vérification\n\n'
        '[PACKAGE_CONTENTS.json](PACKAGE_CONTENTS.json) donne la taille et le SHA256 de chaque entrée hors ce relevé lui-même. '
        'Le script [' + SCRIPT + '](' + SCRIPT + ') reconstruit l’archive avec un ordre, une date et des paramètres ZIP fixes. '
        'Son option --check vérifie une archive existante ; --output permet de donner son emplacement.\n\n'
        'Les sources PNG, WebP, prompts, reçus, manifestes, calibrations et galerie sont inclus octet pour octet. '
        'Aucune image n’est recomposée par l’emballage. Le contrôle export-runtime.mjs a été effectué dans le dépôt complet ; '
        'son audit historique des vingt anciens masters et des vingt-deux images V2 demande ce dépôt complet. '
        'Ce complément embarque seulement le master P01 nécessaire à sa galerie et à ses références de génération, '
        'sans dupliquer les autres archives. Les photos NECA sont créditées par URL et SHA, sans redistribution.\n\n'
        '## Portée de la revue\n\n'
        'La [revue graphique](' + PROVENANCE + 'review/review.json) qualifie les fichiers et la petite galerie, '
        'pas les parcours natifs. Le statut reste generated-and-agent-inspected avec humanArtValidated=false. '
        'La boucle comporte de petites variations entre dessins ; aucune certification canonique 1:1 n’est donnée.\n\n'
        'La [note de production gameplay V3](' + BASE + 'docs/campagne/amengi/PRODUCTION_V3.md) '
        'et les preuves de missions se consultent séparément dans le projet ; elles ne sont pas figées dans ce complément d’art.\n'
    ).encode()
    return manifest, files, readme, image_hashes, repository_references


def member_records(files, readme):
    records = []
    for path in files:
        payload = path.read_bytes()
        records.append({'path': path.relative_to(ROOT).as_posix(), 'bytes': len(payload), 'sha256': digest(payload)})
    records.append({'path': 'LIRE_AMENGI_V3.md', 'bytes': len(readme), 'sha256': digest(readme)})
    records.sort(key=lambda item: item['path'])
    index = json.dumps({
        'schema': 'yautja.amengi-production-v3.contents.v1',
        'date': '2026-12-09',
        'entrypoint': PUBLIC + 'index.html',
        'acceptedSourcePngs': 13,
        'runtimeWebP': 13,
        'referenceMasterPngs': 1,
        'historicalAuditRequiresFullRepository': True,
        'entriesExcludeThisRecord': True,
        'entries': records,
    }, ensure_ascii=False, indent=2).encode() + b'\n'
    return records, index


def verify(path, manifest, files, readme, image_hashes, references):
    records, index = member_records(files, readme)
    expected = {item['path']: item for item in records}
    expected['PACKAGE_CONTENTS.json'] = {'path': 'PACKAGE_CONTENTS.json', 'bytes': len(index), 'sha256': digest(index)}
    local_link_count = 0
    with ZipFile(path) as archive:
        assert len(archive.namelist()) == len(set(archive.namelist())), 'Duplicate ZIP member'
        assert set(archive.namelist()) == set(expected), 'Missing or unexpected member'
        assert archive.testzip() is None, 'Corrupt ZIP member'
        for name, metadata in expected.items():
            assert not name.startswith('/') and '..' not in name.split('/'), 'Unsafe member name'
            assert not name.lower().endswith('.zip'), 'Nested archive'
            payload = archive.read(name)
            assert len(payload) == metadata['bytes'] and digest(payload) == metadata['sha256'], 'Changed member: ' + name
            assert archive.getinfo(name).date_time == TIMESTAMP, 'Non-reproducible member timestamp'
        assert archive.read('PACKAGE_CONTENTS.json') == index
        for name, expected_hash in image_hashes.items():
            assert digest(archive.read(name)) == expected_hash
        for reference in references:
            assert digest(archive.read(reference['path'])) == reference['sha256']
        gallery_name = PUBLIC + 'index.html'
        gallery = archive.read(gallery_name).decode()
        parser = HtmlLinks()
        parser.feed(gallery)
        for href in parser.links:
            parsed = urlsplit(href)
            if parsed.scheme or parsed.netloc or not parsed.path:
                continue
            target = posixpath.normpath(posixpath.join(posixpath.dirname(gallery_name), unquote(parsed.path)))
            assert target in expected, 'Missing gallery dependency: ' + href
            local_link_count += 1
        for name in expected:
            if not name.endswith('.md'):
                continue
            for href in re.findall(r'\[[^\]]+\]\(([^\s]+)\)', archive.read(name).decode()):
                parsed = urlsplit(href)
                if parsed.scheme or parsed.netloc or not parsed.path:
                    continue
                target = posixpath.normpath(posixpath.join(posixpath.dirname(name), unquote(parsed.path)))
                assert target in expected, 'Missing Markdown dependency: ' + name + ' -> ' + href
                local_link_count += 1
        for asset in manifest['assets']:
            for metadata in [asset['png'], asset['runtime']]:
                assert PUBLIC + Path(metadata['path']).name in expected
                local_link_count += 1
        assert 'public/game/amengi-v1/AME-P01.png' in expected
        assert "load('../AME-P01.png')" in gallery
        assert "[['PNG source',asset.png.src],['WebP du jeu',asset.runtime.src]]" in gallery
        assert len([name for name in expected if name.startswith(PUBLIC) and name.endswith('.png')]) == 13
        assert len([name for name in expected if name.startswith(PUBLIC) and name.endswith('.webp')]) == 13
    assert path.stat().st_size < 100_000_000, 'Complement exceeds the bounded publication transport size'
    return sorted(expected.values(), key=lambda item: item['path']), local_link_count


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ARCHIVE)
    parser.add_argument('--report', type=Path, default=REPORT)
    parser.add_argument('--plan', action='store_true')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    manifest, files, readme, image_hashes, references = prepare()
    records, index = member_records(files, readme)
    if args.plan:
        print(json.dumps({'mode': 'plan', 'output': str(args.output), 'entries': len(records) + 1,
            'acceptedSourcePngs': 13, 'runtimeWebP': 13, 'referenceMasterPngs': 1,
            'sourceBytesUpperBound': sum(item['bytes'] for item in records) + len(index)}, ensure_ascii=False))
        return
    output = args.output.resolve()
    if not args.check:
        output.parent.mkdir(parents=True, exist_ok=True)
        upper_bound = sum(item['bytes'] for item in records) + len(index)
        assert shutil.disk_usage(output.parent).free > upper_bound + 16 * 1024 * 1024, 'Insufficient space for one bounded temporary archive'
        temporary = output.with_suffix(output.suffix + '.tmp')
        assert not temporary.exists(), 'Refusing to overwrite an existing packaging temporary file'
        extras = {'LIRE_AMENGI_V3.md': readme, 'PACKAGE_CONTENTS.json': index}
        payloads = {path.relative_to(ROOT).as_posix(): path for path in files}
        try:
            with ZipFile(temporary, 'w', compression=ZIP_DEFLATED, compresslevel=6) as archive:
                for name in sorted(set(payloads) | set(extras)):
                    info = ZipInfo(name, date_time=TIMESTAMP)
                    info.create_system = 3
                    info.compress_type = ZIP_DEFLATED
                    info.external_attr = 0o644 << 16
                    archive.writestr(info, payloads[name].read_bytes() if name in payloads else extras[name],
                        compress_type=ZIP_DEFLATED, compresslevel=6)
            entries, links = verify(temporary, manifest, files, readme, image_hashes, references)
            temporary.replace(output)
        except BaseException:
            temporary.unlink(missing_ok=True)
            raise
    else:
        entries, links = verify(output, manifest, files, readme, image_hashes, references)
    try:
        archive_name = output.relative_to(ROOT).as_posix()
    except ValueError:
        archive_name = str(output)
    report = {
        'schema': 'yautja.amengi-production-v3.package.v1', 'date': '2026-12-09',
        'archive': archive_name, 'bytes': output.stat().st_size, 'sha256': digest(output.read_bytes()),
        'entrypoint': PUBLIC + 'index.html', 'acceptedSourcePngs': 13, 'runtimeWebP': 13,
        'referenceMasterPngs': 1, 'rejectedAttemptPngs': 1,
        'verifiedAllEntryHashes': True, 'verifiedCRC': True, 'verifiedLocalLinks': links,
        'verifiedLocalGenerationReferences': len(references), 'nestedArchives': 0,
        'externalDependenciesForGallery': 0, 'fullHistoricalAuditInputsBundled': False,
        'entries': entries,
    }
    if args.check and args.report.exists():
        previous = json.loads(args.report.read_text(encoding='utf-8'))
        assert previous['sha256'] == report['sha256'], 'Package report does not match the archive'
    if not args.check:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({'mode': 'check' if args.check else 'build', **{key: value for key, value in report.items() if key != 'entries'},
        'entries': len(entries)}, ensure_ascii=False))


if __name__ == '__main__':
    main()
