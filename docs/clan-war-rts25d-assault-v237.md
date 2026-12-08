# V237 — contrats de mission et retour physique du clan

Cette livraison prolonge la [V236](clan-war-rts25d-assault-v236.md) à partir du
commit `f1cc311988636e1b923e1d47f80bdf977df32328`. Elle corrige des écarts
concrets à la Bible dans l’assaut et les six premiers mandats du RTS continu,
puis ajoute les ressources graphiques effectivement utilisées par ces actions.
Le travail reste sur `feat/clan-war-rts25d-assault-art`, PR #254.

## Référentiel et portée

Le référentiel W3/W5 est l’export local
[`clanWarBibleV6Source.json`](../app/game/clanWarBibleV6Source.json), associé au
classeur `Yautja_V6_Bible_Cumulative_et_Dialogues.xlsx`, SHA-256 déclaré
`87ad5d1a6eaf49f2908a4457ef3f97b8f34db481a24bbc121d2e924559b19183`.
Les [compléments de décembre](campagne/complements-20261203/BIBLE_COMPLEMENTS.md)
demandent de conserver les contrats existants et la portée distincte des
résultats de chaque mode. Le binaire du classeur n’a pas été réimporté ni ses
octets comparés à nouveau pendant ce lot.

Deux audits conservent la distinction entre la conception, le comportement
actif au départ et la livraison :

- [Audit des 24 scénarios RTS et des 18 ouvrages](clan-war-rts-bible-audit-v237.md).
- [Audit transversal : identités, commandes, sauvegardes et art](clan-war-v237-transversal-audit.md).

Les paramètres W3 de rôle, d’effectif, d’XP, de fatigue et de coût sont
réutilisés. Les conversions en PV, les distances continues, les secondes et
la cadence des gestes restent des valeurs d’équilibrage du jeu. Elles ne sont
pas présentées comme des mesures des films ni comme une certification de la
Bible entière.

## Assaut : formations réelles et blessés identifiés

### Disponibilité de la formation

Le déploiement des nouveaux mandats conserve un état calculé à partir des
membres réellement aptes et affectés à l’équipe, de son expérience moyenne
et de sa fatigue. Le calcul utilise `estimateWarTeamV6` ; les PV initiaux et
les dégâts de l’acteur latéral suivent cette estimation. Une formation réduite
à un membre ne conserve donc plus automatiquement la résistance d’une équipe
complète. Les compétences anciennes de tir consomment également ce profil.

Cette correction couvre **W3-R11/R12/R15 et UP09**. Les formules tactiques
restent bornées : PV entre 1 et 45, dégâts entre 1 et 15 pour les nouveaux
profils. Les acteurs déjà archivés sans cet état gardent leurs anciennes
valeurs ; la restauration d’un nouveau profil le recalcule et compare ses
identités et valeurs à l’équipe propriétaire.

### Prise en charge sur le terrain

| Rôle et source | Geste effectif | Contraintes et conséquence |
| --- | --- | --- |
| U17, Unités de guerre ligne 22 | Rejoindre un membre blessé identifié, le prendre au contact et le ramener | Deux porteurs aptes au minimum, 4 AP de coordination ; mouvement ralenti, tirs suspendus ; extraction native au bastion pour 10 AP. |
| U18, Unités de guerre ligne 23 | Stabiliser une autre formation vivante, proche et à couvert | Consommables payés au coût d’entretien W3, deux échanges immobiles sans impact ; au plus 4 PV tactiques et jamais au-delà des PV initiaux. |

Chaque patient conserve son `memberId`, son équipe, son rôle, le territoire
et l’opération d’origine. La perte ou l’annulation du porteur dépose le patient
à sa position réelle. Une extraction exige le porteur vivant dans le périmètre
autorisé ; son reçu relie le patient au porteur effectivement sorti.

Les blessés laissés sur place restent dans le registre du territoire et
peuvent être retrouvés lors d’un nouvel assaut au même endroit. Ils ne sont
pas disponibles pour un soin de camp tant qu’ils ne sont pas revenus. Le soin
de terrain ne change aucun mort en vivant et ne guérit pas un statut médical
d’archive. Une interruption ne rend ni les AP ni les consommables déjà engagés.

