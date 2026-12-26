# SPEE 20 · Ordres au faucon et équipement d’expédition

## Commandes de terrain

En chasse à pied sur une exoplanète, **7** soulève le couvercle du bracelet. **Tab** ou le bandeau change de page en gardant la position du doigt. Les deux premières pages restent dans leur ordre d’origine. Sur **Expédition**, un chiffre ou un toucher envoie l’ordre et referme le couvercle. **8**, couvercle fermé, répète la dernière commande. Le temps continue de passer pendant la lecture.

| Touche | Geste | Conséquence |
| --- | --- | --- |
| 1 | Viser une proie digne à moins de 23 m | Une cosse inflige 22 points de dégâts et retient jusqu’à 1,35 s. Les petits et les cibles protégées sont épargnés. |
| 2 | Regarder vers les traces à dissoudre | La brume agit à 10 m devant toi dans un rayon de 7 m. Un trophée de valeur en attente bloque la décharge. |
| 3 | Approcher une proie déjà immobilisée à moins de 4 m | Les menottes prolongent la contention jusqu’à 9 s. Répéter pour libérer. Blesser une proie entravée peut hâter sa libération. |
| 4 | Déposer un brouilleur | Le dispositif perturbe les tirs des bannis dans sa zone de 12 m. Le faucon perd aussi son balayage lorsque son centre de vol y entre. Durée de 22 s. |
| 5 | Ouvrir la mallette | Les traces proches disparaissent à 16 m et l’odeur est masquée pendant 13 s. |
| 6 | Allumer un foyer | Abri de fortune pendant 67,5 s. Le bruit près de la braise peut alerter un prédateur. |
| 7 | Poser l’émetteur | À moins de 4 m, deux unités de charge sont transférées toutes les 0,2 s. Réserve totale de 48. Le reprendre ne remplit pas sa cellule. |
| 8 | Reconnaître | Le centre de vol rejoint le point visé à 64 m. L’orientation est celle du masque au moment de l’ordre. |
| 9 | Escorter | Le centre suit un point 10 m devant toi. Changer de cap modifie la trajectoire. |
| 0 | Surveiller | Le centre s’arrête à sa position du moment et le faucon réduit son orbite à 5 m. |

## Préparer une embuscade

Lance d’abord le faucon avec **6** dans *Machines*. Donne l’ordre de reconnaissance, laisse passer la première marque puis choisis la veille. Le centre se déplace à 18 m/s. Le masque affiche la consigne, les marques actives et les secondes restantes. Les ordres ne rallongent jamais le vol de 55 s et la remontée finale bloque les nouveaux ordres.

Un émetteur, une braise ou un brouilleur a besoin d’un sol dégagé. Renaître ailleurs ou remonter à bord ne transforme pas ces appareils en équipements permanents. Les réserves et les objets déployés vivent le temps d’une sortie, comme les machines des deux premières pages. Poser un second exemplaire près du premier replie celui qui est déjà au sol. Le brouilleur est récupérable. Une braise ou une cellule entamée est consommée.

## Provenance et vérification

Le relevé des objets manquants vient des [outils de chasse](../campagne/SPEE_RELIQUES_20261223.md) et le comportement initial du faucon des [technologies](../campagne/SPEE_TECHNOLOGIES_20261222.md). Le clan confie à son atelier les attaches, la signalétique, les durées, les portées et les compromis de cette adaptation. Les volumes lumineux servent de repères de jeu. Aucun modèle de cinéma ni signe de rang supplémentaire n’est revendiqué. La [relecture culturelle](../campagne/culture-yautja/RELECTURE_DES_CREATIONS.md) guide la distinction entre matériel, mérite et trophée.

Les tests de règles de `spee-exo-tech` vérifient les protections, la dépense de charge, les marques, le nettoyage et la libération. Pour rejouer la partie sur une copie de test, générer les deux fichiers puis lancer Chromium sur la version autonome locale.

```sh
export SPEE_QA_WORLDS=/tmp/mondes.json SPEE_QA_FIELD=/tmp/pied.json
node --experimental-strip-types --test tests/spee-system-memory.test.mjs
node scripts/qa-spee-expedition.mjs out/spee/SPEE.html
```

Le parcours navigateur contrôle l’import, le menu sur deux largeurs, les trois ordres et les cinq appareils utilisables en terrain libre. La cosse et les menottes sont vérifiées dans les rencontres simulées.
