# Compilation réelle de la consolidation et livraison native

## Résultat Vercel du 9 décembre 2026

Le preview [dpl_Ag2Xc22tzrsVHxfrc3P5SCqGGcBE](https://vercel.com/darknigthmares-projects/yautja-la-longue-chasse/Ag2Xc22tzrsVHxfrc3P5SCqGGcBE) a compilé la source `06ce89577d40f76aca8a8afa3aa1e5c37ef7e286` sur la machine Vercel de deux cœurs et 8 Go. Les événements originaux conservés dans [vercel-next-and-disk.json](vercel-next-and-disk.json) montrent :

- Next 16.3.5 / Webpack : compilation réussie en 3,3 minutes.
- TypeScript : terminé en 4,4 minutes, sans suppression du contrôle.
- Pages statiques : 16/16 générées.
- Contrôle CSS compilé du PIT : PASS.
- Déploiement : **ERROR**, à l'étape suivante `static-output`.

L'erreur mémoire précédente est dépassée sur cette exécution précise. L'échec restant est un manque d'espace pour la dernière copie : 13 398 868 475 octets requis, réserve de 512 Mio comprise, pour 12 404 387 840 octets disponibles, soit 994 480 635 octets manquants. Le volume final est distinct du volume source. La garde conserve donc les objets Git du clone : leur suppression ne démontrerait pas un gain de place sur l'autre volume.

La comparaison Git de la source testée avec `421688b0a9f614d7d25589a84ac86c98ffd0bbea` est vide pour `app`, `scripts`, `tests`, `.github`, `next.config.ts`, `vercel.json`, `tsconfig.json`, `package.json` et le lockfile. Les publications d'archives ne modifient pas ces entrées. Cette équivalence ne transforme pas le déploiement en READY.

## Préparation de la livraison légère existante

Le mode documenté dans [deployment-native-assets-v1.md](../../../deployment-native-assets-v1.md) est réutilisé sans modifier son contrat. Le plan [delivery-plan-421688.json](delivery-plan-421688.json) décrit l'arbre préparé depuis le SHA source exact :

- 16 451 entrées natives attestées par les objets Git du commit.
- 15 349 bitmaps PNG/WebP/JPG conservés dans le dépôt source, servis par la réécriture existante liée à ce SHA.
- 1 102 fichiers natifs non bitmap conservés dans la livraison avec leurs identifiants de blobs exacts.
- Les sources d'application, dépendances, configurations et contrôles restent identiques. Les seules différences permises sont les bitmaps externalisés, les archives `docs`, `art-source`, `outputs` déjà exclues des entrées Vercel, le manifeste de provenance et les exclusions correspondantes dans la copie de livraison.
- Aucun original n'est supprimé, redimensionné, réencodé ou marqué validé artistiquement.
- Aucun changement de branche de production, de ref distante ou de domaine n'est effectué par cette préparation.

Le parent léger historique évite de réintroduire l'histoire contenant toutes les images dans le clone de livraison. La preuve du manifeste relie séparément cette livraison au commit complet qui conserve les ressources.

## Vérification ciblée

Les suites existantes `vercel-native-origin-v89.test.mjs` et `vercel-static-compaction-v87.test.mjs` ont passé **37/37 tests**, sans saut, sous un heap Node borné à 512 Mio. Elles vérifient notamment le manifeste complet, le SHA réellement livré, les fichiers locaux et générés retenus, le rejet des inventaires partiels et des liens, les originaux inchangés et les volumes distincts. Le journal est [native-origin-tests.log](native-origin-tests.log).

Un préflight supplémentaire exécute le vrai `preparePitDlcWeb` de cette source sur 482 fichiers exacts et le manifeste préparé : **201 packs installés, 0 invalide, 0 manquant**. Le résultat est conservé dans [pit-light-preflight.json](pit-light-preflight.json). Il ne lit aucun bitmap par HTTP.

Les contrôles sur fixtures ne prouvent pas la publication. Le preview léger doit encore passer le pipeline réel et ses requêtes HTTP, dont le décodage de sprites servis depuis son origine. La production connue reste sur le dernier déploiement READY observé ; le présent dossier ne revendique aucune nouvelle production.
