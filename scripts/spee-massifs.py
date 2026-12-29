#!/usr/bin/env python3
"""Découpage des DSM Copernicus GLO-30 et GLO-90, en blocs, pour SPEE.

Avec NumPy et curl
    /usr/bin/python3 scripts/spee-massifs.py allCountries.zip --cache /tmp/spee-cop30
    /usr/bin/python3 scripts/spee-massifs.py allCountries.zip --plus cibles.csv
CSV supplémentaire en UTF-8 avec les colonnes id,name,lat,lon.
La préparation lit uniquement l'en-tête et les blocs utiles des GeoTIFF.
"""
from argparse import ArgumentParser
from concurrent.futures import ThreadPoolExecutor, as_completed
from functools import lru_cache
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile
import csv
import json
import math
import os
import re
import struct
import subprocess
import threading
import zlib

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/game/spee/relief'
DATA = ROOT / 'app/game/spee/data'
HOST = 'https://copernicus-dem-30m.s3.amazonaws.com/'
FALLBACK = 'https://copernicus-dem-90m.s3.amazonaws.com/'
CREDIT = ('produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH '
          '2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved')
NOTICE = ('The organisations in charge of the Copernicus programme by law or by delegation do not '
          'incur any liability for any use of the Copernicus WorldDEM-30')
LICENSE = 'https://dataspace.copernicus.eu/sites/default/files/media/files/2025-06/copernicus_contributing_mission_data_access_v2_cop_dem_licenses.pdf'
# Other summits include the highest point of each continent, volcanoes and
# mountains around the world. The primary key is a GeoNames id, never a mesh.
PICKS = {
  3866949, 5868589, 157452, 563532, 1642658, 6630324, 2161031, 2192136,
  3181986, 2659729, 2993964, 2660209, 2970031, 3021215, 2641744, 734890,
  2524810, 3164481, 2510569, 1864094, 325164, 1639433, 191421, 5850911,
  5850299, 3521275, 5807840, 5334090, 3834109, 3855542, 8594269,
}
WIDTH = 481  # 240 posts on either side of the centre
CACHE = None
lock = threading.Lock()
blobs = {}


def digest(raw):
    return sha256(raw).hexdigest()


def name_for(south, west, m):
    spacing='10_' if m==3600 else '30_'
    return ('Copernicus_DSM_COG_'+spacing+('N' if south>=0 else 'S')+f'{abs(south):02d}_00_'
            +('E' if west>=0 else 'W')+f'{abs(west):03d}_00_DEM')


def fetch(name, start, size, missing=False):
    """The cache holds only compact range responses. Reject ignored Range."""
    url = (HOST if '_COG_10_' in name else FALLBACK)+name+'/'+name+'.tif'
    key = f'{name}_{start}_{size}'
    path = CACHE / key
    if not path.exists():
        temp = CACHE / f'{key}.{os.getpid()}.{threading.get_ident()}.part'
        proc = subprocess.run(['curl','-sS','--max-time','95','--connect-timeout','20',
                               '--retry','3','--max-filesize',str(size),
                               '--range',f'{start}-{start+size-1}','--output',str(temp),
                               '--write-out','%{http_code}',url],capture_output=True,check=False,text=True)
        if proc.stdout=='404' and missing:
            temp.unlink(missing_ok=True)
            return
        if proc.returncode or proc.stdout!='206' or temp.stat().st_size!=size:
            temp.unlink(missing_ok=True)
            raise RuntimeError(f'{key} HTTP {proc.stdout}, {proc.stderr[:110]}')
        temp.replace(path)
    raw = path.read_bytes()
    if len(raw)!=size:
        raise ValueError(f'Taille incorrecte {path}')
    with lock:
        blobs[key]=dict(name=name,start=start,size=size,sha256=digest(raw))
    return raw


