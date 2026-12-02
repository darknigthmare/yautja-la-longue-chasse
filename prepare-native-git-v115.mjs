/** Delivery-only clone dissociation. The native-origin gate remains unchanged. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readNativeAssetOriginV1} from './scripts/native-asset-origin-v1.mjs';
export function prepareNativeGitV115({root=process.cwd(),expectedSha=process.env.VERCEL_GIT_COMMIT_SHA,fixture=false}={}){
 root=path.resolve(root);
 if(process.env.VERCEL!=='1'){
  if(!fixture){console.log(JSON.stringify({status:'skipped',reason:'not-vercel-clone'}));return null;}
  const relative=path.relative(os.tmpdir(),root);
  assert(/^npc-clone-v115-[A-Za-z0-9]+[/\\\\]shared$/.test(relative),'Private clone fixture required');
 }
 if(process.env.VERCEL==='1'){
  assert.equal(process.platform,'linux');assert.equal(root,'/vercel/path0');
  assert.equal(process.env.VERCEL_GIT_PROVIDER,'github');
  assert.equal(process.env.VERCEL_GIT_REPO_OWNER,'darknigthmare');
  assert.equal(process.env.VERCEL_GIT_REPO_SLUG,'yautja-la-longue-chasse');
  assert.match(expectedSha??'',/^[a-f0-9]{40}$/);
 }
 const gitDir=path.join(root,'.git'),alternates=path.join(gitDir,'objects/info/alternates');
 const backup=alternates+'.dissociate-v115';
 const git=(args,optional=false)=>{
  const result=spawnSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
  if(optional&&result.status===1)return '';
  if(result.error||result.status!==0)throw new Error('Git clone verification failed: '+args[0]+' '+(result.stderr||result.error?.message||'').trim());
  return result.stdout.trim();
 };
 for(const key of ['GIT_DIR','GIT_WORK_TREE','GIT_COMMON_DIR','GIT_OBJECT_DIRECTORY','GIT_ALTERNATE_OBJECT_DIRECTORIES'])assert(!process.env[key],'External Git environment refused: '+key);
 assert.equal(fs.realpathSync(root),root,'Literal root required');
 assert(fs.lstatSync(gitDir).isDirectory()&&!fs.lstatSync(gitDir).isSymbolicLink(),'Standalone Git directory required');
 assert.equal(fs.realpathSync(gitDir),gitDir);
 assert.equal(path.resolve(git('rev-parse --absolute-git-dir'.split(' '))),gitDir);
 assert.equal(path.resolve(root,git(['rev-parse','--git-common-dir'])),gitDir);
 for(const name of ['worktrees','commondir','modules'])assert(!fs.existsSync(path.join(gitDir,name)),'Shared Git metadata refused: '+name);
 assert(!git(['config','--local','--get','extensions.partialClone'],true),'Partial clone must be hydrated separately');
 const promises=git(['config','--local','--get-regexp','^remote\\..*\\.promisor$'],true);
 assert(!promises.split('\n').filter(Boolean).some(line=>!line.endsWith(' false')),'Promisor object store refused');
 const packs=path.join(gitDir,'objects/pack');
 assert(!fs.existsSync(packs)||!fs.readdirSync(packs).some(name=>name.endsWith('.promisor')),'Promisor packs refused');
 const objectDevice=fs.lstatSync(path.join(gitDir,'objects')).dev;
 function literalObjects(directory){
  const stat=fs.lstatSync(directory);assert(stat.isDirectory()&&!stat.isSymbolicLink(),'Literal object directory required');
  assert.equal(fs.realpathSync(directory),directory,'External object directory refused');
  assert.equal(stat.dev,objectDevice,'Mounted object directory refused');
  for(const entry of fs.readdirSync(directory,{withFileTypes:true})){
   const target=path.join(directory,entry.name),item=fs.lstatSync(target);
   assert(!item.isSymbolicLink(),'Linked object refused');assert.equal(item.dev,objectDevice,'Mounted object refused');
   if(item.isDirectory())literalObjects(target);else assert(item.isFile(),'Special object refused');
  }
 }
 literalObjects(path.join(gitDir,'objects'));
 assert(!fs.existsSync(backup),'Existing clone recovery file refused');
 const tracked=['scripts/native-asset-origin-v1.json','prepare-native-git-v115.mjs'];
 function identity(){
  const head=git(['rev-parse','--verify','HEAD^{commit}']);
  if(expectedSha){assert.match(expectedSha,/^[a-f0-9]{40}$/);assert.equal(head,expectedSha,'Actual delivery HEAD required');}
  const tree=git(['rev-parse','HEAD^{tree}']),gameTree=git(['rev-parse','HEAD:public/game']);
  const blobs=tracked.map(file=>{
   const full=path.join(root,file),stat=fs.lstatSync(full);
   assert(stat.isFile()&&!stat.isSymbolicLink(),'Tracked regular delivery input required');
   const committed=git(['rev-parse','HEAD:'+file]);
   assert.equal(git(['hash-object','--',file]),committed,'Delivery input differs from HEAD: '+file);
   return [file,committed];
  });
  assert.equal(git(['status','--porcelain','--untracked-files=no']),'','Clean tracked delivery required before installation');
  assert(readNativeAssetOriginV1(root),'Verified source-light manifest required');
  const refs=git(['for-each-ref','--format=%(refname) %(objectname)']);
  return {head,tree,gameTree,blobs,refs};
 }
 const before=identity();let moved=false,copied=false;
 try{
  if(fs.existsSync(alternates)){
   assert.equal(fs.realpathSync(path.dirname(alternates)),path.dirname(alternates));
   const stat=fs.lstatSync(alternates);assert(stat.isFile()&&!stat.isSymbolicLink(),'Regular alternates file required');
   git(['repack','-a','-d']);
   fs.renameSync(alternates,backup);moved=true;copied=true;
  }
  git(['fsck','--full','--strict','--no-dangling']);
  assert(!fs.existsSync(alternates),'Alternate store reappeared');
  assert.deepEqual(identity(),before,'Clone identity changed during dissociation');
  if(moved){fs.unlinkSync(backup);moved=false;}
 }catch(error){if(moved)fs.renameSync(backup,alternates);throw error;}
 console.log(JSON.stringify({status:'standalone-clone-verified',deliveryCommit:before.head,tree:before.tree,retainedGameTree:before.gameTree,copiedBorrowedObjects:copied,nativeOriginGateUnchanged:true}));
 return before;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))prepareNativeGitV115();
