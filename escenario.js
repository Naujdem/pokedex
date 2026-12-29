/* ============================================================
   escenario.js · Biotaxo dex  (Escenarios: Bosque)
   Las especies cuyo campo opcional «Hábitat» es de bosque aparecen dibujadas
   en un bosque SVG, con modelos preestablecidos (sin IA):
     árbol, planta con flor, hongo, mamífero y ave.
   Color: se toma del centro de la foto. Sin foto (o sin modelo) → silueta gris.
   Tocar un dibujo abre la ficha.
   v8.1: máximo 5 especies por página; se pasa con las flechas o deslizando.
   v8.2: chips Todos / Plantas / Animales / Hongos y primer miniescenario,
   «Tronco caído» (hongos, líquenes, escarabajos y termitas).
   v8.3: los demás escenarios según el Hábitat (Campo abierto, Agua, Relieve,
   Intervenido, Otros) y el Vivero para las especies sin hábitat.
   v8.4: modelos de reptil (lagarto, serpiente, tortuga), rana, pez, mariposa
   y araña. El pez y la rana van siempre dentro del agua.
   v8.6: editor de nodos y «Mis modelos» (en modelos.js).
   v8.5: miniescenarios «Hojarasca» (hormigas, lombrices, arañas) y «Arbusto»
   (mariposas, abejas, orugas) en el bosque; modelos nuevos de esos animales.
   Usa (solo al ejecutarse): data, sel, path, chainFor, render, esc, $, sci, nom,
   resolveSrc, ls, lsSet, clearF, feedOff.
   ============================================================ */
/* Escenarios: h = valores del campo «Hábitat» que entran en cada uno.
   «otra» recoge lo escrito en «Otra…» y «vivero» las fichas sin hábitat. Una especie con varios hábitats sale en cada uno. */
const ESC_S={
 bosque:{n:'🌲 Bosque',h:['Bosques','Bosque húmedo tropical','Bosques andinos de montaña','Bosques secos tropicales','Selva']},
 campo:{n:'🌾 Campo abierto',h:['Matorrales','Sabana','Desierto']},
 agua:{n:'🦆 Agua',h:['Humedal','Costa']},
 relieve:{n:'⛰️ Relieve',h:['Montaña','Cuevas']},
 intervenido:{n:'🚜 Intervenido',h:['Ciudades','Bordes de caminos','Antrópico / agroecosistemas']},
 otra:{n:'✨ Otros',h:[]},
 vivero:{n:'🪴 Vivero',h:[]}
};
const ESC_CONOCIDOS=Object.values(ESC_S).flatMap(e=>e.h);
const escHab=s=>String((s.rasgos||{}).habitat||'').split(', ').map(x=>x.trim()).filter(Boolean);
function escEn(k,s){
 const h=escHab(s);
 if(k==='vivero')return !h.length;
 if(k==='otra')return h.some(x=>!ESC_CONOCIDOS.includes(x));
 return h.some(x=>ESC_S[k].h.includes(x));
}
let escCual='bosque';
const ESC_GRIS='#8b9290';
const ESC_POR=5;let escPag=0;   // especies por página y página actual
let escEditar=false;   // «Editar dibujos» encendido: tocar un dibujo abre el editor
let escMini='',escRei='',escPagB=0;   // miniescenario abierto ('' = ninguno), filtro de reino, página del bosque al que volver
/* Lo pequeño que se ve en el miniescenario del tronco (no aparece en el bosque grande) */
const escEnTronco=s=>s.reino==='Fungi'||(s.reino==='Animalia'&&/^(coleoptera|isoptera|blattodea)$/i.test(String(s.orden||'').trim()));

/* GBIF suele dejar vacía la clase de los peces: también se reconocen por el orden */
const ESC_PEZ=/^(actinopter(i|ygii)|elasmobranchii|chondrichthyes|osteichthyes|sarcopterygii|dipneusti|holocephali|teleostei|petromyzonti|myxini)$/;
const ESC_PEZ_O=/^(characiformes|siluriformes|gymnotiformes|cypriniformes|cyprinodontiformes|cichliformes|perciformes|salmoniformes|synbranchiformes|osteoglossiformes|acanthuriformes|carangiformes|tetraodontiformes|anguilliformes|clupeiformes|pleuronectiformes|syngnathiformes|beloniformes|mugiliformes|scombriformes|gobiiformes|carcharhiniformes|myliobatiformes|lamniformes)$/;

/* Qué modelo le toca a cada especie (null = todavía no hay modelo) */
function escTipo(s){
 const c=String(s.clase||'').trim().toLowerCase();
 if(s.reino==='Fungi')return c==='lecanoromycetes'?'liquen':'hongo';
 const o=String(s.orden||'').trim().toLowerCase();
 if(s.reino==='Animalia'&&o==='coleoptera')return 'escarabajo';
 if(s.reino==='Animalia'&&(o==='isoptera'||o==='blattodea'))return 'termita';
 if(s.reino==='Animalia'){
  if(c==='aves')return 'ave';
  if(c==='mammalia')return 'mamifero';
  if(o==='lepidoptera')return /oruga|larva|gusano/i.test(nom(s))?'oruga':'mariposa';   // no hay campo de etapa: se mira el nombre
  const fam=String(s.familia||'').trim().toLowerCase();
  if(fam==='formicidae')return 'hormiga';
  if(/^(apidae|halictidae|megachilidae|andrenidae|colletidae|melittidae)$/.test(fam))return 'abeja';
  if(/^annelida$/i.test(String(s.filo||'').trim())||c==='clitellata'||/^(haplotaxida|crassiclitellata|opisthopora)$/.test(o))return 'lombriz';
  if(o==='araneae')return 'arana';
  if(o==='serpentes'||/^(serpentes|ophidia)$/i.test(String((s.rasgos||{}).suborden||'').trim()))return 'serpiente';
  if(o==='testudines'||c==='testudines')return 'tortuga';
  if(c==='amphibia')return o==='caudata'?'lagarto':o==='gymnophiona'?'serpiente':'rana';
  if(/^(reptilia|squamata|crocodylia|sphenodontia)$/.test(c)||/^(squamata|crocodylia)$/.test(o))return escSerp.test(String(s.familia||'').trim())?'serpiente':'lagarto';
  if(ESC_PEZ.test(c)||ESC_PEZ_O.test(o))return 'pez';
  return null;
 }
 if(s.reino==='Plantae')return /Árbol/.test((s.rasgos||{}).pl_habito||'')?'arbol':'flor';
 return null;
}

