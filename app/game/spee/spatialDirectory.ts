// The generated directories contain offsets into the original varint
// streams. A cache miss expands only the chains touching a single degree.
type Index={source:string;records:string;rows:string[]};
type RecordSet={sha256:string;data:string};
type Group={id:number;x:number;y:number;n:number;offset:number;owner:number};
type Walker=(x:number,y:number,u:number,v:number,owner:number,ordinal:number,slot:number)=>void;
type Packet={west:number;south:number;hit:boolean;flips:number[];edges:number;walk:(visit:Walker)=>void};
type Row={offset:Uint16Array;raw:string};

export function integers(raw:string,start=0){
  let at=start;
  function integer(){
    let n=0,s=0;
    for(;;){
      const b=raw.charCodeAt(at++);
      n|=(b&127)<<s;
      if(!(b&128))return n;
      s+=7;
    }
  }
  function delta(){
    const n=integer();
    return n>>>1^-(n&1);
  }
  return {integer,delta,offset:()=>at};
}
function ringRow(encoded:string,river:boolean){
  const raw=atob(encoded),r=integers(raw);
  const offset=new Uint16Array(360);
  for(let i=0;i<360;i++){
    offset[i]=r.offset();
    const count=r.integer()>>1;
    for(let n=0;n<count;n++)r.integer();
    if(!river)for(let k=r.integer();k>0;k--)r.integer();
  }
  if(raw.length!==r.offset()||raw.length>65535)throw Error('Index hydrographique incomplet');
  return {offset,raw};
}

export function spatialDirectory<T>(index:Index,data:RecordSet,river:boolean,prepare:(p:Packet)=>T){
  const slots:{value:T;count:number}[]=[];
  const bands:Row[]=[];
  let records:string|undefined,edges=0,loads=0;
  let queue:number[]=[];
  const limit=64000,maximum=160;
  const stride=river?14:12;
  function group(id:number):Group{
    const blob=records??=atob(index.records);
    const i=id*stride;
    const byte=(off:number)=>blob.charCodeAt(i+off);
    const half=(off:number)=>byte(off)|(byte(off+1)<<8);
    const word=(off:number)=>half(off)|(half(off+2)<<16);
    return {id,x:word(0),y:word(4),n:byte(11),offset:half(8)|(byte(10)<<16),owner:river?half(12):0};
  }
  function fill(row:number,col:number){
    if(index.source!==data.sha256)throw Error('Index géographique périmé');
    const {raw,offset}=bands[row]??=ringRow(index.rows[row],river);
    const stream=integers(raw,offset[col]),header=stream.integer();
    const groups:Group[]=[],flips:number[]=[];
    let id=0,count=0;
    for(let k=header>>1;k>0;k--){
      id+=stream.integer();
      const p=group(id);count+=p.n;groups.push(p);
    }
    const south=row-90;
    if(!river){
      let z=south*2e6;
      for(let k=stream.integer();k>0;k--){
        z+=stream.integer();flips.push(z/2e6);
      }
    }
    function walk(visit:Walker){
      let slot=0;
      for(const g of groups){
        const off=g.offset%3;
        // A signed 32-bit delta needs at most five bytes.
        const first=(g.offset-off)/3*4,last=Math.ceil((g.offset+10*g.n)/3)*4;
        const {delta}=integers(atob(data.data.slice(first,last)),off);
        let x=g.x,y=g.y;
        for(let j=0;j<g.n;j++){
          const u=x+delta(),v=y+delta();
          visit(x,y,u,v,g.owner,g.id*32+j,slot++);
          x=u;y=v;
        }
      }
    }
    const value=prepare({west:col-180,south,hit:!!(header&1),flips,edges:count,walk});
    loads++;
    if(count<=limit){
      while(queue.length&&(queue.length>=maximum||edges+count>limit)){
        const expired=queue.shift()!;
        edges-=slots[expired].count;delete slots[expired];
      }
      const key=row*360+col;
      slots[key]={value,count};queue.push(key);edges+=count;
    }
    return value;
  }
  function at(row:number,col:number){
    return slots[row*360+col]?.value??fill(row,col);
  }
  function clear(){
    for(const key of queue)delete slots[key];
    queue=[];edges=0;
  }
  return {at,clear,status:()=>({cells:queue.length,maximum,loads,edges,limit})};
}
