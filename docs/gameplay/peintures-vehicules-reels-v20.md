# V20 — Personnalisation des véhicules possédés (atelier des Forges)

**Yautja — La Longue Chasse** · PR #269 · décembre 2026. **Statut : code intégré sur branche de travail, recette GitHub et navigateur à vérifier avant fusion.**

## Objectif et limites d'identité

La fabrication de la selle V19 concerne une monture possédée. La V15 des livrées de vaisseaux lie désormais un pigment à un reçu de coque personnelle. V20 étend ce principe aux **machines inscrites dans le registre du garage natif `mobilityV1`**, sans inventer des véhicules depuis un menu cosmétique.

**Limite actuelle du moteur :** le registre `OwnedMobility` permet **au plus un exemplaire par `id` de modèle**. Une moto déjà acquise par achat, quête, remise de formation ou pacte de Sevrak reste un unique enregistrement, avec ses propres statistiques. Ce lot n'implémente pas deux motos identiques possédées simultanément. La future version multi-instances devra attribuer un ID physique stable puis migrer l'actuelle sauvegarde sans créer un double véhicule.

## Boucle de gameplay intégrée

1. Obtenir **réellement** un véhicule (achat autorisé, récompense de quête validée, remise de formation, exploitation légitime du garage). Un modèle affiché au catalogue, un prêt ou un engin d'escorte ne suffisent pas.
2. Revenir aux **Forges** : permis et rang requis selon l'engin, véhicule au garage et non en course, aucune dette de remorquage, aucune chevauchée active ; session du jeu contrôlée par `GameClient`.
3. Prévisualiser les trois zones proposées de peinture : `body` (carrosserie), `trim` (carénage/liserés), `signal` (feux). Six presets originaux, couleurs hexadécimales indépendantes ; `null` conserve le graphisme d'origine. Le configurateur est **cosmétique**, distinct du chantier de modules.
4. Appuyer sur « Appliquer sur ce véhicule ». Le réducteur `actMobility` exige le même propriétaire, la **révision** courante, le modèle réellement présent, le coût strict de **18 Marques** (montant original de balance, non canon), un changement effectif et trois pigments valides.
5. Le **même commit de campagne** met à jour `mobilityV1`, son `revision`, le cumul `spentMarks` et les Marques disponibles. La réapplication identique refuse le débit et la duplication ; la remise aux couleurs d'origine est elle aussi un service de peinture.
6. Sur la **piste de conduite existante**, la teinte `body` utilise le filtre 2D et les zones `trim` et `signal` sont montrées sous forme d'accents SVG originaux. Les convois **empruntés** et les PNJ ne reçoivent pas cette livrée individuelle.
7. Le **registre de propriété** indique que cet exemplaire a été peint, en conservant séparément sa provenance réelle d'achat ou de récompense.

## Schéma sauvegardé (additif V1)

Dans chaque véhicule existant, le champ facultatif `liveryV20` :
```ts
type VehicleLiveryV20 = {
  body: string | null;
  trim: string | null;
  signal: string | null;
};
```

Le jeu **ne migre pas arbitrairement** une vieille partie sans peinture : les anciennes lignes à sept champs demeurent valides. Une nouvelle ligne ne comporte pas `liveryV20` avant un vrai service. Un retour à `{body:null,trim:null,signal:null}` supprime le champ ; les couleurs originales restent celles de l'image native.

Le validateur `inspectMobilityLedger` contrôle :
- exactement les sept champs historiques plus **l'unique champ facultatif `liveryV20`**, sans autres clés arbitraires ;
- modèle connu, autorisé, acquis, et jamais une monture ;
- trois zones obligatoires, `null` ou chaîne `#RRGGBB` ; aucune URL, CSS, script ou palette de propriété fictive ;
- unicité par `OwnedMobility.id` ; pas de deuxième instance générée lors de la peinture.

Les autres champs **ne changent jamais** : `acquiredBy`, `condition`, `energy`, `distance`, `bond`, `upgrades`, `active`, `forgeDelivery`, `serpentHuntRewardV1`, `trophyHallRefit`. Le jeu ne confond pas la teinte avec un bonus de blindage ou de vitesse.

## Art actuel et art restant

L'aperçu utilise **un SVG échantillon** et un filtre sur la sprite existante. Il ne garantit pas une carrosserie subdivisée en trois parties ni une fidélité photographique. La véritable future production **1:1** doit créer, par véhicule source (films, comics, PHG, NECA, créations originales), les pièces : cadre/châssis, selle, supports de cargaison, roues ou réacteurs, tuyères, lumières, ailettes, harnais, poussières, dommages et accessoires. Chaque pièce a une perspective, des dimensions relatives, des pivots avant/arrière, des clips 2D et des animations d'usure. Les rendus doivent être contrôlés par référence avant intégration runtime.

## Tests de recette

- **[Tests V20](../../tests/mobility-vehicle-livery-v20.test.mjs)** : coût et revision, un seul véhicule, sauvegardes anciennes, teintes forgées, mauvaise campagne, dette et sortie active, revente impossible, reset d'origine et stats intactes.
- **[Workflow GitHub](../../.github/workflows/yautja-vehicle-livery-v20.yml)** : les tests V20 plus les tests du refroidisseur de V13, TypeScript complet et lint des nouveaux composants.
- À tester manuellement sur web : acheter la moto, la peindre, sortir en piste, sauver/charger, toucher/caméra, conduire une moto prêtée, modifier le garage dans deux onglets, importer ancien registre, revenir au modèle d'origine. Une CI verte n'est pas une preuve de QA visuelle ni de fidélité 1:1.

## Chantiers complémentaires, non réalisés par V20

| Priorité | Domaine | Implémentation future |
| --- | --- | --- |
| P0 | Identité physique | Acquérir deux exemplaires du même modèle avec `instanceId` stable, reçus distincts, garantie anti-doublon et garage à emplacements |
| P0 | Méthodes d'acquisition | Débloquer certains pigments par vraies quêtes/événements/chasses, sans contournement du marchand physique ; suivre leur provenance et leurs frais |
| P1 | Matériaux | Pigments réellement forgés contre matériaux CL7/CL15, bois, métal ou trophys admissibles plutôt que paiements uniquement |
| P1 | 1:1 par pièce | Texture et maillage 2D des panneaux individuellement recolorables, suspensions, réacteurs et équipements, sur les véhicules de chaque source |
| P1 | Damage & corps | Éraflures et pièces abîmées cohérentes avec `condition`, mécanismes de remplacement sans réparations gratuites |
| P1 | Économie Clan Ship | Atelier mobile collectif, coûts et personnel validés par mandat distinct du garage du joueur |
| P0 QA | Sauvegarde/compatibilité | CI complète, QA navigateur et rapprochement des assets du référentiel des 50 modèles avant publication |

**La V20 est une couche de couleur réelle, payée et persistante. Ce n'est pas une nouvelle mécanique de combat ni un sprite de film.**
