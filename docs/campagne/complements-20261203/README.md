# Yautja — Compléments de la bible

> Copie documentaire de la PR nº 236 au commit `39f69f705be422c19f47a964c0ef404cf4e2efc8`. Lire le [rapprochement avec le jeu actuel](RAPPROCHEMENT_20261203.md) avant les commandes de maintenance : les cinq outils historiques mentionnés ci-dessous restent accessibles dans cette révision source et ne sont pas installés dans les chemins actifs de ce lot. Les preuves documentaires d’origine conservent leur attribution.

Cette annexe développe la conception et les critères de fin des concepts suivis
dans *La Longue Chasse*. Elle conserve les décisions, noms et identifiants du jeu,
et distingue les références de franchise des inventions de campagne.

**Commencer par le [dossier interactif](DOSSIER.html)**, qui fonctionne hors ligne,
ou par la [bible complète en français](BIBLE_COMPLEMENTS.md).

## Ce qui est livré

| Contenu | Document lisible | Source structurée |
| --- | --- | --- |
| 36 domaines, des menus à la transmission, avec motifs de conception, spécification, raccords et recette | [Bible complète](BIBLE_COMPLEMENTS.md) | [BIBLE_COMPLEMENTS.json](BIBLE_COMPLEMENTS.json) |
| 68 missions et 138 sujets transverses, sans perte des restes historiques | [Registre de couverture](REGISTRE.md) | [REGISTRE.json](REGISTRE.json) |
| 8 graphes de chasse, 142 espaces de conception ; Oseris conserve ses 12 IDs pilotes dans une cible de 48 salles et 8 sous-régions | [Plans et critères](NIVEAUX.md) | [NIVEAUX.json](NIVEAUX.json) |
| 60 contrats Terre rapprochés de leur fiche, dont les cinq issues de Patagonie | [Recettes distinctives](CONTRATS_TERRE.md) | [CONTRATS_TERRE.json](CONTRATS_TERRE.json) |
| 10 scènes majeures, 40 plans et gestes jouables conditionnels | [Scripts](SCENES.md) | [SCENES.json](SCENES.json) |
| 40 briefs SFX/VFX avec déclenchement, arrêt, espace, lecture muette et règle sous vide | [Section Son & VFX du dossier](DOSSIER.html) | [AUDIO_VFX.json](AUDIO_VFX.json) |
| 336 fiches de décors V19 avec leur sprite au catalogue de la PR nº 236 | [Atelier du dossier](DOSSIER.html) | [ASSETS_V19_MANQUANTS.json](ASSETS_V19_MANQUANTS.json) |
| 14 références attribuées et 14 arbitrages de continuité | [Section Lore du dossier](DOSSIER.html) | [SOURCES_LORE.json](SOURCES_LORE.json), [ARBITRAGES.json](ARBITRAGES.json) |

Les autres domaines comprennent combat, IA, monde natal, origines, rangs,
durée, voix, musique, direction artistique, animation, personnalisation,
compagnons, mobilité, vaisseaux, économie, modes, réseau, accessibilité,
localisation, sauvegardes, architecture et performance.

## Révisions et portée

Base `main` inspectée : `843c3e21a7a7f4f7e23facdeff85818a2e623f84`.
Inventaire : `production/INVENTAIRE_BIBLE_20261127.json`, dont le champ de dernière
actualisation indique le 29 novembre. Ses états sont conservés : **67 missions
raccordées et 1 partielle ; 45 transverses raccordés et 93 partiels**.
Un raccord peut encore comporter des restes d’assets, d’écoute ou de parcours.

Le relevé des décors au commit `c17724d0` de la PR compte 542 identifiants sur les
800 prévus. La PR a reçu onze premières paires au commit `d90c2bad48`, puis les 247 suivantes. Les 800 décors V19 sont désormais disponibles. L’onglet **Atelier V19** conserve les briefs d’origine. [Voir les 258 nouveaux sprites par biome](../../art/qa/decors-v19-20261203/README.md).

