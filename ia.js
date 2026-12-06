/* ======================================================================
   v7.7 · 🤖 Sugerir características con IA — una por una
   ----------------------------------------------------------------------
   · Cada característica tiene su botón «🤖 Sugerir» y la sugerencia aparece
     justo debajo de ella (consulta chica = respuesta rápida).
   · El botón grande «Sugerir características con IA» ya no pide todo de golpe:
     pregunta en grupos pequeños (4 campos) y va mostrando cada sugerencia
     apenas llega. Puedes pulsarlo de nuevo para «⏹ Detener».
   · Si un grupo falla, el error aparece debajo de sus campos (con el motivo).
   · Cuadros con icono: se resaltan los sugeridos, pero TÚ los marcas.
     Listas: se muestra la opción sugerida. Textos: botón «＋ Usar».
   Nada se guarda si no lo marcas o lo usas tú.
   ====================================================================== */
async function iaWiki(g,e){
 if(window._wk&&window._wk.length)return window._wk.map(s=>s.t+':\n'+s.x).join('\n\n');
 const sp=e?g+' '+e:g;
 for(const l of ['es','en']){try{const a=await wkGet(l,sp);if(a)return a.text}catch(_){}}
 return '';
}
/* El texto de Wikipedia se trae una sola vez por especie y se reutiliza en todas las consultas */
let iaWk=null;
function iaWikiCache(g,e){
 const key=g+'|'+e;
 if(!iaWk||iaWk.key!==key){iaWk={key,p:iaWiki(g,e).then(t=>{if(!t)iaWk=null;return t}).catch(()=>{iaWk=null;return ''})}}
 return iaWk.p;
}
function iaCtx(){
 const g=$('f-genero').value.trim(),e=$('f-especie').value.trim();
 return {g,e,r:$('f-reino').value,nombre:(g+' '+e).trim(),comun:$('f-comun').value.trim()};
}
function iaClearK(k){
 dlg.querySelectorAll('.aibox[data-k="'+k+'"]').forEach(b=>b.remove());
 const el=$('r-'+k);if(el)el.querySelectorAll('.chip.aisug').forEach(b=>b.classList.remove('aisug'));
}
function iaClear(){
 dlg.querySelectorAll('.aibox').forEach(b=>b.remove());
 dlg.querySelectorAll('.chip.aisug').forEach(b=>b.classList.remove('aisug'));
}
function iaBox(k,html,cls){
 iaClearK(k);
 const el=$('r-'+k);if(!el)return null;
 const at=dlg.querySelector('.aibtn[data-ia="'+k+'"]')||$('r-'+k+'-o')||el,d=document.createElement('div');
 d.className='aibox'+(cls?' '+cls:'');d.dataset.k=k;d.innerHTML=html;at.insertAdjacentElement('afterend',d);return d;
}
/* Pinta la sugerencia de UNA característica debajo de ella. x puede ser undefined (la IA no tenía dato seguro). */
function iaPinta(k,x){
 const f=FD[k];if(!f)return false;
 if(!x)return !!iaBox(k,'🤖 <span class="hint">Sin dato seguro para esta característica.</span>');
 const nota=x.n?' <span class="hint">· '+esc(x.n)+'</span>':'';
 if(f.t==='m'){
  const vs=Array.isArray(x.v)?x.v:[];
  const el=$('r-'+k);if(el)el.querySelectorAll('.chip').forEach(b=>{if(vs.includes(b.dataset.v))b.classList.add('aisug')});
  return !!iaBox(k,'🤖 <b>'+(vs.length?esc(vs.join(', ')):'Ninguna opción encaja')+'</b>'+nota+(vs.length?'<br><span class="hint">Márcalo tú en los cuadros resaltados.</span>':''));
 }
 if(f.t==='s')return !!iaBox(k,'🤖 <b>'+esc(x.v||'Ninguna opción encaja')+'</b>'+nota);
 if(x.v){
  const b=iaBox(k,'🤖 <span class="aiv">'+esc(x.v)+'</span>'+nota+' <button type="button" class="aiuse">＋ Usar</button>');
  if(b)b.querySelector('.aiuse').onclick=()=>{const el=$('r-'+k),v=String(x.v);el.value=el.value.trim()?el.value.trim()+' '+v:v;el.dispatchEvent(new Event('input',{bubbles:true}));b.remove()};
  return !!b;
 }
 return !!iaBox(k,'🤖'+nota);
}
/* Una consulta a la función de Supabase para un grupo de campos */
async function iaPide(keys,c){
 const campos=keys.map(k=>FD[k]).filter(Boolean).map(f=>({k:f.key,l:f.label,t:f.t,o:f.opts}));
 const wiki=await iaWikiCache(c.g,c.e);
 const {data,error}=await SB.functions.invoke('ia-caracteristicas',{body:{nombre:c.nombre,comun:c.comun,reino:c.r,campos,wiki}});
 if(error||!data)throw new Error(error&&error.message||'sin respuesta');
 if(!data.ok)throw new Error(data.mensaje||'error');
 return data.datos||{};
}
function iaListo(o){
 const c=iaCtx();
 if(!c.g){o.textContent='Escribe al menos el género primero.';return null}
 if(!SB||!navigator.onLine){o.textContent='La IA necesita internet y sesión iniciada.';return null}
 return c;
}
const iaCargando=k=>iaBox(k,'🤖 <span class="hint">Pensando…</span>','cargando');
const iaError=(k,msg)=>iaBox(k,'🤖 <span class="hint">No pude: '+esc(String(msg).slice(0,200))+'</span> <button type="button" class="aiuse" data-reint="'+k+'">Reintentar</button>');

