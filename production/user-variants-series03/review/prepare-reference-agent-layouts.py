#!/usr/bin/env python3
"""Reviewed rectangle/rig metadata for the reference-research agent's 12 kits.

This writes metadata only. Drawing is produced by native image_gen, and all
pixel extraction goes through the project's established deterministic exporter.
"""
from pathlib import Path
import importlib.util
import json
import hashlib
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
PROD = ROOT / 'production/user-variants-series03'
spec = importlib.util.spec_from_file_location('series03_layout_measurement', ROOT/'scripts/build-user-variants-20261205.py')
legacy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(legacy)

def G(slot, name, crop, box, rotation=0, keep=False, **extra):
    return dict(slot=slot, name=name, crop=crop, box=box, rotationDegrees=rotation,
                keepDisconnected=keep, **extra)

def W(family, name, crop, pivot=(.5,.5), rotation=90, size=145, **extra):
    return dict(type=family, name=name, crop=crop, pivot=list(pivot),
                rotationDegrees=rotation, longSideRigPx=size, **extra)

SPECS = [
dict(id='red-open-face-statue', full=[13,10,472,1006], body=[500,9,469,1008],
     bodyFile='generated/series03-red-open-face-statue-body-corrected.png',
     gear=[
       G('dreads','Dreadlocks noirs à bagues',[986,15,243,307],[.22,.005,.56,.32]),
       G('shoulder-front','Épaulière métallique stratifiée',[1237,109,136,122],[.61,.195,.29,.15]),
       G('chest','Sangle diagonale de cuir',[991,252,208,237],[.29,.205,.40,.27]),
       G('neck-wrap','Collier de dents amovible',[1134,304,151,144],[.32,.18,.36,.10],keep=True),
       G('chest-accent','Bandage abdominal',[1298,310,205,130],[.27,.355,.46,.10]),
       G('belt','Ceinture, tablier et trophées sur chaînes',[1007,467,247,463],[.23,.43,.54,.43]),
       G('gauntlet-back','Brassard arrière avec embase de lames',[1274,465,113,142],[.015,.345,.22,.17],rotation=-15),
       G('gauntlet-front','Brassard avant',[1411,477,97,159],[.765,.345,.22,.17],rotation=15),
       G('greave-back','Grève sanglée arrière',[1253,778,104,180],[.16,.735,.26,.20],rotation=-5),
       G('greave-front','Grève sanglée avant',[1396,777,94,184],[.58,.735,.26,.20],rotation=5),
     ], weapons=[
       W('plasma-caster','Canon plasma sur bras articulé',[1387,65,143,146],(.56,.78),0,75,muzzle=[.06,.25],flipX=True),
       W('wristblades','Paire de lames courbes de poignet',[1273,584,95,183],(.40,.08),-90,85,keepDisconnected=True),
     ], notes=['Sculpture source conservée : tête rouge naturellement démasquée ; aucun masque inventé.',
       'Base corrigée par image_gen : collier retiré pour permettre son retrait réel.',
       'Collier, sangle, bandage abdominal et tablier sont des pièces distinctes.',
       'La séparation de la base des lames et du brassard reprend leur jonction visible ; interfaces occultées reconstruites.',
       'Sous-face, dos et surfaces sous équipement reconstruits ; identité canonique non vérifiée.']),
dict(id='spiked-skull-bust', full=[30,10,460,978], body=[514,35,454,951], gear=[
       G('mask','Biomasque crânien ivoire à couronne noire',[1054,4,178,233],[.30,-.012,.40,.21]),
       G('dreads','Dreadlocks noirs à anneaux cuivre',[1267,3,228,283],[.20,.005,.60,.31]),
       G('shoulder-back','Épaulière sombre stratifiée arrière',[1035,261,138,159],[.12,.195,.29,.17]),
       G('shoulder-front','Épaulière sombre stratifiée avant',[1299,302,152,118],[.59,.195,.29,.17]),
       G('chest','Plastron nervuré et collier de petits os',[1131,371,215,251],[.265,.19,.47,.26]),
       G('belt','Ceinture à crânes et tablier',[1102,604,276,277],[.22,.425,.56,.25]),
       G('gauntlet-back','Brassard acier arrière',[1017,459,99,148],[.015,.35,.22,.16],rotation=-15),
       G('gauntlet-front','Brassard acier avant',[1368,461,103,147],[.765,.35,.22,.16],rotation=15),
       G('greave-back','Grève arrière reconstruite',[1038,797,97,213],[.18,.72,.24,.24],rotation=-5),
       G('greave-front','Grève avant reconstruite',[1351,795,98,215],[.58,.72,.24,.24],rotation=5),
     ], weapons=[W('plasma-caster','Canon plasma crânien',[1367,244,94,89],(.49,.83),0,65,muzzle=[.80,.42])],
     notes=['Référence de buste : hanches, jambes et pieds reconstruits, non attestés par la photo.',
       'Masque crânien et dreadlocks séparés de la tête organique.',
       'Canon isolé à sa jonction supérieure avec l’épaulière ; le dessous de fixation est reconstruit.',
       'Crânes et collier du plastron restent groupés sur leur support de poitrine.']),
dict(id='doomlabs-halfmask', full=[29,2,459,991], body=[484,70,390,918], gear=[
       G('mask','Demi-masque argent laissant les mandibules visibles',[927,17,124,176],[.33,-.005,.34,.17]),
       G('dreads','Dreadlocks à bagues argent',[1099,15,199,229],[.20,0,.60,.30]),
       G('shoulder-back','Épaulière stratifiée arrière',[910,200,126,150],[.12,.19,.29,.17]),
       G('shoulder-front','Épaulière angulaire avant',[1235,237,107,121],[.60,.19,.28,.17]),
       G('chest','Armure argentée à ouvertures en X',[1040,226,181,217],[.25,.19,.50,.27]),
       G('belt','Tabard gris divisé',[1046,451,170,211],[.25,.425,.50,.25]),
       G('gauntlet-back','Brassard arrière à embase de lame',[940,389,96,150],[.015,.35,.22,.17],rotation=-15),
       G('gauntlet-front','Brassard avant à commandes rouges',[1216,399,89,141],[.765,.35,.22,.17],rotation=15),
       G('thigh-armor-back','Modules cylindriques de cuisse arrière',[973,552,88,124],[.17,.50,.22,.15]),
       G('thigh-armor-front','Poches et modules de cuisse avant',[1186,553,118,138],[.61,.50,.25,.16]),
       G('greave-back','Jambière ajourée arrière',[996,683,92,226],[.19,.72,.23,.24],rotation=-4),
       G('greave-front','Jambière ajourée avant',[1141,684,93,225],[.58,.72,.23,.24],rotation=4),
       G('foot-armor-back','Plaques de pied arrière',[965,905,104,81],[.10,.925,.27,.075]),
       G('foot-armor-front','Plaques de pied avant',[1159,904,99,83],[.63,.925,.27,.075]),
       G('neck-wrap','Col sombre indépendant',[430,3,400,339],[.30,.125,.40,.12],sourceFile='generated/series03-doomlabs-halfmask-extra-gear.png'),
       G('upper-arm-armor-back','Sangle du haut de bras arrière',[78,122,251,130],[.12,.285,.22,.06],rotation=-15,sourceFile='generated/series03-doomlabs-halfmask-extra-gear.png'),
       G('upper-arm-armor-front','Sangle du haut de bras avant',[924,122,253,130],[.66,.285,.22,.06],rotation=15,sourceFile='generated/series03-doomlabs-halfmask-extra-gear.png'),
       G('thigh-clothing-back','Pantalon sombre de cuisse arrière',[163,319,384,574],[.12,.48,.36,.25],sourceFile='generated/series03-doomlabs-halfmask-extra-gear.png'),
       G('thigh-clothing-front','Pantalon sombre de cuisse avant',[701,319,391,574],[.52,.48,.36,.25],sourceFile='generated/series03-doomlabs-halfmask-extra-gear.png'),
       G('glove-back','Gant arrière sans doigts',[226,914,278,308],[.01,.435,.19,.12],rotation=-12,sourceFile='generated/series03-doomlabs-halfmask-extra-gear.png'),
       G('glove-front','Gant avant sans doigts',[751,913,280,309],[.80,.435,.19,.12],rotation=12,sourceFile='generated/series03-doomlabs-halfmask-extra-gear.png'),
     ], weapons=[
       W('sword','Grande épée dorsale dentelée',[1418,162,94,675],(.50,.58),90,190),
       W('wristblades','Lames fourchues de poignet',[1328,376,69,153],(.55,.20),-90,90),
       W('wristblades','Lame droite gravée de poignet',[1343,542,46,312],(.48,.11),-90,110),
     ], notes=['Crédit visible de la sculpture : Cults.DOOMLABS3D ; auteur/provenance de publication non certifiés.',
       'Demi-masque ouvert : les mandibules de la base demeurent visibles.',
       'Grande épée dorsale, lames fourchues et lame droite enregistrées séparément.',
       'Sous-vêtement opaque permanent ; surfaces corporelles couvertes sur la sculpture reconstituées.',
       'Complément image_gen dédié : pantalon, col sombre, sangles de bras et gants isolés pour rapprocher la tenue de la sculpture.']),
dict(id='knapp-heavy-armor', full=[12,74,494,914], body=[507,78,447,912],
     bodyFile='generated/series03-knapp-heavy-armor-body-corrected.png', gear=[
       G('mask','Masque angulaire à port central et yeux rouges',[1045,9,154,172],[.31,-.01,.38,.19]),
       G('dreads','Dreadlocks noirs à anneaux',[1243,4,236,185],[.22,0,.56,.28]),
       G('shoulder-back','Grande épaulière à aile arrière',[955,180,255,151],[.045,.18,.40,.18]),
       G('shoulder-front','Grande épaulière à aile avant',[1260,182,255,149],[.555,.18,.40,.18]),
       G('chest','Plastron graphite à lames en V',[1001,310,219,199],[.24,.19,.52,.27]),
       G('belt','Ceinture et plaque pelvienne lourdes',[1075,520,191,133],[.23,.425,.54,.18]),
       G('gauntlet-back','Brassard lourd arrière',[966,493,99,154],[.015,.35,.22,.17],rotation=-15),
       G('gauntlet-front','Brassard lourd avant',[1273,494,104,154],[.765,.35,.22,.17],rotation=15),
       G('thigh-armor-back','Cuisse blindée arrière',[1025,619,125,165],[.18,.50,.24,.20]),
       G('thigh-armor-front','Cuisse blindée avant',[1195,619,126,166],[.58,.50,.24,.20]),
       G('greave-back','Grève en V arrière',[973,782,95,218],[.18,.70,.24,.24],rotation=-5),
       G('greave-front','Grève en V avant',[1085,781,96,218],[.58,.70,.24,.24],rotation=5),
       G('foot-armor-back','Botte blindée arrière',[1218,809,118,175],[.11,.89,.28,.11]),
       G('foot-armor-front','Botte blindée avant',[1376,809,119,175],[.61,.89,.28,.11]),
       G('neck-wrap','Gorgerin blindé graphite indépendant',[312,76,630,558],[.26,.145,.48,.17],sourceFile='generated/series03-knapp-heavy-armor-extra-gear.png'),
       G('upper-arm-armor-back','Armure du haut de bras arrière',[65,467,367,674],[.10,.23,.23,.165],rotation=-15,sourceFile='generated/series03-knapp-heavy-armor-extra-gear.png'),
       G('upper-arm-armor-front','Armure du haut de bras avant',[822,467,368,674],[.67,.23,.23,.165],rotation=15,sourceFile='generated/series03-knapp-heavy-armor-extra-gear.png'),
     ], weapons=[
       W('plasma-caster','Canon polygonal arrière',[1239,335,125,129],(.55,.88),0,75,muzzle=[.80,.42]),
       W('plasma-caster','Canon polygonal avant',[1379,336,125,127],(.45,.88),0,75,muzzle=[.20,.42],flipX=True),
       W('wristblades','Paire de longues lames courbes',[1400,533,89,247],(.5,.08),-90,115,keepDisconnected=True),
     ], notes=['Concept signé David Knapp ; la source montre une palette quasi monochrome et des yeux rouges.',
       'Corps caché sous l’armure reconstitué ; base corrigée nativement pour supprimer les dreadlocks résiduels.',
       'Deux canons polygonaux sont des armes distinctes ; aucune copie du même canon imposée.',
       'Palette de peau olive-gris reconstruite, non établie par la source de concept.',
       'Gorgerin et plaques des deux hauts de bras produits dans un complément image_gen dédié et indépendants du plastron/épaulières.']),
dict(id='ornate-gold-openhelm', full=[6,0,444,1013], body=[456,0,452,1013],
     bodyFile='generated/series03-ornate-gold-openhelm-body-corrected.png', gear=[
       G('mask','Grille faciale or et argent ajourée',[1266,58,214,152],[.31,.105,.38,.115]),
       G('dreads','Dreadlocks argent et ornements rouges',[919,3,310,326],[.19,0,.62,.33]),
       G('neck-wrap','Gorgerin or et argent stratifié',[1267,205,209,127],[.25,.18,.50,.13]),
       G('shoulder-back','Épaulière or ornée arrière',[971,302,182,179],[.10,.195,.30,.18]),
       G('shoulder-front','Épaulière or ornée avant',[1227,316,177,161],[.60,.195,.30,.18]),
       G('chest','Plastron or à texture rouge et argent',[1015,429,218,177],[.25,.22,.50,.21]),
       G('chest-accent','Collier de grandes défenses et perles',[1282,428,181,188],[.25,.19,.50,.20],keep=True,z=57),
       G('belt','Ceinture et longues plaques or',[1096,616,253,273],[.23,.425,.54,.29]),
       G('gauntlet-back','Brassard or et rouge arrière',[946,601,89,143],[.015,.35,.22,.17],rotation=-15),
       G('gauntlet-front','Brassard or et rouge avant',[1412,602,87,141],[.765,.35,.22,.17],rotation=15),
       G('greave-back','Grève ornée arrière reconstruite',[982,729,107,262],[.18,.70,.24,.25],rotation=-5),
       G('greave-front','Grève ornée avant reconstruite',[1354,728,107,264],[.58,.70,.24,.25],rotation=5),
     ], weapons=[], notes=['Source de buste : toutes les pièces des hanches et des jambes sont des reconstructions.',
       'Crâne haut crème/rouge organique ; grille métallique du bas du visage indépendante.',
       'Base corrigée par image_gen pour supprimer la grille faciale et les petites pièces métalliques résiduelles.',
       'Aucune arme ajoutée depuis les objets d’arrière-plan de la photo.']),
dict(id='bone-shield-spear', full=[30,23,382,950], body=[415,54,373,915],
     bodyPolygon=[[415,54],[788,54],[788,587],[735,587],[735,801],[788,801],[788,969],[415,969]],gear=[
       G('mask','Masque animal osseux cousu',[826,35,113,161],[.32,-.008,.36,.19]),
       G('dreads','Dreadlocks et plumes ocre',[964,8,176,234],[.20,0,.60,.32]),
       G('shoulder-back','Épaulière osseuse à pointes arrière',[802,201,141,143],[.11,.19,.30,.17]),
       G('shoulder-front','Épaulière osseuse à pointes avant',[991,204,145,136],[.59,.19,.30,.17]),
       G('chest','Bodice sombre cousu indépendant',[852,284,234,225],[.235,.145,.53,.28],polygon=[[938,284],[997,284],[1033,326],[1034,489],[1005,505],[919,505],[897,485],[904,331]]),
       G('upper-arm-armor-back','Manche sombre cousue arrière',[852,322,73,187],[.12,.24,.21,.175],rotation=-15,polygon=[[903,325],[919,337],[895,496],[880,504],[854,502],[864,430],[880,355]]),
       G('upper-arm-armor-front','Manche sombre cousue avant',[1015,322,71,187],[.67,.24,.21,.175],rotation=15,polygon=[[1035,325],[1019,337],[1043,496],[1058,504],[1084,502],[1074,430],[1058,355]]),
       G('belt','Ceinture en côtes et étoffes effilées',[849,500,237,303],[.22,.425,.56,.34]),
       G('gauntlet-back','Brassard de cuir arrière',[807,364,58,120],[.02,.355,.21,.15],rotation=-15),
       G('gauntlet-front','Brassard de cuir avant',[1071,363,59,121],[.77,.355,.21,.15],rotation=15),
       G('thigh-clothing-back','Pantalon cousu de cuisse arrière',[763,590,88,211],[.18,.50,.25,.23]),
       G('thigh-clothing-front','Pantalon cousu de cuisse avant',[1084,588,86,214],[.57,.50,.25,.23]),
       G('shin-clothing-back','Botte à os et plumes arrière',[834,784,83,220],[.13,.72,.27,.28]),
       G('shin-clothing-front','Botte à os et plumes avant',[1021,784,86,220],[.60,.72,.27,.28]),
       G('shield','Bouclier ovale de longs os et crânes',[1152,187,277,586],[-.28,.29,.57,.60],z=55),
     ], weapons=[W('combistick','Lance osseuse à crânes et plumes',[1430,14,101,987],(.50,.58),90,220,keepDisconnected=True)],
     notes=['Crédit visible : UZBEK85 ; identité canonique non vérifiée.',
       'Base féminine alien munie d’un bustier et d’un short opaques permanents.',
       'Bouclier porté séparé lié à la main arrière ; objet visuel, aucune parade ou mécanique de combat nouvelle.',
       'La lance est une arme distincte du bouclier et du personnage.',
       'Anatomie sous le vêtement intégral et visage sous le masque reconstruits.',
       'Découpe polygonale excluant la vignette pantalon voisine du corps ; manches de tunique dissociées du bodice et attachées aux bras.']),
dict(id='feather-crown-warrior', full=[30,5,402,985], body=[448,145,395,845],rigHeight=310,gear=[
       G('head-crown','Couronne de plumes et médaillon solaire',[829,5,325,275],[.02,-.15,.96,.33],z=68),
       G('mask','Masque sombre à rainures verticales',[1174,113,101,145],[.33,0,.34,.18]),
       G('dreads','Dreadlocks sombres à petites bagues',[1293,69,161,246],[.23,.005,.54,.31]),
       G('shoulder-back','Épaulière gravée arrière',[904,285,141,164],[.10,.185,.30,.19]),
       G('shoulder-front','Épaulière à tête de jaguar',[1266,303,153,141],[.60,.185,.31,.19]),
       G('chest','Plastron gravé avec disque abdominal',[1065,268,177,244],[.26,.18,.48,.29]),
       G('belt','Ceinture à crânes et tabard rouge sombre',[1023,506,252,288],[.20,.425,.60,.34]),
       G('gauntlet-back','Brassard gravé arrière',[886,505,87,165],[.015,.35,.22,.17],rotation=-15),
       G('gauntlet-front','Brassard gravé avant',[1310,506,83,163],[.765,.35,.22,.17],rotation=15),
       G('greave-back','Grève et pied gravés arrière',[870,732,110,259],[.13,.70,.28,.30],rotation=-4),
       G('greave-front','Grève et pied gravés avant',[1018,731,116,261],[.59,.70,.28,.30],rotation=4),
     ],weapons=[
       W('combistick','Lance sombre gravée à deux pointes',[1466,133,49,805],(.5,.55),90,210),
       W('wristblades','Paire de lames fines gravées',[1250,759,111,192],(.5,.10),-90,90,keepDisconnected=True),
     ],notes=['Couronne, masque et dreadlocks sont trois équipements distincts rattachés à la tête.',
       'Arme longue observée : lance à deux extrémités pointues, et non hache.',
       'Épaulière à tête de jaguar conservée du côté avant ; armure gravée sombre et tabard rouge.',
       'Hauteur du corps adaptée pour conserver toute la couronne dans le cadre ; visage et anatomie cachés reconstruits.']),
dict(id='gold-trophy-red-cape',full=[12,13,455,965],body=[470,13,434,966],
     bodyFile='generated/series03-gold-trophy-red-cape-body-mesh-removed.png',gear=[
       G('dreads','Dreadlocks à bagues or et rouge',[905,9,204,264],[.20,0,.60,.31]),
       G('cape','Grande cape cramoisie déchirée',[1131,9,302,385],[-.20,.17,1.40,.80],z=5),
       G('shoulder-back','Épaulière à petits crânes arrière',[928,265,137,139],[.10,.18,.30,.18]),
       G('shoulder-front','Épaulière à crâne de bête et défenses',[1075,239,170,185],[.60,.17,.33,.20]),
       G('chest','Plastron argent et or',[961,386,208,163],[.25,.205,.50,.235]),
       G('neck-wrap','Collier de dents et petits crânes',[1225,406,178,111],[.28,.18,.44,.13],keep=True,z=66),
       G('belt','Ceinture au crâne de bête central',[1199,525,227,98],[.20,.42,.60,.10]),
       G('loincloth','Longue plaque argentée et étoffe rouge',[1226,616,186,238],[.29,.48,.42,.34]),
       G('gauntlet-back','Brassard à petit crâne arrière',[931,531,84,123],[.015,.35,.22,.17],rotation=-15),
       G('gauntlet-front','Brassard à petit crâne avant',[1084,530,88,124],[.765,.35,.22,.17],rotation=15),
       G('thigh-armor-back','Plaques de cuisse arrière',[930,652,112,126],[.17,.50,.25,.19]),
       G('thigh-armor-front','Plaques de cuisse avant',[1078,652,109,125],[.58,.50,.25,.19]),
       G('greave-back','Grève dorée à crâne arrière',[905,771,120,185],[.16,.70,.25,.23],rotation=-4),
       G('greave-front','Grève dorée à crâne avant',[1068,771,124,185],[.59,.70,.25,.23],rotation=4),
       G('held-trophy','Crâne sec de bête tenu en main',[1233,846,125,173],[.79,.50,.34,.23],z=55),
     ],weapons=[W('combistick','Lance ornementale à large pointe',[1436,7,82,1008],(.50,.55),90,215)],
     notes=['Crédit visible ChuyCrown 2026 ; source illustrée, identité canonique non vérifiée.',
       'Visage naturellement démasqué ; aucun masque ajouté.',
       'Cape, collier, ceinture, tablier et trophée tenu sont indépendants.',
       'Trophée sec lié à la main avant : objet visuel, aucune nouvelle attaque créée.',
       'Filet vestimentaire retiré de la base par une édition native unique ; short opaque permanent conservé. Aucun filet autonome produit dans ce complément ; la maille présente dans le plastron reste groupée avec lui.']),
dict(id='xeno-ribbed-hybrid',full=[44,7,433,975],body=[500,7,408,974],
     bodyFile='generated/series03-xeno-ribbed-hybrid-body-mesh-removed.png',gear=[
       G('dreads','Dreadlocks tubulaires sombres',[914,9,233,228],[.21,0,.58,.31]),
       G('shoulder-back','Épaulière biomécanique arrière',[1164,39,162,132],[.09,.19,.32,.18]),
       G('shoulder-front','Épaulière biomécanique avant',[1353,39,166,133],[.59,.19,.32,.18]),
       G('chest','Harnais argenté en côtes ajourées',[958,214,245,190],[.24,.20,.52,.25]),
       G('belt','Tablier brun et plaque pelvienne argentée',[972,399,206,274],[.24,.425,.52,.30]),
       G('gauntlet-back','Brassard à émetteur bleu arrière',[1267,214,89,177],[.015,.35,.22,.18],rotation=-15),
       G('gauntlet-front','Brassard à émetteur bleu avant',[1378,214,88,177],[.765,.35,.22,.18],rotation=15),
       G('thigh-armor-back','Plaques de cuisse arrière',[1236,409,109,176],[.18,.49,.25,.20]),
       G('thigh-armor-front','Plaques de cuisse avant',[1378,409,103,176],[.57,.49,.25,.20]),
       G('greave-back','Grève argentée arrière reconstruite',[1252,595,86,198],[.18,.73,.24,.21],rotation=-4),
       G('greave-front','Grève argentée avant reconstruite',[1361,595,87,198],[.58,.73,.24,.21],rotation=4),
       G('backpack','Tubes dorsaux biomécaniques',[908,779,263,181],[-.08,.085,.65,.28],keep=True,z=6),
       G('tail','Queue segmentée à pointe',[1187,796,335,176],[-.16,.45,.92,.55],rotation=-55,z=5),
     ],weapons=[
       W('wristblades','Lames courbes arrière',[984,627,61,162],(.5,.10),-90,90,keepDisconnected=True),
       W('wristblades','Lames courbes avant',[1118,627,63,161],(.5,.10),-90,90,keepDisconnected=True),
     ],notes=['Crâne allongé xénomorphe naturel maintenu dans la tête anatomique ; aucun biomasque ajouté.',
       'Queue segmentée indépendante liée au bassin ; tubes dorsaux indépendants liés au torse.',
       'Queue sans chaîne d’animation vertébrale dédiée : elle accompagne le bassin.',
       'Partie inférieure et face frontale reconstituées depuis la vue de trois-quarts partielle.',
       'Fines diagonales du filet vestimentaire retirées de la base par une édition native unique ; grosses côtes et rainures biomécaniques anatomiques conservées. Aucun filet autonome produit dans ce complément.']),
dict(id='crescent-crown-turquoise',full=[26,12,417,983],body=[457,32,414,964],gear=[
       G('mask','Masque à croissants et yeux turquoise',[907,11,182,195],[.29,-.01,.42,.21]),
       G('dreads','Longues dreadlocks brunes',[1106,5,194,314],[.19,0,.62,.37]),
       G('neck-wrap','Écharpe sombre de cou',[1320,55,160,186],[.28,.16,.44,.16]),
       G('chest','Cuirasse bronze ajustée',[936,217,166,236],[.27,.205,.46,.26]),
       G('shoulder-back','Épaulière à pointes arrière',[1154,292,139,143],[.10,.19,.31,.18]),
       G('shoulder-front','Épaulière avant à trois projections',[1333,200,158,236],[.59,.11,.34,.28]),
       G('belt','Ceinture et longue étoffe ocre',[1130,451,219,433],[.23,.425,.54,.43]),
       G('gauntlet-back','Brassard métallique arrière',[908,446,80,149],[.015,.35,.22,.17],rotation=-15),
       G('gauntlet-front','Brassard métallique avant',[1029,451,82,143],[.765,.35,.22,.17],rotation=15),
       G('thigh-armor-back','Sangles de cuisse arrière',[882,612,114,127],[.16,.50,.26,.18]),
       G('thigh-armor-front','Sangles de cuisse avant',[1020,608,114,128],[.58,.50,.26,.18]),
       G('greave-back','Haute jambière bronze arrière',[919,744,81,257],[.16,.70,.25,.30],rotation=-4),
       G('greave-front','Haute jambière bronze avant',[1038,743,80,258],[.59,.70,.25,.30],rotation=4),
     ],weapons=[
       W('wristblades','Trois pointes de poignet',[1374,490,63,157],(.50,.12),-90,95,keepDisconnected=True),
       W('wristblades','Deux lames courbes de poignet',[1453,491,66,152],(.5,.12),-90,95,keepDisconnected=True),
     ],notes=['Base féminine entièrement alien, avec bustier et short opaques permanents.',
       'Croissants solidaires du biomasque conformément à la silhouette de référence ; masque indépendant des dreadlocks.',
       'Trois projections de l’épaule restent solidaires de leur épaulière ; aucune famille d’arme inventée pour elles.',
       'Deux ensembles de lames de poignet indépendants ; visage caché reconstruit.']),
dict(id='spotted-ivory-gold-statue',full=[35,17,404,971],body=[462,24,407,964],gear=[
       G('mask','Biomasque argent à contour doré',[928,21,173,215],[.30,-.01,.40,.20]),
       G('dreads','Dreadlocks noires à bagues cuivre et or',[1143,6,223,260],[.20,0,.60,.30]),
       G('shoulder-back','Épaulière argent stratifiée arrière',[895,239,118,150],[.10,.19,.30,.17]),
       G('shoulder-front','Épaulière dorée avant',[1244,253,107,135],[.60,.19,.29,.17]),
       G('chest','Harnais ajouré or et argent',[1030,232,198,237],[.25,.185,.50,.29]),
       G('belt','Plaque pelvienne argent et or',[1039,466,180,146],[.25,.42,.50,.17]),
       G('gauntlet-back','Brassard doré arrière à anneau',[916,385,111,158],[.015,.35,.22,.17],rotation=-15),
       G('gauntlet-front','Brassard doré segmenté avant',[1237,378,76,151],[.765,.35,.22,.17],rotation=15),
       G('thigh-armor-back','Sangle de cuisse et fourreau',[945,521,126,164],[.15,.50,.28,.20]),
       G('thigh-armor-front','Sangle de cuisse avant',[1183,562,117,81],[.59,.52,.26,.09]),
       G('greave-back','Grève dorée à volutes arrière',[917,680,123,272],[.15,.69,.26,.26],rotation=-4),
       G('greave-front','Grève dorée à volutes avant',[1209,678,122,274],[.59,.69,.26,.26],rotation=4),
     ],weapons=[
       W('combistick','Lance à hampe rouge et ferrures or',[1430,22,42,890],(.50,.55),-90,210),
       W('wristblades','Deux lames fines argentées',[1095,627,58,164],(.5,.10),-90,90,keepDisconnected=True),
       W('sword','Dague de hanche argentée',[1097,806,48,184],(.50,.20),-90,70),
     ],notes=['Deux photos de la même sculpture utilisées ensemble : face n°39 et dos/profil n°38.',
       'Base féminine en bustier ivoire et short brun opaques permanents ; visage entièrement alien reconstruit.',
       'Peau ivoire/orange à taches sombres, masque argent cerclé d’or et grèves à volutes préservés.',
       'Lance, lames et dague sont indépendantes ; les fourreaux demeurent sur leur sangle de cuisse.',
       'Le vêtement permanent opaque constitue une adaptation de couverture de la sculpture.']),
dict(id='wide-bone-hat',full=[33,2,476,998],body=[512,91,433,906],rigHeight=318,gear=[
       G('head-crown','Large coiffe triangulaire osseuse',[932,0,540,175],[-.14,-.10,1.28,.20],z=68),
       G('mask','Masque sombre triangulaire inférieur',[1018,212,117,135],[.34,.055,.32,.17]),
       G('dreads','Longues dreadlocks sombres rugueuses',[1171,155,222,336],[.20,0,.60,.38]),
       G('shoulder-back','Épaulière osseuse dentelée arrière',[996,372,158,174],[.09,.19,.32,.19]),
       G('shoulder-front','Épaulière osseuse avant',[1353,393,148,152],[.59,.19,.32,.19]),
       G('chest','Harnais thoracique rugueux',[1130,460,184,188],[.255,.16,.49,.255]),
       G('belt','Ceinture, tabard effilé et plaques latérales',[1101,643,251,363],[.22,.425,.56,.38]),
       G('gauntlet-back','Brassard sombre arrière',[1000,599,77,118],[.015,.35,.22,.16],rotation=-15),
       G('gauntlet-front','Brassard sombre avant',[1378,599,78,118],[.765,.35,.22,.16],rotation=15),
       G('greave-back','Grève sombre arrière reconstruite',[1001,774,88,223],[.18,.72,.24,.23],rotation=-4),
       G('greave-front','Grève sombre avant reconstruite',[1364,774,89,223],[.58,.72,.24,.23],rotation=4),
     ],weapons=[],notes=['Référence limitée au buste sous la pluie : bas du corps et dos reconstruits.',
       'Grande coiffe osseuse, masque inférieur et dreadlocks sont trois éléments amovibles distincts liés à la tête.',
       'Hauteur du corps adaptée pour préserver la largeur et le sommet de la coiffe dans le cadre.',
       'Aucune arme inventée depuis le cadrage incomplet.']),
]

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def prepare(only=None):
    report=[]
    for spec in SPECS:
        ident='series03-'+spec['id']
        if only and ident not in only:
            continue
        kit=PROD/'generated'/(ident+'-kit.png')
        image=legacy.clean(Image.open(kit))
        source_alpha=np.asarray(Image.open(kit).convert('RGBA'))[:,:,3]
        base,_=legacy.crop(image,spec['body'],polygon=spec.get('bodyPolygon'))
        if spec.get('bodyFile'):
            base=legacy.clean(Image.open(PROD/spec['bodyFile']))
            base=base.crop(base.getchannel('A').getbbox())
        bw,bh=base.size
        layout={k:v for k,v in spec.items() if k not in ('id','gear')}
        layout['id']=ident
        layout['bodyHandSideBoundary']=.20
        layout['gear']=[]
        measures=[]
        for original in spec['gear']:
            gear=dict(original)
            # Generated mantles include the rear hair mass. Keep this complete
            # mantle behind anatomy, without a hard seam at the head/torso cut.
            if gear['slot']=='dreads':
                gear['z']=17
            x,y,w,h=gear.pop('box')
            gear_image=legacy.clean(Image.open(PROD/gear['sourceFile'])) if gear.get('sourceFile') else image
            piece,bounds=legacy.crop(gear_image,gear['crop'],primary=not gear.get('keepDisconnected',False),polygon=gear.get('polygon'))
            pw,ph=bounds[2]-bounds[0],bounds[3]-bounds[1]
            scale=min(w*bw/pw,h*bh/ph)
            tw,th=pw*scale/bw,ph*scale/bh
            gear['target']=[round(x+(w-tw)/2,7),round(y+(h-th)/2,7),round(tw,7),round(th,7)]
            layout['gear'].append(gear)
            measures.append({'slot':gear['slot'],'visibleSourceSize':[pw,ph],'target':gear['target'],'uniformScale':scale})
        layout['notes'].append('Pièces placées avec une échelle uniforme calculée depuis leurs limites alpha ; proportions natives conservées avant rotation.')
        layout['notes'].append('Manteau de dreadlocks placé derrière l’anatomie pour laisser le visage visible sans couture au cou ; mèches avant/arrière non séparées en deux calques.')
        out=PROD/'layouts'/(ident+'.json')
        out.write_text(json.dumps(layout,ensure_ascii=False,indent=2)+'\n')
        report.append({'id':ident,'nativeTool':'image_gen.imagegen','sourceKit':str(kit.relative_to(ROOT)),
            'sourceKitSha256':digest(kit),'alphaZeroPixels':int((source_alpha==0).sum()),
            'alphaNonzeroPixels':int((source_alpha>0).sum()),'bodyOverride':spec.get('bodyFile'),
            'review':'source and output visually inspected; canonical fidelity not certified','measuredEquipment':measures})
    report_path=PROD/'review/reference-agent-native-review.json'
    if only and report_path.exists():
        previous=json.loads(report_path.read_text())['characters']
        updates={r['id']:r for r in report}
        report=[updates.pop(r['id'],r) for r in previous]+list(updates.values())
    report_path.write_text(json.dumps({'characters':report,'pending':['series03-green-axe-warrior']},ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({'prepared':len(report),'ids':[r['id'] for r in report]}))

if __name__=='__main__':
    prepare()
