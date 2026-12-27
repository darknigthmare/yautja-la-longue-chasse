import test from 'node:test';
import assert from 'node:assert/strict';
import {carriage,onLine,railLines,trainAt,trainOf} from '../app/game/spee/StreetTrains.ts';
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
