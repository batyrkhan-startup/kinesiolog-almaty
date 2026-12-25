// Пакует ecorche.glb в компактный бинарник: только левая половина и середина, правая зеркалится в браузере.
import fs from 'node:fs';import zlib from 'node:zlib';
const src=process.argv[2]||'../kinesio-video/assets/model/ecorche.glb';
const b=fs.readFileSync(src),jl=b.readUInt32LE(12),J=JSON.parse(b.subarray(20,20+jl)),B=b.subarray(28+jl);
const T={5120:[1,'readInt8',127],5121:[1,'readUInt8',255],5122:[2,'readInt16LE',32767],5123:[2,'readUInt16LE',65535],5125:[4,'readUInt32LE',1],5126:[4,'readFloatLE',1]},N={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const acc=i=>{const a=J.accessors[i],v=J.bufferViews[a.bufferView],[s,f,m]=T[a.componentType],n=N[a.type],st=v.byteStride||s*n,o=(v.byteOffset||0)+(a.byteOffset||0),r=new Float64Array(a.count*n);
 for(let k=0;k<a.count;k++)for(let c=0;c<n;c++){const x=B[f](o+k*st+c*s);r[k*n+c]=a.normalized?x/m:x}return{r,n,count:a.count}};
const mul=(a,b)=>{const o=Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o};
const local=n=>{if(n.matrix)return n.matrix;const[x,y,z,w]=n.rotation||[0,0,0,1],s=n.scale||[1,1,1],t=n.translation||[0,0,0];
 return[(1-2*(y*y+z*z))*s[0],2*(x*y+z*w)*s[0],2*(x*z-y*w)*s[0],0,2*(x*y-z*w)*s[1],(1-2*(x*x+z*z))*s[1],2*(y*z+x*w)*s[1],0,2*(x*z+y*w)*s[2],2*(y*z-x*w)*s[2],(1-2*(x*x+y*y))*s[2],0,...t,1]};
const list=[];
const walk=(i,M,ud)=>{const n=J.nodes[i],W=mul(M,local(n)),u=n.extras?.name?n.extras:ud;if(n.mesh!=null)for(const p of J.meshes[n.mesh].primitives)list.push({p,W,u:u||{name:n.name}});(n.children||[]).forEach(c=>walk(c,W,u))};
J.scenes[0].nodes.forEach(i=>walk(i,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],null));
const zz=v=>v<0?-2*v-1:2*v,meta=[],P=[[],[],[]],Q=[[],[],[]],C=[[],[],[]],I=[];let tv=0,ti=0,sk=0;
for(const{p,W,u}of list){if(u.side==='right'){sk++;continue}
 const a=acc(p.attributes.POSITION),n=acc(p.attributes.NORMAL),c=p.attributes.COLOR_0!=null?acc(p.attributes.COLOR_0):null,ix=acc(p.indices).r;
 const X=[],pr=[0,0,0],pn=[0,0,0],pc=[0,0,0];const cen=[0,0,0],mn=[9,9,9],mx=[-9,-9,-9];
 for(let i=0;i<a.count;i++){const v=[0,1,2].map(k=>W[k]*a.r[i*3]+W[4+k]*a.r[i*3+1]+W[8+k]*a.r[i*3+2]+W[12+k]);X.push(v);
  let q=[0,1,2].map(k=>W[k]*n.r[i*3]+W[4+k]*n.r[i*3+1]+W[8+k]*n.r[i*3+2]);const l=Math.hypot(...q)||1;q=q.map(e=>e/l);
  for(let k=0;k<3;k++){cen[k]+=v[k]/a.count;mn[k]=Math.min(mn[k],v[k]);mx[k]=Math.max(mx[k],v[k]);
   const x=Math.round(v[k]*1e4);P[k].push(zz(x-pr[k])&65535);pr[k]=x;const y=Math.round(q[k]*127);Q[k].push((y-pn[k])&255);pn[k]=y;const w=c?Math.round(c.r[i*c.n+k]*255):204;C[k].push((w-pc[k])&255);pc[k]=w}}
 let A=[0,0,0,0,0,0];for(const v of X){const[x,y,z]=v.map((e,k)=>e-cen[k]);A[0]+=x*x;A[1]+=x*y;A[2]+=x*z;A[3]+=y*y;A[4]+=y*z;A[5]+=z*z}
 let d=[.3,.9,.2];for(let i=0;i<60;i++){d=[A[0]*d[0]+A[1]*d[1]+A[2]*d[2],A[1]*d[0]+A[3]*d[1]+A[4]*d[2],A[2]*d[0]+A[4]*d[1]+A[5]*d[2]];const l=Math.hypot(...d);d=d.map(e=>e/l)}
 let pi=0;for(const x of ix){I.push(zz(x-pi));pi=x}
 const r=v=>v.map(e=>+e.toFixed(4));meta.push({n:u.name,l:u.layer==='skeleton'?0:u.layer==='deep muscles'?1:2,s:u.side==='left'?1:0,v:a.count,i:ix.length,a:r(d),c:r(cen),mn:r(mn),mx:r(mx)});tv+=a.count;ti+=ix.length}
const bytes=[],lo=x=>Uint8Array.from(x,e=>e&255),hi=x=>Uint8Array.from(x,e=>e>>8&255);
for(const p of P)bytes.push(lo(p),hi(p));for(const q of Q)bytes.push(Uint8Array.from(q));for(const q of C)bytes.push(Uint8Array.from(q));bytes.push(lo(I),hi(I),Uint8Array.from(I,e=>e>>16&255));
const h=Buffer.from(JSON.stringify({v:tv,i:ti,m:meta})),L=Buffer.alloc(4);L.writeUInt32LE(h.length);
const out=zlib.gzipSync(Buffer.concat([L,h,...bytes]),{level:9});fs.writeFileSync('assets/body.bin',out);
console.log({kept:meta.length,sk,tv,tris:ti/3,MB:(out.length/1e6).toFixed(2)});console.log([...new Set(list.map(l=>l.u.side))]);
