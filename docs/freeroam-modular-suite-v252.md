# V252 — conduite, fourreau et galeries de personnalisation

## État de la livraison

Cette continuation part du commit local V251 `8cf71f8a10d5ed33da83dba15f040d22ab61b981`.
Les deux commits V250 et V251 ont été publiés dans la [PR brouillon nº 292](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/292),
vers `codex/bible-consolidation-20261203`. Le connecteur GitHub a recréé les métadonnées des commits,
mais les deux arbres de fichiers ont été vérifiés identiques à ceux des commits locaux validés.
Le [reçu de publication](../production/freeroam-continuation-v252/publication-v251.json) conserve cette correspondance.

Le dossier temporaire a été perdu pendant une interruption de l’environnement. V251 a été restauré depuis son bundle vérifié ;
les ajouts V252 ont été reconstruits à partir des patches conservés et vérifiés à nouveau. Les anciennes preuves V252 disparues
ne sont pas utilisées pour attester la reconstruction. Les preuves historiques V250/V251 restent inchangées.

## Conduite : treize nouveaux postes mesurés

Viper, Hunter Hoverbike, Thunder Fang, Swamp Skimmer, Ice Skimmer, Jungle Strider, Cliff Crawler,
Burrower, River Manta, Blood Runner, Bone Grinder, Scavenger Raider et Enforcer Pursuit Bike disposent maintenant
d’une assise et de contacts propres à leur image. Le pilote conserve son corps, sa stature et ses équipements.
Les pixels des rails, flancs, mâts ou arceaux proches passent devant les parties du corps qu’ils doivent masquer.

Le Burrower montre un siège ouvert sous un arceau : son pilote est visible. Sept machines à cabine fermée
gardent leur occupant à l’intérieur sans silhouette sur le toit ; le Tracker Drone Sled reste sans pilote, conformément
à son entrée de catalogue. Ces décisions de rendu ne modifient ni l’acquisition des machines, ni les collisions, ni les sauvegardes.

Le diagnostic des 34 machines compte 17 postes avec des repères dédiés, sept cabines sans silhouette extérieure,
un drone sans pilote, sept placements encore non calibrés et deux sources toujours exclues. Le détail des repères,
des adaptations et des limites figure dans [le document des postes de conduite](freeroam-driver-stations-v252.md).

La vérification reconstruite couvre 5 226 configurations de contacts et 52 compositions Canvas, plus huit comparaisons
de visibilité des cabines et du drone. Les pieds et le bassin rejoignent leurs appuis. L’écart maximal des mains avec
les points dessinés d’origine reste mesuré à 5,72 pixels à zoom 1 ; une liaison visible rejoint la prise réellement atteinte.
Ce diagnostic n’est pas transformé en une affirmation d’ajustement artistique parfait.

## Golden Angel : épée et fourreau dorsal

Le fourreau existant a maintenant un montage spécialisé dans les trois chemins de rendu : atelier DOM, chasse Canvas
et free roam Canvas. Son attache suit le torse. Lorsque l’épée est active, le fourreau reste vide ; lorsque l’épée est rangée,
seuls les pixels de sa poignée et de sa garde dépassent du fourreau. Le port générique de cette épée est alors retiré.
Le rangement ne masque pas une autre arme active.

Les états d’escalade, d’extraction et de travail manuel réutilisent leurs règles existantes. Aucune animation intermédiaire
de dégainage n’est inventée. Les deux PNG sont conservés sans changement, avec une échelle uniforme et des repères mesurés.
Le préchargement de l’aperçu monté comprend aussi le fourreau et contrôle ses dimensions.

La référence officielle du fourreau peut sélectionner le modèle Golden Angel par le chemin habituel de l’atelier.
Cette exception reste liée à ses identifiants, ses dimensions et ses SHA-256 ; elle ne rend pas les autres fourreaux,
effets ou composants utilisables sans raccord propre. La sélection cosmétique et l’équipement conservent leurs propriétaires
de sauvegarde. Le fourreau déjà présent dans le kit Hornhead reste une pièce indépendante.

Les mesures et la portée des tests sont décrites dans [le document Golden Angel](golden-angel-scabbard-v252.md).
Le dessin source possède une bouche plus large que la garde de l’épée : le raccord ne certifie pas un ajustement physique 1:1.

## Galeries : douze cartes par page

L’arsenal et les archives de personnalisation montent au plus douze cartes par page. Les anciennes cartes et leurs images
sont retirées lors de la navigation. Les vues examinées sont mémorisées par identifiant. Les recherches et filtres remettent
la pagination au début ; les brouillons, les choix d’apparence et les règles d’emport restent conservés.

