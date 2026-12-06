import test from 'node:test';
import assert from 'node:assert/strict';
import { freshProgress, migrateProgress, readProgress } from '../src/progress.mjs';
import { GAME_DATA } from '../src/game-data.mjs';
import { validateData } from '../src/core.mjs';

test('V0.3 chapter indices and completed IDs survive the arrival addition', () => {
  const old = { human: { unlocked: 10, completed: ['H01','H10'] }, predator:{unlocked:7,completed:['P07']}, trophies:['mac'],totalPlaySeconds:400 };
  const migrated=migrateProgress(old);
  assert.deepEqual(migrated.human,old.human);
  assert.deepEqual(migrated.predator,old.predator);
  assert.deepEqual(migrated.arrival,{unlocked:0,completed:[]});
  assert.equal(GAME_DATA.campaigns[0].chapters[10].id,'H11');
  assert.equal(GAME_DATA.campaigns[1].chapters[7].id,'P08');
  assert.deepEqual(migrated.trophies,['mac']);
});

test('a broken v04 save still recovers an intact v03 without writing to it', () => {
  const calls=[];
  const storage={getItem(key){calls.push(key);return key.endsWith('v04')?'{broken':key.endsWith('v03')?JSON.stringify({human:{unlocked:4,completed:['H05']}}):null;}};
  const p=readProgress(storage);
  assert.equal(p.human.unlocked,4);
  assert.deepEqual(calls,['yautja.predator1987.v04','yautja.predator1987.v03']);
});

test('new progress normalizes malformed fields without producing shared state', () => {
  const p=migrateProgress({human:{unlocked:900,completed:['H01','H01',null]},arrival:null,intel:'bad',totalPlaySeconds:-9});
  assert.equal(p.human.unlocked,15);assert.deepEqual(p.human.completed,['H01']);
  assert.deepEqual(p.arrival,{unlocked:0,completed:[]});assert.deepEqual(p.intel,[]);assert.equal(p.totalPlaySeconds,0);
  const other=freshProgress();p.human.completed.push('H02');assert.deepEqual(other.human.completed,[]);
});

test('arrival stages are separate, peaceful and keep civilians out of combat targets', () => {
  assert.equal(GAME_DATA.campaigns.length,2);
  assert.equal(GAME_DATA.campaigns[0].chapters.length,16);
  assert.equal(GAME_DATA.campaigns[1].chapters.length,12);
  assert.equal(GAME_DATA.prologue.chapters.length,2);
  for(const chapter of GAME_DATA.prologue.chapters){assert.equal(chapter.peaceful,true);assert.equal(chapter.costume,'civilian');assert.ok(!chapter.enemies);assert.ok(!chapter.targets);assert.ok(!chapter.boss);}
  assert.deepEqual(validateData(GAME_DATA),[]);
  assert.deepEqual(validateData({...GAME_DATA,campaigns:[GAME_DATA.prologue]}),[]);
});

test('the Mac/Dillon chapter requires the film-specific plasma and melee sequence', () => {
  const chapter=GAME_DATA.campaigns[1].chapters.find(x=>x.id==='P07');
  assert.deepEqual(chapter.steps.filter(x=>x.target).map(x=>[x.type,x.target,!!x.nonLethal]),[
    ['plasmaTarget','mac',false],['plasmaTarget','dillon',true],['meleeTarget','dillon',false],
  ]);
});

test('the observed camp battle and Anna remain outside the hunter combat target list', () => {
  const camp=GAME_DATA.campaigns[1].chapters.find(x=>x.id==='P02');
  assert.ok(camp.observers.some(x=>x.id==='dutch'));
  assert.ok(camp.observers.some(x=>x.id==='guerrilla'));
  for(const chapter of GAME_DATA.campaigns[1].chapters){
    assert.ok(!(chapter.targets||[]).includes('anna'));
    for(const observer of chapter.observers||[])assert.ok(!(chapter.targets||[]).includes(observer.id));
  }
});

test('H16 retains its ID and boarding interaction, followed by a six-second extraction scene', () => {
  const chapters = GAME_DATA.campaigns.find(campaign => campaign.id === 'human').chapters;
  assert.equal(chapters.length, 16);
  assert.equal(chapters[15].id, 'H16');
  assert.deepEqual(chapters[15].steps.map(step => step.type), ['reach', 'interact', 'survive']);
  assert.equal(chapters[15].steps[1].x, 1830);
  assert.equal(chapters[15].steps[2].seconds, 6);
});

test('the insertion flight extends H01 without moving existing chapters or saved completion', () => {
  const chapters = GAME_DATA.campaigns.find(campaign => campaign.id === 'human').chapters;
  assert.equal(chapters[0].id, 'H01');
  assert.equal(chapters[1].id, 'H02');
  assert.deepEqual(chapters[0].steps.map(step => step.type), ['interact', 'reach', 'survive']);
  assert.equal(chapters[0].steps[1].x, 2390);
  assert.equal(chapters[0].steps[2].seconds, 6);
  const saved = {human: {unlocked: 1, completed: ['H01']}};
  assert.deepEqual(migrateProgress(saved).human, saved.human);
});
