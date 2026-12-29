/* ============================================================
   escenario.js · Biotaxo dex  (v8.0 · Escenarios, paso 1: Bosque)
   Las especies cuyo campo opcional «Hábitat» es de bosque aparecen dibujadas
   en un bosque SVG, con modelos preestablecidos (sin IA):
     árbol, planta con flor, hongo, mamífero y ave.
   Color: se toma del centro de la foto. Sin foto (o sin modelo) → silueta gris.
   Tocar un dibujo abre la ficha.
   v8.1: máximo 5 especies por página; se pasa con las flechas o deslizando.
   Usa (solo al ejecutarse): data, sel, path, chainFor, render, esc, $, sci, nom,
   resolveSrc, ls, lsSet, clearF, feedOff.
   ============================================================ */
const ESC_BOSQUE=['Bosques','Bosque húmedo tropical','Bosques andinos de montaña','Bosques secos tropicales','Selva'];
const escEnBosque=s=>String((s.rasgos||{}).habitat||'').split(', ').some(h=>ESC_BOSQUE.includes(h));
const ESC_GRIS='#8b9290';
const ESC_POR=5;let escPag=0;   // especies por página y página actual

/* Qué modelo le toca a cada especie (null = todavía no hay modelo) */
function escTipo(s){
 const c=String(s.clase||'').trim().toLowerCase();
 if(s.reino==='Fungi')return 'hongo';
 if(s.reino==='Animalia')return c==='aves'?'ave':c==='mammalia'?'mamifero':null;
 if(s.reino==='Plantae')return /Árbol/.test((s.rasgos||{}).pl_habito||'')?'arbol':'flor';
 return null;
}

/* Modelos: se dibujan con los pies en (0,0). c = color principal */
const ESC_M={
 arbol:{h:190,w:130,d:c=>'<path d="M-11 0L-7 -95H7L11 0Z" fill="#6b4a31"/><g fill="'+c+'"><circle cx="0" cy="-140" r="50"/><circle cx="-36" cy="-112" r="33"/><circle cx="36" cy="-112" r="33"/></g><circle cx="-16" cy="-154" r="18" fill="#fff" opacity=".14"/>'},
 flor:{h:82,w:90,d:c=>'<path d="M0 0V-52" stroke="#3f7d45" stroke-width="5" fill="none"/><path d="M0 -18Q-24 -34 -30 -16Q-14 -6 0 -18M0 -28Q24 -46 30 -26Q14 -16 0 -28" fill="#4f9a55"/><g fill="'+c+'"><circle cx="0" cy="-72" r="11"/><circle cx="15" cy="-61" r="11"/><circle cx="9" cy="-44" r="11"/><circle cx="-9" cy="-44" r="11"/><circle cx="-15" cy="-61" r="11"/></g><circle cx="0" cy="-57" r="9" fill="#f2c94c"/>'},
 hongo:{h:64,w:74,d:c=>'<path d="M-10 0Q-14 -26 -8 -34H8Q14 -26 10 0Z" fill="#eee4d2"/><path d="M-36 -32Q-30 -64 0 -64Q30 -64 36 -32Q0 -24 -36 -32Z" fill="'+c+'"/><g fill="#fff" opacity=".55"><circle cx="-15" cy="-45" r="5"/><circle cx="6" cy="-54" r="4"/><circle cx="19" cy="-42" r="4"/></g>'},
 mamifero:{h:84,w:124,d:c=>'<g fill="'+c+'"><path d="M-44 -48Q-62 -52 -58 -28Q-50 -42 -40 -40Z"/><rect x="-38" y="-30" width="10" height="30" rx="4"/><rect x="-22" y="-30" width="10" height="30" rx="4"/><rect x="12" y="-30" width="10" height="30" rx="4"/><rect x="27" y="-30" width="10" height="30" rx="4"/><ellipse cx="-2" cy="-42" rx="43" ry="23"/><circle cx="40" cy="-60" r="19"/><path d="M27 -72L28 -90L40 -78ZM42 -78L55 -88L55 -68Z"/><ellipse cx="57" cy="-54" rx="9" ry="7"/></g><circle cx="44" cy="-64" r="3" fill="#111"/><circle cx="64" cy="-55" r="2.5" fill="#111"/>'},
 ave:{h:62,w:96,d:c=>'<path d="M-6 -10V0M8 -10V0" stroke="#c98a2b" stroke-width="3"/><g fill="'+c+'"><path d="M-18 -30L-48 -44L-42 -22Z"/><ellipse cx="0" cy="-28" rx="26" ry="19"/><circle cx="20" cy="-45" r="14"/></g><path d="M-14 -34Q8 -42 14 -26Q-2 -10 -14 -34Z" fill="#000" opacity=".2"/><path d="M32 -48L48 -43L32 -39Z" fill="#e8a13a"/><circle cx="24" cy="-48" r="2.5" fill="#111"/>'},
 otro:{h:54,w:70,d:c=>'<ellipse cx="0" cy="-26" rx="32" ry="26" fill="'+c+'"/><text x="0" y="-17" text-anchor="middle" font-size="26" fill="#fff">?</text>'}
};

