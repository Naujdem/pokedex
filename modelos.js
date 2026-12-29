/* ============================================================
   modelos.js · Biotaxo dex   (v8.6: editor de nodos y «Mis modelos»)
   Un modelo propio es una lista de figuras hechas de puntos (no SVG libre):
     {id, n:nombre, ts, pend?, del?, f:[{p:[[x,y,esquina?]], z:cerrada, c:relleno, k:borde, g:grosor, o:opacidad}]}
   c y k: '#rrggbb', 'none' o 'foto' (toma el color de la foto de cada especie).
   La especie que usa un modelo lo recuerda en rasgos._mod.
   Los modelos se guardan en el dispositivo (IndexedDB «meta») y en la tabla
   «modelos» de Supabase (ver supabase/modelos.sql).
   Usa (solo al ejecutarse): SB, uid, data, persist, dbGet, dbPut, resolveSrc,
   esc, $, nom, ESC_M, ESC_GRIS, escTipo, escColor, escDibuja.
   ============================================================ */
let MODS=[],modUid=null,modSinTabla=false;
const modVivos=()=>MODS.filter(m=>!m.del);
const modDe=s=>{const id=(s.rasgos||{})._mod;return id?MODS.find(m=>m.id===id&&!m.del)||null:null};
const modUsos=id=>data.filter(s=>(s.rasgos||{})._mod===id).length;
const modCopia=o=>JSON.parse(JSON.stringify(o));
const modR=v=>Math.round(v*10)/10;

