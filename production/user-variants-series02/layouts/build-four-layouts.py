import json
from pathlib import Path
P=Path(__file__).parent

def gear(slot,name,crop,desired,origin,rot=0,**extra):
 x,y,w,h=origin;a,b,c,d=desired
 return {'slot':slot,'name':name,'crop':crop,'target':[round((a-x)/w,6),round((b-y)/h,6),round(c/w,6),round(d/h,6)],'rotationDegrees':rot,**extra}

def save(id,full,body,items,weapons,notes,mount=None):
 result={'id':id,'full':full,'body':body,'bodyHandSideBoundary':.18,'gear':items,'weapons':weapons,'notes':notes}
 if mount:result['mountStudy']=mount
 (P/(id+'.json')).write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')

id='series02-bronze-archer';o=(24,34,407,953)
g=lambda s,n,c,d,**kw:gear(s,n,c,d,o,**kw)
items=[
 g('mask','Biomask bronze nervuré',[927,22,148,174],[156,20,147,165]),
 g('dreads','Dreadlocks sombres à bagues',[1076,13,204,251],[137,31,197,253]),
 g('neck-wrap','Écharpe d’épaule et attache en dent',[1295,29,235,169],[127,181,229,105],z=66,polygon=[[1295,29],[1530,29],[1530,149],[1510,175],[1491,195],[1478,186],[1452,153],[1429,134],[1411,127],[1397,137],[1378,140],[1365,133],[1348,137],[1320,145],[1295,146]]),
 g('cape','Drapé arrière sombre',[1308,151,207,400],[101,264,218,509],z=5),
 g('chest','Plastron bronze asymétrique et harnais',[1041,235,187,193],[163,237,147,142]),
 g('shoulder-back','Plaques d’épaule arrière',[914,225,122,147],[117,240,64,99]),
 g('shoulder-front','Plaques d’épaule avant',[1242,249,78,123],[298,263,58,98]),
 g('gauntlet-back','Gantelet bronze arrière',[946,366,83,141],[58,359,73,137],rot=-9),
 g('gauntlet-front','Gantelet bronze avant',[1224,369,84,137],[337,359,76,137],rot=8),
 g('belt','Ceinture à boucle et ornements',[1024,455,204,67],[162,412,158,66]),
 g('loincloth','Pagne sombre à bandes',[1024,513,173,263],[165,465,146,265]),
 g('thigh-armor-front','Cuissard bronze avant à plaques',[1177,507,52,171],[291,469,57,159],polygon=[[1180,509],[1226,507],[1228,653],[1205,677],[1178,647]]),
 g('greave-back','Grève arrière ouverte à sangles',[1271,625,72,131],[134,713,64,115]),
 g('greave-front','Grève avant bronze',[1404,623,70,130],[282,711,64,114]),
 g('foot-armor-back','Renfort de pied arrière',[950,769,70,70],[116,846,72,89]),
 g('foot-armor-front','Renfort de pied avant',[1264,755,77,78],[283,846,73,89])
]
weapons=[{'type':'yautja-bow','name':'Arc bronze sculpté','crop':[903,823,611,197],'pivot':[.5,.66],'longSideRigPx':205,'rotationDegrees':-90,'keepDisconnected':True}]
save(id,[33,17,396,973],[453,32,411,957],items,weapons,['L’écharpe supérieure est isolée du drapé arrière : emplacement neck-wrap au-dessus du plastron, cape derrière le corps ; le torse visible reste découvert.','Le gabarit et les jambes absents de la référence initiale restent reconstruits. Les bandes du pagne et le cuissard sont isolés depuis le même élément natif.','Les plaques de mollet détachées du kit ne reproduisent pas exactement toutes les sangles de la figure équipée ; montage de travail à revoir artistiquement.','Arc enregistré séparément, orienté verticalement par rotation de -90 degrés ; le raccord précis de corde/flèche nécessite une calibration propre.'])

