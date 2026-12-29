"""Repères naturels mondiaux, à partir de trois extraits publics de GeoNames.

python3 scripts/spee-natural.py allCountries.zip alternateNamesV2.zip admin1CodesASCII.txt
Le format G21 est partagé avec le répertoire des villes. Aucun accès réseau.
"""
from argparse import ArgumentParser
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
from struct import pack
from zipfile import ZipFile
import json
import re
import runpy
import zlib

common = runpy.run_path(str(Path(__file__).with_name('spee-world-names.py')))
key, plain, source, utf16 = (common[k] for k in ('key', 'plain', 'source', 'utf16'))
OUT, CITIES = common['OUT'], common['ATLAS']
TYPES = {
    'MT':'Montagne', 'PK':'Sommet', 'PKS':'Sommets', 'MTS':'Massif',
    'VLC':'Volcan', 'PASS':'Col', 'GLCR':'Glacier', 'CNYN':'Canyon', 'CAVE':'Grotte',
    'DPR':'Dépression', 'PLAT':'Plateau', 'DSRT':'Désert', 'CAPE':'Cap',
    'LK':'Lac', 'FLLS':'Chute d’eau', 'ISL':'Île', 'ATOL':'Atoll',
    'RF':'Récif', 'SEA':'Mer', 'OCN':'Océan', 'BAY':'Baie', 'GULF':'Golfe',
    'FJD':'Fjord', 'PEN':'Péninsule', 'FRST':'Forêt', 'RESN':'Réserve naturelle',
    'CRTR':'Cratère', 'CLF':'Falaise', 'BCH':'Plage', 'CONE':'Cône volcanique',
}
# The earliest four G21 tags describe towns. Higher tags are physical
# features. They do not inherit population or settlement reach.
KIND = {name.encode(): i+4 for i, name in enumerate(TYPES)}
PREFIX = re.compile(r'^(?:le |la |les )?(?:mont |mount |mt\.? |pic |lac |lake |isla |île |volcan |volcán |glacier )(?:des |de |du |de la |d’|d\')?',re.I)
CREDIT = ('GeoNames · CC BY 4.0 · https://www.geonames.org/ · https://creativecommons.org/licenses/by/4.0/ · '
          'Sélection, noms locaux et traduits, indexation pour SPEE. Les points indiquent les lieux sans délimiter leur étendue.')


def translations(path):
    names = {}
    with ZipFile(path).open('alternateNamesV2.txt') as stream:
        for line in stream:
            _, ident, lang, rest = line.rstrip(b'\r\n').split(b'\t', 3)
            if lang not in (b'fr', b'en'):
                continue
            fields = rest.split(b'\t')
            if fields[3] or fields[4] or fields[6]:
                continue
            name = plain(fields[0].decode('utf-8'))
            if not key(name):
                continue
            weight = (fields[1] == b'1', not fields[2], len(name) > 2)
            tag = (int(ident), lang)
            if tag not in names or names[tag][0] < weight:
                names[tag] = (weight, name)
    return names


