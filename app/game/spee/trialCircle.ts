import {type Bay,type Pet,type BayResult,climateFor,foodFor,needRest,noBay,yesBay,bodyOf,sizeOf} from './wildCargo';
import {beastMetres} from './beastMetres';
import {lineages,type Beast} from './exoLineages';
import {spatialHash} from './exoTerrain';
import {seedOf} from './starCatalog';
import {vivarium} from './vivariumPlan';

/** A sport local to this ship. A touch on the harness, not a wound.
 * Saves contain the actual calls and the time within the last move. Scores,
 * opponents, breaches, fatigue and standings are reconstructed deterministically. */
export const moves=['press','block','swerve','recover'] as const;
export type Move=typeof moves[number];
export const trainingTime=2.82;
export const wordForMove:Record<Move,string>={press:'Charge',block:'Garde',swerve:'Feinte',recover:'Souffle'};
export const advantage:Record<Move,string>={press:'dépasse la feinte',block:'retourne la charge',swerve:'tourne la garde',recover:'rend 4 élans'};
export const cueForMove:Record<Move,string>={press:'Appuis vers l’avant',block:'Posture basse',swerve:'Regard de côté',recover:'Souffle court'};
export type Trial={id:string;practice:boolean;seed:number;calls:Move[];elapsed:number};
export const trialFee:Record<Move,number>={press:2,block:1,swerve:1,recover:0};
const brackets=['Qualification','Demi-finale','Finale'];
const opponents=['Flamme de soufre','Brise-roc','Mante fauve','Masque d’ambre','Lune de fer','Peau de schiste'];
let entries:Beast[]|undefined;
function rival(t:Trial,stage:number){
  entries??=lineages().beast.filter(b=>{
    const v=beastMetres(b,'stalker');
    return !b.kin&&b.roles.some(r=>r==='grazer'||r==='runner'||r==='stalker')&&
      !['voilier','flotteur','trotteur'].includes(b.plan)&&v.length<4.8;
  });
  const i=Math.floor(spatialHash(t.seed,7,5,129)*entries.length);
  const foe=entries[(i+stage*5)%entries.length],name=opponents[(i+stage)%opponents.length];
  const seed=spatialHash(t.seed,stage,12,149);return {name,foe,seed};
}

const beats:Record<Move,Move>={press:'swerve',block:'press',swerve:'block',recover:'recover'};
const spend=(energy:number,move:Move)=>Math.min(7,energy+(move==='recover'?4:0)-trialFee[move]);
function result(a:Move,b:Move){
  if(a===b)return 0;
  if(a==='recover')return b==='block'?0:-1;
  if(b==='recover')return a==='block'?0:1;
  return beats[a]===b?1:-1;
}
const clanMove=(plan:string):Move=>['carapace','bossu','colosse'].includes(plan)?'block':
  ['galopeur','rodeur','griffeur','dresse'].includes(plan)?'press':'swerve';
export function boutOf(t:Trial,m:Pet){
  let stage=0,us=0,them=0,turn=0,hero=7,other=7,done=false,won=false,legal=true;
  const heroMove=clanMove(bodyOf(m).plan),ratings=[0,0,0];
  let last:{a:Move;b:Move;point:number}|null=null;
  let challenger=rival(t,stage),next:Move='press';
  for(let i=0;i<=t.calls.length;i++){
    const style=clanMove(challenger.foe.plan),r=spatialHash(t.seed,i,stage+1,231);
    next=other===0||other<3&&r<.28?'recover':r<.43?style:moves[Math.floor(r*92)%3];
    if(trialFee[next]>other)next='recover';
    const a=t.calls[i];
    if(i===t.calls.length)break;
    if(done||!moves.includes(a)||trialFee[a]>hero){legal=false;break;}
    if(i===t.calls.length-1&&t.elapsed<trainingTime)break;
    const point=result(a,next);last={a,b:next,point};
    if(point>0)us++;else if(point<0)them++;
    // A natural stance takes less effort. Repeating it still has a counter.
    hero=spend(hero,a)+Number(a===heroMove&&hero<7&&m.lessons>=2);
    other=spend(other,next)+Number(next===style&&other<7&&stage>0);
    turn++;ratings[stage]=us;
    if(us===3||them===3||turn===9){
      won=us>them;
      if(!won||t.practice||stage===2)done=true;
      else {
        stage++;challenger=rival(t,stage);us=them=turn=0;
        hero=Math.min(7,hero+2);other=7;
      }
    }
  }
  const moving=!!t.calls.length&&t.elapsed<trainingTime;
  const usMove=moving?t.calls.at(-1)!:undefined;
  const points=ratings.reduce((sum,n)=>sum+n,0);
  return {...challenger,heroMove,points,legal,moving,usMove,next,point:usMove?result(usMove,next):0,
    label:t.practice?'Entraînement':brackets[stage],last,stage,done,won,us,them,turn,hero,other};
}

