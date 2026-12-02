# Interface façon AAA et diégétique — V201

> 30 novembre 2026. Principe : le monde occupe l'écran ; l'information passe par le bracelet, le masque et les interlocuteurs, jamais par des pages de texte autour du jeu. Ambiance : bronze noirci, os, glyphes, rouge du tri-laser.

## Livré
| Élément | Composant | Où |
|---|---|---|
| Échange avec interlocuteur (portrait/silhouette, plaque, transmission ancrée en bas) | `InterlocutorFrameV200` | dialogues du monde natal |
| Roue d'action (touche Q, Échap, vrais boutons accessibles) | `ActionWheelV200` | HUD du monde natal : Repères, Navigation, Pause, Enregistrer |
| Bandeau de lieu compact, description repliée au survol/focus | CSS `HomeworldCity.module.css` | en-tête du monde natal |
| Établi du clan à tiroirs et bulles d'aide | V198 | forge |
| Arrivée planétaire : 6 cadrages aléatoires stables | `planetArrivalSpatial.ts` | toutes les arrivées (capsules, vaisseau) |

## À faire, par priorité
1. Client principal (`GameClient.tsx`) : remplacer les panneaux de texte des écrans vaisseau / carte / briefing par la roue et des tiroirs latéraux (même composants).
2. ✅ V202 — Navire de clan : conversations d'équipage dans le cadre d'interlocuteur (portrait crew-<id>), sujets en lames ; répétitions d'archives du vaisseau personnel avec cadre. Reste : barre des salles de ShipHub en roue (scripts de recette à migrer en même temps).
3. ✅ V202 — Chasse : le bandeau translucide du biomask affiche le glyphe de l’objectif actif (traque, scan, élimination, récupération, extraction, duel ou rite).
4. Les visuels livrés sont inventoriés dans le [brief de production et ses planches de revue](art/v200-prompts-codex.md).
5. Captures navigateur 390 px et plein écran de chaque écran touché (`production/qa/evidence/`).

## Principe retenu (V203)

La roue d'action n'est employée que là où plusieurs actions de contexte se concurrencent (HUD du monde natal). Ailleurs, on garde les commandes existantes et on applique seulement les codes visuels communs : bronze noirci, coins taillés, focus rouge du tri-laser, descriptions repliées en bulles, interlocuteurs dans leur cadre. La barre des salles du vaisseau reste une barre (navigation fréquente), restylée.

## Livraison du HUD et des interfaces de campagne

Les deux affichages de chasse prévus par la bible sont disponibles dans les options. Le vaisseau, la carte et le briefing utilisent les relevés dépliables. La [fiche de livraison](art/hud-v208/README.md) localise les nouveaux graphismes, les états qui les activent et les captures aux deux tailles d’écran.

## Campagne et modes de jeu

La [revue V210](art/hud-v210/README.md) réunit les instruments de mission, les visages de la cohorte, les effets périphériques en chasse et les registres de Korthas, The PIT, Terre et The Isles. Les planches et les parcours de vérification y sont reliés aux écrans correspondants.