/* ---- Botón «🤖 Sugerir» de cada característica ---- */
let iaBusy=false,iaStop=false;
dlg.addEventListener('click',async ev=>{
 const r=ev.target.closest('[data-reint]');
 const b=r?dlg.querySelector('.aibtn[data-ia="'+r.dataset.reint+'"]'):ev.target.closest('.aibtn');
 if(!b)return;
 const k=b.dataset.ia,o=$('iares'),c=iaListo(o);if(!c)return;
 if(b.disabled)return;
 b.disabled=true;iaCargando(k);
 try{const d=await iaPide([k],c);iaPinta(k,d[k])}
 catch(err){iaError(k,err.message)}
 finally{b.disabled=false}
});

/* ---- Botón grande: grupos pequeños, resultados a medida que llegan ---- */
$('ia').onclick=async()=>{
 if(iaBusy){iaStop=true;$('iares').textContent='⏹ Deteniendo… termino las consultas en curso.';return}
 const o=$('iares'),c=iaListo(o);if(!c)return;
 const keys=[...dlg.querySelectorAll('#rg-u .aibtn,#rg-e .aibtn')].filter(b=>!b.closest('[hidden]')).map(b=>b.dataset.ia);
 if(!keys.length){o.textContent='No hay características para consultar.';return}
 dlg.querySelectorAll('#rg-u,#rg-e').forEach(x=>{const d=x.closest('details');if(d)d.open=true});
 iaClear();iaBusy=true;iaStop=false;
 const btn=$('ia');btn.textContent='⏹ Detener sugerencias';
 const grupos=[];for(let i=0;i<keys.length;i+=4)grupos.push(keys.slice(i,i+4));
 let hechos=0,ok=0,fallos=0,ultimo='';
 const prog=()=>{o.textContent='🤖 '+hechos+' de '+keys.length+' características… las sugerencias van apareciendo debajo de cada una.'};
 grupos.forEach(g=>g.forEach(iaCargando));prog();
 const cola=grupos.slice();
 const obrero=async()=>{
  while(cola.length&&!iaStop){
   const g=cola.shift();
   try{const d=await iaPide(g,c);g.forEach(k=>{if(iaPinta(k,d[k])&&d[k])ok++})}
   catch(err){fallos++;ultimo=err.message;g.forEach(k=>iaError(k,err.message))}
   hechos+=g.length;prog();
  }
 };
 await Promise.all([obrero(),obrero()]);
 cola.forEach(g=>g.forEach(k=>iaBox(k,'🤖 <span class="hint">No se consultó (detenido).</span>')));
 iaBusy=false;btn.textContent='🤖 Sugerir características con IA';
 o.textContent=iaStop?'⏹ Detenido. Lo que ya llegó está debajo de cada característica.'
  :ok?'🤖 Listo: '+ok+' sugerencias. Revísalas, la IA puede equivocarse.'+(fallos?' ('+fallos+' grupos fallaron: pulsa «Reintentar».)':'')
  :'No pude obtener sugerencias'+(ultimo?': '+ultimo:'.')+' ¿Está desplegada la función «ia-caracteristicas» y puestas las claves?';
};
