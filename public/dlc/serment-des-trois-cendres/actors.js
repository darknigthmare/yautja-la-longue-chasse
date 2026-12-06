'use strict';
window.CinderActors = (() => {
  const cell = 224;
  const images = new Map();
  const sizes = {
    hunter:76, saren:91, vharak:108, keshra:94, pilote:75, passeuse:78,
    er:64, enforcer:91, passager:76, sentinel:85, ranger:79, stalker:79,
    coureur:74, gueule:84
  };
  const loop = (sequence, time, fps) => sequence[Math.floor(Math.max(0,time)*fps)%sequence.length];
  const steps = [1,2,3,2];
  function selection(role,action,time,right){
    if(role==='stalker'){
      // The PIT source has four right-facing drawings followed by four left-facing drawings per motion.
      const rows={idle:0,talk:0,walk:1,prepare:2,guard:2,attack:3,hurt:4,heavy:5,dodge:6,disarmed:6};
      const row=rows[action]??0;
      return row*8+(right?0:4)+loop([0,1,2,3],time,row===0?3:9);
    }
    if(role==='hunter'){
      if(action==='walk')return loop(steps,time,7);
      return ({prepare:4,attack:5,guard:6,aim:4,hurt:7,dodge:2})[action]??0;
    }
    if(role==='vharak'||role==='keshra'){
      if(action==='walk')return loop(steps,time,role==='vharak'?5:8);
      return ({prepare:4,guard:4,attack:5,hurt:6,disarmed:7})[action]??0;
    }
    if(role==='saren'){
      if(action==='hold')return 5;
      if(action==='walk')return loop(steps,time,5);
      if(action==='talk')return loop([0,4,5,4,6,0],time,2.3);
      return action==='bow'?7:action==='listen'?6:0;
    }
    if(role==='coureur'||role==='gueule'){
      if(action==='walk')return loop([1,2,1,0],time,5);
      return action==='forage'?3:0;
    }
    if(action==='walk')return loop([0,1],time,4.5);
    if((role==='ranger'||role==='sentinel')&&['guard','aim','attack','prepare','hurt'].includes(action))return 2;
    if(role==='enforcer'&&action==='talk')return 2;
    if(role==='passager'&&action==='rest')return 2;
    return 0;
  }
  function draw(g,x,y,type,angle,time,action='idle'){
    const role=type==='player'?'hunter':type;
    if(!Object.hasOwn(sizes,role))return false;
    let art=images.get(role);
    if(!art){art=new Image();art.src='art/actors/'+role+'-atlas.webp';images.set(role,art);}
    if(!art.complete||!art.naturalWidth)return false;
    const right=Math.cos(angle)>0,index=selection(role,action,time||0,right);
    const cols=art.naturalWidth/cell,size=sizes[role];
    g.save();g.translate(x,y);g.fillStyle='#10152288';
    g.beginPath();g.ellipse(0,2,size*.175,5,0,0,2*Math.PI);g.fill();
    const flip=role==='stalker'?false:role==='saren'?!right:right;
    g.scale(flip?-1:1,1);
    g.drawImage(art,(index%cols)*cell,Math.floor(index/cols)*cell,cell,cell,-size/2,-size*220/cell+2,size,size);
    g.restore();
    if(role==='hunter'){
      g.save();g.translate(x,y+1);g.rotate(angle);g.fillStyle='#8de6d4';g.beginPath();
      g.moveTo(20,0);g.lineTo(15,3);g.lineTo(16,0);g.lineTo(15,-3);g.fill();g.restore();
    }
    return true;
  }
  return {draw};
})();
