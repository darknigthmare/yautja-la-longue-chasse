# V204 — Prompts Codex : corps nus et pièces du chasseur par vue

> Généré par `scripts/gen-hunter-sprite-prompts-v204.mjs` depuis le registre V187 et les corpulences V180. 694 prompts ; données complètes : `art-source/v187/hunter-parts/PROMPTS_V204.json`.
> Fidélité : silhouettes et pièces 1:1 avec la franchise (films, Predator: Hunting Grounds) ; remplacer {PIECE} par le nom et le design exacts de la pièce PHG (onglet V187_PHG_Noms). Une pièce asymétrique est dessinée de chaque côté, jamais en miroir.
> Statut à la livraison : `generated` ; passage à `art-reviewed` après comparaison à la source (règle V180 §10).

## Volume par tâche

| Tâche | Prompts |
|---|---|
| V187-06 | 204 |
| V187-08 | 118 |
| V187-11 | 50 |
| V187-10 | 24 |
| V187-07 | 67 |
| V187-09 | 71 |
| V188-06 | 160 |

## Négatif commun

human anatomy, human face, modern clothing, text, logo, watermark, background scenery, cartoon, anime, chibi, blur, cropped, extra limbs

## Corps nus (V187-06) — gabarits

| Silhouette | Corpulences | Référence 1:1 |
|---|---|---|
| classic | lean, balanced, powerful | classic Jungle Hunter Yautja (Predator, 1987), lean muscular build, mottled tan-green skin with dark spots |
| elder | lean, balanced, powerful | elder Yautja like Greyback (Predator 2, 1990), grey weathered skin, slightly stooped, long grey dreadlocks |
| super | balanced, powerful, colossal | Super Predator / Berserker (Predators, 2010), very tall heavy frame, dark charcoal skin, broad shoulders |
| feral | lean, balanced, powerful | Feral Predator (Prey, 2022), wiry tall frame, darker green-brown skin, primal proportions |
| huntress | lean, balanced, powerful | female Yautja huntress (Predator: Hunting Grounds female body type), athletic frame, mottled skin |
| young | lean, balanced | young blood Yautja (Predator: Badlands, 2025, Dek), smaller adolescent proportions, lighter skin |

## Pièces — gabarits par famille

| Famille | Vues obligatoires | Asymétrique | Description |
|---|---|---|---|
| face | SR SL F B F34R F34L B34R B34L PF P34 CU-FACE | non | unmasked Yautja head, four mandibles with tusks, deep-set eyes, crest ridges |
| skin | SR SL F B F34R F34L B34R B34L PF P34 | non | skin tone and pattern swatch on the bare body |
| dreads | SR SL F B F34R F34L B34R B34L T T25 PF P34 | non | Yautja predlocks (dreadlocks), length and volume variant |
| dread-ornaments | SR SL B PF P34 | non | metal rings, bone beads and wraps on individual dreadlocks |
| biomask | SR SL F B F34R F34L B34R B34L T T25 PF P34 CU-FACE | non | Yautja biomask, PHG shape variant, metallic with visor slits |
| mask-surface | SR SL F F34R F34L B34R B34L PF P34 CU-FACE | non | biomask with painted warpaint and battle scars |
| mask-lenses | SR SL F F34R F34L B34R B34L PF P34 CU-FACE | non | biomask lenses and tri-laser emitter, damage variants |
| plastron | SR SL F B F34R F34L B34R B34L T T25 PF P34 | non | chest plate and strap harness |
| epaules | SR SL F B F34R F34L B34R B34L T T25 PF P34 | oui | single shoulder pauldron |
| dos | SR SL B F34R F34L B34R B34L T T25 CU-BACK | non | back armor and backpack |
| plasmacaster | SR SL F B F34R F34L B34R B34L T T25 CU-BACK | oui | shoulder plasmacaster on articulated arm |
| gauntlet | SR SL F B F34R F34L B34R B34L CU-ARM | oui | wrist gauntlet with computer display |
| medicomp | SR SL CU-ARM | non | medicomp kit |
| wristblades | SR SL F F34R F34L B34R B34L CU-ARM | oui | wristblades housing with twin serrated blades |
| shock-gauntlet | SR SL F B F34R F34L B34R B34L CU-ARM | oui | Jotun shock gauntlet (PHG) |
| protheses | SR SL F B F34R F34L B34R B34L T T25 CU-ARM | oui | cybernetic prosthetic limb (PHG Bionic) |
| brassards | SR SL F B F34R F34L B34R B34L | oui | forearm bracers |
| pagne | SR SL F B F34R F34L B34R B34L T25 | non | loincloth front and back flaps |
| tabard | SR SL F B F34R F34L B34R B34L T25 | non | tabard, belt and hangers |
| cuissard | SR SL F B F34R F34L B34R B34L | oui | thigh armor plate |
| genou | SR SL F B F34R F34L B34R B34L | oui | knee guard |
| jambieres | SR SL F B F34R F34L B34R B34L T25 | oui | shin guards and boots |
| filet | SR SL F B F34R F34L B34R B34L PF P34 | non | body fishnet mesh |
| trophees | SR SL F B F34R F34L B34R B34L PF P34 | non | worn trophies, skulls and spines |
| cape | SR SL F B F34R F34L B34R B34L T T25 | non | cape and back cloth |

## Exemple complet

```
Bare Yautja body, no armor, no mask, only loincloth, classic Jungle Hunter Yautja (Predator, 1987), lean muscular build, mottled tan-green skin with dark spots, lean tracker build, strict right side profile, facing right, full body, feet on ground line at feet, 2D game sprite, painterly realistic AAA style matching Predator: Hunting Grounds, neutral flat lighting with soft top key, transparent background, clean alpha edges
Négatif : human anatomy, human face, modern clothing, text, logo, watermark, background scenery, cartoon, anime, chibi, blur, cropped, extra limbs
Fichier : art-source/v187/hunter-parts/anatomie/classic-lean/SR/neutral_00_base.png (256x384)
```
