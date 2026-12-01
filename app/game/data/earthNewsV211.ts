// Each row has a version for the three listening eras supported by the Earth registry.
type Editions = readonly [string, string, string];
type Dispatch = {medium: "rumeur" | "journal" | "radio"; title: string; editions: Editions};
export const NEWS_BANDS = [
  [
    {medium: "rumeur", title: "La relève", editions: [
      "Je lui ai demandé ce qu’il avait vu. Il a rempli ma tasse et changé de sujet.",
      "Il a laissé tourner son enregistreur toute la nuit. On entend surtout la pluie.",
      "L’archive familiale a gardé sa voix. À cet endroit précis, il baisse d’un ton."]},
    {medium: "rumeur", title: "Quelque chose a bougé", editions: [
      "C’était là une seconde. Le temps que je pose mon sac, plus rien.",
      "Ma sœur a essayé de me le montrer sur son écran. Moi, je ne vois que le fond.",
      "Le relevé donne une ombre à cet endroit. Mon grand-père appelait ça un mauvais reflet."]},
    {medium: "journal", title: "Courrier des lecteurs", editions: [
      "Un lecteur demande si d’autres promeneurs ont remarqué un reflet à la tombée du jour.",
      "La rédaction a reçu un cliché sans légende. Son auteur cherche encore un second témoin.",
      "Une note versée à nos archives locales demande de conserver la date d’un reflet inexpliqué."]},
    {medium: "journal", title: "Une ligne en marge", editions: [
      "Le carnet de veille mentionne un bruit bref. La ligne suivante donne simplement la météo.",
      "Une annotation sonore accompagne le relevé de nuit. L’opératrice l’attribue à un écho.",
      "Le registre automatique a classé un souffle comme parasite. Un riverain a demandé à le réécouter."]},
    {medium: "radio", title: "L’antenne est aux auditeurs", editions: [
      "Dernier appel avant la musique. Si vous avez entendu ce sifflement, laissez un mot au standard.",
      "On nous transmet quelques secondes de souffle. Décidément, nos micros ramassent tout ce soir.",
      "Notre relais a isolé un son dans la nuit locale. À vous de lui trouver un nom."]},
    {medium: "radio", title: "Avant le jour", editions: [
      "La première équipe est rentrée. Rien à signaler, dit-elle, à part un drôle de silence.",
      "Nous avons joint la relève sur la route. Une minute de silence sur leur piste audio, et puis les oiseaux.",
      "Les balises d’écoute ont repris leur ronde. Les habitants se souviennent surtout du moment où tout s’est tu."]},
  ], [
    {medium: "rumeur", title: "Deux questions", editions: [
      "Le garde a demandé l’heure exacte. Il l’a entourée deux fois dans son carnet.",
      "Une agente m’a fait réécouter mon message. Elle cherchait un bruit derrière ma voix.",
      "Le poste a rappelé ceux qui avaient laissé une déclaration. Ils comparent les heures à la main."]},
    {medium: "rumeur", title: "La lampe du garde", editions: [
      "Il avait une lampe et un chien. Le chien, lui, ne voulait plus avancer.",
      "Ils sont revenus prendre une image du sol. Leur première équipe était passée dessus.",
      "J’ai vu le garde couper son assistance de piste. Il préférait suivre son chien."]},
    {medium: "journal", title: "Appel à témoins", editions: [
      "Le poste local invite les témoins de la dernière ronde à se présenter avant la relève.",
      "La police locale accepte les images dans leur format d’origine pour en comparer les heures.",
      "Les déclarations peuvent désormais être déposées au relais du secteur. Une personne les relira."]},
    {medium: "journal", title: "Le rapport de nuit", editions: [
      "La patrouille a déposé son rapport ce matin. Le poste demande un deuxième passage.",
      "Deux relevés de la même ronde diffèrent de quelques secondes. Le poste cherche une explication.",
      "La copie certifiée du journal de veille est arrivée. Le poste vérifie encore les signatures humaines."]},
    {medium: "radio", title: "Au poste local", editions: [
      "Le poste rappelle ses hommes pour une deuxième ronde. L’accès reste ouvert aux habitants.",
      "La relève va repasser avec une caméra. Merci de laisser libre le point de rendez-vous.",
      "Le central garde un agent sur place pour recueillir les récits en personne."]},
    {medium: "radio", title: "Un chien sur la piste", editions: [
      "L’équipe cynophile vient de rentrer. Nous les attendrons ici pour notre prochain bulletin.",
      "Le maître-chien nous confirme une piste interrompue. L’équipe examine ses images.",
      "Le collier du chien a gardé son trajet. C’est la portion où il s’arrête qui intéresse les gardes."]},
  ], [
    {medium: "rumeur", title: "La route barrée", editions: [
      "Ils ne m’ont pas laissé passer. Cette fois, les uniformes venaient de la caserne.",
      "Au barrage, un militaire a regardé ma chaleur sur son écran avant de lever la main.",
      "Le drone me suivait jusqu’au barrage. C’est un soldat qui m’a autorisé à rentrer."]},
    {medium: "rumeur", title: "Au-dessus des toits", editions: [
      "Les pales faisaient vibrer la vitre. Ça a tourné longtemps avant de repartir.",
      "Ils survolaient le coin sans projecteur. Le capteur, lui, regardait vers le sol.",
      "L’appareil a refait son circuit tout seul jusqu’à l’aube. Puis l’équipe de jour l’a rappelé."]},
    {medium: "journal", title: "Le périmètre s’élargit", editions: [
      "L’armée reprend la surveillance des accès. De nouvelles consignes sont affichées au poste.",
      "Des appareils thermiques rejoignent la patrouille militaire. La durée des contrôles demeure inconnue.",
      "Le périmètre militaire est désormais parcouru par des appareils autonomes sous supervision."]},
    {medium: "journal", title: "Des images incomplètes", editions: [
      "Les photographies présentées à la presse laissent un intervalle entier sans image.",
      "L’enregistrement thermique s’interrompt entre deux silhouettes. L’armée retient sa conclusion.",
      "Deux capteurs autonomes ont produit des contours incompatibles. Les opérateurs reprennent les originaux."]},
    {medium: "radio", title: "Avis de circulation", editions: [
      "Le commandement demande de respecter les postes de contrôle jusqu’à la prochaine relève.",
      "Les équipes thermiques travaillent après la tombée du jour. Gardez vos distances avec les patrouilles.",
      "Des appareils autonomes traverseront le secteur cette nuit. Suivez les indications du personnel au sol."]},
    {medium: "radio", title: "Survol en cours", editions: [
      "Un hélicoptère effectue un dernier passage. Son équipage garde le contact avec les équipes au sol.",
      "La caméra de bord vient d’être réorientée. Nous ignorons encore ce qui a retenu son attention.",
      "La surveillance aérienne poursuit un circuit automatique. Aucune image exploitable n’a été publiée."]},
  ], [
    {medium: "rumeur", title: "Les nouvelles caisses", editions: [
      "Ces gens ont fait décharger leurs propres caisses. Ils n’ont emprunté au poste qu’une table.",
      "Les spécialistes ont passé la nuit devant leurs capteurs. Personne du coin n’a vu les écrans.",
      "Ils ont débranché le réseau du secteur pour poser le leur. C’est là que les gardes sont partis."]},
    {medium: "rumeur", title: "Reprendre depuis le début", editions: [
      "L’enquêtrice connaissait déjà mon récit. Elle voulait le bruit exact, même si j’avais l’air idiot.",
      "On m’a fait écouter trois bandes presque pareilles. Celle du milieu m’a donné froid.",
      "Leur modèle avait déjà rédigé ma déposition. J’ai barré la moitié avant de signer."]},
    {medium: "journal", title: "L’enquête change de mains", editions: [
      "Une équipe spécialisée a repris les scellés. Le poste local reste chargé de recevoir les familles.",
      "Les spécialistes ont emporté les données thermiques originales dans des boîtiers scellés.",
      "Les enquêteurs isolent leurs capteurs du réseau civil. Les demandes d’accès restent sans réponse."]},
    {medium: "journal", title: "Pièces sous scellés", editions: [
      "Les objets recueillis lors des dernières rondes quittent le dépôt. Leur destination reste confidentielle.",
      "Le bordereau de transfert mentionne un relevé multispectral parmi les pièces de l’enquête.",
      "Les spécialistes exigent les relevés bruts de chaque capteur autonome ainsi que leur historique de correction."]},
    {medium: "radio", title: "Antenne réservée", editions: [
      "Notre relais diffuse sur une fréquence de secours pendant le travail des équipes spécialisées.",
      "Une partie du réseau de veille est réservée aux spécialistes. Les communications civiles passent par le poste.",
      "Les équipes ont isolé leur liaison de mesure. Notre émission reprend sur le réseau public."]},
    {medium: "radio", title: "Une réponse écrite", editions: [
      "Les enquêteurs ont glissé une réponse sous notre porte. Elle tient en deux mots : enquête ouverte.",
      "La cellule spécialisée confirme l’examen des relevés. Elle ne commente aucune silhouette.",
      "Le communiqué des spécialistes porte une signature humaine. Les captures diffusées en ligne restent à vérifier."]},
  ], [
    {medium: "rumeur", title: "Ils attendaient", editions: [
      "Cette fois ils étaient là avant le bruit. Ils avaient même éteint les moteurs.",
      "Tous leurs écrans étaient tournés vers le même point vide. On aurait dit un rendez-vous.",
      "Les appareils ont pris position bien avant la nuit. Ils attendaient que quelque chose revienne."]},
    {medium: "rumeur", title: "La relève immobile", editions: [
      "Personne ne patrouillait. Ils regardaient le ciel depuis le bord du passage.",
      "Je les ai vus régler la même heure sur tous leurs capteurs, puis rentrer les antennes.",
      "Le relais donnait la zone pour vide. Moi, je voyais les silhouettes immobiles sous les bâches."]},
    {medium: "journal", title: "Un dispositif d’interception", editions: [
      "Une unité spécialisée tient plusieurs accès en même temps. Le secteur a été évacué avant sa mise en place.",
      "Des équipes synchronisent leurs capteurs sur des points de sortie présumés. L’opération reste fermée à la presse.",
      "L’unité a rappelé les drones civils avant de déployer son propre dispositif d’interception."]},
    {medium: "journal", title: "La zone d’attente", editions: [
      "Les enquêteurs tiennent leurs positions au-delà de la relève prévue. Aucune arrestation n’est annoncée.",
      "La carte des postes fixes a été retirée de l’affichage. Les équipes demeurent déployées.",
      "Le réseau civil signale des couloirs interdits. L’unité spécialisée en garde les extrémités."]},
    {medium: "radio", title: "Canal prioritaire", editions: [
      "Les accès restent fermés. Les équipes d’interception demandent de laisser la fréquence libre.",
      "L’unité de capture maintient son dispositif. Aucun véhicule civil ne peut franchir le cordon.",
      "Le relais autonome répète l’ordre de fermeture. Le commandement répond toujours sur le canal de secours."]},
    {medium: "radio", title: "Veille prolongée", editions: [
      "Les équipes ne rentrent pas ce soir. Ici notre envoyé sur place, à la limite du périmètre.",
      "Les postes de veille suivent les points de passage jusqu’au matin. Rien ne confirme une capture.",
      "Le contrôle des couloirs reste aux équipes d’interception. Leurs drones surveillent les sorties."]},
  ],
] as const satisfies readonly (readonly Dispatch[])[];
