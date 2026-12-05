"""Calibrate modular placements from observed equipped sprites, without repainting.

Every rectangle is in the immutable 1536x1024 generated sheet. The body center
and baseline align the equipped left figure to the bald center figure. Gear
targets compensate the builder's rotation expansion. Only this agent's layouts
and per-variant compiled outputs are affected; no aggregate manifest write.
"""
from pathlib import Path
import json, math, importlib.util
ROOT=Path(__file__).resolve().parents[3]
PROD=ROOT/'production/user-variants-20261205'
spec=importlib.util.spec_from_file_location('pipeline',ROOT/'scripts/build-user-variants-20261205.py')
p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)

NATIVE={
'ref11-silver-reference-sheet':(242,934,{
 'mask':[177,12,130,177], 'dreads':[146,46,194,225], 'shoulder-back':[102,174,90,93], 'shoulder-front':[289,173,93,94],
 'chest':[166,193,141,174], 'gauntlet-back':[33,337,93,173], 'gauntlet-front':[344,337,101,175],
 'belt':[162,371,165,148], 'thigh-armor-back':[128,435,99,173], 'thigh-armor-front':[254,434,103,170],
 'knee-back':[136,626,72,78], 'knee-front':[278,625,72,80], 'greave-back':[124,676,80,224], 'greave-front':[278,676,89,224]}),
'ref12-crowned-cyber-hunter':(260,858,{
 'mask':[200,12,130,171], 'dreads':[171,67,181,160], 'shoulder-back':[114,179,94,143], 'shoulder-front':[315,176,103,147],
 'chest':[185,209,146,183], 'gauntlet-back':[52,307,98,133], 'gauntlet-front':[372,309,95,131],
 'belt':[171,370,180,118], 'thigh-armor-back':[149,417,106,170], 'thigh-armor-front':[280,416,107,171],
 'greave-back':[131,574,104,219], 'greave-front':[286,574,109,219], 'foot-armor-back':[98,780,118,84],
 'foot-armor-front':[307,779,124,84], 'backpack':[128,76,290,233]}),
'ref13-silhouette-a':(261,968,{
 'mask':[208,56,107,151], 'dreads':[80,5,362,363], 'shoulder-back':[105,213,94,92], 'shoulder-front':[332,210,90,93],
 'chest':[175,212,176,214], 'gauntlet-back':[45,361,85,109], 'gauntlet-front':[390,357,82,117],
 'belt':[165,420,188,198], 'thigh-armor-back':[147,589,80,86], 'thigh-armor-front':[296,589,80,86],
 'knee-back':[154,643,61,54], 'knee-front':[305,643,61,54],
 'greave-back':[125,711,93,196], 'greave-front':[306,710,96,196]}),
'ref13-silhouette-b':(241,908,{
 'mask':[187,27,112,219], 'dreads':[59,0,368,301], 'shoulder-back':[103,194,94,86], 'shoulder-front':[301,194,88,84],
 'chest':[152,227,185,173], 'gauntlet-back':[37,276,95,188], 'gauntlet-front':[365,347,73,111],
 'belt':[160,380,165,180], 'knee-back':[138,591,91,92], 'knee-front':[281,591,90,92],
 'greave-back':[119,653,92,198], 'greave-front':[280,653,89,198]}),
'ref13-silhouette-c':(294,874,{
 'dreads':[192,44,201,245], 'shoulder-back':[152,155,91,123], 'shoulder-front':[365,159,94,120],
 'chest':[198,224,190,144], 'gauntlet-back':[85,326,81,135], 'gauntlet-front':[410,324,97,135],
 'belt':[184,356,219,206], 'thigh-armor-back':[167,409,113,179], 'thigh-armor-front':[307,409,111,179],
 'greave-back':[165,637,107,203], 'greave-front':[333,637,105,203], 'knee-back':[180,568,84,86], 'knee-front':[340,568,84,86]}),
'ref13-silhouette-d':(258,933,{
 'mask':[204,70,113,151], 'dreads':[57,53,398,278], 'shoulder-back':[86,193,122,130], 'shoulder-front':[308,190,126,133],
 'chest':[169,218,191,185], 'gauntlet-back':[38,344,97,135], 'gauntlet-front':[375,347,96,137],
 'belt':[170,390,185,63], 'loincloth':[216,448,91,157], 'thigh-armor-back':[135,437,78,174], 'thigh-armor-front':[307,437,78,174],
 'knee-back':[136,613,84,94], 'knee-front':[298,613,85,94], 'greave-back':[117,685,93,191], 'greave-front':[304,685,97,191]}),
'ref13-silhouette-e':(256,944,{
 'mask':[202,33,117,166], 'dreads':[137,15,236,342], 'shoulder-back':[106,190,99,115], 'shoulder-front':[326,187,86,118],
 'chest':[166,214,180,167], 'gauntlet-back':[59,345,82,116], 'gauntlet-front':[379,345,82,121],
 'belt':[167,379,177,199], 'knee-back':[142,609,77,92], 'knee-front':[301,609,75,92],
 'greave-back':[122,702,84,179], 'greave-front':[308,701,80,181]}),
'ref13-silhouette-f':(263,944,{
 'mask':[196,17,144,61], 'dreads':[137,54,252,268], 'shoulder-back':[100,188,100,116], 'shoulder-front':[328,181,104,121],
 'chest':[180,220,169,177], 'gauntlet-back':[48,339,96,134], 'gauntlet-front':[385,345,97,132],
 'belt':[175,391,191,239], 'thigh-armor-back':[139,438,87,159], 'thigh-armor-front':[307,436,86,161],
 'greave-back':[124,685,92,190], 'greave-front':[309,682,92,194]}),
'ref14-blue-black-ornate':(245,954,{
 'mask':[182,9,130,165], 'dreads':[111,27,269,513], 'shoulder-back':[45,181,129,117], 'shoulder-front':[332,178,101,119],
 'chest':[170,181,149,250], 'gauntlet-back':[22,341,108,149], 'gauntlet-front':[365,343,94,147],
 'belt':[176,413,159,330], 'thigh-armor-back':[125,465,101,190], 'thigh-armor-front':[292,469,90,183],
 'greave-back':[117,694,89,187], 'greave-front':[297,694,102,192]}),
'ref15-dark-maroon-blade':(245,931,{
 'mask':[174,12,130,177], 'dreads':[134,46,203,255], 'shoulder-back':[91,179,73,91], 'shoulder-front':[302,153,138,150],
 'chest':[159,202,177,150], 'gauntlet-back':[27,297,100,173], 'gauntlet-front':[345,299,110,190],
 'belt':[155,356,178,329], 'thigh-armor-back':[114,425,99,191], 'thigh-armor-front':[274,425,99,194],
 'greave-back':[96,644,104,221], 'greave-front':[288,642,99,223], 'foot-armor-back':[61,848,112,89], 'foot-armor-front':[314,848,114,89]}),
'ref16-phantom':(245,955,{
 'mask':[171,15,140,169], 'dreads':[150,75,191,184], 'shoulder-back':[91,236,49,94], 'shoulder-front':[351,236,49,94],
 'chest':[163,170,170,159], 'gauntlet-back':[52,334,76,151], 'gauntlet-front':[366,334,79,153],
 'belt':[162,369,174,128], 'thigh-armor-back':[132,436,55,137], 'thigh-armor-front':[307,435,56,138],
 'knee-back':[134,594,85,132], 'knee-front':[283,593,88,133], 'greave-back':[107,700,84,189], 'greave-front':[304,699,83,194],
 'foot-armor-back':[79,872,107,91], 'foot-armor-front':[306,870,109,91]}),
'ref17-axe-cannon-statue':(236,888,{
 'dreads':[132,53,184,220], 'shoulder-back':[87,198,85,94], 'shoulder-front':[280,188,125,137], 'chest':[141,216,190,174],
 'gauntlet-back':[36,339,96,115], 'gauntlet-front':[350,340,86,120], 'belt':[136,380,208,223],
 'thigh-armor-back':[115,431,97,163], 'thigh-armor-front':[272,431,94,163], 'knee-back':[119,593,93,92], 'knee-front':[273,592,92,94],
 'greave-back':[99,667,107,141], 'greave-front':[270,664,108,146], 'foot-armor-back':[67,790,116,105], 'foot-armor-front':[294,790,123,105]}),
'ref18-gold-blue-skull-belt':(265,973,{
 'mask':[197,14,137,186], 'dreads':[138,20,255,234], 'shoulder-back':[88,193,103,114], 'shoulder-front':[347,191,105,116],
 'chest':[165,191,193,156], 'gauntlet-back':[42,346,97,153], 'gauntlet-front':[392,346,98,153],
 'belt':[145,407,250,263], 'thigh-armor-back':[141,472,78,155], 'thigh-armor-front':[316,473,82,154],
 'greave-back':[112,731,103,155], 'greave-front':[316,730,105,156], 'foot-armor-back':[74,878,121,109], 'foot-armor-front':[337,877,120,110],
 'glove-back':[39,480,78,112], 'glove-front':[411,480,83,113]})
}

