import {onLine,surveyLines,type Line} from './StreetTrains.ts';
import {side,tracks,type CitySurvey,type RoadPiece} from './planetObstacles.ts';

/** What feeds the trains: a portal of steel beside the rails with its two wires, or a slim pole and one wire over a tramway. */
export type Wiring='mast'|'wire'|'pole'|'trolley'|'cable';
/** `h`: metres over the head of the rails. `to`: the other end of a wire. `piece`: the track it follows, for the bridges. */
export type Hung={kind:Wiring;x:number;z:number;h:number;yaw:number;to?:{x:number;z:number;h:number;piece?:RoadPiece;at?:number};piece?:RoadPiece;at?:number};
export const overhead={
  rail:{stepM:50,turn:.16,asideM:3.1,contactM:5.5,carrierM:6.9},
  tram:{stepM:35,turn:.2,asideM:2.4,contactM:5.6,poleM:6.7,farM:8.4},
} as const;

/** Where most main lines run under a wire: west, south, east, north. A drawing of habits, not a survey: the tiles do not say it. */
const powered:readonly [number,number,number,number][]=[
  [-9.6,36.8,3.2,43.8],[-1.8,43,8.3,51.2],[2.5,49.4,7.3,53.6],[5.8,45.7,17.2,55.1],[6.6,36.6,18.6,47.1],[12,45.4,24.2,54.9],[4.5,55.2,24.2,69],[21,59.7,31,66],[20,43.5,30,48.3],
  [-5.2,50.3,1.8,56.1],[24,46,60,61],[60,51,140,58.5],[68,8,89,31],[100,21,125,43],[126,33.2,129.6,38],[129.5,31,146,45.6],[120,21.9,122.1,25.4],[17,-35,33,-24],[-9.8,31,-1,36],
  [-77.2,38.8,-73.6,41.4],[-73.8,40.9,-70.9,42.4],[28.8,39.5,33.2,41.3],[34.5,29.5,35.6,33],[144.4,-38.4,145.6,-37.4],[150.2,-34.6,151.6,-32.7],[152.6,-28.2,153.5,-26],[174.6,-37.9,175.1,-36.6],[174.7,-41.4,175.1,-40.8],
];
export function wired(kind:string,lat:number,lon:number){
  return kind==='tram'||kind==='rail'&&powered.some(([w,s,e,n])=>lon>=w&&lon<=e&&lat>=s&&lat<=n);
}

const hung=new WeakMap<CitySurvey,Map<number,Hung[]>>(),none:Hung[]=[];
/** How far a point is from the middle of the nearest track that is not `own`, and from the edge of the nearest roadway. */
function room(data:CitySurvey,x:number,z:number){
  let rail=Infinity,road=Infinity;
  for(const {a,b,length,radius,kind,deck} of data.square(Math.floor(x/side),Math.floor(z/side))?.roads??[]){
    const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length,t=Math.max(0,Math.min(length,(x-a.x)*dx+(z-a.z)*dz)),far=Math.hypot(a.x+dx*t-x,a.z+dz*t-z);
    if(tracks.has(kind))rail=Math.min(rail,far);else if(!deck&&radius>1.6)road=Math.min(road,far-radius);
  }
  return {rail,road};
}
function supports(line:Line,{stepM,turn}:{stepM:number;turn:number}){
  const out:{s:number;x:number;z:number;yaw:number;piece:RoadPiece;at:number}[]=[];
  for(let s=0;s<=line.length;s+=2.5){
    const p=onLine(line,s);if(!p)break;
    const {a,b,length}=p.piece,back=line.pieces.find(o=>o.piece===p.piece)!.back?-1:1,yaw=Math.atan2((b.x-a.x)*back/length,(b.z-a.z)*back/length),last=out[out.length-1];
    const bent=last?Math.abs(Math.atan2(Math.sin(yaw-last.yaw),Math.cos(yaw-last.yaw))):0;
    if(!last||s-last.s>=stepM||bent>turn&&s-last.s>=5||s+2.5>line.length&&s-last.s>4)out.push({s,x:p.x,z:p.z,yaw,piece:p.piece,at:p.at});
  }
  return out;
}

/** The wires and masts of one square of a survey, always the same. */
export function wiresOf(data:CitySurvey,i:number,j:number):readonly Hung[]{
  let squares=hung.get(data);
  if(!squares){
    hung.set(data,squares=new Map());
    const add=(p:Hung)=>{const x=p.to?(p.x+p.to.x)/2:p.x,z=p.to?(p.z+p.to.z)/2:p.z,k=Math.floor(x/side)+Math.floor(z/side)*65536,l=squares!.get(k);if(l)l.push(p);else squares!.set(k,[p]);};
    for(const line of surveyLines(data)){
      if(line.length<12||!wired(line.kind,data.lat,data.lon))continue;
      const tram=line.kind==='tram',o=tram?overhead.tram:overhead.rail,posts=supports(line,o);
      posts.forEach((p,n)=>{
        const rail={piece:p.piece,at:p.at},next=posts[n+1];
        if(next)add({kind:tram?'trolley':'wire',x:p.x,z:p.z,h:0,yaw:0,...rail,to:{x:next.x,z:next.z,h:0,piece:next.piece,at:next.at}});
        const nx=Math.cos(p.yaw),nz=-Math.sin(p.yaw);
        for(const hand of n%2&&tram?[-1,1]:[1,-1]){
          let off=o.asideM as number;
          const free=()=>{const x=p.x+nx*hand*off,z=p.z+nz*hand*off,r=room(data,x,z);return data.roof(x,z,.3)===null&&r.rail>2.05&&(!tram||r.road>.25);};
          if(tram&&!p.piece.deck)while(off<overhead.tram.farM&&!free())off+=.4;
          if(!free())continue;
          const x=p.x+nx*hand*off,z=p.z+nz*hand*off,yaw=Math.atan2(-nx*hand,-nz*hand);
          add({kind:tram?'pole':'mast',x,z,h:0,yaw,...rail});
          if(tram)add({kind:'cable',x,z,h:overhead.tram.poleM,yaw:0,...rail,to:{x:p.x,z:p.z,h:overhead.tram.contactM+.12,...rail}});
          break;
        }
      });
    }
  }
  return squares.get(i+j*65536)??none;
}
