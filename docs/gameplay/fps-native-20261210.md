# FPS natif et Îles — bilan du 10 décembre 2026

Base : `47e43fe3`, branche `feature/fps-continuation-20261210`. La [bible FPS](../MODE_FPS_YAUTJA.md) décrit les règles, les références et les suites de conception. Ce bilan distingue réalisation technique, comportement observé et revue artistique.

État final : **41/41 contrôles UI réussis, build/types/lint à zéro ; régressions élargies à 273/274 avec un échec historique conservé**. [Qualification agrégée](../../production/fps-20261210/qualification.json), [attestation des sources/assets](../../production/fps-20261210/source-attestation.json), [revue visuelle limitée](../../production/fps-20261210/visual-review.json) et [manifeste des artefacts](../../production/fps-20261210/artifacts.json).

## Résultats du gel courant

| Contrôle | Résultat et preuve |
| --- | --- |
| Régressions, 23 fichiers | **274 cas : 273 réussites, un échec, aucun test ignoré.** [Commande exacte](../../production/fps-20261210/final-regressions-command.txt) et [log](../../production/fps-20261210/final-regressions.log). La suite sort à 1 ; elle n'est pas entièrement verte. |
| Build source | `npm --ignore-scripts run build` : sortie zéro. [Résultat durable](../../production/fps-20261210/source-build-result.json), [log](../../production/fps-20261210/source-build.log), empreintes avant/après identiques (`changedInputs:[]`). |
| Types | `next typegen`, puis `npm run typecheck` : sorties zéro. [Génération](../../production/fps-20261210/final-typegen.log) et [contrôle](../../production/fps-20261210/final-typecheck.log). |
| Lint | Code modifié contrôlé, sortie zéro. [Log final](../../production/fps-20261210/final-lint.log). |
| Navigateur, Îles | **25 contrôles techniques, 14 PNG**. [Rapport courant](../../production/fps-20261210/isles-final/isles-fps.json). |
| Navigateur, campagne native | **8 contrôles techniques, 11 PNG**. [Rapport courant](../../production/fps-20261210/native-campaign-final/native-fps.json). |
| Navigateur, clan natif | **8 contrôles techniques, 11 PNG**. [Rapport courant](../../production/fps-20261210/native-clan-final/native-fps.json). |

Les trois recettes totalisent **41 contrôles techniques et 36 PNG, dont neuf copies sélectionnées**. Leurs rapports conservent le statut brut `PASS_UI_WITNESSES_VISUAL_REVIEW_SEPARATE`, `technicalPass:true`, sans erreur JavaScript/HTTP/asset ni dérive des sources ou assets pendant chaque exécution. L'attestation agrégée ne trouve aucun écart entre les sources/assets observés et le workspace ; les bundles des hôtes restent distincts. Cette réussite n'efface pas l'échec de la suite de régressions et ne certifie pas la fidélité artistique.

Le cas en échec, `tests/expansion-exploration-regions.test.mjs:175`, attend `/volcan requise/i` à la ligne 184 ; le message courant commence par « Passage cryothermique scellé… ». La [reproduction historique](../../production/fps-20261210/known-ice-hint-failure/README.md) et son [dossier de provenance](../../production/fps-20261210/known-ice-hint-failure/provenance.json) conservent le test original, ses helpers et le graphe de douze dépendances identiques à la base `47e43fe3`. Les doubles exécutions utilisent les mêmes bundles ; les 26 empreintes conservées sont vérifiées. Aucune assertion, attente ou chaîne n'est changée pour rendre le bilan vert.

## Réalisation et périmètre joué

La campagne et l'action héroïque de clan utilisant `HuntCanvas` gardent leur simulation, arsenal, ennemis, objectifs et checkpoints. Le choix en pause ajoute FPS mobile et poste d'affût au passage natif X/Y, projeté en perspective **2,5D**. Il n'ajoute pas un troisième axe de déplacement. Clic principal projectile/hybride, swing de mêlée réel et préchargement des images d'armes de secours sont raccordés aux états natifs.