def build(all_countries, variants, regions):
    towns = json.loads(CITIES.read_bytes())
    region_source = source(regions, 'admin1CodesASCII.txt')
    if region_source not in towns['sources']:
        raise ValueError('Utiliser la même révision administrative que spee-world-names.py')
    areas = {s.split('\t',1)[0].encode():i+1 for i,s in enumerate(regions.read_text().splitlines())}
    zones = {z.encode():i for i,z in enumerate(towns['zones'])}
    stats, counts, nations = Counter(), Counter(), set()
    geographic, words = defaultdict(list), []
    names = translations(variants)
    print(len(names), 'noms alternatifs actifs')
    with ZipFile(all_countries) as z, z.open('allCountries.txt') as stream:
        date = '%04d-%02d-%02d' % z.getinfo('allCountries.txt').date_time[:3]
        for line in stream:
            r = line.split(b'\t')
            kind = KIND.get(r[7])
            if not kind or (r[6] not in {b'T',b'H',b'L',b'V'} and r[7]!=b'CAVE'):
                continue
            ident = int(r[0])
            native = plain(r[1].decode())
            if not key(native):
                continue
            display = names.get((ident,b'fr'), (0,native))[1]
            english = names.get((ident,b'en'), (0,''))[1]
            local = native if native != display else ''
            region = areas.get(r[8]+b'.'+r[10], 0)
            zone = zones.get(r[17], 0)
            nation = r[8] if len(r[8])==2 else b'ZZ'
            y,x = [round(float(c)*1e5) for c in r[4:6]]
            if x == 18000000:
                x = -18000000
            # Explicit, indicative spot heights only. Column 16 is another
            # DEM and must never be sold to the pilot as a spot measurement.
            elevation = int(r[15]) if r[15] else None
            value = elevation+32768 if elevation is not None and -11000<=elevation<=9000 else 0
            rank = min(255, len(r[3].split(b',')) if r[3] else 0)
            data = pack('<IiiI2sBBHH',ident,y,x,value,nation,kind,rank,zone,region)
            label = (display+'\t'+local).encode()
            page = min(17,(y+9000000)//1000000)*30+(x+18000000)//1200000
            geographic[page].append((y,x,data,label))
            labels = {native,plain(r[2].decode()),display,english}-{''}
            # Keep alternative spellings for lookup only. The current label
            # remains the preferred live translation, including for exonyms.
            labels.update(n for n in r[3].decode().split(',') if n and len(n)<=100 and '://' not in n)
            labels.update(part.strip() for word in list(labels) if '/' in word for part in word.split('/') if part.strip())
            terms = {key(v) for v in labels}
            for word in labels:
                short = key(PREFIX.sub('',word,count=1))
                if len(short)>=3:
                    terms.add(short)
            for term in sorted(terms-{''}):
                words.append((term,ident,data,term.encode()+b'\t'+label))
            counts[r[7].decode()] += 1
            nations.add(nation)
            stats['places'] += 1
            stats['french'] += bool(local)
            stats['elevations'] += bool(value)
    del names
    stats['words'],stats['countries'] = len(words),len(nations-{b'ZZ'})
    print(dict(stats), dict(counts))
    OUT.mkdir(exist_ok=True,parents=True)

    def store(records,name,lex):
        header = bytearray(b'G21'+bytes([int(lex)])+pack('<I',len(records)))
        body = bytearray()
        for _,_,record,text in records:
            header += record+pack('<I',len(body))
            body += text
        raw = header+body
        encoded = zlib.compress(raw, 7)
        if zlib.decompress(encoded)!=raw or len(raw)>6*1024**2 or len(encoded)>2*1024**2:
            raise ValueError('Page trop grande ou invalide '+name)
        (OUT/name).write_bytes(encoded)
        stats['bytes'] += len(encoded)
        return dict(file='relief/'+name,size=len(encoded),raw=len(raw),count=len(records),sha256=sha256(encoded).hexdigest())
    geo = {}
    for number, group in sorted(geographic.items()):
        geo[number] = store(sorted(group), f'nature-{number:03d}.bin',False)
    del geographic
    print(len(geo), 'secteurs', max(e['raw'] for e in geo.values()))
    words.sort(key=lambda t:(utf16(t[0]),t[1]))
    lex = []
    for i in range(0,len(words),7200):
        group = words[i:i+7200]
        record = store(group,f'nom-nature-{len(lex):03d}.bin',True)
        lex.append(dict(**record,first=group[0][0],last=group[-1][0]))
    result = dict(format=2,date=date,credit=CREDIT,types=list(TYPES.values()),counts=dict(counts),
                  stats=dict(stats),geo=geo,lex=lex,
                  sources=[source(all_countries,'allCountries.zip'),source(variants,'alternateNamesV2.zip'),region_source])
    CITIES.with_name('naturalNames.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
    print(date,dict(stats),len(lex),'pages de recherche')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    for name in ['all_countries','variants','regions']:
        parser.add_argument(name,type=Path)
    build(**vars(parser.parse_args()))
