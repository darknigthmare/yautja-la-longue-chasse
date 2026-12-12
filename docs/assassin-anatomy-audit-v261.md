# V261 — audit de l’anatomie Assassin / Upgrade

Audit du 10 décembre 2026, sur la base locale V260
`bfda06a7f64ef5518bfb5ce6614fc2cb85b076d2`, publiée avec le même arbre dans
`16084af4470a79508b0f32b3acc2c19b28865965`. Aucun dessin généré, aucun candidat
requalifié et aucun changement de runtime dans cet audit.

## Résultat

Le catalogue actuel contient **83 corps, 2 460 pièces et 7 collections
d’accessoires**. Aucun de ces propriétaires anatomiques n’est identifié comme
Assassin, Upgrade, Augmented ou digitigrade. Le profil
`assassin-upgrade-screen` conserve son proxy Super explicitement décrit comme
incomplet ; il ne possède pas de lien vers un corps modulaire dédié.

La lecture des sélections, du normaliseur, de la persistance et des proportions
n’a pas révélé de nouveau défaut isolable. Les corrections V253 empêchent déjà
l’identité Assassin de déformer un autre corps installé, tout en préservant le
profil natif lorsqu’un identifiant modulaire est absent, invalide ou réservé aux
accessoires. Le profil Assassin retire explicitement le corps modulaire
précédent. Aucun changement de code n’est justifié par cet audit.

## Sources existantes et limites

| Source | Statut observé | Ce qu’elle ne fournit pas |
| --- | --- | --- |
| Film-plate V5 `public/game/sprites/v5/film-plates/assassin.png` | Illustration entière avec enregistrement de support au sol | Quinze segments, pivots articulaires, anatomie cachée et animation modulaire |
| Cohorte PNJ `augmentes-assassin` | Personnages et poses de PNJ, dont des productions déclarées statiques | Identité exacte du personnage du film et corps jouable séparé de son équipement |
| DLC 2018, lot 01 | `upgrade-armored-idle-right` est `draft-generated-not-approved`, une seule frame, aucun raccord runtime | Source approuvée ou kit anatomique |
| DLC, garde du lot 02 | `block-all-unapproved-film-art`, aucune source approuvée ; anciens essais exclus | Autorisation de recycler les candidats refusés comme art fidèle |
| DLC, reprise du 5 décembre | Candidat Upgrade rejeté pour articulations de figurine ; correction `moderation-blocked-no-output` (`moderation_blocked`, sortie, catégorie `other`), sans nouvelle tentative | Nouvelle source anatomique exploitable et revue |
| Tentative V250 du 8 décembre | `not-produced`, une demande refusée à la sortie (`moderation_blocked`, catégorie `other`), aucune image produite ; photographies NECA conservées comme références | Quatrième corps V250 |

Les statuts et raisons sont relus dans leurs manifests ; aucune nouvelle
inspection de pixels ou certification artistique n’est revendiquée ici.

Le `main` distant contrôlé au commit
`47e43fe35612d761af98f25980b3b424db43290c` possède les **mêmes blobs** que V260
pour `userHunterVariants.json` (`cc3b03dcbcbd681f58898ab33c3752f90caa176f`)
et `mountedHunterContactOffsets.json`
(`41acc6315cb2ea57fb31b7b3146f67961152d401`). Il n’apporte donc pas de corps ou
de contacts Assassin supplémentaires dans ces registres.

Les inventaires consultés des branches `archive/local-files-20261209`
(`d2f234c5`) et `archive/gpt-local-files-20261210` (`07326d04`) n’identifient
aucun nouveau candidat Assassin. Cette vérification porte sur leurs manifests
de fichiers disponibles, pas sur l’ouverture de tous les ZIP ni sur toutes les
branches du dépôt.

## Ce qu’un vrai corps modulaire demande

1. **Une source anatomique distincte et traçable.** Fixer l’état de référence
   avant production, conserver source, empreinte et limites. Fournir les quinze
   segments non amovibles : tête, torse, bassin, deux bras, deux avant-bras,
   deux mains, deux cuisses, deux jambes et deux pieds. L’équipement doit être
   séparable sans effacer l’anatomie sous-jacente. Une seule image entière
   découpée ne prouve pas les surfaces cachées ni les vues opposées.
