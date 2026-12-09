const STORAGE = 'flota-combustible-v1';
const API_URL = 'https://script.google.com/macros/s/AKfycbwFLiNUBleYXn-mQmu8hYiL6F95gjM_ThNqlXpEwcYNdWvYE45NE0LltYz1fUqEui96/exec';
const QUEUE_KEY = 'flota-pendientes-v1';
const $ = (selector, scope=document) => scope.querySelector(selector);
const $$ = (selector, scope=document) => [...scope.querySelectorAll(selector)];

const state = JSON.parse(localStorage.getItem(STORAGE) || 'null') || {
  vehiculos: [
    {id:'CAM-001',nombre:'CAM-001',tipo:'Camión',conductor:'Conductor fijo',activo:true},
    {id:'CAM-002',nombre:'CAM-002',tipo:'Camión',conductor:'Conductor fijo',activo:true},
    {id:'CAM-003',nombre:'CAM-003',tipo:'Camión',conductor:'Conductor fijo',activo:true}
  ], cargas: []
};

function save(){ localStorage.setItem(STORAGE, JSON.stringify(state)); }
function queueSave(){ localStorage.setItem(QUEUE_KEY, JSON.stringify(JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'))); }
function money(value){ return new Intl.NumberFormat('es-DO',{style:'currency',currency:'DOP'}).format(value || 0); }
function toast(message){ const el=$('#toast'); el.textContent=message; el.classList.add('show'); setTimeout(()=>el.classList.remove('show'),2600); }

async function apiGet(action){
  const response = await fetch(`${API_URL}?action=${encodeURIComponent(action)}`, {cache:'no-store'});
  if(!response.ok) throw new Error('Error al consultar la API');
  return response.json();
}

async function apiPost(payload){
  await fetch(API_URL, {
    method:'POST',
    mode:'no-cors',
    headers:{'Content-Type':'text/plain'},
    body:JSON.stringify(payload)
  });
}

function showPage(page){
  $$('.page').forEach(el=>el.classList.remove('active')); $(`#${page}`)?.classList.add('active');
  $$('.nav-button').forEach(el=>el.classList.toggle('active',el.dataset.page===page));
  $('#page-title').textContent=page==='carga'?'Nueva carga':page[0].toUpperCase()+page.slice(1);
  if(page==='vehiculos') renderVehicles();
  if(page==='historial') renderLoads();
  if(page==='informes'||page==='inicio') renderReports();
}

$$('.nav-button').forEach(button=>button.addEventListener('click',()=>showPage(button.dataset.page)));

function renderVehicles(){
  const search=$('#vehicle-search')?.value?.toLowerCase() || '';
  const rows=state.vehiculos.filter(v=>(v.nombre+' '+v.tipo+' '+(v.conductor||'')).toLowerCase().includes(search));
  $('#vehicle-list').innerHTML=`<table><thead><tr><th>Vehículo</th><th>Tipo</th><th>Conductor</th><th>Estado</th><th></th></tr></thead><tbody>${rows.map(v=>`<tr><td><strong>${esc(v.nombre)}</strong></td><td>${esc(v.tipo)}</td><td>${esc(v.conductor||'Sin asignar')}</td><td><span class="badge ${v.activo===false?'inactive':''}">${v.activo===false?'Inactivo':'Activo'}</span></td><td><button class="secondary" data-toggle-vehicle="${esc(v.id)}">${v.activo===false?'Activar':'Desactivar'}</button></td></tr>`).join('')||'<tr><td colspan="5">No hay vehículos.</td></tr>'}</tbody></table>`;
  renderFuelVehicles();
}

function esc(value){ const el=document.createElement('span'); el.textContent=String(value); return el.innerHTML; }

$('#show-vehicle-form').addEventListener('click',()=>$('#vehicle-form').classList.remove('hidden'));
$('#cancel-vehicle').addEventListener('click',()=>{$('#vehicle-form').classList.add('hidden');$('#vehicle-form').reset();});
$('#vehicle-search').addEventListener('input',renderVehicles);

$('#vehicle-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const data=new FormData(event.target);
  const vehicle={id:crypto.randomUUID(),nombre:data.get('nombre').trim(),tipo:data.get('tipo'),conductor:data.get('conductor').trim()||'Sin asignar',activo:true};
  state.vehiculos.push(vehicle); save();
  event.target.reset(); event.target.classList.add('hidden'); renderVehicles();
  try { await apiPost({action:'crearVehiculo',...vehicle}); toast('Vehículo agregado y guardado'); }
  catch(error){ queueWrite({action:'crearVehiculo',...vehicle}); toast('Vehículo guardado localmente'); }
});

$('#vehicle-list').addEventListener('click',async event=>{
  const id=event.target.dataset.toggleVehicle; if(!id)return;
  const vehicle=state.vehiculos.find(v=>String(v.id)===id); if(!vehicle)return;
  vehicle.activo=vehicle.activo===false; save(); renderVehicles();
  try { await apiPost({action:'actualizarVehiculo',id,activo:vehicle.activo}); toast(vehicle.activo?'Vehículo activado':'Vehículo desactivado'); }
  catch(error){ queueWrite({action:'actualizarVehiculo',id,activo:vehicle.activo}); toast('Cambio guardado localmente'); }
});

function renderFuelVehicles(){
  const select=$('#fuel-vehicle'); if(!select)return;
  const current=select.value;
  select.innerHTML=state.vehiculos.filter(v=>v.activo!==false).map(v=>`<option value="${esc(v.id)}">${esc(v.nombre)} — ${esc(v.conductor||'Sin asignar')}</option>`).join('');
  if(current) select.value=current;
}

const now=new Date(); now.setMinutes(now.getMinutes()-now.getTimezoneOffset());
const fechaInput=$('#fuel-form input[name="fecha"]'); if(fechaInput) fechaInput.value=now.toISOString().slice(0,16);

function calculateTotal(){ const form=$('#fuel-form'); const galones=Number(new FormData(form).get('galones'))||0; const precio=Number(new FormData(form).get('precio'))||0; $('#fuel-total').textContent=money(galones*precio); }
$('#fuel-form').addEventListener('input',calculateTotal);

function fileToDataUrl(file){ return new Promise((resolve,reject)=>{ const reader=new FileReader(); reader.onload=()=>resolve(reader.result); reader.onerror=reject; reader.readAsDataURL(file); }); }

$('#fuel-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const data=new FormData(event.target);
  const galones=Number(data.get('galones'));
  const precio=Number(data.get('precio'));
  const km=Number(data.get('kilometraje'));
  const vehicle=state.vehiculos.find(v=>String(v.id)===String(data.get('vehiculo')));
  if(!vehicle){toast('Selecciona un vehículo');return;}
  const previous=state.cargas.filter(c=>String(c.vehiculoId)===String(vehicle.id)).sort((a,b)=>Number(b.kilometraje)-Number(a.kilometraje))[0];
  if(previous&&km<Number(previous.kilometraje)){ toast(`El kilometraje no puede ser menor que ${Number(previous.kilometraje)}`); return; }

  const odometer=data.get('foto_odometro');
  const dispenser=data.get('foto_dispensador');
  const [odometerUrl,dispenserUrl]=await Promise.all([fileToDataUrl(odometer),fileToDataUrl(dispenser)]);
  const load={
    id:crypto.randomUUID(),vehiculoId:vehicle.id,vehiculo:vehicle.nombre,estacion:data.get('estacion').trim(),fecha:data.get('fecha'),
    galones,precio,total:galones*precio,kilometraje:km,tanqueLlena:data.get('tanque_lleno'),
    fotoOdometro:odometerUrl,fotoDispensador:dispenserUrl,sincronizada:navigator.onLine
  };
  state.cargas.push(load); save();
  event.target.reset(); const current=new Date(); current.setMinutes(current.getMinutes()-current.getTimezoneOffset()); event.target.elements.fecha.value=current.toISOString().slice(0,16); $('#fuel-total').textContent='RD$ 0.00';
  renderReports(); renderLoads();

  try { await apiPost({action:'crearCarga',...load}); toast(navigator.onLine?'Carga registrada':'Carga guardada; se sincronizará después'); }
  catch(error){ queueWrite({action:'crearCarga',...load}); toast('Carga guardada localmente'); }
});

function queueWrite(payload){
  const queue=JSON.parse(localStorage.getItem(QUEUE_KEY)||'[]');
  queue.push(payload); localStorage.setItem(QUEUE_KEY,JSON.stringify(queue));
}

async function syncQueue(){
  if(!navigator.onLine)return;
  const queue=JSON.parse(localStorage.getItem(QUEUE_KEY)||'[]');
  if(!queue.length)return;
  for(const payload of queue){ await apiPost(payload); }
  localStorage.setItem(QUEUE_KEY,'[]'); toast('Pendientes sincronizados');
}

function renderLoads(){
  const rows=[...state.cargas].sort((a,b)=>String(b.fecha).localeCompare(String(a.fecha)));
  $('#fuel-list').innerHTML=`<table><thead><tr><th>Fecha</th><th>Vehículo</th><th>Estación</th><th>Galones</th><th>Total</th><th>KM</th><th>Estado</th></tr></thead><tbody>${rows.map(c=>`<tr><td>${new Date(c.fecha).toLocaleString('es-DO')}</td><td>${esc(c.vehiculo)}</td><td>${esc(c.estacion)}</td><td>${Number(c.galones).toFixed(2)}</td><td>${money(c.total)}</td><td>${Number(c.kilometraje).toLocaleString('es-DO')}</td><td><span class="badge">Registrada</span></td></tr>`).join('')||'<tr><td colspan="7">Todavía no hay cargas registradas.</td></tr>'}</tbody></table>`;
}

function renderReports(){
  const cargas=state.cargas;
  const galones=cargas.reduce((n,c)=>n+Number(c.galones),0);
  const gasto=cargas.reduce((n,c)=>n+Number(c.total),0);
  const kpis=[['Gasto total',money(gasto)],['Galones',galones.toFixed(2)],['Vehículos',state.vehiculos.filter(v=>v.activo!==false).length],['Precio promedio',money(galones?gasto/galones:0)]];
  $('#kpis').innerHTML=kpis.map(([name,value])=>`<article class="kpi"><span>${name}</span><strong>${value}</strong></article>`).join('');
  $('#report-summary').innerHTML=kpis.map(([name,value])=>`<article class="kpi"><span>${name}</span><strong>${value}</strong></article>`).join('');
}

function updateConnection(){
  const status=$('#connection-status');
  status.textContent=navigator.onLine?'● En línea':'● Sin conexión';
  status.classList.toggle('offline',!navigator.onLine);
  if(navigator.onLine)syncQueue();
}
window.addEventListener('online',()=>{updateConnection();toast('Conexión restaurada');});
window.addEventListener('offline',()=>{updateConnection();toast('Modo sin conexión');});

async function syncFromSheet(){
  try{
    const [vehiclesResponse,loadsResponse]=await Promise.all([apiGet('vehiculos'),apiGet('cargas')]);
    if(vehiclesResponse.ok&&vehiclesResponse.datos?.length){
      state.vehiculos=vehiclesResponse.datos.map(v=>({id:v.id,nombre:v.nombre,tipo:v.tipo,conductor:v.conductor,activo:String(v.activo).toLowerCase()!=='false'}));
    }
    if(loadsResponse.ok&&loadsResponse.datos?.length){
      state.cargas=loadsResponse.datos.map(c=>({id:c.id,vehiculoId:c.vehiculo_id,vehiculo:c.vehiculo,estacion:c.estacion,fecha:c.fecha,galones:Number(c.galones),precio:Number(c.precio_galon),total:Number(c.total),kilometraje:Number(c.kilometraje),tanqueLlena:c.tanque_lleno,sincronizada:true}));
    }
    save();
  }catch(error){ /* El modo local continúa disponible */ }
  renderVehicles();renderLoads();renderReports();
}

renderVehicles();renderLoads();renderReports();updateConnection();syncFromSheet();
if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js'));
