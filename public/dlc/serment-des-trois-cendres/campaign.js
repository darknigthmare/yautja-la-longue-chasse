/* Five regions per chapter. The dialogue script supplies the opening, closing and verdict scenes. */
'use strict';
window.CAMPAIGN = (() => {
  function sector(name, layout, kind, target, brief, objective, hint) {
    return {name, layout, kind, target, brief, objective, hint};
  }
  return [
    {id:'Q01', title:'Le masque dans le sel', world:0, minutes:15, sectors:[
      sector('La tente sous la quille','cloister','talk',1,'Sa’ren attend sous la quille, la manche de sa bure décousue pour panser une brûlure. Le biomask qu’il t’a confié répète l’appel.','Retrouver Sa’ren et examiner la jugulaire du biomask.','Le Jedi tend le masque au premier abri. Retournez-le pour en examiner l’attache.'),
      sector('Le lit du lac','basin','track',2,'Le sel a pris l’empreinte d’une semelle et le bord d’une caisse. La marée de poussière les efface par endroits.','Relever les deux empreintes.','Un balayage thermique révèle les points de passage.'),
      sector('Les cairns blancs','gallery','recover',2,'Une vieille balise de clan a été couchée. Deux éléments du support manquent à l’appel.','Retrouver les attaches du biomask.','Les abords des salles restent plus sûrs que leur centre.'),
      sector('L’ombre du palan','switchback','track',3,'Une piste coupe trois fois les glissières du palan. La personne qui a porté le masque avait le pas régulier.','Suivre la piste jusqu’au palan.','Comparez les contacts successifs au biomask.'),
      sector('L’abri des veilleurs','cloister','relay',1,'Le guetteur a conservé les derniers battements reçus avant la chute du phare.','Accorder le récepteur du refuge.','Dans le dossier, distinguez la blessure de la pilote du pas de son imitateur.')
    ]},
    {id:'Q02', title:'La piste froide', world:0, minutes:16, sectors:[
      sector('La rampe du phare','switchback','track',3,'Les bornes de portage dépassent à peine du sel. Une corde d’amarrage relie leurs ombres.','Relever le câble enterré.','L’empreinte d’un câble est plus régulière qu’un filet de sable.'),
      sector('Le miroir fendu','basin','relay',1,'Le premier relais s’est penché vers le lac. Le vent siffle même dans les silences du message.','Accorder le relais du miroir.','Mémorisez ce qui précède la première syllabe.'),
      sector('Les tables de halite','delta','relay',1,'Le second relais, sous les tables, reprend l’appel plus tard que celui du miroir.','Accorder le relais de halite.','Les coudes du réseau offrent des angles morts aux sentinelles.'),
      sector('L’échine des pylônes','gallery','relay',1,'Au troisième relais, le retour du signal s’entend avant la fin de sa propre phrase.','Isoler le relais de crête.','Les trois stations portent le même sceau de maintenance.'),
      sector('La poulie des haleurs','cistern','recover',2,'Une griffe de remorquage serre la ligne. Le câble file sous une coque renversée.','Relever le crochet et son numéro de coque.','Le défaut commun aux appels désigne leur origine.')
    ]},
    {id:'Q03', title:'La nef échouée', world:0, minutes:17, sectors:[
      sector('La coque à ciel ouvert','gallery','track',3,'Dans les fissures du bordé, le sable garde le contour des caisses sorties après l’échouage.','Reconstituer le trajet de déchargement.','Les vérins ont porté le poids vers l’intérieur avant le transfert.'),
      sector('Le pont des bols','cloister','recover',3,'Trois râteliers pendent dans le réfectoire. Les passagers prenaient un bol chacun.','Examiner les trois râteliers numérotés.','Une encoche par bol, quatre encoches par râtelier.'),
      sector('La soute inversée','switchback','forge',2,'Des cloisons étanches ont fermé le passage vers les archives quand la nef a basculé.','Débloquer les deux cloisons.','Guettez les signaux des mécanismes avant de les relancer.'),
      sector('Le carré de quart','cistern','relay',2,'Deux alimentations de secours desservent le carré où la pilote dormait.','Rétablir le lecteur de bord.','Si le passage se referme sous le feu, repliez-vous derrière une cloison.'),
      sector('La niche de ballast','gallery','recover',1,'La pilote a glissé son registre dans le logement d’un lest. La couverture est grasse, les pages sèches.','Extraire le registre du convoi.','La ligne de transfert a été inscrite après celle de l’évacuation.')
    ]},
    {id:'Q04', title:'Le gué des muets', world:1, minutes:15, sectors:[
      sector('La grève aux amarres','basin','track',2,'Depuis la grève, les racines semblent nouées au hasard. Certaines portent des anneaux de halage usés.','Identifier l’ancien débarcadère.','Les anneaux polis indiquent un passage fréquent.'),
      sector('Le chenal sans oiseaux','delta','relay',2,'Les signaux de brume sont éteints. Dans l’eau stagnante, un feu mal orienté crée deux passages identiques.','Rallumer les balises aval.','Relevez le niveau de la laisse de crue.'),
      sector('Les passerelles basses','switchback','recover',3,'La corde du bac s’est divisée entre trois passerelles. Des ferrures y portent encore la marque des passeurs.','Ramener trois ferrures de guidage.','Suivez les plateformes jusqu’à leurs piles.'),
      sector('Les racines jumelles','cistern','track',3,'Le chenal couvre les anciennes marques les unes après les autres. La dernière domine le gué.','Suivre la ligne haute du gué.','La route monte à mesure que s’efface le sillage des barges.'),
      sector('Le feu des passeurs','cloister','talk',1,'Une passeuse attend près du brasier couvert. Elle a vu les barges revenir à vide.','Retrouver la passeuse.','Une route de retour doit rester praticable avec douze passagers.')
    ]},
    {id:'Q05', title:'La nasse', world:1, minutes:18, sectors:[
      sector('Le treuil de vase','cistern','forge',2,'Les mailles du filet pendent à deux treuils. Les desserrer ensemble empêchera la poche de tomber à l’eau.','Desserrer les freins de la nasse.','Les captifs ont marqué la corde du bas avec des morceaux de bol.'),
      sector('Le filet extérieur','delta','rescue',1,'Trois personnes gardent le filet soulevé au-dessus d’Er. Un passage s’ouvre sur la berge.','Libérer le premier groupe de quatre.','Éloignez les gardiens de la nasse avant d’intervenir.'),
      sector('La cour des flotteurs','basin','rescue',1,'Un second groupe a retenu quatre flotteurs pour garder la tête hors de l’eau.','Libérer le deuxième groupe de quatre.','Le deuxième quai donne sur la route balisée du gué.'),
      sector('La dernière maille','cloister','rescue',1,'La pilote tient une lampe entre ses dents. D’une main elle recompte les quatre dernières épaules.','Libérer le troisième groupe de quatre.','La pilote attend que le passage soit sûr avant de donner le départ.'),
      sector('Le débarcadère couvert','gallery','talk',1,'Les passagers rejoignent le feu de la passeuse. La pilote vous confie où elle a caché la clef du convoi.','Entendre la pilote et vérifier le compte.','Les prisonniers ont embarqué en trois groupes.')
    ]},
    {id:'Q06', title:'Le témoin sous l’eau', world:1, minutes:16, sectors:[
      sector('Le coude de l’amarre','delta','track',3,'L’amarre d’une barge noyée se perd dans les racines. La pilote l’avait nouée avant de jeter sa clef.','Repérer les trois points de ragage.','La corde a entaillé le bois du côté de l’épave.'),
      sector('Le ponton des sondes','gallery','relay',2,'Les deux sondes du vieux ponton peuvent encore comparer la profondeur des passes.','Étalonner les sondes de rive.','Un lit de métal fait sonner les deux postes à la fois.'),
      sector('La barge sous les racines','cistern','forge',2,'Les caissons d’accès sont soudés par la vase et la rouille. Le second ouvre sur la cabine de veille.','Dégripper les deux accès du ponton.','Les gardes prennent les allées dégagées pour approcher.'),
      sector('La cloche du plongeur','switchback','recover',1,'Une cloche garde une poche d’air au-dessus d’un siège arraché. Une dent de métal dépasse du limon.','Récupérer la clef des convois.','La clef porte le sceau original de Sa’ren.'),
      sector('Le séchoir à filets','cloister','relay',1,'Au séchoir, les contacts de la clef reprennent. Le dernier quai est encore dans sa mémoire.','Décoder le dernier passage.','Lisez le sens du trajet avant de donner un cap au vaisseau.')
    ]},
    {id:'Q07', title:'Les noms dans la suie', world:2, minutes:15, sectors:[
      sector('Le quai noir','gallery','track',3,'Des doigts ont balayé la poussière des pupitres. Ailleurs, la suie est intacte.','Suivre les traces du commis.','Les bords clairs sont les plus récents.'),
      sector('Les casiers d’empreintes','cloister','recover',3,'Les insignes du clan sont rangés par lot. Sous leur cire, on distingue encore les initiales des porteurs.','Relever les trois lots d’insignes.','Chaque lot correspond à une poche de la nasse.'),
      sector('La galerie des numéros','switchback','relay',2,'Les tables d’inscription ont gardé deux mains différentes : un maître qui rature et une apprentie qui recopie.','Relire les deux écritures.','Comparez la pression des griffes avant de suivre la signature.'),
      sector('La chambre à calques','cistern','recover',1,'Le registre est roulé dans une chemise de refroidissement. Les douze noms y figurent encore.','Récupérer la liste des noms.','Keshra a écrit sous les numéros de série.'),
      sector('L’antenne des maisons','basin','relay',1,'Un message peut encore atteindre les maisons concernées et la patrouille des Enforcers.','Transmettre les preuves aux Enforcers.','Choisissez la pièce qui relie un insigne à son porteur.')
    ]},
    {id:'Q08', title:'La gorge des soufflets', world:2, minutes:16, sectors:[
      sector('Le lit de coulée','basin','track',3,'Les veines blanches du laitier montrent quelles branches du four sont encore alimentées.','Remonter les trois veines chaudes.','Au croisement, cherchez l’amont des coulées.'),
      sector('La bouche d’admission','gallery','forge',1,'La première bouche avale l’air du quai. Son volet n’a jamais été fermé depuis le redémarrage.','Interrompre l’admission.','Le grondement baisse quand le volet est au repos.'),
      sector('La chambre des peaux','cistern','forge',2,'Les soufflets travaillent en alternance, tendus sur des cadres de métal.','Isoler les deux soufflets.','Chaque poste a son propre cycle.'),
      sector('Le canal des matrices','switchback','recover',2,'Les matrices refroidissent dans leurs rails. Deux empreintes permettraient encore de reproduire le sceau volé.','Retirer les deux empreintes maîtresses.','Les montants de presse coupent les lignes de tir.'),
      sector('Le verrou de scorie','cloister','forge',1,'Le verrou fige la coulée. Derrière la porte, deux pas se rapprochent à des cadences différentes.','Consigner le dernier conduit.','Vérifiez l’ordre des opérations sur les relevés de la forge.')
    ]},
    {id:'Q09', title:'Deux sabres dans la cendre', world:2, minutes:20, sectors:[
      sector('Le quai des témoins','cloister','talk',1,'Sa’ren attend la patrouille au quai. Sous sa bure, sa main gantée reste sur la commande de la porte.','Confier la route de secours à Sa’ren.','La pilote et les passagers sont en sécurité.'),
      sector('La rampe des creusets','switchback','track',2,'Une entaille profonde fend l’obsidienne. Plus loin, une seconde lame a marqué le côté opposé du passage.','Lire les traces des deux Sith.','Le maître travaille dans l’axe, l’apprentie cherche le flanc.'),
      sector('Les trois contrepoids','gallery','forge',3,'Même privés des soufflets, les monte-charges peuvent encore bloquer la voie des Enforcers.','Libérer la course des trois contrepoids.','Un sas dégagé maintient l’accès au quai.'),
      sector('Le seuil rouge','cistern','relay',1,'Deux sabres rouges découpent la vapeur. Entre leurs porteurs, la lumière de veille s’éteint puis revient.','Ouvrir le dernier seuil.','Gardez une réserve pour rompre leur approche croisée.'),
      sector('La halle des deux ombres','basin','duel',2,'Vharak s’avance du centre de la halle. Keshra profite de son ombre pour quitter votre champ de vision.','Désarmer les deux Sith puis décider du sort de Keshra.','Surveillez la préparation du maître et le déplacement de l’apprentie. Les piliers laissent un passage sur chaque flanc.')
    ]}
  ];
})();
