"""Blender source for the world's regional animal skins, in metres (+Z forward).
blender -b --factory-startup --threads 2 --python-exit-code 1 \
  --python scripts/blender/spee_faune_regions.py -- maki-catta kangourou-roux
Use -- all to rebuild the whole series. All 3 LODs share a UV atlas and a rig.
"""
import json
import math
from pathlib import Path
import struct
import sys
import time

import numpy as np

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE / 'faune'))

from sculpt import Beast, V, rgb, mix, step, noise, fbm, build
from quadrupeds import horn, legs, grazer, tail, antlers, locks, neckhead, pillar_legs, eyes, trunk, wrinkles
from paws import beast, pointed, skull, bushy, furred

OUT = HERE.parents[1] / 'public/game/spee/terre'


def lemur(name):
    """Cathemeral brown lemur or ring-tailed lemur. Paint the tail by arc length."""
    catta = name == 'maki-catta'
    rufous = name == 'maki-roux'
    path = [(0,.207,-.151,.017),(0,.205,-.228,.020),(0,.249,-.290,.023),
            (0,.336,-.329,.024),(0,.431,-.343,.026),(0,.509,-.377,.028),
            (0,.561,-.432,.027),(0,.574,-.503,.026),(0,.550,-.571,.012)]
    if not catta:
        path = [(x,y-.35*(-z-.151),z,r*1.25) for x,y,z,r in path]

    def tail_colour(s, c):
        branch = np.asarray(path)[:,1:3]
        p = s.p[:,1:3]
        best = np.full(len(p),1e3)
        arc = np.zeros(len(p))
        length = 0
        for start,end in zip(branch,branch[1:]):
            d = end-start
            span = np.linalg.norm(d)
            t = np.clip(((p-start) @ d) / (span*span),0,1)
            dist = ((p-start-t[:,None]*d)**2).sum(axis=1)
            arc = np.where(dist<best,length+t*span,arc)
            best = np.minimum(best,dist)
            length += span
        if catta:
            edge = np.cos(26*math.pi*(arc/length+.0016*noise(s.p,.007,3)))
            return mix(c,mix(rgb('#f3e7d5'),rgb('#16151a'),step(-.23,.20,edge)),s.is_('plume'))
        return mix(c,rgb('#45342c'),s.is_('plume')*step(.14,.41,arc))

    def face(s,c):
        x,y,z = s.p.T
        dark = rgb('#1a181b')
        mask = s.is_('head','muzzle')
        radius = np.hypot((x-.023)/.018,(y-.290)/.020)
        if catta:
            c = mix(c,rgb('#ebe8da'),s.is_('ear','head','muzzle','leg','paw'))
            c = mix(c,dark,mask*np.maximum(step(1.19,.84,radius),step(.267,.276,z)))
            c = mix(c,rgb('#805f47'),s.is_('body')*step(.170,.248,y)*.53)
        else:
            c = mix(c,rgb('#beb1a1'),mask*step(1.45,.82,radius))
            c = mix(c,dark,mask*step(.207,.237,z)*step(.312,.30,y))
            if rufous:
                c = mix(c,rgb('#d77036'),mask*step(.276,.305,y)*step(.184,.213,z))
                brow = step(1.48,.95,radius)*step(.6,.91,radius)
                c = mix(c,rgb('#efd9b7'),mask*brow)
        return tail_colour(s,c)

    return beast(name,.233,.337,.107,.094,
        dict(c=(.281,.218),r=(.040,.038,.045),tip=(.265,.300),mw=.014,mh=.014,
             eye=.0103,eyeat=(.58,.22,.85),nose=1.36,cheeks=.69),
        dict(t=1.02,upper=1.06,flat=.87,paw=1.18),None,
        dict(at=(.029,.302,.211),tip=(.048,.334,.207),wide=.032,blunt=.43),
        dict(base='#8b8178' if catta else '#805645' if rufous else '#8a6447',under='#e9dfc9',eye='#ff9f15',
             inner='#cdb098',pattern=face,whisk=False),
        neck=(.058,.039),voxel=.00293,hair=dict(length=.012),tuck=.06,
        extra=lambda b:bushy(b,path,'plume'))


def dingo(name):
    def markings(s,c):
        x,y,z = s.p.T
        white = np.maximum(step(.155,.068,y)*s.is_('leg','paw'),step(-.67,-.74,z))
        c = mix(c,rgb('#f9e9cc'),white)
        return mix(c,rgb('#773a24'),s.is_('head')*step(.680,.719,z)*step(.70,.666,y))
    return beast(name,.604,.804,.25,.186,
        dict(c=(.667,.486),r=(.066,.071,.089),tip=(.625,.678),mw=.029,mh=.027,
             eye=.012,eyeat=(.61,.26,.84),cheeks=.65,nose=1.05),
        dict(t=.9,paw=1.05,claw=.25),
        [(0,.551,-.384,.032),(0,.48,-.491,.053),(0,.35,-.571,.059),
         (0,.28,-.638,.056),(0,.262,-.719,.037),(0,.276,-.786,.011)],
        dict(at=(.044,.702,.445),tip=(.067,.817,.433),wide=.087,blunt=.51),
        dict(base='#ce7836',under='#ede0c6',eye='#76430f',inner='#a96a49',
             pattern=markings,muzzle='#d2a374'),
        neck=(.128,.074),voxel=.0068,hair=dict(length=.039),tuck=.38)


