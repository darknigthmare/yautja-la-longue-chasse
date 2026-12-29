#!/usr/bin/env python3
"""Extraits géoréférencés du composite médian WorldCover et de scènes Sentinel-2 L2A.

Prérequis de compilation · curl, NumPy et GDAL avec le pilote WEBP.
    /usr/bin/python3 scripts/spee-couleurs.py --cache /tmp/spee-worldcover
Le jeu n'utilise ni GDAL, ni Python, ni le dépôt complet des prises de vue.
"""
from argparse import ArgumentParser
from concurrent.futures import ThreadPoolExecutor, as_completed
from functools import lru_cache
from hashlib import sha256
from pathlib import Path
import json
import math
import os
import re
import struct
import subprocess
import threading
import zlib

import numpy as np
from osgeo import gdal

gdal.UseExceptions()
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/game/spee/relief'
DATA = ROOT / 'app/game/spee/data'
HOST = 'https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/'
CREDIT = ('ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) '
          'processed by ESA WorldCover consortium')
LICENSE = 'https://creativecommons.org/licenses/by/4.0/'
SENTINEL = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/'
OBSERVATIONS = json.loads(Path(__file__).with_name('spee-couleurs-scenes.json').read_bytes())
SCALE = 12000
BLOCK = 1024
RADIUS = 416
CACHE = None
lock = threading.Lock()
blobs = {}


def digest(raw):
    return sha256(raw).hexdigest()


def read(name, start, size, missing=False, url=None):
    key=f'{name}_{start}_{size}'
    path=CACHE / key
    if not path.exists():
        url=url or HOST+name[:3]+'/ESA_WorldCover_10m_2021_v200_'+name+'_S2RGBNIR.tif'
        temp=CACHE / f'{key}.{os.getpid()}.{threading.get_ident()}.part'
        proc=subprocess.run(['curl','-sS','--max-time','90','--connect-timeout','20',
                             '--retry','3','--max-filesize',str(size),
                             '--range',f'{start}-{start+size-1}','--output',str(temp),
                             '--write-out','%{http_code}',url],capture_output=True,check=False,text=True)
        if proc.stdout=='404' and missing:
            temp.unlink(missing_ok=True)
            return
        if proc.returncode or proc.stdout!='206' or temp.stat().st_size!=size:
            temp.unlink(missing_ok=True)
            raise RuntimeError(f'{key} HTTP {proc.stdout}, {proc.stderr[:100]}')
        temp.replace(path)
    buf=path.read_bytes()
    if len(buf)!=size:
        raise ValueError(f'Taille incorrecte {key}')
    with lock:
        blobs[key]=dict(name=name,start=start,size=size,sha256=digest(buf))
    return buf


def geo_tags(raw):
    if raw[:4]!=b'II*\0':
        raise ValueError('GeoTIFF little-endian attendu')
    index,=struct.unpack_from('<I',raw,4)
    count,=struct.unpack_from('<H',raw,index)
    tags={}
    for i in range(count):
        pos=index+2+12*i
        tag,kind,length,pointer=struct.unpack_from('<HHII',raw,pos)
        if kind not in [3,4,12]:
            continue
        token={3:'H',4:'I',12:'d'}[kind]
        at=pos+8 if length*struct.calcsize(token)<=4 else pointer
        tags[tag]=struct.unpack_from('<'+token*length,raw,at)
    return tags


def keys_map(geo):
    return {geo[i]:geo[i+3] for i in range(4,len(geo),4)}


@lru_cache(maxsize=180)
def header(south, west):
    place=('N' if south>=0 else 'S')+f'{abs(south):02d}'+('E' if west>=0 else 'W')+f'{abs(west):03d}'
    raw=read(place,0,8192,True)
    if raw is None:
        return
    tags=geo_tags(raw)
    expected={256:SCALE,257:SCALE,259:8,277:4,284:1,317:2,322:BLOCK,323:BLOCK}
    if tags[258]!=(16,)*4 or tags[339]!=(1,)*4 or any(tags[t][0]!=v for t,v in expected.items()):
        raise ValueError(f'Géométrie inattendue {place}')
    if not np.allclose(tags[33550],(1/SCALE,1/SCALE,0),atol=1.e-14,rtol=0) or not np.allclose(
        tags[33922],(0,0,0,west,south+1,0),atol=1.e-12,rtol=0):
        raise ValueError(f'Origine de grille incorrecte {place}')
    geo=tags[34735]
    keys=keys_map(geo)
    if keys[2048]!=4326 or keys[1025]!=1 or len(tags[324])!=144 or len(tags[325])!=144:
        raise ValueError('EPSG:4326 PixelIsArea attendu')
    if CREDIT.encode() not in raw or LICENSE.encode() not in raw or b'B04 (Red), Band 2: B03 (Green), Band 3: B02 (Blue)' not in raw:
        raise ValueError(f'Métadonnées inattendues {place}')
    return place,tags[324],tags[325]


