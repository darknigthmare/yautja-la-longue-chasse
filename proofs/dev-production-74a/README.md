# Contrôle de production du parcours développeur

Source applicative : `74a2032654278ad877e38f68ececc9d2a208ab14`.
La tête documentaire `f34c9ac2cf167ee07fd9d630f9dda3f4db83682a` conserve exactement ces octets applicatifs ; les contrôles exécutés sur ces deux têtes restent des observations distinctes.

[Workflow terminé avec succès](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48504186205), job `149005736283`, terminé le 10 décembre 2026 à 08:46 UTC.

- TypeScript global, lint strict et compilation Next de production réussis.
- 86 tests de régression et d’isolation réussis, avec les six nouveaux cas du catalogue récent et de la Réserve.
- 9 tests du producteur des entrées DLC réussis.
- 20 contrôles navigateur réussis sur le serveur de production : catalogue, clavier, remise à zéro, armurerie temporaire, accès aux scènes, arrivées, continuité de la chasse, liens directs, retour F8 et mobile.
- Le rapport des scènes visitées ne signale aucune exception JavaScript, erreur console, ressource manquante, écriture de stockage ou ouverture de base de données.

`job.log.gz` conserve le journal intégral fourni par GitHub. `report-from-ci-log.json` est reconstruit depuis les cinq blocs QA_REVIEW_JSON du journal ; il n’est pas présenté comme les octets extraits de l’artefact ZIP. Les métadonnées de l’artefact officiel restent dans `artifact-metadata.json` ; cet artefact de captures n’a pas été téléchargé ici.

La recette générale n’a pas joué la nouvelle chasse Réserve jusqu’à son extraction. Le scénario temporaire de préparation a une recette ciblée et le reducer possède ses tests distincts. Ces preuves ne constituent ni un contrôle du déploiement Vercel ni une validation artistique de tous les éléments du jeu.