def kangaroo(name):
    """High hips, massive thighs, long pes, free arms and a load-bearing tail."""
    forest = name == 'dorcopsis'
    scale,base = {'dorcopsis':(.483,'#804d31'),'kangourou-roux':(1,'#ac5934'), 'kangourou-gris':(.92,'#87796b'),
                  'wallaby-agile':(.625,'#bd8b5f')}[name]
    def pt(x,y,z):
        return tuple(scale*V(x,y,z))
    def rings(*points):
        return [tuple(np.asarray(p)*scale) for p in points]
    b=Beast(name,.0082*scale)
    b.loft(rings((0,.499,-.099,.129,.19,.16),(0,.64,-.025,.165,.211,.23),
                 (0,.796,.102,.127,.152,.206),(0,.96,.239,.143,.178,.134),
                 (0,1.022,.293,.123,.123,.12)), 'body','root',.05*scale)
    neckhead(b,pt(0,.977,.274),pt(0,1.23,.426))
    b.loft(rings((0,1.003,.282,.112,.129,.142),(0,1.141,.344,.082,.105,.094),
                 (0,1.232,.435,.070,.080,.08)),'neck','neck',.068*scale)
    skull(b,c=(1.249*scale,.475*scale),r=pt(.072,.074,.102),tip=(1.210*scale,.674*scale),
          mw=.047*scale,mh=.039*scale,eye=.016*scale,eyeat=(.75,.28,.66),cheeks=.69,
          nose=1.38,k=.038*scale)
    pointed(b,pt(.042,1.289,.433),pt(.102,1.401 if forest else 1.478,.385),.092*scale,.031*scale,.55,.42)
    # The two short forearms swing freely. Long hind feet plant simultaneously.
    arms=dict(hip=pt(.110,.981,.253),knee=pt(.141,.776,.206),
        top=rings((.094,.989,.234,.070,.12,.099),(.145,.892,.239,.051,.097,.077),
                  (.141,.776,.206,.037,.046,.039)),
        low=rings((.141,.777,.205,.037,.041,.045),(.153,.724,.273,.041,.046,.066),
                  (.166,.711,.392,.026,.032,.039)),
        foot=rings((.166,.703,.409,.026,.041,.032),(.163,.645,.439,.018,.036,.025)),
        hoof=False,kl=.028*scale,kf=.016*scale)
    haunch=dict(hip=pt(.122,.615,-.052),knee=pt(.142,.494,.174),
        top=rings((.106,.657,-.079,.115,.187,.18),(.132,.574,.052,.11,.185,.190),
                  (.143,.501,.171,.078,.115,.11)),
        low=rings((.141,.476,.164,.073,.102,.103),(.141,.344,.012,.062,.1,.104),
                  (.126,.221,-.071,.041,.07,.058),(.124,.098,-.11,.03,.072,.036),
                  (.124,.055,-.095,.032,.047,.045)),
        foot=rings((.124,.049,-.088,.032,.042,.037),(.123,.045,.054,.037,.039,.08),
                   (.124,.032,.183,.041,.032,.065),(.124,.022,.251,.017,.021,.028)),
        hoof=False,kl=.042*scale,kf=.018*scale)
    legs(b,arms,haunch,.051*scale)
    bushy(b,rings((0,.578,-.141,.131),(0,.424,-.309,.119),(0,.196,-.472,.083),
                  (0,.083,-.658,.065),(0,.057,-.892,.047),(0,.040,-1.082,.031),
                  (0,.044,-1.27,.011)),'plume')

    def markings(s,c):
        x,y,z = s.p.T/scale
        c = mix(c,rgb('#eadfc8'),s.is_('body','neck')*step(.16,.68,s.n[:,2]-.65*s.n[:,1]))
        if forest:
            c = mix(c,rgb('#f3d9b8'),step(-.883,-1.05,z))
        c = mix(c,rgb('#392d2b'),s.is_('paw')*step(.078,.208,z))
        stripe = step(.027,.011,np.abs(y-1.144-.163*z))*step(.445,.501,z)
        c = mix(c,rgb('#f2e7dd'),s.is_('head')*stripe)
        c = mix(c,rgb('#302322'),s.is_('ear')*step(1.37,1.47,y))
        if name == 'wallaby-agile':
            c = mix(c,rgb('#f2eadc'),s.is_('leg')*step(.045,.018,np.abs(y-.58-.6*z))*step(.13,-.055,z))
        return c

    return furred(b,base,under='#f6ead7',muzzle='#78523f',eye='#6d421e',
                  inner='#e1b695',pattern=markings,whisk=False)