@lru_cache(maxsize=8)
def reflectance(name,start,size):
    limit=8*BLOCK**2
    if size<=0 or size>limit+8192:
        raise ValueError('Bloc hors budget')
    return samples(read(name,start,size),4,'<u2')


def samples(buf,channels,kind):
    limit=channels*BLOCK**2*np.dtype(kind).itemsize
    stream=zlib.decompressobj()
    raw=stream.decompress(buf,limit+1)
    if len(raw)!=limit or not stream.eof or stream.unused_data:
        raise ValueError('Bloc DEFLATE incorrect')
    # Predictor 2, four interleaved UInt16 samples. Keep B08 until the
    # no-observation decision so dark oceans are not interpreted as gaps.
    return np.frombuffer(raw,dtype=kind).reshape(BLOCK,BLOCK,channels).cumsum(axis=1,dtype=kind)


def windows():
    result=[]
    for f in json.loads((DATA/'massifs.json').read_bytes())['files']:
        cx=round((180+f['lon'])*SCALE)
        cy=round((90-f['lat'])*SCALE)
        dx=min(768,round(RADIUS/max(.15,math.cos(math.radians(f['lat'])))))
        rect=(cx-dx,cy-RADIUS,cx+dx,cy+RADIUS)
        # One rectangular mosaic for neighbouring targets (e.g. the
        # Eiffel Tower and the Louvre) avoids a visible change of texture.
        for group in result:
            l,t,r,b=group['bounds']
            a,c,d,e=rect
            join=(min(a,l),min(c,t),max(d,r),max(e,b))
            if l<d and r>a and t<e and b>c and join[2]-join[0]<=1750 and join[3]-join[1]<=1540:
                group['bounds']=join
                group['targets'].append(f['id'])
                break
        else:
            result.append(dict(bounds=rect,targets=[f['id']]))
    return result


def spans(start,stop,modulo):
    i=start
    while i<stop:
        offset=i%SCALE
        part=offset%BLOCK
        length=min(stop-i,SCALE-offset,BLOCK-part)
        yield slice(i-start,i-start+length),i//SCALE%modulo,offset//BLOCK,slice(part,part+length)
        i+=length


def encode(rgba,ident):
    h,w,_=rgba.shape
    src=gdal.GetDriverByName('MEM').Create('',w,h,4,gdal.GDT_Byte)
    for k,color in enumerate([gdal.GCI_RedBand,gdal.GCI_GreenBand,gdal.GCI_BlueBand,gdal.GCI_AlphaBand]):
        band=src.GetRasterBand(k+1)
        band.SetColorInterpretation(color)
        band.WriteArray(rgba[:,:,k])
    path='/vsimem/spee-'+ident+'.webp'
    try:
        gdal.GetDriverByName('WEBP').CreateCopy(path,src,options=['QUALITY=90','METHOD=4'])
        ds=gdal.Open(path)
        assert ds.RasterXSize==w and ds.RasterYSize==h
        if np.any(rgba[:,:,3]==0):
            assert ds.RasterCount==4 and np.array_equal(ds.GetRasterBand(4).ReadAsArray(),rgba[:,:,3])
        return bytes(gdal.VSIGetMemFileBuffer_unsafe(path))
    finally:
        gdal.Unlink(path)


# A single reflectance-to-display curve preserves continuity through
# changes of tile or region. Never stretch the contrast scene by scene.
level=np.arange(65536,dtype='f8')/10000
ramp=np.rint(255*np.minimum(1,1.08*(1-np.exp(-2.20*np.maximum(0,level-.002)**.74)))).astype('u1')