/* ---------- Dibujo: puntos → SVG ---------- */
function modPath(f){
 const p=f.p,n=p.length;if(!n)return '';
 const at=i=>f.z?p[(i+n)%n]:p[Math.max(0,Math.min(n-1,i))];
 let d='M'+p[0][0]+' '+p[0][1];
 for(let i=0;i<(f.z?n:n-1);i++){
  const a=at(i-1),b=at(i),c=at(i+1),e=at(i+2);
  const c1=b[2]?b:[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6];
  const c2=c[2]?c:[c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6];
  d+='C'+[c1[0],c1[1],c2[0],c2[1],c[0],c[1]].map(modR).join(' ');
 }
 return d+(f.z?'Z':'');
}
const modTinta=(v,col)=>v==='foto'?col:(/^#[0-9a-f]{3,8}$/i.test(v)?v:'none');   // solo colores válidos: el modelo viene de la base de datos
function modForma(f,col,extra){
 return '<path d="'+modPath({p:f.p.map(q=>[+q[0]||0,+q[1]||0,q[2]?1:0]),z:f.z})+'" fill="'+modTinta(f.c,col)+'" stroke="'+modTinta(f.k,col)+'" stroke-width="'+(+f.g||0)+'" stroke-linecap="round" stroke-linejoin="round" opacity="'+(f.o==null?1:+f.o||0)+'"'+(extra||'')+'/>';
}
function modCaja(forms){
 let x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;
 forms.forEach(f=>f.p.forEach(([x,y])=>{if(x<x1)x1=x;if(x>x2)x2=x;if(y<y1)y1=y;if(y>y2)y2=y}));
 return x1>x2?{x:-40,y:-80,w:80,h:80}:{x:x1,y:y1,w:Math.max(1,x2-x1),h:Math.max(1,y2-y1)};
}
/* El modelo se ajusta al tamaño del tipo de la especie, con los pies en (0,0) */
function modSVG(m,col,t){
 const M=ESC_M[t]||ESC_M.otro,b=modCaja(m.f),k=Math.min(M.w/b.w,M.h/b.h);
 return '<g transform="scale('+k.toFixed(3)+') translate('+modR(-b.x-b.w/2)+' '+modR(-b.y-b.h)+')">'+m.f.map(f=>modForma(f,col)).join('')+'</g>';
}
/* Lo que se pinta en el escenario: el modelo propio si tiene; si no, el preestablecido */
function escFig(s,t,col){const m=modDe(s);return m?modSVG(m,col,t):ESC_M[t].d(col)}

/* ---------- Modelo preestablecido → figuras con puntos ---------- */
function modSimplifica(P,tol){   // Douglas-Peucker
 if(P.length<3)return P;
 const [a,b]=[P[0],P[P.length-1]],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);
 let mx=0,im=0;
 for(let i=1;i<P.length-1;i++){const d=L?Math.abs(dy*(P[i][0]-a[0])-dx*(P[i][1]-a[1]))/L:Math.hypot(P[i][0]-a[0],P[i][1]-a[1]);if(d>mx){mx=d;im=i}}
 return mx>tol?modSimplifica(P.slice(0,im+1),tol).slice(0,-1).concat(modSimplifica(P.slice(im),tol)):[a,b];
}
const modOvalo=(cx,cy,rx,ry,n)=>Array.from({length:n||8},(_,i)=>{const a=i*2*Math.PI/(n||8);return [modR(cx+rx*Math.cos(a)),modR(cy+ry*Math.sin(a)),0]});
/* Recorre un trazo y lo convierte en puntos; marca como esquina los quiebres fuertes */
function modMuestra(path,cerrado){
 const L=path.getTotalLength();if(!L)return null;
 const n=Math.max(8,Math.min(240,Math.ceil(L/1.5))),P=[];
 for(let i=0;i<=n;i++){const q=path.getPointAtLength(L*i/n);P.push([q.x,q.y])}
 let S=modSimplifica(P,1.1);
 const junta=Math.hypot(S[0][0]-S[S.length-1][0],S[0][1]-S[S.length-1][1])<1;
 if(cerrado&&junta)S=S.slice(0,-1);
 const idx=q=>P.indexOf(q);
 return S.map(q=>{
  const i=idx(q),lado=j=>cerrado?P[(j+P.length)%P.length]:P[Math.max(0,Math.min(n,j))],a=lado(i-2),b=lado(i+2);
  const g=Math.abs(Math.atan2(b[1]-q[1],b[0]-q[0])-Math.atan2(q[1]-a[1],q[0]-a[0])),giro=Math.min(g,2*Math.PI-g);
  return [modR(q[0]),modR(q[1]),giro>.7?1:0];
 });
}
function modDeTipo(t){
 if(!ESC_M[t]||t==='otro')return [{p:modOvalo(0,-30,34,28),z:1,c:'foto',k:'none',g:0,o:1}];
 const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg'),F=[];
 svg.setAttribute('viewBox','-100 -200 200 220');svg.style.cssText='position:fixed;left:-999px;top:0;width:200px;height:220px;visibility:hidden';
 svg.innerHTML=ESC_M[t].d('#010203');document.body.appendChild(svg);
 const attr=(e,a,def)=>{for(;e&&e!==svg;e=e.parentNode)if(e.hasAttribute(a))return e.getAttribute(a);return def};
 const tinta=v=>v==='#010203'?'foto':/^#[0-9a-f]{3}$/i.test(v)?'#'+[...v.slice(1)].map(c=>c+c).join(''):v;
 const raiz=svg.getScreenCTM().inverse();
 svg.querySelectorAll('path,circle,ellipse,rect').forEach(e=>{
  const c=tinta(attr(e,'fill','#000000')),k=tinta(attr(e,'stroke','none')),g=k==='none'?0:+attr(e,'stroke-width',1),o=+attr(e,'opacity',1);
  const M=raiz.multiply(e.getScreenCTM()),mover=P=>P.map(([x,y,q])=>[modR(M.a*x+M.c*y+M.e),modR(M.b*x+M.d*y+M.f),q]),v=a=>+e.getAttribute(a)||0;
  const pon=(p,z)=>{if(p&&p.length>1)F.push({p:mover(p),z,c:z?c:'none',k,g,o})};
  if(e.tagName==='circle')pon(modOvalo(v('cx'),v('cy'),v('r'),v('r'),v('r')<6?6:8),1);
  else if(e.tagName==='ellipse')pon(modOvalo(v('cx'),v('cy'),v('rx'),v('ry')),1);
  else if(e.tagName==='rect'){const x=v('x'),y=v('y'),w=v('width'),h=v('height');pon([[x,y,1],[x+w,y,1],[x+w,y+h,1],[x,y+h,1]],1)}
  else e.getAttribute('d').split(/(?=M)/).forEach(d=>{   // cada «M» empieza una figura aparte
   const z=c!=='none'||/z/i.test(d)?1:0,path=document.createElementNS(NS,'path');path.setAttribute('d',d);svg.appendChild(path);
   const p=modMuestra(path,!!z);path.remove();
   if(p)pon(p,p.length>2?z:0);
  });
 });
 svg.remove();
 F.forEach(f=>{if(!f.z&&f.k==='none'){f.k=f.c!=='none'?f.c:'foto';f.g=2}});
 return F;
}

