# Reprise des DLC — la leçon de Silex, 5 décembre 2026

## Raccord retenu

La Cour des masques présente les neuf poses existantes de Silex dans une leçon
consultable à la demande : repos, marche, garde, puis armement, estoc et rappel
de la **Pointe de garde**. Le lecteur peut examiner les poses une par une ou
lancer une séquence finie, avec pause et reprise. Cette présentation prépare
le passage vers l'épreuve de riposte déjà présente dans la Fosse.

La leçon montre une création originale du projet, identifiée `lmb-silex`.
Le combat conserve les identités de la Fosse et son choix de combattant ;
son entrée initiale est Jungle Hunter. L'épreuve demande une garde basse
puis une attaque normale. Les images de Silex ne définissent ni les collisions,
ni les durées des coups, ni un nouveau combattant jouable.

## Sources et cadrage

Base de travail : `2a93898daf2e49abcd4a7c38d040a684fa0d3979`, PR #256,
branche `feat/latest-dlc-archive-integration-20261204`.

Le commit concurrent `f3b6b73ba2401e52292886b47b7d22753f33598e`, arrivé avant
la publication, est conservé comme parent. Il raccorde le Codex de Fugitive et
préserve les lecteurs Ursa et Harrigan. Ses 51 chemins n'intersectent aucun des
310 fichiers exécutés pour cette leçon, ni ses images ou contrats de sauvegarde.
Le programme TypeScript et sa configuration sont également inchangés. Les reçus
historiques gardent leur base d'exécution ; un
[contrôle séparé de compatibilité](../production/dlc-masks-broken-continuation-20261205/verification/concurrent-parent-f3b6b73.json)
relie leurs empreintes au nouveau parent.

Le lot historique contient 99 PNG : deux poses de repos, de marche et de garde
pour chacun des 16 sujets, plus trois poses spéciales de Silex. Les 99 fichiers
ont été décodés et mesurés. Les neuf poses de Silex et ses deux planches source
ont été vues directement, ainsi que cinq autres poses représentatives.

Les six poses ordinaires de Silex mesurent 256 × 384 pixels ; ses trois poses
spéciales mesurent 384 × 384. Le corps conserve une origine située dans la partie
gauche des deux formats. Une surface commune de 384 × 384 conserve donc le même
bord gauche, le même haut et la même échelle pour tous les PNG. Le sol déclaré
est à y = 366. Centrer chaque PNG séparément déplacerait son origine de 64 pixels
au passage vers l'estoc ; le raccord évite ce déplacement.

Les fichiers natifs sont utilisés entiers. Aucun pixel, recadrage, miroir,
dessin intermédiaire ou nouvelle génération n'est ajouté. Le contrôle technique
et cette inspection visuelle n'accordent pas le statut artistique `validated`.

Preuve détaillée :
[audit des sources et mesures](../production/dlc-masks-broken-continuation-20261205/art-audit/source-visual-audit.json).

## Progression et limites

Regarder ou terminer la démonstration n'écrit aucune progression. Le râtelier
reste le premier indice du prélude. Le passage à `guard-practised` reste lié à
la transition réelle de l'épreuve de riposte vers le succès, avec quatre gardes
et quatre ripostes constatées dans le moteur existant.

La clé de sauvegarde demeure liée au propriétaire de la partie. Les anciens
états `arrival`, `inspected-rack` et `guard-practised` restent compatibles.
La leçon demeure facultative pour accéder à l'épreuve après le relevé du râtelier.

Le catalogue des Masques Brisés conserve ses statuts historiques : le DLC complet,
les seize sujets du lot, les réactions aux coups et les chutes ne sont pas déclarés
jouables ou artistiquement validés par ce raccord.

## Nouvelles livraisons vérifiées

Les têtes des producteurs PR #257 et PR #254 sont inchangées depuis le passage
précédent. La PR #255 a avancé vers le lot de quêtes Homeworld V244 ; son delta
ne contient aucune livraison dans `public/`, `art-source/` ou une archive.
Ses huit JPEG sont des captures de QA. Le chantier Homeworld conserve sa branche
et n'est pas ajouté à ce raccord.

[Audit des producteurs](../production/dlc-masks-broken-continuation-20261205/producer-audit/README.md).

## Vérification

Les preuves de cette reprise sont conservées dans
`production/dlc-masks-broken-continuation-20261205/`.

- 11 tests de la leçon, du prélude et des sources : réussis.
- 11 tests de l'épreuve de riposte native : réussis, notamment quatre blocages
  et quatre impacts réels, absence de récompense de duel, déterminisme et refus
  des gardes ou attaques qui ne satisfont pas l'objectif.
- TypeScript 5.9.3 sur le projet complet : sortie 0, aucun diagnostic.
- ESLint sur les fichiers applicatifs et le nouveau test : sortie 0,
  aucun diagnostic.
- Les quatre tableaux du catalogue ont les mêmes objets dans le même ordre
  et les mêmes SHA-256 que le parent : 3 169 sources, 2 785 versions préférées,
  80 packs et 3 169 entrées de codex.

[Tests et empreintes de la leçon](../production/dlc-masks-broken-continuation-20261205/verification/lesson-result.json),
[épreuve native](../production/dlc-masks-broken-continuation-20261205/verification/bonus-tests.txt),
[TypeScript](../production/dlc-masks-broken-continuation-20261205/verification/typescript-result.json),
[conservation du catalogue](../production/dlc-masks-broken-continuation-20261205/catalogue-preservation.json).

Le [parcours navigateur](../production/dlc-masks-broken-continuation-20261205/browser/report.json)
réussit ses 10 scénarios sous Chromium 153.0.8010.0, avec 29 captures
(26 images distinctes) et 16 relevés de géométrie. Il vérifie les neuf PNG,
les commandes, la fin de séquence, la réduction des mouvements, l'erreur d'image
et sa reprise, l'affichage à 390 et 320 pixels, le râtelier, l'isolation des
propriétaires et le retour depuis l'épreuve.

La réussite de l'épreuve provient des commandes clavier réelles : quatre gardes
basses suivies de ripostes en 552 ticks, zéro erreur. Le reçu `guard-practised`
persiste après le retour et le rechargement ; aucun callback de duel ou de
transition de campagne n'est appelé et les autres données de stockage restent
identiques. Aucune victoire, compteur de combat ou sauvegarde de réussite
n'est injecté dans le test.

La démonstration et la pratique native sont vérifiées dans deux lancements
propres du navigateur, pour éviter l'accumulation de ressources durant la série
de captures. Le second lancement observe à nouveau le râtelier par son bouton ;
aucun stockage n'est copié. Les événements de perte de focus et de visibilité
sont contrôlés dans le harnais : ce Chromium sans interface ne permet pas
d'attester un changement d'onglet du système. Le seul échec HTTP du passage
final est le 503 volontaire du contrôle de réessai, retiré avant la reprise.

[Revue visuelle du rendu](../production/dlc-masks-broken-continuation-20261205/art-audit/runtime-visual-review.json)
et [vérification combinée](../production/dlc-masks-broken-continuation-20261205/root-verification.json).
