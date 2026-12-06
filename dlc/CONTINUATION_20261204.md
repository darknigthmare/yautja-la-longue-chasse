# Suite de la récupération — 4 décembre 2026

Cette passe poursuit la PR [#256](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/256)
à partir du commit `d63172b1ec20554cd1af6b7a5a7ec0857d396c9e`.
Le [bilan initial](INTEGRATION_20261204.md) et ses preuves conservent le contexte
de la récupération des campagnes, des 18 packs THE PIT et du LOT07.

## Dernières livraisons inspectées

La nouvelle recherche ne trouve pas d'archive RAR ou ZIP plus récente que les
livraisons retenues. Le ZIP LOT07 complet est désormais indexé avec la même
taille et la même empreinte que la copie contrôlée lors de la première passe.
Aucune campagne jouable Predators 2010 n'a été identifiée dans les livraisons
consultées ; les références de personnages ne sont pas une campagne.

Une livraison complémentaire de personnalisation est publiée dans la PR
[#257](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/257), au commit
`e814f6f5bd9855f59f5b08282e9a32e3fd6bdd9f`. Elle fournit cinq visuels qui ne
figuraient pas dans notre galerie. Ils sont raccordés depuis cette livraison
Git figée ; aucun ZIP LOT08 n'est présenté comme reçu. Les fichiers de travail
ultérieurs non publiés ne sont pas sélectionnés.

## Cinq sources LOT08 dans la galerie

Le filtre **Customisation · LOT08 · 5 sources** complète **Archives → Sprites** :

| Source | Nature |
| --- | --- |
| Fléau Warrior NECA | Étude d'arme |
| Moitié à lame du combistick Feral | Composant détaché |
| Main ouverte City Hunter, révision 2 | Correction anatomique de la source |
| Greyback / Elder équilibré | Étude de corps équipé |
| Super équilibré, vue de face | Gabarit de travail habillé |

Les cinq PNG gardent leurs octets, dimensions et chemins natifs de la PR257.
Leurs blobs Git existants sont réutilisés. Les **88 sélections LOT07 restent
inchangées** ; la bibliothèque récupérée passe de 378 à **383 fiches**.
L'ancienne main City à six doigts n'était pas importée dans notre sélection.

Le [reçu de provenance](../production/archive-recovery-20261204/customisation-pr257.json)
enregistre les sources, revues et empreintes. Le raccord de cette passe est
celui de la galerie de sources : il ne fusionne pas les 32 équipements et le
gameplay de la PR257. Les images conservent leurs statuts de production, sans
nouvelle validation artistique, certification 1:1, animation ou attache au rig.

## Tracker — le contre du gantelet

Le moteur actuel conserve déjà le contre historique pour la lecture des anciens
replays. Le raccord expose la recette **`gauntlet-counter-v43`** par un choix
explicite, en reprenant les paramètres de l'archive et la résolution de contre
du moteur courant. L'absence de ce choix conserve la technique du chien.

Le défi **« Le gantelet attend »** choisit cette technique au lancement. Les
options de duel et d'entraînement permettent aussi de l'apprendre. Le choix
est conservé dans les règles, les états et les replays ; la reprise et la
revanche doivent donc conserver la même technique. Les blocages ordinaires
restent exclus du compteur de contres.

Les **54 défis sources sont désormais disponibles avec leurs règles adaptées**.
Ce nombre décrit leur compatibilité et ne prétend pas attester une victoire
humaine dans chacun d'eux. Les récompenses gardent leur sauvegarde séparée,
liée au propriétaire de la partie.

## Qualification de la livraison initiale sur Vercel

Le déploiement d'aperçu du commit **`d63172b`** est passé à **READY le 4 décembre
à 16:36, heure de Paris**. La [preuve du build](qa/evidence-20261204/production-build-d63172b.json)
enregistre la compilation Next, le TypeScript intégré au build, les 12 pages
générées, le contrôle du CSS compilé de THE PIT et la publication de l'aperçu.

Les [quatre contrôles HTTP](qa/evidence-20261204/preview-http-d63172b.json)
confirment la page du jeu, le statut des 18 packs, un manifeste strictement
identique aux octets Git et la réponse d'un PNG natif. Ils ne constituent pas
un parcours interactif. Les lecteurs de campagnes locales/PC restent exclus
de l'aperçu hébergé conformément à leur préparation existante.

Ces preuves appartiennent au commit initial. La qualification des changements
de cette continuation est consignée séparément dans
[son rapport](qa/continuation-20261204.json).

## Vérification de la continuation

- **231 tests réussis sur 26 fichiers**, sans échec, annulation ni test ignoré.
  Ils couvrent les campagnes récupérées, le Serment, les catalogues, les packs,
  le nouveau contre, le chien actuel, les images de compagnon et les replays.
- **TypeScript global réussi** avec la configuration du dépôt et sans exclusion
  supplémentaire. ESLint passe sur les sources modifiées ; la syntaxe de
  l'importeur Python est contrôlée.
- **26 contrôles navigateur rejoués** : dix pour THE PIT et seize pour la
  galerie. Le défi Tracker obtient ses trois vrais contres, sa victoire et sa
  récompense ; le replay et la séparation des propriétaires sont vérifiés.
  Les cinq nouvelles images se décodent à leurs dimensions natives.
- Les **165 entrées** du rapport navigateur PIT correspondent aux fichiers
  finaux. La revue indépendante ne conserve aucun point bloquant. Les 88
  sélections LOT07 et les cinq PNG d'origine Git sont vérifiés par empreinte.

Les quatre PNG du compagnon nécessaires à un test historique étaient absents
du checkout partiel local. Ils ont été repris à l'identique depuis le commit
publié, puis la suite a été rejouée avec succès. Ce rattrapage ne modifie aucun
asset du dépôt. Les preuves et journaux sont conservés dans le
[reçu de vérification](qa/evidence-20261204/continuation-verification.json).

## Publication et limites

La suite reste dans la PR256, sur la consolidation #252. Une publication de
branche ou un aperçu de PR ne vaut pas fusion dans `main` ni promotion en
production. La qualification ne couvre pas un exécutable Windows distribué,
la victoire dans toutes les campagnes, les performances globales ou une
validation artistique humaine.
