/** Read-only native audio for browser fixtures, pinned to the starting HEAD.
 * Blob retrieval is asynchronous so a sparse Git fetch cannot block Playwright.
 * No placeholder file, regenerated manifest or invented recording is served. */
import assert from "node:assert/strict";
import {execFile} from "node:child_process";
import {createHash} from "node:crypto";
import {promisify} from "node:util";

const execute=promisify(execFile);
const mime={json:"application/json;charset=utf-8",wav:"audio/wav",mp3:"audio/mpeg",ogg:"audio/ogg",m4a:"audio/mp4",aac:"audio/aac",flac:"audio/flac"};
const sha256=bytes=>createHash("sha256").update(bytes).digest("hex");

export async function createPinnedNativeAudioServer20261208({root,sourceCommit}) {
  const {stdout:headText}=await execute("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"});
  const head=headText.trim();assert.match(head,/^[a-f0-9]{40}$/);
  if(sourceCommit)assert.equal(sourceCommit,head,"The fixture must use its selected audio source commit");
  sourceCommit=head;
  const {stdout:tree}=await execute("git",["ls-tree","-r","-z",sourceCommit,"--","public/audio"],{cwd:root,encoding:"utf8",maxBuffer:8*1024*1024});
  const entries=new Map();
  for(const entry of tree.split("\0")){const match=/^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(entry);if(match)entries.set(match[3],{mode:match[1],gitBlob:match[2]});}
  const pending=new Map(),assets=new Map(),requested=new Set(),serverErrors=[];
  function refuse(response,status,message){response.writeHead(status,{"content-type":"text/plain;charset=utf-8","cache-control":"no-store"});response.end(message);return true;}
  async function bytesFor(gitPath){
    if(!pending.has(gitPath))pending.set(gitPath,(async()=>{
      const entry=entries.get(gitPath);if(!entry)throw new Error("Missing committed audio resource");
      const {stdout:bytes}=await execute("git",["cat-file","blob",entry.gitBlob],{cwd:root,encoding:"buffer",maxBuffer:40*1024*1024});
      const blob=createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
      assert.equal(blob,entry.gitBlob,"Audio bytes must match the pinned Git object");
      assets.set(gitPath,{path:gitPath,...entry,bytes:bytes.length,sha256:sha256(bytes),transport:"immutable-git-blob"});return bytes;
    })());
    return pending.get(gitPath);
  }
  async function serve(request,response){
    const rawPath=(request.url??"/").split("?")[0];if(!rawPath.startsWith("/audio/"))return false;
    if(request.method!=="GET"&&request.method!=="HEAD")return refuse(response,405,"Read-only fixture");
    let path;try{path=decodeURIComponent(rawPath);}catch{return refuse(response,400,"Invalid URL encoding");}
    if(!path.startsWith("/audio/")||path.includes("\\")||path.includes("\0")||path.slice(1).split("/").some(part=>!part||part==="."||part===".."))return refuse(response,403,"Non-literal public path");
    const gitPath="public"+path;requested.add(gitPath);
    try{
      if(!entries.has(gitPath)){serverErrors.push({path:gitPath,error:"Missing committed audio resource"});return refuse(response,404,"Missing committed audio resource");}
      const bytes=await bytesFor(gitPath),headers={"content-type":mime[path.split(".").pop().toLowerCase()]??"application/octet-stream","cache-control":"no-store","x-content-type-options":"nosniff","accept-ranges":"bytes"};
      const range=/^bytes=(\d*)-(\d*)$/.exec(request.headers.range??"");let start=0,end=bytes.length-1;
      if(range){if(!range[1])start=Math.max(0,bytes.length-Number(range[2]));else{start=Number(range[1]);if(range[2])end=Math.min(end,Number(range[2]));}
        if(start>end||start>=bytes.length){response.writeHead(416,{...headers,"content-range":`bytes */${bytes.length}`});response.end();return true;}
        headers["content-range"]=`bytes ${start}-${end}/${bytes.length}`;
      }
      response.writeHead(range?206:200,{...headers,"content-length":end-start+1});response.end(request.method==="HEAD"?undefined:bytes.subarray(start,end+1));return true;
    }catch(error){serverErrors.push({path:gitPath,error:String(error)});return refuse(response,500,"Native Git audio verification failed");}
  }
  function evidence(){return{sourceCommit,assets:[...assets.values()],requestedPaths:[...requested].sort(),serverErrors:[...serverErrors]};}
  function assertSuccessful(){assert.deepEqual(serverErrors,[],"Requested native audio must be real and readable");}
  return{serve,evidence,assertSuccessful};
}
