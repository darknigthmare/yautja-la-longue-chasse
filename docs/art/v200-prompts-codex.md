# V200 — Prompts Codex : portraits d'interlocuteurs, arrivée planétaire, interface diégétique

> 30 novembre 2026 · Brief de production des sprites V200–V202. Format de la skill `asset-spec` (mode solo : contraintes techniques non revues par un technical-artist).
> Ambiance : Yautja Prime, cendre, bronze noirci, os poli, verre rouge ; fan-game fidèle à Predator: Hunting Grounds. Aucune photo, aucun logo, aucun texte incrusté.
> Négatif commun : *human faces, modern vehicles, text, watermark, logo, UI mockup, cartoon, anime, chibi, extra limbs, blurry*.

## A. Portraits d'interlocuteurs (cadre `InterlocutorFrameV200`)

| Champ | Valeur |
|---|---|
| Catégorie | Sprite 2D (portrait buste) |
| Dimensions | 384 × 464 px (ratio du cadre 96 × 116), RGBA |
| Format / nommage | WebP sans perte, `public/game/portraits/v200/<npcId>.webp` ; source `art-source/v200/portraits/<npcId>.png` |
| Repli | silhouette de biomask vectorielle tant que le fichier manque |

Gabarit : *Yautja bust portrait, three-quarter front view facing left, {MASQUE}, {TENUE}, dreadlocks with {ORNEMENTS}, dim ember-lit alcove of an ancient alien hunter city, warm rim light from the left, cold teal fill, painterly realistic game art like a AAA dialogue portrait, dark vignette, centered head and shoulders, transparent-free full background.*

| npcId | Rôle | {MASQUE} | {TENUE} | {ORNEMENTS} |
|---|---|---|---|---|
| dock-officer | Officier des quais | biomask utilitaire à visière étroite | harnais de quai, câbles | anneaux de bronze |
| market-artisan | Artisane du marché | masque sans ornement relevé sur le front, visage visible | tablier de cuir, outils | perles d'os |
| forge-artisan | Maîtresse des parures | masque ciselé de motifs | étoffes teintes, filet | fils d'argent |
| undercity-witness | Témoin des galeries | masque usé | cape grise | lanières |
| trophy-herald | Héraut des prises | masque cérémoniel à crête | colliers de crânes | anneaux d'or |
| terrace-instructor | Instructeur des terrasses | masque balafré, visage d'ancien guerrier | armure légère d'entraînement | os gravés |
| clan-healer | Soigneuse des délégations | masque bas, visage visible | sacoches de medicomp | plumes noires |
| enforcer-captain | Capitaine des Enforcers | masque noir mat, glyphes ivoire | armure symétrique noire | anneaux d'ivoire |
| memory-keeper | Conservatrice des marques | masque fin, lentilles ambre | robe de registre, tablettes gravées | bandes de bronze |
| arena-steward | Intendant des arènes | masque lourd | épaulières massives | dents de bête |
| rite-keeper | Gardienne des rites | masque cornu | manteau rituel | os et cendres |
| hunt-king | Roi de la Chasse | masque d'Ancien couronné | cape de trophées, armure dorée vieillie | crânes de reines |

(Identifiants vérifiés dans app/game/systems/homeworld.ts.)

## B. Arrivée planétaire (perspective corrigée en V200)

Le code fait maintenant plonger capsules et vaisseau vers le disque planétaire situé en contrebas (taille apparente décroissante). Pour renforcer la profondeur :

1. **Capsule en éloignement, vue de 3/4 arrière** — 1536 × 1024 RGBA, `public/game/planet-arrival/pod-flight-rear-v2.webp` : *Yautja drop pod seen from behind and above, diving away from camera toward a planet, heat shield glowing orange at the far end, control petals folded, motion streaks, transparent background.*
2. **Vaisseau en descente, vue de dessus 3/4** — même gabarit que les vues `ship-motion-fleet-v1` : *{VAISSEAU} seen from above-behind, banking down toward a planet surface far below, engines glowing, transparent background.*
3. **Limbe planétaire en gros plan** — 2560 × 1440 : *curved planet horizon filling the lower half of the frame seen from low orbit, thin atmosphere glow, cloud bands, {BIOME}, space black above.*