/* ---------- Guardado y sincronización ---------- */
const modGuardaLocal=()=>dbPut('meta',modCopia(MODS),'modelos_'+uid);
async function modCarga(){
 if(modUid===uid)return;
 modUid=uid;MODS=(await dbGet('meta','modelos_'+uid))||[];
}
async function modSync(){
 if(!SB||!uid||!navigator.onLine)return false;
 if(modSync.busy)return modSync.busy;
 return modSync.busy=(async()=>{
  const u=uid;let cambio=false;
  try{
   await modCarga();
   const r=await SB.from('modelos').select('id,datos');
   if(r.error){modSinTabla=/modelos/i.test(r.error.message);return false}
   if(u!==uid)return false;
   modSinTabla=false;
   (r.data||[]).forEach(({id,datos})=>{
    if(!datos||!Array.isArray(datos.f))return;
    const i=MODS.findIndex(m=>m.id===id),o=Object.assign({},datos,{id});delete o.pend;
    if(i<0){MODS.push(o);cambio=true}else if((o.ts||0)>(MODS[i].ts||0)){MODS[i]=o;cambio=true}
   });
   for(const m of MODS.filter(m=>m.pend)){
    const datos=modCopia(m),ts=m.ts;delete datos.pend;
    const x=await SB.from('modelos').upsert({id:m.id,datos,actualizado:new Date().toISOString()});
    if(x.error)break;
    const a=MODS.find(q=>q.id===m.id);if(a&&a.ts===ts)delete a.pend;
   }
   if(u===uid)await modGuardaLocal();
  }catch(e){console.warn('modelos: no se pudo sincronizar',e)}
  return cambio;
 })().finally(()=>{modSync.busy=null});
}
addEventListener('online',()=>{modSync()});
async function modPon(m){   // guarda o actualiza un modelo
 m.ts=Date.now();m.pend=1;
 const i=MODS.findIndex(x=>x.id===m.id);if(i<0)MODS.push(m);else MODS[i]=m;
 await modGuardaLocal();modSync();
}
async function modAsigna(s,id){
 const r=Object.assign({},s.rasgos);
 if((r._mod||'')===(id||''))return;
 if(id)r._mod=id;else delete r._mod;
 s.rasgos=r;await persist(s);
}