@lru_cache(maxsize=240)
def header(south,west,m):
    name=name_for(south,west,m)
    src=fetch(name,0,4096,True)
    if src is None:
        return
    if src[:4]!=b'II*\0':
        raise ValueError('TIFF classique little-endian attendu')
    index, = struct.unpack_from('<I',src,4)
    count, = struct.unpack_from('<H',src,index)
    tags={}
    for i in range(count):
        pos=index+2+12*i
        tag,kind,length,pointer=struct.unpack_from('<HHII',src,pos)
        if kind not in [3,4,12]:
            continue
        token={3:'H',4:'I',12:'d'}[kind]
        at=pos+8 if length*struct.calcsize(token)<=4 else pointer
        tags[tag]=struct.unpack_from('<'+token*length,src,at)
    width=tags[256][0]
    tile=tags[322][0]
    expected={257:m,258:32,259:8,277:1,317:3,323:tile,339:3}
    if tile not in (1024,2048) or width*3600//m not in {3600,2400,1800,1200,720,360} or any(tags[t][0]!=v for t,v in expected.items()):
        raise ValueError(f'Géométrie ou prédicteur inattendu {name}')
    if not np.allclose(tags[33550],(1/width,1/m,0),atol=1.e-14,rtol=0) or not np.allclose(
        tags[33922],(0,0,0,west,south+1,0),atol=5.e-14,rtol=0):
        raise ValueError(f'Origine de grille incorrecte {name}')
    offsets,sizes=tags[324],tags[325]
    if len(offsets)!=math.ceil(m/tile)*math.ceil(width/tile) or len(sizes)!=len(offsets):
        raise ValueError(f'Nombre de blocs incorrect {name}')
    return name,width,offsets,sizes,tile


def restore(raw,tile=1024):
    """Reverse TIFF predictor 3 row deltas, then reassemble big-endian
    IEEE byte planes. Identical to GDAL RasterIO on the full valid blocks."""
    stream=zlib.decompressobj()
    size=tile**2*4
    decoded=stream.decompress(raw,size+1)
    if len(decoded)!=size or not stream.eof or stream.unused_data:
        raise ValueError('Bloc DEFLATE incorrect')
    strips=np.frombuffer(decoded,dtype='u1').reshape(tile,tile*4)
    planes=strips.cumsum(axis=1,dtype='u1').reshape(tile,4,tile).transpose(0,2,1).copy()
    out=planes.view('>f4').reshape(tile,tile)
    if not np.isfinite(out).all() or out.min() < -700 or out.max()>9000:
        raise ValueError('Hauteur Copernicus invalide')
    return out


@lru_cache(maxsize=20)
def block(name,start,size,tile):
    if not 0<size<=4*tile**2:
        raise ValueError('Bloc hors budget')
    return restore(fetch(name,start,size),tile)

def crest(target,heights,x,y,n,m):
    """Optional crest reconstruction, kept outside the observation grid.

    GeoNames marks are not geodetic control points. Only keep a positive
    residual if a local summit is close enough in height AND position, with
    a surrounding drop. Reject isolated large errors, flat land and markers
    lower than a neighbouring crest. The stored DSM bytes remain unchanged.
    """
    top=target['top']
    if not top or top<2000:
        return
    lat=target['lat']
    dy=(90-lat)*m-y
    dx=(180+target['lon'])*n-x
    mid=WIDTH//2
    radius=24
    window=(heights[mid-radius:mid+radius+1,mid-radius:mid+radius+1].astype('f8')+20000)/5.
    col,row=radius+dx,radius+dy
    u,v=math.floor(col),math.floor(row)
    px,py=col-u,row-v
    level=(window[v,u]*(1-px)+window[v,u+1]*px)*(1-py)+(window[v+1,u]*(1-px)+window[v+1,u+1]*px)*py
    rise=top-level
    if not 10<=rise<=260:
        return
    offsets=np.arange(-radius,radius+1)
    dist=np.hypot((offsets[:,None]-dy)*111132/m,(offsets-dx)*111319*math.cos(math.radians(lat))/n)
    j,i=np.unravel_index(np.where(dist<320,window,-900).argmax(),dist.shape)
    if dist[j,i]>240 or window[j,i]>top or top-window[j,i]>210:
        return
    shoulder=top-float(np.median(window[(dist>=140)&(dist<310)]))
    if shoulder<max(65,rise):
        return
    return dict(observed=round(level,3),shoulder=round(shoulder,2),
                radius=round(max(145,min(570,rise*2.35))),grade=round(max(.22,min(.98,shoulder/320)),3))