def acquisition(group, ident):
    # A single dated observation replaces the entire incomplete window.
    # Do not lay two mountain shadows from different seasons side by side.
    from osgeo import osr
    osr.UseExceptions()
    meta=OBSERVATIONS[ident]
    scene=meta['id']
    match=re.fullmatch(r'S2[ABC]_([0-9]{1,2})([A-Z])([A-Z]{2})_2025([01][0-9])[0-3][0-9]_[0-9]+_L2A',scene)
    if not match:
        raise ValueError(f'Identifiant de scène incorrect {scene}')
    zone,band,square,month=match.groups()
    path=f'{zone}/{band}/{square}/2025/{int(month)}/{scene}/'
    channels=[]
    tci=meta.get('product')=='TCI'
    bands=['TCI'] if tci else ['B04','B03','B02']
    for suffix in bands:
        url=SENTINEL+path+suffix+'.tif'
        name=scene if tci else scene+'_'+suffix
        tags=geo_tags(read(name,0,8192,url=url))
        channels.append((tags,name,url))
    samples_per_pixel=3 if tci else 1
    bits=8 if tci else 16
    expected={256:10980,257:10980,259:8,262:2 if tci else 1,277:samples_per_pixel,
              284:1,317:2,322:BLOCK,323:BLOCK}
    for part,name,url in channels:
        if part[258]!=(bits,)*samples_per_pixel or part[339]!=(1,)*samples_per_pixel or any(part[t][0]!=v for t,v in expected.items()):
            raise ValueError(f'Géométrie inattendue {name}')
        if any(part[t]!=tags[t] for t in (33550,33922,34735)):
            raise ValueError(f'Canaux décalés {name}')
    code=meta['epsg']
    keys=tags[34735]
    if keys_map(keys).get(3072)!=code or tags[33550]!=(10,10,0) or not (32601<=code<=32660 or 32701<=code<=32760):
        raise ValueError(f'Projection UTM incorrecte {scene}')
    x0,y0=tags[33922][3:5]
    src=osr.SpatialReference()
    src.ImportFromEPSG(code)
    geo=osr.SpatialReference()
    geo.ImportFromEPSG(4326)
    geo.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    tr=osr.CoordinateTransformation(geo,src)
    l,t,r,b=group['bounds']
    west,north,east,south=l/SCALE-180,90-t/SCALE,r/SCALE-180,90-b/SCALE
    corners=tr.TransformPoints([(x,y) for x in np.linspace(west,east,5) for y in np.linspace(south,north,5)])
    def span(coords):
        left=math.floor(min(coords)-2)
        right=math.ceil(max(coords)+2)
        if left<0 or right>10980:
            raise ValueError(f'Prise de vue tronquée {scene}')
        return left//BLOCK,math.ceil(right/BLOCK)
    x1,x2=span([(px-x0)/10 for px,py,h in corners])
    y1,y2=span([(y0-py)/10 for px,py,h in corners])
    raster=gdal.GetDriverByName('MEM').Create('',(x2-x1)*BLOCK,(y2-y1)*BLOCK,3,gdal.GDT_Byte if tci else gdal.GDT_UInt16)
    raster.SetProjection(src.ExportToWkt())
    raster.SetGeoTransform((x0+x1*BLOCK*10,10,0,y0-y1*BLOCK*10,0,-10))
    used=[]
    for j in range(y1,y2):
        for i in range(x1,x2):
            k=j*11+i
            for band,(tag,name,url) in enumerate(channels):
                n=tag[325][k]
                if not 0<n<=samples_per_pixel*bits//8*BLOCK**2+8192:
                    raise ValueError(f'Bloc hors budget {name}')
                pixels=samples(read(name,tag[324][k],n,url=url),samples_per_pixel,'u1' if tci else '<u2')
                used.append([name,k])
                for c in range(samples_per_pixel):
                    raster.GetRasterBand(band+c+1).WriteArray(pixels[:,:,c],(i-x1)*BLOCK,(j-y1)*BLOCK)
    out=gdal.Warp('',raster,format='MEM',dstSRS='EPSG:4326',outputBounds=(west,south,east,north),
                  width=r-l,height=b-t,resampleAlg='bilinear',srcNodata='0 0 0',dstAlpha=True,errorThreshold=0)
    raw=out.ReadAsArray().transpose(1,2,0)
    # The Earth Search L2A COG values here are already offset-corrected.
    # B04/03/02 keep a much wider dynamic range than the clipped 8-bit
    # TCI, particularly over glaciers. Use identical rendering to WorldCover.
    valid=raw[:,:,3]!=0
    rgba=raw if tci else np.dstack((ramp[raw[:,:,:3]],valid.astype('u1')*255))
    if np.mean(valid)<.985:
        raise ValueError(f'Prise de vue incomplète {scene}')
    product=dict(id=scene,date=meta['date'],epsg=code,href=SENTINEL+path,bands=bands)
    return rgba,used,dict(observation=product,raster=digest(raw.tobytes()))


