/* Extraits du biomask récupérés au cours de chaque chapitre. */
'use strict';
window.CinderEvidence = (() => {
  const dossiers = [
    {
      title:'Qui a porté le masque ?', task:'Relier la marche du porteur à la mémoire de la pilote.',
      records:[
        ['Semelle du palan','L’empreinte enfonce le sable aussi profondément des deux côtés. Le talon ne traîne pas.'],
        ['Jugulaire','L’attache était encore bouclée au moment du relevé. Sa longueur a peu varié.'],
        ['Visite médicale','La pilote protège le bord intérieur du pied depuis une fracture. Ses marques sont dissymétriques.'],
        ['Poussière rouge','Le vent charge de la même poussière la moitié nord des salines.']
      ], pair:[0,2], conclusions:['La pilote est retournée seule vers la tente.','Quelqu’un a transporté le masque à sa place.','Le masque est tombé d’une barge.'], solution:1,
      clue:'Cherchez deux mesures qui portent sur la même partie du corps.', finding:'La piste symétrique mène au porteur du masque. Le phare est sa dernière destination connue.'
    },
    {
      title:'Combien de voix ?', task:'Comparer les traces sonores indépendamment du délai des relais.',
      records:[
        ['Miroir · échantillon A','La voix frappe deux coups ; un grain crisse contre le micro entre les deux.'],
        ['Phare · horloge','La minuterie du phare avance de huit secondes à chaque aube.'],
        ['Lac · bruit ambiant','Le vent change de direction après la tombée de la nuit.'],
        ['Halite et crête · échantillons B/C','Après compensation du décalage, le même crissement occupe exactement le même intervalle entre les coups.']
      ], pair:[0,3], conclusions:['Les trois relais rediffusent un même appel enregistré.','La pilote marche d’un relais à l’autre.','Trois passagers répondent chacun leur tour.'], solution:0,
      clue:'Un détail parasite commun à plusieurs enregistrements en révèle l’origine.', finding:'Le fil de retour conduit à la nef. Les trois émissions sont issues d’un appel unique.'
    },
    {
      title:'Le dernier embarquement', task:'Rétablir ce que la pilote savait après l’échouage.',
      records:[
        ['Baromètre de soute','La pression est revenue à sa valeur de consigne après le choc.'],
        ['Réfectoire · départ','Trois râteliers de quatre bols étaient vides après l’appel du matin.'],
        ['Registre de transfert','« Douze au transfert. » L’écriture traverse la déchirure faite lors de l’échouage. Une feuille de racine sert de signet.'],
        ['Inventaire du lest','La nef emportait dix-neuf masses identiques ; la dix-neuvième a glissé au premier choc.']
      ], pair:[1,2], conclusions:['La nef est partie à vide.','Le nombre de survivants reste inconnu après le choc.','Les douze passagers ont survécu au transfert.'], solution:2,
      clue:'Il faut une mesure au départ et une autre prise après l’accident.', finding:'Douze voyageurs ont rejoint une autre embarcation. Le signet et le témoignage désignent la mangrove de Néméthis.'
    },
    {
      title:'Par où ramener le convoi ?', task:'Trouver une voie praticable quand le chenal monte.',
      records:[
        ['Laisse de crue','Sur les piliers bas, les fibres arrachées marquent une crue au-dessus du tablier.'],
        ['Lanterne immergée','Une lueur sous la surface reste visible du rivage ; son socle manque.'],
        ['Bac de fret','La plaque signale qu’il reste trois emplacements pour des caisses vides.'],
        ['Racines hautes','Les anneaux polis sur la ligne de retour sont au-dessus de la laisse de crue et reliés par la même amarre.']
      ], pair:[0,3], conclusions:['Suivre la lueur immergée.','Baliser les anneaux de la ligne haute.','Réserver le tablier bas au retour.'], solution:1,
      clue:'Superposez la hauteur de l’eau à celle des attaches continues.', finding:'La ligne haute offre une main courante continue jusqu’au feu des passeurs.'
    },
    {
      title:'L’appel des rescapés', task:'Vérifier indépendamment le compte annoncé au refuge.',
      records:[
        ['Nasse · sortie','La pilote entaille l’amarre à chaque groupe sorti : quatre, quatre, quatre.'],
        ['Flotteurs','Cinq bouées de secours flottent vides en aval des pontons.'],
        ['Gué · arrivée','La passeuse donne un bol marqué à chacun. Les douze numéros du bord sont présents, chacun une fois.'],
        ['Balise de quai','Le dernier appel de détresse enregistré continue de se répéter.']
      ], pair:[0,2], conclusions:['La rediffusion prouve qu’un groupe est encore prisonnier.','Chaque bouée vide indique un disparu.','Les douze passagers sont rentrés au gué.'], solution:2,
      clue:'Comparez une observation à la sortie de la nasse à une autre faite au gué.', finding:'Sa’ren peut rendre les douze bols aux familles. La pilote accepte d’indiquer où repose la clef.'
    },
    {
      title:'Le sens de la clef', task:'Identifier le dernier quai réellement visé par les convois.',
      records:[
        ['Gravure du boîtier','Le sceau de Sa’ren a été frappé sur le métal plusieurs années auparavant.'],
        ['Mémoire de sortie','Dernière ligne écrite : « sortie Néméthis ; requête de transfert 7-K ».'],
        ['Tampon de réception','Le ticket 7-K a reçu l’accusé « Varkhess, Fonderie basse ». Le suivant est vierge.'],
        ['Profondeurs de cale','La coque noyée repose dans deux mètres de limon compact.']
      ], pair:[1,2], conclusions:['Prendre le cap de la fonderie basse de Varkhess.','Chercher une seconde clef au phare.','Rentrer au refuge d’Orun-Kel.'], solution:0,
      clue:'Une demande et son accusé de réception portent le même numéro.', finding:'La traversée aboutit au quai de Varkhess où transitent les insignes.'
    },
    {
      title:'À qui appartiennent les insignes ?', task:'Joindre la preuve qui permettra aux maisons de révoquer les sceaux.',
      records:[
        ['Calque des matrices','Chaque empreinte copiée porte le numéro d’une matrice. Les sillons de griffe se répètent sur les trois lots.'],
        ['Bouclier thermique','Une plaque de refroidissement a été remplacée il y a quatre jours.'],
        ['Contrat de fonte','La masse livrée correspond à la quantité commandée, au poids d’un bol près.'],
        ['Écriture sous les numéros','Keshra a ajouté en dessous de chacun des douze numéros de matrice le nom entier de son porteur.']
      ], pair:[0,3], conclusions:['Afficher le poids du métal à la forge.','Transmettre les correspondances entre noms et matrices.','Détruire la page pour protéger les maisons.'], solution:1,
      clue:'Les maisons doivent identifier précisément quel sceau révoquer.', finding:'Les Enforcers reçoivent la liste nominative. Sa’ren joint son nom au registre comme garant des routes.'
    },
    {
      title:'Quand figer la coulée ?', task:'Valider la consignation avant l’ouverture de la grande porte.',
      records:[
        ['Chaîne des soufflets','Les deux soufflets sont immobiles et le volet d’admission est fermé. Le manomètre reste à zéro.'],
        ['Quai d’arrivée','Le feu du quai indique la présence prochaine d’une patrouille.'],
        ['Lit de coulée','Les deux empreintes maîtresses sont sorties des rails. La scorie a pris une peau mate et continue.'],
        ['Caméra du seuil','Deux lueurs rouges passent encore derrière la porte des fours.']
      ], pair:[0,2], conclusions:['Rouvrir l’admission pour faire sortir les deux silhouettes.','Attendre qu’un nouveau lot entre dans les rails.','Engager le verrou maintenant et condamner la coulée.'], solution:2,
      clue:'Les conditions décisives sont la pression de la forge et l’état des matrices.', finding:'La coulée ne peut plus multiplier les insignes. Seule la halle sépare encore le chasseur des deux Sith.'
    }
  ];

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }
  function open(index, complete) {
    if (document.querySelector('#cinder-evidence')) return;
    const dossier = dossiers[index];
    if (!dossier) return;
    const dialog = node('dialog');
    dialog.id = 'cinder-evidence';
    dialog.setAttribute('aria-labelledby','case-heading');
    const article = node('article');
    const title = node('h2', dossier.title);
    title.id = 'case-heading';
    const form = node('form');
    const evidence = node('fieldset');
    evidence.append(node('legend','Relier deux relevés'));
    const inputs = dossier.records.map(([label, description],i) => {
      const input = node('input');
      input.type = 'checkbox';
      const row = node('label');
      const body = node('span');
      body.append(node('strong',label),node('span',description));
      row.append(input);window.CinderSceneArt?.gesture(row,window.CinderFieldArt.clue(index,i));row.append(body);
      evidence.append(row);
      return input;
    });
    const conclusion = node('select');
    conclusion.id = 'case-conclusion';
    conclusion.append(new Option('Choisir une conclusion…',''));
    for (const [i, label] of dossier.conclusions.entries()) conclusion.append(new Option(label,String(i)));
    const caption = node('label','Conclusion à inscrire');
    caption.htmlFor = conclusion.id;
    const send = node('button','Consigner le recoupement','outline');
    send.type = 'submit';
    const feedback = node('p');
    feedback.setAttribute('role','status');
    form.append(evidence,caption,conclusion,send,feedback);
    article.append(node('small','DOSSIER DU BIOMASK','eyebrow'),title,node('p',dossier.task),form);
    dialog.append(article);
    document.body.append(dialog);
    dialog.addEventListener('cancel', e=>{e.preventDefault();});
    form.onsubmit = event => {
      event.preventDefault();
      const selected = inputs.flatMap((input,i) => input.checked ? [i] : []);
      if (selected.length !== 2) { feedback.textContent = 'Sélectionnez deux relevés pour les comparer.'; return; }
      if (!dossier.pair.every(i => selected.includes(i))) { feedback.textContent = dossier.clue; return; }
      if (conclusion.value !== String(dossier.solution)) { feedback.textContent = 'Les deux relevés concordent. Relisez-les pour déduire ce qu’ils établissent.'; return; }
      form.remove();
      const next = node('button','Sceller le dossier','outline');
      next.onclick = () => { dialog.close(); dialog.remove(); complete(); };
      article.append(node('p',dossier.finding,'case-finding'),next);
      next.focus();
    };
    dialog.showModal();
  }
  return {open, dossiers};
})();
