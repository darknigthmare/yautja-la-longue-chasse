# V258 — passager du Skiff, appuis adaptés et postes non dessinés

Reprise du 10 décembre 2026 depuis `main` à `c8345f74a01ef491f1145fd20d71f72c0cf04766`.
Le code publié s'arrêtait à V253. Le dernier bilan de conversation mentionnait un
défaut sur le Skiff et un corps super-colossal, mais la géométrie de cette suite
non publiée n'a pas été retrouvée. Les résultats ci-dessous concernent cette
reconstruction ; ils ne sont pas attribués rétroactivement à V254–V257.

## Une place identifiable pour le chasseur

Le [profil V258](../app/game/data/homeworldTraversalProfilesV258.json) utilise le
siège passager de la rangée avant, côté proche, déjà visible sur le PNG du
Deployment Skiff. Le bassin rejoint son coussin. Les mains tiennent ses montants
de retenue. La partie proche du siège et le rebord de coque reprennent leur place
devant le personnage dans le renderer existant.

La revue ponctuelle du détail Super/Colossal a corrigé le point d'assise de
`(944, 523)` à **`(944, 513)` dans la source**. Le premier point touchait la
couture du bord avant ; le second se trouve sur la surface supérieure du coussin.
Le [crop annoté](../production/freeroam-recovery-v258/transports/skiff-seat-source-audit-v258.png)
situe les deux points sur le même siège. Cela remonte le contact de 10 pixels
source, soit 2,734 unités à zoom 1, sans déplacer les mains, les points de pont ou
les polygones d'occlusion. Le haut visible derrière le torse est le dossier ;
il ne représente pas une autre surface d'assise.

Il s'agit du **passager chasseur**, pas du pilote séparé que la bible prévoit avec
les six chasseurs. Le rôle enregistré est `occupant`. Aucun montant n'est renommé
commande de vol et aucun pilote PNJ n'est ajouté. Le dessin, son identité, les
conditions d'acquisition, l'inventaire, les commandes de déplacement et les
collisions conservent leurs propriétaires existants.

Le PNG de 1536 × 1024 conserve son SHA-256
`117d55d89029fc89f6ac3910154258903129654e94ca4bbc87b566523d616cc8`.
La largeur de présentation de 420 unités est un réglage pour cette composition
à six sièges ; elle ne vaut pas dimension physique canonique.

## Des repose-pieds réglables sans changer les membres

Les mêmes deux points de pont ne sont pas atteignables avec toutes les jambes
modulaires. La première composition de cette reconstruction laisse notamment un
écart de **11,744 pixels** sur Couronne osseuse. Rapprocher le bassin du pont
déplacerait le personnage hors de l'assise ; allonger les jambes changerait son
anatomie.

Le [raccord V258](../app/game/homeworldTraversalSupportFitV258.ts) ajuste donc les
repose-pieds déclarés réglables de ce siège. Pour chaque jambe, il calcule la
portée à partir des deux vrais segments, du décalage de la semelle et du gabarit
déjà résolu. Il respecte aussi la portée minimale : deux segments de longueurs
différentes ne se replient pas jusqu'à un rayon nul. Le bassin, les longueurs
locales, la largeur du corps et les proportions de monde restent inchangés.

Les repose-pieds réglables constituent une **adaptation originale de
présentation**. Ils ne sont pas présentés comme une partie cachée certifiée du
dessin. Les liaisons déjà dessinées par le renderer repartent des repères du PNG
et terminent à la semelle réellement atteinte. Le diagnostic `supportFitV258`
conserve séparément les points source, les demandes après adaptation à la
stature, les appuis finalement ajustés et le déplacement maximal. Un contact
résolu ne masque donc pas la distance parcourue par le support.

L'option reste attachée au seul profil Skiff. Les stations V251–V253 ne reçoivent
pas ce nouveau calcul et leurs diagnostics de portée sont conservés.

## Trois postes attendent encore leur dessin

| Véhicule | Source effectivement visible | État de cette reprise |
| --- | --- | --- |
| Grand Trophy Hauler | Arches, treuils et plateforme de chargement | Le poste séparé du pilote reste à produire. |
| Mobile Forge | Atelier, enclume, four et bras de forge | La place d'un artisan ne devient pas un poste de conduite. |
| Trophy Thief Sled | Cage et dispositifs de chargement | Aucun personnage n'est installé dans la cage en tant que pilote. |

Ces trois sources reçoivent la politique explicite `unresolved-station`. Leur
image de véhicule reste visible ; le cavalier générique auparavant placé au
centre n'est plus peint. Le diagnostic conserve le manque. Ce statut ne prétend
ni prouver une cabine fermée, ni rendre le véhicule autonome, ni modifier sa
possession ou son comportement.

Les sept cabines déjà identifiées comme fermées et le drone sans équipage
conservent leurs politiques propres. Le Skiff demeure visible avec son passager.
Le Canopy garde son assise V253 : aucun cycle de vol, harnais suspendu ou repli
dorsal inédit n'est déclaré produit dans cette reprise.

## Vérification

