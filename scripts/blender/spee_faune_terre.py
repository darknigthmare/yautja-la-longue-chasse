"""Blender model sources for the terrestrial hunts.
Run from the root with blender -b --factory-startup --threads 2 --python-exit-code 1
--python scripts/blender/spee_faune_terre.py -- tigresse-du-delta
Metric axes in the output match the other herd skins. Front is +Z, feet at Y=0.
"""
import json
import math
import struct
from pathlib import Path
import sys
import time

import numpy as np

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE / 'faune'))
from sculpt import Beast, V, rgb, mix, step, noise, fbm, build
from quadrupeds import eyes, locks, horn, grazer, tail
from paws import beast, rosettes

OUT = HERE.parents[1] / 'public/game/spee/terre'


def stripes(s, c):
    """Dark tapered stripes on the rib cage, rings down the tail and cheek bars."""
    x, y, z = s.p.T
    stripe = z * 48 + 2.4 * np.sin(y * 6 + z * 2) + 2 * noise(s.p, .10, 4)
    rib = step(.67, .92, np.cos(stripe) + .36 * np.sin(z * 32 + y * 14))
    vertical = step(.12, .36, y + .11 * np.sin(z * 33))
    belly = step(.6, .25, y) * .75
    c = mix(c, rgb('#f6e5c7'), belly * s.is_('body'))
    dark = rib * vertical * s.is_('body', 'neck')
    dark = np.maximum(dark, step(.38, .72, np.sin(64 * y - 9 * z)) * s.is_('leg') * .8)
    dark = np.maximum(dark, step(.30, .65, np.cos(61 * z + 42 * y)) * s.is_('tail'))
    cheek = step(.40, .80, np.sin(119 * y + 48 * x + 17 * z)) * step(.025, .09, x)
    dark = np.maximum(dark, cheek * s.is_('head'))
    c = mix(c, rgb('#fbefd8'), step(.96, 1.04, z) * s.is_('muzzle'))
    return mix(c, rgb('#211612'), dark)


def clouds(s, c):
    x, y, z = s.p.T
    u = s.p * V(1, 1, .77)
    contour = np.abs(np.sin(z * 24 + y * 7) + .65 * np.cos(x * 13 + y * 28) + 2 * noise(u, .10, 3) - 1)
    c = mix(c, rgb('#82532a'), step(.7, .16, contour) * .73)
    flank = step(.22, .08, np.abs(contour - .57))
    legs = step(.4, .75, np.cos(53 * y + 2 * np.sin(z * 44)))
    ring = step(.1, .75, np.sin(z * 36 + y * 35))
    return mix(c, rgb('#201915'), np.maximum.reduce([
        flank * s.is_('body', 'neck'), legs * s.is_('leg', 'head'), ring * s.is_('tail')]))


def tawny(s, c):
    y, z = s.p[:, 1], s.p[:, 2]
    black = step(-1.11, -1.24, z) * s.is_('tail') + s.is_('ear') * step(.5, .82, y)
    c = mix(c, rgb('#f0d7b6'), .75 * s.is_('muzzle'))
    return mix(c, rgb('#2a1c16'), black)


def mane(b):
    # Both the collar on the moving neck and the shorter ruff below the ears.
    b.loft([(0, .87, .43, .22, .29, .30), (0, .94, .64, .277, .32, .40),
            (0, 1.04, .81, .243, .24, .38)], 'mane', 'neck', .05)
    b.loft([(0, 1.04, .80, .20, .21, .29), (0, .985, .887, .19, .23, .255)],
           'mane', 'head', .033)
    locks(b, [(.17, .98, .51), (.26, 1.05, .65), (.234, .99, .77), (.206, 1.00, .84)],
          .286, .054, 15, 'mane', 'neck', out=.035, both=True, seed=2)
    locks(b, [(.16, .90, .70), (.137, .83, .78), (.060, .82, .88)], .28, .038, 14,
          'mane', 'neck', out=.025, both=True, seed=3)


def dark_mane(s, c):
    y = s.p[:, 1]
    fringe = step(.08, .74, fbm(s.p * V(1., .42, 1), .032, 5))
    dark = mix(rgb('#211716'), rgb('#68442a'), (.25 + .75 * step(.61, 1.26, y)) * fringe)
    return mix(c, dark, s.is_('mane') | ((s.p[:, 2]<-1.42) & s.is_('tail')))


def sand_mane(s, c):
    light = mix(rgb('#624428'), rgb('#c6975b'), .26 + .72 * fbm(s.p * V(1,.32,1), .043, 6))
    return mix(c, light, s.is_('mane'))