id='series02-engraved-spikes';o=(34,17,433,964)
g=lambda s,n,c,d,**kw:gear(s,n,c,d,o,**kw)
items=[
 g('mask','Biomask gravé à couronne d’épines',[943,2,196,221],[139,6,211,211]),
 g('dreads','Dreadlocks épaisses à bagues cuivre',[1146,4,228,242],[119,71,263,269]),
 g('chest','Cuirasse gravée et abdomen segmenté',[1105,219,217,218],[155,199,190,210]),
 g('shoulder-back','Épaulière lamellaire arrière',[944,214,129,132],[76,201,102,128]),
 g('shoulder-front','Épaulière lamellaire avant',[1351,212,147,134],[323,201,99,130]),
 g('gauntlet-back','Gantelet gravé arrière',[984,338,117,165],[39,350,94,144],rot=-5),
 g('gauntlet-front','Gantelet gravé avant',[1316,336,104,171],[383,352,93,145],rot=7),
 g('neck-wrap','Collier de petits crânes',[1134,417,155,87],[207,209,101,68],keepDisconnected=True,z=66),
 g('belt','Ceinture ornée',[1100,479,236,79],[153,397,205,51]),
 g('loincloth','Pagne brun effiloché',[1120,558,189,278],[186,443,134,242]),
 g('hip-clothing','Plaques centrales du pagne',[209,440,79,167],[208,438,79,167],polygon=[[212,442],[280,442],[277,536],[255,603],[220,572]],z=55),
 g('thigh-armor-back','Cuissard lamellaire arrière',[980,508,111,179],[122,444,94,166]),
 g('thigh-armor-front','Cuissard lamellaire avant',[1343,512,109,172],[291,444,96,164]),
 g('knee-back','Genouillère arrière',[1037,652,85,81],[149,619,73,88]),
 g('knee-front','Genouillère avant',[1307,652,84,82],[292,621,74,87]),
 g('greave-back','Grève gravée arrière',[1021,722,102,169],[112,696,102,177]),
 g('greave-front','Grève à sangles avant',[1296,723,99,160],[294,697,98,176]),
 g('foot-armor-back','Pied équipé arrière',[986,884,146,119],[72,861,127,118]),
 g('foot-armor-front','Pied équipé avant',[1291,883,156,118],[300,861,133,118]),
 g('backpack','Module dorsal gravé',[1428,357,100,153],[190,215,120,178],z=6)
]
weapons=[{'type':'plasma-caster','name':'Canon d’épaule du casque gravé','crop':[1389,36,114,168],'pivot':[.53,.92],'muzzle':[.08,.2],'longSideRigPx':64,'rotationDegrees':0,'flipX':True}]
save(id,[24,3,449,982],[480,15,437,968],items,weapons,['La référence montre un buste : bassin, jambes, revers du masque et sous-couche sont reconstruits.','Le collier est une pièce de cou distincte, les plaques centrales du pagne sont extraites de la figure équipée et suivent le bassin.','Le canon est une arme distincte ; son pivot au support et sa bouche à gauche sont des repères de travail.'])

id='series02-rhino-rider';o=(42,26,440,930)
g=lambda s,n,c,d,**kw:gear(s,n,c,d,o,**kw)
items=[
 g('mask','Biomask blanc marqué',[1029,9,136,173],[196,18,132,161]),
 g('dreads','Dreadlocks noires du cavalier',[1175,13,231,188],[157,36,212,218]),
 g('chest','Plastron blanc segmenté',[1100,206,182,216],[174,191,175,201]),
 g('neck-wrap','Col noir du cavalier',[208,169,94,29],[211,164,94,58],polygon=[[212,169],[298,169],[297,197],[215,197],[210,190]],z=43),
 g('upper-arm-armor-back','Protection noire et plaque de bras arrière',[87,244,91,121],[87,244,91,121],polygon=[[123,247],[156,258],[174,287],[159,326],[137,360],[90,339],[99,313],[106,281]]),
 g('upper-arm-armor-front','Protection noire et plaque de bras avant',[348,243,76,121],[348,243,76,121],polygon=[[358,247],[385,258],[405,293],[421,338],[381,358],[363,327],[351,284]]),
 g('shoulder-back','Épaulière blanche arrière',[968,189,132,131],[104,155,112,140]),
 g('shoulder-front','Épaulière blanche avant',[1276,196,124,123],[314,156,112,138]),
 g('gauntlet-back','Gantelet pointu arrière',[981,321,101,149],[51,338,87,132],rot=-8),
 g('gauntlet-front','Gantelet pointu avant',[1302,321,102,149],[384,338,90,132],rot=9),
 g('glove-back','Main gantée arrière',[37,454,69,124],[37,454,69,124],keepDisconnected=True),
 g('glove-front','Main gantée avant',[412,451,72,127],[412,451,72,127],keepDisconnected=True),
 g('belt','Ceinture du cavalier',[1090,428,204,54],[174,374,177,54]),
 g('loincloth','Pagne noir déchiré',[1086,479,211,342],[143,416,239,365]),
 g('thigh-armor-back','Cuissard blanc arrière',[979,483,95,134],[133,488,76,128]),
 g('thigh-armor-front','Cuissard blanc avant',[1310,482,94,135],[312,488,78,127]),
 g('knee-back','Genouillère blanche arrière',[996,608,75,92],[149,616,69,88]),
 g('knee-front','Genouillère blanche avant',[1315,608,75,92],[315,616,69,88]),
 g('greave-back','Grève blanche arrière',[988,705,102,164],[123,704,94,140]),
 g('greave-front','Grève blanche avant',[1293,705,102,164],[304,704,93,140]),
 g('foot-armor-back','Botte blindée arrière',[975,869,121,127],[88,836,122,118]),
 g('foot-armor-front','Botte blindée avant',[1279,868,122,128],[329,836,122,118])
]
weapons=[{'type':'polearm','name':'Lance du cavalier à trois pointes','crop':[1439,10,76,958],'pivot':[.5,.55],'longSideRigPx':330,'rotationDegrees':90}]
save(id,[36,15,448,946],[508,24,444,934],items,weapons,['Le cavalier est séparé de sa monture. L’armure et la vue frontale debout sont une adaptation du cavalier de la référence montée.','Les gants, le col noir et les protections de haut de bras sont réellement isolés depuis la figure équipée ; ces deux protections de bras suivent les bras supérieurs, séparément des épaulières. La sous-couche native laisse quelques raccords de peau entre les pièces, alors que la figure équipée porte une sous-couche noire plus continue. La monture reste une étude statique séparée ; aucune commande de monte ni animation n’est ajoutée.'],mount={'name':'Rhinocéros blindé et bardage','sourceFile':'mounts/series02-rhino-rider-mount-kit.png','fidelityNote':'Étude native statique avec cavalier, monture seule et pièces de bardage ; angles cachés reconstruits depuis la référence frontale. Aucun rig monté jouable. Le corps seul a été corrigé pour retirer son anneau de corne.'})

