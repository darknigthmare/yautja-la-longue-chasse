/* Playable, original exercises based on Badlands references. Historical scenes are unchanged. */
(() => {
  'use strict';
  const D = globalThis.BADLANDS_V2_DATA;
  const gear = ['plasma_sword', 'gauntlet', 'bow', 'combistick', 'scanner_yautja', 'medikit'];
  D.enemies.prime_serpent = {name: 'Serpent des strates', hp: 300, damage: 16,
    provenance: 'original-creature-inspired-by-coastal-skeleton'};
  const rows = [
    ['bl_coast', 'Le rivage des anciens', 'Littoral salin · Yautja Prime', 'YAUTJA', 'collect',
      'Relever les traces du rivage sur les quatre plans. Le skiff côtier permet de parcourir les deux plans centraux ; descendre pour examiner les relevés.',
      'Les statues Amengi et le grand squelette rejoignent les relevés du chasseur.', 'prime-coast', []],
    ['bl_fauna', 'Une proie en cache une autre', 'Strates côtières · Yautja Prime', 'YAUTJA', 'observe',
      'Approcher la faune au troisième plan. Observer les deux prédations, ou scanner leurs traces sur place, puis traverser jusqu’à l’abri.',
      'Les deux prédations ont été observées ou leurs traces relevées. Le chasseur rejoint l’abri avec son relevé.', 'prime-coast', []],
    ['bl_cave', 'La faille ambrée', 'Caverne cristalline · Yautja Prime', 'YAUTJA', 'interact',
      'Franchir les trois repères. Scanner les cristaux, essayer le grappin et éviter les éclats.',
      'La traversée ouvre un passage vers le lieu d’entraînement.', 'amber-cave', []],
    ['bl_trial', 'La main et le tranchant', 'Caverne · cercle d’entraînement', 'YAUTJA', 'reflex',
      'Approcher l’appareil au deuxième plan. Lancer l’épreuve puis réussir trois parades au signal.',
      'Trois parades maîtrisées. Cet exercice transmet aux jeunes un récit de Dek et Kwei.', 'amber-cave', []],
    ['bl_ship', 'Ce que les chasses laissent', 'Vaisseau de Kwei · salle des trophées', 'SHIP', 'collect',
      'Examiner les trophées et le râtelier. Reconstituer les réserves avant le départ.',
      'Le vaisseau est prêt. Le choix de la prochaine proie appartient au chasseur.', 'kwei-trophy-room', []],
    ['bl_cockpit', 'Choisir sa chasse', 'Vaisseau de Kwei · cockpit', 'SHIP', 'interact',
      'Approcher la console au deuxième plan, ouvrir l’hologramme et choisir une proie.',
      'Une signature de vaisseau approche. La route choisie reste disponible au sas.', 'kwei-cockpit', []],
    ['bl_serpent', 'Sous les strates', 'Rivage · piste inventée pour le jeu', 'YAUTJA', 'boss',
      'Affronter le serpent des strates. Son attaque est annoncée avant chaque assaut.',
      'La chasse du serpent est achevée. Cette créature vivante est une création du jeu.', 'prime-coast', ['prime_serpent']],
    ['bl_bison', 'La charge du troupeau', 'Genna · exercice de chasse', 'GENNA', 'boss',
      'Tenir la distance, parer la charge ou piéger son approche.',
      'Exercice terminé. Le relevé du Bone Bison est conservé.', 'genna', ['bone_bison_boss']],
    ['bl_kalisk', 'Respecter l’invincible', 'Genna · territoire du Kalisk', 'GENNA', 'survive',
      'Observer le Kalisk, esquiver ses assauts et gagner l’abri. Il ne peut pas être tué ici.',
      'Le chasseur se retire avec son observation. Le Kalisk reste vivant.', 'genna', ['kalisk_boss']]
  ];
  const scenes = rows.map((r, i) => ({id: r[0], title: r[1], location: r[2], environment: r[3],
    objectiveType: r[4], objective: r[5], canonOutcome: r[6], backdrop: r[7], enemies: r[8],
    profile: 'DEPTH', chapter: i + 1, width: r[0] === 'bl_trial' ? 1800 : 2600,
    targetCount: r[4] === 'collect' ? 4 : r[4] === 'interact' ? (r[0] === 'bl_cockpit' ? 1 : 3) : 0,
    gear: [...gear], actors: ['Chasseur du clan'], canonLock: false, bridge: true,
    provenance: 'original-playable-adaptation',
    next: i < 6 ? [rows[i + 1][0]] : [], prev: i > 0 && i < 7 ? [rows[i - 1][0]] : []}));
  D.campaigns.push({id: 'expedition', title: 'EXPÉDITION — HÉRITAGES DE PRIME',
    subtitle: 'Traversée et exercices originaux, accessibles séparément des événements du film.',
    playable: ['Chasseur du clan'], scenes});
  globalThis.BADLANDS_EXPEDITION_DATA = Object.freeze({
    preys: [
      {id: 'serpent', scene: 'bl_serpent', art: 'prime_serpent', title: 'Serpent des strates',
        habitat: 'Yautja Prime · strates côtières', note: 'Espèce originale imaginée pour le jeu.', objective: 'Chasse'},
      {id: 'bison', scene: 'bl_bison', art: 'bone_bison', title: 'Bone Bison',
        habitat: 'Genna · passage du troupeau', note: 'Créature de Badlands · exercice original.', objective: 'Affrontement'},
      {id: 'kalisk', scene: 'bl_kalisk', art: 'kalisk', title: 'Kalisk',
        habitat: 'Genna · zone de retrait', note: 'Régénération conservée ; observation et retraite.', objective: 'Survie'}
    ]
  });
})();
