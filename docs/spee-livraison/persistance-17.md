# SPEE 17 · Galeries traversantes et migrations

## Ouvrir un autre accès

Sur un sol solide du système solaire hors Terre, **J** ouvre une galerie. Sur une exoplanète ou une lune interstellaire, utilise **B**. Descends la rampe et approche du fond. À moins de **5 m** dans le système solaire ou **3 m** ailleurs, vise vers le haut à environ **40°** et réutilise la même touche. Le viseur propose alors de relier les galeries. À l’horizontale, la même touche prolonge le tunnel.

Le forage cherche le front compatible le plus proche, à une distance de **5,4 à 30 m**. Les deux fronts doivent se faire face, chacun à moins de 20° de l’axe du raccord. Sans second front, le forage tente d’ouvrir une rampe de sortie de 19 m au-delà d’un raccord de 9 m. Sur les corps du système solaire, un raccord existant coûte 7 unités de charge et la construction avec sortie en coûte 14. En cas de refus, la charge et les galeries restent intactes.

Les arceaux cyan signalent le raccord. Les flèches au sol pointent vers l’ouverture la plus proche. La distance affichée suit l’axe du passage. La voûte reste praticable par-dessus et par-dessous. La sauvegarde enregistre les deux entrées et leur lien réciproque. Le moteur reconstitue la voûte, les murs, les flèches et les collisions à la reprise.

**Limites actuelles.** Un raccord relie deux fronts sans gravats ni [forage libre](volumes.md). Déblaye avant de relier. Chaque galerie accepte un seul raccord. Une fois reliée, elle reste traversable mais son front est fermé aux modifications. Dans le système solaire, les deux accès doivent appartenir au même secteur de chantier. La Terre reste protégée.

## Observer les échanges entre régions

Sur une exoplanète, ouvre **Faune** puis **Milieux proches**. Les arrivées et les départs entre régions apparaissent après les premiers transferts. Les deux compteurs peuvent différer près de la frontière de la zone observée. Le compteur général des migrations inclut aussi les changements de pâturage locaux.

Toutes les 16 secondes de simulation, selon un décalage propre à chaque région, les adultes éligibles comparent les pâturages voisins du même monde. Les réserves, le stress du sol, la saison, la densité et la distance influencent le départ. Un adulte en fuite, en poursuite ou déjà engagé par le joueur garde sa trajectoire. Les petits restent dans leur région. Un transfert change le pâturage de l’individu, qui rejoint sa destination à pied à partir de sa position réelle. Son âge, sa graine, son énergie et l’identité utilisée par la chasse suivent le déplacement.

Ces échanges fonctionnent aussi en orbite et dans les régions archivées. Ils restent locaux, jusqu’à 172 m du pâturage visé, avec une limite de déplacement autour de la région natale. Le mécanisme de repeuplement des milieux très appauvris reste distinct. Il peut créer de nouveaux individus. La simulation avance pendant le jeu.

## Ce que conserve la sauvegarde

| Données | Limite | Après saturation |
| --- | --- | --- |
| Régions proches | 8 × 48 animaux | Les régions éloignées passent en archive compacte |
| Archives vivantes | 12 × 48 animaux | Les sols exploités passent dans un journal séparé |
| Journal des sols | 64 régions × 27 pâturages | Le sol le plus ancien cède sa place |
| Chantiers interstellaires | 128 forages et 16 galeries | Le jeu refuse le chantier supplémentaire |
| Chantiers solaires | 128 entrées dont au plus 16 galeries et 32 fosses par corps | Le jeu refuse le chantier supplémentaire |

Le journal garde les compteurs régionaux, la réserve végétale, le stress et la matière organique sur huit bits par indicateur. À ce stade, le sol cesse d’évoluer et les animaux seront régénérés au retour. Les excavations ont leur propre registre et restent visibles après l’éviction du sol. Les anciennes sauvegardes sans raccord, origine de migration ou journal restent lisibles.

## Mesures et contrôles

| Scénario reproductible | Mesure |
| --- | ---: |
| Export avec 8 régions, 12 archives et 64 sols après 76 étapes géographiques | 156 256 octets |
| Part du journal des sols sérialisé dans ce scénario | 20 139 octets |
| Même profil avec 128 forages et 16 galeries interstellaires, 112 fosses et 16 galeries solaires | 177 893 octets sur 524 288, soit 33,9 % |
| Deux galeries courtes désaxées et leur raccord, quatre maillages | 608 688 octets de positions, normales et couleurs |

Les tailles d’export mesurent le texte UTF-8 d’un profil de test. Le nombre d’animaux varie et les autres registres de campagne peuvent occuper davantage de place. La mesure des maillages additionne les tableaux de sommets. Elle exclut les textures, le pilote graphique et les autres ressources du jeu.

Depuis la racine du dépôt, ces commandes reproduisent les mesures et la traversée. Le test Chromium fonctionne hors ligne avec WebGL. Ajuste le chemin du navigateur au besoin.

```sh
node --experimental-strip-types --test --test-isolation=none tests/spee-biosphere.test.mjs tests/spee-exo-galeries.test.mjs tests/spee-solar-excavation.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --experimental-strip-types --test tests/spee-solar-excavation-view.test.mjs
```

Le parcours WebGL sur Mars et Europe descend sous la surface, perce une seconde issue, recharge la sauvegarde sous le raccord puis ressort et revient à pied. Il vérifie aussi la reprise après un éboulement dans un forage libre. La prochaine étape consiste à tester des bifurcations à trois accès et à mesurer la mémoire graphique sur plusieurs cartes physiques.
