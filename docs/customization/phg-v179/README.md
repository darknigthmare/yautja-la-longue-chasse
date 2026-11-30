# Atelier de production des sprites — PHG V179

**Projet :** Yautja — La Longue Chasse / The PIT. **Date :** 30 novembre 2026. **Statut :** backlog de prompts détaillés ; aucune image générée dans ce lot.

## Lot graphique V180 (suite effective)

Un premier [pack de 40 PNG candidats](../phg-v180/README.md) a été produit pour Scout M/F, Berserker F, Jotun, Feral et quelques pièces dorsales. La PR #232 conserve les octets en onze segments ZIP reconstructibles ; l'archive complète est également disponible sur Drive. La certification **1:1 n'est pas obtenue** : le contenu demeure un ensemble de brouillons graphiques, non branchés au moteur.

## Lot graphique V181 — continuité

La [livraison V181](../phg-v181/README.md) ajoute un nouveau Berserker féminin haute définition (3/4 démasqué), son aperçu au format rig et treize études de pièces isolées à faible résolution. Tous ces fichiers restent des `draft` avec manifeste SHA-256 ; les cinq segments GitHub sont reconstructibles par `scripts/restore-phg-v181-candidates.mjs`. L'atelier peut montrer le PNG 256×384 sans le rendre équipable. Les prompts V179 sont toujours les exigences cibles, pas une preuve que les nouveaux dessins sont déjà 1:1.

L'[annexe V181 HQ](../phg-v181/PROMPTS_RECONSTRUCTION_HQ.md) propose **11 prompts correctifs** : vues authentiques du Berserker féminin, prothèse et Shock Gauntlet de Jotun, bouclier gauche et Crossbolt Gun de Feral, et équipement dorsal. Elle demande explicitement un sprite par image, sans planche composite.

## V182 — pièce individuelle d'étude disponible

Le [lot V182 Jotun Shock Gauntlet](../phg-v182/README.md) conserve un concept d'équipement **isolé** et sa découpe alpha, avec masques lumineux et études partielles de manivelles. Ce n'est **ni une reproduction PHG certifiée, ni un gauntlet animé et équipable**. Les vraies vues et pièces internes restent au programme des prompts de reconstruction V179–V181.

## Utilisation immédiate

Cette livraison découpe les **106 unités de prompts PHG** en quatre chapitres. Un *prompt* désigne un brief par personnage, famille de pièce, variante cosmétique ou effet ; il aboutira souvent à **plusieurs sprites isolés** (vues, états, poses, accessoires, frames). Il ne s'agit **ni de 106 PNG**, ni de 106 modèles déjà intégrés.

| Chapitre | Prompts | Contenu |
| --- | ---: | --- |
| [Corps et personnages](PROMPTS_CORPS_V179.md) | 34 | Scout H/F, Berserker H/F, Alpha, Bionic, Jotun, Feral, Father, Oni, Witch, tous les personnages de l'inventaire V177 |
| [Pièces anatomiques et équipement](PROMPTS_PIECES_V179.md) | 26 | Tête, skin, biomask, dreads, mandibles, masque, plastron, épaulières, tabard, bracer, gauntlet, medicomp, pack dorsal, plasmacaster, jambes, prothèses |
| [Cosmétiques PHG](PROMPTS_COSMETIQUES_V179.md) | 34 | Variantes de masques, shader biomask ≠ shader armure, warpaints, predlocks, motifs peau, armes et gear attestés |
| [Armes, accessoires et FX séparés](PROMPTS_ARMES_VFX_V179.md) | 12 | Feral Crossbolt Gun/Arrow/Shield/Spear, Jotun Shock Wave, Witch Drone, Father Yautja Sword, Anubis Eye of Ra, Medicomp, Wristblades et plasma |
| **Total PHG** | **106** | Dossiers de production, pas d'assets validés |

**File JSONL pour traitement un par un :** [PHG_SPRITE_PROMPTS_V179.jsonl](PHG_SPRITE_PROMPTS_V179.jsonl) ; chaque ligne contient un seul brief complet, sa source et le chemin de sortie proposé. Exécuter `node scripts/build-phg-sprite-prompt-pack-v179.mjs --id phg-body-scout-f` pour ne sortir que le prompt d’un individu, sans réimprimer tout le catalogue. `--list` affiche les ID.

**Version pour pipeline :** [PHG_SPRITE_PROMPT_MANIFEST_V179.json](PHG_SPRITE_PROMPT_MANIFEST_V179.json), manifest complet contenant `id`, priorité, source, catégorie, vues, poses, calques, texte du prompt, contrôles et état de fidélité. Reproduction du Markdown : `node scripts/build-phg-sprite-prompt-pack-v179.mjs --check` (ou `--write` pour régénérer les quatre chapitres).

## Instructions pour une production véritablement fidèle 1:1