def gear(slot,name,crop,polygon): return dict(slot=slot,name=name,crop=crop,polygon=polygon,rotationDegrees=0)
def ensure_corrections(vid,d):
 if vid=='ref13-silhouette-a' and not any(g['slot']=='thigh-armor-back' for g in d['gear']):
  for g in d['gear']:
   if g['slot']=='knee-back':g['slot']='thigh-armor-back';g['name']='Plaque supra-genou gauche image'
   if g['slot']=='knee-front':g['slot']='thigh-armor-front';g['name']='Plaque supra-genou droite image'
  cap=[[182,644],[199,650],[211,661],[212,677],[204,689],[186,695],[168,691],[157,680],[156,664],[163,654]]
  d['gear'] += [gear('knee-back','Coque ronde de genou gauche image',[154,643,61,54],cap),gear('knee-front','Coque ronde de genou droite image',[305,643,61,54],[[520-x,y] for x,y in cap])]
  d['notes'].append('Deux coques rondes de genoux détachées par polygons des pixels du natif; plaques supérieures affectées à thigh-armor.')
 if vid=='ref13-silhouette-b':
  for g in d['gear']:
   if g['slot']=='thigh-armor-back':g['slot']='knee-back';g['name']='Genouillère anguleuse gauche image'
   if g['slot']=='thigh-armor-front':g['slot']='knee-front';g['name']='Genouillère anguleuse droite image'
  d['notes'].append('Les petites plaques anguleuses sont des genouillères, reclassées après comparaison au natif; jambières descendues sous les genoux.')
 if vid=='ref13-silhouette-c' and not any(g['slot']=='knee-back' for g in d['gear']):
  cap=[[221,570],[242,583],[260,596],[259,617],[244,636],[225,650],[204,641],[187,622],[181,603],[190,587]]
  d['gear'] += [gear('knee-back','Genouillère sombre gauche image',[180,568,84,86],cap),gear('knee-front','Genouillère sombre droite image',[340,568,84,86],[[x+160,y] for x,y in cap])]
  d['notes']=[x for x in d['notes'] if 'Genoux non fournis' not in x]
  d['notes'].append('Deux genouillères détachées par polygons depuis le personnage natif, sans repeindre ni compléter les surfaces cachées.')
 if vid=='ref12-crowned-cyber-hunter':
  for g in d['gear']:
   if g['slot']=='cape': g['slot']='backpack'
  d['notes']=[x for x in d['notes'] if 'slot cape' not in x]
  d['notes'].append('Support dorsal affecté au slot backpack; les canons restent des armes séparées.')
 if vid=='ref13-silhouette-d' and not any(g['slot']=='loincloth' for g in d['gear']):
  next(g for g in d['gear'] if g['slot']=='belt')['slot']='loincloth'
  beltpoly=[[176,391],[208,400],[233,403],[250,396],[281,398],[295,405],[323,398],[341,391],[351,425],[350,436],[324,431],[305,444],[279,449],[261,454],[244,451],[222,439],[204,436],[173,437],[171,425]]
  thighpoly=[[184,435],[204,436],[199,450],[189,465],[184,472],[192,485],[185,498],[179,510],[173,520],[185,536],[180,548],[173,558],[164,565],[155,574],[146,586],[140,600],[138,583],[140,564],[137,547],[136,536],[146,511],[150,500],[136,500],[147,479],[160,457],[143,454]]
  d['gear'] += [gear('belt','Ceinturon blindé vert visible',[170,390,185,65],beltpoly),gear('thigh-armor-back','Plaques de hanche vertes gauche image',[130,434,86,180],thighpoly),gear('thigh-armor-front','Plaques de hanche vertes droite image',[300,434,86,180],[[516-x,y] for x,y in thighpoly])]
  d['notes']=[x for x in d['notes'] if 'ceinturon blindé' not in x]
  d['notes'].append('Ceinturon et flancs ajoutés par détourage polygonal des pixels visibles du personnage équipé; aucun pixel caché reconstitué. Pagne désormais indépendant.')
 if vid=='ref14-blue-black-ornate':
  d['notes']=[x for x in d['notes'] if 'genouillères' not in x]
  d['notes'].append('Après inspection agrandie, les genoux bleu/or sont de la peau écailleuse continue entre cuissards et jambières; aucune plaque métallique indépendante clairement délimitée à détacher.')
 if vid=='ref18-gold-blue-skull-belt' and not any(g['slot']=='glove-back' for g in d['gear']):
  d['gear'] += [gear('glove-back','Gant noir gauche image',[39,480,78,112],[[55,481],[88,481],[99,494],[116,525],[116,546],[96,592],[39,592],[39,505],[48,491]]),gear('glove-front','Gant noir droit image',[411,480,83,113],[[445,481],[475,481],[485,489],[493,520],[493,593],[411,593],[411,516],[431,492]])]
  d['notes']=[x for x in d['notes'] if 'Gants noirs' not in x]
  d['notes'].append('Deux gants noirs ajoutés en slots indépendants par détourage des mains gantées visibles; génération source inchangée.')

