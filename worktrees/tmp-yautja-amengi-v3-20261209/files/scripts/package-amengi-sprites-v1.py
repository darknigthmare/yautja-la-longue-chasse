#!/usr/bin/env python3
"""Package twenty exact masters, current documents and lightweight V2/V3 galleries.

The additional V2/V3 source PNGs remain in their separate art archives. Gallery
adaptations exist only in the ZIP; no source image, source gallery or PDF is edited.
"""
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
OUT = ROOT / 'docs/campagne/amengi/AMENGI_20_SPRITES.zip'
BASE = 'https://github.com/darknigthmare/yautja-la-longue-chasse/blob/feature/badlands-amengi-production-v3-20261209/'
OLD_BASE = 'https://github.com/darknigthmare/yautja-la-longue-chasse/blob/feature/badlands-amengi-campaigns-20261209/'
DOCS = 'docs/campagne/amengi/'
V2 = 'public/game/amengi-v1/production-v2/'
V3 = 'public/game/amengi-v1/production-v3/'
P2 = 'art-source/amengi/20261209/production-v2/'
P3 = 'art-source/amengi/20261209/production-v3/'
TIMESTAMP = (2026, 12, 9, 12, 0, 0)


def digest(content):
    return hashlib.sha256(content).hexdigest()


def json_file(path):
    return json.loads(path.read_text(encoding='utf-8'))


class HtmlLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag in {'a', 'img', 'script', 'link', 'source'}:
            self.links.extend(value for key, value in attrs if key in {'href', 'src'} and value)


def local_links(name, text):
    if name.endswith('.html'):
        parser = HtmlLinks()
        parser.feed(text)
        hrefs = parser.links
    elif name.endswith('.md'):
        hrefs = re.findall(r'\[[^\]]+\]\(([^\s]+)\)', text)
    else:
        return []
    result = []
    for href in hrefs:
        parsed = urlsplit(href)
        if parsed.scheme or parsed.netloc or not parsed.path:
            continue
        target = posixpath.normpath(posixpath.join(posixpath.dirname(name), unquote(parsed.path)))
        assert not target.startswith('../') and not target.startswith('/'), (name, href, 'Escaping archive link')
        result.append((href, target))
    return result


def adapt_v2_gallery(text):
    old = "<div class=\"downloads\"><a href=\"'+(isMaster?'../'+a.id+'.png':'./'+a.id+'.png')+'\" download>PNG source</a>'"
    new = "<div class=\"downloads\">'+(isMaster?'<a href=\"../PNG/'+a.id+'.png\" download>PNG source</a>':'<span>PNG source dans le complément V2 distinct</span>')"
    assert old in text, 'V2 gallery download contract changed'
    text = text.replace(old, new).replace("isMaster?'../'+a.id+'.png'", "isMaster?'../PNG/'+a.id+'.png'")
    text = re.sub(r'<a data-online-only[^>]+>.*?</a>', '', text)
    text = text.replace('PNG sources exacts, exports WebP reproductibles à dimensions conservées.',
        'Vingt PNG maîtres conservés dans le pack principal ; onze exports WebP dans cette galerie. Les onze PNG supplémentaires sont dans le complément V2 distinct.')
    return text.replace('<div class="links">', '<div class="links"><a href="../GALERIE_AMENGI.html">Retour aux vingt Amengi</a>')


