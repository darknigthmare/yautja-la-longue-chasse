# SPEE V7.3 — Exploration terrestre et Predkour 3D

## Sources et état
18 décembre 2026. Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Registre app/game/data/islesLivingWorldV1.json relu : jungle-giant, hauteur 28–45 m, canopée praticable. Hunter : santé 240, régénération 2/s après délai 8 s, frappe 45 portée 2,6, plasma 55 portée 34, bruit 40, durée 0,6 s, respawn 3 s. Valeurs natives à préserver dans leur mode, pas à transposer automatiquement. Aucun test exécuté.

## Contrat proposé
TraversalAnchor : id stable, worldKey, entityId, position locale en mètres, normale, tangente, largeur utile, charge admissible, types de prise, état, révision. TraversalEdge : source, cible, action, coût endurance, enveloppe de collision, conditions météo, morphologies autorisées. TraversalState : mode, anchorId, velocity, stamina, equipmentIds, tick, transitionId. Les ancres sont attachées aux objets et non aux tuiles de rendu ; changement de LOD sans déplacement logique. Graphe de canopée généré à partir de géométrie contrôlée, pas de branche invisible. Escalade libre seulement sur surfaces autorisées et prises atteignables. Grappin conditionné à l'équipement et aux surfaces compatibles.

## Déplacements
Marche, course, sprint, accroupissement, bond chargé, bond latéral, escalade, suspension, Predkour, grappin, glissade, réception, chute, rampement. Machine d'états : sol → anticipation → impulsion → vol → saisie ou réception → récupération. Échec de saisie : chute physique, aucune téléportation. Contrôle de capsule balayée, dégagement tête/backpack, IK mains/pieds, root motion borné par collisions. Caméras FPS/TPS indépendantes du corps logique. Les entrées tactiles, manette et clavier sont remappables ; assistance optionnelle. Les clips PIT et leurs timings restent indépendants.

## Physique et environnement
Pour un bond balistique sans traînée, hauteur v_y²/(2g), portée à altitude égale 2v_x v_y/g ; valeurs de gameplay à calibrer, pas des capacités canoniques. Gravité locale, vent, pluie, adhérence, charge et blessures modulent les capacités. Super, Feral, Upgraded, prothèses et quatre bras nécessitent validation des prises et animations. Branche cassée invalide les arêtes, conserve la mutation ; aucune disparition de support au changement de LOD. Précharger collision et ancres de la zone d'arrivée ; si indisponibles, limiter le départ avant impulsion, jamais créer un sol invisible. Bruit et traces émis par événement unique ; furtivité liée au couvert réel. Préserver règles d'honneur et sauvegardes natives.

## Prototype
Verdant : route du camp vers canopée 28–45 m, deux arbres, trois branches, sol et falaise, aller-retour FPS/TPS, chute contrôlée, pluie et sauvegarde sur branche. P1 Calder : toits, rebords, échelles et intérieur ; P2 réserves à gravité variable. Mesurer performances avant extension. Références à collecter : PHG Predkour et bond, Concrete Jungle escalade, Badlands grappin si confirmé ; captures multiangles et provenance, aucune certification 1:1 avant contrôle.

## Critères ouverts
- TRAV-01 — Identité stable des ancres : ouvert.
- TRAV-02 — Collision continue des bonds : ouvert.
- TRAV-03 — Réception selon vitesse et hauteur : ouvert.
- TRAV-04 — Aucune branche invisible : ouvert.
- TRAV-05 — Compatibilité morphologique : ouvert.
- TRAV-06 — IK sans pénétration majeure : ouvert.
- TRAV-07 — Caméras FPS/TPS sans duplication : ouvert.
- TRAV-08 — Endurance et charge cohérentes : ouvert.
- TRAV-09 — Gravité locale et météo : ouvert.
- TRAV-10 — Invalidation des supports détruits : ouvert.
- TRAV-11 — Streaming collision avant départ : ouvert.
- TRAV-12 — Sauvegarde/reprise sur branche : ouvert.
- TRAV-13 — Bruit et furtivité synchronisés : ouvert.
- TRAV-14 — Commandes accessibles et remappables : ouvert.
- TRAV-15 — Tests natifs et captures de référence : ouvert.

## Limites
Excel non inspecté, modèles et animations physiques non audités, aucun code modifié, aucune capture SPEE. Priorités et contrats proposés.
