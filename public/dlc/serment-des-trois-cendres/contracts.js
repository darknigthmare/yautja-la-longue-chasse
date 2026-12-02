'use strict';
window.HuntContracts = (() => {
  function stage(area,layout,method,places,instruction,success){return {area,layout,method,places,instruction,success};}
  function ending(label,mark,use,reply,perk){return {label,mark,use,reply,perk};}
  const quests = [
    {id:'C01',title:'Le pas sans trophée',world:0,unlock:0,giver:'Khar',clan:'Veines blanches',actor:'stalker',discipline:'Pistage',offer:'Khar repère un coureur cristé qui a échappé à trois adultes. Il te défie de distinguer ses vrais passages des reflets du sel. La preuve exigée est une trajectoire exacte. Un cadavre lui serait inutile.',stages:[
      stage('Les crêtes du coureur','basin','trace',['Crête du levant','Dent de halite','Bord de l’ornière'],'Pointe le scanner sur les empreintes froides. Les trois marques n’ont pas pris le sel à la même heure.','La démarche irrégulière d’un vieux coureur se sépare des pistes du troupeau.'),
      stage('L’ombre aux trois bonds','switchback','stalk',['Lit de poussière','Pente sèche','Horizon fendu'],'Rejoins les trois passages du coureur. Mesure sa signature au scanner depuis deux à cinq pas. De trop près, il bondit hors de portée.','Le biomask reconstitue un trajet que nul dans la loge ne connaissait.'),
      stage('La table des empreintes','gallery','carry',['Plaque de croûte','Table de Khar'],'Prélève le moulage de sa dernière empreinte et rapporte-le entier sur la table de Khar.','Le vieux chasseur mesure le pas et te laisse décider qui en connaîtra le tracé.')],endings:[
      ending('Inscrire le tracé pour la loge','Stèle des pas francs','Relire la piste de Khar','La loge ouvre le tracé aux chasseurs. Khar t’enseigne à maintenir le balayage plus longtemps.','scan'),
      ending('Effacer les dernières coordonnées','Sable sans marque','Demander un angle mort','Le coureur garde son refuge. Khar indique les abris qui laissent retomber la poursuite.','cover')]},
    {id:'C02',title:'Le cercle du premier sang',world:0,unlock:1,giver:'Yek',clan:'Veines blanches',actor:'sentinel',discipline:'Parade',offer:'Yek, champion des Veines blanches, refuse qu’un rival compte comme victoire une frappe portée pendant la préparation d’un autre chasseur. Il exige trois échanges vus du cercle et une ouverture gagnée en face de lui.',stages:[
      stage('Les bornes d’accord','cloister','orient',['Borne du témoin','Borne du rival','Borne du juge'],'Rejoins les trois bornes. Tourne leurs visées vers la borne suivante. La dernière doit regarder la porte du juge.','Les témoins voient désormais les deux mains du champion.'),
      stage('Le cercle de craie','basin','parry',['Premier échange','Deuxième échange','Dernier échange'],'Entre dans la garde du champion. Pare au cercle orange trois fois. Les lames ne comptent pas durant les appels.','Yek abaisse son bras et invite enfin la touche libre.'),
      stage('La dalle du juge','cloister','duel',['Yek, champion du cercle'],'Gagne le duel à la lame. Une parade te donne une ouverture supplémentaire. Un échec te ramène à l’entrée du cercle.','Le juge reconnaît ta première touche franche. Yek tend sa marque de poignet.')],endings:[
      ending('Rendre sa marque à Yek','Marque rendue','Reprendre la garde de Yek','Yek conserve l’insigne et transmet personnellement son enchaînement de parade.','guard'),
      ending('Porter la marque du cercle','Bracelet du juge','Faire reconnaître le défi','Le juge inscrit ton nom. Les porteurs du bracelet trouvent un médicomp au cercle de départ.','heal')]},
    {id:'C03',title:'Le nom sous le sel',world:0,unlock:2,giver:'Tsa',clan:'Maison des Jugulaires',actor:'enforcer',discipline:'Mémoire des masques',offer:'Deux biomasks non réclamés ont été transportés ensemble. Tsa reconnaît l’encoche de sa maison, mais refuse de nommer le second porteur sans vérifier ses attaches. Deux prétendants attendent ta décision.',stages:[
      stage('Le caveau des attaches','cistern','trace',['Courroie large','Anneau double','Rivure dentelée'],'Scanne les trois attaches dans leur dépôt. Compare les entailles laissées par les anciennes poignées.','La première visière porte un chevron blanchi. Le second casque conserve un croc replié.'),
      stage('La galerie des lignées','gallery','match',['Masque au chevron','Masque au croc','Socle du croc','Socle du chevron'],'Prends un seul biomask à la fois. Porte le chevron au socle du chevron, le croc au socle du croc. Le mauvais socle refuse sa patte d’attache.','Les deux lignées peuvent désormais être distinguées sans forcer leur récit.'),
      stage('L’alcôve des porteurs','cloister','carry',['Tablette des attaches','Alcôve de Tsa'],'Transporte la tablette portant les deux empreintes jusqu’au seuil de Tsa.','Les maisons reconnaissent les pièces. Elles diffèrent sur le droit de les exposer.')],endings:[
      ending('Restituer les masques aux maisons','Deux supports vides','Lire les attestations','Les visières rejoignent leurs maisons respectives. Tsa fournit une charge de brassard aux visiteurs.','cell'),
      ending('Sceller les visières ensemble','Niche des deux visières','Étudier la visière scellée','Les maisons gardent les noms et le caveau garde les visières. Leur double optique affine la lecture thermique.','scan')]},
    {id:'C04',title:'La coutume des deux rives',world:1,unlock:3,giver:'Orr',clan:'Deux Rives',actor:'ranger',discipline:'Balisage territorial',offer:'Deux loges revendiquent un même passage lorsque la mangrove se retire. Orr veut des bornes lisibles depuis les deux berges. Les deux maisons ont accepté de te voir arbitrer leur passage.',stages:[
      stage('Les bornes de rive','delta','trace',['Racine amont','Souche bifide','Dalle aval'],'Lis au biomask les marques de marée laissées par chaque loge.','Le même gué peut suivre deux lignes quand l’eau change.'),
      stage('Le passage en vis-à-vis','cistern','orient',['Mire d’aval','Mire d’amont','Passage haut'],'Oriente les trois mires d’une rive à l’autre. Le compas sur place indique le gisement mesuré depuis la borne.','Les deux abords se voient sans franchir la limite de l’autre rive.'),
      stage('Le gué disputé','basin','stealth',['Premier pivot','Second pivot','Arbre du partage'],'Traverse le gué sans te faire arrêter dans le faisceau des observateurs. Lis le balisage depuis les trois pivots.','Chaque maison a pu vérifier le passage sous le regard de ses rivaux.')],endings:[
      ending('Consacrer une borne commune','Borne des deux rives','Consulter les marées','Les deux maisons assurent ensemble la veille. Leurs vigies indiquent les angles morts.','cover'),
      ending('Alterner les droits de passage','Borne des nuits alternées','Consulter le tour de garde','Les loges se relaieront à chaque marée. La loge de garde ravitaille le brassard.','cell')]},
    {id:'C05',title:'Les dents de la nasse',world:1,unlock:4,giver:'Savak',clan:'Mâchoires de vase',actor:'stalker',discipline:'Rabattage',offer:'Une gueule de vase a appris à contourner les filets d’une meute de chasse. Savak réclame une piste assez large pour un rabattage loyal. Il connaît la différence entre conduire une bête face aux chasseurs et la trouver déjà entravée.',stages:[
      stage('Le lit des mâchoires','cistern','snare',['Crochet aval','Mâchoire de jonc','Goulet étroit'],'Décharge la tension de chaque piège avant de retirer sa dent. Observe le repère sûr inscrit sur le cadre.','Les pièges sont tombés. La bête pourra franchir le goulet sur ses quatre pattes.'),
      stage('La goutte de sillage','delta','lure',['Souille de chasse','Fourche froide','Anneau de la meute'],'Prends le leurre à la souille. Entretiens son odeur à courte portée de la bête et guide-la via la fourche jusqu’à l’anneau.','La gueule de vase franchit la ligne par ses propres moyens et fait face à la meute.'),
      stage('Les témoins du rabattage','gallery','carry',['Anneau de mue','Table de Savak'],'Rapporte la mue tombée au passage. Elle porte encore l’empreinte de nage qu’attendait Savak.','La meute enregistre un rabattage régulier. Reste à dire qui aura l’usage de cette piste.')],endings:[
      ending('Ouvrir le passage aux meutes voisines','Piste aux empreintes multiples','Lire le sillage des meutes','Des observateurs de plusieurs loges laissent des relevés thermiques à la souille.','scan'),
      ending('Réserver le passage à la meute locale','Anneau de Savak','Recevoir le soin de la meute','La meute entretient seule le passage et laisse un médicomp à son entrée.','heal')]},
    {id:'C06',title:'La veillée sans masque',world:1,unlock:5,giver:'Isha',clan:'Veilleurs sous racines',actor:'passeuse',discipline:'Infiltration',offer:'Isha demande une veillée où la piste doit se lire à l’oreille et sous la paume. Elle fera garder les passages. Sur ce terrain, activer le biomask annule la tentative en cours, comme l’exige cette loge précise.',stages:[
      stage('Le bois des trois écoutes','delta','listen',['Écorce creuse','Pilier du bac','Mare d’échos'],'Traverse sans scanner. À chaque poste, arrête-toi et écoute le bref appel depuis le point marqué.','Trois timbres distinguent la rive, le ponton et le bois creux.'),
      stage('Le cercle des veilleurs','cloister','stealth',['Traverse du silence','Tresse de veille','Porche aveugle'],'Observe les directions des veilleurs. Traverse successivement les trois postes à couvert de leur angle mort.','Personne n’a rompu le silence en passant le porche.'),
      stage('La cloche sans battant','cistern','orient',['Cloche de rive','Cloche de bois','Cloche du porche'],'Sans scanner, tourne chaque pavillon en direction du suivant afin que le dernier appel atteigne Isha.','La veillée peut être répétée par le son seul. Isha te laisse décider comment la transmettre.')],endings:[
      ending('Graver le rythme au porche','Cloche gravée','Enregistrer le rythme','Les nouvelles recrues peuvent lire la veille au porche. Son rythme stabilise leur garde.','guard'),
      ending('Transmettre la veillée de vive voix','Tresse de la vieille veille','Écouter la veilleuse','La loge choisit un témoin vivant pour chaque veillée. Isha partage ses passages discrets.','cover')]},
    {id:'C07',title:'La lame de rebut',world:2,unlock:6,giver:'Khorr',clan:'Fondeurs du laitier',actor:'sentinel',discipline:'Forge',offer:'Khorr propose une épreuve de forge à partir d’un lot que la maison a rejeté. Le maître veut savoir si le rebut supporte une mise à l’épreuve ou s’il mérite seulement d’identifier les pièces douteuses.',stages:[
      stage('Les trois coulées','gallery','trace',['Barre à grain large','Barre fendue','Barre dense'],'Repère les inclusions des trois barres au biomask. Khorr a besoin des températures de leur cœur.','La barre dense peut supporter la reprise. Les deux autres serviront de témoins.'),
      stage('La ligne de frappe','basin','forge',['Sole de chauffe','Enclume de reprise','Bac de trempe'],'À chaque poste, règle la chauffe puis frappe lorsque le trait mobile traverse le créneau clair. Le poste recommence si la pièce a refroidi.','Le fil a tenu à la frappe et les trois repères de trempe sont visibles.'),
      stage('Le banc des essais','cloister','carry',['Pièce refroidie','Étai de Khorr'],'Porte la pièce refroidie au banc. Elle ne peut recevoir son usage qu’après l’essai.','Khorr propose une lame d’entraînement ou un poinçon qui rendra le rebut identifiable.')],endings:[
      ending('Forger une lame d’épreuve','Lame au grain large','Reprendre le salut de forge','Khorr réserve la lame aux apprentis. L’exercice affermit la parade.','guard'),
      ending('Tailler un poinçon de contrôle','Poinçon du rebut','Consulter le banc de contrôle','Le rebut sera marqué par lot. Khorr raccorde le banc à ton brassard.','cell')]},
    {id:'C08',title:'La dette du maître d’armes',world:2,unlock:7,giver:'Tenak',clan:'Maison du Poignet noir',actor:'enforcer',discipline:'Combat de clan',offer:'Un maître d’armes a enseigné une prise interdite par sa propre maison avant de la renier. Tenak veut la voir en situation et accepte de perdre sa créance si le témoignage du cercle le justifie.',stages:[
      stage('La chambre des prises','cloister','match',['Gantelet du maître','Gantelet de l’élève','Étai de l’élève','Étai du maître'],'Rends chacun des deux gantelets à son étai. Le pouce renforcé identifie le maître, la rainure ouverte son élève.','Les deux équipements révèlent la différence de prise entre les maisons.'),
      stage('La cour du poignet','gallery','parry',['Garde haute','Garde basse','Reprise croisée'],'Pare les trois engagements annoncés par le maître. Le cercle reconnaît les ouvertures obtenues face à lui.','La prise du maître sert à détourner la lame. Son élève en avait modifié le retour.'),
      stage('Le dernier échange','basin','duel',['Maître au poignet noir'],'Désarmer le maître au dernier échange. Sa garde tombe après une attaque annoncée ou une parade au contact.','Le maître désarmé accepte la décision des témoins. Tenak attend ton verdict sur la dette.')],endings:[
      ending('Rendre la dette à la maison','Sceau du poignet noir','Lire la sentence de Tenak','La maison reçoit une obligation de service. Tenak entretient le médicomp du quai.','heal'),
      ending('Rayer la dette devant les témoins','Tablette rayée','Revoir la prise du maître','Les témoins rayent la dette. Le maître enseigne librement sa garde première.','guard')]},
    {id:'C09',title:'La place du masque vide',world:2,unlock:8,giver:'Asha',clan:'Gardiens des Alcôves',actor:'enforcer',discipline:'Mémoire de lignée',offer:'Asha conserve un emplacement sans nom dans la halle des lignées. Elle veut restituer le regard de ses trois témoins avant de décider si le vide doit demeurer visible. Le porteur disparu pourrait n’avoir laissé aucun trophée.',stages:[
      stage('Les ombres du piédestal','cistern','listen',['Piédestal bas','Niche des brasiers','Dalle fendue'],'Écoute les résonances des trois emplacements à l’arrêt. La pierre pleine et la niche creuse ne rendent pas le même son.','La niche vide était présente avant l’ouverture du dernier brasier.'),
      stage('La halle des trois témoins','cloister','inward',['Premier témoin','Deuxième témoin','Troisième témoin'],'Tourne les trois piédestaux vers le centre géométrique de la halle. Utilise la boussole et le point central de la carte.','Les trois regards se croisent sur une place effectivement laissée vide.'),
      stage('L’alcôve sous la forge','switchback','carry',['Support sans visière','Alcôve d’Asha'],'Porte le support seul jusqu’à l’alcôve. Une place vacante suffit à établir la continuité de la lignée.','Asha tient le support. Aucun nom ne sera inventé pour le remplir.')],endings:[
      ending('Exposer la place vide','Piédestal sans biomask','Relire les ombres du hall','Le vide rejoint le parcours des témoins. Les lignes de vue sont conservées dans le biomask.','scan'),
      ending('Sceller l’alcôve sans nom','Alcôve close','Prendre le passage intérieur','La maison conserve la niche à l’abri. Ses gardiens enseignent un passage de repli.','cover')]}
  ];
  const voices = {
  "C01": {
    "open": "Approche. Ce creux-là, tout le monde le voit. Celui d’à côté, personne. Rapporte-moi la distance entre les deux. Laisse ses pattes au coureur.",
    "replies": [
      "Asseyez-vous autour de la dalle. Toi qui as lu la piste, montre aux jeunes où tu l’as perdue avant de la retrouver.",
      "Il manque le dernier tournant. Bien. Tu gardes sa tanière, je garde ta parole. Viens, je vais te montrer comment il nous a semés."
    ]
  },
  "C02": {
    "open": "Quand je ferme le poing, attends. Quand je l’ouvre, regarde-moi en face. Mon frère comptera les coups que nous aurons vus tous les deux.",
    "replies": [
      "Tu me rends ma marque devant ceux qui m’ont vu tomber. Prête-moi ton poignet. Ce mouvement-là, je te le dois.",
      "Passe ton pouce sous l’attache. Le juge y verra ma griffe et saura contre qui tu as gagné."
    ]
  },
  "C03": {
    "open": "Le sel a pris les visages. Il n’a pas pris les attaches. Dans ma maison, on noue la dernière courroie de la main gauche. Regarde avant de prononcer un nom.",
    "replies": [
      "Deux seuils, deux retours. Je peux enfin frapper chez eux sans demander lequel ils ont perdu.",
      "Je laisserai les deux noms dehors. Que les familles puissent les toucher, même si les visières restent ici."
    ]
  },
  "C04": {
    "open": "À marée basse, je peux traverser le gué en six pas. Mon voisin en compte sept depuis l’autre rive. Place-toi là où chacun peut voir tes mains.",
    "replies": [
      "À la prochaine crue, je viendrai avec sa loge. Il tiendra la borne pendant que je creuse.",
      "Donne-moi le premier tour de nuit. Mon voisin saura où je suis à la lueur de ma veilleuse."
    ]
  },
  "C05": {
    "open": "Écoute le jonc. Une dent de piège y chante encore. Je veux voir la gueule de vase choisir son passage quand toutes les dents seront tombées.",
    "replies": [
      "Je porterai le premier relevé chez nos voisins. Ils riront de voir où la bête nous a fait marcher en rond.",
      "Mon groupe a demandé cette piste. Il répondra aussi des nasses qui y repousseront. Prends de quoi soigner ta jambe."
    ]
  },
  "C06": {
    "open": "Pose le biomask près du bol. La dernière fois que j’ai entendu ce veilleur, il a laissé toute une respiration entre deux notes. Garde-lui cette place.",
    "replies": [
      "Ils entendront sa respiration avant la mienne. C’est ainsi que je peux raconter sa veille sans lui voler la parole.",
      "Je connais une maison qui attend encore ce son. Enveloppe le bol. Je ferai le trajet moi-même."
    ]
  },
  "C07": {
    "open": "Frappe à plat. Entends-tu le petit bruit qui vient après le métal ? Cette coulée s’est séparée en refroidissant. Je veux savoir ce qu’on peut en tirer sans trahir celui qui la portera.",
    "replies": [
      "Qu’on la donne au premier apprenti qui saura dire où elle plie. Il aura appris quelque chose avant même de la lever.",
      "Je vais marquer le lot devant ceux qui l’ont coulé. À la prochaine chauffe, la faute portera mon poinçon."
    ]
  },
  "C08": {
    "open": "Voilà le gantelet avec lequel j’ai appris cette prise. Essaie sa fermeture. Ensuite seulement, viens nous dire à qui revient la dette.",
    "replies": [
      "J’entends la sentence. Ma maison recevra le service promis et racontera devant ses jeunes comment il est né.",
      "Tu as rayé la dette devant moi. Laisse-moi le trait sur la tablette. Je veux me souvenir de l’endroit précis où elle s’arrête."
    ]
  },
  "C09": {
    "open": "Ma mère essuyait ce socle avant tous les autres. Quand je lui demandais le nom du porteur, elle me remettait le linge. Va voir d’où ses trois témoins le regardaient.",
    "replies": [
      "Demain un jeune demandera ce qu’il doit voir ici. Je lui montrerai l’endroit où tu t’es tenu.",
      "Je ferme l’alcôve. Garde ton doigt sur le gond un instant. Voilà. Tu pourras dire que personne n’a glissé de masque derrière nous."
    ]
  }
};
  for (const quest of quests) quest.voice=voices[quest.id];
  return quests;
})();