La [PR #236](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/236)
a été examinée au commit `fcf0fe5f01d14b7f1582e804eb3c823b5a102f16`.
Les dossiers culture yautja et Derniers Regards ainsi que les modules de coop,
Warp, Terre, origines et monde ouvert qui y figurent restent des travaux existants
sur cette branche. Leur présence ne constitue pas une fusion ni une nouvelle
attestation de comportement sur `main`.

Les documents de l’archive initiale sont **des compléments de conception**, pas de nouveaux
PNG, clips, pistes musicales, campagnes natives ou services réseau. Les graphes
décrivent l’accès abstrait avec les clefs obtenues après une action réussie ; ils
ne simulent ni collision, ni délai de marée, ni combat. Les durées sont des cibles
avec budget explicite. Aucun état `validated` du catalogue artistique n’est changé.

## Fidélité aux références

Pour une référence identifiée, confronter version, silhouette, équipement,
comportement et contexte. Pour les créations de campagne, préciser l’usage du
clan et la conséquence jouable. Les 14 arbitrages couvrent notamment les rites,
le vaisseau, le rang Elder, les variantes coopératives, les lignées, la place des
Matriarches, le Warp, les dates du pistolet et les entités de fin de jeu.

La fiche primaire du masque cérémoniel Sideshow n’a pas pu être ouverte ; le
texte reproduit par un revendeur garde ce niveau de provenance. Les biographies
NECA qui motivent le Warp restent à vérifier sur leur édition primaire précise.
Les deux points demeurent visibles dans les sources et ne deviennent pas des
certifications générales du canon.

## Vérifier et maintenir le complément

Depuis la racine du dépôt, avec Node déjà requis par le projet :

```sh
node scripts/audit-bible-complements-20261203.mjs
node --test tests/bible-complements-20261203.test.mjs
node scripts/build-bible-complements-20261203.mjs --check
```

Après modification intentionnelle des JSON, régénérer les six documents dérivés :

```sh
node scripts/build-bible-complements-20261203.mjs
```

Le contrôle vérifie couverture des IDs, conservation des états et des restes,
sources par empreinte, chemins d’intégration, contrats Terre, événements de scène,
budgets de durée et dix seuils d’honneur. Il parcourt les graphes en conservant
les clefs par chemin, vérifie leurs retours et leurs états de terrain, et refuse
la fusion de clefs issues de branches incompatibles.

Si une source évolue, relire le changement avant d’actualiser son empreinte dans
`BIBLE_COMPLEMENTS.json` et les lignes correspondantes de `REGISTRE.json`.
Une nouvelle empreinte n’est pas une preuve de gameplay. Les 336 briefs V19
doivent être rapprochés de la nouvelle projection si des assets sont admis.

Pour écrire un rapport ailleurs sans modifier les documents :

```sh
node scripts/audit-bible-complements-20261203.mjs --report /tmp/yautja-complement-audit.json
```

Le lot documentaire initial ne modifie pas le runtime, les sauvegardes ni les dépendances ; une
compilation du jeu n’est pas une recette de ces documents. Les futures
intégrations suivent le [guide de développement](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/docs/GAMEDEV_AGENT_GUIDE.md)
et leurs essais de jeu, d’art, d’écoute et de matériel propres.

Le contrôle du dossier interactif dispose d’un pilote facultatif,
`scripts/qa-bible-complements-dossier-20261203.py`, avec Playwright Python et
Chromium installés dans l’environnement de QA. Il vérifie les pages du dossier
à 390 et 1 280 pixels, la recherche, les filtres, les 23 états de terrain, les
scripts et l’accès aux briefs. Il ne lance pas le jeu et ne qualifie pas un
téléphone physique.

Le [relevé de vérification de cette livraison](VERIFICATION.json) consigne les
18 tests réussis lors de l’intégration initiale, les 98 contrôles de navigation du dossier et la
portée exacte des validations. Les captures temporaires ont été examinées ;
elles ne sont pas comptées comme des ressources du jeu.
