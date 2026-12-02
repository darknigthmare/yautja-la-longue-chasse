# PNJ du Homeworld — livraison du 2 décembre 2026

Base main : `e14f1ed5cd44c3436ffad63dea6bc4b9540b0402`, après la PR #238. Code qualifié : `4b09d8605ed9b1b3fd277a75c46afd7d2f893b84`. Les fichiers applicatifs de cette qualification sont conservés dans la livraison ; l’inventaire courant, le suivi et cette note consignent les résultats.

Le lot ajoute 50 présences : 40 hôtes de hall, forge, soins et archives dans les dix villages ; quatre spécialistes aux Citernes et aux Hautes Branches ; six professionnels dans la capitale. Les quatre animaliers existants gardent leur identité et disposent de postes physiques. Les professionnels de la Caldeira et du Refuge sont identifiés comme visiteurs de leurs communautés, distinctes des parvis de la capitale.

Les 444 attributions historiques restent identiques. Les cycles métier de 42 adultes sont corrigés ; les jeunes et les animations natives des acteurs mobiles sont préservés. Quatre trajets régionaux sont dégagés. Le filtre commun des habitants et conversations tient compte des façades V113. Les nouvelles étiquettes régionales sont lisibles sur mobile et les commandes mesurent au moins 44 pixels.

Les blessés du Clan Ship et du vaisseau personnel utilisent des emplacements distincts. Les meubles et leurs collisions sont déplacés ensemble pour dégager les corps ; noms, badge d’alcôve réservée et soignante disposent d’enveloppes séparées. La reprise après soins restaure la présentation habituelle de l’alcôve. Les états de soins, recrutements et sauvegardes restent gérés par leurs propriétaires existants.

## Suivi et vérifications

- [Classeur Excel](../../production/INTEGRATION_PNJ_20261202.xlsx), [CSV](../../production/INTEGRATION_PNJ_20261202.csv) et [JSON](../../production/INTEGRATION_PNJ_20261202.json) : six onglets, 684 lignes de données CSV et 81 entrées QA. Les 50 nouveaux acteurs sont montés et disposent de scénarios réussis à leurs commits consignés ; les quatre anciens postes ont leur preuve propre.
- [Qualification finale](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46879912218) : 315 tests, lint, compilation Next/TypeScript, inventaire officiel avant/après build et réouverture des exports réussis.
- [Sources navigateur immuables](homeworld-npc-browser-sources-v115.json) et [manifeste avec SHA256](../../production/INTEGRATION_PNJ_20261202.browser-inputs.json). La première recette régionale conserve ses 50 réussites et ses trois interruptions d’horloge ; les trois reprises desktop et huit reprises mobiles sont des qualifications partielles explicites. Les échecs historiques restent consignés et les reprises remplacent seulement les mêmes scénarios.
- [Baies médicales](../../production/INTEGRATION_PNJ_20261202.medical.json) : 64 tests ciblés et 68 vérifications navigateur, deux baies avec blessures/extraction préparées par les vrais systèmes, puis six officiers. Les huit captures proviennent d’un hôte de composants natifs Vite.
- L’inventaire courant compte 3 083 fichiers et 837 entrées publiques. Les dix sources de clans et les 37 sources médicales/officiers contrôlées gardent leurs octets de main. Aucune image publique existante n’est modifiée.

Pour régénérer le suivi : exécuter `node scripts/materialize-homeworld-npc-browser-v115.mjs`, puis l’exporteur et le générateur indiqués dans [le protocole de rattachement](../homeworld-npc-browser-evidence-v115.md). Les rapports originaux restent dans leurs commits de preuve ; seul un résumé médical compact est ajouté à la livraison.

## Références et portée

Les 190 dessins V5 sont des options de casting : dix apparences propres aux clans sont liées à leurs halls, 180 restent réservées. Les 640 variantes V84 représentent 32 familles de 20 fichiers. Ces bibliothèques ne constituent pas autant d’habitants à créer. [Raccords et provenance](../homeworld-npc-casting-v115.md).

Les PR #236 (`d99ad533fbd3ba50f5ef8fb1ea84ae3b53a00b51`), #237 et #239 (`cd09db36361ce49b9a325eb11b9a8ad82b5a5a9a`) ont été examinées pour leurs sources et leur contexte. Les personnages des ateliers du PIT et du crossover appartiennent aux scènes de ces branches encore ouvertes. Le [référentiel culturel](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d99ad533fbd3ba50f5ef8fb1ea84ae3b53a00b51/docs/campagne/culture-yautja/README.md) distingue personnages observés, récits sous licence et créations du jeu.

Les nouveaux clans culturels et professionnels sont des créations du projet. Les preuves concernent les checkpoints et sources de développement déclarés ; elles ne certifient ni toute la campagne parcourue, ni la production déployée, ni une revue artistique humaine, ni une fidélité canonique 1:1.