def adapt_v3_gallery(text):
    downloads = "for(const [title,src]of[['PNG source',asset.png.src],['WebP du jeu',asset.runtime.src]])"
    assert text.count(downloads) == 1, 'V3 gallery download contract changed'
    assert text.count('../AME-P01.png') == 2, 'V3 master dependency contract changed'
    text = text.replace(downloads, "for(const [title,src]of[['WebP du jeu',asset.runtime.src]])")
    text = text.replace('../AME-P01.png', '../PNG/AME-P01.png')
    text = text.replace('<strong>13</strong>PNG sources préservés', '<strong>13</strong>WebP inclus dans ce pack')
    text = text.replace(
        '<div class="links"><a href="manifest.json">',
        '<div class="links"><a href="../GALERIE_AMENGI.html">Retour aux vingt Amengi</a><a href="../PRODUCTION_V3.md">Note de production V3</a><a href="manifest.json">', 1)
    text = text.replace(
        'Lecture entièrement locale : images WebP, sources PNG et manifeste dans ce dossier. Le master est conservé dans le dossier parent.',
        'Lecture entièrement locale : treize images WebP et manifeste dans ce dossier, master P01 dans le dossier PNG du pack. Les treize PNG V3 natifs et les sources de reproduction sont livrés dans le complément V3 distinct.')
    text = text.replace(
        '<h2>Calibration et provenance</h2>',
        '<p class="notice">Cette galerie légère charge les treize WebP exacts. Les treize PNG V3 ne sont pas inclus dans le pack principal ; leurs empreintes restent consultables ci-dessous.</p><h2>Calibration et provenance</h2>')
    return text


def prepare():
    receipt = ROOT / 'art-source/amengi/20261209/generation.json'
    data = json_file(receipt)
    v2, v3 = json_file(ROOT / V2 / 'manifest.json'), json_file(ROOT / V3 / 'manifest.json')
    assert len(data['assets']) == 20
    assert len(v2['assets']) == 11 and v2['summary']['combatKeyPoses'] == 8 and v2['summary']['props'] == 3
    assert len(v3['assets']) == 13 and v3['summary']['walkFrames'] == 8 and v3['summary']['assemblyProps'] == 5
    files, masters, runtimes = [], {}, {}
    for asset in data['assets']:
        path = ROOT / asset['master']
        name = 'PNG/' + path.name
        assert digest(path.read_bytes()) == asset['sha256'], asset['id'] + ' master changed'
        masters[name] = asset['sha256']
        files.extend([(path, name), (ROOT / asset['prompt'], 'prompts/' + Path(asset['prompt']).name)])
    documents = ['BIBLE_AMENGI.md', 'BIBLE_AMENGI.pdf', 'campaigns.json',
        'REVUE_APPARENCES_20261209.md', 'INTEGRATION_NATIVE_V2.md', 'PRODUCTION_V3.md']
    files.extend([
        (receipt, 'generation.json'),
        (ROOT / 'art-source/amengi/20261209/technical-audit.json', 'technical-audit.json'),
        (ROOT / DOCS / 'ART_PRODUCTION.md', 'LIRE_AVANT_INTEGRATION.md'),
        (ROOT / 'art-source/amengi/20261209/appearance-references.json', 'appearance-references.json'),
    ])
    files.extend((ROOT / DOCS / name, name) for name in documents)
    for public, manifest, archive_directory in [(V2, v2, 'production-v2/'), (V3, v3, 'production-v3/')]:
        files.append((ROOT / public / 'manifest.json', archive_directory + 'manifest.json'))
        for asset in manifest['assets']:
            path = ROOT / asset['runtime']['path']
            name = archive_directory + path.name
            assert digest(path.read_bytes()) == asset['runtime']['sha256'], asset['id'] + ' WebP changed'
            runtimes[name] = asset['runtime']['sha256']
            files.append((path, name))
    for name in ['manifest.json', 'calibration.json', 'qa-gallery.json']:
        files.append((ROOT / P2 / name, P2 + name))
    for name in ['calibration.json', 'generation-plan.json', 'export-report.json', 'immutable-inputs.json', 'README.md']:
        files.append((ROOT / P3 / name, P3 + name))
    for provenance in [P2, P3]:
        for directory in ['prompts', 'receipts']:
            files.extend((path, provenance + directory + '/' + path.name)
                for path in sorted((ROOT / provenance / directory).iterdir()) if path.is_file())
    # JSON receipts are small. V3 PNG review captures and rejected source PNGs stay
    # with the complete supplement; no additional PNG is embedded in this pack.
    files.extend((path, P3 + 'review/' + path.name) for path in sorted((ROOT / P3 / 'review').glob('*.json')))
    files.sort(key=lambda item: item[1])
    assert len({name for _, name in files}) == len(files), 'Duplicate archive entry'
    for path, _ in files:
        assert path.is_file(), 'Required offline dependency is missing: ' + str(path)
    mapping = {path.relative_to(ROOT).as_posix(): name for path, name in files}
    mapping.update({
        'public/game/amengi-v1/index.html': 'GALERIE_AMENGI.html',
        V2 + 'index.html': 'production-v2/index.html',
        V3 + 'index.html': 'production-v3/index.html',
    })

    def markdown_links(text, source, destination):
        def replace(match):
            parsed = urlsplit(match[2])
            if parsed.scheme or parsed.netloc or not parsed.path:
                return match[0]
            target_source = posixpath.normpath(posixpath.join(posixpath.dirname(source), unquote(parsed.path)))
            suffix = ('?' + parsed.query if parsed.query else '') + ('#' + parsed.fragment if parsed.fragment else '')
            target = posixpath.relpath(mapping[target_source], posixpath.dirname(destination) or '.') if target_source in mapping else BASE + target_source
            return '[' + match[1] + '](' + target + suffix + ')'
        return re.sub(r'\[([^\]]+)\]\(([^\s]+)\)', replace, text)

    def archive_links(text):
        for source, destination in sorted(mapping.items(), key=lambda item: len(item[0]), reverse=True):
            for prefix in [BASE, OLD_BASE]:
                text = text.replace(prefix + source, './' + destination)
            text = text.replace('../../../' + source, './' + destination)
        return text

    gallery = (ROOT / 'public/game/amengi-v1/index.html').read_text(encoding='utf-8')
    assert gallery.count('"originalUrl":"./AME-') == 20
    assert './production-v3/index.html' in gallery, 'Rebuild the V3 main guide before packaging'
    gallery = archive_links(gallery.replace('"originalUrl":"./AME-', '"originalUrl":"./PNG/AME-').replace('data-package="false"', 'data-package="true"'))
    extras = {
        'GALERIE_AMENGI.html': gallery.encode(),
        'production-v2/index.html': adapt_v2_gallery((ROOT / V2 / 'index.html').read_text(encoding='utf-8')).encode(),
        'production-v3/index.html': adapt_v3_gallery((ROOT / V3 / 'index.html').read_text(encoding='utf-8')).encode(),
    }

    def content(path, name):
        if path.suffix == '.md':
            return markdown_links(path.read_text(encoding='utf-8'), path.relative_to(ROOT).as_posix(), name).encode()
        return path.read_bytes()

    return files, extras, content, masters, runtimes


