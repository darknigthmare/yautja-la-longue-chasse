# Monde natal V244 — 200 histoires à découvrir

[Catalogue intégral](campagne/quetes-regionales-v244/README.md) · [Conception et étude des RPG](campagne/quetes-regionales-v244/conception.md) · [Sources](campagne/quetes-regionales-v244/sources.json)

## But et périmètre

La demande du 5 décembre 2026 prolonge la traversée du monde natal : proposer
vingt quêtes par région, des aventures souterraines à plusieurs temps et des
séries dont les découvertes, les décisions et les retours changent la suite.
Le travail part de la V243, commit `8c17e18d6163161177bd68afeecbd65bb13ea7cb`,
dans la branche `feat/homeworld-traversee-v236` et la PR nº255.

Le catalogue ajoute **200 quêtes distinctes** aux quarante contrats V242/V243.
Chaque région possède huit amorces de surface, huit histoires dans ses deux
niveaux souterrains et quatre retours Élite. Il s’agit de vingt aventures par
région ; les actes ou les branches exclusives ne sont pas comptés comme des
quêtes supplémentaires. Les aventures de surface peuvent aussi descendre
sous terre.

| Région | Surface | Souterrains | Élite | Total |
| --- | ---: | ---: | ---: | ---: |
| Marches de Cendre | 8 | 8 | 4 | 20 |
| Désert de Verre | 8 | 8 | 4 | 20 |
| Jungle des Piliers | 8 | 8 | 4 | 20 |
| Marais Luminescents | 8 | 8 | 4 | 20 |
| Chaîne des Orages | 8 | 8 | 4 | 20 |
| Côte des Léviathans | 8 | 8 | 4 | 20 |
| Grottes Thermiques | 8 | 8 | 4 | 20 |
| Couronne Froide | 8 | 8 | 4 | 20 |
| Ruines de la Première Cité | 8 | 8 | 4 | 20 |
| Réserve Interdite | 8 | 8 | 4 | 20 |
| **Total** | **80** | **80** | **40** | **200** |

Quatre séries de trois chapitres existent dans chaque région : 01→02→03,
09→10→11, 04→12→17 et 05→13→18. Cela représente quarante séries, cent vingt
quêtes liées et quatre-vingts aventures autonomes. Chaque quête comprend cinq
à huit actes et une décision entre deux gestes différents. Le catalogue totalise
**1 140 actes, 200 décisions et 400 alternatives exclusives**.

## Ce qui se joue

Une piste inconnue apparaît à proximité du chasseur sous une désignation
discrète : signal interrompu, vestige, passage occupé ou marque de témoin.
Elle utilise un repère de biomasque posé au même point que l’interaction.
Son nom et ses actes suivants ne sont pas distribués au joueur avant la
découverte. Les points sont choisis parmi des passages accessibles de la
région, à distance des seuils et des anciens sites d’exploration.

Le chasseur examine avec **E maintenu**, à pied, immobile et hors de danger.
Le moteur mesure le maintien ; le bouton de l’interface transmet la même
commande. Relâcher, se déplacer, attaquer ou subir une menace interrompt
l’examen. Une observation, un examen, un relevé et une remise n’ont pas la
même durée de maintien. Un appui conservé après une validation ne peut pas
déclencher un deuxième acte ou être récupéré par un portail.

Une décision se prend au repère de l’acte. Les deux boutons, ou les touches
**1 et 2**, transmettent un choix au moteur. L’option remplace l’activité et
l’objectif de l’acte suivant ; une option peut demander une confrontation là
où l’autre demande une observation ou une lecture des traces. La décision et
sa conséquence narrative restent dans l’historique.

Les actes de chasse produisent une rencontre distincte avec une créature
régionale du système V242/V243. Les lames, le plasma, l’orientation, les dégâts,
les collisions et le reçu de victoire proviennent du combat natif. Une ancienne
victoire ne valide pas cet acte. Ces rencontres ne créditent pas en parallèle
les contrats de chasse V242 et ne rapportent pas une deuxième récompense de
prise ordinaire. Les instructions de confrontation ne correspondent jamais
à un duel contre un Yautja nommé représenté par un animal.

Le dernier acte se déroule dans le hall du clan de la région. Le retour
physique clôt le chapitre et peut rendre sa suite découvrable pendant la même
sortie. La consignation sûre de la sortie inscrit ensuite les actes et les
choix dans la campagne et accorde les marques une seule fois.

## Carnet, guidage et accès

Le carnet **J** ajoute une section « Histoires et engagements de la région ».
Elle présente les aventures découvertes, la motivation de l’interlocuteur,
les limites de son savoir, l’objectif courant et les révélations déjà acquises.
Les révélations futures restent dans la bible d’auteur. Les histoires
consignées peuvent être réaffichées au moyen d’un filtre.

« Guider vers la prochaine étape » utilise la navigation existante. Dans le
même lieu, le repère devient la destination locale. Pour changer de niveau,
le guidage vise l’escalier ; pour rejoindre un autre complexe, il conduit
d’abord vers la sortie. Depuis la surface, il vise le seuil du lieu demandé.
Le joueur peut relancer le guidage après le franchissement pour obtenir la
prochaine portion du trajet.

Les suites Élite gardent les exigences V242 : rang Élite, rapport d’expédition
de la région et contrat du dominant souterrain remis. Les vingt quêtes d’une
région ne deviennent pas un péage obligatoire pour avancer dans la campagne.

