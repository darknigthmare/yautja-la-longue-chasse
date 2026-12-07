#!/usr/bin/env python3
"""Deterministic extraction/registration of the reviewed imagegen kits.

This script does not generate or paint artwork. It crops the requested independent
components, removes low-alpha generation residue, segments the underbody, records
all geometry, and builds the exact assembled preview used by the game.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import shutil
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
PROD = ROOT / 'production/user-variants-20261205'
PUBLIC = ROOT / 'public/assets/user-variants'
BODY_SLOTS = ['head', 'torso', 'pelvis', 'upper-arm-back', 'upper-arm-front',
              'forearm-back', 'forearm-front', 'hand-back', 'hand-front',
              'thigh-back', 'thigh-front', 'shin-back', 'shin-front', 'foot-back', 'foot-front']
BONES = dict(zip(BODY_SLOTS, ['head','torso','pelvis','armBackUpper','armFrontUpper',
    'armBackLower','armFrontLower','handBack','handFront','legBackUpper','legFrontUpper',
    'legBackLower','legFrontLower','footBack','footFront']))
BONES.update({'mask':'head','dreads':'head','head-crown':'head','facial-tendrils':'head','chest':'torso','shoulder-back':'armBackUpper',
    'shoulder-front':'armFrontUpper','gauntlet-back':'armBackLower','gauntlet-front':'armFrontLower',
    'belt':'pelvis','thigh-armor-back':'legBackUpper','thigh-armor-front':'legFrontUpper',
    'greave-back':'legBackLower','greave-front':'legFrontLower','knee-back':'legBackLower',
    'knee-front':'legFrontLower','foot-armor-back':'footBack','foot-armor-front':'footFront',
    'cape':'torso','backpack':'torso','trophies':'pelvis','loincloth':'pelvis','tail':'pelvis',
    'glove-back':'handBack','glove-front':'handFront','shield':'handBack','held-trophy':'handFront','hip-clothing':'pelvis',
    'thigh-clothing-back':'legBackUpper','thigh-clothing-front':'legFrontUpper',
    'shin-clothing-back':'legBackLower','shin-clothing-front':'legFrontLower'})
Z = {'head':40,'torso':25,'pelvis':27,'upper-arm-back':18,'forearm-back':20,'hand-back':51,
     'upper-arm-front':35,'forearm-front':37,'hand-front':52,'thigh-back':12,'shin-back':14,
     'foot-back':16,'thigh-front':28,'shin-front':30,'foot-front':32,'mask':70,'dreads':62,'head-crown':68,'facial-tendrils':65,
     'chest':44,'shoulder-back':45,'shoulder-front':46,'gauntlet-back':47,'gauntlet-front':48,
     'belt':53,'thigh-armor-back':36,'thigh-armor-front':38,'greave-back':39,'greave-front':41,
     'knee-back':42,'knee-front':42,'foot-armor-back':44,'foot-armor-front':45,
     'cape':5,'tail':5,'backpack':6,'trophies':55,'loincloth':54,'glove-back':55,'glove-front':56,'shield':55,'held-trophy':55,
     'hip-clothing':33,'thigh-clothing-back':33,'thigh-clothing-front':33,
     'shin-clothing-back':33,'shin-clothing-front':33}
TARGETS = {'mask':(.34,.012,.32,.18),'dreads':(.235,.005,.53,.30),'head-crown':(.25,-.05,.50,.24),'facial-tendrils':(.32,.14,.36,.16),
    'chest':(.28,.195,.44,.255),'shoulder-back':(.12,.19,.25,.16),
    'shoulder-front':(.63,.19,.25,.16),'gauntlet-back':(.015,.365,.21,.15),
    'gauntlet-front':(.775,.365,.21,.15),'belt':(.25,.43,.50,.23),
    'thigh-armor-back':(.20,.49,.21,.19),'thigh-armor-front':(.59,.49,.21,.19),
    'greave-back':(.18,.755,.24,.18),'greave-front':(.58,.755,.24,.18),
    'knee-back':(.205,.68,.20,.10),'knee-front':(.595,.68,.20,.10),
    'foot-armor-back':(.08,.925,.30,.075),'foot-armor-front':(.62,.925,.30,.075),
    'cape':(.13,.21,.74,.72),'tail':(.35,.42,.65,.48),'backpack':(.2,.14,.6,.35),'trophies':(.28,.43,.44,.26),'loincloth':(.30,.49,.40,.34),
    'glove-back':(.005,.495,.20,.14),'glove-front':(.795,.495,.20,.14),'shield':(-.08,.37,.45,.35),'held-trophy':(.78,.50,.25,.20),
    'hip-clothing':(.25,.40,.50,.16),'thigh-clothing-back':(.16,.50,.30,.23),
    'thigh-clothing-front':(.54,.50,.30,.23),'shin-clothing-back':(.14,.68,.28,.27),
    'shin-clothing-front':(.58,.68,.28,.27)}
LABELS = {'head':'Tête','torso':'Torse','pelvis':'Bassin','upper-arm-back':'Bras arrière',
    'upper-arm-front':'Bras avant','forearm-back':'Avant-bras arrière','forearm-front':'Avant-bras avant',
    'hand-back':'Main arrière','hand-front':'Main avant','thigh-back':'Cuisse arrière','thigh-front':'Cuisse avant',
    'shin-back':'Jambe arrière','shin-front':'Jambe avant','foot-back':'Pied arrière','foot-front':'Pied avant'}

def sha(path): return hashlib.sha256(Path(path).read_bytes()).hexdigest()
def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n')

def clean(image, cutoff=16):
    a = np.array(image.convert('RGBA')).copy()
    a[:,:,3] = np.where(a[:,:,3] < cutoff, 0, np.where(a[:,:,3] > 240, 255, a[:,:,3]))
    a[a[:,:,3] == 0,:3] = 0
    return Image.fromarray(a)

def components(image):
    a = np.asarray(image)[:,:,3]
    labels, _ = ndimage.label(a > 150)
    counts = np.bincount(labels.ravel())
    result = []
    for i, sl in enumerate(ndimage.find_objects(labels),1):
        if sl is None or counts[i] < 400: continue
        y,x = sl
        result.append({'crop':[x.start,y.start,x.stop-x.start,y.stop-y.start], 'pixels':int(counts[i])})
    return result

def crop(image, rect, isolate=True, primary=False, polygon=None):
    x,y,w,h = map(int,rect)
    if w <= 0 or h <= 0 or x < 0 or y < 0 or x+w > image.width or y+h > image.height:
        raise ValueError(f'Crop outside image {rect}, image={image.size}')
    result = image.crop((x,y,x+w,y+h))
    if polygon:
        mask=Image.new('L',result.size)
        ImageDraw.Draw(mask).polygon([(px-x,py-y) for px,py in polygon],fill=255)
        arr=np.array(result).copy();arr[np.asarray(mask)==0]=0;result=Image.fromarray(arr)
    if isolate:
        arr = np.array(result).copy()
        labels,_ = ndimage.label(arr[:,:,3] > 100)
        counts = np.bincount(labels.ravel())
        if len(counts) > 1:
            keep = np.zeros(len(counts),bool)
            if primary:
                keep[1+int(np.argmax(counts[1:]))]=True
            else:
                keep[1:] = counts[1:] >= max(18, counts[1:].max() * .0008)
            selected = ndimage.binary_dilation(keep[labels], iterations=2)
            arr[~selected] = 0
        result = Image.fromarray(arr)
    bbox = result.getchannel('A').getbbox()
    if not bbox: raise ValueError(f'Empty crop {rect}')
    return result, bbox

def body_masks(image, hand_side_boundary=None, anatomy_top=0, head_polygon=None):
    """Disjoint regions plus opaque source-pixel caps at the articulation pivots.

    A cut exactly across a hinge opens a triangular hole when the segments turn.
    Sharing the local, round joint cap lets the moving segments cover that seam.
    Only alpha-255 pixels are repeated: compositing the parts still reproduces
    every source RGBA value exactly, including the untouched antialiased contour.
    """
    if (not isinstance(anatomy_top, (int, float)) or isinstance(anatomy_top, bool)
            or not math.isfinite(anatomy_top) or not 0 <= anatomy_top <= .25):
        raise ValueError(f'Invalid anatomy top offset {anatomy_top}')
    w,h=image.size
    yy,xx=np.mgrid[0:h,0:w]; x=xx/max(1,w-1); y=yy/max(1,h-1)
    # Tall natural horns belong to the head, not to the body's vertical scale.
    # A reviewed origin remaps every anatomical boundary together; default zero
    # is exactly the historical segmentation. Pixels are never rescaled here.
    y=(y-anatomy_top)/(1-anatomy_top)
    labels=np.full((h,w),2,np.uint8)
    # Legs start outside the loincloth while the central hanging hide follows the pelvis.
    legs=(y>=.50)&((x<.42)|(x>.58)|(y>.84))
    for side,cond in [('back',x<.5),('front',x>=.5)]:
        for name,lo,hi in [('thigh',.50,.70),('shin',.70,.93),('foot',.93,1.01)]:
            labels[legs&cond&(y>=lo)&(y<hi)] = BODY_SLOTS.index(f'{name}-{side}')
    labels[(y>=.19)&(y<.45)] = BODY_SLOTS.index('torso')
    labels[y<.19]=BODY_SLOTS.index('head')
    boundary=np.interp(y,[.18,.27,.39,.51,.63],[.28,.27,.245,.24,.22])
    # Broad thighs can enter the generic hand region in a frontal source.
    # Keep those source pixels on their original leg segment, while the actual
    # hands remain outside this reviewed, per-layout boundary.
    if hand_side_boundary is not None:
        if not .1 <= hand_side_boundary <= .28:
            raise ValueError(f'Invalid hand side boundary {hand_side_boundary}')
        boundary=np.where(y>=.50,np.minimum(boundary,hand_side_boundary),boundary)
    for side,cond in [('back',x<boundary),('front',x>1-boundary)]:
        for name,lo,hi in [('upper-arm',.19,.365),('forearm',.365,.50),('hand',.50,.635)]:
            labels[cond&(y>=lo)&(y<hi)] = BODY_SLOTS.index(f'{name}-{side}')
    # Groin and long loincloth remain on pelvis, never a floating shin segment.
    central_cloth=(x>=.42)&(x<=.58)&(y>=.45)&(y<=.84)
    labels[central_cloth] = BODY_SLOTS.index('pelvis')
    if head_polygon is not None:
        if (not isinstance(head_polygon, list) or len(head_polygon) < 3
                or any(not isinstance(point, (list, tuple)) or len(point) != 2
                       or any(not isinstance(value, (int, float)) or isinstance(value, bool)
                              or not math.isfinite(value) or not 0 <= value <= 1 for value in point)
                       for point in head_polygon)):
            raise ValueError('Invalid normalized head polygon')
        # Long mandibles can descend beside already visible shoulders. A reviewed
        # source contour keeps those regions on their actual bones instead of
        # using the same horizontal neck cut across the entire silhouette.
        head_shape=Image.new('L',image.size)
        ImageDraw.Draw(head_shape).polygon([(round(a*(w-1)),round(b*(h-1))) for a,b in head_polygon],fill=255)
        selected=np.asarray(head_shape)>0
        reassigned=(labels==BODY_SLOTS.index('head'))&~selected
        labels[reassigned]=BODY_SLOTS.index('torso')
        labels[reassigned&(x<boundary)]=BODY_SLOTS.index('upper-arm-back')
        labels[reassigned&(x>1-boundary)]=BODY_SLOTS.index('upper-arm-front')
        labels[selected]=BODY_SLOTS.index('head')
    masks=[labels==i for i in range(len(BODY_SLOTS))]
    opaque=np.asarray(image)[:,:,3]==255
    points=bind_points(0,0,w,h,anatomy_top)
    joints=[('head','torso','head',.075),('torso','pelvis','pelvis',.13)]
    for side,arm,leg in [('back','Back','Back'),('front','Front','Front')]:
        joints.extend([
          ('torso',f'upper-arm-{side}',f'arm{arm}Upper',.075),
          (f'upper-arm-{side}',f'forearm-{side}',f'arm{arm}Lower',.065),
          (f'forearm-{side}',f'hand-{side}',f'hand{arm}',.045),
          ('pelvis',f'thigh-{side}',f'leg{leg}Upper',.095),
          (f'thigh-{side}',f'shin-{side}',f'leg{leg}Lower',.08),
          (f'shin-{side}',f'foot-{side}',f'foot{leg}',.055),
        ])
    for parent,child,bone,radius in joints:
        a,b=BODY_SLOTS.index(parent),BODY_SLOTS.index(child)
        point=points[bone]
        cap=(xx-point['x'])**2+(yy-point['y'])**2<=(radius*w)**2
        shared=cap&opaque&~central_cloth&((labels==a)|(labels==b))
        masks[a] |= shared
        masks[b] |= shared
    return masks

def bind_points(x,y,w,h,anatomy_top=0):
    # A wide A-pose includes the hands in its bounds. On broad bodies those
    # bounds must not push the knee/ankle hinges beyond the actual leg columns.
    if (not isinstance(anatomy_top, (int, float)) or isinstance(anatomy_top, bool)
            or not math.isfinite(anatomy_top) or not 0 <= anatomy_top <= .25):
        raise ValueError(f'Invalid anatomy top offset {anatomy_top}')
    anatomy_height=(1-anatomy_top)*h
    knee_spread=min(.20,.115*anatomy_height/max(w,1))
    ankle_spread=min(.24,.14*anatomy_height/max(w,1))
    normalized={'pelvis':(.5,.45),'torso':(.5,.45),'head':(.5,.19),
      'armBackUpper':(.28,.23),'armBackLower':(.17,.365),'handBack':(.08,.50),
      'armFrontUpper':(.72,.23),'armFrontLower':(.83,.365),'handFront':(.92,.50),
      'legBackUpper':(.38,.50),'legBackLower':(.5-knee_spread,.70),'footBack':(.5-ankle_spread,.93),
      'legFrontUpper':(.62,.50),'legFrontLower':(.5+knee_spread,.70),'footFront':(.5+ankle_spread,.93)}
    return {'root':{'x':128,'y':366},**{k:{'x':round(x+a*w,5),'y':round(y+(anatomy_top+(1-anatomy_top)*b)*h,5)} for k,(a,b) in normalized.items()}}

def asset_record(path):
    image=Image.open(path).convert('RGBA'); a=np.asarray(image)[:,:,3]
    return {'path':str(path.relative_to(ROOT)), 'width':image.width,'height':image.height,
       'sha256':sha(path),'bytes':path.stat().st_size,'visiblePixels':int((a>0).sum()),
       'transparentPixels':int((a==0).sum()),'bounds':list(image.getchannel('A').getbbox() or [])}

def native_canvas_placement(source_path, gear, body_width, body_height, ox, oy):
    """Fit the visible object, preserving the original PNG canvas and pixel bytes.

    Native gear's target is a box for alpha > 16 content, normalized to the body.
    The full image placement compensates for its transparent margins. Faint
    generator residue is ignored for measurement only; no source pixel is edited.
    """
    if any(key in gear for key in ('crop', 'polygon', 'alphaCutoff', 'keepDisconnected')):
        raise ValueError('Native canvas gear cannot request crop, isolation or alpha edits')
    if gear.get('rotationDegrees', 0) != 0:
        raise ValueError('Native canvas gear cannot request source image rotation')
    with Image.open(source_path) as source:
        if source.format != 'PNG' or source.mode != 'RGBA':
            raise ValueError(f'Native canvas gear must be an RGBA PNG: {source_path}')
        source_width, source_height = source.size
        bounds = source.getchannel('A').point(lambda alpha: 255 if alpha > 16 else 0).getbbox()
    if not bounds:
        raise ValueError(f'Native canvas gear has no visible pixels above alpha 16: {source_path}')
    declared_bounds = gear.get('nativeVisualBounds')
    if declared_bounds is not None and declared_bounds != list(bounds):
        raise ValueError(f'Native visual bounds do not match alpha > 16 content: {source_path}')
    target = gear.get('target', TARGETS[gear['slot']])
    if (len(target) != 4 or any(not isinstance(value, (int, float)) or not math.isfinite(value) for value in target)
            or target[2] <= 0 or target[3] <= 0):
        raise ValueError(f'Invalid native target box: {target}')
    a, b, c, d = target
    x0, y0, x1, y1 = bounds
    visible_width, visible_height = x1-x0, y1-y0
    fit_scale = min(c*body_width/visible_width, d*body_height/visible_height)
    visual_x = ox+a*body_width+(c*body_width-visible_width*fit_scale)/2
    visual_y = oy+b*body_height+(d*body_height-visible_height*fit_scale)/2
    placement = {'x':round(visual_x-x0*fit_scale, 5), 'y':round(visual_y-y0*fit_scale, 5),
        'width':round(source_width*fit_scale, 5), 'height':round(source_height*fit_scale, 5)}
    evidence = {'preserveNativeCanvas':True, 'sourceFile':gear['sourceFile'],
        'sourceSha256':sha(source_path), 'sourceSize':[source_width, source_height],
        'nativeVisualBounds':list(bounds), 'visualAlphaThreshold':16,
        'visualBoundsRig':[round(visual_x, 5), round(visual_y, 5),
            round(visible_width*fit_scale, 5), round(visible_height*fit_scale, 5)],
        'uniformScale':fit_scale, 'pixelsUnmodified':True}
    return placement, evidence

def build_one(subject, reference, layout):
    vid=subject['id']; kit=PROD/'generated'/f'{vid}-kit.png'
    image=clean(Image.open(kit),layout.get('alphaCutoff',16)); comps=components(image)
    bodies=sorted([c for c in comps if c['crop'][0]<image.width*.66 and c['crop'][3]>image.height*.65],
                  key=lambda c:c['pixels'],reverse=True)[:2]
    bodies.sort(key=lambda c:c['crop'][0])
    if len(bodies)<2 and not ('full' in layout and 'body' in layout):
        raise ValueError(f'{vid}: expected two full-size bodies')
    # Explicit reviewed rectangles also work when touching silhouettes form one
    # component. Do not evaluate an unavailable detected-body fallback eagerly.
    fullrect=layout['full'] if 'full' in layout else bodies[0]['crop']
    bodyrect=layout['body'] if 'body' in layout else bodies[1]['crop']
    full,_=crop(image,fullrect,polygon=layout.get('fullPolygon')); base,_=crop(image,bodyrect,polygon=layout.get('bodyPolygon'))
    if layout.get('bodyFile'):
        override=clean(Image.open(PROD/layout['bodyFile']))
        bb=override.getchannel('A').getbbox()
        if not bb: raise ValueError(f'{vid}: empty body override')
        base=override.crop(bb)
    folder=PUBLIC/vid; folder.mkdir(parents=True,exist_ok=True)
    full.save(folder/'equipped-source.png'); base.save(folder/'body-source.png')
    height=float(layout.get('rigHeight',342)); scale=height/base.height
    width=base.width*scale; ox=128-width/2; oy=366-height
    anatomy_top=layout.get('bodyAnatomyTop',0)
    parts=[]; records=[]; arrays=np.array(base); masks=body_masks(base,layout.get('bodyHandSideBoundary'),anatomy_top,layout.get('bodyHeadPolygon'))
    reconstructed=Image.new('RGBA',base.size)
    for name,mask in zip(BODY_SLOTS,masks):
        arr=arrays.copy(); arr[~mask]=0; part=Image.fromarray(arr)
        bbox=part.getchannel('A').getbbox()
        if not bbox: raise ValueError(f'{vid}: empty anatomy part {name}')
        x0,y0,x1,y1=bbox; part=part.crop(bbox); path=folder/f'{name}.png'; part.save(path)
        reconstructed.alpha_composite(part,(x0,y0))
        parts.append({'id':f'{vid}-{name}','variantId':vid,'slot':name,'name':LABELS[name],
           'src':f'/assets/user-variants/{vid}/{name}.png','bone':BONES[name],'z':Z[name],
           'placement':{'x':round(ox+x0*scale,5),'y':round(oy+y0*scale,5),
             'width':round(part.width*scale,5),'height':round(part.height*scale,5)},'removable':False})
        records.append(asset_record(path))
    delta=np.abs(np.array(reconstructed).astype(np.int16)-arrays.astype(np.int16))
    if delta.max()!=0: raise ValueError(f'{vid}: body reconstruction mismatch {delta.max()}')
    used=set()
    equipment_sources={}
    native_equipment={}
    equipment_transforms={}
    for gear in layout.get('gear',[]):
        name=gear['slot']
        if name in used: raise ValueError(f'{vid}: duplicate slot {name}')
        used.add(name)
        if name not in TARGETS: raise ValueError(f'Unknown gear {name}')
        preserve_native_canvas=gear.get('preserveNativeCanvas',False)
        if not isinstance(preserve_native_canvas,bool):
            raise ValueError(f'{vid}: preserveNativeCanvas must be a boolean')
        flip_x=gear.get('flipX',False)
        if not isinstance(flip_x,bool) or flip_x and preserve_native_canvas:
            raise ValueError(f'{vid}: flipX must be boolean and cannot alter a preserved native canvas')
        gear_image=image
        source_path=None
        if gear.get('sourceFile'):
            source_path=(PROD/gear['sourceFile']).resolve()
            if not source_path.is_relative_to(PROD.resolve()):
                raise ValueError(f'{vid}: equipment source must stay inside the production folder')
            if not preserve_native_canvas:
                gear_image=clean(Image.open(source_path),gear.get('alphaCutoff',layout.get('alphaCutoff',16)))
            equipment_sources[gear['sourceFile']]=sha(source_path)
        path=folder/f'{name}.png'
        if preserve_native_canvas:
            if source_path is None:
                raise ValueError(f'{vid}: native canvas gear requires its own sourceFile')
            placement,evidence=native_canvas_placement(source_path,gear,width,height,ox,oy)
            shutil.copyfile(source_path,path)
            if sha(path)!=evidence['sourceSha256']:
                raise ValueError(f'{vid}: native canvas copy changed source bytes')
            native_equipment[name]=evidence
        else:
            piece,bbox=crop(gear_image,gear['crop'],primary=not gear.get('keepDisconnected',False),polygon=gear.get('polygon')); piece=piece.crop(bbox)
            if flip_x:
                piece=piece.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                equipment_transforms[name]={'flipX':True,'kind':'technical-registration-reflection'}
            a,b,c,d=gear.get('target',TARGETS[name])
            rotation=gear.get('rotationDegrees', -15 if name=='gauntlet-back' else 15 if name=='gauntlet-front'
                else -7 if name=='greave-back' else 7 if name=='greave-front' else 0)
            if rotation:
                piece=piece.rotate(rotation,Image.Resampling.BICUBIC,expand=True)
                rad=math.radians(rotation);cw=c*width;dh=d*height
                nw=abs(cw*math.cos(rad))+abs(dh*math.sin(rad));nh=abs(dh*math.cos(rad))+abs(cw*math.sin(rad))
                a+=(cw-nw)/(2*width);b+=(dh-nh)/(2*height);c=nw/width;d=nh/height
            piece.save(path)
            placement={'x':round(ox+a*width,5),'y':round(oy+b*height,5),
              'width':round(c*width,5),'height':round(d*height,5)}
        parts.append({'id':f'{vid}-{name}','variantId':vid,'slot':name,'name':gear.get('name',name),
            'src':f'/assets/user-variants/{vid}/{name}.png','bone':BONES[name],'z':gear.get('z',Z[name]),
            'placement':placement,'removable':True})
        if 'carriedWeaponEntryId' in gear:
            parts[-1]['carriedWeaponEntryId']=gear['carriedWeaponEntryId']
        records.append(asset_record(path))
    preview=Image.new('RGBA',(1024,1536))
    for part in sorted(parts,key=lambda p:(p['z'],list(BONES).index(p['slot']))):
        p=part['placement']; source=Image.open(ROOT/'public'/part['src'].lstrip('/')).convert('RGBA')
        resized=source.resize((max(1,round(p['width']*4)),max(1,round(p['height']*4))),Image.Resampling.LANCZOS)
        preview.alpha_composite(resized,(round(p['x']*4),round(p['y']*4)))
    preview.save(folder/'full.png'); records.append(asset_record(folder/'full.png'))
    sourcefile=PROD/'source'/reference['filename']; targetfile=PUBLIC/f"{reference['reference_id']}.webp"
    shutil.copyfile(sourcefile,targetfile)
    weapon_assets=[];weapon_entries=[]
    for i,weapon in enumerate(layout.get('weapons',[]),1):
        piece,bbox=crop(image,weapon['crop'],primary=not weapon.get('keepDisconnected',False),polygon=weapon.get('polygon'));piece=piece.crop(bbox)
        wid=f'user-{vid}-weapon-{i}';path=ROOT/'public/assets/produced-arsenal'/f'{wid}.png'
        path.parent.mkdir(parents=True,exist_ok=True);piece.save(path);record=asset_record(path);records.append(record)
        typ=weapon['type']; anchor='shoulder-cannon' if typ=='plasma-caster' else 'wrist-blades' if typ=='wristblades' else 'wrist-cannon' if typ=='wrist-cannon' else 'hand-grip'
        pivot=weapon.get('pivot',[.5,.5]);rigpivot={'x':161,'y':126} if typ=='plasma-caster' else {'x':193,'y':185} if typ in ['wristblades','wrist-cannon'] else {'x':218,'y':229}
        # Match the native-arsenal contract: soft alpha fringes do not enlarge
        # the registration bounds, while pivots and muzzles remain source pixels.
        wb=piece.getchannel('A').point(lambda alpha: 255 if alpha >= 128 else 0).getbbox()
        if not wb: raise ValueError(f'{vid}: weapon has no opaque silhouette')
        x0,y0,x1,y1=wb
        wa={'id':wid,'src':f'/assets/produced-arsenal/{wid}.png','width':piece.width,'height':piece.height,
           'bounds':{'x':x0,'y':y0,'width':x1-x0,'height':y1-y0},
           'pivot':{'x':pivot[0]*piece.width,'y':pivot[1]*piece.height},
           'pivotStatus':'source-kit-grip-working-registration',
           'registration':{'anchor':anchor,'rigPivot':rigpivot,'longSideRigPx':weapon.get('longSideRigPx',155 if typ in ['polearm','combistick','sword','heavy-melee'] else 90),
                'rotationDegrees':weapon.get('rotationDegrees',0),'status':'working-placement'},
           'sha256':record['sha256'],'bytes':record['bytes'],'referenceIds':[reference['reference_id']],
           'sourceUrls':[],'revisionOf':None,'artStatus':'generated-unvalidated','canonicalFidelity':'not-certified-1-to-1'}
        if 'flipX' in weapon:
            if not isinstance(weapon['flipX'],bool): raise ValueError(f'{vid}: flipX must be boolean')
            wa['registration']['flipX']=weapon['flipX']
        if 'shoulderBone' in weapon:
            if typ!='plasma-caster' or weapon['shoulderBone'] not in ('armBackUpper','armFrontUpper'):
                raise ValueError(f'{vid}: invalid native cannon shoulder')
            wa['registration']['shoulderBone']=weapon['shoulderBone']
        if typ in ['plasma-caster','rifle','energy-rifle','spear-gun','wrist-cannon']:
            muzzle=weapon.get('muzzle',[.95,.5]);wa['muzzle']={'x':muzzle[0]*piece.width,'y':muzzle[1]*piece.height}
        weapon_assets.append(wa)
        weapon_entries.append({'id':wid,'label':weapon.get('name',f'Arme {i}')+' · '+subject['label'],
            'family':typ,'character':subject['label'],'binding':{'kind':'weapon','id':typ},
            'referenceIds':[reference['reference_id']],'sourceUrls':[],'defaultAssetId':wid,
            'visuals':[{'assetId':wid,'role':'main','state':'default'}],'grouping':'single-component',
            'note':'Adaptation de la référence utilisateur '+reference['filename']+'. Arme séparée du personnage ; surfaces cachées et petits détails reconstruits. Calage de travail.',
            'artStatus':'generated-unvalidated','canonicalFidelity':'not-certified-1-to-1','balanceSource':'la-longue-chasse-game-design'})
    variant={'id':vid,'name':subject['label'],'referenceId':reference['reference_id'],
       'description':'; '.join(subject['visible_details'][:3])+'.',
       'fullBodySrc':f'/assets/user-variants/{vid}/full.png','referenceSrc':f"/assets/user-variants/{reference['reference_id']}.webp",
       'bindPoints':bind_points(ox,oy,width,height,anatomy_top),'artStatus':'generated-unvalidated',
       'fidelityNote':'Référence utilisateur conservée. '+reference['quality']+' Parties cachées/reconstituées : '+', '.join(subject['hidden_or_cropped'])+'. '+ '; '.join(layout.get('notes',[])),
       'defaultPartIds':[p['id'] for p in parts],'weaponEntryIds':[p['id'] for p in weapon_entries]}
    result={'variant':variant,'parts':parts,'weapons':weapon_entries,'weaponAssets':weapon_assets,
       'verification':{'id':vid,'sourceKitSha256':sha(kit),'equipmentSources':equipment_sources,'fullCrop':fullrect,'bodyCrop':bodyrect,
         'sourceBodySize':list(base.size),'bodyPartCount':15,'bodyReconstructionMaxRGBAError':0,
         'gearCount':len(layout.get('gear',[])),'weaponCount':len(weapon_entries),'assets':records,
         'artStatus':'generated-unvalidated','canonicalFidelity':'not-certified-1-to-1'}}
    if 'bodyHandSideBoundary' in layout:
        result['verification']['bodyHandSideBoundary']=layout['bodyHandSideBoundary']
    if 'bodyAnatomyTop' in layout:
        result['verification']['bodyAnatomyTop']=layout['bodyAnatomyTop']
    if 'bodyHeadPolygon' in layout:
        result['verification']['bodyHeadPolygon']=layout['bodyHeadPolygon']
    if native_equipment:
        result['verification']['nativeEquipment']=native_equipment
    if equipment_transforms:
        result['verification']['equipmentTransforms']=equipment_transforms
    write_json(PROD/'compiled'/f'{vid}.json',result)
    return result

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--only');parser.add_argument('--detect',action='store_true');args=parser.parse_args()
    (PROD/'layouts').mkdir(parents=True,exist_ok=True)
    inventory=json.loads((PROD/'reference-inventory.json').read_text())
    if args.detect:
        result={p.stem:components(clean(Image.open(p))) for p in (PROD/'generated').glob('*-kit.png')}
        write_json(PROD/'component-bounds.json',result);print(json.dumps(result));return
    built=[]
    for reference in inventory['references']:
        for subject in reference['subjects']:
            if args.only and subject['id']!=args.only: continue
            path=PROD/'layouts'/f"{subject['id']}.json"
            if not path.exists(): continue
            result=build_one(subject,reference,json.loads(path.read_text()));built.append(subject['id'])
    entries=[json.loads(p.read_text()) for p in sorted((PROD/'compiled').glob('*.json'))]
    write_json(ROOT/'app/game/data/userHunterVariants.json',{'schemaVersion':1,
       'variants':[e['variant'] for e in entries],'parts':[p for e in entries for p in e['parts']]})
    arsenal_path=ROOT/'app/game/data/producedArsenal.json';arsenal=json.loads(arsenal_path.read_text())
    for field,new_field in [('assets','weaponAssets'),('entries','weapons')]:
        arsenal[field]=[a for a in arsenal[field] if not a['id'].startswith('user-ref')]+[a for e in entries for a in e[new_field]]
    write_json(arsenal_path,arsenal)
    write_json(PROD/'verification.json',{'schemaVersion':1,'variantCount':len(entries),
       'bodyParts':sum(e['verification']['bodyPartCount'] for e in entries),'gearParts':sum(e['verification']['gearCount'] for e in entries),
       'weapons':sum(e['verification']['weaponCount'] for e in entries),'variants':[e['verification'] for e in entries]})
    print(json.dumps({'built':built,'totalVariants':len(entries),'totalParts':sum(len(e['parts']) for e in entries)},ensure_ascii=False))

if __name__=='__main__':main()