Le parcours reconstruit atteint les 121 modèles de l’arsenal. La comparaison initiale observe 121 cartes et images montées
avant pagination contre douze après pagination. Les sources effectivement décodées passent de 35 à douze dans cette mesure.
Le navigateur conserve son propre cache : la réduction des nœuds et des surfaces montées ne démontre ni une restitution durable
de RAM, ni un gain général de FPS. Les mesures, scénarios, reprises et échecs de recette conservés figurent dans
[le document des galeries](gallery-loading-v252.md).

## Catalogue et contrôle des sources

Le registre courant conserve 406 références : 72 modules natifs, six références modulaires, 44 références reliées à l’arsenal,
13 études de teinte, 15 études de matière et 256 références non raccordées. Ces dernières comprennent cinq études fixes,
soit **251 lignes restant à illustrer ou à relier dans cette branche**. Cela ne signifie pas que leurs images sont absentes
des autres branches du projet.

Les 44 références d’arsenal proposent 45 choix, couvrant 41 modèles distincts et 46 images affichées dans les archives.
Le catalogue d’arsenal complet conserve 121 modèles et 139 PNG sources, dont 130 images liées à des modèles et neuf auxiliaires.
Le [CSV de couverture](customisation-yautja-v249-coverage.csv) est produit par le même helper que l’interface.

Le contrôle GitHub de couverture avait omis les trois fichiers compilés des corps issus des observations et le manifeste
de la vue Emissary nº 2 dans son checkout partiel. Le workflow les inclut désormais, dans ses chemins déclencheurs et son
extraction. Les permissions et les assertions restent identiques. Une reproduction avec le véritable checkout sparse Git
retrouve l’échec initial, puis valide les 121 modèles et les 139 PNG après correction ; les octets natifs restent inchangés.

## Vérification et limites de portée

Les rapports de continuation sont regroupés dans `production/freeroam-continuation-v252/` ; les cinq planches de conduite
et leur rapport sont dans `production/freeroam-modular-presence-20261208/profiles-v252/`.
Les vérifications de code, de sauvegarde, de chargement, de matrices et de pixels sont distinguées dans ces rapports.

Les contrôles centraux reconstruits comprennent 33 tests réussis dans la première passe et 48 dans la régression de rendu.
La recette de pixels V251 incluse dans la première commande était explicitement non demandée et a été ignorée ; les recettes
navigateur V252 ont leurs propres rapports. Les tests spécialisés Golden et les nouveaux profils sont comptés séparément,
sans recompter les tests SSR déjà présents dans les 48 régressions.

Golden dispose de 14 tests spécialisés réussis et de deux contrôles historiques ciblés du port monté. Ses cinq scénarios
navigateur couvrent 24 compositions de pixels, sans erreur JavaScript ni ressource manquante. Les quatre tests montés
incluent le chargement différé, les erreurs de source ou de dimensions, la reprise, l'annulation des anciens callbacks
et 1 000 poses géométriques. La campagne valide avec un rifle actif et Golden rangée conserve son autre arme.

La Forge passe huit groupes de scénarios : 44 références exactes et leurs dimensions, sélection, annulation, sauvegarde,
équipement, module Hornhead V250 et vues Emissary nº 1/nº 2. Le filtre morphologique revient réellement à la première page
après Feral → Assassin → Feral. La comparaison finale confirme douze cartes montées ; ses variations modestes de mémoire
résidente ne sont pas présentées comme un gain général de RAM. Le parcours à 390 pixels, le clavier et l'accès aux
121 modèles ont leurs rapports distincts.

Les 31 fichiers JavaScript/TypeScript ajoutés ou modifiés passent le dernier contrôle ESLint, et le CSV de couverture
passe sa vérification de génération. Le contrôle GitHub `asset-coverage` du commit publié
`5b91b4175afbd5aa692cce56b65d29bd166c7327` réussit aussi après la correction du workflow.
Le [registre final de vérification](../production/freeroam-continuation-v252/verification.json) réunit les rapports,
les empreintes des sources et les limites ; l'état des exécutions suivantes reste consultable dans la PR.

Un essai TypeScript strict sur quatre modules et leurs imports a atteint la limite de mémoire Node de 512 Mo avant son terme.
Il ne constitue pas un contrôle réussi. Aucun build global, parcours complet de campagne ou résultat de performance générale
n’est revendiqué. Les contrôles ESLint sont ciblés et les fixtures navigateur utilisent les modules de production.

Les illustrations restent dans leur statut de production antérieur. Les vues opposées ou cachées, certaines transitions,
les contours des membres greffés et la silhouette spécifique d’Assassin/Upgrade restent des travaux artistiques distincts.
Assassin/Upgrade conserve son proxy déclaré. Cette continuation ne certifie pas une fidélité visuelle 1:1 de l’ensemble du jeu.
