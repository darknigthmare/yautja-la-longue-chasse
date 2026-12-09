# Reprise des DLC et des sources — 5 décembre 2026

## Point repris et résultat

Cette continuation reprend la PR **#256**, branche
`feat/latest-dlc-archive-integration-20261204`, au commit
`aa40d5039fa6d96a8cece63963ddfe8d84945886` : **2 976 fiches et 70 lots de sources**.
Le travail annoncé après ce point dans la conversation n'était pas présent dans
la branche publiée. La sélection est donc reconstruite depuis les dernières
livraisons Git vérifiées, en tenant compte des rejets intervenus depuis.

La galerie **Archives → Sprites** contient désormais **3 086 fiches dans 75 lots**,
dont **2 712 sources préférées**. Ce sont des lots de consultation graphique ;
le nombre de lots ne désigne pas le nombre de campagnes DLC jouables.

| Livraison retenue | Ajout dans la galerie | Source |
| --- | ---: | --- |
| Customisation LOT11–12 | 2 PNG : canon de poignet Assassin et Greyback équipé, vue de face | PR257, `6198593cf9357e267ae1f0a8d03ce7171a7dd69a` |
| ClanWars V239 | 10 originaux + 31 images extraites = 41 fiches | PR254, `b82968a2bee16dd816a36ef13bf99f0d8d8fe4ab` |
| ClanWars V240 | 6 originaux retenus + 20 images extraites = 26 fiches | Même livraison PR254 |
| ClanWars V241 | 11 originaux + 29 images extraites = 40 fiches | Même livraison PR254 |
| The Predator 2018 | 1 nouvelle reconstruction Fugitive, candidate statique | Génération guidée par un photogramme studio et une photographie de figurine licenciée |
| **Total ajouté** | **110 fiches : 109 PNG récupérés et 1 nouvelle reconstruction sélectionnée** | |

Les 109 récupérations représentent **78 169 569 octets de PNG distincts**.
Les copies publiques de certains originaux servent leur consultation et ne sont
pas comptées comme de nouvelles images distinctes. Les planches et leurs extraits
montrent les mêmes sujets ; ils ne constituent pas autant de personnages nouveaux.

## Sélection courante et versions écartées

Le LOT12 a retiré des références proposées les études de corps en tenue humaine
anthracite. Les **14 vues déjà importées** — une LOT08, cinq LOT09 et huit LOT10 —
restent identifiables et accessibles en activant **Inclure les anciennes versions
et sources provisoires**. Leur retrait de la sélection courante ne modifie aucun
pixel, aucune identité ni aucun reçu historique.

Les raccourcis des lots précédents indiquent maintenant leurs sélections réelles :
**LOT08 : 4 sources ; LOT09 : 3 sources ; LOT10 : 2 équipements**.
La fiche historique affiche le motif et le commit de la décision productrice.
Greyback équipé n'est pas assimilé à un remplacement universel des autres Anciens.

Les six angles LOT11 désormais archivés et le Berserker LOT12 rejeté ne sont pas
importés. Les trois essais V240 écartés pour prise incorrecte ou halo/damier ne
figurent pas non plus dans la sélection. Leurs identités et leurs motifs restent
documentés dans les reçus de provenance.

Quatre références RTS provenant d'anciens chemins de travail ont été converties
en liens Git corrects après vérification de leur cible dans le commit producteur.
Les documents originaux de production conservent leurs octets.

## The Predator 2018 : résultat de la reprise graphique

**Fugitive** dispose d'une nouvelle source en trois quarts, **1024 × 1536 RGBA**,
conservée sans retouche de pixels. La copie publique est identique à la sortie
native. Le fond est transparent ; 66,84 % des pixels ont un alpha nul. La marge
supérieure reste étroite, six pixels au seuil alpha 5, et les détails de costume
restent soumis à une revue artistique.

**Upgrade** a produit un premier PNG, puis a été écarté pour des articulations de
figurine visibles. Une édition visant à corriger ce défaut a été refusée par le
service de génération et n'a retourné aucune image. Le premier essai est conservé
dans `rejected/`, sans entrée dans la galerie et sans chemin public. Aucune
correction réussie n'est déduite de cette tentative.

