# Audit des biomasks et couverture des essayages — 10 décembre 2026

## Corrections issues de la nouvelle revue

La revue des rendus, de l’éditeur, des sauvegardes et des contrôles adjacents a
confirmé trois points à corriger :

1. **Reprise des images après une panne.** En inspection, le bouton « Réessayer »
   retirait l’alerte sans remonter les images cassées. Il relance désormais les
   mêmes sources anatomiques et conserve l’erreur jusqu’aux événements de
   chargement réussis. La preuve [réseau reproductible](retry-reproduction.json)
   observe seize images en échec, puis seize nouvelles requêtes réussies. Les
   réponses sont des PNG synthétiques de 1 × 1 pixel : cette preuve porte sur la
   reprise réseau, pas sur le dessin. Les observations antérieures sont conservées
   séparément dans [retry-browser.json](retry-browser.json).
2. **Plage de taille réellement atteignable.** La taille générale tient compte du
   ratio courant. Un ratio aux limites opposées désactive ce seul réglage et
   indique comment le libérer. Les bornes fractionnaires restent valides dans le
   champ numérique. Le [parcours de l’éditeur](editor-browser/report.json) vérifie
   six étapes : saisie, clavier, bornes, déblocage, reset et fenêtre mobile de
   390 × 844 pixels, avec le vrai composant React.
3. **Test adjacent des gantelets.** Un ancien test exécutait l’expression JSX du
   gantelet sans définir le nouveau drapeau d’inspection. Le contexte normal est
   désormais explicite et les quatre cas d’inspection/équipement sont contrôlés.
   La suite est également incluse dans le workflow biomask.

Les **47 tests Node** du passage final réussissent : 45 dans le groupe principal
et deux contrôles historiques des sockets. Le passage navigateur complet a été
refait après les corrections : **17 groupes, 42 captures, 123 images originales,
aucun cas ignoré ni erreur inattendue**. Les deux petites recettes supplémentaires
vérifient l’éditeur et la reprise réseau. Les journaux, les empreintes et le statut
des contrôles statiques figurent dans [verification.json](verification.json).

Le contrôle TypeScript du périmètre intégré (`tsconfig.biomask-fit-v1.json`, qui
inclut notamment `GameClient`) réussit sur les sources finales. Le passage final
a été exécuté seul après une tentative interrompue en parallèle du navigateur.
Le [reçu TypeScript](typecheck.json) lie le résultat aux empreintes finales ;
ESLint ciblé, la syntaxe des quatre scripts et la reproduction de l’inventaire
réussissent également.

Ces corrections ne changent aucune calibration de production. Les anciennes
preuves restent rattachées à leurs propres sources et les nouvelles captures se
trouvent dans `bare-audit-final-20261210`.

## État de la consolidation

Les erreurs CI observées sur la tête précédente de la PR sont consignées dans
[ci-initial-findings.json](ci-initial-findings.json). Le défaut de contexte du test
des gantelets est corrigé et vérifié localement. Un autre contrôle, celui de
l’inventaire global V113, exige une nouvelle admission de la source intégrée.
L’admission précédente reste celle de `daca980d…` et n’est pas attribuée à ces
nouveaux changements. Le candidat officiel de la tête précédente avait été
généré et reproduit, mais n’avait pas été admis.

La consolidation doit figer sa source, produire son candidat officiel et effectuer
les deux revues indépendantes prévues avant une nouvelle admission. Cette PR ne
réécrit pas les anciennes attestations et ne désactive pas ce contrôle. Elle ne
revendique donc ni une CI globale entièrement verte, ni une fusion, ni un déploiement.

## Inventaire de couverture

Cet inventaire relie le catalogue réellement sélectionnable au passage navigateur
final [bare-audit-final-20261210](../bare-anatomy/bare-audit-final-20261210/report-all.json).
Il ne relance aucun rendu et ne modifie aucun réglage ou document historique.

| Périmètre | Catalogue actuel | Cas documentés dans ce passage |
| --- | ---: | ---: |
| Options natives équipables | 475 entrées | 2 masques photographiés : Jungle et Feral |
| Couples natifs masque × gabarit × style de tête | 5 700 | 13 ; 5 687 sans cas documenté |
| Presets modulaires complets | 83 | 1 : Spiked Tail |
| Presets modulaires avec un masque séparé par défaut | 64 | 1 ; 63 sans cas documenté |
| Corrections explicites dans le catalogue partagé | 0 | Les réglages d’essai ne sont pas publiés |

Les 475 entrées natives comprennent 14 références V62, 11 anciennes créations de
clan préservées, la Couronne des Ancêtres, 7 concepts et 442 éditions équipables.
Une édition ou une finition reste une entrée sélectionnable ; ces chiffres ne
désignent pas autant de formes de coque différentes. Les 442 éditions représentent
232 identifiants de modèle. Trois des 445 enregistrements d’édition ne sont pas
équipables.

Les 475 chemins de sprite natifs sont présents dans l’arbre Git et désignent
475 blobs distincts. Les 83 sources de tête et les 80 sources de masque modulaires
sont également présentes, dont 147 chemins distincts employés par les têtes et
masques des presets par défaut. **Aucun fichier de ce périmètre ne manque dans le
dépôt.** Un fichier absent d’un checkout sparse n’est pas considéré comme absent
du dépôt. L’audit ne déduit pas le nombre de silhouettes alpha ou de géométries
distinctes du nombre de chemins ou de blobs : deux peintures peuvent garder la
même coque. La présence Git ne prouve pas le décodage ou la qualité des pixels.