/* ---------- Editor de nodos ---------- */
let ED=null;   // {s,t,id,forms,sel,nodo,nuevo,vista,foto,col,hist,sucio}
const edF=()=>ED&&ED.sel!=null?ED.forms[ED.sel]:null;
function edFoto(){const h=ED.hist;h.push(JSON.stringify(ED.forms));if(h.length>60)h.shift();ED.sucio=true}
function edEncuadre(){
 const b=modCaja(ED.forms),lado=Math.max(b.w,b.h,60)*1.35;
 ED.vista={x:b.x+b.w/2-lado/2,y:b.y+b.h/2-lado/2,w:lado};
}
const edUnidad=()=>ED.vista.w/($('modsvg').clientWidth||340);   // cuántas unidades del dibujo mide un píxel
function edPinta(){
 const svg=$('modsvg'),V=ED.vista,u=edUnidad(),f=edF(),col=ED.col;
 svg.setAttribute('viewBox',V.x+' '+V.y+' '+V.w+' '+V.w);
 const ver=ED.foto&&ED.fotoSrc,B=ED.fotoCaja;
 let h=(ver?'<image href="'+esc(ED.fotoSrc)+'" x="'+B.x+'" y="'+B.y+'" width="'+B.w+'" height="'+B.w+'" preserveAspectRatio="xMidYMid meet" style="pointer-events:none"/>':'');
 h+='<g'+(ver?' opacity=".55"':'')+'>'+ED.forms.map((q,i)=>modForma(q,col,' data-i="'+i+'"')
   +(q.z?'':'<path d="'+modPath(q)+'" fill="none" stroke="transparent" stroke-width="'+18*u+'" data-i="'+i+'"/>')).join('')+'</g>';
 if(ED.nuevo){
  const p=ED.nuevo.p;
  h+='<path d="'+modPath(Object.assign({},ED.nuevo,{z:0}))+'" fill="none" stroke="#e8607a" stroke-width="'+2.5*u+'"/>'+p.map(q=>'<circle cx="'+q[0]+'" cy="'+q[1]+'" r="'+5*u+'" fill="#e8607a"/>').join('');
 }else if(f){
  h+='<path d="'+modPath(f)+'" fill="none" stroke="#e8607a" stroke-width="'+1.5*u+'" stroke-dasharray="'+4*u+' '+3*u+'" style="pointer-events:none"/>';
  h+=f.p.map(([x,y,e],n)=>{const r=(n===ED.nodo?8:6)*u,fill=n===ED.nodo?'#e8607a':'#fff',at=' fill="'+fill+'" stroke="#14241c" stroke-width="'+1.5*u+'"';
   return (e?'<rect x="'+(x-r)+'" y="'+(y-r)+'" width="'+2*r+'" height="'+2*r+'"'+at+'/>':'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"'+at+'/>')}).join('');
 }
 svg.innerHTML=h;
 const cerr=f&&f.z;
 $('modfig').hidden=!f||!!ED.nuevo;$('modpt').hidden=!f||ED.nodo==null||!!ED.nuevo;$('modlisto').hidden=!ED.nuevo;
 $('modayuda').textContent=ED.nuevo?'Toca para poner los puntos en orden y luego «Terminar». ('+ED.nuevo.p.length+' puntos)'
  :f?'Arrastra un punto para cambiar la forma, o la figura para moverla.':'Toca una figura para ver sus puntos. Arrastra el fondo para desplazarte.';
 $('modundo').disabled=!ED.hist.length;
 if(f){
  $('modfoto-c').classList.toggle('on',(cerr?f.c:f.k)==='foto');
  const v=cerr?f.c:f.k;$('modcolor').value=/^#[0-9a-f]{6}$/i.test(v)?v:/^#[0-9a-f]{6}$/i.test(col)?col:'#888888';
  $('modbk').value=/^#[0-9a-f]{6}$/i.test(f.k)?f.k:'#222222';$('modbrd').hidden=!cerr;
 }
}
/* Acciones sobre la figura o el punto elegido */
function edAccion(a,val){
 if(a==='zmas'||a==='zmenos'){const V=ED.vista,k=a==='zmas'?.75:1/.75,n=Math.max(25,Math.min(1200,V.w*k));V.x+=(V.w-n)/2;V.y+=(V.w-n)/2;V.w=n;return edPinta()}
 if(a==='undo'){const x=ED.hist.pop();if(!x)return;ED.forms=JSON.parse(x);ED.sel=ED.nodo=ED.nuevo=null;return edPinta()}
 if(a==='nfig'||a==='nlin'){ED.sel=ED.nodo=null;ED.nuevo={p:[],z:a==='nfig'?1:0,c:a==='nfig'?'foto':'none',k:a==='nfig'?'none':'#222222',g:a==='nfig'?0:3,o:1};return edPinta()}
 if(a==='cancelar'){ED.nuevo=null;return edPinta()}
 if(a==='listo'){const n=ED.nuevo;ED.nuevo=null;if(n.p.length>=(n.z?3:2)){edFoto();ED.sel=ED.forms.push(n)-1}return edPinta()}
 if(a==='oval'){edFoto();const V=ED.vista,r=V.w*.12;ED.sel=ED.forms.push({p:modOvalo(V.x+V.w/2,V.y+V.w/2,r,r*.8),z:1,c:'foto',k:'none',g:0,o:1})-1;ED.nodo=null;return edPinta()}
 const f=edF();if(!f)return;
 if(a!=='color'&&a!=='borde'||!ED.pintando)edFoto();
 const F=ED.forms,i=ED.sel,b=modCaja([f]),cx=b.x+b.w/2,cy=b.y+b.h/2,mapa=g=>f.p=f.p.map(([x,y,e])=>{const q=g(x,y);return [modR(q[0]),modR(q[1]),e]});
 if(a==='color'){if(f.z)f.c=val;else f.k=val}
 else if(a==='borde'){f.k=val;f.g=val==='none'?0:f.g||2}
 else if(a==='gmas'||a==='gmenos'){f.g=Math.max(0,Math.min(30,(+f.g||0)+(a==='gmas'?1:-1)));if(f.k==='none'&&f.g)f.k='#222222'}
 else if(a==='crece'||a==='encoge'){const k=a==='crece'?1.12:1/1.12;mapa((x,y)=>[cx+(x-cx)*k,cy+(y-cy)*k])}
 else if(a==='gira')mapa((x,y)=>{const r=Math.PI/12,c=Math.cos(r),s=Math.sin(r);return [cx+(x-cx)*c-(y-cy)*s,cy+(x-cx)*s+(y-cy)*c]});
 else if(a==='espejo')mapa((x,y)=>[2*cx-x,y]);
 else if(a==='sube'||a==='baja'){const j=i+(a==='sube'?1:-1);if(j>=0&&j<F.length){[F[i],F[j]]=[F[j],F[i]];ED.sel=j}}
 else if(a==='dup'){const n=modCopia(f);n.p=n.p.map(([x,y,e])=>[modR(x+8),modR(y+8),e]);F.splice(i+1,0,n);ED.sel=i+1;ED.nodo=null}
 else if(a==='borra'){F.splice(i,1);ED.sel=ED.nodo=null}
 else if(a==='pmas'&&ED.nodo!=null){const n=ED.nodo,p=f.p,j=n+1<p.length?n+1:f.z?0:n-1;if(j>=0){const q=[modR((p[n][0]+p[j][0])/2),modR((p[n][1]+p[j][1])/2),0],en=j===n-1?n:n+1;p.splice(en,0,q);ED.nodo=en}}
 else if(a==='pmenos'&&ED.nodo!=null){if(f.p.length>(f.z?3:2)){f.p.splice(ED.nodo,1);ED.nodo=null}}
 else if(a==='esq'&&ED.nodo!=null)f.p[ED.nodo][2]=f.p[ED.nodo][2]?0:1;
 edPinta();
}
/* Tocar y arrastrar sobre el lienzo */
function edPunto(e){const svg=$('modsvg'),r=svg.getBoundingClientRect(),V=ED.vista;return [V.x+(e.clientX-r.left)*V.w/r.width,V.y+(e.clientY-r.top)*V.w/r.width]}
let edGesto=null;
function edBaja(e){
 if(!ED||edGesto)return;
 const [x,y]=edPunto(e),u=edUnidad();
 if(ED.nuevo){ED.nuevo.p.push([modR(x),modR(y),0]);return edPinta()}
 const f=edF();let nodo=null,mejor=18*u;
 if(f)f.p.forEach(([px,py],n)=>{const d=Math.hypot(px-x,py-y);if(d<mejor){mejor=d;nodo=n}});
 if(nodo!=null){ED.nodo=nodo;edGesto={t:'nodo',x,y,o:f.p[nodo].slice()}}
 else{
  const el=e.target.closest('[data-i]');
  if(el){ED.sel=+el.dataset.i;ED.nodo=null;edGesto={t:'fig',x,y,o:modCopia(edF().p)}}
  else edGesto={t:'vista',cx:e.clientX,cy:e.clientY,o:Object.assign({},ED.vista),quieto:true};
 }
 edGesto.id=e.pointerId;
 try{$('modsvg').setPointerCapture(e.pointerId)}catch(_){}
 edPinta();
}
function edMueve(e){
 const G=edGesto;if(!G||!ED||e.pointerId!==G.id)return;
 if(G.t==='vista'){
  const dx=e.clientX-G.cx,dy=e.clientY-G.cy;if(Math.hypot(dx,dy)>4)G.quieto=false;
  if(!G.quieto){ED.vista.x=G.o.x-dx*edUnidad();ED.vista.y=G.o.y-dy*edUnidad();edPinta()}
  return;
 }
 const [x,y]=edPunto(e),dx=x-G.x,dy=y-G.y;
 if(!G.movio){if(Math.hypot(dx,dy)<4*edUnidad())return;G.movio=true;edFoto()}   // un toque simple no mueve nada
 const f=edF();
 if(G.t==='nodo')f.p[ED.nodo]=[modR(G.o[0]+dx),modR(G.o[1]+dy),G.o[2]];
 else f.p=G.o.map(([px,py,q])=>[modR(px+dx),modR(py+dy),q]);
 edPinta();
}
function edSube(e){
 const G=edGesto;if(!G||e.pointerId!==G.id)return;
 edGesto=null;
 if(G.t==='vista'&&G.quieto&&ED){ED.sel=ED.nodo=null;edPinta()}
}
/* Abrir el editor para una especie (con su modelo, el que se indique o el preestablecido) */
async function modEditar(s,id){
 await modCarga();
 const t=escTipo(s)||'otro',m=id?MODS.find(x=>x.id===id&&!x.del):modDe(s);
 ED={s,t,id:m?m.id:null,forms:m?modCopia(m.f):modDeTipo(t),sel:null,nodo:null,nuevo:null,hist:[],sucio:false,foto:false,fotoSrc:'',col:ESC_GRIS};
 edEncuadre();ED.fotoCaja=Object.assign({},ED.vista);
 $('modh').textContent='✏️ Dibujo de '+nom(s);
 $('modnom').value=m?m.n:nom(s).slice(0,40);
 const usos=m?modUsos(m.id):0;
 $('modusos').textContent=m?(usos>1?'Este modelo lo usan '+usos+' especies: «Guardar» las cambia todas.':''):'';
 $('modcopia').hidden=!m;$('modorig').hidden=!modDe(s);
 $('modver').checked=false;$('modver').disabled=!s.foto;
 $('dlgmod').showModal();edPinta();
 const E=ED;
 if(s.foto){
  try{const c=await escColor(s.foto);if(ED===E){E.col=c;edPinta()}}catch(_){}
  try{const src=await resolveSrc(s.foto);if(ED===E)E.fotoSrc=src}catch(_){}
 }
}
function modCierra(){ED=null;edGesto=null;$('dlgmod').close();escDibuja()}
const modSalir=()=>{if(ED&&ED.sucio&&!confirm('Hay cambios sin guardar. ¿Salir sin guardarlos?'))return;modCierra()};
async function modGuardar(copia){
 if(!ED)return;
 if(ED.nuevo)edAccion('listo');
 if(!ED.forms.length){alert('El dibujo está vacío.');return}
 const E=ED,nuevo=copia||!E.id;
 const m={id:nuevo?crypto.randomUUID():E.id,n:$('modnom').value.trim().slice(0,40)||nom(E.s),f:modCopia(E.forms)};
 await modPon(m);await modAsigna(E.s,m.id);
 modCierra();
}