def cat(name):
    # back height, trunk length, chest depth, girth, paw, head and muzzle proportions
    dims = {
        'tigresse-du-delta': (.89, 1.36, .424, .40, 1.25, .139, .032, '#d68136', stripes),
        'ombre-du-salar': (.705, 1.10, .318, .285, 1.02, .087, .035, '#bc8756', tawny),
        'nebulosa': (.505, .76, .23, .205, 1.22, .076, .033, '#bf9658', clouds),
        'nuit-ronde': (.773, 1.10, .402, .38, 1.30, .133, .040, '#3c3128', rosettes(.091, '#100f0e', open_=False)),
        'solitaire-des-dunes': (1.095, 1.44, .44, .40, 1.18, .155, .033, '#d1a66b', sand_mane),
        'lionne': (.96, 1.32, .41, .36, 1.14, .135, .032, '#c78d47', tawny),
        'criniere-noire': (1.095, 1.44, .47, .426, 1.18, .159, .030, '#c39456', dark_mane),
    }
    H, L, depth, width, foot, w, tip, color, coat = dims[name]
    lion = name in ('criniere-noire','solitaire-des-dunes')
    cloud = name == 'nebulosa'
    y, z = H * 1.035, L * .648
    hz = z + 1.46 * w
    tail_len = 1.12 if cloud else .54 if name == 'nuit-ronde' else .78
    at = [(.0,.91,.048), (.21,.68,.038), (.47,.43,.037), (.78,.29,.034), (1.,.345,.027)]
    rings = [(0,H*height,-L*(.48+u*tail_len),r*H*(1.4 if cloud else 1)) for u,height,r in at]
    if lion:
        rings[-1] = (0,.37,-1.69,.048)
    body = beast(name, H, L, depth, width,
        dict(c=(y,z), r=(w,w*.965,w*1.04), tip=(y-H*.047,hz+tip), mw=w*.52, mh=w*.438,
             eye=max(.010,w*.155),eyeat=(.58,.22,.805),cheeks=.91,nose=.62,jaw=1.10),
        dict(t=foot,paw=foot,claw=.16,upper=1.04), rings,
        dict(at=(w*.685,y+w*.65,z-w*.17),tip=(w*.91,y+w*1.32,z-w*.19),wide=w*.75,blunt=.24),
        dict(base=color,under='#473d32' if name=='nuit-ronde' else '#f4ddbc',dark='#211915',
             eye='#be912c',nose='#342526' if name=='nuit-ronde' else '#72443b',pattern=coat),
        extra=mane if lion else None, neckw=.85, tuck=.19, voxel=H*.013)
    # Separate the tail's markings from the stripes over the shoulder and flanks.
    for segment in body.parts:
        if segment.bone in ('tail','tail1'):
            segment.tag='tail'
    return body


def brown():
    def hump(b):
        b.loft([(0,1.087,.142,.216,.13,.29),(0,1.188,.38,.26,.154,.28),
                (0,1.19,.603,.238,.14,.241)],'hump','root',.13)
    def silver(s,c):
        tone = .29 * step(.82,1.35,s.p[:,1]) * fbm(s.p,.058,3)
        return mix(c,rgb('#d5b68c'),tone)
    return beast('grand-dos',1.22,1.57,.711,.71,
        dict(c=(1.27,1.00),r=(.186,.155,.191),tip=(1.126,1.36),mw=.088,mh=.083,
             eye=.018,eyeat=(.59,.23,.848),cheeks=.89,nose=.85),
        dict(t=1.53,flat=.87,paw=1.15,claw=.88),[(0,1.01,-.74,.061),(0,.93,-.9,.05),(0,.86,-.91,.042)],
        dict(at=(.119,1.38,.934),tip=(.14,1.504,.934),wide=.123,blunt=.21),
        dict(base='#704629',under='#503319',eye='#643920',muzzle='#b1885e',pattern=silver,whisk=False),
        neck=(.31,.148),hair=dict(length=.081),extra=hump,tuck=.1)


