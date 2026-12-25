// Локальный просмотр: node tools/serve.mjs → http://localhost:4180
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),T={html:'text/html',css:'text/css',js:'text/javascript',md:'text/plain',webp:'image/webp',bin:'application/octet-stream'};
http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname));if(!f.startsWith(root)){r.writeHead(403).end();return}
 fs.readFile(f.endsWith(path.sep)?f+'index.html':f,(e,b)=>e?r.writeHead(404).end('404'):r.writeHead(200,{'content-type':(T[(f.endsWith(path.sep)?'html':f.split('.').pop())]||'application/octet-stream')+(/(bin|webp)$/.test(f)?'':';charset=utf-8'),'content-length':b.length,'cache-control':'no-cache'}).end(b))}).listen(4180,'127.0.0.1');