/* Familias de serpientes (para las fichas que solo dicen Squamata) */
const escSerp=/^(colubridae|dipsadidae|viperidae|elapidae|boidae|pythonidae|typhlopidae|leptotyphlopidae|aniliidae|anomalepididae|tropidophiidae)$/i;

/* Modelos: se dibujan con los pies en (0,0). c = color principal */
const ESC_M={
 arbol:{h:190,w:130,d:c=>'<path d="M-11 0L-7 -95H7L11 0Z" fill="#6b4a31"/><g fill="'+c+'"><circle cx="0" cy="-140" r="50"/><circle cx="-36" cy="-112" r="33"/><circle cx="36" cy="-112" r="33"/></g><circle cx="-16" cy="-154" r="18" fill="#fff" opacity=".14"/>'},
 flor:{h:82,w:90,d:c=>'<path d="M0 0V-52" stroke="#3f7d45" stroke-width="5" fill="none"/><path d="M0 -18Q-24 -34 -30 -16Q-14 -6 0 -18M0 -28Q24 -46 30 -26Q14 -16 0 -28" fill="#4f9a55"/><g fill="'+c+'"><circle cx="0" cy="-72" r="11"/><circle cx="15" cy="-61" r="11"/><circle cx="9" cy="-44" r="11"/><circle cx="-9" cy="-44" r="11"/><circle cx="-15" cy="-61" r="11"/></g><circle cx="0" cy="-57" r="9" fill="#f2c94c"/>'},
 hongo:{h:64,w:74,d:c=>'<path d="M-10 0Q-14 -26 -8 -34H8Q14 -26 10 0Z" fill="#eee4d2"/><path d="M-36 -32Q-30 -64 0 -64Q30 -64 36 -32Q0 -24 -36 -32Z" fill="'+c+'"/><g fill="#fff" opacity=".55"><circle cx="-15" cy="-45" r="5"/><circle cx="6" cy="-54" r="4"/><circle cx="19" cy="-42" r="4"/></g>'},
 mamifero:{h:84,w:124,d:c=>'<g fill="'+c+'"><path d="M-44 -48Q-62 -52 -58 -28Q-50 -42 -40 -40Z"/><rect x="-38" y="-30" width="10" height="30" rx="4"/><rect x="-22" y="-30" width="10" height="30" rx="4"/><rect x="12" y="-30" width="10" height="30" rx="4"/><rect x="27" y="-30" width="10" height="30" rx="4"/><ellipse cx="-2" cy="-42" rx="43" ry="23"/><circle cx="40" cy="-60" r="19"/><path d="M27 -72L28 -90L40 -78ZM42 -78L55 -88L55 -68Z"/><ellipse cx="57" cy="-54" rx="9" ry="7"/></g><circle cx="44" cy="-64" r="3" fill="#111"/><circle cx="64" cy="-55" r="2.5" fill="#111"/>'},
 ave:{h:62,w:96,d:c=>'<path d="M-6 -10V0M8 -10V0" stroke="#c98a2b" stroke-width="3"/><g fill="'+c+'"><path d="M-18 -30L-48 -44L-42 -22Z"/><ellipse cx="0" cy="-28" rx="26" ry="19"/><circle cx="20" cy="-45" r="14"/></g><path d="M-14 -34Q8 -42 14 -26Q-2 -10 -14 -34Z" fill="#000" opacity=".2"/><path d="M32 -48L48 -43L32 -39Z" fill="#e8a13a"/><circle cx="24" cy="-48" r="2.5" fill="#111"/>'},
 liquen:{h:56,w:80,d:c=>'<g fill="'+c+'"><circle cx="-18" cy="-18" r="18"/><circle cx="6" cy="-30" r="22"/><circle cx="22" cy="-14" r="17"/><circle cx="0" cy="-10" r="16"/></g><g fill="#fff" opacity=".35"><circle cx="-18" cy="-20" r="7"/><circle cx="8" cy="-32" r="8"/><circle cx="21" cy="-14" r="5"/></g>'},
 escarabajo:{h:64,w:70,d:c=>'<path d="M-16 -36L-32 -46M-18 -24L-34 -24M-16 -12L-30 0M16 -36L32 -46M18 -24L34 -24M16 -12L30 0M-5 -52L-16 -63M5 -52L16 -63" stroke="#1b1b1b" stroke-width="3" fill="none"/><ellipse cx="0" cy="-22" rx="20" ry="24" fill="'+c+'"/><circle cx="0" cy="-48" r="9" fill="#222"/><path d="M0 -42V2" stroke="#000" opacity=".4" stroke-width="2"/><ellipse cx="-9" cy="-30" rx="4" ry="9" fill="#fff" opacity=".25"/>'},
 termita:{h:44,w:82,d:c=>'<path d="M-6 -10L-16 0M2 -10V0M10 -10L20 0M28 -26L38 -40M24 -28L24 -42" stroke="#3b2a1c" stroke-width="3" fill="none"/><g fill="'+c+'"><ellipse cx="-20" cy="-18" rx="18" ry="13"/><ellipse cx="4" cy="-17" rx="10" ry="9"/><circle cx="22" cy="-20" r="11"/></g><circle cx="26" cy="-23" r="2.5" fill="#111"/>'},
 lagarto:{h:50,w:128,d:c=>'<g stroke="'+c+'" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M-12 -16L-22 -4L-30 -3M-16 -24L-28 -28L-32 -38M22 -16L32 -4L40 -3M18 -24L28 -32L26 -41"/></g><path d="M-62 -2Q-44 -4 -26 -18Q-8 -36 26 -30Q34 -44 50 -40Q66 -34 62 -24Q52 -14 34 -16Q8 -4 -18 -10Q-38 2 -62 -2Z" fill="'+c+'"/><g fill="#000" opacity=".2"><circle cx="-8" cy="-21" r="3.5"/><circle cx="6" cy="-24" r="3.5"/><circle cx="20" cy="-22" r="3"/></g><circle cx="49" cy="-31" r="3" fill="#111"/>'},
 serpiente:{h:66,w:118,d:c=>'<path d="M-56 -6Q-40 -24 -22 -8T14 -8Q34 -12 30 -30Q27 -44 40 -46" stroke="'+c+'" stroke-width="13" stroke-linecap="round" fill="none"/><ellipse cx="44" cy="-47" rx="13" ry="10" fill="'+c+'"/><path d="M-46 -12L-40 -16M-24 -9L-18 -5M2 -6L9 -11M29 -24L33 -31" stroke="#000" opacity=".25" stroke-width="6"/><path d="M56 -46L64 -46L68 -50M64 -46L68 -42" stroke="#c0392b" stroke-width="2" fill="none"/><circle cx="47" cy="-50" r="2.5" fill="#111"/>'},
 tortuga:{h:58,w:106,d:c=>'<g fill="#7d8f55"><rect x="-32" y="-18" width="14" height="18" rx="6"/><rect x="14" y="-18" width="14" height="18" rx="6"/><path d="M-38 -18L-52 -12L-38 -12Z"/><path d="M28 -26Q34 -48 46 -44Q56 -38 50 -28Q42 -20 28 -18Z"/></g><path d="M-40 -16Q-36 -56 -2 -56Q32 -56 36 -16Z" fill="'+c+'"/><path d="M-40 -16H36M-18 -18L-12 -38H8L16 -18M-12 -38L-22 -48M8 -38L18 -48M-2 -38V-55" stroke="#000" opacity=".3" stroke-width="2.5" fill="none"/><circle cx="45" cy="-37" r="2.5" fill="#111"/>'},
 rana:{h:62,w:92,agua:1,d:c=>'<g fill="'+c+'"><path d="M-22 -26Q-46 -30 -40 -8L-20 -2L-12 -14ZM22 -26Q46 -30 40 -8L20 -2L12 -14Z"/><ellipse cx="0" cy="-26" rx="28" ry="22"/><circle cx="-15" cy="-47" r="11"/><circle cx="15" cy="-47" r="11"/></g><ellipse cx="0" cy="-17" rx="17" ry="11" fill="#fff" opacity=".3"/><g fill="#fff"><circle cx="-15" cy="-49" r="6"/><circle cx="15" cy="-49" r="6"/></g><g fill="#111"><circle cx="-15" cy="-49" r="3"/><circle cx="15" cy="-49" r="3"/></g><path d="M-12 -30Q0 -22 12 -30" stroke="#111" stroke-width="2" fill="none"/>',
  velo:'<path d="M-44 -15Q-33 -21 -22 -15T0 -15T22 -15T44 -15V3Q0 14 -44 3Z" fill="#4a93b8" opacity=".75"/><path d="M-44 -15Q-33 -21 -22 -15T0 -15T22 -15T44 -15" stroke="#d5eef5" stroke-width="2.5" fill="none"/>'},
 pez:{h:56,w:100,agua:1,d:c=>'<g fill="'+c+'"><path d="M-26 -26L-50 -46L-46 -26L-50 -6Z"/><path d="M-10 -42Q4 -60 20 -42ZM-4 -10Q4 4 14 -10Z"/><ellipse cx="6" cy="-26" rx="36" ry="20"/></g><path d="M20 -42Q10 -26 20 -10M-10 -32q7 6 0 12M2 -36q7 6 0 12" stroke="#000" opacity=".25" stroke-width="2.5" fill="none"/><circle cx="28" cy="-31" r="5" fill="#fff"/><circle cx="29" cy="-31" r="2.8" fill="#111"/>',
  velo:'<g fill="none" stroke="#d5eef5" stroke-width="2"><circle cx="48" cy="-38" r="3"/><circle cx="43" cy="-50" r="4"/></g><rect x="-52" y="-48" width="102" height="52" rx="24" fill="#4a93b8" opacity=".18"/>'},
 mariposa:{h:76,w:92,d:c=>'<g fill="'+c+'" stroke="#222" stroke-width="2.5"><path d="M0 -40Q-18 -78 -42 -68Q-46 -40 0 -36ZM0 -40Q18 -78 42 -68Q46 -40 0 -36ZM0 -36Q-38 -34 -32 -12Q-18 0 0 -32ZM0 -36Q38 -34 32 -12Q18 0 0 -32Z"/></g><g fill="#fff" opacity=".6"><circle cx="-28" cy="-58" r="5"/><circle cx="28" cy="-58" r="5"/><circle cx="-20" cy="-19" r="3.5"/><circle cx="20" cy="-19" r="3.5"/></g><ellipse cx="0" cy="-32" rx="4.5" ry="20" fill="#222"/><path d="M-2 -51L-12 -68M2 -51L12 -68" stroke="#222" stroke-width="2" fill="none"/><g fill="#222"><circle cx="-12" cy="-69" r="3"/><circle cx="12" cy="-69" r="3"/></g>'},
 arana:{h:58,w:92,d:c=>'<path d="M-8 -30L-30 -52L-44 -34M-10 -26L-36 -36L-46 -14M-10 -20L-34 -20L-42 0M-8 -16L-22 -6L-24 2M8 -30L30 -52L44 -34M10 -26L36 -36L46 -14M10 -20L34 -20L42 0M8 -16L22 -6L24 2" stroke="#2b2320" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" fill="none"/><g fill="'+c+'" stroke="#2b2320" stroke-width="2"><ellipse cx="0" cy="-34" rx="17" ry="19"/><circle cx="0" cy="-13" r="11"/></g><g fill="#fff"><circle cx="-4" cy="-12" r="3"/><circle cx="4" cy="-12" r="3"/></g><g fill="#111"><circle cx="-4" cy="-11" r="1.6"/><circle cx="4" cy="-11" r="1.6"/></g>'},
 hormiga:{h:46,w:92,d:c=>'<path d="M-4 -16L-18 -4L-24 0M2 -14L0 0L-6 0M8 -16L20 -4L26 0M22 -30L30 -44L40 -42M18 -31L20 -45L28 -48" stroke="#241a14" stroke-width="3" fill="none" stroke-linejoin="round"/><g fill="'+c+'" stroke="#241a14" stroke-width="1.5"><ellipse cx="-24" cy="-19" rx="18" ry="13"/><circle cx="-4" cy="-19" r="5"/><ellipse cx="8" cy="-20" rx="10" ry="8"/><circle cx="24" cy="-25" r="11"/></g><circle cx="28" cy="-28" r="2.8" fill="#111"/><path d="M33 -19L40 -15M32 -17L36 -11" stroke="#241a14" stroke-width="2.5" fill="none"/>'},
 lombriz:{h:44,w:112,d:c=>'<path d="M-50 -10Q-32 -34 -12 -18T24 -14Q38 -18 44 -30" stroke="'+c+'" stroke-width="12" stroke-linecap="round" fill="none"/><path d="M-36 -28L-33 -15M-22 -29L-25 -16M-6 -22L-12 -11M10 -19L8 -7M22 -20L25 -8" stroke="#000" opacity=".2" stroke-width="2"/><path d="M27 -15Q33 -16 37 -20" stroke="#fff" opacity=".35" stroke-width="12" fill="none"/><circle cx="46" cy="-32" r="2.2" fill="#111"/>'},
 abeja:{h:62,w:84,d:c=>'<g fill="#eaf6fb" stroke="#7d99a6" stroke-width="1.5" opacity=".9"><ellipse cx="-10" cy="-48" rx="12" ry="17" transform="rotate(-30 -10 -48)"/><ellipse cx="10" cy="-49" rx="11" ry="16" transform="rotate(20 10 -49)"/></g><ellipse cx="-8" cy="-24" rx="27" ry="19" fill="'+c+'" stroke="#1d1b18" stroke-width="2"/><path d="M-20 -41Q-25 -24 -20 -7M-6 -43Q-11 -24 -6 -5M8 -40Q4 -24 8 -8" stroke="#1d1b18" stroke-width="6" fill="none"/><path d="M-35 -24L-43 -22" stroke="#1d1b18" stroke-width="3"/><circle cx="24" cy="-28" r="13" fill="#2b2320"/><circle cx="28" cy="-30" r="3" fill="#fff"/><path d="M26 -40L30 -52M32 -37L41 -46M-12 -6L-16 2M4 -6L8 2" stroke="#1d1b18" stroke-width="2.5" fill="none"/>'},
 oruga:{h:50,w:104,d:c=>'<path d="M-36 -6V2M-20 -6V2M-4 -6V2M12 -6V2M28 -8V2" stroke="#2b2320" stroke-width="4"/><g fill="'+c+'" stroke="#2b2320" stroke-width="1.5"><circle cx="-36" cy="-16" r="12"/><circle cx="-20" cy="-19" r="13"/><circle cx="-4" cy="-17" r="13"/><circle cx="12" cy="-19" r="13"/><circle cx="31" cy="-24" r="16"/></g><g fill="#f2c94c"><circle cx="-36" cy="-18" r="3"/><circle cx="-20" cy="-22" r="3"/><circle cx="-4" cy="-20" r="3"/><circle cx="12" cy="-22" r="3"/></g><path d="M28 -39L23 -49M38 -38L44 -48" stroke="#2b2320" stroke-width="2.5"/><g fill="#111"><circle cx="30" cy="-27" r="2.8"/><circle cx="40" cy="-26" r="2.8"/></g><path d="M31 -18Q36 -15 40 -18" stroke="#111" stroke-width="1.8" fill="none"/>'},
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

/* Fondos de los demás escenarios (todos de 420 × 520, con el suelo desde y≈330) */
const escCielo=c=>'<rect width="420" height="520" fill="'+c+'"/>';
const escSuelo=(c1,c2)=>'<rect y="330" width="420" height="190" fill="'+c1+'"/><path d="M0 430Q105 405 210 432T420 420V520H0Z" fill="'+c2+'"/>';
const escRep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const ESC_FONDO={
 bosque:()=>escFondo(420),
 campo:()=>escCielo('#bfe0ee')+'<circle cx="350" cy="80" r="34" fill="#f6d365"/><path d="M0 330Q110 270 230 318T420 300V340H0Z" fill="#b9a86a"/>'+escSuelo('#cdb45f','#b29a49')
  +escRep(16,i=>'<path d="M'+((i*67)%420)+' '+(352+(i*31)%150)+'l-7 -16M'+((i*67)%420)+' '+(352+(i*31)%150)+'v-20M'+((i*67)%420)+' '+(352+(i*31)%150)+'l7 -16" stroke="#8d7a35" stroke-width="2.5" fill="none"/>'),
 agua:()=>escCielo('#b5ddea')+'<path d="M0 270Q100 240 210 262T420 250V330H0Z" fill="#7fa98c"/><rect y="300" width="420" height="220" fill="#4a93b8"/>'
  +escRep(14,i=>'<path d="M'+((i*97)%400)+' '+(312+(i*41)%195)+'q12 -7 24 0t24 0" stroke="#bfe3ee" stroke-width="2.5" fill="none" opacity=".7"/>')
  +'<path d="M0 360Q120 335 250 372T420 360V425Q300 448 190 420T0 432Z" fill="#8d9a55"/>'
  +escRep(9,i=>{const x=i<5?10+i*9:366+(i-5)*13;return '<path d="M'+x+' 440V'+(352+(i*17)%40)+'" stroke="#5e7a35" stroke-width="3"/><rect x="'+(x-3)+'" y="'+(348+(i*17)%40)+'" width="6" height="18" rx="3" fill="#7a5235"/>'}),
 relieve:()=>escCielo('#a9c9e6')+'<path d="M-40 340L90 100L220 340Z" fill="#6d7686"/><path d="M130 340L290 60L460 340Z" fill="#7f8899"/><path d="M90 100L66 144L90 134L114 146ZM290 60L261 111L290 98L320 113Z" fill="#eef4f8"/>'
  +escSuelo('#8f8a6e','#76725a')+'<path d="M6 392Q8 318 62 316T118 392Z" fill="#6b6557"/><path d="M34 392Q36 348 62 348T90 392Z" fill="#1d1b18"/>'
  +escRep(8,i=>'<ellipse cx="'+((i*113)%400+10)+'" cy="'+(415+(i*43)%90)+'" rx="'+(10+(i*7)%12)+'" ry="7" fill="#a7a491"/>'),
 intervenido:()=>escCielo('#c3dcea')+escRep(6,i=>{const x=i*72,h=80+(i*47)%90;return '<rect x="'+x+'" y="'+(330-h)+'" width="58" height="'+h+'" fill="#8d97a3"/>'+escRep(6,j=>'<rect x="'+(x+10+(j%2)*26)+'" y="'+(340-h+Math.floor(j/2)*24)+'" width="12" height="13" fill="#f3dd8e"/>')})
  +escSuelo('#7f9a55','#69823f')+'<path d="M160 330H200L330 520H170Z" fill="#b08d62"/>'+escRep(7,i=>'<path d="M'+(8+i*20)+' 372v-30" stroke="#7a5235" stroke-width="5"/>')+'<path d="M4 350H134M4 362H134" stroke="#7a5235" stroke-width="3"/>',
 otra:()=>escCielo('#cbd9ee')+'<circle cx="70" cy="80" r="30" fill="#fdf3c4"/><path d="M0 320Q140 260 270 318T420 290V340H0Z" fill="#8fae9c"/>'+escSuelo('#86a867','#6f9152'),
 vivero:()=>escCielo('#d9ece8')+escRep(7,i=>'<path d="M'+i*70+' 0V330" stroke="#8fb3ab" stroke-width="5"/>')+'<path d="M0 110H420M0 220H420" stroke="#8fb3ab" stroke-width="5"/>'
  +'<rect y="330" width="420" height="190" fill="#b98d62"/>'+escRep(6,i=>'<path d="M0 '+(360+i*30)+'H420" stroke="#9c734c" stroke-width="3"/>')
};

/* Fondo del bosque, ancho W */
function escFondo(W){
 let h='<rect width="'+W+'" height="520" fill="#a9d4e8"/>';
 for(let x=20;x<W+80;x+=90)h+='<path d="M'+(x-70)+' 330L'+x+' '+(150+(x*7)%70)+'L'+(x+70)+' 330Z" fill="#5f8f78"/>';
 for(let x=0;x<W+60;x+=70)h+='<circle cx="'+x+'" cy="'+(318+(x*3)%25)+'" r="55" fill="#3f7356"/>';
 return h+'<rect y="330" width="'+W+'" height="190" fill="#6f9a4c"/><path d="M0 430Q'+W/4+' 405 '+W/2+' 432T'+W+' 420V520H0Z" fill="#587f3b"/>';
}

/* Tronco caído: la puerta al miniescenario (en el bosque) */
const escPuerta=n=>'<g class="escpuerta" data-m="tronco" role="button" tabindex="0" aria-label="Entrar al tronco caído: '+n+(n===1?' especie':' especies')+'" transform="translate(326 490)">'
 +'<rect x="-84" y="-52" width="170" height="80" fill="transparent"/><rect x="-78" y="-40" width="148" height="44" rx="10" fill="#7a5235"/>'
 +'<path d="M-64 -27H30M-48 -14H48M-66 -5H-10" stroke="#5a3a24" stroke-width="3"/><ellipse cx="70" cy="-18" rx="13" ry="22" fill="#c89b6d"/><ellipse cx="70" cy="-18" rx="6" ry="11" fill="none" stroke="#8a6444" stroke-width="3"/>'
 +'<path d="M-72 -40Q-50 -52 -30 -40Q-12 -49 6 -40Z" fill="#5f9a46"/><text class="escnom" x="0" y="21" text-anchor="middle">🔍 Tronco caído · '+n+'</text></g>';

/* Primer plano del tronco */
function escFondoTronco(){
 let h='<rect width="420" height="520" fill="#33503c"/>';
 for(let i=0;i<14;i++)h+='<circle cx="'+(i*67)%430+'" cy="'+(20+(i*53)%170)+'" r="'+(26+(i*11)%30)+'" fill="#4c7452" opacity=".55"/>';
 h+='<rect y="400" width="420" height="120" fill="#5d4330"/>';
 for(let i=0;i<22;i++)h+='<ellipse cx="'+(i*59)%420+'" cy="'+(425+(i*37)%85)+'" rx="17" ry="7" fill="'+(i%2?'#8a6a35':'#6f7f38')+'" transform="rotate('+(i*47)%180+' '+(i*59)%420+' '+(425+(i*37)%85)+')"/>';
 return h+'<rect x="-30" y="200" width="480" height="230" rx="55" fill="#7a5235"/>'
  +'<path d="M20 245H190M230 262H400M5 320H120M300 335H415M60 395H260" stroke="#5a3a24" stroke-width="6" stroke-linecap="round" fill="none"/>'
  +'<path d="M-30 222Q30 186 90 212Q140 188 200 210Q150 222 100 220Q40 236 -30 240Z" fill="#5f9a46"/>';
}
/* Puerta a la hojarasca: un montón de hojas */
const escPuertaSuelo=n=>'<g class="escpuerta" data-m="suelo" role="button" tabindex="0" aria-label="Mirar la hojarasca: '+n+(n===1?' especie':' especies')+'" transform="translate(62 490)">'
 +'<rect x="-58" y="-48" width="116" height="76" fill="transparent"/>'+escHojas(16,i=>[-40+(i*29)%82,-4-(i*13)%26],13)
 +'<text class="escnom" x="0" y="21" text-anchor="middle">🔍 Hojarasca · '+n+'</text></g>';
/* Puerta al arbusto */
const escPuertaArbusto=n=>'<g class="escpuerta" data-m="arbusto" role="button" tabindex="0" aria-label="Mirar el arbusto: '+n+(n===1?' especie':' especies')+'" transform="translate(184 490)">'
 +'<rect x="-56" y="-66" width="112" height="94" fill="transparent"/><g fill="#2f6b3c"><circle cx="-26" cy="-18" r="24"/><circle cx="2" cy="-34" r="30"/><circle cx="30" cy="-17" r="23"/></g>'
 +'<g fill="#4c9150"><circle cx="-18" cy="-28" r="12"/><circle cx="14" cy="-42" r="13"/><circle cx="28" cy="-20" r="10"/></g><g fill="#e8607a"><circle cx="-30" cy="-22" r="4"/><circle cx="4" cy="-48" r="4"/><circle cx="24" cy="-10" r="4"/></g>'
 +'<text class="escnom" x="0" y="21" text-anchor="middle">🔍 Arbusto · '+n+'</text></g>';

/* Primer plano de la hojarasca (suelo del bosque visto de cerca) */
function escHojas(n,pos,r){
 const C=['#a9772f','#8a5a2b','#b4913c','#6f7f38'];
 let h='';
 for(let i=0;i<n;i++){const [x,y]=pos(i),g=(i*53)%180;
  h+='<g transform="translate('+x+' '+y+') rotate('+g+')"><path d="M-'+r+' 0Q0 -'+r*.8+' '+r+' 0Q0 '+r*.8+' -'+r+' 0Z" fill="'+C[i%4]+'"/><path d="M-'+r+' 0H'+r+'" stroke="#5a3a24" stroke-width="1.2" opacity=".6"/></g>';}
 return h;
}
const escFondoSuelo=()=>'<rect width="420" height="520" fill="#4a3524"/>'+escHojas(70,i=>[(i*97)%430,(i*61)%530],26)
 +'<rect width="420" height="520" fill="#2a1c10" opacity=".35"/><path d="M-10 130Q120 100 230 140T430 118M60 520Q110 470 190 488" stroke="#6b4a31" stroke-width="9" stroke-linecap="round" fill="none"/>';
/* Primer plano del arbusto: hojas, ramas y flores */
const escFondoArbusto=()=>'<rect width="420" height="520" fill="#a9d4e8"/>'+escRep(5,i=>'<circle cx="'+i*105+'" cy="'+(150+(i%2)*40)+'" r="120" fill="#35673f"/>')
 +'<rect y="180" width="420" height="340" fill="#35673f"/><path d="M210 520Q200 380 90 250M210 520Q230 370 340 230M206 420Q130 420 60 440M214 390Q290 420 370 440" stroke="#6b4a31" stroke-width="8" stroke-linecap="round" fill="none"/>'
 +escHojas(46,i=>[(i*89)%420,110+(i*47)%400],22)
   .replace(/#a9772f/g,'#4c9150').replace(/#8a5a2b/g,'#2f6b3c').replace(/#b4913c/g,'#66a85a').replace(/#6f7f38/g,'#3f7d45').replace(/#5a3a24/g,'#255233')
 +escRep(7,i=>{const x=(i*131+30)%400,y=130+(i*97)%370;return '<g fill="#e8607a"><circle cx="'+x+'" cy="'+(y-8)+'" r="7"/><circle cx="'+(x+8)+'" cy="'+y+'" r="7"/><circle cx="'+x+'" cy="'+(y+8)+'" r="7"/><circle cx="'+(x-8)+'" cy="'+y+'" r="7"/></g><circle cx="'+x+'" cy="'+y+'" r="5" fill="#f2c94c"/>'});

/* Los miniescenarios del bosque: qué especies entran, fondo, 5 puestos fijos y puerta */
const ESC_MI={
 suelo:{n:'🍂 Hojarasca',en:'en la hojarasca',va:s=>/^(hormiga|lombriz|arana)$/.test(escTipo(s)),fondo:escFondoSuelo,pt:[[105,235],[310,235],[210,340],[105,450],[310,450]],puerta:escPuertaSuelo},
 arbusto:{n:'🌿 Arbusto',en:'en el arbusto',va:s=>/^(mariposa|abeja|oruga)$/.test(escTipo(s)),fondo:escFondoArbusto,pt:[[105,190],[315,190],[210,300],[105,430],[315,430]],puerta:escPuertaArbusto},
 tronco:{n:'🪵 Tronco caído',en:'en el tronco',va:escEnTronco,fondo:escFondoTronco,pt:[[90,212],[300,212],[195,305],[88,392],[318,392]],puerta:escPuerta}
};

/* En el bosque cada modelo tiene su franja: aves arriba, árboles atrás, mariposas volando, mamíferos en medio, flores y animales pequeños delante */
const escCharco='<ellipse cx="0" cy="-3" rx="56" ry="17" fill="#4a93b8" stroke="#8d7a55" stroke-width="4"/><path d="M-40 -6q10 -6 20 0M14 6q10 -6 20 0" stroke="#bfe3ee" stroke-width="2" fill="none"/>';
const ESC_F={ave:{y:110},mariposa:{y:235},abeja:{y:260},agua:{y:496},arbol:{y:340},mamifero:{y:388},flor:{y:482}};
const ESC_ORDEN=['ave','arbol','mamifero','otro','mariposa','abeja','rana','pez','flor','serpiente','lagarto','tortuga','arana','oruga','hormiga','lombriz','hongo','liquen','escarabajo','termita'];
const escDeRei=s=>!escRei||s.reino===escRei;
function escLista(){return data.filter(s=>escEn(escCual,s)&&escDeRei(s))}
/* Lista desplegable con cuántas especies hay en cada escenario («Otros» solo aparece si tiene algo) */
function escMenu(){
 const sel=$('escsel');
 sel.innerHTML=Object.keys(ESC_S).map(k=>{const n=data.filter(s=>escEn(k,s)&&escDeRei(s)).length;
  return k==='otra'&&!n&&escCual!==k?'':'<option value="'+k+'">'+ESC_S[k].n+' ('+n+')</option>'}).join('');
 sel.value=escCual;sel.hidden=!!escMini;
}
function escDibuja(){
 const box=$('escbox'),T=escLista(),bq=escCual==='bosque',MI=escMini?ESC_MI[escMini]:null;
 const L=MI?T.filter(MI.va):bq?T.filter(s=>!Object.values(ESC_MI).some(m=>m.va(s))):T;   // los miniescenarios solo existen en el bosque
 const np=Math.max(1,Math.ceil(L.length/ESC_POR));escPag=Math.min(Math.max(0,escPag),np-1);
 $('escnav').hidden=np<2;$('escpn').textContent=(escPag+1)+' / '+np;$('escant').disabled=!escPag;$('escsig').disabled=escPag>=np-1;
 $('esch').textContent=MI?MI.n:ESC_S[escCual].n;escMenu();$('escvolver').hidden=!escMini;
 document.querySelectorAll('#escchips button').forEach(b=>{const on=b.dataset.r===escRei;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false')});
 $('escinfo').textContent=MI?L.length+(L.length===1?' especie ':' especies ')+MI.en
  :T.length+(T.length===1?' especie':' especies')+(escCual==='vivero'?' sin hábitat marcado':'');
 if(!T.length&&!escRei){box.innerHTML='<p class="empty">'+(escCual==='vivero'?'El vivero está vacío: todas tus fichas tienen hábitat.':'Aún no hay especies aquí. Abre una ficha, toca «Editar» y marca en «Hábitat»: '+ESC_S[escCual].h.join(', ')+'.')+'</p>';return}
 const n={};
 const items=L.slice(escPag*ESC_POR,(escPag+1)*ESC_POR).map((s,j)=>{
  const t=escTipo(s)||'otro';   // hongos y animales pequeños van delante, con las flores
  const fila=t==='otro'?'mamifero':ESC_M[t].agua&&escCual==='agua'?'agua':ESC_F[t]?t:'flor';
  const i=n[fila]=(n[fila]||0);n[fila]++;
  return{s,t,fila,i,j};
 });
 if(!escMini)items.sort((a,b)=>ESC_ORDEN.indexOf(a.t)-ESC_ORDEN.indexOf(b.t));   // primero se pinta lo de atrás
 let h=MI?MI.fondo():ESC_FONDO[escCual](),et='';   // los nombres van en una capa aparte, encima de todos los dibujos
 if(!MI&&bq)Object.values(ESC_MI).forEach(m=>h+=m.puerta(T.filter(m.va).length));
 items.forEach(({s,t,fila,i,j})=>{
  const M=ESC_M[t];let x,y,k;
  if(MI){[x,y]=MI.pt[j];k=1.45}
  else{
   const paso=400/n[fila];
   const dos=fila==='flor'&&n[fila]>2;   // delante, si hay varios, van en dos alturas y así no se achican tanto
   x=fila==='mamifero'&&n[fila]===1&&n.arbol?300:10+paso*(i+.5);   // para no tapar el árbol
   y=ESC_F[fila].y+(i%2?(fila==='flor'?-(dos?(bq?48:62):0):n[fila]>3?34:14):0);
   if(bq){if(fila==='flor')y-=54;if(fila==='mamifero')y-=43}   // abajo quedan las puertas de los miniescenarios
   if(escCual==='agua'){if(fila==='flor')y-=70;if(fila==='agua')y=ESC_F.agua.y-(i%2?18:0)}   // plantas en la orilla; peces y ranas en el agua
   k=Math.min(1,((dos?2:1)*paso+14)/M.w);   // si en una franja hay muchos, se achican un poco
   x=Math.max(x,M.w*k/2+4);
  }
  const nombre=nom(s),corto=nombre.length>15?nombre.slice(0,14)+'…':nombre;
  const col=((t!=='otro'||modDe(s))&&escCol[s.foto])||ESC_GRIS;
  h+='<g class="escorg" role="button" tabindex="0" data-id="'+esc(s.id)+'" aria-label="Abrir '+esc(nombre)+'" transform="translate('+Math.round(x)+' '+y+')"><title>'+esc(nombre)+' · '+esc(sci(s))+'</title>'
   +'<g transform="scale('+k.toFixed(2)+')">'+(M.agua&&(escMini||escCual!=='agua')?escCharco:'')+'<rect x="'+(-M.w/2)+'" y="'+(-M.h)+'" width="'+M.w+'" height="'+(M.h+4)+'" fill="transparent"/><g class="escfig">'+escFig(s,t,col)+'</g>'+(M.velo||'')+'</g></g>';
  et+='<text class="escnom escorg" data-id="'+esc(s.id)+'" x="'+Math.round(x)+'" y="'+(y+17)+'" text-anchor="middle">'+esc(corto)+'</text>';
 });
 if(!L.length&&MI)et+='<text class="escnom" x="210" y="120" text-anchor="middle">Aún no hay especies '+MI.en+'</text>';
 box.innerHTML='<svg viewBox="0 0 420 520" aria-label="'+(MI?MI.n:ESC_S[escCual].n)+' con tus especies">'+h+et+'</svg>';
 escPinta(items);
}
/* Pone el color de la foto a los dibujos que se están viendo */
async function escPinta(items){
 for(const {s,t} of items){
  if(!s.foto||t==='otro'&&!modDe(s))continue;
  try{
   const c=await escColor(s.foto),g=$('escbox').querySelector('g.escorg[data-id="'+CSS.escape(String(s.id))+'"] .escfig');
   if(g)g.innerHTML=escFig(s,t,c);
  }catch(_){}   // sin Drive o sin conexión: se queda en gris
 }
}
function escEntrar(m){escPagB=escPag;escPag=0;escMini=m;escDibuja()}
function escSalir(){escMini='';escPag=escPagB;escDibuja()}
function escPasar(d){escPag+=d;escDibuja()}
function escModoEditar(on){
 escEditar=on;
 const b=$('escedit');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');
 $('escpie').textContent=on?'Toca un dibujo para editarlo.':'Toca un dibujo para abrir su ficha. Gris: sin foto o sin modelo todavía.';
}
async function escAbrir(){
 await modCarga();escModoEditar(false);
 escPag=0;escMini='';escRei='';
 const g=ls('bdx_esc'),hay=k=>data.some(s=>escEn(k,s));   // el último que viste; si está vacío, el primero con especies
 escCual=ESC_S[g]&&hay(g)?g:Object.keys(ESC_S).find(hay)||'bosque';
 escDibuja();$('dlgesc').showModal();
 modSync().then(c=>{if(c&&$('dlgesc').open)escDibuja()});
}

document.addEventListener('DOMContentLoaded',()=>{
 const d=$('dlgesc');
 $('escb').onclick=escAbrir;
 $('escx').onclick=()=>d.close();
 $('escvolver').onclick=escSalir;
 $('escedit').onclick=()=>escModoEditar(!escEditar);
 $('escmis').onclick=()=>misAbrir();
 $('escsel').onchange=e=>{escCual=e.target.value;escPag=escPagB=0;lsSet('bdx_esc',escCual);escDibuja()};
 $('escchips').onclick=e=>{const b=e.target.closest('button[data-r]');if(!b)return;escRei=b.dataset.r;escPag=escPagB=0;escDibuja()};
 $('escant').onclick=()=>escPasar(-1);$('escsig').onclick=()=>escPasar(1);
 /* deslizar con el dedo: hacia la izquierda pasa a la siguiente */
 let x0=null,y0=0;
 $('escbox').ontouchstart=e=>{x0=e.touches.length===1?e.touches[0].clientX:null;if(x0!==null)y0=e.touches[0].clientY};
 $('escbox').ontouchend=e=>{if(x0===null)return;const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;x0=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)escPasar(dx<0?1:-1)};
 const abrir=e=>{
  const p=e.target.closest('.escpuerta');if(p)return escEntrar(p.dataset.m);
  const g=e.target.closest('.escorg');if(!g)return;
  const s=data.find(x=>String(x.id)===g.dataset.id);if(!s)return;
  if(escEditar)return modEditar(s);
  d.close();feedOff();clearF();sel=s.id;path=chainFor(s);render();scrollTo(0,0);
 };
 $('escbox').onclick=abrir;
 $('escbox').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();abrir(e)}};
});
