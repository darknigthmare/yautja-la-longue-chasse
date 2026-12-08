# ClanWars V243 — convoi de glace, diversion et arsenal

Tranche du 5 décembre 2026, préparée sur la PR254 depuis
`009c81d9b7de0b621eb12cb4933600f6e1c44703`. La PR reste en brouillon.

## Résultat livré

Cette tranche ajoute le contrat RTS17, deux contrats d'assaut latéral et
46 PNG indépendants. La couverture atteint **16 contrats RTS physiques sur
24**, **13 contrats latéraux sur 12 terrains**, et **693 PNG enregistrés**.
OR019 réutilise le terrain et les personnes d'un mandat interrompu ; il
n'ajoute pas une treizième carte. Les 300 variantes du catalogue ne sont pas
300 missions achevées.

Les composants natifs, identités, coûts source, lecteurs de sauvegarde et
archives antérieurs sont conservés. Les nouveaux raccords ne créent aucune
transaction de territoire, de trophée ou d'expérience commune de campagne.

## RTS17 — Le convoi sur la fissure

Le convoi se trouve au nord et le refuge au sud. Deux U24 sondent les appuis,
un kit fini permet leur renforcement et deux U19 tirent la même charge.
Un membre U17 porte le blessé prévu par le scénario, avec les mains occupées
et une vitesse réduite. La moraine accueille cette charge ; la corniche et
ses rampes partagent une occupation unique. Vent, poids, stress, craquement
et rupture modifient réellement les déplacements et les pertes.

Le même dépôt V235 est placé au refuge sud. Son identité, ses stocks et les
réserves ne changent pas. Le départ conserve ses huit chasseurs ; les
commandes et le panneau logistique empêchent de recruter des remplaçants.

La vue renseigne l'aspect de la glace. Les valeurs de résistance exigent un
sondage achevé. Hors vue, les informations restent des constats datés.
Un craquement audible ne fournit ni position exacte ni mesure de stabilité.
Son effet sonore original utilise le bus d'effets existant, avec arrêt en
pause et absence de rafale différée après un import ou une reprise.

### Parcours de production

`scripts/qa-clan-war-rts17-v243.mjs` utilise la création source, les commandes
publiques et les ticks de production. `fixtureMutations` est vide.

| Constat | Résultat exact |
| --- | --- |
| Issue | Victoire à 108,6 s |
| Chasseurs | 7 revenus, 1 U17 perdu pendant le retrait |
| Blessé | Même `W3-RTS17-TRACKED-01`, revenu avec 8 PV |
| Charge | Même traîneau, 950 unités parcourues, revenu au refuge |
| Combat | 0 tir allié, 8 tirs adverses ; blessures conservées |
| Rivaux | Les 7 personnes source sont encore vivantes |
| Reprise | 8 checkpoints ; replay identique des mêmes commandes |

Deux rivaux U24 empruntent la corniche ; trois U07 et deux U13 prennent la
moraine. Cette répartition source produit une véritable perte dans cette
recette. Le résultat ne constitue pas une solution optimale sans perte.
Le rapport nomme les revenus, les perdus et les charges ramenées. Son titre
de victoire physique est « Mandat accompli ».

