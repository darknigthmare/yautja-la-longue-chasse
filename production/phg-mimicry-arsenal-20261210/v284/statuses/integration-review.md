# Revue indépendante des raccords V284

Relecture effectuée le 10 décembre 2026 dans la branche
`feat/phg-vocalisations-v284-20261210`, à partir de la base publiée V283
`8c5957a4`. Cette note documente une lecture de code ; elle ne remplace ni une
recette navigateur ni un contrôle TypeScript complet. Sa première écriture a
échoué pendant la déconnexion du serveur ; elle est archivée après reprise.

## Points trouvés et corrigés

- **Stabilisation de visée.** Le premier raccord multipliait la portée de
  sélection 35 m par 1,4. Le natif accélère l'acquisition en multipliant son
  delta, sans augmenter la portée. Le raccord final utilise `islesPlasmaLockV284` qui
  projette le point 3D dans son plan radial/vertical et délègue à
  `stepHuntPlasmaLock`. La distance 3D est conservée ; le facteur 1,4 porte sur
  le delta, la portée reste 35 m. Le recul réduit concerne le plasmacaster et
  la dernière arme réellement tirée.
- **Hauteur du drone.** Le premier pont `y - 1` faisait viser le bon centre,
  mais abaissait la collision de morsure. Le contrat explicite `aimHeight: 0`
  garde maintenant le vrai `y`. Les compagnons historiques laissent cet offset
  absent pour conserver les valeurs propres à leurs propriétaires de
  perception. La reproduction et les 26 contrôles sont décrits dans le README.

## Confirmation, horloges et cycle de vie

Dans `IslesModeV1`, les contacts directs sont confirmés après application des
dégâts par leur propriétaire, au moyen de la santé avant/après. Pour le boss,
`appliedHitsV284` conserve l'index original du coup, le destinataire corps/pièce
et le delta réel après armure et maintien de santé. Seuls les reçus de corps
autorisent un statut de corps. Un pulse ne réacquiert pas une nouvelle pièce.
La scène filtre les identités transportées et purge après les propriétaires de
combat les morts, retraits, changements d'incarnation et états de choix final.

Le module de statuts a également été relu indépendamment par l'agent chargé
des activations : aucun bloqueur concret signalé. Les sorties restent des
intentions, ce qui laisse au propriétaire refuser un second pulse arrivé après
un premier pulse mortel. Les vues copient les états et ne font pas avancer les
horloges. L'extinction utilise l'immersion du corps, sans guérir un saignement.

Le bouclier reçoit la position du véritable attaquant et restitue sa dépense
d'énergie au véritable acteur. L'absence de direction ne crée pas une garde
contre le gaz ou le froid. Le raccord des éclaireurs passe par la sélection et
la cadence existantes des ennemis, puis leur fonction dédiée de dégâts.

## Ressources et présentation

`islesWeaponEffectMeshV284` inscrit géométries, matériaux et textures dans le
scope de rendu de son emplacement. Un décodage d'image tardif abandonne son
raccord si le scope est fermé. Le sélecteur de scène conserve les signatures
locales feu, faune ou technologie des effets. Le feu reprend le peintre natif
de la chasse ; la table de statuts n'est pas jointe à une sauvegarde campagne.

Les raccords de pose du compositeur `HuntCanvas` reçoivent des états de scène
et ne déclenchent pas une activation d'équipement. Le bouclier exige la bonne
identité de modèle et un acteur vivant. Les états de chargeur Crossbolt
continuent de venir du mécanisme propriétaire.

Cette relecture n'a pas relevé d'autre bloqueur concret après ces corrections.
Les reçus d'analyse statique interrompus restent explicitement incomplets.
Les captures, mesures mémoire et résultats de recette de scène V284 sont
gérés par leur propriétaire dans des reçus séparés. Aucune mesure ou capture
perdue dans un répertoire temporaire après redémarrage n'est reconstituée ici.