def calibrate():
 report=[]
 for vid,(cx,baseline,rects) in NATIVE.items():
  f=PROD/'layouts'/f'{vid}.json';d=json.loads(f.read_text());ensure_corrections(vid,d)
  im=p.clean(p.Image.open(PROD/'generated'/f'{vid}-kit.png'),d.get('alphaCutoff',16))
  base,bb=p.crop(im,d['body']);bw=bb[2]-bb[0];bh=bb[3]-bb[1];gy=d['body'][1]+bb[1];dy=gy+bh-1-baseline
  for g in d['gear']:
   slot=g['slot']
   if slot not in rects:continue
   x,y,w,h=rects[slot];rot=g.get('rotationDegrees',-15 if slot=='gauntlet-back' else 15 if slot=='gauntlet-front' else -7 if slot=='greave-back' else 7 if slot=='greave-front' else 0)
   theta=math.radians(rot);c=abs(math.cos(theta));s=abs(math.sin(theta));den=c*c-s*s
   rw=(w*c-h*s)/den if rot else w;rh=(h*c-w*s)/den if rot else h
   if rw<=0 or rh<=0:raise ValueError((vid,slot,'invalid inverse rotation'))
   x+=(w-rw)/2;y+=(h-rh)/2
   g['target']=[round(.5+(x-cx)/bw,6),round((y+dy-gy)/bh,6),round(rw/bw,6),round(rh/bh,6)]
   g['nativePlacementRect']=rects[slot]
  d['placementReview']='2026-12-05: bounded to observed equipped native positions; source artwork unchanged.'
  d['notes']=list(dict.fromkeys(d['notes']))
  f.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
  report.append({'id':vid,'calibratedGear':len(rects),'bodyBounds':[bw,bh],'sourceCenter':cx,'baselineOffset':dy})
 (PROD/'qa-agent-b/native-placement-calibration.json').write_text(json.dumps(report,indent=2)+'\n')
 return list(NATIVE)

if __name__=='__main__':
 ids=calibrate();inventory=json.loads((PROD/'reference-inventory.json').read_text())
 for ref in inventory['references']:
  for sub in ref['subjects']:
   if sub['id'] in ids:
    d=json.loads((PROD/'layouts'/f"{sub['id']}.json").read_text());p.build_one(sub,ref,d)
 print(json.dumps({'calibratedAndBuilt':ids,'aggregateManifestsWritten':False}))