def composite(group):
    l,t,r,b=group['bounds']
    raw=np.zeros((b-t,r-l,4),dtype='<u2')
    used=[]
    for j,y,by,sy in spans(t,b,180):
        for i,x,bx,sx in spans(l,r,360):
            tile=header(89-y,x-180)
            if tile is None:
                continue
            name,offsets,sizes=tile
            n=by*12+bx
            if not sizes[n]:
                continue
            raw[j,i]=reflectance(name,offsets[n],sizes[n])[sy,sx]
            used.append([name,n])
    valid=raw.any(axis=2)
    if not valid.any():
        return
    # B04, B03, B02. A transparent pixel denotes a missing observation.
    rgb=ramp[raw[:,:,:3]]
    rgba=np.dstack((rgb,valid.astype('u1')*255))
    return rgba,used,dict(rgbnir16=digest(raw.tobytes()))


def scene(group):
    ident=group['targets'][0]
    result=acquisition(group,ident) if ident in OBSERVATIONS else composite(group)
    if not result:
        return
    l,t,r,b=group['bounds']
    rgba,used,metadata=result
    valid=rgba[:,:,3]!=0
    blob=encode(rgba,ident)
    filename='couleurs-'+ident+'.webp'
    print(ident,group['targets'],b-t,r-l,len(blob),len(used),round(float(valid.mean()),3),flush=True)
    return dict(**group,file='relief/'+filename,size=len(blob),sha256=digest(blob),blocks=used,
                valid=int(valid.sum()),**metadata,rgba8=digest(rgba.tobytes())),blob


def main(cache,jobs):
    global CACHE
    blobs.clear()
    CACHE=cache
    CACHE.mkdir(parents=True,exist_ok=True)
    OUT.mkdir(parents=True,exist_ok=True)
    groups=windows()
    print(len(groups),'fenêtres',flush=True)
    by_key={}
    failures=[]
    with ThreadPoolExecutor(max_workers=jobs) as pool:
        tasks={pool.submit(scene,g):g['targets'][0] for g in groups}
        for task in as_completed(tasks):
            ident=tasks[task]
            try:
                by_key[ident]=task.result()
            except Exception as error:
                failures.append(ident)
                print('ERREUR',ident,repr(error),flush=True)
    if failures:
        raise RuntimeError(f'Fenêtres incomplètes {sorted(failures)}')
    results=[by_key[g['targets'][0]] for g in groups]
    absent=[p['targets'] for p,item in zip(groups,results) if not item]
    if absent:
        raise RuntimeError(f'Aucune scène disponible pour {absent}')
    files=[f for f,_ in results]
    result=dict(version=1,scale=SCALE,source='Sentinel-2 L2A · 2021',credit='© '+CREDIT,license=LICENSE,
                reference='https://esa-worldcover.org',url=HOST,absent=absent,files=files,
                scenes='Contains modified Copernicus Sentinel data (2025) · Sentinel-2 L2A · Earth Search, Element 84',
                conditions='https://dataspace.copernicus.eu/terms-and-conditions',
                ranges=[blobs[k] for k in sorted(blobs)])
    # Keep the existing atlas intact if any remote request failed.
    for f,blob in results:
        target=OUT / Path(f['file']).name
        temp=target.with_suffix('.webp.part')
        temp.write_bytes(blob)
        temp.replace(target)
    (DATA/'couleurs.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
    print(len(files),'secteurs',len(blobs),'plages',sum(f['size'] for f in files),'octets',absent)


if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('--cache',type=Path,required=True)
    parser.add_argument('--jobs',type=int,choices=range(1,5),default=3)
    main(**vars(parser.parse_args()))