/* ---------- «Mis modelos» ---------- */
let misPara=null;   // especie a la que se le puede poner un modelo (null = solo ver)
async function misAbrir(s){
 misPara=s||null;await modCarga();misDibuja();$('dlgmis').showModal();
 if(await modSync())misDibuja();else misAviso();
}
function misAviso(){
 $('misaviso').textContent=modSinTabla?'Por ahora quedan solo en este dispositivo: falta ejecutar supabase/modelos.sql en Supabase.':'';
}
function misDibuja(){
 const L=modVivos().sort((a,b)=>b.ts-a.ts);
 $('mish').textContent=misPara?'📁 Elegir modelo para '+nom(misPara):'📁 Mis modelos';
 $('misbody').innerHTML=L.length?L.map(m=>{
  const b=modCaja(m.f),lado=Math.max(b.w,b.h)*1.15,n=modUsos(m.id),col=misPara&&escCol[misPara.foto]||'#6a9c78';
  return '<div class="miscard" data-id="'+esc(m.id)+'"><svg viewBox="'+[b.x+b.w/2-lado/2,b.y+b.h/2-lado/2,lado,lado].map(modR).join(' ')+'" aria-hidden="true">'+m.f.map(f=>modForma(f,col)).join('')+'</svg>'
   +'<b>'+esc(m.n)+'</b><small>'+(n?'En '+n+(n===1?' especie':' especies'):'Sin usar')+'</small><div>'
   +(misPara?'<button type="button" data-a="usar">Usar</button>':'')+'<button type="button" data-a="nombre">Renombrar</button><button type="button" data-a="borrar" aria-label="Borrar '+esc(m.n)+'">🗑</button></div></div>';
 }).join(''):'<p class="empty">Aún no tienes modelos. Toca «✏️ Editar dibujos», elige una especie y guarda su dibujo.</p>';
 misAviso();
}
async function misClic(e){
 const b=e.target.closest('button[data-a]'),c=b&&b.closest('.miscard');if(!c)return;
 const m=MODS.find(x=>x.id===c.dataset.id);if(!m)return;
 if(b.dataset.a==='usar'){
  const s=misPara;
  if(ED&&ED.sucio&&!confirm('Se descartarán los cambios del editor y se usará «'+m.n+'». ¿Seguir?'))return;
  await modAsigna(s,m.id);$('dlgmis').close();
  if($('dlgmod').open)modCierra();else escDibuja();
 }else if(b.dataset.a==='nombre'){
  const n=(prompt('Nombre del modelo:',m.n)||'').trim().slice(0,40);
  if(n){await modPon(Object.assign({},m,{n}));misDibuja()}
 }else{
  const n=modUsos(m.id);
  if(!confirm('¿Borrar «'+m.n+'»?'+(n?' Las '+n+' especies que lo usan vuelven al modelo original.':'')))return;
  await modPon({id:m.id,n:m.n,f:[],del:1});misDibuja();
  if(ED&&ED.id===m.id){ED.id=null;$('modcopia').hidden=true;$('modorig').hidden=true;$('modusos').textContent=''}
  if(!ED)escDibuja();
 }
}

