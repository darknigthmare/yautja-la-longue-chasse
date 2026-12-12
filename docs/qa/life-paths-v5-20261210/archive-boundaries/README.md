# Frontières d’archive des parcours V5

## Corrections issues de la relecture

Une interception Enforcer active réserve le chasseur et possède son checkpoint dans la campagne. Une archive intégrale ne peut donc pas lui associer simultanément une annexe de chasse ordinaire, même si les deux objets sont séparément valides. `parseCompleteArchive` refuse désormais cette combinaison avec `incompatible-hunt`. Le même parseur protège l’export, la prévisualisation et la confirmation de l’import intégral.

Le véritable import du menu passe par `CampaignFrontEnd` puis `importCampaignSlot`. L’ancien gestionnaire de remplacement situé dans `GameSession` possède un champ de fichier désactivé ; sa validation physique seule ne couvrait pas le chemin de menu disponible au joueur.

Au clic de confirmation d’un import de partie contenant un checkpoint Enforcer, le FrontEnd charge maintenant le lecteur complet du Canvas à la demande. Le service d’import refuse un checkpoint physique sans ce lecteur. Il effectue cette lecture avant le verrou et avant toute écriture ; après l’attente, il recontrôle la génération du menu, puis sous verrou la sélection active, le plan privé, le propriétaire et les octets observés pendant la prévisualisation. Un changement de menu, de propriétaire ou de stockage empêche le commit. Les parties historiques dépourvues d’interception ne chargent pas ce module.

Une prévisualisation reste une lecture structurelle : le contrôle physique arrive à la confirmation, avant l’archivage. Si le module ne peut pas être chargé, la prévisualisation reste réutilisable pour une nouvelle tentative. Un import valide crée uniquement le nouvel emplacement ; il n’active ni la campagne ni une scène.

## Vérification

**44 tests réussis, aucun échec ni test ignoré**, réunissant les 5 nouveaux cas de frontière V5 et les régressions d’archive complète et d’import dans un emplacement. [Journal complet](tests.log).

Les nouveaux tests construisent l’infraction, le mandat et l’interception avec les réducteurs et le moteur physique réels. Ils exécutent les callbacks courants de `CampaignFrontEnd`, son chargement différé et le lecteur réel `isRestorableEnforcerPursuitV5`, dans un hôte Node qui fournit les refs React et le stockage. Ils vérifient les mutations effectives du stockage ; aucune fonction de validation ou de transaction n’est remplacée par un succès forcé.

| Cas | Résultat observé |
| --- | --- |
| Interception active + annexe de chasse ordinaire valide | Refus au parsing, à la prévisualisation, à la confirmation altérée et à l’export ; aucun octet modifié |
| Interception avec checkpoint physique valide | Lecteur chargé seulement à la confirmation ; un emplacement créé ; campagne de travail inchangée et partie non activée |
| Corps corrompu mais enveloppe structurellement acceptée | Le vrai décodeur refuse `velocityX` invalide avant toute écriture |
| Génération du menu, montage ou propriétaire de stockage changés pendant l’attente | Refus `save-conflict`, stockage externe conservé |
| Lecteur absent ou chargement du module en échec | Refus sans mutation ; nouvelle tentative permise |
| Ancienne partie sans interception | Import conservé ; aucun chargement du Canvas demandé |

La recette n’est pas une navigation navigateur complète du gestionnaire de parties. Elle qualifie les callbacks de production et leurs frontières de persistance. Le parcours de reprise des chasses d’apprenti et l’identité immuable de leur départ font l’objet d’un correctif distinct dans l’intégration V5.

```bash
NODE_OPTIONS=--max-old-space-size=1536 node --experimental-strip-types --test --test-concurrency=1 \
  tests/life-archive-v5.test.mjs tests/complete-archive.test.mjs tests/campaign-import-slot-v89.test.mjs
```

ESLint sur les trois sources et le nouveau test, ainsi que `git diff --check`, ont terminé sans erreur. Aucune dépendance ni format de campagne n’a été changé.
