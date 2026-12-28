# SPEE 20 · Secours sur les flancs du vaisseau-mère

## Partir de la trappe

Suis la [sortie sur la dorsale](bord-19.md) jusqu’au caisson. Le vaisseau doit être en vol libre, la relève au poste, le joint posé et le sas décompressé. Emporte des renforts si tu veux réparer une avarie.

Sur la trappe, verrouille les semelles et garde au moins 30 secondes d’air. Choisis **G · Bâbord** ou **F · Tribord**. La caméra s’oriente vers l’aile. Avance avec **Z** ou **W**, recule avec **S** et utilise **Maj** pour courir. La souris règle le regard. **V** alterne la vue derrière le personnage et celle du masque. La flèche de la combinaison donne la direction du prochain objectif.

Les distances sont mesurées le long du rail depuis la trappe. La pente change au passage des membrures et à l’approche des ailes. La caméra, le personnage et ses appuis suivent le relief et le roulis du vaisseau.

| Repère | Bâbord | Tribord |
| --- | ---: | ---: |
| Harnais du blessé | 46 m | 63 m |
| Prise du canon | 92 m | 92 m |
| Prise du propulseur | 152 m | 152 m |
| Butée de marche | 169,17 m | 169,17 m |

## Ramener les deux blessés

1. Un secouriste identifié en turquoise part sur la voie voisine. Rejoins le premier anneau. Si tu arrives avant lui, attends **Secouriste en position**.
2. Garde tes semelles verrouillées, à moins de 1,85 m du repère et à 0,35 m/s au plus. Presse **E** une fois. Reste immobile trois secondes. Si tu bouges trop tôt, reprends le déverrouillage.
3. Le secouriste ramène le blessé vers le caisson. Tu peux continuer jusqu’aux prises. La combinaison indique la distance restante du remorquage. Le secours compte à l’arrivée du blessé à bord.
4. Si tu rappelles les deux chariots avant la libération du harnais, tu pourras revenir le chercher. Après la libération, le rappel accélère le remorquage. Chaque blessé ne compte qu’une fois. L’autre flanc a sa propre intervention.

## Entretenir les ailes

À chaque prise, arrête-toi dans l’anneau et presse **E**. Le contrôle dure trois secondes. Vérifier les deux prises d’une aile ajoute 15 secondes à la réserve de la **prochaine sortie**. L’autonomie passe de 150 à 165 puis 180 secondes. Changer de voie à la trappe ne rend pas d’air.

La combinaison affiche l’état de chaque circuit. Si une pièce contrôlée est endommagée, presse à nouveau **E** pour la restaurer à 100 % avec un renfort. Cette action cible uniquement le canon ou le propulseur de cette aile du vaisseau-mère. Les autres avaries et la navette gardent leur état. Une prise intacte ou un échec d’écriture du registre des avaries ne coûte aucun renfort.

## Quitter l’appui et rentrer

**B** libère les semelles sur une longe locale de 4 m. **Espace** monte, **C** descend, **Maj** freine et **H** annule la dérive. Reviens à 50 cm ou moins de la voie et presse **B** avant toute intervention.

Pour rentrer à pied, retourne à la trappe une fois le secouriste revenu. **E** raccroche la longe centrale, puis **E** permet de passer au caisson. **R** ou **X** lance le rappel des deux chariots. Le rappel automatique réserve le trajet du chariot le plus éloigné à 6,5 m/s, avec huit secondes de marge. Repressurise le sas avant de reprendre les commandes.

## Sauvegarde et périmètre

La sauvegarde d’expédition conserve la voie, l’appui ou le point d’ancrage, la vitesse, l’air, le travail en cours, la position du secouriste, le remorquage et le bilan des deux ailes. Les parties antérieures restent lisibles. Le registre local des avaries des vaisseaux reste séparé de l’export de l’expédition.

Cette sortie couvre la dorsale et deux voies courbes jusqu’aux ailes. La longe garde le joueur dans le couloir de maintenance. Le secouriste utilise sa propre voie et les deux incidents sont scénarisés. Il reste à ouvrir la face ventrale et à gérer des itinéraires d’évacuation alternatifs.

## Vérifier

Avec les dépendances du dépôt installées, exécute les tests ciblés. Pour le parcours Chromium, indique le fichier autonome déjà construit et, si nécessaire, le chemin du navigateur dans `SPEE_QA_CHROMIUM_PATH`.

```sh
node --experimental-strip-types --test --test-isolation=none tests/spee-clan-watch.test.mjs tests/spee-star-damage.test.mjs
SPEE_QA_FLANK=1 node scripts/qa-spee-coque.mjs out/spee/SPEE.html
```

Le parcours Chromium ajoute le secours à bâbord, la reprise et les deux prises au trajet de la dorsale. Les tests de simulation couvrent aussi tribord, la longe locale, le rappel anticipé et les réparations ciblées. Le contrôle géométrique échantillonne les deux ailes tous les deux mètres sur trois lignes. Le dégagement vertical minimal observé est de 1,37 m sur le modèle actuel.

Le relief suit la coupe du [modèle du vaisseau-mère](../../app/game/spee/Carrier.ts) à 120 m sur son axe longitudinal. L’équipe reprend la silhouette en combinaison déjà utilisée sur la dorsale, issue de [createHunter](../../app/game/spee/models.ts). Les rails, le chariot, les balises et leurs couleurs sont des interprétations propres à cette mission.

Les intentions viennent du [programme des intérieurs](../spee/SPEE_NMS_Contenu_Vaisseaux_Interieurs_V120.md) et de la [vie de bord](../spee/SPEE_Vie_Bord_V77.md), notamment SHIPINT12-12, 18, 19, 22 et 24 et SHL-09. Les deux interventions, les distances et les durées sont des créations de jeu, sans modification de l’honneur. Voir la [relecture culturelle](../campagne/culture-yautja/RELECTURE_DES_CREATIONS.md).