def camelid(name):
    q = 1 if name == 'guanaco' else .812
    def mantle(s,c):
        x,y,z = s.p.T/q
        dark = step(1.70,1.83,y)*step(.70,.80,z)*s.is_('head')
        return mix(c,rgb('#504339') if q==1 else rgb('#b0764d'),dark)
    return grazer(name,1.154*q,1.173*q,.484*q,.43*q,.396*q,(1.714*q,.823*q),
        (1.635*q,1.048*q),.078*q,.092*q,.052*q,.040*q,.016*q,.852*q,.67*q,.71*q,
        neck=(.163*q,.102*q),neckw=.72,sag=.025*q,
        ears=dict(base=(.050*q,1.77*q,.803*q),tip=(.092*q,1.917*q,.752*q),wide=.072*q),
        tailed=lambda b:tail(b,[(0,1.056*q,-.589*q,.048*q),(0,.973*q,-.694*q,.044*q),
                               (0,.878*q,-.758*q,.033*q)],tuft=(.079*q,.045*q)),
        look=dict(base='#ac6938' if q==1 else '#c3854d',under='#f0e2cc',line=.42,ear='#c99064',
                  muzzle='#614738',hoof='#423324',more=mantle))


# Back height, length of barrel, relative chest, coat, rack scale, number of tines.
DEER = {
    'chital':       (.926,1.05,.43,'#a04d22',.85,2),
    'cerf-sika':    (.883,1.04,.45,'#8e4a25',.61,3),
    'cerf-elaphe':  (1.253,1.39,.485,'#884421',1.04,5),
    'wapiti':       (1.461,1.63,.504,'#95633c',1.14,5),
    'cerf-mulet':   (.997,1.16,.437,'#876853',.77,3),
    'sambar':       (1.337,1.54,.522,'#49362c',.821,2),
    'cerf-marais':  (1.165,1.234,.43,'#a34f24',.63,3),
    'cerf-pampa':   (.719,.85,.39,'#b07038',.43,2),
    'muntjac':      (.571,.734,.495,'#9b4c29',.239,1),
}


def stag(name):
    """Individual beam geometry at the brow, trez and crown."""
    h,length,depth,base,rack,points=DEER[name]
    short=name=='muntjac'
    mule=name=='cerf-mulet'
    spotted=name in ('chital','cerf-sika')
    beard=name in ('wapiti','sambar','cerf-elaphe')
    poll=(h*(1.245 if short else 1.301),length*.571)
    def crown(b):
        def p(x,y,z):
            return (.036*h+x*rack,poll[0]+h*.052+y*rack,poll[1]+z*rack)
        beam = [p(.045,.15,-.065),p(.14,.28,-.109),p(.192,.432,-.233),
                p(.211,.559,-.254),p(.165,.686,-.223)]
        tines = [(p(.045,.15,-.065),p(.049,.193,.037),p(.048,.292,.112)),
                 (p(.192,.432,-.233),p(.213,.533,-.183),p(.182,.626,-.084)),
                 (p(.14,.28,-.109),p(.161,.354,.024),p(.184,.473,.077)),
                 (p(.211,.559,-.254),p(.243,.601,-.302),p(.266,.665,-.37)),
                 (p(.185,.632,-.235),p(.194,.687,-.306),p(.183,.734,-.358))]
        if mule:
            # Dichotomous forks rather than the swept basket of a whitetail.
            beam=[p(.112,.113,-.066),p(.228,.186,-.085),p(.275,.35,-.10),p(.223,.494,-.115)]
            tines=[(beam[1],p(.23,.306,.047),p(.19,.475,.13)),
                   (beam[2],p(.262,.433,-.197),p(.224,.509,-.222)),
                   (p(.23,.306,.047),p(.23,.42,.015),p(.203,.504,.023))]
        if short:
            beam=[p(.044,.27,-.036),p(.083,.59,-.267),p(.059,.73,-.435)]
            tines=[(beam[0],p(.04,.375,.104))]
        antlers(b,p(0,0,0),beam,tines[:points],.024*h)
        if beard:
            locks(b,[(.008*h,1.186*h,.548*length),(.012*h,1.04*h,.482*length),
                     (.016*h,.952*h,.407*length)],.156*h,.079*h,22,
                  tag='mane',thick=h*.008,out=.04*h,back=-.027*h)

    def fur(s,c):
        x,y,z = s.p.T/h
        mask=s.is_('body','leg')
        if spotted:
            # Broken white rows follow the contour over shoulder and haunch.
            rows = y*17.8+.61*np.sin(z*5.8)
            col = z*10.4+np.floor(rows+.5)*.49
            spot = np.hypot((rows-np.round(rows))*.7, col-np.round(col))
            extra = step(.258,.149,spot+.24*(noise(s.p,h*.031,15)-.5))
            c=mix(c,rgb('#f9efce'),mask*extra*step(.644,.734,y)*step(.98,.942,y))
        if beard:
            c=mix(c,rgb('#412a21'),s.is_('neck','mane')*.68)
        if name=='cerf-marais':
            c=mix(c,rgb('#241918'),s.is_('leg')*step(.54,.433,y))
        rump=np.hypot((z+.60)/.131,(y-.805)/.177)
        c=mix(c,rgb('#e1c399') if beard else rgb('#eee3cb'),step(1.34,.9,rump)*mask)
        if name=='cerf-sika' or mule:
            c=mix(c,rgb('#201c19'),s.is_('tuft'))
        return c

    return grazer(name,h,length,depth*h,(depth-.056)*h,.322*h,poll,
        (poll[0]-.166*h,poll[1]+.258*h),.068*h,.077*h,.037*h,.035*h,.015*h**.61,
        .703*h,.632*h,.683*h,neck=(.195*h,.099*h),neckw=.633,voxel=.0108*h,
        ears=dict(base=(.052*h,poll[0]+.028*h,poll[1]-.023*h),
                  tip=((.224 if mule else .13)*h,poll[0]+(.205 if mule else .142)*h,poll[1]-.136*h),
                  wide=(.129 if mule else .085)*h),
        tailed=lambda b:tail(b,[(0,.91*h,-.541*length,.039*h),(0,.826*h,-.634*length,.045*h),
                               (0,.711*h,-.66*length,.025*h)],tuft=(.048*h,.036*h)),
        horns=crown,look=dict(base=base,under='#dec9a3',dark='#31231a',ear='#ccaa89',
                              more=fur,eyering='#dbae82',horn='#826241',mane='#392419'))