id='series02-crescent-axe';o=(29,22,439,940)
g=lambda s,n,c,d,**kw:gear(s,n,c,d,o,**kw)
items=[
 g('dreads','Dreadlocks longues à bagues',[1126,11,212,234],[121,42,214,358],keepDisconnected=True,polygon=[[1126,11],[1210,11],[1210,55],[1205,130],[1198,245],[1295,245],[1289,130],[1298,55],[1298,11],[1338,11],[1338,245],[1126,245]]),
 g('backpack','Bloc dorsal et sangle',[965,49,131,132],[79,91,124,111],z=6),
 g('shoulder-back','Épaulière lamellaire arrière',[960,184,133,122],[94,188,87,112]),
 g('chest','Harnais de torse ouvert',[1103,242,213,174],[165,200,163,192]),
 g('gauntlet-back','Gantelet arrière',[964,300,111,150],[41,341,88,149],rot=-3),
 g('gauntlet-front','Gantelet avant',[1340,296,110,149],[378,341,92,149],rot=1),
 g('belt','Ceinture de corde',[1104,418,198,65],[163,394,167,59]),
 g('loincloth','Long pagne de tissu brut',[1136,479,133,375],[213,443,96,375]),
 g('thigh-armor-back','Plaques de cuisse arrière',[981,457,94,145],[124,448,85,120]),
 g('thigh-armor-front','Plaques de cuisse avant',[1331,441,95,164],[299,464,88,146]),
 g('trophies','Crâne-trophée de hanche',[1363,122,122,166],[295,418,106,146],z=56),
 g('greave-back','Grève angulaire arrière',[1021,595,107,160],[106,695,108,137]),
 g('greave-front','Grève angulaire avant',[1273,596,107,160],[299,695,108,137]),
 g('foot-armor-back','Bandes de pied arrière',[1027,751,84,78],[99,819,88,70]),
 g('foot-armor-front','Bandes de pied avant',[1289,752,83,78],[326,819,88,70])
]
weapons=[{'type':'heavy-melee','name':'Hache à grand croissant et pointe dentelée','crop':[912,808,611,200],'pivot':[.43,.46],'longSideRigPx':260,'rotationDegrees':0,'flipX':True}]
save(id,[24,20,446,943],[477,20,443,944],items,weapons,['La silhouette à épaules épineuses, le harnais ouvert, le pagne long et le crâne de hanche sont conservés comme pièces distinctes. La palette n’est pas donnée par le dessin monochrome initial.','Le centre du module de dreadlocks est évidé par sélection polygonale afin de laisser le visage nu visible ; les mèches restent devant le torse. Le bloc dorsal n’est pas déclaré canon ; sa forme source ne permet pas de confirmer une fonction de tir.','Hache enregistrée séparément dans la famille lourde existante ; prise et orientation restent des placements de travail.'])
print('wrote four layouts')