Le couloir authored compatible projette depuis leurs peintres et états natifs : props/sites/neutres, convoi et tenue, couverts/dangers/prises, consoles, pièges/leurres, capteurs, mines et liens réels, scouts et observations temporaires datées, traces/odeurs sous scan, sacs déposés et transport d'extraction. Les volumes complexes non cartographiés restent refusés avec motif et vue classique disponible : eau, primitives/portes spéciales, vaisseaux, montures, boss aériens/nageurs et certains volumes propres aux rencontres.

Cinder (`volcano-bad-blood`) reçoit une exception ciblée après portage de ses quatre dispositifs : module thermique, verrou thermique, retour conditionné par la protection acide et cache/trophée. Positions, ligne de vue, conditions d'interaction et découverte du caveau restent natives. Plateformes, dangers et chaîne utilisent la géométrie existante. Impulsion du sanctuaire, verrou énergétique, duel et purge restent lisibles ; les annonces de rupture du duel ne sont pas cachées dans les commandes repliables. L'exception n'ouvre pas les autres expansions.

Les **Îles** conservent leurs vues isométriques et utilisent une véritable caméra perspective dans leur terrain **3D**, avec marche relative au regard et visée par rayon dans le monde physique. Leurs missions, profils et ressources restent indépendants de la campagne. Vue et zoom ×1/×2/×4 sont transitoires, sans migration de sauvegarde.

Le poste supprime des intentions, sans restaurer une position après la physique. Le poste natif interdit le demi-tour ; une réorientation imposée ou un déplacement réel le libère. Celui des Îles ancre position, yaw et pitch de caméra tout en conservant une visée indépendante bornée. Eau, escalade, transport, changement de lieu, réseau ou mouvement physique incompatible le libèrent.

### Ce que montrent les recettes

- **Îles, 17:49:11–17:50:23 UTC** : vrai `IslesModeV1`, départ natif, `defaultSave`, WebGL2 logiciel SwiftShader. Vues mobile/poste au bureau et en portrait, tirs plasma réels, intersection du sol, déplacement, pause, masque/vision, sortie du poste par esquive, retour isométrique et octets de campagne inchangés. Aucun placement forcé, accélération temporelle, résultat ou récompense injecté ; pas GameClient entier.
- **Campagne, 17:50:38–17:51:11 UTC** : vrai `AmengiCampaignV1`, `HuntCanvas` et sérialiseur sous fixture propriétaire explicitement synthétique. Projectile/coût réels, frame actif des lames, déplacement longitudinal, poste bloquant mouvement et demi-tour, retour mobile/classique et abandon/rapport natif sans succès injecté. Ce parcours n'est pas une mission complète gagnée.
- **Clan, 17:51:27–17:52:13 UTC** : vrai `ClanWarOperationsV115`, chemin d'action héroïque V116, `HuntCanvas` et checkpoint IDB protégé, sous fixture de campagne explicitement synthétique. Actions et changements de vue réels, puis rechargement du checkpoint : position et stock restaurés, vue remise en classique parce qu'elle est transitoire, octets de campagne inchangés. Pas GameClient entier ni service multijoueur.

La libération du poste natif sous impulsion imposée est couverte par les tests moteur, pas arrangée dans le navigateur. Aucun setter de déplacement ni raccourci d'esquive `AltLeft` inventé n'est utilisé. La capture brute `blades-active-canvas.png` est le témoin de frappe active ; les images suivantes peuvent être postérieures au swing.

## Art, arsenal et limites restantes

Le registre conserve **235 modèles produits et 63 kits visuels**. Ils ne représentent pas 235 comportements indépendants ou copies 1:1. L'API du premier plan reçoit un `WeaponId` et son modèle ; elle ne promet pas un viewmodel pour tous les `GearId`. Les accessoires gardent leurs dispositifs dans le monde selon le portage de l'hôte.

Dans les Îles, les sessions explicitement compatibles utilisent les profils et statistiques natifs partagés, magasins, chaleur, déploiement, guidage et sonique 3D raccordés. Sans cette option, le chemin antérieur est conservé. Saignement/poison, drones, boucliers et réseaux ne sont pas tous portés par cette livraison ; les noms du catalogue ne prouvent pas ces comportements.

