# Atelier biomask : contrôle final après les raccords XY

Cette exécution reprend les neuf scénarios après la mise à jour des sockets et des raccords XY indépendants. Les 834 empreintes du rapport ont été comparées aux fichiers de travail après sa fin : aucune différence.

## Fonction disponible

Les aperçus de la personnalisation du jeu et de l’exercice de personnalisation de la page développeur utilisent maintenant `BiomaskInspectionPreviewV1`.

- L’ouverture du tiroir **Masque**, l’action **Ajuster le biomask sur cette tête**, le changement d’une tête ou d’un masque modulaire et un réglage de raccord activent l’examen sur l’anatomie seule.
- **Anatomie seule** masque les couches d’équipement séparées. **Comparer avec l’équipement** les rétablit à la même pose et au même avancement. La tenue de la sauvegarde reste conservée.
- **Examiner le visage sans masque** retire temporairement le biomask tout en gardant l’inspection anatomique. Une sélection sans masque affiche un état explicite.
- Le lecteur donne accès aux sept poses existantes du rig : repos, marche, course, saut, chute, escalade et geste de prélèvement. Le curseur, la lecture et la pause restent locaux à cet aperçu. Il ne s’agit pas de sept animations nouvellement dessinées.
- Les actions non cycliques s’arrêtent à leur fin et peuvent être rejouées. Le lecteur ne démarre pas automatiquement ; quitter l’onglet le met en pause.
- L’horloge ne remonte pas dans `GameClient` : seule la petite branche d’aperçu reçoit ses mises à jour. Les transformations utilisent le vrai `HunterRigPreview`.
- Les avertissements de pièces contenant déjà un vêtement, un casque ou une sous-couche mécanique suivent les pièces choisies. Ils n’inventent pas l’anatomie cachée.

Dans la personnalisation principale, le cadrage et les commandes sont replacés dans le flux de la page : l’ancien calque de caméra absolu ne peut plus recouvrir les nouveaux boutons. La vue arrière conserve son comportement antérieur.

## Preuve d’interaction

[`report.json`](report.json) consigne **9 scénarios réussis**, sous Chromium `158.0.8127.0`, à une largeur de **390 px**, avec préférence de mouvement réduit. Les **834 empreintes de sources** concernent les fichiers de travail utilisés, au-dessus du commit de départ `5196cffc3432e436d65390d0781ba91be5de38f3`.

Le montage utilise réellement `DevAppearanceExercise`, `HunterLookBasics`, `HunterPieceForgeV146`, `BiomaskFitEditorV1`, `BiomaskInspectionPreviewV1` et `HunterRigPreview`. Les scénarios contrôlent :

1. l’ouverture du tiroir Masque sans écriture de sauvegarde ;
2. un réglage de raccord conservant le masque sélectionné et l’équipement enregistré ;
3. pose, avancement, deux profils, comparaison équipée, lecture et pause sans écriture ;
4. l’inspection du visage découvert puis le retour du biomask ;
5. l’aperçu d’un réglage dans la forge avant sa confirmation ;
6. le verrouillage des commandes et leur largeur mobile ;
7. une sélection native sans biomask ;
8. le corps modulaire Spiked Tail, son masque réel, son retrait et son rétablissement ;
9. les sept sélecteurs de pose et l’arrêt/rejeu du geste non cyclique.

**Cette preuve porte sur les interactions.** Les 120 chemins d’images reçoivent volontairement un PNG synthétique de 1 × 1 pixel. Aucun cliché artistique n’est produit par ce montage. Il ne prouve ni la fidélité des sprites, ni les contacts avec l’armure, ni le parcours complet d’une campagne dans `GameClient`. Les essais avec les images originales et la comparaison DOM/Canvas restent des preuves distinctes.

Aucune erreur JavaScript, requête échouée ou réponse HTTP en erreur n’a été observée dans cette exécution.

## Reproduction

```bash
BIOMASK_WORKBENCH_QA_LAUNCH_CONFIG=/chemin/vers/chromium-launch.json \
BIOMASK_WORKBENCH_QA_OUTPUT=production/biomask-fit-v1/workbench-nouvelle-execution \
node --max-old-space-size=512 scripts/qa-biomask-workbench-v1.mjs
```

Le fichier de lancement contient `executablePath` et `args`. Le dossier de sortie doit être neuf ; une preuve existante n’est jamais écrasée.

## Contrôle statique

Le lint des cinq fichiers de composant/recette, détaillé dans [`lint-components.json`](../workbench-20261210-final/lint-components.json), réussit sans diagnostic : **5,36 s**, mémoire maximale **564 156 Kio**. Les deux essais incluant également le très grand `GameClient.tsx` ont épuisé les tas V8 de 1 536 puis 3 072 Mio avant de rendre un verdict. Le second journal et ses mesures sont conservés dans [`lint-with-gameclient-interrupted.json`](../workbench-20261210-final/lint-with-gameclient-interrupted.json) et [son journal](../workbench-20261210-final/lint-with-gameclient-interrupted.log). Ce dossier ne prétend donc pas valider le lint intégral de `GameClient`.

Le typage global et les vérifications d’intégration de la PR sont consignés séparément par le contrôle final de la branche.