# H, trunk length, chest, width, colour, horn shape, horn span parameter.
HORNS = {
    'gazelle-dorcas': (.589,.712,.368,.252,'#ca925f','lyre',.232),
    'springbok':      (.783,.937,.401,.286,'#c18343','lyre',.365),
    'gazelle-mongole':(.845,.926,.418,.31,'#b89065','short',.250),
    'saiga':          (.726,.884,.433,.333,'#c9965b','short',.282),
    'koudou':         (1.468,1.622,.434,.303,'#988279','spiral',1.053),
    'oryx':           (1.221,1.442,.440,.337,'#a99379','spear',.927),
    'oryx-arabie':    (1.017,1.151,.461,.347,'#e1d7c6','spear',.810),
    'tahr':           (.903,1.088,.503,.40,'#86644a','arc',.294),
    'bharal':         (.872,1.009,.489,.36,'#736d62','wide',.598),
    'bighorn':        (1.013,1.157,.495,.39,'#876451','curl',.81),
    'argali':         (1.128,1.315,.443,.39,'#9b7954','curl',.94),
}


def antelope(name):
    """Independent paths for each horn family and the shoulder mantle of the tahr."""
    h,length,depth,width,base,type_,r=HORNS[name]
    mountain=type_ in ('wide','arc','curl')
    nose=name=='saiga'
    y=(1.174 if mountain else 1.303)*h
    z=.590*length
    def headgear(b):
        def p(x,dy,dz):
            return (.044*h+x*r,y+.05*h+dy*r,z-.023*h+dz*r)
        w=.027*h
        if type_=='spiral':
            points=[p(.062+.218*t-.063*math.cos(10*t),t,-.35*t+.069*math.sin(10*t))
                    for t in np.linspace(0,1,25)]
            w=.037*h
        elif type_=='spear':
            points=[p(0,0,0),p(.035,.22,-.084),p(.079,.657,-.28),p(.107,.946,-.444)]
        elif type_=='lyre':
            points=[p(0,0,0),p(.074,.21,-.076),p(.225,.596,-.264),p(.20,.831,-.29),p(.092,.956,-.213)]
        elif type_=='short':
            points=[p(0,0,0),p(.044,.27,-.054),p(.132,.67,-.292),p(.084,.94,-.361)]
        elif type_=='wide':
            points=[p(0,0,0),p(.172,.127,-.107),p(.443,.129,-.186),p(.584,.04,-.304),p(.612,-.21,-.423)]
            w=.071*h
        elif type_=='curl':
            points=[p(.27*t,.193*math.sin(1.34+t*5.45)-.169,
                       .202*math.cos(1.34+t*5.45)-.058) for t in np.linspace(0,1,24)]
            w=.082*h
        else:
            points=[p(0,0,0),p(.156,.34,-.092),p(.302,.499,-.439),p(.334,.307,-.939)]
            w=.049*h
        horn(b,points,w,w*.105,ribs=22,sides=12,flat=1.09)
        if nose:
            # Inflated and ventrally directed nasal vestibule on the saiga.
            b.loft([(0,y-.037*h,z+.151*h,.067*h,.071*h,.08*h),
                    (0,y-.141*h,z+.268*h,.074*h,.102*h,.073*h),
                    (0,y-.237*h,z+.277*h,.054*h,.053*h,.06*h)],'snout','head',.045*h)
        if name=='tahr':
            locks(b,[(.012*h,1.117*h,.434*length),(.012*h,1.01*h,.333*length),
                     (.012*h,.934*h,.142*length)],.368*h,.204*h,42,
                  tag='mane',thick=h*.019,out=.077*h,back=-.064*h)
    def marks(s,c):
        x,up,along = s.p.T/h
        light=rgb('#e9decc')
        black=rgb('#2c2321')
        face=s.is_('head','muzzle')
        trunk=s.is_('leg','body')
        c=mix(c,light,step(.146,.063,np.hypot((along+.597)*.79,up-.821))*trunk)
        if type_=='spear':
            c=mix(c,light,face)
            c=mix(c,black,face*np.maximum(step(.033,.021,x),
                  step(.033,.016,np.abs(up+.418*along-1.602))))
            c=mix(c,black,step(.717,.635,up)*trunk*step(.38,.477,up))
            c=mix(c,black,s.is_('tuft','mane'))
        if type_=='lyre':
            stripe=step(.044,.023,np.abs(up-.718+.028*along))
            c=mix(c,rgb('#6d3926'),trunk*stripe*step(.453,.296,np.abs(along)))
            c=mix(c,light,face*step(1.361,1.308,up))
            c=mix(c,black,face*step(.018,.009,np.abs(up+.487*along-1.618)))
        if type_=='spiral':
            stripes=np.sin(40*along+7*up+np.sin(up*14)*.36)
            c=mix(c,light,step(.84,.988,stripes)*trunk*step(.55,.65,up))
            c=mix(c,light,step(.022,.008,np.abs(up+.58*x-1.303))*face)
        if name=='bharal':
            c=mix(c,black,step(.044,.021,np.abs(up-.607))*trunk)
        if nose:
            c=mix(c,rgb('#b67c56'),s.is_('snout'))
            c=mix(c,black,step(.026,.013,np.hypot(up-1.066,x-.033))*s.is_('snout'))
        return c
    weight=.83 if mountain else .69 if type_=='spear' else .582
    bushy_tail=type_ in ('spiral','spear')
    return grazer(name,h,length,depth*h,(depth-.048)*h,width*h,(y,z),
        (y-.174*h,z+.255*h),.068*h,.078*h,.037*h,.035*h,.015*h**.61,
        (.668 if mountain else .704)*h,weight*h,(weight+.045)*h,
        neck=((.221 if mountain else .151)*h,.093*h),neckw=.65,voxel=.0104*h,
        ears=dict(base=(.052*h,y+.022*h,z-.049*h),
                  tip=(.167*h,y+.094*h,z-.141*h),wide=.097*h),
        tailed=lambda b:tail(b,[(0,.902*h,-.523*length,.027*h),
                               (0,.803*h,-.637*length,.018*h),
                               (0,(.467 if bushy_tail else .74)*h,-.685*length,.018*h)],
                            tuft=((.171 if bushy_tail else .064)*h,.044*h)),
        horns=headgear,look=dict(base=base,under='#eee5cf',dark='#241b17',ear='#d8bea5',
                         more=marks,eyering='#e5c599',horn='#bfa076' if nose else '#433529',
                         mane='#593925',legs='#352d29' if name=='bharal' else None))


