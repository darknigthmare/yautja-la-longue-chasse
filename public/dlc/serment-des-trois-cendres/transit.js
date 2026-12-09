/* Deux traversées à la barre entre les actes. Toutes les coordonnées sont en unités de carte. */
'use strict';
window.CinderTransit = (() => {
  const WIDTH=2280, HEIGHT=910, VIEW_W=820, VIEW_H=455;
  const lanes = {
    2: {
      name:'Le chenal des carcasses', world:'ORUN-KEL', kind:'remorqueur',
      goal:'Remorquer le coffre du registre à travers le champ d’épaves. Présenter le coffre à chaque portique.',
      start:[115,700], stops:[[560,222,'Portique de pesée'],[1110,685,'Goulotte du traîneau'],[1560,219,'Bassin de transfert'],[2100,630,'Rampe du vaisseau']],
      blocks:[[310,340,165,330],[648,40,170,296],[800,432,140,340],[1000,210,205,126],[1230,515,155,325],[1435,280,165,100],[1700,35,152,376],[1780,520,105,236]],
      notes:['Le registre est intact. La pesée confirme que le lest et le coffre sont toujours attelés.','Le traîneau quitte ses rails de sel. La coque basse peut franchir le bassin.','Les amarres du vaisseau sont en vue. Le coffre porte encore le nom de la pilote.','Le treuil du vaisseau prend le coffre. Sa’ren peut lire le dernier transfert.']
    },
    5: {
      name:'Le bac sans fanal', world:'NÉMÉTHIS', kind:'bac',
      goal:'Transporter les douze rescapés de la halte du gué jusqu’à trois pontons sûrs. Couper le fanal dans les cônes de veille.',
      start:[120,235], stops:[[660,615,'Ponton des Saules'],[1365,258,'Ponton des Racines'],[2080,690,'Ponton du Refuge']],
      blocks:[[302,80,125,380],[585,695,240,115],[765,258,180,207],[958,516,130,245],[1195,34,160,140],[1490,375,182,252],[1790,70,115,288],[1850,691,104,150]],
      lookouts:[[610,350],[1085,370],[1745,546]],
      notes:['Quatre passagers débarquent au feu des Saules. Il en reste huit avec la pilote.','Quatre autres rejoignent le refuge par les Racines. Er indique aux derniers comment tenir la rambarde.','Douze passagers à terre. La pilote peut enfin remettre au chasseur la lecture de la clef.']
    }
  };

  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const length=(dx,dy)=>Math.hypot(dx,dy);
  function distance(a,b){return length(a.x-b.x,a.y-b.y);}
  function withinBlock(x,y,r,blocks) {
    return blocks.some(([bx,by,bw,bh])=>length(x-clamp(x,bx,bx+bw),y-clamp(y,by,by+bh))<r);
  }
  function line(g,points,color,width=1) {
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  function dot(g,x,y,r,color){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill();}
  function el(tag,text,cls) {const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}

  function open(index,complete) {
    const route=lanes[index];
    if(!route || document.getElementById('transit-frame'))return;
    const tug=index===2;
    const owner=new URLSearchParams(location.search).get('chronique')||'libre';
    const key='yautja.cendres.traversee.v1.'+owner+'.'+index;
    let stop=0;
    try{const prior=Number(localStorage.getItem(key));if(Number.isInteger(prior)&&prior>0&&prior<route.stops.length)stop=prior;}catch{}
    const spawn=()=>stop?route.stops[stop-1]:route.start;
    const vessel={x:0,y:0,vx:0,vy:0,bearing:0},load={x:0,y:0};
    const down=new Set(),touch=new Set();
    let integrity=3,motorMode=false,sonar=0,tick=0,exposure=0,cooldown=0,raf=0,previous=0,active=true,ready=false;
    let targetClick=null;
    const dialog=el('dialog');dialog.id='transit-frame';dialog.setAttribute('aria-labelledby','transit-title');
    const wrapper=el('article'),status=el('p',route.goal,'transit-notice');status.setAttribute('role','status');
    const heading=el('h2',route.name);heading.id='transit-title';
    const canvas=el('canvas');canvas.width=VIEW_W;canvas.height=VIEW_H;canvas.tabIndex=0;
    canvas.setAttribute('aria-label','Carte de navigation. Flèches, ZQSD ou clic pour gouverner ; E pour accoster, R pour sonder, X pour changer de mode.');
    const g=canvas.getContext('2d');
    const art=window.CinderFieldArt,illustration=window.CinderSceneArt;
    const hud=el('p',null,'transit-hud'), objective=el('strong'), functions=el('div',null,'transit-helm'),pad=el('div',null,'transit-cross');
    function button(label,action) {const b=el('button',label,'outline');b.type='button';b.onclick=action;return b;}
    const act=button('Accoster · E',dock), mode=button('',changeMode), sounding=button('Sonder · R',pulse);
    const helm=el('button','Prendre la barre','outline');helm.type='button';
    function putMode(){mode.textContent=tug?(motorMode?'Amarre courte · X':'Amarre longue · X'):(motorMode?'Fanal éteint · X':'Fanal allumé · X');mode.setAttribute('aria-pressed',String(motorMode));}
    function changeMode(){if(!ready)return;motorMode=!motorMode;putMode();status.textContent=tug?(motorMode?'Amarre courte : la charge suit dans les passes étroites.':'Amarre longue : vitesse de croisière.'):motorMode?'Le bac avance en silence sous les racines.':'Fanal rallumé. Les veilleurs peuvent repérer votre sillage.';}
    function pulse(){if(!ready)return;sonar=3.8;const goal=route.stops[stop];status.textContent='Écho de '+goal[2]+' à '+Math.round(length(goal[0]-vessel.x,goal[1]-vessel.y))+' unités.';}
    function reset(){const [x,y]=spawn();Object.assign(vessel,{x,y,vx:0,vy:0,bearing:0});Object.assign(load,{x:x-26,y});targetClick=null;integrity=3;exposure=0;sonar=2;cooldown=1.3;}
    function dock(){
      if(!ready||!active)return;
      const [x,y]=route.stops[stop], target={x,y};
      if(distance(vessel,target)>71||(tug&&distance(load,target)>82)){status.textContent=tug?'Le remorqueur et son coffre doivent entrer dans le cercle du portique.':'Approchez le bac du ponton signalé.';return;}
      const message=route.notes[stop++];
      if(stop===route.stops.length){
        ready=false;active=false;cancelAnimationFrame(raf);down.clear();touch.clear();hud.textContent='Traversée accomplie';objective.textContent=route.name;
        functions.replaceChildren(button('Continuer la chronique',finish));pad.remove();status.textContent=message;
        try{localStorage.removeItem(key);}catch{}
        functions.querySelector('button').focus();return;
      }
      try{localStorage.setItem(key,String(stop));}catch{}
      integrity=3;exposure=0;status.textContent=message;sonar=2;updateHud();
    }
    function updateHud(){const target=route.stops[stop];if(!target)return;objective.textContent=target[2]+' · '+(stop+1)+' / '+route.stops.length;
      hud.textContent=tug?'Coque '+integrity+' / 3 · '+(motorMode?'Amarre courte':'Amarre longue'):'Passagers à bord '+(12-stop*4)+' / 12 · Alerte '+Math.round(exposure*100)+' %';}
    function damage(reason){if(cooldown>0)return;cooldown=1.25;
      if(--integrity<=0){reset();status.textContent='L’équipage vous ramène au dernier point sûr. Reprenez la manœuvre.';}
      else{status.textContent=reason;vessel.vx*=-.28;vessel.vy*=-.28;targetClick=null;}
    }
    function move(dt) {
      const key=k=>down.has(k)||touch.has(k);let dx=+key('right')-+key('left'),dy=+key('down')-+key('up');
      if(dx||dy)targetClick=null;
      if(!dx&&!dy&&targetClick){const d=distance(targetClick,vessel);if(d>11){dx=(targetClick.x-vessel.x)/d;dy=(targetClick.y-vessel.y)/d;}else targetClick=null;}
      const d=length(dx,dy);if(d>1){dx/=d;dy/=d;}
      const speed=(tug?148:156)*(motorMode?.64:1);
      const inertia=Math.min(1,dt*(motorMode?5.2:2.8));
      vessel.vx+=(dx*speed-vessel.vx)*inertia;vessel.vy+=(dy*speed-vessel.vy)*inertia;
      const nx=clamp(vessel.x+vessel.vx*dt,20,WIDTH-20),ny=clamp(vessel.y+vessel.vy*dt,20,HEIGHT-20);
      if(!withinBlock(nx,vessel.y,14,route.blocks))vessel.x=nx;else if(Math.abs(vessel.vx)>32)damage('La proue heurte la paroi. Reculez puis contournez-la.');
      if(!withinBlock(vessel.x,ny,14,route.blocks))vessel.y=ny;else if(Math.abs(vessel.vy)>32)damage('Flanc touché. Laissez glisser la coque le long du bord.');
      if(length(vessel.vx,vessel.vy)>7)vessel.bearing=Math.atan2(vessel.vy,vessel.vx);
      if(tug){
        const gap=distance(vessel,load),rope=motorMode?24:53;
        if(gap>rope){const pull=(gap-rope)/gap;const lx=load.x+(vessel.x-load.x)*pull,ly=load.y+(vessel.y-load.y)*pull;
          if(withinBlock(lx,ly,9,route.blocks)){vessel.x-=(vessel.x-load.x)*pull;vessel.y-=(vessel.y-load.y)*pull;damage('Le coffre a accroché une épave. Raccourcissez l’amarre et revenez dans l’axe.');}
          else{load.x=lx;load.y=ly;}
        }
      }else{
        let seen=false;
        if(!motorMode)route.lookouts.forEach(([x,y],i)=>{const a=Math.atan2(vessel.y-y,vessel.x-x),rot=Math.sin(tick*.48+i)*1.8+i;
          if(length(vessel.x-x,vessel.y-y)<182&&Math.cos(a-rot)>.88)seen=true;});
        exposure=clamp(exposure+(seen?.56:-.23)*dt,0,1);if(exposure>=1){reset();status.textContent='Un projecteur accroche le bac. La passeuse le ramène sous les racines du dernier ponton.';}
      }
      if(tug&&distance(vessel,{x:route.stops[stop][0],y:route.stops[stop][1]})<71)targetClick=null;
    }
    function camera(){return {x:clamp(vessel.x-VIEW_W*.44,0,WIDTH-VIEW_W),y:clamp(vessel.y-VIEW_H*.53,0,HEIGHT-VIEW_H)};}
    function draw(){
      const cam=camera(), tint=tug?'#c7ac79':'#64b89d';g.fillStyle=tug?'#27312e':'#112d32';g.fillRect(0,0,VIEW_W,VIEW_H);
      g.save();g.translate(-cam.x,-cam.y);
      const col=tug?'#75816b':'#416c69';
      for(let i=0;i<180;i++){const x=(i*479+39)%WIDTH,y=(i*271+83)%HEIGHT;if(x<cam.x-20||x>cam.x+VIEW_W+20||y<cam.y||y>cam.y+VIEW_H)continue;
        line(g,[[x-7,y],[x+4,y-2],[x+12,y-1]],col);}
      for(const [x,y,w,h] of route.blocks){
        g.fillStyle=tug?'#726b59':'#294c40';g.strokeStyle=tug?'#b9a477':'#547963';g.lineWidth=3;
        g.fillRect(x,y,w,h);g.strokeRect(x+1,y+1,w-2,h-2);
        g.save();g.beginPath();g.rect(x+1,y+1,w-2,h-2);g.clip();
        if(tug){for(let j=12;j<h+w;j+=24)line(g,[[x+j,y],[x+j-h,y+h]],'#454b41',2);g.strokeStyle='#c7bda4';g.strokeRect(x+w*.17,y+h*.2,w*.66,h*.59);}
        else{for(let j=0;j<Math.ceil(w*h/650);j++){const sx=x+(j*47+20)%w,sy=y+(j*61+13)%h;dot(g,sx,sy,13+j%11,j%2?'#456a50':'#345944');line(g,[[sx,sy],[sx-13,sy+12],[sx-25,sy+18]],'#638263',2);}}
        g.restore();
        art.draw(g,tug?'wreck-slab':'mangrove-islet',x+w/2,y+h/2,w-4,h-4);
      }
      if(!tug)route.lookouts.forEach(([x,y],i)=>{const a=Math.sin(tick*.48+i)*1.8+i;g.fillStyle='#e1cd7932';g.beginPath();g.moveTo(x,y);g.arc(x,y,182,a-.48,a+.48);g.closePath();g.fill();dot(g,x,y,8,'#ceb686');art.draw(g,'watchpost',x,y-3,35,36);});
      route.stops.forEach(([x,y,,],i)=>{if(i>stop&&sonar<=0)return;
        art.draw(g,tug?(i===route.stops.length-1?'dock-ramp':'dock-gate'):'pontoon',x+22,y-17,57,51);
        g.lineWidth=i===stop?3:1;g.strokeStyle=i===stop?'#f2c981':'#698779';g.beginPath();g.arc(x,y,47,0,Math.PI*2);g.stroke();
        g.fillStyle=i===stop?'#f2c981':'#a1b6a6';g.font='bold 19px sans-serif';g.fillText(String(i+1),x-5,y+7);});
      if(sonar>0){g.strokeStyle='#90d7bc87';g.lineWidth=2;g.beginPath();g.arc(vessel.x,vessel.y,20+(4-sonar)*49,0,Math.PI*2);g.stroke();}
      if(!tug && length(vessel.vx,vessel.vy)>18) illustration.effect(g,'wake',vessel.x-Math.cos(vessel.bearing)*24,vessel.y-Math.sin(vessel.bearing)*24,34,vessel.bearing+.64,.65);
      if(tug){line(g,[[vessel.x,vessel.y],[load.x,load.y]],'#d5caaa',2);g.fillStyle='#b58d57';g.fillRect(load.x-8,load.y-6,16,12);g.strokeStyle='#ffdf99';g.strokeRect(load.x-8,load.y-6,16,12);art.draw(g,'cargo-sled',load.x,load.y,31,25,Math.atan2(vessel.y-load.y,vessel.x-load.x));}
      g.save();g.translate(vessel.x,vessel.y);g.rotate(vessel.bearing);
      if(!art.draw(g,tug?'tug':motorMode?'ferry-dark':'ferry',0,0,tug?51:63,tug?34:38)){g.beginPath();g.moveTo(17,0);g.lineTo(1,-10);g.lineTo(-14,-9);g.lineTo(-18,0);g.lineTo(-14,9);g.lineTo(1,10);g.closePath();g.fillStyle='#d0cab0';g.fill();g.strokeStyle='#191f20';g.lineWidth=3;g.stroke();
      g.fillStyle=tug?'#906d3e':'#4b725e';g.fillRect(-8,-5,16,10);}if(tug)dot(g,14,0,2,'#fbdaa0');g.restore();g.restore();
      if(stop<route.stops.length){const [tx,ty]=route.stops[stop],ax=tx-cam.x,ay=ty-cam.y;
        if(ax<25||ax>VIEW_W-25||ay<25||ay>VIEW_H-25){const ux=clamp(ax,23,VIEW_W-23),uy=clamp(ay,23,VIEW_H-23);dot(g,ux,uy,14,'#202923');g.fillStyle=tint;g.font='bold 18px sans-serif';g.fillText(String(stop+1),ux-5,uy+6);}}
    }
    const keys={arrowup:'up',z:'up',w:'up',arrowdown:'down',s:'down',arrowleft:'left',q:'left',a:'left',arrowright:'right',d:'right'};
    function input(e,on){const k=e.key.toLowerCase();if(!ready||!active)return;
      if(keys[k]){e.preventDefault();on?down.add(keys[k]):down.delete(keys[k]);}
      else if(on&&!e.repeat&&['e','r','x'].includes(k)){e.preventDefault();if(k==='e')dock();if(k==='r')pulse();if(k==='x')changeMode();}}
    function frame(t){if(!active)return;const dt=previous?Math.min((t-previous)/1000,.06):0;previous=t;
      if(ready&&document.visibilityState==='visible'){tick+=dt;sonar=Math.max(0,sonar-dt);cooldown=Math.max(0,cooldown-dt);move(dt);updateHud();}
      draw();raf=requestAnimationFrame(frame);}
    function clear(){down.clear();touch.clear();targetClick=null;previous=0;}
    function finish(){clear();cancelAnimationFrame(raf);window.removeEventListener('blur',clear);dialog.close();dialog.remove();complete();}
    dialog.addEventListener('keydown',e=>input(e,true));dialog.addEventListener('keyup',e=>input(e,false));window.addEventListener('blur',clear);
    dialog.addEventListener('cancel',e=>e.preventDefault());
    canvas.onpointerdown=e=>{if(!ready)return;const r=canvas.getBoundingClientRect(),cam=camera();
      targetClick={x:cam.x+(e.clientX-r.left)/r.width*VIEW_W,y:cam.y+(e.clientY-r.top)/r.height*VIEW_H};canvas.focus({preventScroll:true});};
    for(const [dir,label,icon] of [['up','Haut','▲'],['left','Gauche','◀'],['down','Bas','▼'],['right','Droite','▶']]){
      const b=button(icon,()=>{});b.setAttribute('aria-label',label);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);touch.add(dir);};b.onpointerup=b.onpointercancel=()=>touch.delete(dir);pad.append(b);}
    putMode();reset();updateHud();functions.append(helm);
    helm.onclick=()=>{ready=true;functions.replaceChildren(act,sounding,mode);status.textContent=route.goal;canvas.focus({preventScroll:true});};
    wrapper.append(el('small',route.world+' · TRAVERSÉE','eyebrow'),heading,objective,canvas,hud,status,functions,pad);
    dialog.append(wrapper);document.body.append(dialog);dialog.showModal();helm.focus();raf=requestAnimationFrame(frame);
  }
  return {open,lanes};
})();