document.addEventListener('DOMContentLoaded',()=>{
 const svg=$('modsvg');
 svg.onpointerdown=edBaja;svg.onpointermove=edMueve;svg.onpointerup=svg.onpointercancel=edSube;
 $('dlgmod').addEventListener('click',e=>{const b=e.target.closest('button[data-ed]');if(b)edAccion(b.dataset.ed)});
 $('modfoto-c').onclick=()=>edAccion('color','foto');
 $('modsinb').onclick=()=>edAccion('borde','none');
 /* el selector de color avisa muchas veces mientras se mueve: solo se guarda un paso de «deshacer» */
 [['modcolor','color'],['modbk','borde']].forEach(([id,a])=>{
  $(id).oninput=e=>{edAccion(a,e.target.value);ED.pintando=true};
  $(id).onchange=()=>{ED.pintando=false};
 });
 $('modver').onchange=e=>{ED.foto=e.target.checked;edPinta()};
 $('modx').onclick=modSalir;
 $('dlgmod').addEventListener('cancel',e=>{e.preventDefault();modSalir()});
 $('modok').onclick=()=>modGuardar(false);
 $('modcopia').onclick=()=>modGuardar(true);
 $('modorig').onclick=async()=>{
  if(!confirm('Esta especie volverá al dibujo original. El modelo sigue en «Mis modelos».'))return;
  await modAsigna(ED.s,'');modCierra();
 };
 $('modmis').onclick=()=>misAbrir(ED.s);
 $('misx').onclick=()=>$('dlgmis').close();
 $('misbody').onclick=misClic;
});
