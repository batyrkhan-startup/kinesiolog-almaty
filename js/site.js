import {CONFIG as C} from './config.js';
import {ZONES,MUSCLES} from './data.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,narrow=()=>innerWidth<=820;
const S={zone:'back',layer:null,sel:-1,shot:null,said:{},dur:'',day:'',time:'',fz:''};
const zoneOf=id=>ZONES.find(z=>z.id===id);let B=null;

/* ---------- кадры ---------- */
const only=(...rx)=>(n,m)=>m.l===0?{}:rx.some(r=>r.test(n))?{}:{hide:1};
const ERE=/longissimus thoracis|iliocostalis (lumborum|thoracis)|^spinalis thoracis/i,MUL=/multifidus|rotatores/i,PSO=/psoas major|iliacus/i,GMX=/gluteus maximus/i,GMD=/gluteus (medius|minimus)/i;
const ARM=m=>!m.l&&Math.abs(m.c[0])>.17&&m.c[1]>.5;
const SHOTS={
 hero:()=>({cam:{az:205,el:3,d:3.2,x:0,y:1.12,z:0},paint:()=>({}),labels:[]}),
 crack:()=>({cam:{az:150,el:7,d:.98,x:0,y:1.1,z:-.02},paint:(n,m)=>m.l||ARM(m)?{hide:1}:n==='Fourth lumbar vertebra'?{heat:1}:{},labels:[['Fourth lumbar vertebra',.9,.5,.2,1,'Четвёртый поясничный']]}),
 erector:()=>({cam:{az:192,el:4,d:1.75,x:0,y:1.2,z:0},paint:(n,m)=>ERE.test(n)?{}:MUL.test(n)?{heat:.7}:m.l||ARM(m)?{hide:1}:{},labels:[['Longissimus thoracis',.6,.55,.1,-1,'Разгибатели спины'],['Multifidus lumborum',.12,.62,.05,1,'Многораздельная']]}),
 psoas:()=>({cam:{az:62,el:7,d:2.35,x:0,y:.98,z:.2,flex:1.48},paint:(n,m)=>/psoas/i.test(n)?{heat:.6}:/iliacus/i.test(n)?{}:m.l||ARM(m)?{hide:1}:{},labels:[['Psoas major',.5,.7,.6,1,'Большая поясничная']]}),
 glute:()=>({cam:{az:204,el:4,d:1.85,x:0,y:1.05,z:0},paint:(n,m)=>GMX.test(n)?{pale:1}:GMD.test(n)?{pale:.8}:ERE.test(n)?{heat:1}:m.l||ARM(m)?{hide:1}:{},labels:[['Gluteus maximus',.6,.5,.1,1,'Большая ягодичная'],['Longissimus thoracis',.5,.25,.1,-1,'Нагрузка уходит сюда']]}),
 check:()=>({cam:{az:168,el:3,d:3.9,x:0,y:.98,z:0},paint:n=>GMX.test(n)||GMD.test(n)?{pale:.95}:/latissimus|biceps femoris|semitendinosus|gastrocnemius|descending/i.test(n)?{heat:.8}:{},labels:[]}),
 zone:()=>{const z=zoneOf(S.zone),L=S.layer;return{cam:z.shot,labels:L==null?z.labels:[],
  paint:(n,m,i)=>{if(i===S.sel)return{heat:1};if(L!=null)return m.l>L?{hide:1}:{};if(/knee|foot/.test(z.id)&&Math.abs(m.c[0])>.2&&m.c[1]>.6)return{hide:1};if(!m.l)return{};if(z.hot.test(n))return{heat:.75};if(z.off?.test(n))return{hide:1};return{soft:.8}}}},
 book:()=>{const z=zoneOf(S.fz||S.zone);return{cam:{...z.shot,d:z.shot.d*1.35},labels:[],paint:(n,m)=>!m.l?{}:z.hot.test(n)?{heat:.75}:z.off?.test(n)?{hide:1}:{soft:.75}}}};
