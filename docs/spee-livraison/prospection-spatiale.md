# SPEE 12 · Prospection orbitale

## Une sortie facultative autour de la Terre

Le vaisseau-mère et la navette emploient le même scanner. Les gisements et les patrouilles sont une activité originale de jeu. Aucun catalogue réel d’astéroïdes ni aucune règle culturelle de chasse n’est attribué à cette rencontre. Les drones protègent le minerai. Leur neutralisation ne donne ni ressource ni trophée.

1. Reprends le pilotage libre près de la Terre. Désactive l’accélération et l’impulsion. Freine sous 200 m/s. En navette, éloigne-toi à plus de 1,5 km du vaisseau-mère et tourne le nez à l’opposé du sas.
2. Appuie sur **L** ou **Scanner**. Le balayage dure 1,35 s. Les trois filons offrent respectivement 1, 2 et 3 unités. Les deux drones restent en veille pendant l’observation. Tu peux examiner le champ et le quitter sans recevoir de tir.
3. Oriente le nez avec les flèches ou par glissement. L’anneau turquoise et l’indication **Verrouillé** confirment la prise de visée. Chaque pression sur **G** ou **Extraire** envoie une impulsion. L’outil met 0,6 s à recharger. Trois impacts sur le même filon suffisent pour le rompre. La première impulsion réveille les défenses.
4. Si un drone commence à viser, déplace-toi ou appuie sur **L** pour interrompre sa visée. Le brouillage demande 9 s de recharge. Tu peux aussi viser un drone et le neutraliser avec deux impacts. La menace cesse lorsque les deux drones sont hors service ou que tous les filons sont vides.
5. Le minerai accepté rejoint la réserve du hangar. **Quitter** interrompt la prospection et conserve les dépôts déjà effectués. **Terminer** ferme le bilan du secteur épuisé. Un nouveau balayage après la fermeture crée une nouvelle rencontre locale.

| Paramètre | Navette | Vaisseau-mère |
|---|---:|---:|
| Portée de l’outil | 2 900 m | 5 100 m |
| Portée de la défense | 2 150 m | 3 950 m |
| Déplacement pour esquiver pendant le verrouillage | Plus de 32 m | Plus de 100 m |
| Perte de bouclier par tir reçu | 34 points | 26 points |
| Marge du frein de proximité autour d’un filon | 55 m | 445 m |

Les coordonnées sont calculées en mètres dans un repère tangent WGS84 fixé au lieu du balayage. Le champ reste local au secteur de prospection. Les roches tournent sur place et les drones suivent deux patrouilles périodiques. Les valeurs de portée, la disposition des corps et les marges de sécurité sont des choix de jeu.

## Protection et reprise

Le premier tir adverse est prévu 5,5 s après l’activation. Les suivants sont espacés de 4 s. Les 1,8 dernières secondes signalent le verrouillage sur la position du pilote. Sortir de la portée de la défense interrompt ce verrouillage. Le couloir du vaisseau-mère interdit les tirs qui risqueraient de le traverser. Le frein de proximité arrête une poussée dirigée vers une roche et laisse la marche arrière disponible.

À zéro point de bouclier, la patrouille se met en veille et la coque récupère les 100 points en 6 s. L’outil reste bloqué pendant cette période. Le pilote conserve son appareil, sa position et ses ressources. Les défenses ne reprennent le feu qu’après une nouvelle impulsion offensive. Le retour au sas, la navigation assistée, le changement de secteur, une vitesse supérieure à 850 m/s ou un éloignement de plus de 7,6 km du point de balayage ferment le défi.

La réserve commune peut contenir 60 unités. Le lecteur de stock `creditOre` indique combien elle a pu recevoir. En cas de dépôt partiel, seules les unités reçues quittent le filon. Le reste y demeure pendant cette rencontre. L’effet lumineux d’une impulsion déjà sauvegardée ne déclenche aucun nouveau versement à la reprise.

## Vérification

Depuis le dépôt, avec Node 24, les scripts suivants testent la simulation, le rendu des deux appareils et les entrées visibles du fichier autonome.

```sh
node --test --test-isolation=none tests/spee-space-survey.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-space-survey.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-space-survey-ui.mjs out/spee/SPEE.html
```

Le rendu utilise une passe Three.js distincte entre la Terre et les coques. Le champ n’est créé qu’à la première prospection. Les éclats utilisent une géométrie instanciée et les maillages sont réemployés jusqu’à la fermeture de la vue. La caméra retrouve ses plans de coupe après cette passe.