Trois atlas originaux classique/AVP/Feral fournissent **24 poses statiques** et restent `generated-unvalidated`. Le modèle d'arme et son art partagent la projection. Le HUD commun propose trois styles d'adaptation originale, des glyphes sans traduction canonique et les seules valeurs réellement fournies par l'hôte. Masque retiré : aucun HUD de biomask ; brouillage : alerte seule. Les Îles réservent 120 pixels CSS en haut pour leur interface. Ce ne sont pas des profils filmiques complets ni un scanner physiologique.

La relecture de l'intégrateur sur les vues observées confirme des articulations continues, des montages visibles et un HUD lisible ; le brut de lames montre les pointes au-delà des doigts. Deux limites restent visibles à Cinder : une grande plateforme forme une bande pleine et trois labels « RELEVÉ » se chevauchent dans le lointain. Elles ne sont pas masquées par la réussite technique. Ni toutes les prises et armes, ni l'art 1:1, ni un appareil tactile, une manette physique ou un GPU de joueur ne sont certifiés.

La [bible, §11](../MODE_FPS_YAUTJA.md#11-portfolio-de-scénarios--existant-et-suite-de-conception) distingue les systèmes natifs existants des rencontres encore à écrire : convois, observation, hordes, duel, chasse, passages, mémoire et rituel. Le sélecteur de caméra n'ajoute pas une nouvelle campagne de hordes, une chauffe des lames ou un replay de biomask.

Le build source utilise `--ignore-scripts` : la préparation complète des DLC, de l'audio et des données de biomes du checkout sparse n'a pas été exécutée. Ce bilan n'est donc pas une release complète prête à distribuer.

## Références historiques conservées

- Les [quatre attentes d'utilitaires préexistantes](../../production/fps-20261210/known-legacy-parity/README.md) appartiennent à une autre sélection, conservée à [148/152](../../production/fps-20261210/selected-regressions.log). Les mêmes assertions échouent sur les adaptateurs historique et actuel : une demande de mêlée utilise les lames natives de secours, puis le test attend l'identité de l'utilitaire. Les **364 pas de simulation**, états/événements/entrées, sont identiques ; ce ne sont pas des images rendues. Cette reproduction ne transforme pas les quatre échecs en réussites.
- [Préflight Îles bloqué](../../production/fps-20261210/isles-preflight-01/findings.json) : le statut brut d'interface ne qualifiait pas le rayon/projectile sous le sol. [Îles avant ajustement de poignet](../../production/fps-20261210/isles-pre-wrist-scale-final/isles-fps.json), [campagne avant ajustement/Cinder](../../production/fps-20261210/native-campaign-pre-wrist-scale-Cinder-final/native-fps.json) et [refus clan Cinder](../../production/fps-20261210/native-clan-rejected-unsupported-Cinder/native-fps.json) restent à leurs états observés.
- Les sélections [224 cas](../../production/fps-20261210/regressions-before-native-final-fix.log) et [227 cas](../../production/fps-20261210/regressions-before-Cinder-wrist-final.log), les [contrôles build antérieurs](../../production/fps-20261210/source-build-before-Cinder-wrist-final-result.json) et la [tentative restreinte](../../production/fps-20261210/regressions-sandbox-attempt.log) restent distincts des preuves courantes. Une reconnexion ayant perdu la réponse du premier build est conservée dans son [log propre](../../production/fps-20261210/source-build-reconnect-attempt.log) ; seul le résultat durable établit la sortie du processus.
- L'ancien travail local `9fb6…` n'a pas été publié et n'a pas été retrouvé après réinitialisation. Les PR 312 (`e181d65f`), 319 (`8a535b48`) et 318 (`3b700d2e`) ont été consultées sans être fusionnées dans cette base ; la PR 321 (`aaee37bd`) épingle des versions anciennes. Leurs fonctionnalités et attestations ne sont pas assimilées à cette livraison.

Méthode : [guide gamedev](../GAMEDEV_AGENT_GUIDE.md), [culture yautja](../campagne/culture-yautja/README.md) et [fiche de relecture](../campagne/culture-yautja/RELECTURE_DES_CREATIONS.md). La compilation, les tests, les parcours navigateur et la revue artistique gardent leurs périmètres respectifs.