/* Color dominante del centro de la foto (se recuerda en localStorage) */
let escCol={};try{escCol=JSON.parse(ls('bdx_col')||'{}')}catch(_){}
async function escColor(ref){
 if(escCol[ref])return escCol[ref];
 const src=await resolveSrc(ref),img=new Image();
 if(/^https?:/.test(src))img.crossOrigin='anonymous';
 await new Promise((ok,ko)=>{img.onload=ok;img.onerror=ko;img.src=src});
 const N=40,cv=document.createElement('canvas');cv.width=cv.height=N;
 const g=cv.getContext('2d');
 g.drawImage(img,img.width*.25,img.height*.25,img.width*.5,img.height*.5,0,0,N,N);
 const p=g.getImageData(0,0,N,N).data,B={};
 for(let i=0;i<p.length;i+=4){
  const r=p[i],gg=p[i+1],b=p[i+2],mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),d=mx-mn;
  let h=0;if(d)h=mx===r?((gg-b)/d+6)%6:mx===gg?(b-r)/d+2:(r-gg)/d+4;
  const k=d<30?'n':Math.floor(h*2),w=d<30?.35:d/255+.3;   // los grises pesan menos que los colores vivos
  const x=B[k]||(B[k]=[0,0,0,0]);x[0]+=r*w;x[1]+=gg*w;x[2]+=b*w;x[3]+=w;
 }
 const t=Object.values(B).sort((a,b)=>b[3]-a[3])[0];
 const col='#'+t.slice(0,3).map(v=>Math.round(v/t[3]).toString(16).padStart(2,'0')).join('');
 escCol[ref]=col;lsSet('bdx_col',JSON.stringify(escCol));
 return col;
}

/* Fondo del bosque, ancho W */
function escFondo(W){
 let h='<rect width="'+W+'" height="520" fill="#a9d4e8"/>';
 for(let x=20;x<W+80;x+=90)h+='<path d="M'+(x-70)+' 330L'+x+' '+(150+(x*7)%70)+'L'+(x+70)+' 330Z" fill="#5f8f78"/>';
 for(let x=0;x<W+60;x+=70)h+='<circle cx="'+x+'" cy="'+(318+(x*3)%25)+'" r="55" fill="#3f7356"/>';
 return h+'<rect y="330" width="'+W+'" height="190" fill="#6f9a4c"/><path d="M0 430Q'+W/4+' 405 '+W/2+' 432T'+W+' 420V520H0Z" fill="#587f3b"/>';
}

