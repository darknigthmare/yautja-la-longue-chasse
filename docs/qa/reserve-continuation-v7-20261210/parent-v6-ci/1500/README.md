# CI V6 — observation conservée à 15:00:11 UTC le 10 décembre 2026

Ces 14 reçus concernent exclusivement le SHA `b78edcca2fbc0340989215ac3007b51df3c0c2f2`. Ils ont été récupérés depuis leurs blobs Git exacts après la remise à zéro des stores lors de la reconnexion, puis vérifiés par taille et hash Git. Aucun contenu n’a été reconstitué. `receipt-byte-verification.json` contient les 14 résultats et les SHA256.

Le résumé et les réponses décrivent 42 workflows réussis, 5 échoués et 1 en cours ; 55 checks réussis, 5 échoués, 3 en cours et 1 ignoré. Le candidat officiel a été généré et reproduit, mais demeure `CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review`. Le job équipement a réussi le build Next de production, le smoke de 14 checks, la livraison des assets avec 4 checks et le parcours GameClient borné de 12 checks/14 captures. Cela ne qualifie pas V7, une campagne complète ou l’admission de l’inventaire. Vercel était encore `QUEUED`.

Les trois logs bruts sont conservés dans `ci-v6-1500-raw-logs.zip`, sans normalisation d’espaces ni de retours à la ligne ; le contenu de l’archive a été relu et comparé octet par octet aux trois fichiers d’origine. Les autres reçus restent directement lisibles dans ce dossier. Cette archive préserve les logs lors de leur inclusion dans les preuves versionnées ; elle ne contient pas le candidat officiel GitHub.

`provenance.json` explique les sources, les sérialisations des réponses d’outils et les quatre reçus JSON extraits exactement de leurs lignes dans les logs complets. La mention de non-persistance dans le résumé original est conservée comme état de l’observation avant cette récupération.