2. **Des pivots et une jambe adaptés à la source.** Le contrat existant accepte
   des `bindPoints` mesurés ; son retargeting change les espacements tout en
   conservant les rotations. Une chaîne cuisse/jambe/pied peut porter un pied
   allongé avec son appui décalé, mais le solveur monté utilise actuellement
   deux segments articulés et une orientation terminale bornée. Le jarret,
   le métatarse, les amplitudes et les appuis doivent être vérifiés dans la
   marche, la course et les poses montées. Une articulation indépendante de
   l’avant-pied demanderait un contrat supplémentaire ; agrandir Super ne
   crée pas cette topologie.
3. **La tête et ses états propres.** La tête découverte doit appartenir au
   nouveau corps. Les commandes de mandibules natives ne créent pas des
   mandibules articulées sur une tête modulaire monobloc : une telle animation
   demande des pièces, pivots et couches spécifiques. Ne pas emprunter la tête
   Super en lui donnant une nouvelle identité.
4. **Des contacts mesurés.** Enregistrer l’appui réel de chaque pied, les prises
   des mains et les éventuelles pièces de grip. Vérifier la selle, les étriers,
   les commandes, les deux sens et les passes de profondeur sans étirer les
   membres. Les valeurs par défaut d’un autre corps ne constituent pas une
   mesure de ces nouveaux pixels.
5. **Un propriétaire de sélection et de sauvegarde.** Ajouter un identifiant
   de variante et ses pièces seulement lorsque le kit complet est admis.
   Relier explicitement le profil à ce propriétaire, conserver inventaire,
   greffes et choix d’équipement, et vérifier confirmation/rechargement ainsi
   que les sauvegardes anciennes. Préserver les six identifiants natifs évite
   une migration générale ; le futur gabarit et sa stature doivent cependant
   être définis selon le corps effectivement produit.

Les tests de catalogue, de géométrie et de sauvegarde peuvent qualifier ces
contrats. Ils ne remplacent pas la revue des sources, des transitions et de
chaque silhouette en scène. Un kit reste `generated-unvalidated` tant que sa
validation artistique correspondante n’a pas eu lieu.

## Vérification ciblée de cet audit

Le fichier existant `tests/hunter-body-identity-v253.test.mjs` est exécuté une
fois sur le catalogue actuel : **9/9 contrôles réussis**, en 2,063 secondes,
avec les treize empreintes ciblées inchangées pendant l’exécution. Il couvre les sélections des corps admis, les
trois liens V250 exacts, les sauvegardes anciennes, le vrai `normalizeSave`,
l’écriture/relecture, les greffes, le rendu DOM et les références PHG. Le
résultat et les empreintes des sources sont conservés dans
`production/freeroam-continuation-v261/assassin-identity/verification.json`
avec le journal `tests.tap`. Aucun nouveau test miroir de l’implémentation
n’est ajouté, aucune recette de pixels ou campagne complète n’est revendiquée.

## Références de provenance

- [Identité et réconciliation V253](hunter-body-identity-v253.md)
- [Corps de référence V250 et tentative Assassin](corps-reference-v250.md)
- [Statut de production V250](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/16084af4470a79508b0f32b3acc2c19b28865965/production/user-body-observations-20261208/assassin/generation-status.json)
- [Manifeste DLC lot 01](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/16084af4470a79508b0f32b3acc2c19b28865965/dlc/the-predator-2018/production/art/lot-01/manifest.json)
- [Garde de fidélité du lot 02](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/16084af4470a79508b0f32b3acc2c19b28865965/dlc/the-predator-2018/production/art/lot-02-film-correction/FILM_FIDELITY_GATE.json)
- [Reprise DLC du 5 décembre](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/16084af4470a79508b0f32b3acc2c19b28865965/dlc/the-predator-2018/production/art/recovery-20261205/attempts.json)
