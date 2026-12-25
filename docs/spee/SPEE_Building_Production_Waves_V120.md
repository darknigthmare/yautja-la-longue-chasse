# SPEE V19 — Construction et colonies
100 modules candidats, 10 familles, hors index 202. Préserver les quatre modules 5 m observés lors de l'audit historique; vérifier état courant et dédupliquer avant production. Aucun coût ou dimension définitif.

## Structure
Fondation, Dalle, Mur plein, Mur vitré, Angle de mur, Toiture, Pilier, Poutre, Rampe, Escalier.

## Circulation et accès
Porte coulissante, Porte monumentale, Sas pressurisé, Couloir, Passerelle, Ascenseur, Échelle, Plateforme Predkour, Trappe, Passage multi-gabarit.

## Résidence Yautja
Chambre privée, Salle commune, Cuisine fictive, Sanitaires, Salle de repos, Terrasse, Vestiaire, Dressing armures, Bureau holographique, Jardin privé.

## Trophées et culture
Socle de trophée, Vitrine, Mur de trophées, Autel rituel, Salle de cérémonie, Archives biomask, Salle des ancêtres, Trône de clan, Étendard, Galerie historique.

## Chasse et compagnons
Chenil, Écurie terrestre, Volière, Bassin de montures, Infirmerie animale, Zone de dressage, Réserve clôturée, Observatoire de chasse, Dépôt de matériel, Plateforme de départ.

## Ateliers et industrie
Forge, Atelier biomask, Atelier armures, Atelier prothèses, Atelier Medicomp fictif, Raffinerie, Extracteur, Entrepôt, Atelier naval, Recyclage.

## Colonies et services
Habitat collectif, Marché, Clinique, Cantine, Serre, Parcelle agricole, Centre administratif, École, Station de transit, Centre de secours.

## Forteresses et pyramides
Mur d enceinte, Tour de garde, Porte fortifiée, Cour intérieure, Salle du conseil, Pyramide modulaire, Galerie rituelle, Chambre d épreuve, Arène d entraînement, Crypte historique.

## Habitats extrêmes
Dôme sous-marin, Tunnel immergé, Sas aquatique, Module abyssal, Habitat glaciaire, Abri volcanique, Plateforme flottante, Module orbital, Anneau habitable, Abri sans atmosphère.

## Réseaux et mobilier
Générateur fictif, Batterie, Conduit énergétique, Filtration atmosphérique, Réservoir, Éclairage, Table modulaire, Siège multi-gabarit, Rangement, Terminal de contrôle.

## Pilotes
001 fondation, 013 sas, 021 chambre, 031 socle, 041 chenil, 051 forge, 061 habitat collectif, 076 pyramide, 081 dôme sous-marin, 091 générateur. 90 extensions.
## Technique
BaseId, PlotId, ModuleInstanceId, SocketId, OwnerId, PermissionId, BuildJobId, ReceiptId. Graphe de support et sockets, prévisualisation, validation serveur si multijoueur, réservation intrants, commit atomique, démontage sans duplication, réseaux énergie/air/eau abstraits, navigation et portails, streaming, HLOD, culling conservateur, simulation agrégée colonie. Tests proposés : chevauchement, support, droits, crash, reprise, démontage, accès multi-gabarit, pression, sauvegardes anciennes et budgets CPU/GPU. Aucun test/runtime/merge/deploy.