def verify(archive_path, files, extras, content, masters, runtimes):
    expected = {name for _, name in files} | set(extras)
    hashes, links = [], []
    with ZipFile(archive_path) as archive:
        assert len(archive.namelist()) == len(set(archive.namelist())), 'Duplicate ZIP member'
        assert set(archive.namelist()) == expected, 'Unexpected or missing ZIP member'
        assert archive.testzip() is None, 'Corrupt archive member'
        for path, name in files:
            payload = archive.read(name)
            assert digest(payload) == digest(content(path, name)), 'Archive entry changed: ' + name
            hashes.append({'path': name, 'bytes': len(payload), 'sha256': digest(payload)})
        for name, payload in extras.items():
            assert archive.read(name) == payload, 'Adapted gallery changed: ' + name
            hashes.append({'path': name, 'bytes': len(payload), 'sha256': digest(payload)})
        for name, expected_hash in {**masters, **runtimes}.items():
            assert digest(archive.read(name)) == expected_hash, 'Image modified in archive: ' + name
        assert len([name for name in expected if name.endswith('.png')]) == 20, 'Only the twenty master PNGs belong in the principal pack'
        assert not any(name.lower().endswith('.zip') for name in expected), 'Nested archive'
        for name in expected:
            assert not name.startswith('/') and '..' not in name.split('/'), 'Unsafe member name'
            if name.endswith(('.html', '.md')):
                for href, target in local_links(name, archive.read(name).decode()):
                    assert target in expected, 'Missing offline link: ' + name + ' -> ' + href
                    links.append({'from': name, 'href': href, 'target': target})
        for asset in json.loads(archive.read('production-v3/manifest.json'))['assets']:
            assert 'production-v3/' + Path(asset['runtime']['path']).name in expected
        assert 'PNG/AME-P01.png' in expected
        v3_html = archive.read('production-v3/index.html').decode()
        assert "load('../PNG/AME-P01.png')" in v3_html
        assert "[['PNG source',asset.png.src]" not in v3_html
    assert archive_path.stat().st_size < 100_000_000, 'Main archive exceeds the bounded publication transport size'
    return hashes, links


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=OUT)
    parser.add_argument('--plan', action='store_true', help='Validate inputs and list members without writing an archive')
    parser.add_argument('--check', action='store_true', help='Verify an existing archive without modifying it')
    args = parser.parse_args()
    files, extras, content, masters, runtimes = prepare()
    if args.plan:
        names = {name for _, name in files} | set(extras)
        link_count = 0
        texts = [(name, content(path, name).decode()) for path, name in files if name.endswith(('.md', '.html'))]
        texts.extend((name, payload.decode()) for name, payload in extras.items())
        for name, text in texts:
            for href, target in local_links(name, text):
                assert target in names, 'Missing offline link in plan: ' + name + ' -> ' + href
                link_count += 1
        print(json.dumps({'mode': 'plan', 'output': str(args.output), 'entries': len(files) + len(extras),
            'exactMasters': len(masters), 'v2WebP': 11, 'v3WebP': 13, 'v3SourcePngsIncluded': False,
            'verifiedLocalLinks': link_count,
            'sourceBytesUpperBound': sum(path.stat().st_size for path, _ in files) + sum(map(len, extras.values()))}, ensure_ascii=False))
        return
    output = args.output.resolve()
    if not args.check:
        output.parent.mkdir(parents=True, exist_ok=True)
        upper_bound = sum(path.stat().st_size for path, _ in files) + sum(map(len, extras.values()))
        assert shutil.disk_usage(output.parent).free > upper_bound + 16 * 1024 * 1024, 'Insufficient space for one bounded temporary archive'
        temporary = output.with_suffix(output.suffix + '.tmp')
        assert not temporary.exists(), 'Refusing to overwrite an existing packaging temporary file'
        try:
            with ZipFile(temporary, 'w', compression=ZIP_DEFLATED, compresslevel=6) as archive:
                payloads = [(name, path) for path, name in files] + [(name, None) for name in extras]
                for name, path in sorted(payloads):
                    info = ZipInfo(name, date_time=TIMESTAMP)
                    info.create_system = 3
                    info.compress_type = ZIP_DEFLATED
                    info.external_attr = 0o644 << 16
                    archive.writestr(info, content(path, name) if path else extras[name], compress_type=ZIP_DEFLATED, compresslevel=6)
            hashes, links = verify(temporary, files, extras, content, masters, runtimes)
            temporary.replace(output)
        except BaseException:
            temporary.unlink(missing_ok=True)
            raise
    else:
        hashes, links = verify(output, files, extras, content, masters, runtimes)
    print(json.dumps({'mode': 'check' if args.check else 'build', 'path': str(output), 'bytes': output.stat().st_size,
        'entries': len(hashes), 'exactMasters': 20, 'supplementalWebP': 24, 'v2WebP': 11, 'v3WebP': 13,
        'supplementalSourcePngsIncluded': False, 'nestedArchives': 0, 'verifiedAllEntryHashes': True,
        'verifiedLocalLinks': len(links), 'sha256': digest(output.read_bytes())}, ensure_ascii=False))


if __name__ == '__main__':
    main()
