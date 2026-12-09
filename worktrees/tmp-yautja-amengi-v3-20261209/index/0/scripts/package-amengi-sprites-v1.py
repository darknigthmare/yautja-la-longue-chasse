#!/usr/bin/env python3
"""Package the twenty exact masters, current documentation and offline V2 previews.

The eleven additional source PNGs remain in their separate art archive. This
package contains their exact WebP exports, provenance and an adapted local
gallery; no source pixel or original gallery file is modified.
"""
from pathlib import Path
import hashlib
import json
import posixpath
import re
from urllib.parse import urlsplit
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'docs/campagne/amengi/AMENGI_20_SPRITES.zip'
BASE='https://github.com/darknigthmare/yautja-la-longue-chasse/blob/feature/badlands-amengi-campaigns-20261209/'
DOCS='docs/campagne/amengi/'
PRODUCTION='public/game/amengi-v1/production-v2/'
PROVENANCE='art-source/amengi/20261209/production-v2/'
receipt=ROOT/'art-source/amengi/20261209/generation.json'
data=json.loads(receipt.read_text())
supplement=json.loads((ROOT/PRODUCTION/'manifest.json').read_text())
assert len(data['assets'])==20
assert len(supplement['assets'])==11 and supplement['summary']['combatKeyPoses']==8 and supplement['summary']['props']==3
files=[]
masters={}
for asset in data['assets']:
    master=ROOT/asset['master']
    name='PNG/'+master.name
    masters[name]=hashlib.sha256(master.read_bytes()).hexdigest()
    files.append((master,name))
    files.append((ROOT/asset['prompt'],'prompts/'+Path(asset['prompt']).name))
documents=['BIBLE_AMENGI.md','BIBLE_AMENGI.pdf','campaigns.json',
           'REVUE_APPARENCES_20261209.md','INTEGRATION_NATIVE_V2.md']
files += [(receipt,'generation.json'),(ROOT/'art-source/amengi/20261209/technical-audit.json','technical-audit.json'),
          (ROOT/DOCS/'ART_PRODUCTION.md','LIRE_AVANT_INTEGRATION.md'),
          (ROOT/'art-source/amengi/20261209/appearance-references.json','appearance-references.json')]
files += [(ROOT/DOCS/name,name) for name in documents]
files.append((ROOT/PRODUCTION/'manifest.json','production-v2/manifest.json'))
for asset in supplement['assets']:
    runtime=ROOT/asset['runtime']['path']
    assert hashlib.sha256(runtime.read_bytes()).hexdigest()==asset['runtime']['sha256'],asset['id']+' WebP changed'
    files.append((runtime,'production-v2/'+runtime.name))
# Keep exact small provenance records; rejected attempts and supplemental source
# PNGs belong to the separate art archive. Never nest that archive here.
for source in ['manifest.json','calibration.json','qa-gallery.json']:
    files.append((ROOT/PROVENANCE/source,PROVENANCE+source))
for directory in ['prompts','receipts']:
    files.extend((path,PROVENANCE+directory+'/'+path.name) for path in sorted((ROOT/PROVENANCE/directory).iterdir()) if path.is_file())
assert len({name for _,name in files})==len(files),'Duplicate archive entry'
for path,_ in files:
    assert path.is_file(),'Required offline dependency is missing: '+str(path)
archive_paths={path.relative_to(ROOT).as_posix():name for path,name in files}
archive_paths['public/game/amengi-v1/index.html']='GALERIE_AMENGI.html'
archive_paths[PRODUCTION+'index.html']='production-v2/index.html'

def markdown_links(text):
    def replace(match):
        href=match[2]
        parsed=urlsplit(href)
        if parsed.scheme or parsed.netloc or not parsed.path:
            return match[0]
        source=posixpath.normpath(DOCS+parsed.path)
        suffix=('#'+parsed.fragment) if parsed.fragment else ''
        target=('./'+archive_paths[source]) if source in archive_paths else BASE+source
        return '['+match[1]+']('+target+suffix+')'
    return re.sub(r'\[([^\]]+)\]\(([^\s]+)\)',replace,text)

def archive_links(text):
    for name in documents:
        text=text.replace(BASE+DOCS+name,'./'+name)
    text=text.replace(BASE+PRODUCTION+'index.html','./production-v2/index.html')
    text=text.replace('../../../'+PRODUCTION+'index.html','./production-v2/index.html')
    text=text.replace('../../../'+PROVENANCE,'./'+PROVENANCE)
    return text

gallery=(ROOT/'public/game/amengi-v1/index.html').read_text()
assert gallery.count('"originalUrl":"./AME-')==20
gallery=archive_links(gallery.replace('"originalUrl":"./AME-','"originalUrl":"./PNG/AME-').replace('data-package="false"','data-package="true"'))
supplement_gallery=(ROOT/PRODUCTION/'index.html').read_text()
old_download="<div class=\"downloads\"><a href=\"'+(isMaster?'../'+a.id+'.png':'./'+a.id+'.png')+'\" download>PNG source</a>'"
new_download="<div class=\"downloads\">'+(isMaster?'<a href=\"../PNG/'+a.id+'.png\" download>PNG source</a>':'<span>PNG source dans le complément V2 distinct</span>')"
assert old_download in supplement_gallery,'Supplemental gallery download contract changed'
supplement_gallery=supplement_gallery.replace(old_download,new_download)
supplement_gallery=supplement_gallery.replace("isMaster?'../'+a.id+'.png'","isMaster?'../PNG/'+a.id+'.png'")
supplement_gallery=re.sub(r'<a data-online-only[^>]+>.*?</a>','',supplement_gallery)
supplement_gallery=supplement_gallery.replace('PNG sources exacts, exports WebP reproductibles à dimensions conservées.',
    'Vingt PNG maîtres conservés dans le pack principal ; onze exports WebP dans cette galerie. Les onze PNG supplémentaires sont dans le complément V2 distinct.')
supplement_gallery=supplement_gallery.replace('<div class="links">','<div class="links"><a href="../GALERIE_AMENGI.html">Retour aux vingt Amengi</a>')

def write(z,name,content):
    info=ZipInfo(name,date_time=(2026,12,9,12,0,0))
    info.compress_type=ZIP_DEFLATED
    info.external_attr=0o644<<16
    z.writestr(info,content)

temporary=OUT.with_suffix('.zip.tmp')
with ZipFile(temporary,'w',compression=ZIP_DEFLATED,compresslevel=6) as z:
    for path,name in files:
        content=markdown_links(path.read_text()).encode() if path.suffix=='.md' else path.read_bytes()
        write(z,name,content)
    write(z,'GALERIE_AMENGI.html',gallery.encode())
    write(z,'production-v2/index.html',supplement_gallery.encode())
with ZipFile(temporary) as z:
    assert z.testzip() is None,'Corrupt archive member'
    for name,expected in masters.items():
        assert hashlib.sha256(z.read(name)).hexdigest()==expected,'Master modified in archive: '+name
    assert len([name for name in z.namelist() if name.startswith('PNG/') and name.endswith('.png')])==20
    assert not any(name.endswith('.zip') for name in z.namelist()),'Nested art archive'
assert temporary.stat().st_size<100_000_000,'Main archive exceeds the bounded publication transport size'
temporary.replace(OUT)
print(json.dumps({'path':str(OUT),'bytes':OUT.stat().st_size,'entries':len(files)+2,
                  'exactMasters':20,'supplementalWebP':11,'supplementalSourcePngsIncluded':False,
                  'sha256':hashlib.sha256(OUT.read_bytes()).hexdigest()},ensure_ascii=False))
