# Reprise des sources ClanWars V239–V241

Reprise du 5 décembre 2026 pour la galerie `Archives → Sprites`, depuis la
livraison PR254 au commit immuable
`b82968a2bee16dd816a36ef13bf99f0d8d8fe4ab`.

| Lot | Originaux retenus | Images indépendantes extraites | Fiches |
| --- | ---: | ---: | ---: |
| V239 — attaques, canopée et proie | 10 | 31 | 41 |
| V240 — pisteur et chargement | 6 | 20 | 26 |
| V241 — artisans, portage et phare | 11 | 29 | 40 |
| **Total** | **27** | **80** | **107** |

Ces 107 PNG distincts représentent **74 940 229 octets** : 34 849 552 pour les
originaux et 40 090 677 pour les images extraites. Les 27 originaux sont aussi
copiés sous `public/game/clan-war/v*/sources/` pour leur consultation : ces copies
publiques ne sont pas de nouvelles images. Les 80 extraits comprennent 56 poses
d’unités, huit poses d’une proie originale et seize états d’objets.

Le catalogue est `app/game/data/rtsV239V241SourceRecovery20261205.json`. Il
présente trois packs distincts, conserve les liens de chaque image extraite vers
son original, et garde toutes les entrées comme sources fixes de consultation.
Le moteur RTS, les règles de mission, les cadences, les collisions et les
sauvegardes de PR254 ne sont pas importés par ce lot.

## Sélection courante

Les listes `sources` et `frames` des trois audits producteurs définissent la
sélection. Les trois essais V240 écartés ne sont ni copiés ni exposés :

- `u01-walk-left-original.png` : prise incorrecte, remplacée par la version
  `u01-walk-left-low-ready-original.png`.
- `u01-attack-left-original.png` : prise incorrecte, remplacée par la version
  `u01-attack-left-corrected-original.png`.
- `cargo-winch-original.png` : halo en damier, remplacé par la version
  `cargo-winch-clean-original.png`.

Le reçu `manifest.json` conserve leur identité Git, leur raison d’exclusion et
leur lien au commit source. Les refus sans image du producteur restent dans son
audit ; ils ne deviennent pas des fichiers récupérés.

Quatre références U01 V240 contenaient un chemin absolu de la machine de
production. Les liens de consultation utilisent désormais leur chemin relatif
réel dans le dépôt. Les 19 chemins de référence distincts sont résolus dans
l’arbre Git du commit source et enregistrés sous `referenceGitTree` ; les audits
producteurs bruts restent inchangés. Le lien du profil corrigé vers l’essai gauche
écarté reste une provenance explicitement signalée, sans remettre cet essai dans
la sélection.

## Preuves

`manifest.json` décrit chaque copie, son SHA256, son blob Git et l’enregistrement
producteur correspondant. Les 22 documents sous `producer/` sont des copies
exactes des audits, configurations, prompts, manifestes de données et notices
du producteur. Leurs chemins et résultats décrivent **PR254 à cette date** ; ils
ne constituent pas des résultats de test sur la branche de récupération.

`verification.json` décrit les nouveaux contrôles de cette reprise :

- 156 chemins copiés, identiques aux blobs du commit source ;
- dimensions et décodage RGBA de chacun des 107 PNG ;
- présence de pixels transparents et d’une silhouette visible pour chaque PNG ;
- les 80 rectangles RGBA extraits sont comparés à leurs originaux publiés,
  sans aucune différence ;
- les rectangles, pivots, références et identités du producteur sont conservés.

La plateforme de canopée V239 et son original atteignent un alpha natif maximal
de **254/255**. Ce détail est conservé sans normalisation ; tous les autres PNG
sélectionnés atteignent 255. Les faibles franges natives restent également
intactes.

Les 27 originaux ont été inspectés en trois planches de consultation sur fond
sombre : silhouettes entières, sens gauche/droite, poses différenciées, états des
objets et absence des trois essais écartés. Cette inspection par l’agent ne
remplace pas une validation artistique humaine, un parcours navigateur ni une
certification canonique 1:1.

Les champs `humanArtValidated:false`, `canonCertified:false`,
`animationReady:false` et `rigReady:false` restent explicites. La faune est une
création originale sans espèce canonique identifiée. U01 conserve sa limite de
transition entre les prises de marche gauche et droite. Les porteurs U19 gardent
leurs objets de mission indépendants ; une pose de portage ne contient pas une
caisse supplémentaire.

## Reproduction

Depuis la racine du dépôt, avec les objets du commit source accessibles :

```bash
python3 scripts/recover-rts-v239-v241-sources-20261205.py
node --experimental-strip-types --test tests/rts-v239-v241-source-recovery-20261205.test.mjs
```

L’option `--source-repository /chemin/du/depot` utilise un autre checkout en
lecture seule. Tous les octets sont lus par `git show` au commit fixé ; son arbre
de travail n’est pas utilisé. Le script ne recadre ni ne retouche aucun PNG.
