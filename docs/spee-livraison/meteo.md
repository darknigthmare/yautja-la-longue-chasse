# SPEE · Météo de surface et son

La météo suit la date de mission. À coordonnées, biome, altitude de site et heure identiques, la même version du jeu retrouve les mêmes valeurs, y compris après un changement de vue ou un rechargement. Les conditions sont synthétiques. Le jeu ne télécharge aucune prévision et n’utilise pas l’horloge de l’ordinateur pour faire évoluer le temps pendant une pause.

## Conditions à essayer

Les heures indiquées sont celles de la scène, en UTC. Un voyage avance la date avant l’arrivée.

| Site | Date et heure de mission | Conditions attendues |
|---|---|---|
| Verdant et Monaco | 20 mars 2026 à 13 h | Départ dégagé avec des rafales inférieures à 7 m/s pendant 40 minutes simulées |
| Verdant | 20 mars 2026 à 16 h 55 | Orage et pluie soutenue, éclair vers 16 h 55 min 15 s |
| Monaco | 21 mars 2026 à 05 h 15 | Pluie |
| Brooks Range | 21 mars 2026 à 05 h 15 | Neige |
| Mars, Jezero | 20 mars 2026 à 20 h 40 | Poussière dense |
| Titan, plaine de Huygens | 20 mars 2026 à 19 h 45 | Pluie de méthane |
| Vénus, plaine de Venera 13 | 20 mars 2026 à 13 h | Brume dense |

## Comment le jeu calcule la météo

`weather(site, jd)` dans `app/game/spee/weather.ts` superpose des ondes lentes et des variations régionales plus rapides sur les trois coordonnées d’une sphère unitaire. Les systèmes évoluent en heures, les averses locales en minutes et les rafales en secondes. Une phase stable dépend du corps céleste. Une avance fixe de sept heures appliquée aux fronts synthétiques maintient les deux approches de référence dégagées au début de la mission. La date astronomique, la direction du Soleil et les mouvements des astres restent inchangés.

Le champ est continu à l’antiméridien et au changement de jour. Les pôles utilisent le méridien zéro. Le découpage en catégories change par seuil. Le calcul choisit les conditions à l’origine du site et les applique au secteur de jeu. Un changement de biome ou d’altitude de référence peut également modifier les conditions.

| Valeur | Interprétation |
|---|---|
| `windX`, `windZ` | Composantes du mouvement de l’air, positives vers l’est et le sud respectivement, en m/s |
| `gust` | Vitesse de pointe estimée en m/s, supérieure ou égale à la vitesse du vent |
| `temperature` | Température locale indicative en kelvins |
| `visibility` | Portée visuelle indicative en mètres, plafonnée à 200 km |
| `cloud`, `fog`, `dust`, `precipitation` | Intensités normalisées de 0 à 1 servant au rendu et au mixage |
| `lightning` | Intensité instantanée de l’éclair, de 0 à 1, répartie sur 0,84 seconde de mission |
| `kind`, `name` | Catégorie dominante et libellé français |

Sur Terre, le biome règle l’humidité de base et une partie du bilan thermique. La latitude, la déclinaison solaire et l’exposition locale font varier la température avec les saisons et l’heure. L’altitude de référence du site applique un gradient simplifié de −6,5 K/km. Les altitudes orthométriques des fichiers HGT ne modifient pas cette référence. La pluie passe en neige sous 273,15 K. Un front chaud suffisamment humide peut produire un orage. Une enveloppe d’éclair revient environ toutes les 23 secondes de mission pendant un orage intense.

Sur Mars, les particules proviennent de la poussière. Sur Vénus, les nuages élevés ne produisent pas de pluie au sol. Sur Titan, la pluie est du méthane. Les atmosphères ténues de Pluton et Triton permettent un vent et une faible brume. Les corps traités comme dépourvus d’atmosphère n’ont ni vent, ni couverture nuageuse, ni poussière en suspension, ni précipitations. Leur température de référence décrit la surface.

## Pilotage et écoute

Pendant la translation manuelle, le pilote subit une petite dérive horizontale dans le sens du vent. La correction est plafonnée à 3 m/s. Le maintien stationnaire et le guidage vers l’aire de pose compensent le vent. Les [profils de vol](mondes.md) gardent leur propre température hydrostatique pour calculer la densité et la traînée.

Le niveau et le panoramique du vent tiennent compte de la vitesse horizontale de l’appareil par rapport à l’air. Une couche de bruit filtré distingue pluie, neige et poussière. Le son extérieur s’atténue dans la cabine et disparaît dans le vide. L’effet de la météo de surface sur le son décroît entre 800 m et 4 000 m au-dessus du terrain. Le tonnerre commence 0,65 seconde après la détection de l’éclair. Le retard est un choix de mixage. Il ne mesure pas la distance à la décharge.

Le guidage donne un signal stéréo vers l’aire de pose ou vers la rampe au retour. En fin de descente, la cadence augmente sous 16 m. Le pisteur confirme chaque indice par deux notes centrées après sa détection. Le son ne révèle aucune direction de piste avant la découverte. La scène utilise au plus seize sources logiques, dont sept couches continues, quatre canaux ponctuels de deux couches et une balise mono. La désactivation du son arrête aussi les signaux différés.

## Portée et vérification

Cette passe couvre des éléments de [V2.2](../spee/SPEE_Atmospheres_V22.md), [V2.4](../spee/SPEE_Biomes_V24.md), [V2.7](../spee/SPEE_Audio_V27.md) et [V7.9](../spee/SPEE_Evenements_V79.md). Elle n’intègre pas de prévision météorologique mesurée, de calcul de circulation océanique, de pluviométrie en mm/h, de réponse écologique persistante ou de dégâts de catastrophe. Les fronts se reconstruisent à la demande sans journal d’événements ni récompense automatique. Le rendu de nuages à grande distance reste illustratif. La visibilité du modèle ne fixe pas la distance de rendu du GPU.

Depuis la racine du dépôt, ces commandes contrôlent les profils et le mixage.

```sh
node --experimental-strip-types tests/spee-weather.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --experimental-strip-types tests/spee-audio-weather.test.mjs
```

Les cinq tests météo couvrent la reproductibilité, les raccords temporels et géographiques, les sept catégories, le vide, les deux approches de référence et le pilotage. Le test Chromium utilise un vrai contexte Web Audio et un analyseur. Il vérifie le changement de côté de la balise, trois confirmations d’indices, la pluie, le tonnerre, le nombre de sources, le silence en pause, la reprise sans répétition des événements ponctuels, le vide et la fermeture du contexte. Il ne mesure pas la latence du périphérique ou la qualité d’écoute sur haut-parleurs.
