#!/usr/bin/env python3
"""Build geographic and alphabetical pages for SPEE. GeoNames CC BY 4.0.

Pass four files from https://download.geonames.org/export/dump/
(cities500.zip, alternateNamesV2.zip, countryInfo.txt, admin1CodesASCII.txt).
Snapshots and
hashes are recorded in the manifest. No network or third party packages.
"""
from argparse import ArgumentParser
from collections import defaultdict, Counter
from hashlib import sha256
from pathlib import Path
from struct import pack
from unicodedata import normalize, category
from zipfile import ZipFile
import json
import zlib

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/game/spee/relief'
ATLAS = ROOT / 'app/game/spee/data/gazetteer.json'
DUMP = 'https://download.geonames.org/export/dump/'
CREDIT = ('GeoNames · CC BY 4.0 · https://www.geonames.org/ · https://creativecommons.org/licenses/by/4.0/ · '
          'Sélection, noms français et locaux, classement et indexation pour SPEE. Points indicatifs sans limites administratives.')
DIGRAPHS = str.maketrans({'œ':'oe', 'æ':'ae', 'ß':'ss', 'ø':'o', 'ł':'l', 'đ':'d', 'ð':'d', 'ı':'i', 'þ':'th', 'ŋ':'n'})


def key(label):
    letters = normalize('NFKD', label.lower().translate(DIGRAPHS))
    return ''.join(c for c in letters if category(c)[0] in 'NL')


def utf16(text):
    return text.encode('utf-16-be')


def plain(name):
    return normalize('NFC', ''.join(c for c in name if category(c)[0] != 'C')).strip()[:100]


def digest(p):
    h = sha256()
    with p.open('rb') as f:
        for b in iter(lambda: f.read(1024*1024), b''):
            h.update(b)
    return h.hexdigest()


def source(path, name):
    return dict(url=DUMP+name, sha256=digest(path))


def main(cities, variants, countries, regions):
    languages = {}
    for line in countries.read_text('utf-8').splitlines():
        if line.startswith('#') or not line:
            continue
        r = line.split('\t')
        languages[r[0]] = r[15].split(',')[0].split('-')[0]
    admin=[['','']]
    divisions={}
    for line in regions.read_text('utf-8').splitlines():
        code,name,*_ = line.split('\t')
        divisions[code]=len(admin)
        admin.append([code.split('.')[1],plain(name)])
    zones = {'':0}
    names = {}
    with ZipFile(cities) as z, z.open('cities500.txt') as f:
        date = '%04d-%02d-%02d' % z.getinfo('cities500.txt').date_time[:3]
        for line in f:
            r = line.decode('utf-8').rstrip('\r\n').split('\t')
            if r[7] in {'PPLH','PPLCH','PPLQ','PPLW'} or len(r[8])!=2:
                continue
            main_name,ascii_name = plain(r[1]),plain(r[2])
            if not key(main_name):
                continue
            y,x = [round(float(c)*1e5) for c in r[4:6]]
            if x==18000000:
                x=-18000000
            zone = zones.setdefault(r[17],len(zones))
            kind = 1 if r[7]=='PPLC' else 2 if r[7]=='PPLX' else 3 if r[7].startswith('PPLA') else 0
            region=divisions.get(r[8]+'.'+r[10],0)
            names[r[0].encode()] = (int(r[0]),y,x,int(r[14] or 0),r[8],kind,zone,region,main_name,ascii_name,languages.get(r[8]))
    translations = {}
    with ZipFile(variants) as z, z.open('alternateNamesV2.txt') as f:
        for line in f:
            _,identity,rest = line.rstrip(b'\r\n').split(b'\t',2)
            place = names.get(identity)
            if not place:
                continue
            fields = rest.split(b'\t')
            language = fields[0].decode('utf-8')
            if not language or language not in {'fr',place[-1]} or fields[4] or fields[5] or fields[7]:
                continue
            name = plain(fields[1].decode('utf-8'))
            if not name or not key(name):
                continue
            # Prefer official, current full names to abbreviations.
            weight=(fields[2]==b'1',not fields[3],len(name)>2)
            identity=(place[0],language)
            if identity not in translations or translations[identity][0]<weight:
                translations[identity]=(weight,name)

    areas = defaultdict(list)
    words = []
    stats = Counter()
    for identity,y,x,pop,country,kind,zone,region,global_name,latin,language in names.values():
        native=translations.get((identity,language),(None,global_name))[1]
        french=translations.get((identity,'fr'),(None,global_name))[1]
        local=native if native!=french else global_name if global_name!=french else ''
        record=pack('<IiiI2sBBHH',identity,y,x,pop,country.encode(),kind,0,zone,region)
        label=(french+'\t'+local).encode('utf-8')
        page=min(17,(y+9000000)//1000000)*30+(x+18000000)//1200000
        areas[page].append((y,x,record,label))
        for term in sorted({key(n) for n in [global_name,latin,french,native]}-{''}):
            words.append((term,identity,record,term.encode('utf-8')+b'\t'+label))
        stats['places']+=1
        stats['districts']+=kind==2
        stats['french']+=french!=global_name
        stats['local']+=bool(local)
    stats['countries']=len({d[4] for d in names.values()})
    stats['words']=len(words)
    def write(records, file, search):
        header=bytearray(b'G21'+bytes([int(search)])+pack('<I',len(records)))
        body=bytearray()
        for _,_,record,text in records:
            header+=record+pack('<I',len(body))
            body+=text
        data=header+body
        encoded=zlib.compress(data,8)
        (OUT/file).write_bytes(encoded)
        stats['bytes']+=len(encoded)
        return dict(file='relief/'+file,size=len(encoded),raw=len(data),count=len(records),sha256=sha256(encoded).hexdigest())
    geo={}
    for page,records in sorted(areas.items()):
        geo[page]=write(sorted(records),f'localites-{page:03d}.bin',False)
    lex=[]
    words.sort(key=lambda r:(utf16(r[0]),r[1]))
    for off in range(0,len(words),7200):
        group=words[off:off+7200]
        meta=write(group,f'recherche-{len(lex):03d}.bin',True)
        lex.append(dict(**meta,first=group[0][0],last=group[-1][0]))
    result=dict(format=2,admin=admin,date=date,credit=CREDIT,zones=list(zones),stats=stats,geo=geo,lex=lex,
      sources=[source(cities,'cities500.zip'),source(variants,'alternateNamesV2.zip'),source(countries,'countryInfo.txt'),source(regions,'admin1CodesASCII.txt')])
    ATLAS.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
    print(date,dict(stats),len(geo),'secteurs',len(lex),'index',len(zones)-1,'fuseaux')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    for name in ['cities','variants','countries','regions']:
        parser.add_argument(name, type=Path)
    main(**vars(parser.parse_args()))
