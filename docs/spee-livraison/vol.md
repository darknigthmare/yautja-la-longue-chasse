# SPEE · Trajectoires et horloge

## Vol guidé

L’orbite de départ est à 408 km, indépendamment du zoom sur la carte. Le calcul du [couloir orbital](../../app/game/spee/physics.ts) utilise des mètres, des secondes et le paramètre gravitationnel terrestre de 3,986004418 × 10¹⁴ m³/s². Le rayon moyen de 6 371 km sert au calcul dynamique approché. Les positions de rendu repassent sur l’ellipsoïde WGS84. Les altitudes orthométriques SRTM sont des approximations pour le profil atmosphérique. Le repère tangent local reste attaché à la destination.

Un arc motorisé de 420 s relie l’orbite à 120 km. La vitesse angulaire initiale correspond à une orbite circulaire prograde corrigée de la rotation terrestre projetée à la latitude du site. La vitesse relative horizontale décroît sur un grand cercle. Une interpolation cubique de l’altitude annule la vitesse verticale aux extrémités. L’arrivée se fait au-dessus du secteur choisi. Pour annuler à grande vitesse, l’appareil termine le freinage puis accélère en sens sortant. La montée utilise un arc vers l’est. Le vaisseau de clan affiché dans la vue solaire sert de repère indépendant. Le jeu ne résout pas un rendez-vous entre les deux orbites.

Sous 120 km, l’intégration utilise la gravité centrale, une traînée quadratique et un contrôleur vertical de poussée. Les couches de l’atmosphère standard 1976 sont évaluées en altitude géopotentielle jusqu’à 84,852 km. Au-dessus, la densité suit une extension exponentielle jusqu’à 120 km. Le taux de chauffe est un indice visuel borné entre 0 et 100. Le système ne modélise pas les vents réels, la consommation de carburant, les dommages thermiques ni les limites physiologiques.

| Équipement de jeu | Masse | Surface de traînée Cd × A | Vitesse de consigne maximale | Transition |
|---|---:|---:|---:|---|
| Vaisseau | 18 600 kg | 14,5 m² | 2 400 m/s | Vol libre à partir de 42 m de dégagement |
| Capsule | 930 kg | 5,7 m² | 440 m/s | Séparation nominale à 15 600 m |
| Harnais et chasseur | 185 kg | 0,87 m² | 95 m/s | Saut à 3 600 m, rétropropulsion dans les 340 derniers mètres |

Ces performances sont des hypothèses de jeu. Le contrôle automatique limite aussi la consigne selon la densité et la distance de freinage. Une couche nuageuse procédurale dissimule le passage de la caméra orbitale à la scène de proximité à 20 km. Le [déploiement 3D](deploiement-visuel.md) et les collisions utilisent la même échelle métrique.

## Pilotage et récupération

Le vol local utilise une commande horizontale assistée, avec des vitesses de 14 et 38 m/s. Le guidage revient à une aire reconnue. Une entrée manuelle rend la main au pilote. L’assistant protège du relief et des toits. L’atterrissage teste les obstacles, l’eau et le dénivelé dans le périmètre de l’appareil. La validation précède la sortie à pied.

Un rappel valide une aire avant de calculer la montée de dégagement, la translation et la descente du vaisseau. Une demande annulée inverse ce chemin. Le crochet s’abaisse pendant trois secondes puis la charge monte pendant trois secondes. La récupération en capsule ramène le même module. Le retour par la rampe et l’extraction à distance conservent le même manifeste d’expédition.

## Temps et reprise

Le sélecteur **Temps réel ×1** conserve un pas de 1/60 s par tic. Le mode accéléré effectue 1, 4, 10, 20, 36 ou 64 pas selon la hauteur. **F** quadruple temporairement ce nombre. Le temps simulé s’arrête au changement de phase. Le premier relevé automatique de Monaco atteint le vol libre en 560,6 secondes physiques dans les deux réglages. Le test compare la vitesse à chaque instant physique commun. Ce chiffre est une durée de simulation. Une machine saturée peut afficher le parcours plus lentement.

Le journal et la charge du masque sont séparés de l’horloge de prévisualisation astronomique. Les anciens fichiers du catalogue v1 sont contrôlés avant migration. Le zoom historique est remplacé par l’altitude d’orbite dans les états orbitaux. La première écriture conserve la révision précédente. Il n’y a pas de progression hors connexion.
