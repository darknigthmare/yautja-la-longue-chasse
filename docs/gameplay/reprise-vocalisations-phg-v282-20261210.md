# Vocalisations et PHG — reprise V282

## Objet et source

Continuation de V281 (`e719cf69027e59c325f28a698e73173767bb84b3`) dans la PR #312. Cette livraison corrige le portage des leurres, la continuité des expressions faciales au redémarrage d’une scène et ajoute le carreau séparé du Feral Crossbolt. Les preuves datées sont conservées sous `production/phg-mimicry-arsenal-20261210/v282/`.

## Leurre sur un corps transporté

Un corps porté demeure l’ancrage du leurre qui lui était déjà fixé. La position du dispositif et de son bruit actif est synchronisée après le déplacement réel de la carcasse. Cette synchronisation ne fait pas avancer une seconde fois les durées, les émissions ou les charges. La mémoire déjà acquise par une proie reste distincte de la position physique du signal en cours.

La sauvegarde native conserve l’identité et les ressources du dispositif ; elle ne rejoue pas une voix déjà émise. Les restrictions de manipulation avec les mains occupées restent actives. Après dépôt, un dispositif encore inutilisé peut être récupéré une seule fois ; un dispositif déclenché ou détruit ne rembourse pas sa charge. Si le rite retire le corps, le dispositif et sa source acoustique disparaissent également.

Les cinq nouveaux parcours utilisent la simulation, le transport et le codec de sauvegarde existants. Avant correction, ces cinq parcours échouaient sur la disparition du leurre. Les preuves incluent aussi les régressions du transport et du cycle de vie des pièges.

## Expressions et reçus vocaux

Le retour en arrière du temps de scène ne rejoue plus une expression, une observation, un clignement ou un ancien geste de secours déjà consommé. Un événement nouveau livré avant le premier rendu de la nouvelle scène reste admissible s’il est déjà arrivé à échéance.

La mort garde une barrière contre les gestes anciens. Lorsque cette barrière appartient à l’ancienne horloge, une petite file limitée à trois types de geste attend le rendu suivant. Seul un rendu vivant constatant un véritable recul du temps admet les événements correspondants. Un rendu mort ou une horloge continue les consomme. Une annulation, un refus asynchrone ou le remplacement d’un geste invalide son reçu différé ; l’acceptation effective du même objet reçu valide conserve son horloge audio.

La voix audible continue à dépendre de son propre reçu et de son temps audio. Ces corrections ne créent aucun nouvel enregistrement, ne rallongent pas une voix expirée et ne réactivent pas un reçu consommé pendant la mort. Les cas avant/après, les défauts trouvés lors des deux revues et les corrections successives sont conservés sans réécriture des premiers rapports.

## Carreau indépendant du Feral Crossbolt

Le nouveau composant natif est `public/assets/phg-crossbolt-v282/crossbolt.png` : RGBA transparent, 2 172 × 724 pixels, 203 731 octets, SHA-256 `d4c6818f1c8a183458336a5cce7a57550fbe11ff7efc88ce3967314eed07c5a9`. Les octets de génération sont copiés tels quels. Le composant reste distinct des 235 équipements et des 258 PNG du catalogue, tous conservés.

Le carreau chargé apparaît uniquement avec des munitions et un délai de rechargement terminé. Il disparaît au tir, revient au terme du délai natif même si le tir précédent est encore en vol, et reste absent à sec. Son placement conserve la poignée et le point de lancement de la vue V280. En vol 2D, le même PNG suit le point physique existant du projectile. Les quatre enveloppes de vision traitent ces pixels natifs.

L’aperçu React permet l’affichage chargé. Le compositeur partagé avec The Isles reçoit un booléen cosmétique facultatif provenant de l’état réel de l’équipement ; un paquet absent ou périmé n’affiche pas de carreau. Ce champ ne confère aucune munition et ne change ni les dégâts, ni le guidage, ni les collisions. Le projectile 3D de The Isles garde sa représentation existante.

La génération et la revue visuelle utilisent les références officielles PHG déjà conservées pour le Feral et la vue V280. Le calage 2D est un choix de raccord au rig existant, sans prétention de mesure physique canonique. Les statuts restent `generated-unvalidated` et `not-certified-1-to-1` : les références disponibles ne permettent pas de certifier la géométrie complète à 1:1.

## Vérifications et CI

Le rapport `qualification/qualification.json` porte les résultats finaux et leurs limites. Les rapports intermédiaires conservent leurs propres empreintes et ne sont pas rebaptisés comme preuves de la source finale. La recette Crossbolt observe les véritables matrices et appels Canvas : 25 situations de port/visée et quatre modes de vision du projectile. La recette native des pièges conserve ses 18 contrôles et ses 72 assertions ; les diagnostics optionnels ont une échéance courte et ne remplacent aucun contrôle.

L’échec officiel V281 du contrôle de collisions provenait d’une hypothèse devenue fausse : l’ancien kit War Club devait encore être une vue active, malgré la révision V280 explicitement conservée. Le contrôle accepte désormais seulement la filiation exacte du reçu V280 et rejette les fausses filiations. Tous les kits et modèles continuent à subir les scénarios réels. Les fixtures d’extraction de code importent également le vrai helper Crossbolt et sa vraie déclaration de stockage temporaire.

Le job navigateur officiel V281 a réussi les 18 contrôles ; ses JSON ont été récupérés sans réécriture et leurs empreintes de sources comparées au commit exact. Ce résultat porte sur V281. Le lancement CI V282 et l’admission de son inventaire officiel sont des étapes distinctes. Aucun reçu de générateur n’est transformé en admission avant les revues indépendantes.

Sur la source finale, les 18 contrôles natifs des pièges et les 14 contrôles de rendu Crossbolt réussissent. La suite locale générale publie 357 cas réussis, puis un fichier de campagne incomplet ; son exécution isolée reçoit `SIGKILL` avant de publier ses 64 cas. Les journaux sont conservés sans attribution certaine de cause mémoire. Une tentative de cache des compilations est archivée comme expérience non livrée ; le fichier de tests est restauré aux octets exacts de V281. Les 421 cas restent exigés par la CI officielle sur les sources V282.

## Points encore ouverts

La nouvelle pièce ne termine pas le chantier artistique PHG : la pointe du fouet Oni, le gros plan de l’Alpha Sickle, les pièces/poses de rechargement City, la lance Feral complète et la différenciation corporelle des classes demandent encore leurs propres références et lots. Les validations de navigateur présentées ici ne valent pas une traversée complète de campagne, une validation matérielle des manettes, une certification artistique 1:1, une fusion de PR ou un déploiement.
