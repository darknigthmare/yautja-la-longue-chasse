#!/usr/bin/env python3
"""Package the twenty separate PNG masters and their production records."""
from pathlib import Path
import json
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'docs/campagne/amengi/AMENGI_20_SPRITES.zip'
receipt=ROOT/'art-source/amengi/20261209/generation.json'
data=json.loads(receipt.read_text())
assert len(data['assets'])==20
files=[]
for asset in data['assets']:
    files.append((ROOT/asset['master'],'PNG/'+Path(asset['master']).name))
    files.append((ROOT/asset['prompt'],'prompts/'+Path(asset['prompt']).name))
files += [(receipt,'generation.json'),(ROOT/'art-source/amengi/20261209/technical-audit.json','technical-audit.json'),
          (ROOT/'docs/campagne/amengi/ART_PRODUCTION.md','LIRE_AVANT_INTEGRATION.md'),
          (ROOT/'docs/campagne/amengi/REVUE_APPARENCES_20261209.md','REVUE_APPARENCES_20261209.md'),
          (ROOT/'art-source/amengi/20261209/appearance-references.json','appearance-references.json'),
          (ROOT/'docs/campagne/amengi/campaigns.json','campaigns.json'),
          (ROOT/'docs/campagne/amengi/BIBLE_AMENGI.md','BIBLE_AMENGI.md'),
          (ROOT/'docs/campagne/amengi/BIBLE_AMENGI.pdf','BIBLE_AMENGI.pdf')]
with ZipFile(OUT,'w',compression=ZIP_DEFLATED,compresslevel=6) as z:
    for path,name in files:
        info=ZipInfo(name,date_time=(2026,12,9,12,0,0));info.compress_type=ZIP_DEFLATED;info.external_attr=0o644<<16
        z.writestr(info,path.read_bytes())
    gallery=(ROOT/'public/game/amengi-v1/index.html').read_text()
    assert gallery.count('"originalUrl":"./AME-')==20
    gallery=gallery.replace('"originalUrl":"./AME-','"originalUrl":"./PNG/AME-').replace('data-package="false"','data-package="true"')
    base='https://github.com/darknigthmare/yautja-la-longue-chasse/blob/feature/badlands-amengi-campaigns-20261209/docs/campagne/amengi/'
    for name in ['BIBLE_AMENGI.pdf','BIBLE_AMENGI.md','campaigns.json','REVUE_APPARENCES_20261209.md']:gallery=gallery.replace(base+name,'./'+name)
    info=ZipInfo('GALERIE_AMENGI.html',date_time=(2026,12,9,12,0,0));info.compress_type=ZIP_DEFLATED;info.external_attr=0o644<<16
    z.writestr(info,gallery.encode())
print(str(OUT)+' ('+str(OUT.stat().st_size)+' bytes, '+str(len(files)+1)+' entries)')