Le détail des paramètres, des commandes, du lecteur et des scénarios encore
génériques figure dans [l'audit RTS17](clan-war-rts-bible-audit-v243.md).

## Assaut latéral

### OR003 — Détourner les éclaireurs

Une formation U01 fabrique une piste au contact pendant trois échanges.
La patrouille source doit percevoir cette piste et s'en rapprocher réellement.
Le joueur doit ensuite constater son déplacement avant de neutraliser le
guet. Un mouvement adverse hors vue ne devient pas un compteur de réussite.
Une fabrication observée peut déclencher l'alerte ; une patrouille perdue
n'est pas remplacée pour permettre de finir le contrat.

### OR024 — Contrôle de l'arsenal

L'examen local précède la coupure de la distribution. U20 doit être une équipe
réellement affectée. La vanne empêche une entrée future de la garnison source
au créneau de l'échange 52 ; elle ne supprime pas les adversaires déjà entrés.
Les armes, leur propriétaire et leur provenance restent non identifiés.

La pluie salée ferme le chenal inférieur entre les échanges 34 et 58. Le
détour supérieur demeure praticable. Détruire le dépôt produit un souffle
unique, des blessures et des gravats qui coupent réellement le passage.
Le secours OR019 reprend les mêmes personnes et le même site : un artisan
peut déblayer, tandis que le dépôt détruit et le rapport d'échec subsistent.

| Recette publique | Résultat |
| --- | --- |
| OR003 | Victoire à 96 échanges ; piste 19, perception rivale 42, déplacement 45, constat allié 50 |
| OR024 | Victoire à 74 échanges ; distribution coupée avant la sortie source |
| Destruction OR024 puis secours OR019 | Explosion à 33 ; scout de 8 à 2 PV ; mêmes formations récupérées en 83 échanges |

La composition initiale des recettes est une fixture annoncée choisie parmi
les rôles V6. Ensuite, position, AP, PV, ressources et adversaires ne sont
modifiés que par les commandes publiques. Les tests de frontières utilisent
des fixtures séparées. Voir [l'audit des deux contrats](clan-war-assault-maps-v243.md)
et `docs/qa/clan-war-assault-v243/native-routes.json`.

## Images et gestes

| Ressources nouvelles | PNG |
| --- | ---: |
| U24 : sondage et veille, deux profils de quatre poses | 16 |
| U19 : renforcement, deux profils de quatre poses | 8 |
| U17 individuel : portage, deux profils de quatre pas | 8 |
| Blessé U19 : porté et au sol, deux profils | 4 |
| Glace et support fini | 4 |
| Même traîneau, deux profils | 2 |
| Fausse piste, râtelier, alimentation ouverte et coupée | 4 |
| **Total ajouté** | **46** |

Les huit images de traction U19 V241 sont réutilisées avec des prises
d'attelage inspectées ; elles ne sont pas comptées comme nouvelles images.
Le portage emploie deux images distinctes : un seul U17 et le véritable
patient U19, dessiné derrière le porteur. Le patient garde une échelle adulte
équivalente, indépendamment de la hauteur tassée de sa silhouette.

Les contrôles de découpe relèvent **zéro différence RGBA**, 46 empreintes
distinctes et un alpha de bord maximal de 2/255. Les 25 sources conservées
comprennent 22 images retenues et trois rejets visuels. Les refus du service
de génération sans image sont consignés séparément. La galerie expose les
« Gestes du convoi » et les poses du blessé.

La [relecture culturelle](clan-war-culture-audit-v243.md) distingue les rôles
et mandats du projet des faits de franchise. Elle s'appuie sur la révision
`225cdaa8d5677b6c756aa3c98d875b85aaff4e83` de la PR236, consultée sans fusion.
`humanArtValidated:false` et `canonCertified:false` restent explicites.

## Vérification de l'assemblage

Commande commune :

```sh
node scripts/verify-clan-war-v243.mjs --out=art-source/clan-war-v243
```

| Contrôle | Résultat |
| --- | --- |
| Tests de comportement et régressions | **482/482**, 57 fichiers, aucun test ignoré |
| TypeScript strict ciblé | **0 erreur**, moteurs et composants concernés, raccord BibleV6Panel inclus |
| ESLint | **0 erreur**, 3 avertissements `no-img-element` déjà présents dans la galerie |
| Rendu serveur | **14 cas**, aucun avertissement React |
| Art | 46 découpes exactes ; inventaire de 693 PNG |
| Parcours natifs | RTS17, OR003, OR024 et secours OR019 avec leurs reprises |

Le programme TypeScript ciblé utilise un heap Node de 2 Gio. La tentative
isolée de l'agent art sur le programme global `npx tsc --noEmit` a épuisé le
heap avant diagnostic ; elle figure dans son reçu et ne remplace pas le
résultat du programme ciblé ci-dessus.

Le workflow de la PR utilise sa tête réelle, conserve les logs et vérifie que
les tests ne modifient pas les sources. Ses résultats distants doivent être
lus pour le commit publié, séparément des résultats locaux ci-dessus.

## Recette navigateur et limite observée

L'aperçu utilise les véritables composants React et leurs commandes. Les
checkpoints RTS sont importés par le bouton public, sans injection d'état
dans la page. Les sauvegardes locales déjà présentes restent protégées.

Sur l'assemblage final, les interactions ont confirmé :

- le portage, le dépôt et la reprise du même blessé, qui conserve ses 8 PV ;
- l'absence de corps porté après le dépôt et la reprise après quatre secondes
  de travail ;
- la traction par deux opérateurs, son arrêt à une progression de 15,4,
  puis sa reprise jusqu'à 27,8667 ;
- le rapport importé du parcours natif : sept revenus, une perte, une charge ;
- le refus de lancer OR024 sans U20, son recrutement à 13 RAV, son arrivée
  réelle après le délai, son affectation, le lancement puis le premier
  échange de l'assaut.

Le contrôle a aussi produit **trois signalements `renderer crashed`** par le
navigateur de recette : un pendant RTS17, un pendant l'approche OR024, puis
un après le rechargement du conseil. Les premiers ont été suivis d'un
rechargement ; le contrôle navigateur a été arrêté après le troisième.
La cause n'est pas établie. La relecture et les mesures natives n'ont trouvé
ni terrain recréé à chaque tick, ni préchargement global des 693 PNG, ni
remontage du stage à chaque échange. Ces constats ne mesurent pas la mémoire
effective ou le GPU et n'établissent pas la stabilité prolongée du navigateur.

Les quatre captures obtenues et les faits effectivement observés sont
référencés dans `art-source/clan-war-v243/browser-review.json`. Les victoires
complètes sont des preuves moteur ; elles n'ont pas toutes été jouées à la
main dans le navigateur. Les journaux de console après les interruptions
n'ont pas pu être recueillis complètement. Aucune mesure de FPS, de mémoire
du navigateur, d'écoute acoustique ou de build Next de production local
n'est revendiquée.

## Suite encore ouverte

RTS10 et RTS18–24 restent génériques. La réouverture des terrains et les
transactions communes de campagne, héros, XP, fatigue et spécialisations
restent à raccorder. Les angles animés, les cycles encore absents et la
validation artistique humaine restent des chantiers distincts. La stabilité
du rendu doit être profilée avant de considérer cette recette comme validée
pour une session prolongée.

Les limites historiques RTS14 (cavité/hauteur supplémentaire) et RTS15
(reprise d'une lentille abandonnée au milieu de l'escalier) restent consignées
dans leurs audits précédents. Cette tranche ne les déclare pas résolues.
