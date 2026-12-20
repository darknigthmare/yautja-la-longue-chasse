# SPEE V2.7 — Audio spatial et acoustique
17 décembre 2026 — spécification candidate, non implémentée.

## Sources et intégration
Commits retournés : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Aucun changement détecté. Le package.json consulté en V1.1 contient audio:manifest, audio:watch, audio:qa et des tests sound-lifecycle, audio-files, audio-manifest. Réutiliser après inspection ; ne pas supposer leur compatibilité 3D. Excel et fichiers audio non audités ici.

## Identité sonore
Références : Predator (1987), Predator 2, AVP, PHG, AVP 2010, Badlands selon équipement et continuité. Alien Isolation pour acoustique intérieure, Elite Dangerous pour ergonomie cockpit. Comparer plusieurs scènes et perspectives ; documenter œuvre, scène, version, durée, enveloppe, timbre et droits. Ne pas extraire ni redistribuer des sons sans autorisation. Distinguer reproduction validée, approximation originale et son temporaire.

## Catalogue
- Yautja : clics, grognements, rugissements, respiration, effort, douleur, soins, victoire, communication ; variantes par morphologie et individu sans confondre rang et espèce.
- Biomask : connexion, déconnexion, fuite d’air, dépôt, récupération, dommages, visions, alertes ; transitions synchronisées avec animation et HUD.
- Camouflage : activation, arrêt, perturbation ; plasmacaster : articulation, charge, émission, refroidissement ; wristblades, combistick, medicomp, armures et trophées.
- Mimicry : bibliothèque de voix fictives autorisées, provenance et déclenchement ; pas de clonage de personnes réelles sans autorisation.
- Humains, synthétiques, Xénomorphes, Ingénieurs, faune : vocalisations propres aux profils ; sons d'activité, locomotion et interactions.
- Vaisseaux : moteurs, propulsion, sas, consoles, hangars, alarmes, vibrations, amarrage, rentrée atmosphérique ; variantes intérieures et extérieures.
- Biomes : vent, pluie, végétation, eau, faune, glace, volcanisme ; couches par saison, heure et météo.

## Architecture candidate
AudioEvent -> resolver de manifeste -> pool de voix -> spatialisation -> bus -> mixeur. Le moteur de simulation émet des événements indépendants du rendu ; le moteur audio ne décide pas de la perception IA. Web Audio API, AudioWorklet si besoin mesuré ; fallback stéréo. Décodage asynchrone, cache LRU, préchargement des sons critiques, annulation des chargements obsolètes. AudioContext démarré par interaction utilisateur ; pause/reprise et changement de périphérique testés. Aucun accès réseau à chaque événement.

```ts
type Medium = 'air' | 'water' | 'vacuum' | 'structure';
interface AudioEvent { eventId: string; entityId: string; cueId: string; gameTimeMs: number; frameId: string; positionM: [number,number,number]; medium: Medium; gain: number; }
interface AudioCue { id: string; assetIds: string[]; bus: string; loop: boolean; priority: number; maxVoices: number; referenceIds: string[]; rightsStatus: 'approved'|'pending'|'restricted'; }
```
Contrats candidats : harmoniser avec les identifiants existants. Refuser les valeurs non finies, limiter gain et priorité ; aucune lecture d’asset restricted/pending en distribution. Dédupliquer eventId dans une fenêtre bornée ; boucles identifiées par entité et cue ; arrêt lors du despawn.

## Propagation et milieux
Position relative à la caméra en mètres ; écouteur unique, orientation interpolée, continuité FPS/TPS. Atténuation distance bornée, occlusion par géométrie simplifiée, filtres passe-bas, réverbération par zones et portails. Air : vitesse du son indicative 343 m/s à 20°C ; eau : environ 1500 m/s, variable. Vide : aucune propagation acoustique aérienne ; vibrations de coque, radio et sons internes séparés. Mode cinématique facultatif explicitement non physique. Doppler borné pour éviter artefacts ; délai de propagation optionnel, sans désynchroniser les alertes essentielles. Les transitions air/eau/sas utilisent un fondu et un changement de profil, pas deux boucles concurrentes.

## Mixage et accessibilité
Bus master, ambiance, voix, équipements, véhicules, musique, UI ; volumes indépendants, limiteur, plage dynamique nuit, mono, sous-titres directionnels facultatifs, alertes visuelles redondantes. Musiques originales ou licenciées, couches d'intensité et transitions musicales ; aucune copie de bande originale sans droits. Pas de pics soudains non contrôlés.

## Budgets initiaux à mesurer
32 voix spatiales proches desktop, 16 profil réduit ; virtualisation des boucles distantes ; priorité aux alertes, interactions et voix importantes. Occlusion 5–10 Hz candidate, pas de raycast par échantillon. Cache décodé 64 MiB desktop / 24 MiB réduit comme hypothèses ; mémoire réelle mesurée, streaming des longues ambiances. Préchargement avant atterrissage et franchissement des portails. Mesurer CPU, mémoire, voix perdues, underruns et latence.

## Persistance
Sauvegarder état logique des boucles, événements importants et paramètres utilisateur, jamais les buffers audio. Reconstituer les ambiances depuis météo, heure et lieu ; ne pas rejouer les sons ponctuels déjà consommés après rechargement. Respecter l'horloge de jeu monotone et les transferts transactionnels V0.13.

## Lots et critères d’acceptation
| ID | Travail | Acceptation |
|---|---|---|
| AUD-01 | Audit audio existant | Manifeste, tests et IDs inventoriés sans doublon |
| AUD-02 | Références et droits | Provenance et statut pour chaque cue |
| AUD-03 | Vocalisations | Variantes par profil, synchronisation animation |
| AUD-04 | Biomask et visions | Cycle complet sans son orphelin |
| AUD-05 | Équipements | Événements cohérents avec état réel |
| AUD-06 | Spatialisation | Direction et distance correctes en FPS/TPS |
| AUD-07 | Acoustique intérieure | Portails, occlusion et réverbération cohérents |
| AUD-08 | Milieux | Vide silencieux hors radio/structure, transitions fluides |
| AUD-09 | Vaisseaux | Boucles moteur et sas sans duplication |
| AUD-10 | Ambiances | Continuité météo/biome/heure |
| AUD-11 | Mixage et accessibilité | Volumes, mono et alertes alternatives testés |
| AUD-12 | Performance et cycle de vie | Budget mesuré, pause/reprise, perte de contexte |
| AUD-13 | Persistance | Rechargement sans répétition des événements ponctuels |
| AUD-14 | QA ingame | Parcours hangar-orbite-atmosphère-forêt-grotte-eau-retour documenté |

## Reprise Astra
Inspecter les deux dépôts et l’Excel, épingler les commits, inventorier les cues existants, réutiliser les scripts audio et tester avant modification. Prototype : Jungle Hunter, biomask, camouflage, cockpit, forêt et grotte fictives, transition sous-marine et vide. Produire preuves audio/vidéo autorisées, logs et métriques. Ne pas déclarer la fidélité 1:1 sans comparaison documentée. Aucun son, code ou test runtime produit dans cette passe.