def buffalo():
    def boss(b):
        # The paired bosses form a shield with a narrow cleft down the middle.
        horn(b, [(.087,1.505,1.18),(.19,1.462,1.21),(.39,1.335,1.198),
                 (.534,1.32,1.237),(.615,1.45,1.265),(.565,1.61,1.235),(.487,1.71,1.19)],
             .124, .006, sides=14, flat=.74)
        b.ball((.112,1.486,1.178), (.111,.102,.164), 'horn', 'head', sides=14)
    def worn(s,c):
        x,y,z = s.p.T
        ridge = np.sin(z*138 + 1.65*np.sin(x*11+y*13) + 2.4*noise(s.p,.027,6))
        shield = mix(rgb('#211b19'),rgb('#948472'),
                     step(.485,.121,x) * (.49 + .19*ridge + .24*fbm(s.p,.17,3)))
        return mix(c,shield,s.is_('horn'))
    return grazer('buffle',1.506,1.837,.86,.72,.765,(1.382,1.205),(.922,1.536),
            .163,.205,.135,.093,.017,.962,1.37,1.21,neck=(.387,.229),hump=.078,
            belly=.052,sag=.047,neckw=.684,voxel=.015,hoof=1.35,
            ears=dict(base=(.122,1.347,1.109),tip=(.384,1.192,1.053),wide=.162,turn=1.41),
            horns=boss,tailed=lambda b:tail(b,[(0,1.381,-.956,.042),(0,1.17,-1.051,.023),
                                               (0,.731,-1.062,.019)],tuft=(.34,.039)),
            look=dict(base='#392d25',under='#47392d',dark='#16110f',mane='#15100c',
                      muzzle='#221c1a',more=worn))


