// 3D-анатомия: одна сетка, состояние каждой мышцы лежит в текстуре, поэтому всё рисуется одним вызовом.
import * as THREE from 'three';
import {RoomEnvironment} from '../lib/environments/RoomEnvironment.js';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));

async function fetchBody(url,onProgress){
  const r=await fetch(url);if(!r.ok)throw new Error('model '+r.status);
  const total=+r.headers.get('content-length')||2850000,rd=r.body.getReader(),parts=[];let got=0;
  for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onProgress?.(Math.min(1,got/total))}
  let blob=new Blob(parts);const head=new Uint8Array(await blob.slice(0,2).arrayBuffer());
  if(head[0]===31&&head[1]===139)blob=new Blob([await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()]);
  return blob.arrayBuffer();
}

function unpack(buf){
  const hl=new DataView(buf).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl)));
  let o=4+hl;const take=n=>{const a=new Uint8Array(buf,o,n);o+=n;return a};
  const n=H.v,ni=H.i,P=[0,1,2].map(()=>[take(n),take(n)]),Q=[0,1,2].map(()=>take(n)),C=[0,1,2].map(()=>take(n)),I=[take(ni),take(ni),take(ni)];
  const lv=H.m.reduce((s,m)=>s+(m.s?m.v:0),0),li=H.m.reduce((s,m)=>s+(m.s?m.i:0),0);
  const pos=new Float32Array((n+lv)*3),nor=new Int8Array((n+lv)*4),col=new Uint8Array((n+lv)*4),ids=new Uint16Array(n+lv),idx=new Uint32Array(ni+li);
  let v=0,i=0,mv=n,mi=ni;const uz=x=>x&1?-((x+1)>>1):x>>1;
  H.m.forEach((m,k)=>{
    const p=[0,0,0],q=[0,0,0],c=[0,0,0],v0=v,i0=i;
    for(let e=0;e<m.v;e++,v++){ids[v]=k;for(let a=0;a<3;a++){
      p[a]+=uz(P[a][0][v]|P[a][1][v]<<8);pos[v*3+a]=p[a]*1e-4;
      q[a]=(q[a]+Q[a][v])<<24>>24;nor[v*4+a]=q[a];c[a]=(c[a]+C[a][v])&255;col[v*4+a]=c[a]}}
    let x=0;for(let e=0;e<m.i;e++,i++){x+=uz(I[0][i]|I[1][i]<<8|I[2][i]<<16);idx[i]=v0+x}
    if(m.s){const d=mv-v0;
      for(let e=v0;e<v;e++,mv++){ids[mv]=k;pos[mv*3]=-pos[e*3];pos[mv*3+1]=pos[e*3+1];pos[mv*3+2]=pos[e*3+2];
        nor[mv*4]=-nor[e*4];nor[mv*4+1]=nor[e*4+1];nor[mv*4+2]=nor[e*4+2];col[mv*4]=col[e*4];col[mv*4+1]=col[e*4+1];col[mv*4+2]=col[e*4+2]}
      for(let e=i0;e<i;e+=3){idx[mi++]=idx[e]+d;idx[mi++]=idx[e+2]+d;idx[mi++]=idx[e+1]+d}}
  });
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,4,true));
  g.setAttribute('aCol',new THREE.BufferAttribute(col,4,true));g.setAttribute('aId',new THREE.BufferAttribute(ids,1));g.setIndex(new THREE.BufferAttribute(idx,1));
  return{geometry:g,meta:H.m};
}

const VDEF=`
attribute float aId;uniform sampler2D uState,uInfo;uniform float uFlex;uniform vec2 uHip,uKnee;
vec2 turn(vec2 p,vec2 c,float a){float s=sin(a),k=cos(a);p-=c;return vec2(k*p.x-s*p.y,s*p.x+k*p.y)+c;}
void rig(inout vec3 p,inout vec3 n,float code){
 if(uFlex<.0005||code<.5)return;
 if(code<1.5){p.yz=turn(p.yz,uHip,-uFlex);n.yz=turn(n.yz,vec2(0.),-uFlex);}
 else if(code<2.5){float k=uFlex*.98;p.yz=turn(p.yz,uKnee,k);n.yz=turn(n.yz,vec2(0.),k);p.yz=turn(p.yz,uHip,-uFlex);n.yz=turn(n.yz,vec2(0.),-uFlex);}
 else{float a=-uFlex*smoothstep(uHip.x+.075,uHip.x-.035,p.y);p.yz=turn(p.yz,uHip,a);n.yz=turn(n.yz,vec2(0.),a);}
}`;
const FETCH=`ivec2 sid=ivec2(int(aId+.5),0);vec4 st=texelFetch(uState,sid,0);vec4 inf=texelFetch(uInfo,sid,0);float rc=texelFetch(uInfo,sid+ivec2(0,1),0).x;`;

