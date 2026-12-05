import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../dist');
const hosting=JSON.parse(await readFile(path.join(root,'../vercel.json'),'utf8'));
const globalHeaders=hosting.headers.find(rule=>rule.source==='/(.*)').headers;
const redirects=new Map(hosting.redirects.map(rule=>[rule.source,rule]));
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.xml':'application/xml','.txt':'text/plain; charset=utf-8','.json':'application/json; charset=utf-8','.md':'text/markdown; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
  for(const {key,value} of globalHeaders)res.setHeader(key,value);
  try{
    const url=new URL(req.url,'http://localhost');
    const pathname=decodeURIComponent(url.pathname);
    const redirect=redirects.get(pathname) ?? redirects.get(pathname+'/');
    if(redirect){res.writeHead(redirect.permanent?308:307,{'Location':redirect.destination+url.search});return res.end();}
    let file=path.resolve(root,'.'+pathname);
    if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);return res.end('Forbidden');}
    if((await stat(file)).isDirectory())file=path.join(file,'index.html');
    const body=await readFile(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(body);
  }catch{res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});res.end(await readFile(path.join(root,'404.html')));}
});
server.listen(Number(process.env.FIELDBOOK_PREVIEW_PORT ?? 4173), '127.0.0.1', () => {
  const { port } = server.address();
  console.log(`Local: http://127.0.0.1:${port}`);
  process.send?.(port);
});