let labels=[];
function shoot(keep){if(!B?.ready||!S.shot)return;const s=SHOTS[S.shot](),c={...s.cam},m=narrow();
 if(m){c.d*=S.shot==='hero'?1.6:1.6;c.oy=S.shot==='hero'?-.13:S.shot==='book'?-.26:-.2;c.ox=S.shot==='hero'?.27:0;if(S.shot==='psoas')c.d*=1.25}
 else{c.ox=S.shot==='zone'?.16:S.shot==='book'?.25:S.shot==='hero'?.36:.2;c.oy=.02;const a=innerWidth/innerHeight;if(a<1.5)c.d*=1.5/a}
 if(keep)for(const k of['az','el'])delete c[k];
 B.look(c,!keep);B.paint((n,mm)=>s.paint(n,mm,B.names.indexOf(n)));
 labels=(m?s.labels.slice(0,1):s.labels).map(([n,x,y,z,sd,t])=>({p:B.anchor(n,x,y,z,sd),t,sd,o:0}));$('#tags').replaceChildren(...labels.map(l=>l.e=el('span',{textContent:l.t,style:'opacity:0'})));$('#lines').replaceChildren();
 labels.forEach(l=>{const N='http://www.w3.org/2000/svg';l.l=document.createElementNS(N,'line');l.c=document.createElementNS(N,'circle');l.c.setAttribute('r',4);l.l.style.opacity=l.c.style.opacity=0;$('#lines').append(l.l,l.c)});labT=performance.now()}
let labT=0;
function drawLabels(){const on=performance.now()-labT>(still?0:750);
 labels.forEach((l,i)=>{if(!l.p)return;const p=[...l.p],[x,y]=B.project(...p),w=l.e.offsetWidth,m=narrow(),cx=(.5+B.cur.ox)*B.w;
  const right=x>=cx,edge=m?B.w*.5-10:Math.min(B.w*.2,250);let tx=right?Math.min(cx+edge-(m?w:0),B.w-w-Math.max(20,B.w*.04)):Math.max(cx-edge-(m?0:w),m?10:B.w*.44);
  if(m)tx=right?B.w-w-12:12;const ty=y-(m?46:58)-(i%2)*16;
  l.e.style.transform=`translate(${tx}px,${ty-26}px)`;const ex=x<tx?tx:x>tx+w?tx+w:x;
  for(const[k,v]of[['x1',x],['y1',y],['x2',ex],['y2',ty]])l.l.setAttribute(k,v);l.c.setAttribute('cx',x);l.c.setAttribute('cy',y);
  const o=on&&ty>70&&y<B.h?1:0;l.e.style.opacity=l.l.style.opacity=l.c.style.opacity=o})}

/* ---------- прокрутка ---------- */
const stages=$$('.stage');
function scroll(){const mid=innerHeight*.5;let best=null,bd=1e9,vis=false;
 for(const s of stages){const r=s.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)vis=true;const d=r.top<=mid&&r.bottom>=mid?0:Math.min(Math.abs(r.top-mid),Math.abs(r.bottom-mid));if(d<bd){bd=d;best=s}}
 if(B)B.active=vis;$('#ground').style.visibility=vis?'':'hidden';
 const top=document.elementsFromPoint(innerWidth/2,80).some(e=>e.classList?.contains('solid'));$('#top').classList.toggle('on',top||scrollY>40);

 if(best&&best.dataset.shot!==S.shot){S.shot=best.dataset.shot;if(B)B.speed=1;shoot()}}
addEventListener('scroll',scroll,{passive:true});

/* ---------- где болит ---------- */
const press=(box,fn)=>$$(box+' button').forEach(b=>b.setAttribute('aria-pressed',fn(b)));
function drawZone(){const z=zoneOf(S.zone),said=S.said[z.id]??=[];press('#zones',b=>b.dataset.z===z.id);press('#layers',b=>S.layer!=null&&+b.dataset.l===S.layer);
 const go=el('a',{className:'btn big',href:'#zapis',textContent:'Записаться с этой болью'});go.onclick=()=>{S.fz=z.id;drawForm()};
 const f=el('fieldset',{className:'feel'},el('legend',{textContent:'Отметьте, что узнаёте'}),...z.feel.map((t,i)=>{const c=el('input',{type:'checkbox',id:`f-${z.id}-${i}`,checked:said.includes(t)});c.onchange=()=>{S.said[z.id]=z.feel.filter((x,k)=>$(`#f-${z.id}-${k}`).checked);S.fz=z.id;drawForm()};return el('label',{},c,t)}));
 $('#zone').replaceChildren(el('p',{className:'quote',textContent:z.lead}),f,el('p',{textContent:z.text}),el('p',{},el('b',{textContent:'Что проверю: '}),z.check[0].toLowerCase()+z.check.slice(1)),el('div',{},go))}