Les tests ciblés sont dans
[homeworld-traversal-supports-v258.test.mjs](../tests/homeworld-traversal-supports-v258.test.mjs).
Le témoin sans adaptation conserve l'échec réel de Couronne osseuse ; le test
corrigé exige un contact strict aux pieds et au bassin, et contrôle séparément
le déplacement du support. Pour les mains, il respecte la convergence historique
de la recherche de légère inclinaison du torse : 0,00001 pixel monde. Le solveur,
ses limites et les longueurs des bras ne sont pas modifiés pour ce raccord.
Les corps super-colossal, jeune et tous les corps modulaires enregistrés sont
inclus dans la matrice.

Commande exécutée :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/homeworld-traversal-supports-v258.test.mjs \
  tests/homeworld-traversal-profiles-v252.test.mjs \
  tests/homeworld-traversal-profiles-v253.test.mjs
```

Le passage de reprise donne **12 tests réussis**. Les matrices sont distinctes :

| Matrice | Configurations contrôlées | Résultat observé |
| --- | --- | --- |
| Treize véhicules V252, 101 entrées d'apparence, deux sens, trois vitesses | 7 878 | Pieds à l'appui ; écart maximal des mains historique : 5,946 pixels à zoom 1. |
| Trois places V253, même ensemble d'apparences | 1 818 | Pieds à l'appui ; écart maximal des mains historique : 5,687 pixels à zoom 1. |
| Skiff V258 après correction de surface, 107 entrées d'apparence/gabarit, deux sens, trois vitesses, trois zooms | 1 926 | Pieds et bassin : erreur maximale 5,82 × 10⁻¹⁴ pixel. Mains : 0,000009663 pixel. Déplacement maximal d'un appui depuis la source : 17,558 pixels à zoom 1. |

Les 107 entrées comprennent les six morphologies pour quatre demandes de gabarit
et les 83 corps modulaires actuels. Le normaliseur existant peut ramener un
gabarit non autorisé à `balanced` ; ces demandes ne sont pas comptées comme 107
anatomies distinctes. Les matrices ne constituent pas une revue artistique de
toutes les combinaisons.

La consolidation a également révélé une assertion V251 déjà trop stricte pour
Scout Grav Sled avec Couronne osseuse. La
[comparaison HEAD/courant](../production/freeroam-recovery-v258/transports/v251-baseline-comparison.json)
reconstruit 727 sources exactes du commit de départ : les six poses, leurs
matrices, cibles et contacts sont strictement identiques au code courant. Le
défaut de portée historique atteint 10,146 pixels, alors que le test générique
attendait moins de 9. Le renderer traçait déjà le prolongement de commande
jusqu'à la main et conservait cet écart dans son diagnostic. Le test exige
maintenant les trois valeurs historiques précises pour ce seul couple
véhicule/corps ; la borne des autres cas et les longueurs des membres ne changent
pas. Ce point n'est pas annoncé comme un contact anatomique réparé.

La recette [qa-traversal-supports-v258.mjs](../scripts/qa-traversal-supports-v258.mjs)
exécute le vrai renderer Canvas, avec cinq corps dans les deux sens, les commandes
de présentation repos/marche/course et mouvement réduit. Elle compare aussi les
pixels avec et sans occupant demandé pour les trois postes non dessinés. Son
résultat, ses captures et les empreintes exactes sont enregistrés sous
`production/freeroam-recovery-v258/transports/`.

Le [passage Chromium](../production/freeroam-recovery-v258/transports/browser-report.json)
réussit **30 compositions**, les commandes de mouvement réduit et les trois
comparaisons sans faux occupant. Les **188 ressources** demandées sont chargées,
sans erreur JavaScript ni ressource manquante. Les sources contrôlées restent
identiques entre compilation et fin de capture. Ce passage initial correspond
au repère `(944, 523)` ; sa galerie et son détail initial sont conservés comme
reçu de cette étape. La correction de surface ne prétend pas refaire ces
30 compositions : la même matrice Node Skiff est recalculée, puis une seule
capture Super/Colossal est renouvelée avec `--detail-only`, dans le
[reçu de revue d'assise](../production/freeroam-recovery-v258/transports/seat-review-report.json).
Ce même détail a ensuite été rafraîchi après l'intégration finale des équipements
dans l'Avatar. Les huit empreintes de code contrôlées correspondent aux sources
finales ; le PNG est strictement identique au détail corrigé précédent. Ce
nouveau passage reste limité à une composition, 44 ressources, sans erreur ni
manque ; le reçu précédent et sa capture sont conservés séparément.
Le
[reçu de vérification](../production/freeroam-recovery-v258/transports/verification.json)
conserve également le TypeScript ciblé et le lint sans erreur ni avertissement.

Les captures ont été inspectées :
[galerie initiale de cinq corps](../production/freeroam-recovery-v258/transports/skiff-five-bodies-both-headings.png),
[détail Super/Colossal après correction d'assise](../production/freeroam-recovery-v258/transports/skiff-super-colossal-detail.png).
Le [reçu visuel](../production/freeroam-recovery-v258/transports/visual-review.json)
précise leurs empreintes et leurs limites : la coque cache une partie des jambes,
et l'orientation opposée reste le reflet de la vue existante. Les contrôles de
matrices et de passes complètent cette inspection.

Cette preuve de rendu isolé ne constitue ni une campagne parcourue de bout en
bout, ni une nouvelle animation de véhicule, ni une validation humaine 1:1.
