# Apprentis V5 — dossier de qualification

## Périmètre

Le lot ajoute vingt propositions personnelles sur quatre gestes natifs, un retour individuel vérifié et une reconnaissance Blooded explicitement choisie aux archives. Le détail du jeu, les règles de preuve et les propriétaires des données sont décrits dans [la fiche gameplay](../../../gameplay/apprentice-trials-v5-20261210.md).

Les tests ne revendiquent aucune carte inédite, aucune traversée intégrale de mission, aucune cinématique complète et aucune marque accordée à partir d’un score de groupe.

## Tests de domaine et du moteur

Commande utilisée :

```bash
node --max-old-space-size=768 --experimental-strip-types --test --test-concurrency=1 tests/apprentice-trial-v5.test.mjs tests/apprentice-trial-native-v5.test.mjs
```

Résultat : **24 tests réussis, aucun échec**. Le journal est conservé dans `tests.log`.

Les contrôles portent sur les points suivants :

- Les vingt personnes parcourent leur formation réelle, proposent leur propre épreuve et produisent une intention attachée à un nouveau départ. Les deux cadets consomment leurs véritables entraînements V23.
- Huit scénarios emploient la boucle HuntCanvas, les ordres, la physique, l’IA et les frappes natifs : Narek, Kaïra, Velka, Orrak, Mahka, Selka, Saar-Kesh et Vrakh-Sen. Les quatre familles sont représentées.
- L’adversaire et ses PV maximaux proviennent réellement de sa mission. Les cibles dépassant 75 PV reçoivent une blessure d’admission de 45 % attribuée au joueur par `damageEnemy`; leurs statistiques restent inchangées. Les frappes de l’apprenti produisent réellement les 55 % restants. Cette frontière prépare un cas d’aide du mentor ; elle ne prétend pas piloter ce premier coup du joueur.
- Les sorties réussies extraient les deux corps vivants, consignent le retour puis restent Unblooded jusqu’à l’invitation et à la cérémonie. Un choix de report conserve la preuve.
- L’assemblée déplace la projection des deux vrais rigs aux archives et les retire de leurs quartiers. Une absence ultérieure n’empêche pas de lever l’invitation sans accorder de rang.
- Les propriétaires, missions, tentatives, arrivées, intentions figées, témoins, dégâts propres, coups létaux et timestamps sont recoupés. Une téléportation, une durée suspendue, une répétition temporelle et un mur opaque ne créent pas un geste.
- Les imports incomplets ou incompatibles et les versions futures ne permettent pas de progression. Le rite reste conservé après l’éviction réelle de son run du registre glissant de 64 entrées et après la saturation réelle des 128 reçus V22.

Les objectifs et le trophée Apex sont admis à la frontière du scénario d’extraction. La marche, le rassemblement et l’embarquement restent simulés. Le helper conserve ces limites à côté du code qui prépare les scènes.

Les tests de callbacks GameClient, des refus de stockage, des deux reprises successives et de la distinction départ/jeton du sidecar sont des preuves complémentaires du lot central, dans `../integration/`. Ils ne sont pas comptés une seconde fois dans les 24 tests ci-dessus.

## Vérification statique

Le lint ciblé des treize fichiers de domaine et d’interface modifiés pour le mentorat s’est terminé avec le code 0. Le journal brut est `lint.log` ; sa sortie vide indique l’absence de diagnostic. Le contrôle TypeScript de l’intégration complète du lot est consigné séparément dans `../integration/types.log`.

## Navigateur et images

Le script `scripts/qa-apprentice-trial-v5.mjs` termine avec le statut **passed** : ses dix contrôles passent sur **1280 × 900** et **390 × 844**, sans exception JavaScript, erreur de commande ni requête d’image manquante. Le scénario présente Narek-Voss et son témoin Ka’rhek. Les [résultats détaillés](browser/report.json) conservent aussi les empreintes des sources utilisées et du bundle.

