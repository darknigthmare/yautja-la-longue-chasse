// Run from the repository root with the five art batches, game counterparts and Chromium installed.
// The browser fixture renders the /dev comparison component with its actual CSS module.
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const rows=JSON.parse(readFileSync('app/dev/bible-art-candidates.json','utf8'));
const b=await build({stdin:{contents:"import {createRoot} from 'react-dom/client';import Review from './app/dev/bible-art-review';import styles from './app/dev/guided-routes.module.css';createRoot(document.body).render(<div className={styles.routes}><Review/></div>);",resolveDir:process.cwd(),loader:'tsx'},bundle:true,jsx:'automatic',write:false,outdir:'out'});
const browser=await chromium.launch();
try {
  for(const width of [390,1280]){
    const p=await browser.newPage({viewport:{width,height:860}}), errors=[];
    p.on('pageerror',err=>errors.push(err.message));
    await p.route('**/*',r=>{
      const path=new URL(r.request().url()).pathname;
      if(path==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="fr"><head><meta charset="UTF-8"></head><body></body></html>'});
      if(rows.some(row=>row.ref===path))return r.fulfill({path:resolve('public'+path)});
      errors.push(path);return r.abort();
    });
    await p.goto('http://localhost/');
    await p.addStyleTag({content:b.outputFiles.find(x=>x.path.endsWith('.css')).text + 'body{margin:8px;color:white;background:#101914} *{box-sizing:border-box}'});
    await p.addScriptTag({content:b.outputFiles.find(x=>x.path.endsWith('.js')).text});
    const q=p.locator('[data-dev-bible-art]'),snapshot=async n=>assert.equal(await q.locator('[data-art-choice] option').count(),n);
    await q.waitFor();await snapshot(281);
    await q.getByRole('button',{name:'Points de vigilance'}).click();await snapshot(17);
    const input=q.locator('input[type=file]');
    await input.setInputFiles({name:'faux.webp',mimeType:'image/webp',buffer:Buffer.from('pas un visuel du lot')});
    await q.getByText('Empreinte inconnue.',{exact:false}).waitFor();await snapshot(17);
    const file=rows.find(item=>item.id==='PLA-12').file;
    await input.setInputFiles(file);
    await q.getByText('empreinte vérifiée',{exact:false}).waitFor();await snapshot(281);
    const images=q.locator('img');assert.equal(await images.count(),2);
    await images.evaluateAll(nodes=>Promise.all(nodes.map(img=>img.decode())));
    assert.match(await images.first().getAttribute('src'),/planet-nivalis-c/);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'layout overflow');
    await q.getByRole('button',{name:'Oublier l’image locale'}).click();
    assert.equal(await images.count(),1);
    await q.locator('input[type=search]').fill('ILL-01');await snapshot(2);
    await q.locator('input[type=search]').fill('zzzzzz');await snapshot(0);
    assert.deepEqual(errors,[]);await p.close();
    console.log("ATELIER",width,"281 fiches, visibilité, rejet, comparaison et oubli OK");
  }
} finally {
  await browser.close();
}
