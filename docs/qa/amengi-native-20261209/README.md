# Amengi — qualification de l’intégration native

**État du lot au 9 décembre 2026 : les cinq contrôles d’accès/sauvegarde/mobile et les deux parcours complets P01/A01 passent.** Ces sept cas utilisent les véritables composants `AmengiCampaignV1`, `HomeworldHub`, `HuntCanvas` et le sérialiseur. Leur propriétaire de campagne est une fixture réduite : la recette ne monte pas l’intégralité de `GameClient` et ne démontre pas vingt parcours complets.

## Identité des sources et de la recette

- Candidat local : `aa790de4c252fe53aacf5f54cccb7c46f82c2648`.
- Candidat API : `e571faef19b5c16f725c1b0cf82558fcad90b9ac`.
- Arbre identique : `ccfa7db6f5d682bbf9592b3040991386be20d809`.
- [Qualification isolée réussie](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48317429179).
- Chromium **153.0.8010.12**, installé par le vérificateur verrouillé ; `useSharedMemory: false`.
- Seize empreintes SHA-256 sont vérifiées avant et après chaque recette, puis comparées au rapport généré et aux fichiers du lot. Chaque groupe conserve son `source.json`, son `report.json` et ses captures.

Le workflow de qualification possède uniquement `contents: read`, utilise un checkout sans credentials persistants et exécute les trois groupes sur des machines distinctes. Il ne pousse aucun fichier ni aucune branche. La publication du lot et ses vérifications finales restent des opérations séparées.

## Résultats navigateur

| Cas | Résultat et portée |
| --- | --- |
| Ancienne campagne | P01 ouvert ; P02 et mémoire fermés, sans journal préexistant. |
| Seuil physique du Désert de Verre | Entrée réelle dans le journal puis retour à la même position natale. |
| Départ, déplacement, abandon et stockage | Départ conservé avant la chasse ; déplacement au clavier ; refus d’écriture et réessai ; même départ engagé après rechargement. |
| Mémoire et présent | Kit isolé, camouflage et vision équipée refusés ; profil, apparence, équipement, inventaire et autres champs du présent conservés après abandon. La fixture prépare les sept prérequis présents. |
| Mobile, largeur 390 px | Journal sans débordement horizontal et commandes accessibles. |
| **P01 complet** | **6/6 objectifs avec extraction par vaisseau**, 4 adversaires vaincus, 3 observations, 111 secondes de simulation ; rapport conservé et P02 ouvert. |
| **A01 complet** | **6/6 objectifs avec sortie mémoire au sol**, 3 adversaires vaincus, 2 observations, 83 secondes de simulation ; rapport conservé et A02 ouvert. |

Les trois rapports ne contiennent **aucune erreur JavaScript, ressource manquante ou fermeture de cible navigateur recensée**. Les durées ci-dessus proviennent de la simulation, et non du temps réel des jobs ou d’une durée estimée de jeu humain.

Les pilotes lisent les observations publiques puis commandent réellement déplacements, escalades, observations, interactions, mêlée et extraction. Ils n’injectent ni position, ni vie, ni dégâts, ni objectif accompli, ni horloge. Les reçus terminaux proviennent du résultat de la simulation. Les assertions vérifient leur conservation, toutes les étapes requises et l’ouverture de la mission suivante.

Les sept missions présentes nécessaires à l’ouverture du souvenir sont préparées par la fixture mémoire. Cette préparation ne démontre pas une traversée au clavier de P01 à P07. **Seuls P01 et A01 ont ici une qualification de parcours navigateur complet ; les dix-huit autres adaptations n’ont pas cette preuve.**

Reçus constatés : `amengi:AME-P-M01:1` et `amengi:AME-A-M01:8`. Les observations intermédiaires, positions et valeurs de vie sont disponibles dans les rapports.

| Groupe | Rapport | SHA-256 |
| --- | --- | --- |
| smoke | [final-smoke/report.json](final-smoke/report.json) | `23a8e5aee48f6a744d0f8be255c92472fd70ea8c90a0933db3442549c3b8e02a` |
| P01 | [final-p01/report.json](final-p01/report.json) | `63e00669f71fdbcb9fc03825876578e3480099a1ba8cf1aaef127191ca284f36` |
| A01 | [final-a01/report.json](final-a01/report.json) | `02669834bb4975395df9743c2873741ae6a7f81ad07aba9db5a17818040f452b` |