La recette utilise `ApprenticeTrialPanelV5`, `CompanionQuartersScene`, leurs styles et le writer de sauvegarde de production. Elle vérifie la préparation et la demande de briefing, l’affichage du retour individuel, le refus d’inviter depuis le poste de formation, les deux avatars aux archives et leur absence simultanée dans leurs quartiers. Reporter conserve l’épreuve et rend les deux invités à leur présence ordinaire. Un refus réel du writer laisse la même cérémonie disponible ; le réessai, la reconnaissance publique sur bureau, la reconnaissance sobre sur mobile puis le rechargement conservent la preuve et le rang Blooded. Le contrôle mobile ne détecte aucun débordement horizontal.

| État capturé | Bureau | Mobile |
| --- | --- | --- |
| Proposition personnelle | [Préparation](browser/preparation-desktop.png) | — |
| Deux invités aux archives | [Assemblée](browser/assembly-desktop.png) | [Assemblée](browser/assembly-mobile.png) |
| Refus de sauvegarde | [Cérémonie conservée](browser/refused-save-desktop.png) | — |
| Reconnaissance Blooded | [Choix public](browser/blooded-desktop.png) | [Choix sobre](browser/blooded-mobile.png) |

Les **83 ressources visuelles** servies totalisent **5 440 779 octets**. Leur disponibilité, leur OID Git et leur SHA-256 sont consignés dans [selected-assets.json](browser/selected-assets.json). Les captures sont des pages entières prises dans ces fenêtres ; leur hauteur finale peut donc dépasser celle de la fenêtre.

La relecture des images relève une réserve graphique : le masque Berserker de Narek paraît décalé à gauche de sa tête dans le rig affiché. L’alignement de cet équipement reste à corriger ; les dix contrôles ci-dessus qualifient les présences, les choix et leur persistance.

Le [contrôle comparatif isolé](browser/rig-comparison.json) reproduit ce calage dans `HunterRigPreview` sans le cadrage de résidence : apparence Super / legacy-clan / clan-carapace-sombre, même pose idle, masque porté, mêmes images de tête et de masque et mêmes matrices internes. La géométrie relative correspond à moins de 10⁻⁴. Les [captures du rig en assemblée](browser/narek-archive-rig.png) et [isolé](browser/narek-isolated-rig.png) conservent le constat. Les fichiers de ce renderer et de ses matrices ne sont pas modifiés dans ce lot ; la réserve concerne donc le calage natif préexistant.

Le rapport fonctionnel précède l’ajout de ce mode de comparaison au script QA. Toutes ses sources de production correspondent encore aux fichiers qualifiés ; seul le script de recette a reçu cette annexe. Le rapport comparatif identifie la version finale du script et son bundle. Cette distinction préserve la provenance des captures sans réécrire leurs empreintes.

Les [admissions du scénario](browser/fixture-admissions.json) précisent les limites : le retour de chasse provient du helper CPU natif déjà qualifié, les soins utilisent le réducteur de production et la position du joueur est admise à l’approche du vrai poste. Le navigateur vérifie la présence, les choix et leur sauvegarde. Il ne rejoue pas le combat et ne parcourt pas le vaisseau complet. Le cadrage de contrôle rend les vrais rigs de `CompanionQuartersScene`, sans prétendre restituer tout le décor de GameClient.

Pour reproduire la recette après installation de Chromium compatible avec Playwright :

```bash
node --max-old-space-size=768 --experimental-strip-types scripts/qa-apprentice-trial-v5.mjs
```

`APPRENTICE_TRIAL_QA_BROWSER` peut désigner le binaire Chromium et `APPRENTICE_TRIAL_QA_OUTPUT` le dossier de sortie. Dans un checkout partiel, `APPRENTICE_TRIAL_QA_FETCH_ASSETS=1` autorise le script à récupérer uniquement les ressources exactes des deux acteurs et de leurs pièces depuis les objets Git du dépôt.

## Limites conservées

Les vingt intentions sont contextualisées, mais quatre familles de gestes sont instrumentées. La marque est une reconnaissance de campagne, accompagnée de dialogues et des avatars présents ; elle n’ajoute pas automatiquement une texture, un objet, une arme ou une animation de gravure. L’équilibrage et la navigation de chacune des vingt missions complètes restent à éprouver, notamment pour l’observation avant frappe, l’aide dosée du mentor, le dégagement entre alliés et le maintien du témoin en vue.
