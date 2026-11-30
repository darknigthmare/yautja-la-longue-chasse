# PHG V180 — images candidates produites, non validées

**30 novembre 2026 · Yautja — La Longue Chasse / The PIT**

Ce lot fait suite aux **106 prompts PHG** et **8 fiches NECA** de la [bibliothèque V179](../phg-v179/README.md). Il contient des **images 2D originales générées** pour préparer la production, **pas des sprites issus directement de Predator: Hunting Grounds ni des reproductions 1:1 certifiées**.

## Livraison vérifiée

| Type | Fichiers PNG | Description |
| --- | ---: | --- |
| Turnarounds provisoires | 20 | Scout masculin, Scout féminin, Berserker féminin, Jotun et Feral × face, gauche, dos, droite |
| Scout masculin additionnel | 2 | Un original haute résolution transparent (1190 × 1322), plus sa réduction d'aperçu sur canevas 256 × 384 |
| Éléments détachés | 18 | Gauntlets (2), Medicomps (2), wristblades (2), plastrons (2), épaulières (2), pagnes (2), jambières (2), dreadlocks (2), backpacks (2) |
| **Total** | **40** | PNG séparés, alpha vérifié, état `draft` |

Les 20 vues 256×384 et les 18 accessoires ont été **découpés d'une planche d'étude générée**, d'où les contours encore approximatifs et la faible définition source : la mise à l'échelle ne crée pas les détails manquants. Les vues de dos sont des images candidates, pas de vraies vérifications 1:1 de PHG. Les 18 accessoires ne sont pas encore attachés à des bones.

**Tests techniques exécutés localement :** 40/40 PNG RGBA présents, alpha non vide et transparent, cohérence des SHA-256 du manifeste ; ZIP valide avec 45 entrées (40 PNG + README, manifeste, QA, planche et aperçu). **Test artistique / rendu Canvas / fidélité 1:1 : non validé.**

## Fichiers GitHub : archive en onze segments

Le paquet de **6 040 784 octets** est conservé sur la branche de la [PR #232](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/232) sous `art-source/phg-v180/archive/` :

`YAUTJA_PHG_V180_SPRITES_DRAFT.zip.part01` à `YAUTJA_PHG_V180_SPRITES_DRAFT.zip.part11`.

Chaque segment est un blob Git binaire, conservé indépendamment ; les dix premiers font **589 824 octets**, le dernier **142 544 octets**. Le ZIP reconstruit est contrôlé par :

```bash
node scripts/restore-phg-v180-candidates.mjs --check
node scripts/restore-phg-v180-candidates.mjs --restore
```

La restauration écrit seulement dans `work-local/phg-v180/` (et refuse l'écrasement accidentel). **Aucun script ne copie ces candidats vers `public/game`, ne les marque `validated` ou ne modifie le gameplay.**

- **SHA-256 archive :** `4cb9ae024ebc011661d27301524f217cbee4195b116eccf785cd777fbbb6a459`.
- **Copie complète dans Google Drive :** [YAUTJA_PHG_V180_SPRITES_DRAFT.zip](https://drive.google.com/file/d/1KZDqnG9_GiDY951UtFaCsNkLrw75uPk7/view?usp=drivesdk).
- **Dossier Drive :** [V180 — Sprites PHG — Brouillons](https://drive.google.com/drive/folders/1VPgElKfaGxeMn5GqsgdEKhJoT2oGYLpr).

## Écarts par personnage

| Référence de base | Images réalisées | Manquants pour une admission 1:1 |
| --- | --- | --- |
| Scout masculin | 4 angles issus de planche + 1 original 3/4 HQ | Refaire ses quatre poses HQ authentiques, tête nue, biomask, os séparés, animation |
| Scout féminin | 4 angles issus de planche | Refabrication HQ par angle, morphologie PHG féminine comparée, accessoires séparés |
| Berserker féminin | 4 angles issus de planche | Proportions massives propres, nouvelles pièces d'armure, poses de combat complètes |
| Jotun | 4 angles issus de planche | Refaire la **main cybernétique attestée**, Shock Gauntlet / manivelles / onde ultrasonique séparés |
| Feral | 4 angles issus de planche | Tête et masque osseux propres, Crossbolt Gun + projectile, bouclier de bras gauche ouvert/fermé, Feral Spear |
| Backpacks / jougs | 2 concepts isolés | Source PHG précise, vraie vue arrière, câbles, pivots et raccord au plasmacaster |

### Pipeline de remplacement requis

1. Fournir/capturer vues officielles complètes par personnage, mêmes costumes et lumière comparable. Distinguer captures PHG, images de films, figurines et hypothèses.
2. Générer chaque vraie vue **en haute définition séparée**, puis recouper les calques organiques, biomask, dreadlocks, protections G/D, pagne avant/arrière, gauntlet/medicomp/lames, prothèse, backpack, câbles, bras et canon.
3. Enregistrer pivots et bone IDs selon `hunterRig.ts` ; garder les données `save.ts` rétrocompatibles et ne pas remapper une classe PHG en espèce biologique.
4. Créer idle, marche, course, saut, réception, coups, réaction aux impacts, ouverture gauntlet, retrait/pose mask, medicomp, extension wristblades, armes propres. Un sprite/frame par PNG transparent.
5. QA manuelle : silhouettes comparées aux références, alpha, coins, asymétries face/profil/dos, collisions, animation, compositions Forge/Homeworld/HuntCanvas/The PIT. Puis seulement promotion du statut graphique.

## Sources officielles à confronter

- [Classes Hunter/Scout/Berserker](https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/)
- [Jotun et sa main cybernétique/son Shock Gauntlet](https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412)
- [Feral, Crossbolt Gun, bouclier gauche, Feral Spear](https://forum.predator.illfonic.com/t/patch-notes-3-0-0/33939)

> Les aperçus fournis sont **des candidats de développement**. Le nom « V180 » suit le projet, pas une release officielle PHG.