Le raccord initial existe déjà : il adapte la coque aux sockets oculaires pour
les têtes natives et conserve le placement par os pour les pièces modulaires.
L’absence de correction explicite n’est donc pas une absence de positionnement.
Elle signifie qu’aucune correction individuelle n’est enregistrée dans le
catalogue partagé. Une preuve technique de raccord n’accorde aucune fidélité
artistique 1:1.

## Fichiers

- [coverage.json](coverage.json) : chiffres, sources, empreintes, contrôles
  d’intégrité et clés exactes des 14 couples documentés.
- [native.csv](native.csv) : 475 lignes, chacune avec famille, identifiant, source,
  correction partagée éventuelle et douze états de couverture.
- [modular-defaults.csv](modular-defaults.csv) : 83 lignes, tête et masque par défaut,
  clé d’ajustement et références aux preuves. Les 19 presets sans masque séparé
  par défaut sont signalés explicitement.

Les 13 couples natifs sont Jungle sur les six gabarits dans les deux styles
reference et legacy-clan, puis Feral sur Super/reference. City est chargé pour
l’essai d’indépendance des réglages, sans cas de cadrage ni capture dédiée ; il
n’est pas ajouté aux couples documentés. Les 42 captures et 55 contrôles de couches
contiennent plusieurs vues et réglages d’un même couple. Leur nombre n’est pas le
nombre de couples distincts.

Les six gabarits de référence emploient quatre dessins de tête : Young et Huntress
réutilisent Classic. Les clés d’ajustement demeurent distinctes. Le catalogue
modulaire contient 83 têtes, 80 masques et 83 corps, soit 551 120 clés théoriquement
adressables en mélangeant les pièces. Ce produit décrit des possibilités de
sélection ; il ne signifie ni 551 120 personnages différents, ni autant de
combinaisons artistiquement souhaitables. Le CSV garde les presets par défaut
pour proposer un premier lot de revue borné.

## Reproduction

Depuis la racine du dépôt avec les dépendances verrouillées :

~~~bash
# Vérifier et lire le bilan sans écrire de fichiers.
node scripts/audit-biomask-fit-coverage-v1.mjs

# Reproduire les trois fichiers d’inventaire générés.
node scripts/audit-biomask-fit-coverage-v1.mjs --write production/biomask-fit-v1/audit-20261210

# Comparer les résultats recalculés aux trois fichiers enregistrés.
node scripts/audit-biomask-fit-coverage-v1.mjs --check production/biomask-fit-v1/audit-20261210

# Choisir explicitement un passage futur et un nouveau dossier d’audit.
node scripts/audit-biomask-fit-coverage-v1.mjs --report production/biomask-fit-v1/bare-anatomy/NEW-RUN/report-all.json --write production/biomask-fit-v1/audit-NEW-RUN
~~~

Le script importe les modules de production en mémoire. Il vérifie les SHA-256
des sources enregistrées et des captures, ainsi que les tailles et les identités
Git des images originales. Les objets Git sont lus localement avec le chargement
réseau automatique désactivé : un checkout incomplet signale les objets manquants.
Les 123 images de ce passage représentent 17 104 385 octets à recontrôler ; le
reste des ressources du jeu n’est pas parcouru.

Le rapport navigateur cite le commit de départ
38257758c6870b68e0a5063f4f77e03a44a5e851 et les empreintes des onze sources de
travail effectivement utilisées. L’audit conserve ces deux informations. Il
vérifie aussi que les entrées de son catalogue correspondent soit à ce commit,
soit à une empreinte de travail explicitement enregistrée. Il refuse des sources
ou images devenues incompatibles au lieu d’attribuer les anciens résultats au
nouveau code. Il ne prétend jamais avoir exécuté le navigateur sur le commit
courant.

Les sources du catalogue sont enregistrées par contenu ; commiter ces mêmes
octets ne rend pas les résultats périmés et ne transforme pas le rapport en
parcours navigateur du nouveau commit. Si le catalogue, les sources
enregistrées ou les images changent, fournir un nouveau passage final ou reprendre
l’état source correspondant aux preuves historiques.

## Limites et prochaine revue

Les états recorded-browser-case et not-observed-in-report décrivent exclusivement
le passage choisi. Ils ne constituent pas une liste de bugs ou une certification
de conformité artistique. Les tests Node existants parcourent déjà les 5 700
clés natives pour leurs propriétés de raccord et d’indépendance ; le présent
audit ne les relance pas.

La suite utile consiste à sélectionner des masques ou presets non documentés,
inspecter leurs yeux, pommettes, mandibules, dreads et silhouettes, puis conserver
des vues et réglages propres aux couples retenus. Les mélanges de pièces méritent
un lot spécifique. Les accessoires peints dans une image de tête ou de torse
restent visibles lorsque les équipements séparés sont cachés. Les contacts avec
l’équipement, toutes les frames d’animation, le parcours complet de GameClient et
la version déployée demandent leurs propres preuves.