def crocodile(name):
    """Marine crocodile, caiman and alligator. The last two have a shorter, broader rostrum."""
    from small import scales
    b = Beast(name, .018)
    estuary = name == 'vieux-fitzroy'
    snout = 2.035 if estuary else 1.878
    narrow = .115 if estuary else .163
    b.hair = dict(length=0)
    b.bone('neck',(0,.417,.64))
    b.bone('head',(0,.46,1.08),'neck')
    b.bone('jaw',(0,.355,1.224),'head')
    b.loft([(0,.338,-1.233,.264,.198,.205),(0,.386,-.85,.352,.289,.258),
            (0,.389,-.236,.40,.30,.286),(0,.388,.387,.362,.28,.25),
            (0,.412,.81,.26,.23,.21)],'body','root',.05,power=2.24)
    b.loft([(0,.408,.589,.29,.232,.185),(0,.442,.874,.266,.192,.208),
            (0,.426,1.16,.232,.17,.138)],'neck','neck',.065)
    # Layered palate, raised nostrils, vertical pupils and socket ridges.
    b.loft([(0,.462,1.04,.223,.126,.118),(0,.465,1.29,.226,.108,.107),
            (0,.453,1.494,.178,.081,.079),(0,.42,snout-.234,narrow,.065,.062),
            (0,.418,snout-.099,narrow*1.04,.079,.065),(0,.41,snout,narrow*.67,.061,.041)],
           'head','head',.045,power=2.45)
    b.loft([(.106,.531,1.21,.067,.067),(.128,.544,1.315,.06,.085),
            (.111,.518,1.415,.046,.054)],'head','head',.04)
    b.loft([(0,.338,1.156,.194,.076,.083),(0,.29,1.398,.175,.057,.063),
            (0,.278,snout-.16,narrow*.87,.045,.045),(0,.281,snout-.033,narrow*.76,.041,.039)],
           'jaw','jaw',.012,power=2.43)
    eyes(b,(.164,.566,1.348),.032,color='iris')
    b.ball((.187,.57,1.363),(.008,.023,.009),'pupil','head')
    b.ball((.056,.487,snout-.077),(.022,.016,.034),'nostril','head')
    for n in range(13):
        t=n/12
        z=1.414+t*(snout-1.446)
        w=float(np.interp(z,[1.414,1.54,snout-.192,snout-.033],[.164,.142,narrow*.94,narrow*.83]))
        h=.058 if n%4 else .093
        b.tube([(w,.39-.012*t,z,.016),(w*.97,.393-h,z-.012,.0015)],
               'tooth','head',sides=6,steps=1)
        if n>1:
            b.tube([(w*.91,.309,z-.019,.015),(w*.934,.309+h*.89,z-.027,.0015)],
                   'tooth','jaw',sides=6,steps=1)
    # Flatten the tail in the sagittal plane, separate the four flexible sections.
    rear = [[(0,.35,-.955,.32,.256,.231),(0,.288,-1.47,.224,.205,.157)],
            [(0,.288,-1.431,.223,.21,.157),(0,.227,-2.116,.156,.162,.148)],
            [(0,.227,-2.078,.155,.166,.146),(0,.168,-2.92,.086,.117,.102)],
            [(0,.168,-2.88,.085,.12,.099),(0,.106,-3.503,.043,.082,.070),(0,.092,-3.926,.011,.021,.015)]]
    parent='root'
    for i,part in enumerate(rear):
        bone='tail'+(str(i) if i else '')
        b.bone(bone,part[0][:3],parent)
        b.loft(part,'tail',bone,.04)
        parent=bone
    # Dorsal scutes form two rows that converge towards the tip.
    for z in np.linspace(-3.55,.964,33):
        curve = [-3.55,-2.91,-2.1,-1.46,-1.04,-.48,.367,.89,1.]
        y = float(np.interp(z,curve,[.166,.27,.374,.485,.585,.671,.651,.618,.594]))
        width = float(np.interp(z,curve,[.0,.008,.047,.093,.132,.18,.158,.136,.096]))
        bone = ('tail3' if z<-2.9 else 'tail2' if z<-2.1 else 'tail1' if z<-1.47 else
                'tail' if z<-1.015 else 'root' if z<.735 else 'neck')
        for x in ([width,width*.318] if z>-.965 else [width]):
            outer = .027 if x>.112 else 0
            b.tube([(x,y-outer-.065,z,.056,.073),(x,y-outer+.029,z-.037,.034,.064),
                    (x,y-outer+.075,z-.071,.003,.022)],'scute',bone,sides=5,steps=1,both=x>.003)
    # Low walk. Front toes spread in a fan, splayed hind legs point further aft.
    for i,(z,sign) in enumerate(((.545,1),(-.787,-1))):
        hip = (.248,.37,z)
        knee = (.58,.243,z-sign*.194)
        toe = (.643,.066,z+.052)
        for j,f in ((i,-1),(i+2,1)):
            b.bone('leg'+str(j),V(f,1,1)*hip)
            b.bone('shin'+str(j),V(f,1,1)*knee,'leg'+str(j))
        shin='shin'+str(i+2)
        b.loft([(*hip,.146),(.438,.327,z-sign*.084,.144),(*knee,.103)],
               'leg','leg'+str(i+2),.055)
        b.loft([(*knee,.101),(.637,.143,z-.011,.075),(*toe,.073)],'leg',shin,.033)
        count=4 if i else 5
        for a in np.linspace(-.71,1,count):
            x=.643+.203*math.sin(a)
            far=toe[2]+.232*math.cos(a)
            b.tube([(*toe,.044),(x,.034,far,.021),(x+.009,.032,far+.028,.003)],
                   'leg',shin,sides=6,steps=2)
    s={'vieux-fitzroy':1.,'caiman':.428,'alligator':.60}[name]
    if s!=1:
        for p in b.parts:
            p.r*=s
            p.lo*=s
            p.hi*=s
            p.k*=s
        b.h*=s
        for p in b.extra:
            p['v']*=s
        for k,(o,parent) in b.bones.items():
            b.bones[k]=(o*s,parent)
    light,base,shade = {
        'vieux-fitzroy':('#d2b685','#706542','#2e3523'),
        'caiman':('#c7bb86','#737341','#343723'),
        'alligator':('#bcad8f','#53574b','#242c27')
    }[name]
    def paint(surface):
        p=surface.p/s
        x,y,z=p.T
        band = step(.254,.676,np.cos(z*11 + y*6 - 1.85*noise(p,.097,3)))
        dark = band*(.32+.51*step(-.815,-2.5,z)) + .15*noise(p,.021,1)
        tint = mix(rgb(base),rgb(shade),dark)
        c = mix(tint,rgb(light),step(.03,-.57,surface.n[:,1]) * step(.446,.26,y))
        c = scales(s*.039,.41)(surface,c)
        c = mix(c,rgb(shade),surface.is_('scute')*.75)
        c = mix(c,rgb('#f1e4b7'),surface.is_('tooth'))
        c = mix(c,rgb('#df9e23'),surface.is_('iris'))
        return mix(c,rgb('#14140e'),surface.is_('pupil','nostril'))
    b.paint=paint
    b.relief=lambda surface: s*.003*noise(surface.p,s*.018,4)
    return b


def make(name):
    if name in ('vieux-fitzroy','caiman','alligator'):
        return crocodile(name)
    source = {'grand-dos':brown,'buffle':buffalo}.get(name)
    return source() if source else cat(name)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[sys.argv.index('--')+1:]:
        start=time.monotonic()
        path=OUT/(name+'.glb')
        build(make(name),str(path),1024,levels=(7100,2150,506))
        # Count the actual mirrored, indexed triangles sent to the renderer.
        with path.open('rb') as src:
            _,_,_,length,_=struct.unpack('<5I',src.read(20))
            doc=json.loads(src.read(length))
        counts=[sum(doc['accessors'][p['indices']]['count']//3 for p in mesh['primitives'])
                for mesh in doc['meshes']]
        print('SPEE',name,counts,round(time.monotonic()-start,1),flush=True)