ZONES.forEach(z=>{const b=el('button',{type:'button',textContent:z.ru});b.dataset.z=z.id;b.onclick=()=>{S.zone=z.id;S.layer=null;select(-1);drawZone();shoot();b.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'})};$('#zones').append(b)});
$$('#layers button').forEach(b=>b.onclick=()=>{const l=+b.dataset.l;S.layer=S.layer===l?null:l;select(-1);drawZone();shoot(true)});
function select(i){S.sel=i;const c=$('#card');if(i<0||!B){c.hidden=true;$('#tip').hidden=false;return}
 const n=B.names[i],bone=!B.meta[i].l,m=bone?null:MUSCLES.find(x=>x[0].test(n));$('#tip').hidden=true;c.hidden=false;
 c.replaceChildren(...(bone?[el('h3',{textContent:'Скелет'}),el('p',{textContent:'Это кость или хрящ. Нажмите на мышцу рядом.'})]:[el('h3',{textContent:m[1]}),el('i',{textContent:m[2],lang:'la'}),el('p',{textContent:m[3]})]))}
{const g=$('#grab');let d=null;
 g.addEventListener('pointerdown',e=>{d={x:e.clientX,y:e.clientY,m:0};g.setPointerCapture(e.pointerId)});
 g.addEventListener('pointermove',e=>{if(!d||!B)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;d.m+=Math.abs(dx)+Math.abs(dy);d.x=e.clientX;d.y=e.clientY;if(d.m>6)B.drag(dx,e.pointerType==='touch'?0:dy)});
 g.addEventListener('pointerup',e=>{if(d&&d.m<=6&&B?.ready){const i=B.pick(e.clientX,e.clientY);select(i===S.sel?-1:i);shoot(true)}d=null});g.addEventListener('pointercancel',()=>d=null)}

/* ---------- запись ---------- */
const DUR=['Несколько дней','До трёх месяцев','Дольше трёх месяцев'],TIME=['Утром','Днём','Вечером'];
const now=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Almaty'})),DAYS=Array.from({length:14},(_,i)=>new Date(now.getFullYear(),now.getMonth(),now.getDate()+i+1)).filter(d=>d.getDay()).slice(0,7);
const chip=(box,list,key)=>{$(box).replaceChildren(...list.map(([v,t])=>{const b=el('button',{type:'button',textContent:t});b.setAttribute('aria-pressed',S[key]===v);b.onclick=()=>{S[key]=S[key]===v?'':v;drawForm();if(key==='fz')shoot()};return b}))};
function drawForm(){chip('#fzone',ZONES.map(z=>[z.id,z.ru]),'fz');chip('#fdur',DUR.map(x=>[x,x]),'dur');chip('#ftime',TIME.map(x=>[x,x]),'time');
 $('#fday').replaceChildren(...DAYS.map(d=>{const v=d.toLocaleDateString('ru',{weekday:'long',day:'numeric',month:'long'}),b=el('button',{type:'button',ariaLabel:v},el('small',{textContent:d.toLocaleDateString('ru',{weekday:'short'})}),String(d.getDate()),el('small',{textContent:d.toLocaleDateString('ru',{month:'short'}).replace('.','')}));b.setAttribute('aria-pressed',S.day===v);b.onclick=()=>{S.day=S.day===v?'':v;drawForm()};return b}));
 const s=S.said[S.fz]||[];$('#said').hidden=!s.length;$('#said').textContent='Вы отметили: '+s.join(', ').toLowerCase()+'.'}
$('#form').onsubmit=e=>{e.preventDefault();const n=$('#fname'),p=$('#fphone'),dg=p.value.replace(/\D/g,''),bad=[[!S.fz,'что беспокоит'],[!S.day,'день'],[!S.time,'время'],[!n.value.trim(),'имя'],[dg.length<10||dg.length>12,'телефон полностью']].filter(x=>x[0]).map(x=>x[1]);
 n.setAttribute('aria-invalid',!n.value.trim());p.setAttribute('aria-invalid',dg.length<10||dg.length>12);$('#err').textContent=bad.length?'Осталось указать: '+bad.join(', ')+'.':'';$('#done').hidden=true;if(bad.length)return;
 const s=S.said[S.fz]||[],msg=['Здравствуйте'+(C.name?', '+C.name.split(' ')[0]:'')+'! Хочу записаться на приём.','Беспокоит: '+zoneOf(S.fz).ru.toLowerCase()+(s.length?' ('+s.join('; ').toLowerCase()+')':''),S.dur&&'Как давно: '+S.dur.toLowerCase(),'Удобно: '+S.day+', '+S.time.toLowerCase(),'Имя: '+n.value.trim(),'Телефон: '+p.value.trim()].filter(Boolean).join('\n');
 if(C.whatsapp){open('https://wa.me/'+C.whatsapp.replace(/\D/g,'')+'?text='+encodeURIComponent(msg),'_blank','noopener');return}
 const c=el('button',{type:'button',className:'btn',textContent:'Скопировать'});c.onclick=async()=>{try{await navigator.clipboard.writeText(msg);c.textContent='Скопировано'}catch{getSelection().selectAllChildren($('#done pre'))}};
 $('#done').hidden=false;$('#done').replaceChildren(el('b',{textContent:'Заявка готова, но номер WhatsApp ещё не подключён. Сообщение никуда не отправлено.'}),el('pre',{textContent:msg}),c)};
if(!C.whatsapp)$('#form .hint').textContent='Предпросмотр: номер WhatsApp для записи ещё не подключён.';

/* ---------- данные специалиста ---------- */
if(C.name){$('#brand').textContent=C.name;$('#fbrand').textContent=C.name+', кинезиолог в Алматы'}
{const f=[C.duration&&'Приём длится '+C.duration,C.price&&'стоимость '+C.price].filter(Boolean).join(', ');if(f){$('#facts').hidden=false;$('#facts').textContent=f[0].toUpperCase()+f.slice(1)+'.'}
 const k=$('#contacts');k.textContent=[C.address,C.hours].filter(Boolean).join('. ');if(C.phone)k.append(' ',el('a',{href:'tel:'+C.phone.replace(/[^+\d]/g,''),textContent:C.phone}));if(C.instagram)k.append(' ',el('a',{href:C.instagram,textContent:'Instagram',target:'_blank',rel:'noopener'}))}

/* ---------- старт ---------- */
drawZone();drawForm();scroll();
try{const{Body3D}=await import('./body3d.js');B=new Body3D($('#body'),{mobile:narrow()||matchMedia('(pointer:coarse)').matches,still});
 const bar=p=>{$('#load').style.setProperty('--p',p);$('#load span').textContent=`Загружаю анатомию, ${Math.round(p*100)}%`};
 // модель берём с быстрого CDN (закреплённая версия этого же репозитория), запасной путь — сам сайт
 const cdn=document.querySelector('link[rel=preload][as=fetch]').href;
 try{await B.load(cdn,bar)}catch(e){console.warn('CDN недоступен',e);await B.load('assets/body.bin',bar)}
 B.onframe=drawLabels;B.speed=.55;Object.assign(B.cur,{az:120,d:narrow()?7:4.6});shoot();scroll();document.body.classList.add('up');window.B3=B;
 let w=innerWidth;addEventListener('resize',()=>{B.resize();if(innerWidth!==w){w=innerWidth;shoot(true)}});
}catch(e){console.error(e);$('#load').textContent='3D-модель не загрузилась. Всё остальное на сайте работает.'}
