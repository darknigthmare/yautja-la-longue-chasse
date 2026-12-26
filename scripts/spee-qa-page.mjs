import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {once} from 'node:events';

// Avoid passing the entire embedded atlas in a single DevTools message.
// Expose only this build on loopback. Keep every other network URL blocked.
export async function serveStandalone(file){
  const server=createServer((req,res)=>{
    if(req.url!=='/SPEE.html'||req.method!=='GET'){res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'});
    const stream=createReadStream(file);
    stream.on('error',()=>res.destroy()).pipe(res);
    res.on('close',()=>stream.destroy());
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  server.unref();
  const url='http://127.0.0.1:'+server.address().port+'/SPEE.html';
  const isolate=async page=>{
    // The local HTTP fixture needs loopback. Emulate an offline connection
    // for the game while independently rejecting any escaping request.
    await page.addInitScript(()=>Object.defineProperty(navigator,'onLine',{value:false}));
    await page.context().route(/^https?:/,r=>
      r.request().url()===url&&r.request().isNavigationRequest()?r.continue():r.abort());
  };
  return {url,isolate,close:()=>server.close()};
}