def little_cat(name):
    """The ear brushes must survive the middle and distant mesh."""
    def tips(b):
        b.tube([(.079,.637,.348,.0053),(.087,.664,.342,.004),
                (.094,.687,.332,.0008)],'brush','earL',sides=6)
    def marks(s,c):
        dark = rgb('#21171a')
        c=mix(c,dark,s.is_('brush','ear'))
        x,y,z=s.p.T
        return mix(c,dark,s.is_('head')*step(.006,.003,np.abs(y+.446*z-.677))*step(.39,.429,z))
    return beast(name,.476,.657,.194,.151,
        dict(c=(.50,.406),r=(.061,.064,.071),tip=(.46,.515),mw=.025,mh=.025,
             eye=.0118,eyeat=(.64,.21,.76),cheeks=.98,nose=.91),
        dict(t=1.09,paw=1.11),
        [(0,.42,-.313,.026),(0,.347,-.413,.028),(0,.222,-.452,.026),
         (0,.176,-.498,.021),(0,.182,-.573,.011)],
        dict(at=(.042,.541,.378),tip=(.078,.64,.349),wide=.068,blunt=.43),
        dict(base='#b36338',under='#e9cdab',eye='#a67f31',inner='#9c7d61',
             pattern=marks,muzzle='#ead8ba'),
        extra=tips,neck=(.093,.062),voxel=.0048,tuck=.37)


