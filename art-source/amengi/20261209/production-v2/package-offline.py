from pathlib import Path
import hashlib
import json
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
PUBLIC = ROOT / 'public/game/amengi-v1/production-v2'
ARCHIVE = PUBLIC / 'amengi-production-v2-20261209.zip'
manifest = json.loads((HERE / 'manifest.json').read_text())
files = [PUBLIC / 'index.html', PUBLIC / 'manifest.json']
for asset in manifest['assets']:
    files.extend([ROOT / asset['png']['path'], ROOT / asset['runtime']['path']])
for master in manifest['masters']:
    files.extend([ROOT / master['png']['path'], ROOT / master['runtime']['path']])
files.extend(p for p in HERE.rglob('*') if p.is_file() and p.name != 'package-report.json')
files = sorted(set(files), key=lambda p: p.relative_to(ROOT).as_posix())
entries = []
with zipfile.ZipFile(ARCHIVE, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for file in files:
        data = file.read_bytes()
        name = file.relative_to(ROOT).as_posix()
        info = zipfile.ZipInfo(name, date_time=(2026, 12, 9, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        archive.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
        entries.append({'path': name, 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()})
with zipfile.ZipFile(ARCHIVE) as archive:
    assert archive.testzip() is None
    for entry in entries:
        assert hashlib.sha256(archive.read(entry['path'])).hexdigest() == entry['sha256']
if ARCHIVE.stat().st_size >= 100_000_000:
    raise SystemExit('Complement archive exceeds 100 MB')
report = {'schema': 'yautja.amengi-production-v2.package.v1', 'archive': ARCHIVE.relative_to(ROOT).as_posix(),
          'bytes': ARCHIVE.stat().st_size, 'sha256': hashlib.sha256(ARCHIVE.read_bytes()).hexdigest(),
          'entrypoint': 'public/game/amengi-v1/production-v2/index.html', 'entries': entries,
          'verifiedAllEntryHashes': True, 'nestedArchives': 0, 'externalDependenciesForGallery': 0}
(HERE / 'package-report.json').write_text(json.dumps(report, indent=2, ensure_ascii=False) + '\n')
print(json.dumps({key: value for key, value in report.items() if key != 'entries'}, indent=2))
