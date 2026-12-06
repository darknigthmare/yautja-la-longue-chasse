# Personnalisation et arsenal — livraison LOT08

4 décembre 2026 · Yautja — La Longue Chasse

## Résultat

Cette livraison reprend le raccordement d’arsenal LOT07 resté sans branche distante,
puis ajoute les productions et l’interface LOT08. La base reste
`codex/bible-consolidation-20261203` au commit
`15c78e760604a2af57b90310f29e41d69f6d9ea1`.

Le catalogue d’arsenal contient **32 équipements : 31 modèles d’armes et le
lance-filet**. **51 PNG natifs** sont recensés : 42 vues ou composants liés aux
équipements et 9 ressources auxiliaires. Les variantes d’un même objet partagent
leur identité d’inventaire et de sauvegarde.

## Cinq nouveaux visuels retenus

| Visuel | Raccord effectif | État |
| --- | --- | --- |
| Fléau Warrior NECA | Modèle sélectionnable dans l’arsenal, famille de combat lourd, sauvegarde et rendu DOM/Canvas existants. | Nouveau modèle d’arme ; articulation indépendante des segments à produire. |
| Feral, moitié à lame du combistick | Composant consultable dans la fiche du combistick existant. | Pièce séparée ; elle ne remplace pas l’arme complète équipée. |
| Main ouverte City Hunter, correction R2 | Aperçu dans la fiche officielle des cinq mains alternatives. | Une pose sur cinq ; pouce et quatre doigts, raccord au rig à terminer. |
| Greyback / Elder équipé | Étude plein corps du couple `elder-balanced` dans le tiroir Corps. | Image fixe, vue de face, reprise réussie d’une ancienne demande bloquée. |
| Super Predator en tenue d’entraînement | Gabarit de travail du couple générique `super-balanced`. | Image fixe frontale ; tenue anthracite originale de production. |

Les deux anciennes études équipées City Hunter et Berserker sont également
raccordées au tiroir Corps, sans modifier leurs octets ni les compter comme de
nouvelles générations. Le catalogue des corps expose ainsi **4 PNG**, couvrant
**3 couples sur les 17 déclarés**. Un couple dispose d’un gabarit de travail
habillé. Les autres couples, les vues complémentaires et les pièces de rig
restent à produire ; la présence d’une étude fixe ne termine pas les animations.

Le tiroir suit la morphologie, la corpulence et le profil anatomique choisis.
Une combinaison sans ressource conserve un état vide explicite. Les études ne
remplacent pas le rendu articulé du chasseur équipé. La main City utilise le
composant d’aperçu officiel déjà présent, avec `rigReady: false`.

## Reprises et qualité

Quinze appels de génération ou d’édition ont été effectués dans ce lot :
**six sorties PNG**, dont **cinq retenues**, et **neuf blocages du générateur**.
Onze appels reprennent des demandes distinctes du journal des anciens refus.
Trois produisent de nouveaux sujets/états ; le dernier corrige la main City.

La première main City avait six doigts. Elle est rejetée et absente des ressources
publiées du jeu ; sa correction conserve cinq doigts et sa propre traçabilité.
Les blocages restants concernent les trois gabarits Classic d’entraînement,
les deux études Feral demandées, Elder lean, Super powerful, la tête City et
la nouvelle révision de l’épée Hornhead. Aucun PNG n’est inventé pour ces échecs.
L’ancienne épée Hornhead reste sélectionnée, avec ses réserves artistiques connues.

Les cinq images retenues ont été inspectées avec leurs références. Elles restent
`generated-unvalidated` et `not-certified-1-to-1` : les proportions fines,
microdétails, faces cachées et ajustements au rig demandent encore une validation
artistique. Les originaux ne sont ni recadrés, ni redimensionnés, ni retouchés par
script. Les manifestes conservent leurs dimensions, empreintes et sources.

## Prévenir les armes oubliées

Le générateur d’arsenal utilise maintenant les sources déjà suivies dans le dépôt
par défaut. `python3 scripts/build-produced-arsenal-manifest.py --check` détecte
un PNG non recensé, un fichier absent ou altéré, un groupe invalide, une famille
de combat absente et un catalogue périmé. Il contrôle aussi dimensions, alpha et
repères de cadrage. Le workflow `produced-arsenal-assets.yml` applique ce contrôle
aux PR qui modifient ces ressources, avec une récupération limitée aux fichiers
nécessaires. Son exécution locale dans une copie isolée de ces seuls fichiers
réussit également.

## Vérification de cette livraison

- **174 tests réussis, aucun échec ni test ignoré**, sur le catalogue, les
  sauvegardes, l’emport, le rendu des composants, la visée, le combat, les anciens
  snapshots V116, la reprise de chasse et la personnalisation.
- Contrôle d’intégrité de l’arsenal : **51 PNG vérifiés**, 56 649 524 octets natifs.
- Contrôles TypeScript et lint ciblés sans erreur sur les nouveaux composants.
- Revue croisée du choix de corps et correction du rechargement après erreur image.
- Les suites de rendu React statique utilisent les composants réels ; elles
  n’établissent pas un parcours interactif dans le jeu complet.

**Limite d’environnement :** Chromium est absent et le téléchargement standard
Playwright reçoit HTTP 403. Le harness navigateur compile, mais aucun clic ni
capture du lot n’est déclaré validé. Le build global de production n’est pas
requalifié dans cette passe. La livraison reste une PR en brouillon.

## Sources et preuves

- [Arsenal, états et chaîne de génération](customisation-arsenal-lot08.md)
- [Corps et couverture des 17 couples](customisation-lot08-body-studies.md)
- `production/customisation-lot08/verification.json`
- `production/customisation-lot08/verification-tests.log`
- `production/customisation-lot08/body-generation-attempts-ab.json`
- `production/customisation-lot08/body-generation-attempts-c.json`
- `production/customisation-lot08/additional-component-retries-review.json`
- `production/customisation-lot08/city-hand-open-r2-review.json`
- `production/customisation-lot08/body-art-review.json`
- `production/produced-arsenal/lot08-generated-review.json`
