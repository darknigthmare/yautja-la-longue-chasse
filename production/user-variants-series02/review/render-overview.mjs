import { chromium } from 'playwright-core';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const directory = fileURLToPath(new URL('./', import.meta.url));
const root = resolve(directory, '../../..');
const variants = [
  ['series02-bronze-archer', 'Archer vert & bronze'],
  ['series02-engraved-spikes', 'Armure gravée à pointes'],
  ['series02-blue-horns', 'Acier bleu à quatre cornes'],
  ['series02-rhino-rider', 'Cavalier au rhinocéros'],
  ['series02-cyber-ivory', 'Cyber crânien ivoire'],
  ['series02-gold-skull', 'Crâne d’or & cape'],
  ['series02-savanna-boneblade', 'Chasseur de savane'],
  ['series02-copper-openhelm', 'Casque ouvert cuivré'],
  ['series02-pale-carapace', 'Carapace pâle'],
  ['series02-biomech-rider', 'Cavalier biomécanique'],
  ['series02-crescent-axe', 'Hache en croissant'],
  ['series02-dark-mantle', 'Mantelet sombre'],
  ['series02-black-red-blade', 'Armure noire & rouge *'],
  ['series02-bone-blue', 'Os ivoire & pointes bleues'],
  ['series02-prey-cloaked', 'PREY · concept à cape'],
  ['series02-prey-bladed', 'PREY · concept à lames'],
];
const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>Yautja · Série 02 · Assemblages candidats</title>
<style>
*{box-sizing:border-box}html,body{margin:0;background:#111719;color:#e4e6df;font-family:Arial,Helvetica,sans-serif}
main{width:2000px;padding:48px 48px 34px;background:#111719}
header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:1px solid #354043;padding-bottom:24px;margin-bottom:28px}
.eyebrow{font-size:15px;letter-spacing:4px;color:#b7a982;margin-bottom:12px}h1{font-size:42px;font-weight:600;letter-spacing:.5px;margin:0 0 10px}
.subtitle{font-size:22px;color:#aab8b7}.series{font-size:18px;color:#aab8b7;text-align:right;line-height:1.55}.series strong{font-size:30px;font-weight:500;letter-spacing:2px;color:#d4c59c}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:20px}
article{height:620px;background:#1a2224;border:1px solid #354043;border-radius:4px;overflow:hidden;padding:0 15px 19px;display:flex;flex-direction:column}
.art{height:550px;display:flex;align-items:center;justify-content:center;flex:none}
img{height:550px;width:100%;object-fit:contain;display:block}
.caption{display:flex;gap:14px;align-items:center;border-top:1px solid #354043;padding-top:16px;margin-top:3px;font-size:20px;line-height:1.2;font-weight:500;white-space:nowrap}
.number{font-size:14px;font-weight:400;letter-spacing:1px;color:#b7a982;flex:none}
footer{margin-top:24px;display:flex;justify-content:space-between;gap:40px;font-size:16px;color:#aab8b7;line-height:1.55}
footer p{margin:0}footer .note{max-width:1000px}footer .small{max-width:650px;text-align:right}
</style></head><body><main>
<header><div><div class="eyebrow">YAUTJA · THE LONG HUNT</div><h1>Variantes modulaires</h1><div class="subtitle">16 assemblages candidats</div></div><div class="series"><strong>SÉRIE 02</strong><br>Revue des personnages complets</div></header>
<section class="grid">${variants.map(([id,label],i)=>`<article data-variant="${id}"><div class="art"><img src="../../../public/assets/user-variants/${id}/full.png" alt="${label}"></div><div class="caption"><span class="number">${String(i+1).padStart(2,'0')}</span><span>${label}</span></div></article>`).join('')}</section>
<footer><p class="note">Pose neutre · parties du corps et équipements assemblés · armes disponibles séparément.<br>* Armure noire & rouge : sous-tenue technique couvrante ; différences avec la peau et la résille de la référence.</p><p class="small">Vues cachées et poses adaptées lorsque nécessaire.<br>Correspondance visuelle à vérifier avec chaque référence d’origine.</p></footer>
</main></body></html>`;
const htmlPath=resolve(directory,'assembled-overview.html');
writeFileSync(htmlPath,html);
const providerPath=process.env.USER_VARIANTS_BROWSER_PROVIDER || '/tmp/yautja-lot14-browser-tools/node_modules/@sparticuz/chromium';
const providerModule=createRequire(import.meta.url)(providerPath);
const provider=providerModule.default??providerModule;
const browser=await chromium.launch({executablePath:process.env.USER_VARIANTS_CHROMIUM_PATH||await provider.executablePath(),args:provider.args,headless:true});
try{
  const page=await browser.newPage({viewport:{width:2000,height:1200},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(htmlPath).href,{waitUntil:'load'});
  const decoded=await page.locator('img').evaluateAll(async images=>Promise.all(images.map(async image=>{await image.decode();return {src:image.getAttribute('src'),width:image.naturalWidth,height:image.naturalHeight};})));
  if(decoded.length!==16||decoded.some(image=>image.width!==1024||image.height!==1536)||errors.length)throw Error(JSON.stringify({decoded,errors}));
  await page.locator('main').screenshot({path:resolve(directory,'assembled-overview.png')});
  const report={schemaVersion:1,browser:browser.version(),imageCount:decoded.length,source:'Actual modular full.png composites; no replacement art',viewportWidth:2000,variants:variants.map(([id,label])=>({id,label,sha256:createHash('sha256').update(readFileSync(resolve(root,'public/assets/user-variants',id,'full.png'))).digest('hex')})),errors};
  writeFileSync(resolve(directory,'assembled-overview.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({path:resolve(directory,'assembled-overview.png'),images:decoded.length,browser:report.browser}));
}finally{await browser.close();}