def maned_wolf(name):
    def marks(s,c):
        y,z=s.p[:,1],s.p[:,2]
        c=mix(c,rgb('#f5e5ce'),step(-.759,-.814,z))
        c=mix(c,rgb('#201713'),s.is_('neck')*step(.98,1.067,y)*.72)
        return mix(c,rgb('#35201d'),s.is_('head')*step(.738,.827,z))
    def cape(b):
        locks(b,[(.008,1.167,.482),(.007,1.058,.293),(.007,.951,.133)],
              .148,.081,28,tag='neck',thick=.008,out=.048,back=.129)
    return beast(name,.946,1.02,.342,.266,
        dict(c=(1.143,.661),r=(.078,.084,.093),tip=(1.035,.888),mw=.029,mh=.032,
             eye=.013,eyeat=(.615,.18,.839),cheeks=.81,nose=1.1),
        dict(t=.68,paw=1.16,upper=1.0,claw=.34),
        [(0,.829,-.464,.038),(0,.75,-.621,.074),(0,.657,-.711,.072),
         (0,.59,-.823,.063),(0,.56,-.938,.026)],
        dict(at=(.048,1.185,.609),tip=(.113,1.367,.589),wide=.119,blunt=.39),
        dict(base='#bd542a',under='#dcb48c',eye='#875217',inner='#d8b595',legs='#35211b',
             knee=.59,pattern=marks,muzzle='#291e1a'),
        neck=(.161,.096),voxel=.0097,hair=dict(length=.05),tuck=.34,extra=cape)


def runner(name):
    hare=name=='lievre'
    h=.328 if hare else .492
    def marks(s,c):
        x,y,z=s.p.T/h
        if hare:
            return mix(c,rgb('#211a1b'),step(1.669,1.819,y)*s.is_('ear'))
        c = mix(c,rgb('#eee5cd'),s.is_('body','leg')*step(.66,.723,-z)*step(.75,.671,y))
        c = mix(c,rgb('#331f1c'),s.is_('body')*step(.055,.016,np.abs(y-.803))*step(.52,.675,-z))
        return c
    ears = 1.913 if hare else 1.486
    return beast(name,h,1.424*h,.515*h,.416*h,
        dict(c=(1.095*h,.829*h),r=(.147*h,.159*h,.168*h),tip=(1.012*h,1.146*h),
             mw=.077*h,mh=.069*h,eye=.027*h,eyeat=(.855,.247,.549),cheeks=.99,nose=1),
        dict(t=1.057,paw=1.204,upper=1.263,flat=.943,xb=.135*h),
        [(0,.764*h,-.727*h,.042*h),(0,.745*h,-.839*h,.068*h),(0,.749*h,-.91*h,.052*h)],
        dict(at=(.083*h,1.184*h,.759*h),tip=(.173*h,ears*h,.55*h),wide=.174*h,blunt=.213),
        dict(base='#927252' if hare else '#786652',under='#efdfc4',eye='#6d4c25',
             inner='#a6856b',pattern=marks,muzzle='#c8ad93',legs='#b48458',knee=.41),
        neck=(.233*h,.153*h),voxel=.0114*h,tuck=.22)


def arboreal(name):
    return beast(name,.263,.408,.157,.128,
        dict(c=(.267,.257),r=(.052,.057,.055),tip=(.24,.348),mw=.020,mh=.018,
             eye=.012,eyeat=(.656,.15,.754),cheeks=.99,nose=1.22),
        dict(t=1.268,paw=1.1,flat=.79,claw=.46),
        [(0,.209,-.187,.024),(0,.162,-.289,.025),(0,.098,-.423,.022),
         (0,.095,-.536,.020),(0,.176,-.571,.019),(0,.212,-.512,.013)],
        dict(at=(.041,.292,.219),tip=(.059,.321,.196),wide=.046,blunt=.15),
        dict(base='#915327',under='#e0b979',eye='#492906',inner='#be9a76',
             muzzle='#976b48',legs='#513825',knee=.31),
        neck=(.078,.052),voxel=.00384,tuck=.13)


def aardvark(name):
    return beast(name,.564,1.051,.389,.39,
        dict(c=(.391,.561),r=(.103,.091,.119),tip=(.271,.876),mw=.042,mh=.04,
             eye=.0117,eyeat=(.844,.143,.59),cheeks=.38,nose=1.74),
        dict(t=1.66,paw=1.49,flat=.98,claw=.919,upper=1.103),
        [(0,.409,-.477,.11),(0,.273,-.649,.093),(0,.143,-.821,.067),
         (0,.084,-.999,.041),(0,.054,-1.152,.019)],
        dict(at=(.055,.44,.487),tip=(.101,.645,.362),wide=.103,blunt=.292),
        dict(base='#945f4a',under='#bb8e75',eye='#492906',inner='#b97465',
             muzzle='#ab7663',legs='#704936',knee=.48,whisk=False,claw='#e1b779'),
        neck=(.131,.099),voxel=.00849,hair=dict(length=.012),tuck=.08,rumpy=.049)


