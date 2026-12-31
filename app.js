"use strict";
const $=s=>document.querySelector(s), esc=s=>String(s??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
let favorites=[];try{favorites=JSON.parse(localStorage.getItem("aero-favorites")||"[]")}catch{}
let selected=null,tab="summary", installPrompt=null;
const ready=u=>u.status!=="Pendiente de verificar";
function cards(){const query=$("#search").value.toLowerCase(),f=$("#filter").value;let items=AERO.filter(u=>(u.name+" "+u.short+" "+u.city).toLowerCase().includes(query)&&(f==="all"||f==="published"&&ready(u)||f==="pending"&&!ready(u)||f==="favorites"&&favorites.includes(u.id)));$("#grid").innerHTML=items.map(u=>'<article class="card"><div class="cardtop"><div class="logo" style="background:'+esc(u.color)+'">'+esc(u.short)+'</div><div><h3>'+esc(u.name)+'</h3><p>'+esc(u.city)+' · '+u.ects+' ECTS · '+esc(u.years)+'</p></div></div><div class="cardfooter"><span class="tag '+(ready(u)?'ready':'')+'">'+esc(u.status)+'</span><button class="favorite" data-fav="'+u.id+'" aria-label="Cambiar favorito" aria-pressed="'+favorites.includes(u.id)+'">'+(favorites.includes(u.id)?"★":"☆")+'</button><button data-open="'+u.id+'">Ver máster</button></div></article>').join("")||"<p>No hay universidades con esos filtros.</p>";}
function show(id){selected=AERO.find(u=>u.id===id);if(!selected)return;tab="summary";$("#home").hidden=true;$("#detail").hidden=false;render();scrollTo(0,0)}
function render(){const u=selected;const query=encodeURIComponent(u.map);let inner=tab==="summary"?'<h2>Resumen</h2><div class="metric"><strong>'+u.ects+'</strong><small>ECTS</small></div><div class="metric"><strong>'+esc(u.years)+'</strong><small>Duración</small></div><div class="metric"><strong>'+esc(u.price||"Pendiente de confirmar")+'</strong><small>Precio orientativo (€)</small></div><p>'+esc(u.desc)+'</p><p>Idioma: '+esc(u.lang)+'</p>':tab==="plan"?'<h2>Plan de estudios</h2><p>'+esc(u.planType)+' · Ver relación completa y ECTS en la fuente oficial.</p><ul>'+u.subjects.map(s=>'<li>'+esc(s)+'</li>').join("")+'</ul><a href="'+esc(u.url)+'" target="_blank" rel="noopener">Consultar plan oficial</a>':'<h2>Ubicación</h2><p>'+esc(u.campus)+'</p><iframe class="map" title="Google Maps: '+esc(u.campus)+'" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q='+query+'&output=embed"></iframe><a href="https://www.google.com/maps/search/?api=1&query='+query+'" target="_blank" rel="noopener">Abrir en Google Maps</a>';
$("#detailBody").innerHTML='<div class="detailhero"><span>'+esc(u.short)+' · '+esc(u.city)+'</span><h1>'+esc(u.name)+'</h1><p>Máster universitario habilitante de Ingeniería Aeronáutica</p></div><div class="panel"><h2>Admisión 2027–2028</h2><span class="tag '+(ready(u)?'ready':'')+'">'+esc(u.status)+'</span><p>'+esc(u.dates)+'</p><a class="action" href="'+esc(u.admission)+'" target="_blank" rel="noopener">Consultar convocatoria</a></div><div class="tabs" role="tablist">'+[["summary","Resumen"],["plan","Plan de estudio"],["location","Ubicación"]].map(([s,l])=>'<button role="tab" data-tab="'+s+'" aria-selected="'+(tab===s)+'">'+l+'</button>').join("")+'</div><div class="panel" role="tabpanel">'+inner+'</div>'}
$("#grid").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.open)show(b.dataset.open);if(b.dataset.fav){const id=b.dataset.fav;favorites=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];try{localStorage.setItem("aero-favorites",JSON.stringify(favorites))}catch{}cards()}});
$("#detailBody").addEventListener("click",e=>{if(e.target.dataset.tab){tab=e.target.dataset.tab;render()}});
$("#back").onclick=()=>{$("#detail").hidden=true;$("#home").hidden=false;scrollTo(0,0)};$("#search").oninput=cards;$("#filter").onchange=cards;cards(); 
// SINCRONIZAR FECHAS APROBADAS DESDE GOOGLE SHEETS
window.aeroMasterReceiveDates=function(payload){

 if(!payload || !Array.isArray(payload.universities))return;

 const byId=new Map(
  payload.universities.map(item=>[item.id,item])
 );

 let changed=false;

 AERO.forEach(u=>{
  const updated=byId.get(u.id);

  if(updated && typeof updated.dates==="string"){
   u.dates=updated.dates;
   u.status="Fechas verificadas";
   changed=true;
  }
 });

 if(changed){
  cards();

  if(selected){
   selected=AERO.find(u=>u.id===selected.id);
   render();
  }
 }
};



async function syncVerifiedDates(){

  const endpoint = window.ALERTS_URL;

  const configured = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint || "");

  if (!configured) {
    console.warn("AeroMaster: URL de Apps Script no configurada.");
    return;
  }

  try {

    const response = await fetch(
      endpoint + "?action=publicData&callback=aeroMasterReceiveDates&v=" + Date.now(),
      { cache: "no-store" }
    );

    if (!response.ok) {
      throw new Error("HTTP " + response.status);
    }

    const text = await response.text();

    const match = text.match(
      /^aeroMasterReceiveDates\(([\s\S]*)\);?\s*$/
    );

    if (!match) {
      throw new Error("Respuesta JSONP no válida.");
    }

    const payload = JSON.parse(match[1]);

    window.aeroMasterReceiveDates(payload);

    console.log("AeroMaster: fechas sincronizadas correctamente.");

  } catch (error) {

    console.error(
      "AeroMaster: error al sincronizar Google Sheets:",
      error
    );

  }
}

syncVerifiedDates();


const endpoint=window.ALERTS_URL;const configured=/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint||"");if(!configured){$("#alertState").textContent="Alertas todavía no conectadas. No se guardará tu correo hasta que el administrador termine la configuración.";$("#alertForm").querySelector("button").disabled=true}else{$("#alertForm").action=endpoint;$("#alertForm").method="POST";$("#alertForm").target="_blank"}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e});
$("#install").onclick=async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null}else $("#installDialog").showModal()};
$("#share").onclick=async()=>{try{if(navigator.share)await navigator.share({title:"AeroMaster 2027",url:location.href});else{await navigator.clipboard.writeText(location.href);$("#share").textContent="Enlace copiado"}}catch{}};
if("serviceWorker"in navigator&&location.protocol==="https:")navigator.serviceWorker.register("./sw.js").catch(()=>{});
