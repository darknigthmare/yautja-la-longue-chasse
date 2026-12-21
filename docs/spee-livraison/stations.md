# SPEE 14 · À pied dans une station

Depuis le [vol interstellaire](vol-interstellaire.md), rejoins par exemple **Vigie Boréal** dans le système Nivalis. Une fois amarré, appuie sur **I**. La navette et le vaisseau-mère donnent accès aux mêmes services. L’amarrage reste actif pendant la visite.

## Première livraison

1. Avance vers le sas. Les deux battants s’écartent à ton approche. Le chariot s’arrête si tu lui coupes la route. Dégage les rails pour le laisser repartir.
2. Suis la ligne bleue vers le **Comptoir**. Appuie sur **E** dans le cercle, puis cède deux unités de fer pour obtenir un minerai. **X** ferme le comptoir. Avec trois minerais, tu peux aussi fabriquer une cellule de saut.
3. Rejoins le cercle ambre du **Fret** et appuie sur **E**. Choisis une ressource. Le chariot va au magasin, charge la caisse en deux secondes et revient face au cercle. Tu peux te déplacer pendant la livraison.
4. Appuie sur **Retirer la caisse** pour échanger un minerai contre une unité. Le retrait vérifie à nouveau le stock, le solde et la place dans le sac. Annuler la demande ou regagner la cabine avant le retrait ne coûte rien.
5. Monte la rampe et ouvre le **Belvédère** avec **E**. La baie donne sur le système où tu es amarré. Le terminal indique les contacts proches et leur distance à la coque.
6. Ferme avec **X**, rejoins la **Cabine** avec **H**, puis appuie sur **E** pour remonter à bord. Une seconde pression sur **E** libère les attaches.

## Commandes à pied

**ZQSD** ou **WASD** pour marcher, **Maj** pour courir, flèches ou glissement pour regarder. **V** alterne la vue subjective et la caméra derrière le personnage. La caméra se rapproche quand un obstacle coupe la vue.

Sélectionne un lieu pour y aller à pied. **R** lance ou interrompt le guidage. Si tu es déjà arrivé, **R** propose l’étape suivante. Une commande de marche rend immédiatement la main. Le guidage attend le passage du chariot et ne déclenche aucun achat.

## Périmètre et vérification

Les treize stations du registre et les relais procéduraux partagent un hall de 24 m de large. La signalétique, les lumières et le côté du fret dépendent de la station. Le sas, les comptoirs, les rayonnages, les bancs et le chariot ont des collisions. Les couches orbitales utilisent le rendu de vol quand la baie est dans le champ.

Le sac, le stock et le minerai sont ceux de l’équipement local du hangar. La réservation ne bloque aucun article. La sauvegarde enregistre la position, le sas, le chariot et la demande de fret. Le trajet est recalculé à la reprise. La visite se limite au quai et à son belvédère. Les autres secteurs de la roue et les logements restent inaccessibles. Le trafic intérieur est automatisé.

La commande `node tests/spee-station-interior.test.mjs` vérifie les deux coques, les treize quais, l’arrêt du chariot, les transactions, les sauvegardes incohérentes et la reprise dans un relais généré.