def terrain(target):
    """Integer latitude addresses and longitude wrap keep the source posts
    exact. The five latitude bands can differ in horizontal resolution."""
    lat,lon=target['lat'],target['lon']
    # The free 1" product does not cover all countries. Read the complete
    # scene at 3" where the tile of the anchor is absent. Never label it 1".
    for m in (3600,1200):
        cy=round((90-lat)*m)
        south=89-min(179,cy//m)
        centre=header(south,math.floor(lon),m)
        if centre:
            break
    width=centre[1] if centre else m
    cx=round((lon+180)*width)
    half=WIDTH//2
    ix=(np.arange(cx-half,cx+half+1)+width*360)%(width*360)
    iy=np.clip(np.arange(cy-half,cy+half+1),0,180*m-1)
    sx,sy=ix//width-180,89-iy//m
    output=np.zeros((WIDTH,WIDTH),dtype='f4')
    sources=[]
    for y in np.unique(sy):
        for x in np.unique(sx):
            item=header(int(y),int(x),m)
            if not item:
                # The Copernicus land product omits whole water tiles.
                # A pole/ocean gap is not a land elevation observation.
                continue
            name,n,offsets,sizes,tile=item
            xcoord=(ix%width)*n/width
            xcol=np.floor(xcoord).astype('i4')
            xcol1=np.minimum(xcol+1,n-1)
            yrow=iy%m
            tiles=[]
            for j in np.unique(yrow[sy==y]//tile):
                sel_y=np.flatnonzero((sy==y)&(yrow//tile==j))
                for i in np.unique(np.concatenate([xcol[sx==x],xcol1[sx==x]])//tile):
                    pos=int(j*math.ceil(n/tile)+i)
                    pixels=block(name,offsets[pos],sizes[pos],tile)
                    tiles.append(int(pos))
                    for index,weight in [(xcol,1-xcoord+xcol),(xcol1,xcoord-xcol)]:
                        sel_x=np.flatnonzero((sx==x)&(index//tile==i)&(weight>0))
                        if sel_x.size:
                            output[np.ix_(sel_y,sel_x)]+=pixels[np.ix_(yrow[sel_y]%tile,index[sel_x]%tile)]*weight[sel_x]
            sources.append(dict(name=name,blocks=tiles))
    if not sources:
        return
    heights=(np.rint(output.astype('f8')*5).astype('i4')-20000).astype('<i2')
    diff=heights.copy()
    diff[1:]-=diff[:-1].copy()
    diff[:,1:]-=diff[:,:-1].copy()
    z=((diff<<1)^(diff>>15)).astype('<u2')
    data=zlib.compress(z.view('u1').reshape(-1,2).T.tobytes(),8)
    planes=np.frombuffer(zlib.decompress(data),dtype='u1').reshape(2,-1).astype('i4')
    numbers=planes[0]+256*planes[1]
    delta=((numbers>>1)^-(numbers&1)).reshape(heights.shape)
    restored=np.cumsum(np.cumsum(delta,axis=1,dtype='<i2'),axis=0,dtype='<i2')
    assert np.array_equal(heights,restored)
    assert np.max(np.abs(output-(restored.astype('f8')+20000)/5))<=.1001
    key='massif-'+target['id']+'.bin'
    (OUT/key).write_bytes(data)
    raw=float(output[half,half])
    print(key,len(data),target['name'],round(raw,1),len(sources),flush=True)
    return dict(**target,file='relief/'+key,size=len(data),sha256=digest(data),
                x=cx,y=cy,n=width,m=m,crest=crest(target,heights,cx,cy,width,m),sources=sources,raw=round(raw,3),
                max=round(float(output.max()),3),int16le=digest(heights.tobytes()))


def places(geonames, extra):
    targets=[]
    def add(key,name,y,x,top=None):
        if not (math.isfinite(y) and math.isfinite(x) and abs(y)<90 and -180<=x<180):
            raise ValueError(f'Coordonnées invalides {key}')
        if not re.fullmatch('[a-zA-Z0-9-]{1,48}',key) or any(t['id']==key for t in targets):
            raise ValueError(f'Identifiant de relevé invalide ou dupliqué {key}')
        targets.append(dict(id=key,name=name,lat=y,lon=x,top=top))

    with ZipFile(geonames).open('allCountries.txt') as stream:
        for line in stream:
            r=line.split(b'\t')
            if r[7] not in {b'MT',b'PK',b'VLC'}:
                continue
            ident=int(r[0])
            elevation=int(r[15]) if r[15] else None
            if ident in PICKS or (elevation or 0)>=8000:
                add(str(ident),r[1].decode(),float(r[4]),float(r[5]),elevation)
    assert PICKS<=set(int(p['id']) for p in targets)
    for site in json.loads((DATA/'earthRegister.json').read_bytes())['sites']:
        add('exp-'+str(site['id']),site['name'],site['lat'],site['lon'])
    # Group monuments sharing the same viewing area. The authoritative
    # monument and terrain collisions are still separate in the runtime.
    for site in json.loads((DATA/'earthMonuments.json').read_bytes())['monuments']:
        if any(abs(site['lat']-p['lat'])<.035 and abs(site['lon']-p['lon'])<.035 for p in targets):
            continue
        add(site['id'],site['name'],site['lat'],site['lon'])
    add('marseille','Marseille',43.3,5.38)
    if extra:
        with extra.open(encoding='utf-8-sig',newline='') as file:
            for r in csv.DictReader(file):
                add('local-'+r['id'],r['name'],float(r['lat']),float(r['lon']))
    return sorted(targets,key=lambda t:t['id'])


def main(geonames, cache, plus, jobs):
    global CACHE
    CACHE=cache
    CACHE.mkdir(parents=True,exist_ok=True)
    OUT.mkdir(parents=True,exist_ok=True)
    targets=places(geonames,plus)
    print('Cibles',len(targets),flush=True)
    by_key={}
    failures=[]
    with ThreadPoolExecutor(max_workers=jobs) as pool:
        tasks={pool.submit(terrain,t):t['id'] for t in targets}
        for task in as_completed(tasks):
            ident=tasks[task]
            try:
                by_key[ident]=task.result()
            except Exception as error:
                failures.append(ident)
                print('ERREUR',ident,repr(error),flush=True)
    if failures:
        raise RuntimeError(f'Relevés incomplets {sorted(failures)}')
    results=[by_key[t['id']] for t in targets]
    files=list(filter(None,results))
    absent=[p['id'] for p,item in zip(targets,results) if not item]
    with geonames.open('rb') as src:
        sha=sha256()
        for b in iter(lambda:src.read(1048576),b''):
            sha.update(b)
    result=dict(version=1,width=WIDTH,source='Copernicus GLO-30',credit=CREDIT,license=LICENSE,notice=NOTICE,
                sourceUrl=HOST,secondaryUrl=FALLBACK,secondary='Copernicus GLO-90',
                credit90=CREDIT.replace('WorldDEM-30','WorldDEM™-90'),
                notice90=NOTICE.replace('WorldDEM-30','WorldDEM™-90'),
                terms="Toute redistribution est soumise aux obligations de l’article 6 des licences correspondantes.",
                datum='EGM2008',absent=absent,geonames=sha.hexdigest(),
                files=files,ranges=[blobs[k] for k in sorted(blobs)])
    (DATA/'massifs.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
    print(len(files),'secteurs',len(blobs),'plages',sum(f['size'] for f in files),'octets',absent)


if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('geonames',type=Path)
    parser.add_argument('--cache',type=Path,required=True)
    parser.add_argument('--plus',type=Path)
    parser.add_argument('--jobs',type=int,choices=range(1,5),default=3)
    main(**vars(parser.parse_args()))