## Tests et autres vérifications

Les suites ciblées totalisent **146 tests distincts** : 43 moteur Amengi, 42 niveaux personnalisés, 33 progression/sauvegarde/kit, 9 chasse active, 11 support/services et 8 callbacks Amengi réels de `GameClient`. Les callbacks sont extraits du code de production et exécutés avec des fixtures de stockage et de navigation. Certaines fixtures moteur préparent des états ; leur réussite n’est pas présentée comme une partie complète.

Le contrôle TypeScript local ciblé ne rapporte aucun diagnostic sur les fichiers Amengi et les fichiers d’intégration examinés ; `HuntCanvas` a été revérifié après les derniers correctifs. Le lint du pilote final passe. Les tentatives de lint local de certains gros composants ont été interrompues par les ressources ; aucun succès global local n’est revendiqué. La CI de la branche publiée conserve ses contrôles Badlands et ajoute les suites Amengi et les deux parcours sur des machines séparées.

Les onze PNG supplémentaires conservent leurs octets de génération. Leurs WebP, dimensions, alpha et pivots sont contrôlés, et les vingt masters déjà publiés sont inchangés. Une revue automatisée des images ne constitue pas une approbation artistique humaine ou une certification 1:1.

Le précédent candidat avait déjà réussi les cinq contrôles et P01 ; A01 avait échoué dans une boucle du pilote autour d’un couvert. La correction est limitée à `fight()` dans la recette : dégagement borné, sélection des menaces actives exposées, observations actualisées avant la frappe. Les quinze autres sources observées sont inchangées. Le présent run conserve les mêmes conditions d’objectifs, d’extraction et de rapport, puis réexécute les trois groupes. Les essais locaux interrompus et les précédents échecs ne sont pas comptés parmi ces réussites.

## Revue des fichiers distribués

Le [reçu de revue des livrables](artifact-review.json) identifie les octets examinés : guide HTML, Bible PDF de **37 pages** et ZIP principal de **88 entrées**. Les contrôles statiques vérifient les vingt PNG maîtres, les onze WebP supplémentaires, les images embarquées, les liens locaux et les 128 objectifs. Les 433 assertions de cette revue concernent les fichiers distribués ; elles ne s’ajoutent pas aux 146 tests du jeu.

Les 37 pages ont été examinées en planches et douze pages clés en rendu de 144 dpi, dont les cinq pages de l’atlas. Aucun défaut bloquant de mise en page observé. La revue conserve ses limites : elle n’équivaut ni à une relecture ligne par ligne de toutes les pages ni à une approbation artistique humaine. Les chemins temporaires consignés dans le reçu décrivent l’environnement de cette revue ; le PDF distribué est identifié par son SHA-256.

## Portée de la livraison

Le document [Intégration native V2](../../campagne/amengi/INTEGRATION_NATIVE_V2.md) décrit les vingt adaptations, leurs objectifs physiques et leurs limites : reprise à l’insertion, escorte à pied de P04, assemblage Alpha déjà équipé en A10, récompenses non distribuées, dialogues/cinématiques/foules et cycles d’animation complets encore prévus. La [Bible](../../campagne/amengi/BIBLE_AMENGI.md) conserve les spécifications de ces séquences.

## Reproduction

```sh
QA_AMENGI_GROUP=smoke node scripts/qa-amengi-native-v1.mjs
QA_AMENGI_GROUP=route QA_AMENGI_ONLY="P01 real" node scripts/qa-amengi-native-v1.mjs
QA_AMENGI_GROUP=route QA_AMENGI_ONLY="A01 real" node scripts/qa-amengi-native-v1.mjs
```

`AMENGI_NATIVE_QA_OUTPUT` permet de séparer les dossiers de résultats. La recette utilise le navigateur de `playwright-core` déjà verrouillé dans le projet ; `QA_CHROMIUM` peut fournir un chemin explicite. Une commande lancée n’est comptée comme réussie qu’après inspection de son rapport et de son code de sortie.
