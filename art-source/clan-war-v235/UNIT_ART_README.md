# Unités V235 — 64 poses indépendantes

## Livraison retenue

Le 4 décembre 2026, 64 nouvelles poses ont été retenues pour quatre rôles W3.
Chaque pose est un PNG indépendant avec transparence réelle et pivot documenté.
Les personnages et leurs costumes partent des présentations natives du projet ;
les rôles démasqués deviennent ici des variantes explicitement masquées. Ce lot
ne constitue pas une reproduction canonique 1:1 certifiée.

| Rôle | Droite | Gauche | Fichiers retenus |
| --- | --- | --- | --- |
| W3-U02, Éclaireur de crête | 4 marche + 4 consultation de gauntlet (`idle`) | 4 marche + 4 consultation de gauntlet (`idle`) | 16 |
| W3-U05, Guetteur des ombres | 4 marche + 4 observation (`idle`) | 4 marche + 4 observation (`idle`) | 16 |
| W3-U09, Gardiens à disque | 4 marche + 4 garde (`idle`) | 4 marche + 4 lancer (`attack`) | 16 |
| W3-U20, Artisans d’ancrage | 4 marche + 4 inspection d’outil (`idle`) | 4 marche + 4 portage au repos (`idle`) | 16 |

Les orientations sont des générations indépendantes. Les poses de reconnaissance,
inspection, garde et observation ne sont pas déclarées attaques. Le cycle de lancer
existe uniquement pour U09 vers la gauche. Le moteur peut conserver une pose de
garde pour les autres attaques, mais ne doit pas compter ce repli d'affichage
comme une animation offensive nouvelle.

Les PNG runtime sont sous `public/game/clan-war/v235/units/<rôle>/<direction>/`.
Le manifeste `app/game/data/clanWarUnitArtV235.json` contient 16 entrées de quatre
frames chacune, avec `src`, dimensions, `rect: [0, 0, width, height]` et pivot local
pour chaque fichier. La référence corporelle vaut 470 pixels pour les planches
ordinaires et 606 pour le lancer U09 gauche, généré séparément à plus grande taille.
La marche et le lancer sont décrits à 8 images/seconde ; les poses d'attente à 4.

## Références et asymétries

- U02 : personnage supérieur central de `u01-u06.png`, ordinateur de poignet
  sur le bras gauche anatomique, sans arme ajoutée.
- U05 : personnage inférieur central de `u01-u06.png`, mantelet sombre sur
  l'épaule droite anatomique ; il apparaît au premier plan dans la vue droite
  et au-delà du torse dans la vue gauche.
- U09 : personnage supérieur droit de `u07-u12.png`, disque porté par la main
  gauche anatomique. Les premières poses de lancer droit présentaient une
  ambiguïté de bras et ont été écartées.
- U20 : personnage supérieur central de `u19-u24.png`, tablier, clé main droite
  et bobine main gauche. La version gauche finale conserve les outils bas pour
  stabiliser leur identité et leur prise.
- Les variantes masquées V234 servent de référence de style et de biomask. Les
  références officielles étudiées précédemment, dont
  [NECA Jungle Hunter](https://store.necaonline.com/products/predator-ultimate-jungle-hunter-7-scale-action-figure),
  restent un contrôle morphologique distinct de l'identité originale des rôles W3.

## Génération et corrections consignées

L'outil d'image intégré a produit 12 sorties, toutes conservées. Neuf sources
contribuent aux 64 poses retenues. Ces comptes incluent les reprises artistiques,
sans compter une correction rejetée comme contenu runtime supplémentaire.

1. U09 droite : la première rangée de lancer puis sa correction gardaient une
   ambiguïté dans le passage du disque entre bras proche et bras éloigné.
   Ces deux images sont exclues du runtime. La planche retenue fournit une garde
   cohérente, correctement nommée `idle`.
2. U09 gauche : les gestes de lancer étaient reconnaissables, mais leurs bras
   étaient trop proches des figures voisines pour une découpe géométrique propre.
   Une nouvelle rangée de quatre poses espacées a été générée. Le haut de la
   première planche reste la source de marche.
3. U20 gauche : la première sortie dupliquait une bobine et changeait la main
   porteuse dans certaines poses. Elle est exclue ; une seconde version, avec
   les outils toujours portés bas du même côté anatomique, est retenue.
4. U05 gauche : cinq poses d'observation ont été fournies dans la rangée basse.
   La deuxième, proche de la première, est écartée. Les quatre étapes retenues
   sont la garde, l'abaissement, l'observation accroupie et le retour à la garde.

U01 n'a fait l'objet d'aucune nouvelle tentative. Les refus historiques V234
restent inchangés. Aucun chemin CLI ou autre fournisseur n'a été utilisé.

## Extraction et contrôles

`extract-unit-poses.mjs` découpe géométriquement les figures avec Sharp. Il ne
recolore pas, ne redimensionne pas, ne retourne pas et ne redessine pas les images.
Les séparations sont calculées sur l'alpha réellement produit, puis contrôlées.

Commande exécutée depuis la racine du dépôt :

```bash
node art-source/clan-war-v235/extract-unit-poses.mjs
```

Le contrôle a vérifié 64 fichiers distincts et non vides, la présence de pixels
transparents, des pivots internes, et l'absence de contenu d'alpha supérieur à
16/255 sur les bords. **Tous les échantillons RGBA de chaque fichier extrait
correspondent exactement au rectangle source.** Les empreintes SHA-256, tailles,
rectangles sources, pivots, motifs de rejet et résultats sont enregistrés dans
`unit-art-audit.json`. Les prompts exacts sont dans `unit-generation-prompts.json`.

La texture RGB des pixels complètement transparents est préservée, y compris
sur la rangée de lancer espacée ; seule leur composante alpha détermine leur
visibilité dans le jeu. Aucun fond n'est retiré par seuillage improvisé.

## Limites à garder explicites

- `humanArtValidated` et `canonCertified` restent à `false`.
- Les modèles sont des créations du projet adaptées en sprites ; leurs variantes
  masquées ne remplacent pas silencieusement les présentations natives.
- Certaines franges colorées fines restent dans les pixels générés à l'échelle
  native. Le recadrage préserve ces pixels ; il ne constitue pas une retouche
  artistique.
- Les vues sont latérales gauche/droite. Elles ne couvrent pas les huit directions
  d'un jeu RTS complet.
- Il s'agit de cycles courts à quatre poses. Les impacts, blessures, chutes,
  attaques de chaque rôle et actions de travail détaillées restent incomplets.
- Cette vérification de fichiers n'atteste pas à elle seule le rendu navigateur,
  le comportement de combat, les performances ou une publication.

Ce sous-lot ne modifie aucun manifeste V234, moteur ou renderer. L'intégration
fonctionnelle des PNG indépendants est effectuée séparément.