## Sauvegarde et compatibilité

Les nouveaux départs du hangar activent `questVersion: 244`. Une sortie déjà
enregistrée garde sa version, ses commandes et son point de reprise jusqu’à
son règlement. Elle n’est pas transformée silencieusement pendant son rejeu.
Le départ suivant active le nouveau contenu.

La campagne conserve `homeworldQuestsV244`, lié au propriétaire de la partie.
Les actes accomplis, les décisions, les chapitres remis et les sorties déjà
réglées sont normalisés. Un retour vivant et sûr conserve également les actes
d’une quête inachevée. Une défaite ou un secours abandonne les actes non
consignés de cette sortie ; les remises antérieures restent acquises. La
sauvegarde d’une sortie en cours permet de reprendre son propre état par le
rejeu des commandes natives.

Les commandes de décision sont intégrées au flux versionné. Le règlement
vérifie le propriétaire, le départ, les préalables, les choix et le retour.
Rejouer une sortie déjà réglée ne verse pas ses marques une seconde fois.

## Sources narratives et culture

L’étude de **Far Harbor** retient la révision d’un jugement à mesure que le
joueur découvre de nouveaux faits. Le résumé de la conférence **New Vegas**
de Joshua Sawyer aide à distinguer expression du joueur et conséquence
effective. Les articles de **SWTOR** éclairent les séries en chapitres, les
retours différés et l’intérêt de maintenir les aventures d’exploration
facultatives. Les références et la portée exacte de chaque lecture sont dans
la [note de conception](campagne/quetes-regionales-v244/conception.md).

Les comportements sont relus avec le référentiel culturel du projet et des
sources sous licence attribuées à leur œuvre ou à leur personnage. Les motifs
incluent la chasse digne, la provenance d’une prise, une dette choisie, la
rivalité, la survie, l’observation et le confinement. Le biomasque ne sait pas
tout ; un exilé n’est pas automatiquement Bad Blood ; un usage d’une maison
n’est pas présenté comme la loi universelle de l’espèce.

Les deux cents intrigues sont des **créations originales compatibles avec le
cadre du projet**, pas des événements officiels ajoutés rétroactivement à la
franchise. Les gestes et les répliques des fiches constituent une direction
de mise en scène ; ils ne déclarent pas produites deux cents cinématiques ou
animations spécifiques.

## Vérification reproductible

Les rapports de cette livraison sont conservés dans
[`docs/qa/homeworld-v244`](qa/homeworld-v244/README.md). Ils distinguent :

- le contrôle des deux cents fiches et la concordance des dix bibles générées ;
- les tests de progression, de navigation, de combat, de commande enregistrée,
  de reprise et de règlement ;
- les tests du carnet, des marqueurs et des informations qu’ils révèlent ;
- les interactions dans Chromium sur les vrais composants, avec positions
  d’essai explicitement préparées ;
- le typage ciblé et la comparaison des diagnostics de lint à la base V243.

Le script `node scripts/build-homeworld-quest-bible-v244.mjs --check` refuse
les identifiants dupliqués, les préalables invalides, les cycles, les lieux de
chasse impossibles, les choix sans acte suivant et les documents périmés.
Les fichiers JSON sont la source commune du moteur et de la bible ; ils ne
proviennent pas d’un second catalogue divergent.

La recette locale compte **87 tests distincts réussis** : treize pour le moteur
V244, soixante-neuf régressions et cinq pour la présentation. Trois contrôles
de catalogue, de points et de branches ont été rejoués après les derniers
ajouts éditoriaux. Les six scénarios Chromium réussissent sans exception ni
ressource manquante. Le typage strict des vingt entrées ciblées ne relève
aucun diagnostic ; le lint de vingt-sept fichiers ne relève aucun nouveau
diagnostic par rapport aux seize erreurs déjà présentes en V243. Ce bilan
ne constitue pas un build global du dépôt.

Le premier chapitre des Marches de Cendre a été parcouru entièrement par les
commandes natives, avec les deux niveaux souterrains et le retour au hall,
puis rejoué pour vérifier sa reprise et l’unicité de sa remise. Les scènes
navigateur préparées et les contrôles de branches ne sont pas comptés comme
deux cents parties humaines intégrales. Les rapports donnent le détail et
les empreintes des fichiers vérifiés.

## Limites de cette livraison

Les estimations de vingt à soixante-dix minutes selon les fiches sont des
budgets de conception. Les trajets automatisés n’incluent ni lecture humaine,
ni hésitation, ni exploration libre ; leur durée ne valide pas ces estimations.
Le rythme de chacune des deux cents aventures reste à éprouver avec des joueurs.

La bifurcation immédiate change un acte, puis le fil rejoint les actes suivants.
Les décisions restent mémorisées. Les reconnaissances locales et rappels
différés sont narratifs ; ils ne simulent pas à eux seuls un déplacement de
PNJ, une escorte, une nouvelle porte, un recrutement ou une arme exclusive.

Les marqueurs de quête sont des éléments d’interface. Les décors, les pièces
des lieux et les créatures utilisent les ressources existantes. Cette version
n’ajoute pas de nouvel ensemble d’illustrations et ne constitue pas une
certification artistique 1:1 de ces ressources.

La livraison reste dans la PR nº255 pour revue. Elle ne constitue pas une
fusion dans la branche principale ni un déploiement de production.