export class Body3D{
  constructor(canvas,{mobile=false,still=false}={}){
    this.canvas=canvas;this.mobile=mobile;this.still=still;
    const R=this.R=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
    R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.08;R.setClearColor(0,0);
    R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
    this.dpr=Math.min(devicePixelRatio||1,mobile?1.6:1.75);
    this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(26,1,.05,20);
    this.scene.environment=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;this.scene.environmentIntensity=.42;
    this.key=new THREE.DirectionalLight(0xfff0dd,3.2);this.rim=new THREE.DirectionalLight(0xbfe2f0,2.6);
    this.key.castShadow=true;const s=mobile?1024:2048;this.key.shadow.mapSize.set(s,s);this.key.shadow.bias=-.0004;this.key.shadow.normalBias=.0015;this.key.shadow.radius=5;
    this.scene.add(this.key,this.key.target,this.rim,this.rim.target);
    this.cur={az:20,el:4,d:5.2,x:0,y:.92,z:0,ox:0,oy:0,flex:0};this.goal={...this.cur};this.user={az:0,el:0};
    this.t=0;this.active=true;this.dirty=true;this.slow=0;this.speed=1;
  }
  async load(url,onProgress){
    const{geometry,meta}=unpack(await fetchBody(url,onProgress));this.meta=meta;const N=this.N=meta.length;
    this.names=meta.map(m=>m.n.replace(/\b[Ll]eft /,''));this.byName={};this.names.forEach((n,i)=>this.byName[n.toLowerCase()]=i);
    const f=meta.find(m=>m.n==='Left femur'),t=meta.find(m=>m.n==='Left tibia');
    this.hip=new THREE.Vector2(f.mx[1]-.028,(f.mn[2]+f.mx[2])/2+.004);this.knee=new THREE.Vector2(t.mx[1]+.015,(t.mn[2]+t.mx[2])/2);
    const info=new Float32Array(N*8);
    meta.forEach((m,i)=>{info.set([...m.a,m.l?1:0],i*4);let c=0;
      if(m.l===0&&m.c[1]<this.hip.x+.06&&Math.abs(m.c[0])<.2){if(/femur|patella/i.test(m.n))c=1;else if(m.c[1]<.52)c=2}
      if(/psoas major|iliacus/i.test(m.n))c=3;info[(N+i)*4]=c});
    const tx=(d,h)=>{const x=new THREE.DataTexture(d,N,h,THREE.RGBAFormat,THREE.FloatType);x.needsUpdate=true;return x};
    this.st=new Float32Array(N*4);this.goalSt=new Float32Array(N*4);for(let i=0;i<N;i++)this.st[i*4]=this.goalSt[i*4]=meta[i].l?1:0;
    this.stTex=tx(this.st,1);
    const u=this.u={uState:{value:this.stTex},uInfo:{value:tx(info,2)},uFlex:{value:0},uHip:{value:this.hip},uKnee:{value:this.knee},uTime:{value:0}};
    const m=new THREE.MeshStandardMaterial({roughness:.52,metalness:0,side:THREE.DoubleSide});
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
      s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nattribute vec3 aCol;varying vec3 vO,vC,vF;varying vec4 vS;varying float vM;${VDEF}`)
        .replace('#include <beginnormal_vertex>',`${FETCH}\nvec3 objectNormal=normal;vec3 rp=position-normal*(st.z*.0028)*inf.w;rig(rp,objectNormal,rc);\n#ifdef USE_TANGENT\nvec3 objectTangent=vec3(tangent.xyz);\n#endif`)
        .replace('#include <begin_vertex>',`vec3 transformed=st.x>.93?vec3(0.,-50.,0.):rp;vO=position;vC=aCol;vF=inf.xyz;if(position.x<0.&&${'inf.w>.5'})vF.x=-vF.x;vS=st;vM=inf.w;`);
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vO,vC,vF;varying vec4 vS;varying float vM;uniform float uTime;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fibre(vec3 p,float f){vec3 a=normalize(vF);vec3 q=p-a*dot(p,a)*.965;q*=f;float w=max(length(dFdx(q)),length(dFdy(q)));return (n3(q)-.5)*(1.-smoothstep(.35,.95,w));}`)
       .replace('#include <color_fragment>',`
 float edge=1.;if(vS.x>.002){vec3 a=normalize(vF);vec3 q=vO-a*dot(vO,a)*.8;float dn=n3(q*150.)*.7+n3(vO*55.)*.3;float cut=vS.x*1.15-.08;if(dn<cut)discard;edge=smoothstep(cut,cut+.07,dn);}
 float fb,bump;vec3 base=vC;
 if(vM>.5){fb=fibre(vO,330.)+.6*fibre(vO,820.);bump=.00075;float lum=dot(base,vec3(.3,.59,.11));
  base=mix(base,vec3(lum),.10);base=mix(base,base*vec3(1.,.8,.74),.6)*(1.+fb*.5);
  vec3 soft=mix(vec3(.60,.50,.45),vec3(.78,.72,.65),lum)*(1.+fb*.22);base=mix(base,soft,vS.w);
  base=mix(base,vec3(.60,.42,.37)*(1.+fb*.4),vS.z);
 }else{fb=(n3(vO*420.)-.5)*.5+(n3(vO*90.)-.5);bump=.00025;base*=vec3(.93,.89,.82)*(1.+fb*.10);base=mix(base,base*vec3(1.,.42,.33),vS.y);}
 float ht=vS.y*vM*(.72+.28*sin(uTime*2.6));base=mix(base,base*vec3(1.9,.75,.45)+vec3(.05,0.,0.),ht);
 base=mix(vec3(1.,.72,.52),base,edge);diffuseColor.rgb=base;`)
       .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float hh=fb*bump;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float d=dot(sx,r1);
 vec3 gr=sign(d)*(dFdx(hh)*r1+dFdy(hh)*r2);normal=normalize(abs(d)*normal-gr);}`);};
    const vs=(extra,main)=>`${extra}${VDEF}void main(){${FETCH}vec3 n=normal,p=position;rig(p,n,rc);if(st.x>.5)p=vec3(0.,-50.,0.);${main}gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
    const mesh=this.mesh=new THREE.Mesh(geometry,m);mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;
    mesh.customDepthMaterial=new THREE.ShaderMaterial({uniforms:u,side:THREE.DoubleSide,vertexShader:vs('varying vec2 vZ;','').replace(/}$/,'vZ=gl_Position.zw;}'),
      fragmentShader:'#include <packing>\nvarying vec2 vZ;void main(){gl_FragColor=packDepthToRGBA(.5*vZ.x/vZ.y+.5);}'});
    this.pickMat=new THREE.ShaderMaterial({uniforms:u,side:THREE.DoubleSide,vertexShader:vs('varying float vI;','vI=aId;'),
      fragmentShader:'varying float vI;void main(){float i=floor(vI+.5)+1.;gl_FragColor=vec4(mod(i,256.)/255.,floor(i/256.)/255.,0.,1.);}'});
    this.pickRT=new THREE.WebGLRenderTarget(1,1);
    this.scene.add(mesh);this.resize();this.ready=true;this.last=performance.now();
    const loop=n=>{requestAnimationFrame(loop);this.tick(n)};requestAnimationFrame(loop);
  }
  /** fn(name, meta) → {hide, heat, pale, soft} */
  paint(fn){for(let i=0;i<this.N;i++){const s=fn(this.names[i],this.meta[i])||{};this.goalSt.set([s.hide||0,s.heat||0,s.pale||0,s.soft||0],i*4)}this.dirty=true}
  look(g,reset=true){Object.assign(this.goal,{ox:0,oy:0,flex:0},g);
    if(reset){this.user.az=this.user.el=0}
    // кратчайший поворот
    while(this.goal.az-this.cur.az>180)this.goal.az-=360;while(this.goal.az-this.cur.az<-180)this.goal.az+=360;this.dirty=true}
  drag(dx,dy){this.user.az-=dx*.35;this.user.el=clamp(this.user.el+dy*.2,-30,45);this.dirty=true}
  resize(){const w=this.canvas.clientWidth,h=this.canvas.clientHeight;if(!w||!h)return;this.w=w;this.h=h;this.R.setPixelRatio(this.dpr);this.R.setSize(w,h,false);this.cam.aspect=w/h;this.dirty=true}
  place(){const c=this.cur,sw=this.still?0:Math.sin(this.t*.32)*5,A=(c.az+sw)*Math.PI/180,E=c.el*Math.PI/180,{x,y,z,d}=c;
    this.cam.position.set(x+d*Math.sin(A)*Math.cos(E),y+d*Math.sin(E),z+d*Math.cos(A)*Math.cos(E));this.cam.lookAt(x,y,z);
    this.cam.setViewOffset(this.w,this.h,-c.ox*this.w,-c.oy*this.h,this.w,this.h);this.cam.updateMatrixWorld();
    const r=clamp(d*.33,.2,1.2),off=(l,da,up)=>{l.position.set(x+3*Math.sin(A+da),y+up,z+3*Math.cos(A+da));l.target.position.set(x,y,z);l.target.updateMatrixWorld()};
    off(this.key,-.75,2.4);off(this.rim,2.5,1.6);const s=this.key.shadow.camera;s.left=s.bottom=-r;s.right=s.top=r;s.near=.5;s.far=7;s.updateProjectionMatrix()}
  tick(now){const raw=(now-this.last)/1000,dt=Math.min(.05,raw);this.last=now;if(!this.active||document.hidden)return;
    this.t+=dt;let mv=0;const k=this.still?1:1-Math.exp(-dt*2.9*this.speed),k2=this.still?1:1-Math.exp(-dt*3.4*this.speed);
    for(const p in this.cur){const g=this.goal[p]+(p==='az'?this.user.az:p==='el'?this.user.el:0),e=g-this.cur[p];if(Math.abs(e)>1e-4){this.cur[p]+=e*k;mv=1}}
    for(let i=0;i<this.st.length;i++){const e=this.goalSt[i]-this.st[i];if(e){const q=Math.sign(e)*Math.max(Math.abs(e)*k2,dt*.3);this.st[i]=Math.abs(q)>=Math.abs(e)?this.goalSt[i]:this.st[i]+q;mv=1}}
    if(this.still&&!mv&&!this.dirty)return;
    this.stTex.needsUpdate=true;this.u.uFlex.value=this.cur.flex;this.u.uTime.value=this.still?0:this.t;this.place();this.R.render(this.scene,this.cam);this.dirty=false;this.onframe?.();
    // если устройство не тянет, снижаем чёткость, а не плавность
    if(raw>.034&&raw<.5)this.slow++;else this.slow=Math.max(0,this.slow-1);
    if(this.slow>40&&this.dpr>1){this.dpr=Math.max(1,this.dpr*.8);this.slow=0;this.resize()}
  }
  project(x,y,z){const v=new THREE.Vector3(x,y,z).project(this.cam);return[(v.x+1)/2*this.w,(1-v.y)/2*this.h]}
  /** где сейчас точка мышцы: учитывает сгибание бедра */
  anchor(name,fx=.5,fy=.5,fz=.5,side=1){const i=this.byName[name.toLowerCase()];if(i==null)return null;const m=this.meta[i];
    return[side*(m.mn[0]+(m.mx[0]-m.mn[0])*fx),m.mn[1]+(m.mx[1]-m.mn[1])*fy,m.mn[2]+(m.mx[2]-m.mn[2])*fz]}
  pick(px,py){const c=this.cur;this.cam.setViewOffset(this.w,this.h,-c.ox*this.w+px,-c.oy*this.h+py,1,1);
    const R=this.R,sh=R.shadowMap.autoUpdate,tm=R.toneMapping;R.shadowMap.autoUpdate=false;R.toneMapping=THREE.NoToneMapping;this.scene.overrideMaterial=this.pickMat;R.setRenderTarget(this.pickRT);R.clear();R.render(this.scene,this.cam);
    const b=new Uint8Array(4);R.readRenderTargetPixels(this.pickRT,0,0,1,1,b);R.setRenderTarget(null);this.scene.overrideMaterial=null;R.shadowMap.autoUpdate=sh;R.toneMapping=tm;this.dirty=true;this.place();
    const i=b[0]+b[1]*256-1;return b[3]&&i>=0&&i<this.N?i:-1}
}