## C. Interface diégétique (V200, à produire)

| Élément | Taille | Prompt |
|---|---|---|
| Cadre de transmission (9-slice) | 512 × 256 | *alien hunter HUD frame, angular cut corners, blackened bronze with engraved glyphs, thin red emissive line, transparent center, game UI asset* |
| Roue d'action (anneau 8 secteurs) | 768 × 768 | *radial action wheel for an alien hunter, eight wedge segments of dark bronze, bone inlays, red glow on selected segment, transparent background* |
| Icônes de la roue (×8) | 128 × 128 | *engraved alien glyph icon for {ACTION: parler, examiner, échanger, offrir un trophée, menacer, saluer, suivre, partir}, bronze on transparent* |
| Tiroir latéral | 480 × 1080 | *vertical side drawer panel of an alien hunter wrist computer, layered bronze plates, glyph rail, transparent* |

## D. Portraits d'équipage du navire de clan (V202)

Même gabarit que A, fichiers public/game/portraits/v200/crew-<id>.webp : crew-ash-scar (Dhar’sek, masque balafré, cendre), crew-star-watch (Osh’veli, lentilles bleutées, cartes stellaires), crew-iron-claw (Korr’dhak, gantelets massifs), crew-cold-trace (Kesh’var, fourrures, givre), crew-black-suture (Nha’serk, medicomp, sutures), crew-threshold-guard (Thar’zek, armure lourde de sas).

## E. Icônes d'objectif de chasse (V202)

128 × 128 RGBA, public/game/hud/v202/objective-<type>.webp : traquer, scanner, éliminer, récupérer, extraire, duel, rite. Prompt : *red emissive alien glyph as seen through a hunter's biomask HUD, {TYPE}, thin strokes, transparent background*.

## Livraison V187–V203

| Lot | Images en jeu | Formats | Planche de revue |
|---|---:|---|---|
| Monde natal et navire de clan | 18 | Portraits 384 × 464, PNG source et WebP sans perte | [Comparer les visages et les équipements](v200/portraits.jpg) |
| Interface | 18 | Cadre, roue, tiroir, 8 actions et 7 objectifs avec transparence | [Examiner les glyphes](v200/interface.jpg) |
| Arrivées planétaires | 15 | 1 capsule et 6 vaisseaux en 1536 × 1024 avec transparence, 8 horizons en 2560 × 1440 | [Comparer les silhouettes et les biomes](v200/arrivee.jpg) |

Cinq portraits conservent les illustrations de la livraison initiale. Les huit autres habitants de la cité et cinq membres du navire ont été redessinés à partir de leurs premiers bustes de dialogue. Le tableau de [provenance des portraits](../../art-source/v200/portraits/README.md) décrit les dessins d’origine et les costumes V200/V202 visibles dans les dialogues. La caméra de descente utilise la coque du vaisseau sélectionné et le biome de destination. Les vues des six coques reprennent les visuels du dépôt. La certification de fidélité aux médias de référence reste ouverte.

Les huit actions disposent chacune de leur glyphe. Le jeu les affiche sur les commandes correspondantes du monde natal, du navire, de la salle des trophées et de The PIT. La roue du monde natal conserve ses quatre commandes contextuelles.

## Reprise des costumes et des interfaces

Les treize interlocuteurs issus du recadrage d’acteurs disposent désormais d’une illustration dédiée à leur fiche de costume. La [planche des dix-huit portraits](v200/portraits.jpg) montre les fichiers utilisés dans les dialogues. Le lot des [interfaces de chasse et de campagne](hud-v208/README.md) complète les dix-huit ressources V200/V202.