Le dock expose les ordres de secours et de stabilisation, leurs prérequis,
les patients et les formations disponibles. Le conseil donne un accès au
recrutement U17/U18 avec les coûts normaux. La scène suit les prises, dépôts,
soins et extractions réellement produits. Les anciennes commandes du tiroir
ne peuvent pas contourner les mains occupées ou la phase de retour.

### Repli et expérience

Le repli général lance un retour physique. Il réserve les AP de coordination
des formations concernées, arrête les soins et les nouveaux déploiements,
puis attend les extractions réelles. Un ordre déjà engagé n’est pas débité une
seconde fois. Un porteur qui rentre déjà avec son patient conserve son trajet.

L’XP de repli repose sur une menace effectivement rencontrée et une formation
effectivement extraite, conformément à **W3-R20 C25/D25 et UP07 G12**. Créer
une mission puis l’abandonner après un échange sans menace n’accorde plus les
six XP de repli. La défaite ou une fin imposée ne devient pas une extraction
récompensée. Les rapports et transactions existants restent les propriétaires
du résultat de l’opération.

Le CLI `scripts/replay-clan-war-assault-v115.mjs` utilise les mêmes reducers
pour les files de déploiement, positions, compétences, secours, stabilisation
et annulation. Ses traces incluent terrain, soutien et retour physique ; elles
ne disposent pas d’un deuxième simulateur qui accorderait un repli instantané.

## RTS 2,5D : six contrats distincts

`clanWarRtsMissionContractsV237.ts` enveloppe les couches continues V234–236.
Les unités, leurs chemins, collisions, tirs, ressources et ouvrages restent
ceux du terrain existant. Les trois objectifs génériques et l’escorte
historique sont dormants pour les nouvelles parties RTS01–06 : ils ne peuvent
pas terminer ces mandats en parallèle des nouveaux contrats.

| Source | Opération de terrain réalisée |
| --- | --- |
| **RTS01, ligne 6** | Charge déjà confiée à un vrai U19 ; reconnaissance par un éclaireur admissible, deux U07 distincts aux extrémités, traversée de la charge puis sortie au repère final. |
| **RTS02, ligne 7** | Tenue du poste par U07 jusqu’à l’arrivée physique d’un U28 nommé et déjà présent sur la carte. La relève ne crée pas une unité au terme d’un compteur. |
| **RTS03, ligne 8** | Régulateur porté puis livré par U19 ; deux personnes distinctes maintiennent les vannes ; U20 assemble puis vérifie le circuit court. Le départ d’un opérateur suspend le travail. |
| **RTS04, ligne 9** | Observation de la vapeur, défense du levier par U07 et intégrité finie du circuit. Des adversaires existants peuvent prendre le levier non gardé et le détruire. |
| **RTS05, ligne 10** | Balise sur un rival mobile, émetteur leurre distinct, identification U01 puis récupération U04/U21. Le rival peut gagner une sortie réelle avec la balise ; sa fuite utilise les contacts qu’il observe. |
| **RTS06, ligne 11** | Détachement U07 existant placé comme groupe isolé, arête reconnue par U02, rendez-vous U17 et retour individuel. Les rafales raccourcissent réellement la visibilité des deux camps. |

La vapeur coupe les lignes de vue traversées. Le vent plafonne la distance
de vision commune. Les mêmes fonctions participent à la connaissance des
adversaires, au combat et au rendu. Les cibles fournies à l’interface
n’exposent pas la position courante d’un porteur adverse caché.

Les objets possèdent une identité et un état au sol, porté, livré, extrait ou
perdu. Leur chute suit le porteur ; leur reprise exige le bon rôle sur place.
Les mains d’un porteur de mission ne peuvent simultanément transporter un kit
ou un autre lot RAV. Les pièces scénarisées sont déjà présentes au départ :
elles ne créent aucun budget supplémentaire. Les dépenses de tirs, renforts,
construction et soin conservent les registres finis V235/V236.

### Commandement et retour

