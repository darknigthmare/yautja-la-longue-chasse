# SPEE · Cités et civilisations avancées (SPEE-CITES-1222)

Certains mondes lointains portent des cités futuristes denses, posées au milieu d'une nature qui, elle, ne change pas.
On y chasse sur les toits et dans les rues, un avis de recherche en main.

## Où
- Environ un monde de chasse sur trois en porte (16 aujourd'hui). La Terre n'en a pas.
- Sur ces mondes, une cité tous les 2 à 20 km, large de 540 à 700 m, sur un sol aplani. Le reste du pays est intact.
- La navette lit le signal de loin. Elle passe au-dessus des tours et se pose hors des murs.

## Six styles
Mégapole néon, cité d'ivoire, cité-fonderie, cité vivante, cité de verre, cité-forteresse. Matières, forme des tours,
fenêtres, enseignes et lumières viennent de `app/game/spee/data/exoCities.json`. Les habitants descendent du peuple tiré
pour la cité : combinaisons lumineuses, manteaux, drapés. L'écriture des enseignes est inventée.

## Y chasser
- **Grimper** : chaque façade s'escalade, chaque toit porte. La pierre dessinée est celle des règles (testé).
- **Les passants** marchent et fuient vers les portes. Ils ne sont jamais des cibles : aucun coup ne les vise.
- **La loi** : sentinelles et drones voient devant eux, entendent les tirs, puis donnent l'alerte (trois niveaux). Au
  dernier, un exécuteur blindé arrive. Rompre la vue, prendre les toits ou le voile fait retomber l'alerte.
- **De dos**, une sentinelle qui n'a rien vu tombe sans bruit. Un tir est toujours annoncé par une ligne de visée.
- **L'avis de recherche** : une borne nomme un tueur banni (lame, tireur des toits ou seigneur cuirassé). L'abattre puis
  maintenir E donne une marque, un soin et de la charge. Un nouvel avis paraît tous les 30 jours.
- Le registre (L, page « Cités ») garde les cités vues et les marques. L'honneur ne vient toujours que des trophées.

## Vérifier
- `tests/spee-cities.test.mjs` : répartition, sol, escalade, exclusions, vol, détection, tirs, alerte, blindage, registre, maillage.
- `SPEE_QA_CITY=neon:rue:-.4,ivoire:toit:.4 node scripts/qa-spee-exo-hunt.mjs cites` (style, vue, hauteur du soleil).
- Scènes `citeloi`, `citecombat`, `citetactile`. Planche : `node scripts/qa-spee-lineages.mjs city 0 20 5`.
- Captures : `production/qa/evidence/spee-cites-20261222/`.

## Limites
- On n'entre pas dans les bâtiments. Passerelles, enseignes et véhicules sont un décor : on ne marche pas dessus.
- Le tueur recherché a été vaincu dans les tests, pas joué de bout en bout dans le navigateur ; l'exécuteur en
  mouvement non plus. Leurs corps ont été regardés sur planche.
- Les valeurs de combat n'ont pas été éprouvées par un joueur, ni la cadence sur une vraie carte graphique.
- Pas de sons propres aux cités : elles reprennent ceux de la chasse.
