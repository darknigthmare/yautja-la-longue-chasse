# SPEE 19 · Boucles souterraines et refuges

## Rejoindre une galerie voisine

Sur Mars par exemple, perce deux [paires de galeries reliées](persistance-18.md), parallèles, séparées de 25 mètres. À pied, dans le premier tunnel, place-toi entre les arceaux ambrés, 15,5 mètres après le début de la descente. Vise le mur du côté du second tunnel. Si le tracé est libre, un percement relie les deux voûtes. Suis les repères verts jusqu’à l’autre galerie. Fais de même sur l’autre rive des deux raccords. Tu peux désormais faire le tour complet sous la roche.

| Action | Système solaire hors Terre | Monde interstellaire |
| --- | --- | --- |
| Relier deux galeries voisines | **O**, 9 unités de charge | **I** |
| Ouvrir une nouvelle issue en surface | **J** | **B** |
| Faire tomber la voûte du raccord central | **L** | **Retour arrière** |
| Déblayer à moins de 5 m | **N** | **G** |

Les deux galeries doivent déjà posséder un raccord central. Chaque galerie accepte deux liaisons latérales, dans des parois libres. La visée choisit le passage compatible le plus proche. La portée maximale est de 40 mètres entre les parois. Les tracés obliques sont tolérés si les fenêtres restent face à face. Les croisements à travers une autre galerie, les fosses et les emprises protégées empêchent le percement. La Terre reste protégée.

L’effondrement coupe le raccord dans les deux sens. Le relevé recalcule les accès, les boucles et la distance de sortie en suivant le réseau encore praticable. La liaison possède un sol, des parois et une voûte continus sans ouverture en surface. Chaque extrémité conserve les coordonnées de l’autre dans la sauvegarde. Les anciens tunnels restent valides. Une liaison orpheline ou contradictoire empêche l’import.

## Observer la vie après un effondrement

Sur un monde interstellaire habité, une chute de roche affecte les plantes dans un rayon de 95 mètres. Les animaux à moins de 82 mètres cherchent un refuge, y compris dans les régions chargées voisines. Ils partent de leur position courante, gardent leur identité de chasse et se déplacent même si le joueur reste sous terre. L’alarme dure au maximum vingt secondes de simulation. Le déblaiement ne restaure pas instantanément le pâturage.

Le bilan de la biosphère indique les départs après éboulement, la génération des individus proches et la reprise du couvert. Les jeunes suivent leur parent nourricier, qui partage une partie de son énergie. Tant que les liens sont connus, ce parent et ses descendants directs ainsi que deux jeunes du même parent ne se reproduisent pas ensemble. Leur identité et cette filiation persistent dans les régions actives et les archives compactes. Deux des 48 places de chaque région restent disponibles pour le retour des prédateurs quand le troupeau se multiplie. Une nouvelle meute doit encore trouver suffisamment de proies et un refuge hors de vue.

Après une perturbation, les plantes pionnières précèdent la reprise puis le couvert régénéré. Le climat, la matière organique et le stress du sol modifient la vitesse de croissance et la nourriture disponible. La teinte et la taille de la végétation réagissent sur le terrain. La forêt ancienne conserve ses supports d’escalade. Le type climatique global de la planète reste stable.

Le calcul utilise les secondes jouées. Les huit régions actives ou récentes et les douze archives compactes gardent les individus. Le journal garde les sols de 128 régions, puis un historique supplémentaire de 384 régions au plus dans la limite de 128 Kio. Les traces d’un forage sont prioritaires lors d’une éviction. Le couvert modifié est conservé sur huit bits par parcelle. À cette distance, le retour de la population repose sur les effectifs et les ressources disponibles. Les individus et leurs liens de parenté ne sont plus suivis séparément.

## Contrôles reproductibles

- `tests/spee-solar-excavation.test.mjs` construit un circuit sur Mars, coupe une branche, reprend au milieu d’une traversée, contourne les gravats et rétablit la boucle.
- `tests/spee-exo-galeries.test.mjs` couvre les raccords obliques sur Nivalis, la continuité de la collision, la reprise et la géométrie des ouvertures.
- `tests/spee-solar-excavation-view.test.mjs` contrôle dans Chromium le rendu WebGL, le passage à pied et la reprise dans le couloir.
- `tests/spee-exo-habits.test.mjs` suit la coexistence des meutes et des troupeaux pendant 1 500 secondes de jour puis 900 secondes de nuit.
- `tests/spee-biosphere.test.mjs` vérifie les déplacements, les naissances, le partage de nourriture, les archives et la croissance du couvert après éviction.

Sur cette livraison, les quatre suites de simulation réunissent 78 essais réussis. L’essai WebGL supplémentaire couvre Mars et Europe dans Chromium à 640 × 360 pixels. L’export du scénario avec 128 forages interstellaires, 112 fosses solaires et les galeries des deux environnements occupe 211 424 octets sur 524 288 disponibles. Cette mesure concerne le scénario testé. La population et le contenu du journal peuvent faire varier la taille d’une partie.