1. **Référencer :** choisir un ID, ouvrir le lien officiel, ajouter au dossier de cet ID des **captures visuelles réelles, sous autorisation appropriée**, à partir de sources officielles : face, gauche, droite, DOS, un gros plan tête, un gros plan équipement. Noter build/version, silhouette/skin/armor utilisés. Une notice officielle seule atteste une *existence* mais pas une texture ou un modèle exact.
2. **Isoler un élément :** ne demander qu'**un seul sprite par génération et par fichier**, par exemple `phg-body-scout-f/left/idle/torso-000.png`. Les autres calques seront des demandes distinctes ; ne pas générer un collage de 12 poses non séparables. Éviter toute sortie rognée (armes longues dans canvas adapté).
3. **Comparer :** comparer l'anatomie, le dessin et la palette 2D avec la capture officielle de **la même variante**. Ne jamais recopier une couleur ou un masque d'une classe voisine juste parce que la référence manque. Conserver le statut `draft` lorsque la vue manquante est extrapolée.
4. **Installer :** déplacer le PNG proprement découpé dans la source d'art du projet, enregistrer les empreintes, écrire placement/bone/pivot dans le manifeste de rig. Puis raccorder Forge/Homeworld/HuntCanvas/The PIT en préservant les IDs et sauvegardes.
5. **Tester :** vérifier silhouette entière, fond transparent, absence de contour résiduel, vues asymétriques, masqué/démasqué, corps mince/massif, les états liés à chaque arme et l'animation au combat. La QA graphique humaine est obligatoire pour le label `validated`.

### Prescriptions techniques

- Le moteur actuel a un **bind rig 256 × 384**. Produire si possible un master art **1024 × 1536** (×4), un PNG calque isolé, et le rendu compatible rig après redimensionnement contrôlé. Les armes plus longues reçoivent un plan de travail adapté, jamais un recadrage qui coupe l'objet.
- Vues `left` et `right` : produire deux silhouettes authentiques pour l'asymétrie d'armure ou de prothèse ; une inversion de pixels n'est pas une vraie vue de dos.
- Pour chaque pièce teignable : silhouette de base, carte de zones primaire/secondaire/accent, carte lumineuse indépendante. Les zones ne constituent pas automatiquement de nouvelles UV officielles.
- Pour les équipements mobiles : gauntlet couvercle/boîte, wristblades logement/lame, plasmacaster monture/bras/joug/tête/canon/bouche, backpack/dos/câbles, Medicomp boîte/injecteur/consommable, prothèse/organique/articulation.
- VFX, projectiles et accessoires sont des images distinctes avec pivots et timestamps d'animation. Éviter d'intégrer le projectile dans le sprite du personnage.
- Nouvelles anatomies et têtes Yautja ne doivent pas remplacer les six morphologies actuelles par simple transformation d'échelle ; conserver les sprites d'origine et les sauvegardes legacy.

### Règles de provenance cruciales

La licence PHG distingue **classes de gameplay** et **races/espèces biologiques**. Les films, les jeux et les figurines NECA sont des sources **distinctes**. NECA Alpha, Hornhead et Spiked Tail ne doivent pas être mélangés à des designs PHG par défaut. Voir [l'annexe NECA inter-médias](PROMPTS_NECA_INTERMEDIAS_V179.md).

Les mentions `not-generated`, `referenceCapture: missing-multiview-images`, `visualCertification1to1: false` sont délibérées : une **documentation prête à générer** n'est ni une planche d'art, ni une validation artistique. Le catalogue V141 et les matériaux V129 restent historiquement conservés et ne sont pas renommés en textures officielles.

## Fichiers reliés à la bible

- [Audit de personnalisation V177–V178](../../v177-phg-complete-customization-audit.md) — états réellement disponibles dans les menus, et art restant.
- [Bible The PIT](../../the-pit/BIBLE_THE_PIT.md) — animations, poses, combats et exigences de sélection.
- [Contrat de l'atlas](../../../app/game/hunterSpriteAtlas.ts) — `draft` / `rejected` / `validated`, frames, pivot, transparence, alpha.
- [Guide gamedev](../../GAMEDEV_AGENT_GUIDE.md) — revue visuelle, QA, import des sprites.
- [Inventaire PHG runtime V177](../../../app/game/phgCustomizationReferencesV177.ts).

## Références officielles de cadrage

- Classes Hunter, Scout, Berserker : https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/
- Feral + Crossbolt Gun, bouclier gauche, Feral Spear : https://forum.predator.illfonic.com/t/patch-notes-3-0-0/33939
- Jotun, main cybernétique et Shock Gauntlet : https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412
- Witch et son Drone : https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352
- Father et Yautja Sword : https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649
- Masques, Warpaints et pigments : https://forum.predator.illfonic.com/t/patch-notes-2-19/20975
- Tank mask/predlocks : https://forum.predator.illfonic.com/t/patch-notes-2-40/28174
