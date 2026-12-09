# Références officielles raccordées aux pièces modulaires — V250

Six fiches historiques V185 disposent maintenant d’un lien explicite vers leurs pièces exportées. Les identifiants, textes de source et valeurs d’intégration historiques sont conservés. Le raccord est défini dans `app/game/hunterOfficialModularPartsV250.ts` et n’est actif que si le corps source et toutes les pièces correspondantes sont admis par le catalogue réel.

| Fiche | Corps source | Pièces réellement appliquées |
| --- | --- | --- |
| Spiked Tail — crête et pointes crâniennes | `observations-spiked-tail` | `head` |
| Spiked Tail — masque respiratoire inférieur | `observations-spiked-tail` | `mask` |
| Spiked Tail — armure de jambe à pistons | `observations-spiked-tail` | `thigh-armor-back/front`, `knee-back/front`, `greave-back/front`, `foot-armor-back/front` |
| Hornhead — tête démasquée de figurine | `observations-hornhead` | `head` |
| Hornhead — biomask amovible | `observations-hornhead` | `mask` |
| Hornhead — fourreau dorsal de l’épée | `observations-hornhead` | `backpack` |

Les PNG de Spiked Tail ont été inspectés : couronne dans la tête, respirateur séparé, protections olive/argent à pistons. L’auteur du kit a confirmé ces correspondances. La tête, le masque et le fourreau Hornhead ont été inspectés lors de leur production. Le fourreau est une copie exacte de l’asset historique de la même identité.

La grosse tresse, le biomask à pointes et la masse terminale des mèches de Spiked Tail ne sont **pas raccordés** : leurs pixels spécifiques ne sont pas livrés par ce kit. L’appendice du slot dorsal n’est pas assimilé à cette coiffure. Aucune correspondance par ressemblance de nom ou simple partage de catégorie n’est utilisée.

## Comportement

Le catalogue affiche **« Pièce modulaire disponible, adaptation à valider »** et propose un filtre dédié. Sur le corps source, l’action restaure uniquement les slots du lien et conserve les autres overrides. Sur un autre corps, le bouton indique **« Charger le corps … avec cette pièce / ces pièces »** ; il utilise le profil source et son équipement par défaut, puis applique les pièces liées. Les autres paramètres d’apparence sont préservés suivant les règles de compatibilité du profil.

L’application passe par `applyHunterMorphologyProfileV185` lorsque le corps doit changer, puis `selectUserHunterPart`. Le chemin public `applyHunterOfficialVariantV181` utilise ce raccord pour ces seules fiches. Le bouton vérifie les pièces réellement sélectionnées : une référence déjà mémorisée ne bloque pas la restauration d’un équipement retiré ou remplacé.

L’action de tête restaure la tête uniquement ; le masque reste un équipement indépendant. Aucun inventaire, déverrouillage ou équipement de combat n’est accordé.

Le compteur V249 `modularReferenceCount` compte **6 références**, avec l’ensemble de huit protections de jambes compté une seule fois. Le tableau de l’atelier, le CSV de couverture et son script d’audit utilisent ce compteur distinct. Les études fixes ne deviennent pas des modules par ce raccord.

## Vérification

- 15 tests propres au raccord + 6 tests V249 : **21/21**.
- Régressions du catalogue V181 et des profils V185 : **17/17**.
- QA navigateur : **6/6 liens** exercés par les vrais boutons du catalogue ; aucun événement `pageerror`, aucun asset local manquant dans cette fixture.
- Vérification CSV `--check` réussie ; ESLint ciblé sur le helper, l’archive, la couverture et les scripts/tests modifiés réussi.

La capture `six-modular-references.png` montre les six actions explicites. Le détail automatisé est conservé dans `interaction-report.json`. Cette QA vérifie le composant de production dans une fixture de navigateur et les identifiants des couches rendues ; elle ne constitue pas une session de jeu complète ni une validation artistique 1:1.

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/hunter-official-modular-parts-v250.test.mjs tests/hunter-customization-v249.test.mjs tests/hunter-official-variants-v181.test.mjs tests/hunter-morphology-v185.test.mjs
node scripts/audit-hunter-workshop-v249.mjs --check
WORKSHOP_V249_CHROMIUM=/tmp/chromium node scripts/qa-official-modular-parts-v250.mjs
```

Les six liaisons conservent le statut d’**adaptation à valider**, sans certification 1:1. Les limites des corps produits — surfaces cachées reconstruites, filet/gants Hornhead absents et vues directionnelles dédiées manquantes — restent celles des lots d’origine.
