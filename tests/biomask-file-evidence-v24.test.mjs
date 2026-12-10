import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, writeFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { inspectBiomaskFileV24, readBiomaskGitInventoryV24 } from "../scripts/audit-biomask-customization-v24.mjs";

test("V24 distinguishes an omitted tracked image from a genuinely absent source file", async () => {
  const repositoryRoot=await mkdtemp(path.join(tmpdir(),"biomask-git-v24-"));
  const publicRoot=path.join(repositoryRoot,"public");
  const imagePath=path.join(publicRoot,"game","tracked.png");
  try {
    await mkdir(path.dirname(imagePath),{recursive:true});
    const bytes=await sharp({create:{width:10,height:12,channels:4,background:{r:20,g:40,b:60,alpha:0.5}}}).png().toBuffer();
    await writeFile(imagePath,bytes);
    execFileSync("git",["init","-q"],{cwd:repositoryRoot});
    execFileSync("git",["add","public/game/tracked.png"],{cwd:repositoryRoot});
    execFileSync("git",["-c","user.name=V24 fixture","-c","user.email=fixture@example.invalid","commit","-qm","image fixture"],{cwd:repositoryRoot});
    const gitInventory=await readBiomaskGitInventoryV24(repositoryRoot);
    const options={publicRoot,gitInventory};
    assert.equal(gitInventory.status,"available");
    assert.match(gitInventory.commit,/^[a-f0-9]{40,64}$/);
    const present=await inspectBiomaskFileV24("/game/tracked.png",options);
    assert.equal(present.status,"present-alpha");
    assert.equal(present.bytes,bytes.length);
    assert.deepEqual([present.width,present.height],[10,12]);
    assert.match(present.sha256,/^[a-f0-9]{64}$/);
    assert.equal(present.pixelsDecoded,true);
    assert.equal(present.hasVisiblePixels,true);

    // A sparse checkout can omit a committed file without deleting it from Git.
    await rm(imagePath);
    const omitted=await inspectBiomaskFileV24("/game/tracked.png",options);
    assert.deepEqual(omitted,{path:"/game/tracked.png",status:"tracked-not-materialized",gitTracked:true});
    assert.equal(omitted.sha256,undefined,"Git presence never fabricates a byte verification");
    assert.deepEqual(await inspectBiomaskFileV24("/game/never-produced.png",options),
      {path:"/game/never-produced.png",status:"missing",gitTracked:false});

    // Restoring actual bytes changes the technical evidence, not the source certification.
    await writeFile(imagePath,bytes);
    assert.equal((await inspectBiomaskFileV24("/game/tracked.png",options)).status,"present-alpha");
    await writeFile(imagePath,bytes.subarray(0,bytes.indexOf(Buffer.from("IDAT"))+6));
    assert.equal((await inspectBiomaskFileV24("/game/tracked.png",options)).status,"invalid-image");
    const transparent=await sharp({create:{width:10,height:12,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).png().toBuffer();
    await writeFile(imagePath,transparent);
    assert.equal((await inspectBiomaskFileV24("/game/tracked.png",options)).reason,"fully-transparent");
    await writeFile(imagePath,"not a PNG");
    assert.equal((await inspectBiomaskFileV24("/game/tracked.png",options)).status,"invalid-image");
    await writeFile(imagePath,"");
    assert.equal((await inspectBiomaskFileV24("/game/tracked.png",options)).status,"invalid-file");
    await rm(imagePath);
    await symlink(path.join(repositoryRoot,"elsewhere.png"),imagePath);
    assert.equal((await inspectBiomaskFileV24("/game/tracked.png",options)).status,"unsafe-symlink");
    assert.equal((await inspectBiomaskFileV24("/game/../outside.png",options)).status,"invalid-path");
  } finally {
    await rm(repositoryRoot,{recursive:true,force:true});
  }
});

test("V24 does not claim absence from Git when repository evidence is unavailable", async () => {
  const repositoryRoot=await mkdtemp(path.join(tmpdir(),"biomask-no-git-v24-"));
  try {
    const gitInventory=await readBiomaskGitInventoryV24(repositoryRoot);
    assert.equal(gitInventory.status,"unavailable");
    assert.equal(gitInventory.commit,null);
    const actual=await inspectBiomaskFileV24("/game/unavailable.png",{
      publicRoot:path.join(repositoryRoot,"public"),gitInventory,
    });
    assert.deepEqual(actual,{path:"/game/unavailable.png",status:"missing-unverified",gitTracked:null});
  } finally {
    await rm(repositoryRoot,{recursive:true,force:true});
  }
});