/* Cada modelo tiene su franja: aves arriba, árboles atrás, mamíferos en medio, flores y hongos delante */
const ESC_F={ave:{y:110},arbol:{y:340},mamifero:{y:400},flor:{y:482}};
const ESC_ORDEN=['ave','arbol','mamifero','otro','flor','hongo'];
function escDibuja(){
 const box=$('escbox'),L=data.filter(escEnBosque);
 const np=Math.max(1,Math.ceil(L.length/ESC_POR));escPag=Math.min(Math.max(0,escPag),np-1);
 $('escnav').hidden=np<2;$('escpn').textContent=(escPag+1)+' / '+np;$('escant').disabled=!escPag;$('escsig').disabled=escPag>=np-1;
 const sinH=data.filter(s=>!String((s.rasgos||{}).habitat||'').trim()).length,otros=data.length-L.length-sinH;
 $('escinfo').textContent=L.length+(L.length===1?' especie':' especies')+' en el bosque'
  +(sinH?' · '+sinH+' sin hábitat marcado':'')+(otros?' · '+otros+' de otros hábitats':'');
 if(!L.length){box.innerHTML='<p class="empty">Tu bosque está vacío. Abre una ficha, toca «Editar» y en «Hábitat» marca algún bosque o Selva.</p>';return}
 const n={};
 const items=L.slice(escPag*ESC_POR,(escPag+1)*ESC_POR).map(s=>{
  const t=escTipo(s)||'otro',fila=t==='hongo'?'flor':t==='otro'?'mamifero':t;   // flores y hongos comparten franja; mamíferos y los demás, otra
  const i=n[fila]=(n[fila]||0);n[fila]++;
  return{s,t,fila,i};
 });
 const W=420;
 items.sort((a,b)=>ESC_ORDEN.indexOf(a.t)-ESC_ORDEN.indexOf(b.t));   // primero se pinta lo de atrás
 let h=escFondo(W),et='';   // los nombres van en una capa aparte, encima de todos los dibujos
 items.forEach(({s,t,fila,i})=>{
  const M=ESC_M[t],F=ESC_F[fila],paso=(W-20)/n[fila],x=fila==='mamifero'&&n[fila]===1&&n.arbol?300:10+paso*(i+.5),   // para no tapar el árbol
   y=F.y+(i%2?(n[fila]>3?34:14):0);
  const k=Math.min(1,(paso+14)/M.w);   // si en una franja hay muchos, se achican un poco
  const nombre=nom(s),corto=nombre.length>15?nombre.slice(0,14)+'…':nombre;
  const col=(t!=='otro'&&escCol[s.foto])||ESC_GRIS;
  h+='<g class="escorg" role="button" tabindex="0" data-id="'+esc(s.id)+'" aria-label="Abrir '+esc(nombre)+'" transform="translate('+Math.round(x)+' '+y+')"><title>'+esc(nombre)+' · '+esc(sci(s))+'</title>'
   +'<rect x="'+(-M.w/2)+'" y="'+(-M.h)+'" width="'+M.w+'" height="'+(M.h+20)+'" fill="transparent"/>'
   +'<g transform="scale('+k.toFixed(2)+')"><g class="escfig">'+M.d(col)+'</g></g></g>';
  et+='<text class="escnom escorg" data-id="'+esc(s.id)+'" x="'+Math.round(x)+'" y="'+(y+17)+'" text-anchor="middle">'+esc(corto)+'</text>';
 });
 box.innerHTML='<svg viewBox="0 0 '+W+' 520" aria-label="Bosque con tus especies">'+h+et+'</svg>';
}

function escPasar(d){escPag+=d;escDibuja()}
async function escAbrir(){
 escPag=0;escDibuja();$('dlgesc').showModal();
 for(const s of data.filter(escEnBosque)){
  if(!s.foto||!escTipo(s))continue;
  try{
   const c=await escColor(s.foto),g=$('escbox').querySelector('g.escorg[data-id="'+CSS.escape(String(s.id))+'"] .escfig');
   if(g)g.innerHTML=ESC_M[escTipo(s)].d(c);
  }catch(_){}   // sin Drive o sin conexión: se queda en gris
 }
}

document.addEventListener('DOMContentLoaded',()=>{
 const d=$('dlgesc');
 $('escb').onclick=escAbrir;
 $('escx').onclick=()=>d.close();
 $('escant').onclick=()=>escPasar(-1);$('escsig').onclick=()=>escPasar(1);
 /* deslizar con el dedo: hacia la izquierda pasa a la siguiente */
 let x0=null,y0=0;
 $('escbox').ontouchstart=e=>{x0=e.touches.length===1?e.touches[0].clientX:null;if(x0!==null)y0=e.touches[0].clientY};
 $('escbox').ontouchend=e=>{if(x0===null)return;const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;x0=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)escPasar(dx<0?1:-1)};
 const abrir=e=>{
  const g=e.target.closest('.escorg');if(!g)return;
  const s=data.find(x=>String(x.id)===g.dataset.id);if(!s)return;
  d.close();feedOff();clearF();sel=s.id;path=chainFor(s);render();scrollTo(0,0);
 };
 $('escbox').onclick=abrir;
 $('escbox').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();abrir(e)}};
});
