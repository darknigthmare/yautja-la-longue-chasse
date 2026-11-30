# V184 — audit de manques *confirmés* dans Predator: Hunting Grounds

**État :** 30 novembre 2026, branche `feature/yautja-customization-v180-20261129`, PR #231.  
**Complète :** [V180 anatomie](customisation-yautja-v180-bible.md), [V181 registre PHG/film/figurine](customisation-yautja-v181-references.md), [V182 accessoires](customisation-yautja-v182-manufacturer-references.md), [V183 assemblages](customisation-yautja-v183-official-assemblies.md).

## Pourquoi cette passe diffère

Au lieu de produire des variantes imaginées, cette passe vérifie explicitement que chaque nouveau nom vient **d'un communiqué ou d'une note de mise à jour IllFonic**, puis le compare à l'archive de personnalisation actuelle.

L'audit du CSV V183 (350 lignes) confirme **douze lacunes nommées** qui n'apparaissaient pas encore comme pièces indépendantes :

| Source primaire | Manquants | Classement correct |
| --- | --- | --- |
| [IllFonic — Three New Predator Masks Available, 18/11/2020](https://forum.predator.illfonic.com/t/three-new-predator-masks-available/16768) | **Abyss, Cyclone, Vapor** | 3 biomasks COSMÉTIQUES, sans nouvelle caste ni personnage |
| [IllFonic — Three New Trophies and Saber Mask, 15/09/2021](https://forum.predator.illfonic.com/t/three-new-trophies-and-saber-mask-now-available/23906) | **Prehistoric Mace, Prehistoric Knife, Alien Hunter’s Trophy** | 3 trophées d'ornement du chasseur, **pas** armes de combat ajoutées par ce choix |
| [IllFonic — Patch Notes 3.00 (2024), Feral Predator](https://predator.illfonic.com/news/patch-notes-3-00/) | Crossbolt Gun, Crossbolt Arrow, bouclier **replié**, bouclier **déployé**, fixation du bouclier **bras gauche**, Feral Spear | 6 fiches documentaires : arme, projectile autonome, bouclier à états, support sur membre, lance asymétrique |

**Résultat cumulé V180–V184** : 350 + 12 = **362 fiches**, **34 emplacements**, **54 URL sources**, comprenant **21 modules graphiques locaux existants**, **15 études de matière déjà installées**, **13 simulations de teintes**, et **313 références dont la forme exacte n'a toujours pas son sprite 1:1**. Attention : une fiche d'animation (bouclier replié/déployé) n'est pas un nouveau Yautja ni nécessairement un modèle 3D supplémentaire.

Par média : 170 références de jeux, 161 de figurines, 31 de films. Les douze nouvelles fiches sont des références **du jeu sous licence Hunting Grounds** (`licensed-game`), pas la preuve d'une scène ou d'un accessoire identique dans le long métrage *Prey* (2022).

## Identité biologique et règles du lore

1. Un **biomask** (*Abyss*, *Cyclone*, *Vapor*) est un **objet personnalisable** et n'établit pas une sous-espèce, un nom de chasseur ni un rang. Ne pas attribuer ses couleurs par extrapolation à un personnage film ; plusieurs masques de PHG sont utilisables sur divers classes du jeu.
2. Les trois trophées appartiennent à la **collection de trophées PHG**. Un trophée cosmétique nommé « Prehistoric Knife » n'équipe pas une arme de mêlée, et « Alien Hunter’s Trophy » ne signifie pas automatiquement qu'une créature identifiable est confirmée canonique dans le monde du film.
3. **Feral / Prey** : le patch PHG 3.00 présente un **Crossbolt Gun** tirant des *Crossbolt Arrows guidées*. En jeu 2D, une munition doit posséder son **propre sprite**, indépendamment de l'arme, des impacts, des ancrages, de la traînée et du système de poursuite. Cette passe **ne livre pas** son comportement de projectile.
4. Le **Shield** PHG est explicitement porté au **bras gauche**. Deux états du *même bouclier* sont recensés : replié/déployé. Il résiste aux attaques mais peut surcharger l'énergie du Predator dans Hunting Grounds. La customisation sauvegarde l'état documentaire, **sans inventer un gameplay d'invulnérabilité ou de surcharge non implémenté**. Ne pas créer un support droit symétrique sans référence.
5. La **Feral Spear** est un Combistick **asymétrique**, arrière contondant et avant barbelé. Le calque de la pointe frontale et la forme arrière doivent rester discernables à l'écran. Ne pas recycler le combistick « classique » avec une simple palette et l'appeler fidèle 1:1.
6. La description officielle du **Bionic Predator** IllFonic précise que l'essentiel de la biotechnologie Yautja n'est pas invasive et que les prothèses concernent surtout les survivants de blessures graves. Les prothèses génériques V180 demeurent des **créations originales lore-friendly** ; la version Bionic n'est pas une affirmation que tout chasseur peut recevoir arbitrairement toute augmentation sans histoire de blessure. Source : [IllFonic — Hunting Grounds, section Bionic](https://predator.illfonic.com/).
7. Les éléments **NECA/Kenner, Dark Horse, crossovers** précédemment enregistrés conservent leur catégorie propre. Aucune capacité DC, cosmétique de figurine ou scène supprimée n'est transposée automatiquement au canon de film.

## Intégration technique réelle

- `app/game/hunterOfficialAdditionsV184.ts` : **12 IDs stables**, trois URL primaires et `licensed-game`, tous marqués `reference-a-illustrer`.
- `app/game/types.ts` : **34e emplacement** `projectile` indépendant de `arme`, `gadget` et `dos`. Les vraies munitions n'ont **pas** de point d'ancrage sur le dos dans le schéma.
- `app/game/hunterOfficialVariantsV181.ts` et `HunterOfficialVariantArchiveV181.tsx` : les 12 fiches apparaissent dans le moteur et dans le filtre « Manquants confirmés V184 », avec provenance et classification sous licence.
- `app/game/hunterOfficialAssembliesV184.ts` : **deux configurations documentaires Feral PHG** de 5 fiches chacune, bouclier replié **OU** déployé, équipables en **une seule écriture d'apparence**, sans modifier les armes réelles.
- `app/game/hunterOfficialAssembliesV183.ts` et `HunterOfficialAssemblyPickerV183.tsx` : accueillent ces deux ensembles en plus des 14 précédents ; compteur total d'ensembles **16**.
- `docs/customisation-yautja-v184-confirmed-gaps.csv` : inventaire delta sourcé. Le [registre consolidé](customisation-yautja-v181-source-inventory.csv) atteint 362 fiches sans doublons.
- `tests/hunter-official-additions-v184.test.mjs` : classe de source, exclusivité des deux boucliers, absence de fake trophy gameplay, séparation projectile/arme, cohérence du registre.

## Contrat des vrais sprites V184 à produire

| Objet | Ressources 2D requises | Critère artistique |
| --- | --- | --- |
| Biomasks Abyss / Cyclone / Vapor | 3 coques **distinctes** en face, profil et vue arrière si pertinente, alpha + pivots et état porté/retiré | proportions du patch IllFonic, sans confondre la forme avec celle d'une coque V62 réutilisée |
| Trois trophées PHG | 3 accessoires portés avec silhouette indépendante, état de fixation, dimensions, transparence et perspective | vérifier chaque vignette/objet de l'annonce officielle ; pas de gameplay d'arme |
| Crossbolt Gun | arme isolée + main de pose + points de tir/orientation | comparer source PHG et référentiel du film sans mélanger les modèles |
| Crossbolt Arrow | sprite isolé, trajectoire, ombre et VFX d'impact (matériels à créer) | pointe, accélération, suivi, alpha et animation de vol, pas une peinture de plasma |
| Feral Shield | état replié, état déployé, transitions, collisions et mécanisme | montage gauche, points d'occlusion du bras et VFX éventuels |
| Feral Spear | lance asymétrique, arrière contondant, avant barbelé ; états de portée/manipulation | ne pas refléter horizontalement les deux extrémités |
| Harnais et câblage du bras gauche | calque armature, attaches, transition d'extension | position réconciliée entre profil et dos de la même anatomie |

**Chaque pièce doit être livrée en image transparente individuelle** avec identifiant, `sourceURL`, points d'ancrage, proportions, planches de poses, test visuel en jeu et validation artistique. Aucun de ces sprites n'a été fabriqué dans cette passe : seul le **contrat de production et le choix de référence sauvegardable** sont réalisés.

L'objectif n'est pas de recopier des fichiers propriétaires ni de présenter des études comme des assets officiels extraits. Les références primaires servent au dessin original adapté à la direction artistique 2D du jeu.

## Source et statut

**Source primaire > fabricant licencié > document promotionnel éditeur > capture secondaire identifiée > spéculation/fan art.** Les rumeurs et suggestions de forums ne deviennent pas des pièces officielles par présence sur un site IllFonic : il faut une annonce éditeur, une capture reconnue ou une notice constructeur.

**État des tests :** les runs V113 et V114 du commit V183 précédent étaient verts, tandis que le test V180–V183 échouait sur une assertion périmée `350 !== 302`; l'assertion a été corrigée pour rendre les suites V182 réutilisables sur V184. La nouvelle CI V184, le navigateur et les sprites 1:1 nécessitent encore validation avant fusion.


## V185 — liens au morphotype Feral et aux nouveaux designs NECA

Les six éléments Feral PHG 3.00 documentés ci-dessus sont désormais retrouvables depuis le [profil Feral V185](customisation-yautja-v185-neca-morphologie.md), qui distingue toujours la **silhouette film**, les **adaptations PHG** et les **états de figurine**. L'atelier ajoute 17 profils anatomiques et 37 fiches de pièces Spiked/Hornhead/Alpha/Feral, sans transformer les noms des personnages en taxons biologiques. Le total actuel du registre atteint 399 fiches, dont 350 pièces sans sprite dédié.

## État après l'audit NECA V186

Les [19 profils morphologiques documentés](customisation-yautja-v186-anatomie-qa.md) coexistent avec les références source PHG, sans leur attribuer de nouvelles races. Le [catalogue consolidé](customisation-yautja-v181-source-inventory.csv) compte **406 fiches de pièces**, dont **357 encore sans sprite spécifique**, sur 34 slots. Les données de V184 (Abyss, Cyclone, Vapor, trophées PHG, équipement Feral) restent identiques et sont toujours enregistrables.
