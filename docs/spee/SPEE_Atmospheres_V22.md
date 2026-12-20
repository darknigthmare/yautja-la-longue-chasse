# SPEE V2.2 — Atmosphères et météo dynamique
17 décembre 2026 — spécification candidate, non implémentée.

## Intégration
Commits retournés inchangés : Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Réutiliser planetaryOrbitV1 et son temps actif pour l'éclairage et les saisons ; ne pas assimiler ses orbites de carte à une éphéméride physique. Audit Excel, sources et runtime ouvert. Voir Terrain V21, Physique Vol, Maritime, IA V15, HUD et Persistance.

## Contrat physique
Chaque corps définit rayon, gravité, pression de référence Pa, température K, composition molaire, masse molaire, profils verticaux et limites de validité. Somme des fractions = 1 (tolérance numérique), valeurs finies positives. Le vide est un état explicite, sans vent ni nuages. Atmosphère respirable évaluée par espèce et équipement, pas par simple présence d'oxygène. Les propriétés inconnues sont originales et signalées. Modèle initial hydrostatique isotherme p=p0 exp(-h/H), H=RT/(Mg), densité pM/(RT), valable seulement dans la couche configurée ; profils multicouches ensuite. Ne pas extrapoler sous la surface ou jusqu'à l'espace sans borne. La Terre utilise altitude géopotentielle pour le modèle atmosphérique, distincte du datum géographique.

## Météo multi-échelle
Champ global sur cube-sphère, advection simplifiée, cellules régionales et perturbations locales déterministes. Variables : pression, température, humidité, vent tangent, couverture et précipitations. Rotation, latitude, altitude, saisons, proximité des océans et relief modulent les champs. Pas de météo réelle obligatoire : mode historique synthétique par défaut, données externes facultatives après contrôle des droits. Horloge active unique ; pas de progression hors ligne par défaut. Interpolation temporelle et spatiale avec raccords entre faces ; vecteurs transformés entre bases locales. Graine stable par WorldKey, version du modèle et pas de temps. Ne jamais tirer un nouvel orage à chaque entrée de tuile.

## Rendu
Diffusion Rayleigh et Mie, absorption spectrale approximée, LUT atmosphériques recalculées selon profil et soleil. Éclairage et exposition communs orbite/sol. Nuages : couche globale basse résolution, volume local par raymarch adaptatif, reprojection temporelle avec invalidation après rebase ou changement de caméra. Ombres de nuages et brouillard cohérents. Profil réduit : couches texturées et brouillard analytique. Pluie/neige/cendres locales instanciées, densité selon champ météo, pas de particules à l'échelle entière du globe. Éviter les flashs excessifs ; réglage accessibilité.

## Gameplay
Vent relatif = vitesse appareil moins vent local dans le même référentiel. Résistance simplifiée proportionnelle à densité et carré de vitesse relative ; modèle de rentrée arcade borné, chaleur et alertes progressives, sans prétention de simulation aérodynamique certifiée. Conditions dangereuses signalées avant déploiement. Camouflage, biomask, medicomp et équipement réagissent selon capacités documentées ; effets de pluie sur distorsion, contrastes thermiques et bruit ambiant à calibrer sur références. Aucun malus universel inventé comme canon. Faune et PNJ adaptent activités, abris et déplacements. Océan : vent et vagues couplés visuellement, état maritime partagé. Intérieurs étanches séparés de la météo extérieure.

## Contrats candidats TypeScript
```ts
type Vec3 = readonly [number, number, number];
interface AtmosphereProfile { id: string; version: number; vacuum: boolean; surfacePressurePa: number; surfaceTemperatureK: number; gases: Readonly<Record<string, number>>; provenance: 'documented'|'original'; }
interface WeatherSample { gameTimeMs: number; pressurePa: number; temperatureK: number; densityKgM3: number; humidity01: number; windEnuMps: Vec3; cloud01: number; precipitationMmH: number; hazardIds: readonly string[]; }
interface WeatherProvider { sample(worldKey: string, latitudeRad: number, longitudeRad: number, altitudeM: number, gameTimeMs: number): WeatherSample; }
```
Contrats à réconcilier avec Architecture V12 ; pas de deuxième horloge ni de deuxième registre planétaire. Le provider est pur pour un snapshot donné ; état évolutif sauvegardé par checkpoints versionnés et événements. Les effets graphiques ne sont pas autorité gameplay.

## Budgets et dégradation
Cible candidate desktop 60 FPS : atmosphère + nuages 3 ms GPU au départ, à mesurer ; profil 30 FPS avec résolution volumétrique réduite. Calcul météo hors thread rendu, fréquence globale candidate 1 pas par minute de jeu, interpolation locale à chaque frame ; plafonner rattrapage après pause. Priorité au champ physique local, puis nuages, ombres et particules. Perte GPU : restaurer LUT et buffers depuis état CPU, sans modifier la météo.

## Lots et critères

- **ATM-01 — Audit** : Identifier horloge, météo, visions et sources existantes ; consigner chemins et SHA.

- **ATM-02 — Profils** : Valider unités, fractions, vide et provenance.

- **ATM-03 — Champ global** : Même graine et temps donnent mêmes échantillons ; raccords aux faces.

- **ATM-04 — Météo régionale** : Continuité entre tuiles et altitude ; pas de saut à la descente.

- **ATM-05 — Diffusion** : Horizon cohérent depuis orbite et sol, exposition stable.

- **ATM-06 — Nuages** : Même système visible en orbite et traversable au sol.

- **ATM-07 — Précipitations** : Pluie, neige, poussière selon profil ; réglages accessibilité.

- **ATM-08 — Pilotage** : Vent relatif correct, alertes et rentrée bornées.

- **ATM-09 — Technologies** : Effets biomask et camouflage comparés aux références.

- **ATM-10 — Écosystèmes** : Réactions cohérentes et intérieurs protégés.

- **ATM-11 — Persistance** : Rechargement et changement de vue conservent météo.

- **ATM-12 — Performance** : Mesures GPU/CPU, fallback et récupération contexte.

- **ATM-13 — Validation** : Parcours orbite-tempête-sol-retour, captures et rapport.

## Prototype et risques
Terre fictive The Isles : ciel clair, front pluvieux, descente, exploration et retour. Second corps sans atmosphère ; troisième monde toxique original. Vérifier transitions, polarité des vents, absence de NaN, reprise après interruption, absence de régression 2D. Risques : coût volumétrique, discontinuités, divergence entre rendu et physique, droits des données météo. Aucun test exécuté, aucun asset produit. Références de comparaison : Microsoft Flight Simulator, No Man’s Sky, PHG, films Predator ; captures à collecter et tracer avant certification 1:1.
