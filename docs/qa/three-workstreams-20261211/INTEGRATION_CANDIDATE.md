# Trois chantiers — composition candidate du 11 décembre 2026

Cette note décrit la source préparée pour la [PR #328](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/328). Elle ne constitue pas une annonce de fusion dans `main`, de déploiement, de réussite globale de CI ou d’homologation artistique.

## Périmètre de la composition

Les quatorze PR initiales et la PR329 apparue pendant l’intégration sont réunies aux révisions ci-dessous. La composition est figée sur ces sources ; une branche qui avance ensuite reste ouverte pour une reprise distincte. Aucune branche source n’est écrasée.

| PR | Tête source retenue | Domaine |
| --- | --- | --- |
| 312 | d3555d1ccb81f62170ff89967845527291d1f248 | PHG, vocalisations, Crossbolt et pigments |
| 314 | 3727c5731766a7e4d6f0da9663222e33427b782d | Réserve, faune native, capture et largage |
| 315 | 6ca7b965a291f98d40f6da19bf171826146d69cb | Parcours de vie, recherche et succession |
| 316 | 9d8b524bc7e74682ea45710a1e81bbe2c05de7cd | Biomasks, essais sans équipement et couverture |
| 317 | 73bec51f16140f36da23068f2cdbf814f1f8ecc5 | Anatomies, trophées et reprise après dépôt |
| 318 | f69c3aee22d9f8ff9bc044614dd1a27c61b278ff | Personnages modulaires et atelier |
| 319 | 37ffd25699eb3b4a29ef3971822e6f19f207a86b | Cycle physique du biomask |
| 320 | aea581fc79bb133bfd3d8211d6e12f403f2fb40e | Navigation développeur |
| 321 | 821a91f9801583955348a1dfeef1d238adf35dc6 | Bible et huit lots natifs |
| 322 | 52666602d9a6139014d5520b20b65cabb2af5944 | Planètes, régions, faune, camps persistants et preuves de la source |
| 323 | 304340431fb143bdad4a5c0a8c1d98c317162744 | Vues FPS et arsenal |
| 324 | d514a787a59d9e2fe675c3c96bde33af6d29d9b2 | Grandes réserves, anatomies et établi |
| 326 | 8782a9898e3e9e8f8746c972a44dd0ea3d005c02 | Dépôt physique du Flaying Tool |
| 327 | 67a26f2a5497ce3f5a810d02876358d5f003a810 | Montage et occlusion du Clan Leader |
| 329 | 5660c429a5a6b46d7b8f767a2421b8f85d2b2757 | Skinner modulaire, peaux corrigées, lame courbe et réseau électrique terrestre |

La PR322 a ensuite avancé à `4af4561b92bf58177a09e0caaf87be5f4a162351` avec une réserve régionale Medicomp et une migration du fret. Cette nouvelle tranche ne fait pas partie du présent snapshot ; sa branche reste conservée et ne doit pas être fermée sur la seule base de l’intégration de `52666602`.

## Corrections de la composition

La clinique conserve ses conditions de présence physique, ses transactions propriétaires et ses soins essentiels gratuits. Les jambes reconstruites et les membres absents restent cohérents entre inspection, chasse, traversée et les hosts du monde natal. Les scènes terrestres reçoivent le dossier clinique existant ; elles n’inventent pas de nouveau traumatisme sans reçu durable.

Les têtes issues d’un atlas sont recadrées une seule fois avant les pigments et l’animation faciale. Les cinq configurations 329 conservent leurs propres cellules dans les compositeurs. Les masques au sol et l’atelier mesurent la cellule choisie ; un voisin de la même planche ne peut agrandir leur collision. Le mode gore réduit remplace les couleurs explicites d’un masque déposé par le matériau neutre déjà utilisé dans le jeu, en conservant uniquement l’alpha de ce même objet, son identité et sa physique.

Le résultat d’une mission terrestre reste disponible jusqu’à l’acquittement du registre. Un refus d’écriture conserve le point de reprise et permet une nouvelle tentative. Le registre valide le lot exact de commandes, son propriétaire et sa coque. Un compteur monotone et un historique borné évitent qu’un reçu ancien ou rejoué accorde une seconde inscription. L’échec d’effacement après l’écriture ne rejoue pas le paiement. Une migration additive conserve les anciennes reprises neutres compatibles.

Les différentes branches de `HuntCanvas` conservent les fonctions communes de rendu, les contraintes de biomask, la clinique, le mode FPS, les contacts planétaires, les captures et la pause de dépôt. La nouvelle présentation Skinner ne crée ni spécimen ni récompense supplémentaire. Les contrats d’arsenal distinguent les 236 modèles de la source principale et les 6 modèles du lot329 ; les 268 images déclarées sont contrôlées. La tenue de Skinner assemble plusieurs peaux de rats ; elle reste une configuration de son identité existante. Le FPS conserve 63 kits actuellement utilisés parmi 64 kits catalogués : l’ancien kit War Club reste archivé tandis que sa vue V280 est utilisée.

Les couleurs sont réellement remesurées sur les sources nécessaires : **936 palettes, 4 065 échantillons, 89 configurations modulaires, 2 646 entrées de pièces et 242 modèles techniques d’arsenal**. Les 170 fenêtres ajoutées sont toutes distinguées. Les résultats antérieurs et 156 preuves privées sont conservés avec le programme historique publié exact. Ces nombres ne sont ni des espèces, ni des personnages canoniques supplémentaires, ni une validation 1:1. L’aperçu manquant du montage court City NECA a été reconstruit par le générateur officiel : 259 aperçus natifs, sans changement des 258 images antérieures ni des PNG sources.

## Preuves et limites

Les 96 contrôles préalables communs de la composition précédente ont été exécutés ensemble avec succès. Les 36 tests de transaction terrestre incluent le writer réel, le refus, la reprise, la concurrence et la migration. Les corrections atlas, clinique et masque au sol ont 19 tests ciblés verts ; les montages Clan Leader et la scène Skinner ont 20 tests verts. Ces reçus gardent leur portée historique et les suites se recouvrent : aucun total global ne les additionne.

Sur la reprise courante, **48 tests FPS et couleurs passent ensemble sans omission**. Les **52 assertions de chasse, de vie et de chronologie** passent dans les exécutions consignées par suite ; les essais combinés interrompus restent identifiés dans les journaux. Les hôtes de test utilisent les vrais états FPS et le writer planétaire partagé. Le sélecteur Isles vise désormais uniquement le Canvas interactif ; quatre contrôles du DOM rendu et du focus Chromium passent, sans prétendre qualifier une session multiclient entière.

Les **22 tests ciblés bras/jambes** passent sur la source `4be75aef64`. La meilleure tentative navigateur des jambes atteint 11 observations sur 19 et trois captures sur quatre, puis Chromium est arrêté par le système. Les trois captures partielles ont été inspectées ; elles ne constituent pas une qualification complète. Le trajet natif blessure du bras → retour → soins a été arrêté pendant la compilation, avant ouverture du navigateur. Les recettes restent intégrales et devront réussir dans la CI du candidat publié.

Le contrôle TypeScript global local a été interrompu par le système, sans verdict. La CI du commit publié doit fournir ce contrôle, le vrai build et les recettes navigateur. Le nouveau job Skinner exige 76 tests sans omission, 9 observations et 7 captures réelles. Sa préparation locale produit **zéro capture** : aucune preuve visuelle n’est revendiquée avant son exécution.

L’admission précédente de l’inventaire runtime reste intacte. Les neuf fichiers conflictuels apportés par la qualification planétaire sont archivés avec leurs identités Git dans `incoming-pr322-52666602/` : ils attestent cette source, pas toute la consolidation. La nouvelle admission doit provenir du producteur officiel, de son artefact CI exact et d’une revue indépendante. Les anciens reçus, captures, classeurs et publications V112/R7/V113 conservent leur portée historique.

La fidélité artistique 1:1 reste ouverte : les surfaces cachées et certains visages ont été reconstruits ; les images sont `generated-unvalidated` et les montages `working-placement`. Le lot329 représente quatre identités et cinq configurations, dont deux tenues du même Skinner. Les 170 entrées modulaires ne sont pas 170 images indépendantes. Les yeux cliniques n’ont pas encore de représentation dédiée ; aucun nouveau déclencheur natif de perte de jambe n’est livré. Le checkpoint terrestre en cours reste local à son sidecar et n’est pas encore inclus dans l’archive complète exportée. La fixture clinique ne prouve pas un trajet terrestre complet.

## Audit et fichiers de suivi

- [Audit et dix priorités](audit/AUDIT_3_CHANTIERS_20261211.md)
- [Classeur de suivi](audit/ADDENDUM_AUDIT_YAUTJA_20261211.xlsx)
- [Addendum de la composition précédente](audit/ADDENDUM_INTEGRATION.md)
- [Addendum329](audit/ADDENDUM_PR329_20261211.md)
- [Réconciliation V180/V264](audit/V180_V264_RECONCILIATION.md)
- [Transaction terrestre](earth-transaction/EARTH_TRANSACTION_V1.md)
- [Reçu du recalcul des couleurs](colors/PR329_COLOR_VERIFICATION.json)
- [Delta sémantique des couleurs](colors/PR329_COLOR_SEMANTIC_DELTA.json)
- [Reprise des sources et aperçu City](source-reprise-20261211/source-continuation.json)
- [Couleurs et FPS de la reprise](source-reprise-20261211/COLOR_FPS_VERIFICATION.json)
- [Vérification des fixtures de campagne](fixture-reprise-20261211/verification-summary.json)
- [Limites de la recette clinique locale](clinical-reprise-20261211/CLINICAL_REPRISE_2026-12-11.json)

La règle de coût social de la pose volontaire est une convention locale du projet, pas une interdiction universelle présentée comme canon. Réparation nécessaire gratuite ; pose élective avec consentement, 40 marques pour un bras ou une jambe, 30 pour un œil ; −4 d’estime traditionaliste locale une fois par emplacement, sauf profil Bad Blood. Aucun déclassement automatique du rang ou de l’honneur global n’en découle.