Le panneau **Ordres de mission**, accessible par **M**, par **E** ou en cliquant
sur un objet connu, montre les opérateurs requis, les refus précis, les temps
de travail, l’état des dispositifs, les porteurs et le journal. Une affectation
programme le déplacement puis le travail sur place. Les dispositifs et leurs
états sont dessinés sur le terrain avec les sprites indépendants.

L’évacuation porte sur la sélection. Chaque personne rejoint la vraie sortie
avant de recevoir l’état `evacuated` ; les autres restent actives. Dans RTS01,
cette sortie se trouve au repère final et diffère du dépôt logistique initial.
La sortie doit être sécurisée ; un ordre ne téléporte personne sous la
contestation.

Une évacuation avant la fin du contrat reste possible. Si tout le groupe
quitte le terrain sans réussir le mandat, le résultat est un **repli**, jamais
une victoire. La clôture d’un repli avec des personnes déjà sorties nomme
explicitement celles restées sur place. Le rapport conserve les personnes
extraites, perdues, laissées sur le terrain et les objets revenus ou livrés.
Après clôture, aucun dispositif ne garde d’opérateur fantôme.

### Sauvegardes

La clé active devient `yautja.clan-war.rts25d.v237`. La lecture consulte V236,
puis V235 et V234 seulement si la clé plus récente est absente. Une nouvelle
sauvegarde présente mais invalide ne déclenche pas la reprise silencieuse
d’une ancienne bataille.

- Une nouvelle partie RTS01–06 utilise le contrat `physical`.
- Une ancienne partie migrée utilise `legacy` et conserve ses conditions de
  départ, sans ajouter rétroactivement des objets ou des ressources.
- RTS07–24 restent `baseline` : leurs mécanismes détaillés ne sont pas
  déclarés accomplis par cette livraison.

Le moteur recharge les profils depuis la source et vérifie les identités,
positions, tâches, opérateurs, extractions et registres de ressources. Les
modificateurs de météo sont dérivés à nouveau. Le rapport du RTS reste
**local à l’exercice**, avec `campaignApplied: false` ; il ne verse aucun
résultat dans une campagne ou une autre session d’opérations.

## Ressources visuelles : 490 PNG indépendants

L’[inventaire courant](../art-source/clan-war-v237/runtime-inventory.json)
compte **30 nouveaux PNG**, soit **490 au total** :

| Ajout V237 | Nombre |
| --- | ---: |
| U07 : attaque à la lance, quatre images par sens | 8 |
| U09 : lancer de disque, quatre images par sens | 8 |
| U14 : tir plasma, quatre images par sens | 8 |
| Régulateur, vannes fermée/ouverte, circuit intact/détruit, balise portable | 6 |

Le cumul comprend 364 poses latérales, 24 vues RTS fixes, 48 images de VFX et
54 décors, structures ou matériaux. Les 29 marches bidirectionnelles restent
disponibles. Six liaisons rôle/sens possèdent maintenant un vrai cycle
d’attaque ; l’ancienne attaque U09 gauche reste dans les fichiers mais la
nouvelle séquence est sélectionnée en jeu. Cela représente cinq liaisons
supplémentaires, pas six rôles animés nouveaux.

Une famille visuelle explicite relie les nouvelles attaques aux marches et
gardes déjà produites, sans confondre cette identité avec leur provenance de
génération. La sémantique du geste empêche un cycle spécifique de jouer pour
une autre action. Les frappes RTS restent visibles jusqu’à la fin du cycle,
même quand leur projectile court a disparu. Le temps de simulation arrête
l’animation en pause et un chargement ne rejoue pas les anciens tirs.

L’atelier affiche les nouvelles images, les téléchargements indépendants et
la disponibilité effective par sens. Il ne fait défiler les sprites d’unités
qu’à proximité de la zone visible et suspend ses mises à jour lorsque la page
est masquée ; cela ne constitue pas une mesure de FPS.

Les [sources et audits](../art-source/clan-war-v237/README.md) conservent
quatre originaux retenus et un premier atlas U07 remplacé après un problème
d’espacement. Les 30 extractions sont identiques aux rectangles RGBA des
originaux ; aucun miroir, redimensionnement ou repeint n’est appliqué aux PNG.
Les bords ne conservent que des échantillons de source d’alpha au plus 2/255.
La génération de l’attaque U15 a été refusée par l’outil et n’a produit aucun
fichier ; elle n’a pas été relancée.