Les deux sorties et le refus sont tracés dans
[`the-predator-2018/production/art/recovery-20261205/`](the-predator-2018/production/art/recovery-20261205/README.md).
Le nouveau Fugitive est une reconstruction candidate, distincte d'un original
retrouvé. Il ne remplace aucun personnage, équipement, état de combat ou sauvegarde.

## Archives et autres livraisons recontrôlées

Les deux archives du **Serment des Trois Cendres** retrouvées correspondent aux
archives déjà intégrées : **263 entrées runtime** et **321 sources/métadonnées**,
soit **584 entrées sélectionnées identiques aux blobs Git** du point repris.
Leurs SHA256 d'archives correspondent également. Aucun réimport n'est nécessaire.

Le delta Homeworld de `375c8ae` à `8c17e18` porte sur le code et la documentation ;
aucun nouveau PNG/WebP/SVG/paquet graphique n'a été identifié dans cette comparaison.
Les visuels Homeworld V241, MMK et V236 déjà raccordés restent en place.

Les annonces de production sans fichier vérifiable gardent leur portée initiale.
Les redraws Hopper prévus ne sont pas comptés comme des fichiers perdus. Les
références d'Ursa et de Grendel insuffisamment identifiées ne sont pas réattribuées
à un personnage sur la seule ressemblance de leur nom ou de leur silhouette.

## Vérification de cette continuation

- **28 tests ciblés réussis** : 18 contrôles de la continuation et 10 contrôles
  historiques affectés par l'évolution de la sélection. Les anciens reçus restent
  figés ; les comparaisons reconstruisent seulement les 14 décisions explicites
  et contrôlent séparément leur application courante.
- **TypeScript 5.9.3 complet : PASS**, avec les **1 562 racines suivies** couvertes,
  configuration inchangée. L'interruption mémoire initiale et la restauration des
  dépendances absentes du checkout sélectif sont consignées séparément.
- **177 contrôles navigateur : PASS** sur le véritable composant React de galerie,
  avec styles et fichiers natifs : 110 nouvelles images, 14 vues historiques,
  80 comparaisons de planches RTS et une référence photographique Fugitive.
  Zéro erreur JavaScript ou HTTP ; huit captures desktop/mobile inspectées.
- **Revue indépendante : PASS** : 2 976 fiches et contraintes de codex comparées
  au véritable baseline Git, 227 fichiers lus et empreintés, 19 cibles Git de
  référence résolues et 13 altérations de sensibilité détectées.
- ESLint des fichiers JavaScript/TypeScript concernés et `git diff --check` : PASS.

Les deux vérificateurs Python historiques de The Predator 2018 n'ont pas été
réexécutés : leur acquisition de dépendances a été interrompue. Cette limite est
consignée dans `historical-compatibility.json` ; leurs anciens résultats ne sont
pas attribués au nouvel état. Les quatre nouveaux tests 2018 ont, eux, été exécutés
sur les fichiers et le registre courants.

Les preuves sont regroupées dans
[`production/dlc-recovery-20261205/`](../production/dlc-recovery-20261205/), avec les
reçus spécialisés des imports
[`customisation-lot12`](../production/customisation-lot12-recovery-20261205/README.md)
et [`RTS V239–V241`](../production/rts-v239-v241-recovery-20261205/README.md).

## Portée et manquants ouverts

Cette passe raccorde des sources et leurs accès dans la galerie. Elle n'importe
pas les moteurs, quêtes ou sauvegardes des branches productrices. La recette
navigateur utilise le composant réel dans un banc React isolé ; elle ne constitue
pas une partie complète des campagnes, une nouvelle construction Next/Vercel ou
une validation artistique humaine de fidélité 1:1.

Restent ouverts : la correction d'Upgrade, l'identification précise du panneau WY
annoncé et de la troisième pièce Njohrr, les références complètes du fusil de
Harrigan et les sources certaines de Grendel/Ursa. L'ancienne vue de dos Chasseresse
non produite appartient à une étude de tenue désormais archivée ; elle n'est pas
réactivée comme objectif artistique courant par cette reprise.

La PR reste une continuation révisable de #256. Une présence dans cette branche
ne constitue pas une fusion dans `main` ni une promotion en production.
