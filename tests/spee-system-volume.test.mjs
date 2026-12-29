import test from 'node:test';
import assert from 'node:assert/strict';
import {SystemVolume,volumeInfo} from '../app/game/spee/systemVolume.ts';

const id=n=>'sys-'+n.toString(16).padStart(12,'0');
const entry=(n,data='世界')=>({system:id(n),version:1,generator:'atlas-1',data:data+' · '+n});
function db(){
  let store=new Map(),dropped=new Set(),root=null,reads=0;
  const open=()=>new SystemVolume(async k=>{reads++;return store.get(k);});
  return {
    open,get root(){return root;},get reads(){return reads;},get size(){return store.size;},
    corrupt(hash){store.set(hash,'truncated');},
    async write(pages,remove=[]){
      const update=await open().edit(root,pages,new Set(remove));
      for(const k of dropped)store.delete(k);
      for(const [k,v] of update.delta.put)store.set(k,v);
      dropped=update.delta.retire;root=update.root;
      return update.delta;
    },
  };
}

test('4 097 systèmes · arbre persistant, lecture directe et copie des seules branches modifiées',async()=>{
  const d=db(),data=Array.from({length:4097},(_,i)=>entry(i));
  await d.write(data.slice().reverse());
  const first=d.root;
  assert.equal(first.depth,3);
  assert.deepEqual(volumeInfo(first),{count:data.length,bytes:data.reduce((s,p)=>s+Buffer.byteLength(JSON.stringify(p)),0)});
  assert.deepEqual(await d.open().get(first,id(256)),entry(256));
  assert.equal(d.reads,4);
  const a=await d.write([entry(256,'faille')]);
  assert.equal(a.put.size,4);assert.equal(a.retire.size,4);
  assert.deepEqual(await d.open().get(first,id(256)),entry(256));
  assert.equal((await d.open().get(d.root,id(256))).data,'faille · 256');
  const before=d.reads,slice=await d.open().list(d.root,4090,20);
  assert.ok(d.reads-before<=4);
  assert.deepEqual(slice.map(r=>r.id),data.slice(-7).map(p=>p.system));
  const other=d.root;
  await d.write([entry(256)]);
  assert.deepEqual(d.root,first,'une ancienne version peut redevenir courante sans écraser la sauvegarde intermédiaire');
  assert.equal((await d.open().get(other,id(256))).data,'faille · 256');
  const unchanged=await d.write([entry(256)],[id(8192)]);
  assert.equal(unchanged.put.size+unchanged.retire.size,0);
  assert.equal(d.size,4097+129+5+1);
  const final=d.root;
  await d.write([],data.map(p=>p.system));
  assert.equal(d.root,null);assert.deepEqual(await d.open().get(final,id(256)),entry(256));
  await d.write([]);
  assert.equal(d.size,0);
});

test('la pagination conserve l’ordre pendant les insertions, les retours et les suppressions irrégulières',async()=>{
  const d=db(),all=new Map();
  let seed=327;
  const random=()=>{seed=Math.imul(seed,1664525)+1013904223>>>0;return seed%725;};
  for(let turn=0;turn<125;turn++){
    const change=new Map(),prior=d.root,old=new Map(all);
    for(let i=0;i<12;i++){
      const n=random();
      change.set(id(n),i%4?entry(n,'jour '+turn):null);
    }
    const add=[],remove=[];
    for(const [key,p] of change){
      if(p){add.push(p);all.set(key,p);}
      else{remove.push(key);all.delete(key);}
    }
    await d.write(add,remove);
    assert.equal(volumeInfo(d.root).count,all.size);
    for(const k of change.keys())assert.deepEqual(await d.open().get(prior,k),old.get(k));
    const tree=d.open(),actual=await tree.list(d.root,18,24);
    assert.deepEqual(actual.map(q=>q.id),[...all.keys()].sort().slice(18,42));
  }
  const contents=[];
  for await(const p of d.open().pages(d.root))contents.push(p);
  assert.deepEqual(contents,[...all.keys()].sort().map(k=>all.get(k)));
  d.corrupt(d.root.index[1]);
  await assert.rejects(d.open().get(d.root,id(1)),/illisible/);
});