def bos(name):
    small=name=='anoa'
    h,length=(.944,1.26) if small else (1.824,2.284)
    def horns(b):
        if small:
            horn(b,[(.066,.987,.704),(.086,1.082,.616),(.121,1.224,.487)],.038,ribs=11)
        else:
            horn(b,[(.109,1.94,1.38),(.241,1.988,1.347),(.382,2.172,1.28),
                    (.342,2.371,1.337),(.256,2.442,1.424)],.088,.011,ribs=5)
    def paint(s,c):
        if not small:
            x,y,z = s.p.T
            c=mix(c,rgb('#dfc7a6'),s.is_('horn')*step(.347,.254,x)*step(2.435,2.342,y))
            c=mix(c,rgb('#e5d7c3'),s.is_('leg')*step(.712,.614,y))
            c=mix(c,rgb('#ab8e64'),s.is_('head')*step(1.862,1.924,y))
        return c
    return grazer(name,h,length,.552*h,.489*h,.487*h,(1.018*h,.59*length),
        (.806*h,.59*length+.252*h),.107*h,.119*h,.077*h,.054*h,.016*h**.65,
        .612*h,.89*h,.95*h,neck=(.261*h,.165*h),neckw=.69,voxel=.01042*h,
        ears=dict(base=(.088*h,.984*h,.563*length),
                  tip=(.20*h,.983*h,.477*length),wide=.097*h),
        tailed=lambda b:tail(b,[(0,.872*h,-.54*length,.027*h),(0,.741*h,-.68*length,.022*h),
                                (0,.396*h,-.68*length,.017*h)],tuft=(.122*h,.054*h)),
        hump=(.018 if small else .062)*h,humpat=.656,belly=.042*h,hoof=1.17,horns=horns,
        look=dict(base='#312726' if small else '#392825',under='#433933',dark='#191717',
                  ear='#917262',more=paint,eyering='#7b6a58',horn='#604e37',muzzle='#332e2b'))


def camel(name):
    def saddle(b):
        b.loft([(0,1.781,-.684,.184,.174,.26),(0,1.865,-.28,.302,.35,.258),
                (0,1.754,.224,.260,.202,.176)],'body','root',.131)
        b.loft([(0,1.64,.681,.196,.24,.209),(0,1.578,.938,.181,.22,.186),
                (0,1.877,1.237,.157,.194,.141)],'neck','neck',.124)
        locks(b,[(.004,2.017,-.501),(.005,2.219,-.294),(.005,2.004,.095)],
              .231,.172,52,tag='mane',bone='root',thick=.018,out=.098,back=.06)
    return grazer(name,1.816,1.964,.784,.687,.657,(2.177,1.402),
                  (2.079,1.777),.107,.127,.067,.067,.018,1.259,1.05,1.196,
                  neck=(.174,.161),neckw=.764,voxel=.0166,sag=.036,hoof=1.42,
                  ears=dict(base=(.077,2.226,1.361),tip=(.100,2.344,1.313),wide=.078),
                  tailed=lambda b:tail(b,[(0,1.654,-1.011,.052),(0,1.436,-1.272,.031),
                                         (0,1.066,-1.283,.022)],tuft=(.201,.051)),
                  extra=saddle,look=dict(base='#b67742',under='#dcb48c',dark='#624631',
                                        ear='#956849',mane='#7d4a25',hoof='#72482f',muzzle='#9e704d'))


def javan_pig(name):
    def ornaments(b):
        b.loft([(.059,.669,.641,.045,.044,.058),(.067,.645,.692,.038,.033,.039)],
               'wart','head',.012)
        horn(b,[(.047,.505,.814),(.093,.523,.826),(.108,.591,.796)],.017,.002)
        locks(b,[(.003,.846,.310),(.004,.917,.106),(.003,.815,-.273)],
              .096,.087,26,tag='mane',bone='root',thick=.009,out=.046,back=.086)
    return grazer(name,.838,1.146,.453,.424,.389,(.681,.552),(.479,.877),.095,.123,
                  .054,.049,.012,.498,.704,.844,neck=(.235,.126),neckw=.784,voxel=.0081,
                  ears=dict(base=(.072,.718,.547),tip=(.164,.832,.439),wide=.129),
                  tailed=lambda b:tail(b,[(0,.724,-.622,.021),(0,.646,-.735,.017),
                                         (0,.512,-.761,.012)],tuft=(.061,.026)),
                  extra=ornaments,hump=.046,
                  look=dict(base='#4b352a',under='#725541',dark='#281f1b',ear='#ae775c',
                            horn='#edcf9f',mane='#2b201b',muzzle='#705443'))


