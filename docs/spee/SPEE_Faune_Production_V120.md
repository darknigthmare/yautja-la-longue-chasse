# SPEE — Faune : contrat de production
Registre JSON 100 candidats, 98 biologiques, 2 automates. Champs null = non définis, jamais valeur par défaut canon. Priorité six prototypes V1/V2/V3 à arbitrer selon dépendances.
## Fiche de production obligatoire
Dimensions en mètres (longueur/hauteur/envergure), masse kg, centre de masse, rig et articulations, locomotion, collision, habitat, régime, besoins, santé/endurance en unités gameplay, perception, vitesse m/s, comportements, protection, variantes de pigments, équipements compatibles, provenance. Animations idle/marche/course/repos/alimentation/réaction/blessure/fuite selon anatomie; nage/vol/creusement seulement si compatible. Vocalisations et foley originaux, distance et priorité audio. Trophées autorisés par règles, pas de trophée automatique; automates pièces de maintenance distinctes. Assets 2D/3D, LOD, matériaux, collision, sockets, licence et validation. 
## Prompt Codex/Claude Code
Lire Bible, registre, LIFE-001/002/003, ANATOMY-002, RENDER-001 et code exoBestiary/exoHounds/exoMounts. Auditer interfaces avant modification. Sélectionner un ID, compléter fiche avec hypothèses explicites, implémenter sous feature flag, préserver sauvegardes et contenu existant, tests déterministes et mesures CPU/GPU. Ne pas inventer canon ni marquer null comme validé. Livrer diff, tests exécutés et résultats, limitations, rollback. Aucun merge/deploy automatique.
## Recette
Identité, rig, locomotion, collision, LOD, audio, habitat, persistance, protection, compatibilité équipement, provenance et performance. Aucun test exécuté.
