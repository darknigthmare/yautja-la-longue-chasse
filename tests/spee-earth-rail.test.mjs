import test from 'node:test';
import assert from 'node:assert/strict';
import {carriage,onLine,railLines,trainAt,trainOf} from '../app/game/spee/StreetTrains.ts';
import {overhead,wired,wiresOf} from '../app/game/spee/overheadLines.ts';
import {side} from '../app/game/spee/planetObstacles.ts';
import {footways} from '../app/game/spee/StreetPeople.ts';

const p=(x,z)=>({x,z}),piece=(a,b,kind='rail')=>({a,b,kind,width:3.4,radius:1.7,offset:0,length:Math.hypot(b.x-a.x,b.z-a.z),left:p(0,1),right:p(0,1)});
const straight=[piece(p(300,0),p(0,0)),piece(p(300,0),p(600,20)),piece(p(600,20),p(900,30))],branch=piece(p(300,0),p(420,90));

test('tracks are joined end to end, straight over the points, whichever way they were drawn',()=>{
  const lines=railLines([branch,...straight]).sort((a,b)=>b.length-a.length);
  assert.equal(lines.length,2);assert.equal(lines[0].pieces.length,3);assert.equal(lines[1].pieces[0].piece,branch);
  const line=lines[0];let last=onLine(line,0);
  for(let s=5;s<line.length;s+=5){const at=onLine(line,s);assert.ok(Math.abs(Math.hypot(at.x-last.x,at.z-last.z)-5)<.05,'no jump at '+s);last=at;}
  assert.equal(onLine(line,line.length+1),undefined);
});

test('a train runs at its pace, its cars coupled, and stays on its line; a siding keeps its cars at rest',()=>{
  const line=railLines(straight)[0];let seen=0;
  for(let t=0;t<200;t++){
    const now=trainAt(line,t),then=trainAt(line,t+.5);
    for(let i=1;i<now.length;i++){const want=(carriage[now[i].car]+carriage[now[i-1].car])/2;assert.ok(Math.abs(Math.abs(now[i].s-now[i-1].s)-want)<1e-6);}
    for(const c of now){seen++;assert.ok(onLine(line,c.s-carriage[c.car]*.36)&&onLine(line,c.s+carriage[c.car]*.36));}
    if(now.length===trainOf(line).length&&then.length===now.length)assert.ok(Math.abs((then[0].s-now[0].s)*now[0].way-11)<1e-6);
  }
  assert.ok(seen>100);
  for(let k=0;k<12;k++){const rest=railLines([piece(p(0,k*7),p(260,k*7),'siding')])[0];assert.deepEqual(trainAt(rest,0),trainAt(rest,999));}
});

test('nobody walks on the tracks',()=>assert.equal(footways(straight).all.length,0));

/** A survey reduced to its tracks: every piece is known in each square it may touch. */
const survey=(roads,{lat=48.85,lon=2.35,house}={})=>({lat,lon,square:()=>({roads,walls:[]}),roof:(x,z,r)=>house&&Math.abs(x-house[0])<house[2]+r&&Math.abs(z-house[1])<house[3]+r?9:null});
const all=data=>{const out=[];for(let i=-6;i<6;i++)for(let j=-6;j<6;j++)for(const w of wiresOf(data,i,j)){const x=w.to?(w.x+w.to.x)/2:w.x,z=w.to?(w.z+w.to.z)/2:w.z;assert.equal(Math.floor(x/side),i);assert.equal(Math.floor(z/side),j);out.push(w);}return out;};

test('the wire follows the rails without a gap, and no mast stands on a track or in a house',()=>{
  const twin=[piece(p(-400,0),p(100,0)),piece(p(100,0),p(500,30)),piece(p(-400,4),p(100,4)),piece(p(100,4),p(500,34))],data=survey(twin,{house:[-200,-4,20,3]}),out=all(data);
  const wires=out.filter(w=>w.kind==='wire'),masts=out.filter(w=>w.kind==='mast');assert.ok(masts.length>18);
  const near=(x,z)=>Math.min(...twin.map(({a,b,length:l})=>{const dx=(b.x-a.x)/l,dz=(b.z-a.z)/l,t=Math.max(0,Math.min(l,(x-a.x)*dx+(z-a.z)*dz));return Math.hypot(a.x+dx*t-x,a.z+dz*t-z);}));
  for(const m of masts){assert.ok(near(m.x,m.z)>2,'on a track');assert.equal(data.roof(m.x,m.z,.3),null);const u=m.x+Math.sin(m.yaw)*overhead.rail.asideM,v=m.z+Math.cos(m.yaw)*overhead.rail.asideM;assert.ok(near(u,v)<.1,'its arm ends over the rails');}
  for(const w of wires){assert.ok(near(w.x,w.z)<.01);assert.ok(Math.hypot(w.to.x-w.x,w.to.z-w.z)<=overhead.rail.stepM+3);assert.ok(near((w.x+w.to.x)/2,(w.z+w.to.z)/2)<.7);}
  const length=wires.reduce((n,w)=>n+Math.hypot(w.to.x-w.x,w.to.z-w.z),0),track=twin.reduce((n,q)=>n+q.length,0);assert.ok(Math.abs(length-track)<8,length+' / '+track);
  assert.equal(wiresOf(data,0,0),wiresOf(data,0,0));
});

test('trams have their poles off the roadway; diesel lands and the underground have no wire',()=>{
  const road={...piece(p(-200,0),p(200,0),'secondary'),width:9,radius:4.5},tram=[piece(p(-200,1.5),p(200,1.5),'tram'),road],out=all(survey(tram,{lat:0,lon:0}));
  const poles=out.filter(w=>w.kind==='pole');assert.ok(poles.length>8);for(const q of poles)assert.ok(Math.abs(q.z)>4.7);
  assert.equal(out.filter(w=>w.kind==='cable').length,poles.length);assert.ok(out.some(w=>w.kind==='trolley'));
  assert.ok(wired('rail',48.8,2.3)&&wired('rail',35.7,139.7)&&wired('rail',28.6,77.2)&&!wired('rail',41.9,-87.6)&&!wired('metro',48.8,2.3)&&!wired('siding',48.8,2.3));
  assert.equal(all(survey([piece(p(-200,0),p(200,0))],{lat:41.9,lon:-87.6})).length,0);
});