def asian_elephant(name):
    """Convex back, twin forehead domes, folded ears and short tusks."""
    b=Beast(name,.026)
    trunk(b,[(-1.39,1.917,.312,.35,.389),(-1.053,1.956,.646,.579,.716),
             (-.45,1.987,.732,.762,.794),(.178,1.988,.757,.727,.803),
             (.789,1.914,.624,.62,.739),(1.113,1.916,.354,.386,.524)],k=.191)
    neckhead(b,(0,2.143,.847),(0,2.34,1.354))
    b.loft([(0,2.151,.798,.474,.592,.587),(0,2.243,1.319,.345,.403,.492)],
           'neck','neck',.221)
    b.loft([(0,2.379,1.285,.349,.377,.432),(0,2.287,1.58,.351,.369,.439),
            (0,1.997,1.849,.223,.227,.249)],'head','head',.165)
    b.loft([(.149,2.578,1.28,.152,.206,.211),(.138,2.511,1.529,.161,.219,.246)],
           'head','head',.078)
    trunk_path = [(0,2.034,1.844,.225),(0,1.748,1.963,.168),(0,1.431,2.019,.148),
                  (0,1.078,2.034,.127),(0,.791,2.084,.108),(0,.491,2.113,.09),
                  (0,.264,2.178,.075),(0,.240,2.308,.061)]
    for i,p in enumerate(trunk_path[:-1]):
        bone=f'trunk{i}'
        b.bone(bone,p[:3],'head' if i==0 else f'trunk{i-1}')
        b.loft(trunk_path[i:i+2],'trunk',bone,.087 if not i else .039)
    eyes(b,(.31,2.233,1.734),.027)
    horn(b,[(.136,1.954,1.58),(.202,1.691,1.997),(.23,1.597,2.312)],
         .062,.014,tag='tusk',sides=14)
    for e,side in (('L',1),('R',-1)):
        b.bone('ear'+e,(.302*side,2.449,1.292),'head')
    fold=[]
    for u in np.linspace(0,1,13):
        row=[]
        upper=2.57+.137*math.sin(math.pi*u)-.122*u
        lower=2.046-.431*math.sin(math.pi*(.29+u*.676))
        for w in np.linspace(0,1,10):
            x=.316+u*(.481-.107*w)
            z=1.316-u*(.544+.118*w)+.044*math.sin(11*w)*u
            row.append((x,upper+(lower-upper)*w,z))
        fold.append(row)
    b.sheet(fold,'ear','earL',.027)
    pillar_legs(b,.733,-.879,.393,1.509,.238,.246,.146)
    tail(b,[(0,2.078,-1.378,.047),(0,1.625,-1.637,.036),
            (0,.751,-1.661,.024)],tuft=(.282,.053))
    def skin(s):
        x,y,z = s.p.T
        c=rgb('#726c64')*(.71+.52*fbm(s.p,.584,7))[:,None]
        freckles=step(.578,.696,fbm(s.p,.044,4))
        c=mix(c,rgb('#c68978'),s.is_('ear','trunk')*freckles*step(1.181,1.854,y))
        c=mix(c,rgb('#523d30'),s.is_('trunk')*(.3+.28*np.sin((y-z*.181)*109)))
        c=mix(c,rgb('#40352c'),s.is_('tuft','hoof'))
        c=mix(c,rgb('#e2d4b2'),s.is_('tusk'))
        return mix(c,rgb('#2b1d13'),s.is_('eye'))
    b.paint=skin
    b.relief=wrinkles(.105,.006)
    return b


MODELS = {
    lemur: 'maki-catta maki-brun maki-roux',
    kangaroo: 'kangourou-roux kangourou-gris wallaby-agile dorcopsis',
    dingo: 'dingo',
    camelid: 'guanaco vigogne',
    stag: ' '.join(DEER),
    antelope: ' '.join(HORNS),
    little_cat: 'caracal',
    maned_wolf: 'loup-criniere',
    runner: 'lievre mara',
    arboreal: 'kinkajou',
    aardvark: 'orycterope',
    bos: 'gaur anoa',
    camel: 'dromadaire',
    javan_pig: 'sanglier-java',
    asian_elephant: 'elephant-asie',
}
catalog = {name: fn for fn, items in MODELS.items() for name in items.split()}

if __name__ == '__main__':
    OUT.mkdir(parents=True,exist_ok=True)
    names = sys.argv[sys.argv.index('--')+1:]
    for name in (catalog if names == ['all'] else names):
        start=time.monotonic()
        path=OUT/(name+'.glb')
        build(catalog[name](name),str(path),1024,levels=(6900,2090,478))
        with path.open('rb') as src:
            _,_,_,length,_=struct.unpack('<5I',src.read(20))
            doc=json.loads(src.read(length))
        counts=[sum(doc['accessors'][p['indices']]['count']//3 for p in mesh['primitives'])
                for mesh in doc['meshes']]
        print('SPEE',name,counts,round(time.monotonic()-start,1),flush=True)