const pausedTrial=(b:Bay)=>b.trial&&b.residents.find(m=>m.id===b.trial?.id);
export function trialError(m:Pet){
  if(m.bed!=='pen')return 'Installe ce compagnon au vivier';
  if(m.mode!==climateFor(m))return 'Règle d’abord le climat de l’enclos';
  const need=needRest(m);if(need)return need;
  if(!m.lessons)return 'Apprendre le rappel';
  if(m.cooldown>0)return 'Termine la récupération';
  if(['voilier','flotteur'].includes(bodyOf(m).plan))return 'Épreuve réservée aux animaux terrestres';
  const g=sizeOf(m);
  if(g.length>6.85||g.width>3.9||g.height>4.65)return 'Ce gabarit dépasse la lice';
  return '';
}
export function enterTrial(b:Bay,m:Pet,practice:boolean):BayResult{
  if(!b.residents.includes(m)||b.trial)return noBay('Lice indisponible');
  const error=trialError(m);if(error)return noBay(error);
  if(!practice&&m.lessons<2)return noBay('Deux leçons pour le tournoi');
  b.trial={id:m.id,seed:seedOf(m.id+'/'+b.serial+'/'+b.played),practice,calls:[],elapsed:0};
  return yesBay('La lice est ouverte');
}
export function trialOrder(b:Bay,cmd:Move|'finish'|'leave'){
  const t=b.trial,m=pausedTrial(b);
  if(!t||!m)return noBay('Épreuve terminée');
  const r=boutOf(t,m);
  if(r.done){
    b.trial=null;
    const value=r.points*10+(r.won?15:0)+r.stage*5;
    m.bond=Math.min(100,m.bond+(t.practice?3:r.won?9:5));
    m.fatigue=Math.min(100,m.fatigue+(t.practice?6:14+r.stage*5));
    m.food=Math.max(0,m.food-(t.practice?5:12));
    m.rest=t.practice?8:18;m.rests++;
    if(t.practice)return yesBay(m.name+' · Entraînement terminé, retour au vivier');
    b.played++;b.score+=value;b.best=Math.max(value,b.best);
    if(r.won){
      m.wins++;b.wins++;
      b.stock[foodFor(m)]=Math.min(24,b.stock[foodFor(m)]+2);
      b.stock.care=Math.min(8,b.stock.care+1);
    }else m.losses++;
    return yesBay(m.name+' · '+value+' points'+(r.won?' · Prime de finale':'')+' · Repos');
  }
  if(cmd==='leave'){b.trial=null;return yesBay('Retrait · Aucun point attribué');}
  if(cmd==='finish'||!moves.includes(cmd)||r.moving)return noBay('Attends la fin du mouvement');
  if(trialFee[cmd]>r.hero)return noBay('Élan insuffisant');
  t.calls.push(cmd);t.elapsed=0;return yesBay(wordForMove[cmd]);
}
export function stepTrial(b:Bay,dt:number){
  const t=b.trial;
  if(t?.calls.length&&t.elapsed<trainingTime)t.elapsed=Math.min(trainingTime,t.elapsed+dt);
}
export function validTrial(b:Bay){
  const t=b.trial,m=pausedTrial(b);
  if(t===null)return true;
  if(!t||typeof t!=='object'||Object.keys(t).sort().join(' ')!=='calls elapsed id practice seed'||
    !m||t.seed!==seedOf(m.id+'/'+b.serial+'/'+b.played)||!Number.isFinite(t.elapsed)||
    t.elapsed<0||t.elapsed>trainingTime||typeof t.practice!=='boolean'||trialError(m)||!t.practice&&m.lessons<2||
    !Array.isArray(t.calls)||(!t.calls.length&&t.elapsed!==0)||t.calls.length>(t.practice?9:27)||!t.calls.every(c=>moves.includes(c)))return false;
  return boutOf(t,m).legal;
}

/** Two physical competitors turn for the touch, recoil, then walk back. The
 * contact radius comes from their measured adult length and the stance. */
export function trialPose(t:Trial,r:ReturnType<typeof boutOf>,side:-1|1,length:number){
  const move=side===-1?r.usMove:r.moving?r.next:undefined;
  const f=t.elapsed/trainingTime,smooth=(n:number)=>{const a=Math.min(1,Math.max(0,n));return a*a*(3-2*a);};
  const go=move?smooth(f/.38)*(1-smooth((f-.52)/.48)):0;
  const touch=move&&r.point*side>0?Math.max(0,1-Math.abs(f-.46)*8):0;
  const defend=move==='block'||move==='recover',bias=move==='swerve'?1.54:0;
  const reach=defend?2.45:Math.max(.7,length*.44);
  const dz=side*(5.6-(5.6-reach)*go+touch*.51);
  const dx=side*(bias*go+Math.sin(f*Math.PI)*go*.26);
  const stride=move?(1-Math.abs(2*f-1))*8:0;
  return {x:vivarium.track.x+dx,z:vivarium.track.z+dz,
    yaw:side===1?0:Math.PI,stride,walk:go>0?Math.abs(1-go):0,pitch:-touch*.16,
    crouch:defend?go*.19:0,gape:!defend?Math.max(0,1-Math.abs(f-.41)*7):0};
}
