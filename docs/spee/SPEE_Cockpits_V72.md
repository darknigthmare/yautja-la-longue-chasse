# SPEE V7.2 — Cockpits interactifs

## Sources et état
18 décembre 2026. Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. README natif : V21/V22, huit salles sur deux ponts, balise sans téléportation. Voir docs/ship-level-delivery-v21.md et docs/ship-interior-delivery-v22.md (liens recensés, contenu non relu ici). Aucun test exécuté. Excel non inspecté.

## Contrat proposé
Le siège est une entité persistante liée au vaisseau et à un poste. Interaction depuis une position accessible, réservation atomique, animation d'installation, transfert de contrôle, restitution à la sortie. Un seul pilote actif ; copilote et IA soumis aux mêmes droits. Aucun changement de caméra ne crée un nouveau vaisseau. Autopilote et voyage automatique conservés. En cas de perte de focus, neutraliser les entrées continues sans annuler les commandes déjà validées.

| Poste | Fonctions | Retour |
|---|---|---|
| Pilotage | translation, rotation, poussée, freinage | vecteur vitesse, attitude |
| Navigation | destination, balise, route, autopilote | trajectoire, ETA estimée |
| Capteurs | radar, scan, identification | contacts et incertitude |
| Énergie | allocation propulsion, boucliers si compatibles, services | charge et température |
| Atterrissage | train, rampe, approche assistée | pente, obstacles, état colliders |
| Vie à bord | pression, portes, communications | alarmes et état des compartiments |
| Urgence | arrêt, abandon, éjection si équipée | confirmation et état réel |

## Interfaces et ergonomie
Yautja : glyphes sourcés, hologrammes, commandes adaptées aux mains et biomasks ; traduction facultative, glyphes inventés signalés. USCM : instruments militaires propres à l'époque. Civil humain : commandes commerciales. Ingénieurs : interface biomécanique, pas de traduction arbitraire. Chaque siège a des points d'ancrage en mètres, dégagement des jambes, dreads, armure et caméra. Tester Jungle Hunter puis Super/Feral. Pas de redimensionnement global pour masquer les intersections. FPS, TPS, clavier/souris, manette et tactile partagent les mêmes actions. Alternative accessible aux petits boutons 3D, sous-titres des alarmes, contraste et réduction des flashs.

## Contrat de données candidat
```ts
interface CockpitStation { id: string; shipId: string; role: 'pilot'|'copilot'|'systems'; seatAnchor: string; allowedMorphologies: string[]; controlIds: string[] }
interface CockpitCommand { id: string; stationId: string; actorId: string; tick: number; action: string; value: number|string|boolean }
```
Le serveur logique valide occupant, droits, état, portée et préconditions ; accusé accepté/refusé ; commandes discrètes idempotentes, axes continus bornés et expirables. Le rendu ne modifie pas directement la physique. Les instruments lisent un snapshot cohérent ; signal périmé marqué. Sauvegarder occupant, mode, destination et état des systèmes ; restaurer avec validation de l'ancrage. Pas de progression hors ligne par défaut.

## Séquence P0
Clan ship → siège → sélection Terre/Verdant → départ → FPS/TPS → entrée atmosphérique → approche avec terrain prêt → poser → couper propulsion → quitter siège → rampe → exploration → retour au même appareil → orbite. En cas de panne, état sûr, alerte et solution de repli ; ne jamais téléporter silencieusement. Réutiliser les services V21/V22 via adaptateurs, préserver les archives PIT/RTS.

## Critères ouverts

- CPK-01 — Identité stable du vaisseau : ouvert, preuve runtime requise.

- CPK-02 — Accès physique au siège : ouvert, preuve runtime requise.

- CPK-03 — Exclusivité du pilote : ouvert, preuve runtime requise.

- CPK-04 — Changement FPS/TPS sans mutation : ouvert, preuve runtime requise.

- CPK-05 — Commandes validées et idempotentes : ouvert, preuve runtime requise.

- CPK-06 — Autopilote conservé : ouvert, preuve runtime requise.

- CPK-07 — Instruments cohérents et signal périmé : ouvert, preuve runtime requise.

- CPK-08 — Compatibilité morphologique : ouvert, preuve runtime requise.

- CPK-09 — Atterrissage avec collision prête : ouvert, preuve runtime requise.

- CPK-10 — Pression et sas cohérents : ouvert, preuve runtime requise.

- CPK-11 — Éjection conditionnelle : ouvert, preuve runtime requise.

- CPK-12 — Rechargement en cours de vol : ouvert, preuve runtime requise.

- CPK-13 — Entrées clavier manette tactile : ouvert, preuve runtime requise.

- CPK-14 — Accessibilité et provenance visuelle : ouvert, preuve runtime requise.

- CPK-15 — Non-régression des suites spatiales natives : ouvert, preuve runtime requise.