Cette identité de pixels prouve la découpe. La fidélité artistique 1:1, les
raccords d’animation et l’identité canonique exigent encore une revue humaine.
`humanArtValidated` et `canonCertified` restent à `false`.

## Écarts encore ouverts

Les deux audits détaillent les exigences non couvertes, notamment :

- L’assaut conserve une seule ligne physique et les trois positions V236.
  Les cartes V120, leurs branches, leurs hauteurs et leurs variantes de scène
  ne sont pas reliées à ce terrain.
- En assaut, une fin forcée par la défaite du bastion ou l’échéance conserve
  l’identité et la localisation des patients non évacués, mais pas une
  localisation persistante de toutes les formations survivantes restées loin
  de la sortie. La clôture de ce mandat ne vaut pas retour physique de ces
  formations.
- Les variantes et choix des six premiers contrats : second filtre, diversion,
  voies alternatives et choix de charges ; les dix-huit autres scénarios ne
  disposent pas encore de leurs scripts physiques complets.
- Les ouvrages et transports spécialisés : ponts, embarcations à manifeste,
  treuils, postes simultanés, confinement et compartiments.
- Le raccord des mêmes personnes, objets, blessures et transactions entre le
  RTS continu, l’assaut, le héros et la campagne. R2-M036 utilise encore le
  commandement historique par cases.
- Les spécialisations A/B, le repos de l’état d’opérations, la progression
  individuelle du RTS continu, les réserves de tir adverses et les rôles
  animaliers ou verticaux.
- Cinquante-quatre liaisons d’attaque rôle/sens, les gestes de soutien, blessures,
  chutes et les cycles réellement animés sous huit angles.

Une victoire dans ces exercices ne prouve donc ni la réalisation des 24
missions entières, ni le raccord de tous les modes, ni une validation humaine
de tous les assets. Les références externes épinglées non accessibles pendant
le chantier n’ont pas été traitées comme des sources relues ; l’implémentation
s’appuie sur les contrats et sources locaux vérifiés. Les dépendances et la
configuration de build restent celles de la branche.

## Vérification de la livraison

La passe commune finale exécute **213 tests : 213 réussis, aucun échec,
aucun ignoré**, en 54,81 secondes. Elle couvre les nouvelles missions, les
soins et portages, les anciennes commandes d’assaut affectées par leurs
contraintes, le CLI de reprise, les trois couches du RTS, les sauvegardes,
la sélection d’animations, le brouillard et les extractions RGBA.

Le contrôle TypeScript strict ciblé des interfaces, du renderer et de leurs
imports termine sans diagnostic. ESLint ciblé termine sans erreur ; trois
avertissements `@next/next/no-img-element` restent dans l’atelier qui affiche
les PNG natifs. Le bundle de prévisualisation des trois scènes compile
également. Les commandes et sorties sont archivées dans
[`validation.json`](../art-source/clan-war-v237/validation.json).

Une revue croisée des nouveaux soins et du portage n’a pas identifié de
défaut bloquant reproductible. La revue de l’interface RTS a fait corriger la
reprise d’un rapport terminal, le libellé des objets livrés, les dangers
génériques affichés dans les contrats physiques et les effets de tirs ennemis
qui pouvaient révéler un auteur caché. Le compteur global des effets empêche
de rejouer un tir masqué lorsque cet ennemi redevient visible.

Les parcours réussis des contrats isolent leurs conditions de mission dans
certains tests en neutralisant les adversaires. Ils ne certifient pas
l’équilibrage intégral des batailles. Aucun test de FPS n’a été réalisé.

La prévisualisation locale partagée affichait un autre chantier du projet ;
elle n’a pas été arrêtée ni remplacée. Aucun parcours navigateur V237 n’est
donc validé par cette preuve locale. Le bundle de prévisualisation ne remplace
pas une compilation Next complète. Les arrêts des compilations globales
V236 restent consignés dans leur propre livraison ; aucune vérification
globale n’a été désactivée pour ce lot. Le résultat du déploiement V237 doit
être lu sur son commit publié, sans reprendre celui de la V236.
