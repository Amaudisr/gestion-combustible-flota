const STORAGE = 'flota-combustible-v1';
const $ = (selector, scope=document) => scope.querySelector(selector);
const $$ = (selector, scope=document) => [...scope.querySelectorAll(selector)];

const state = JSON.parse(localStorage.getItem(STORAGE) || 'null') || {
  vehiculos: [
    {id:1,nombre:'CAM-001',tipo:'Camión',conductor:'Conductor fijo',activo:true},
    {id:2,nombre:'CAM-002',tipo:'Camión',conductor:'Conductor fijo',activo:true},
    {id:3,nombre:'CAM-003',tipo:'Camión',conductor:'Conductor fijo',activo:true}
  ], cargas: []
};

function save(){ localStorage.setItem(STORAGE, JSON.stringify(state)); }
function money(value){ return new Intl.NumberFormat('es-DO',{style:'currency',currency:'DOP'}).format(value || 0); }
function toast(message){ const el=$('#toast'); el.textContent=message; el.classList.add('show'); setTimeout(()=>el.classList.remove('show'),2600); }

function showPage(page){
  $$('.page').forEach(el=>el.classList.remove('active')); $(`#${page}`)?.classList.add('active');
  $$('.nav-button').forEach(el=>el.classList.toggle('active',el.dataset.page===page));
  $('#page-title').textContent=page==='carga'?'Nueva carga':page[0].toUpperCase()+page.slice(1);
  if(page==='vehiculos') renderVehicles(); if(page==='historial') renderLoads(); if(page==='informes'||page==='inicio') renderReports();
}

$$('.nav-button').forEvent?.('click')
$$('.nav-button').forEach(button=>button.addEventListener('click',()=>showPage(button.dataset.page)));

function renderVehicles(){
  const search=$('#vehicle-search').value?.toLowerCase() || '';
  const rows=state.vehiculos.filter(v=>(v.nombre+' '+v.tipo+' '+v.conductor).toLowerCase().includes(search));
  $('#vehicle-list').innerHTML=`<table><thead><tr><th>Vehículo</th><th>Tipo</th><th>Conductor</th><th>Estado</th><th></th></tr></thead><tbody>${rows.map(v=>`<tr><td><strong>${esc(v.nombre)}</strong></td><td>${esc(v.tipo)}</td><td>${esc(v.conductor)}</td><td><span class="badge ${v.activo?'':'inactive'}">${v.activo?'Activo':'Inactivo'}</span></td><td><button class="secondary" data-toggle-vehicle="${v.id}">${v.activo?'Desactivar':'Activar'}</button></td></tr>`).join('')||'<tr><td colspan="5">No hay vehículos.</td></tr>'}</tbody></table>`;
  renderFuelVehicles();
}

function esc(value){ const el=document.createElement('span'); el.textContent=value; return el.innerHTML; }

$('#show-vehicle-form').addEventListener('click',()=>$('#vehicle-form').classList.remove('hidden'));
$('#cancel-vehicle').addEventListener('click',()=>{$('#vehicle-form').classList.add('hidden');$('#vehicle-form').reset();});
$('#vehicle-search').addEventListener('input',renderVehicles);

$('#vehicle-form').addEventListener('submit',event=>{
  event.preventDefault(); const data=new FormData(event.target);
  state.vehiculos.push({id:Date.now(),nombre:data.get('nombre').trim(),tipo:data.get('tipo'),conductor:data.get('conductor').trim()||'Sin asignar',activo:true});
  save(); event.target.reset(); event.target.classList.add('hidden'); renderVehicles(); toast('Vehículo agregado');
});

$('#vehicle-list').addEventListener('click',event=>{
  const id=Number(event.target.dataset.toggleVehicle); if(!id)return;
  const vehicle=state.vehiculos.find(v=>v.id===id); vehicle.activo=!vehicle.activo; save(); renderVehicles(); toast(vehicle.activo?'Vehículo activado':'Vehículo desactivado');
});

function renderFuelVehicles(){
  const select=$('#fuel-vehicle'); const current=select.value;
  select.innerHTML=state.vehiculos.filter(v=>v.activo).map(v=>`<option value="${v.id}">${esc(v.nombre)} — ${esc(v.conductor)}</option>`).join('');
  if(current) select.value=current;
}

const now=new Date(); now.setMinutes(now.getMinutes()-now.getTimezoneOffset()); $('#fuel-form input[name="fecha"]').value=now.toISOString().slice(0,16);
function calculateTotal(){ const form=$('#fuel-form'); const galones=Number(new FormData(form).get('galones'))||0; const precio=Number(new FormData(form).get('precio'))||0; $('#fuel-total').textContent=money(galones*precio); }
$('#fuel-form').addEventListener('input',calculateTotal);

$('#fuel-form').addEventListener('submit',async event=>{
  event.preventDefault(); const data=new FormData(event.target); const galones=Number(data.get('galones')); const precio=Number(data.get('precio')); const km=Number(data.get('kilometraje')); const vehicle=state.vehiculos.find(v=>v.id===Number(data.get('vehiculo')));
  const previous=state.cargas.filter(c=>c.vehiculoId===vehicle.id).sort((a,b)=>b.kilometraje-a.kilometraje)[0];
  if(previous&&km<previous.kilometraje){ toast(`El kilometraje no puede ser menor que ${previous.kilometraje}`); return; }
  state.cargas.push({id:Date.now(),vehiculoId:vehicle.id,vehiculo:vehicle.nombre,estacion:data.get('estacion').trim(),fecha:data.get('fecha'),galones,precio,total:galones*precio,kilometraje:km,tanqueLlena:data.get('tanque_lleno'),sincronizada:navigator.onLine});
  save(); event.target.reset(); now.setMinutes(now.getMinutes()-now.getTimezoneOffset()); event.target.elements.fecha.value=now.toISOString().slice(0,16); $('#fuel-total').textContent='RD$ 0.00'; renderReports(); renderLoads(); toast(navigator.onLine?'Carga registrada':'Carga guardada: se sincronizará al volver la conexión');
});

function renderLoads(){
  const rows=[...state.cargas].sort((a,b)=>b.fecha.localeCompare(a.fecha));
  $('#fuel-list').innerHTML=`<table><thead><tr><th>Fecha</th><th>Vehículo</th><th>Estación</th><th>Galones</th><th>Total</th><th>KM</th><th>Estado</th></tr></thead><tbody>${rows.map(c=>`<tr><td>${new Date(c.fecha).toLocaleString('es-DO')}</td><td>${esc(c.vehiculo)}</td><td>${esc(c.estacion)}</td><td>${c.galones.toFixed(2)}</td><td>${money(c.total)}</td><td>${c.kilometraje.toLocaleString('es-DO')}</td><td><span class="badge">Registrada</span></td></tr>`).join('')||'<tr><td colspan="7">Todavía no hay cargas registradas.</td></tr>'}</tbody></table>`;
}

function renderReports(){
  const cargas=state.cargas; const galones=cargas.reduce((n,c)=>n+c.galones,0); const gasto=cargas.reduce((n,c)=>n+c.total,0); const km=cargas.reduce((n,c)=>n+c.kilometraje,0);
  const kpis=[['Gasto total',money(gasto)],['Galones',galones.toFixed(2)],['Vehículos',state.vehiculos.filter(v=>v.activo).length],['Precio promedio',money(galones?gasto/galones:0)]];
  $('#kpis').innerHTML=kpis.map(([name,value])=>`<article class="kpi"><span>${name}</span><strong>${value}</strong></article>`).join('');
  $('#report-summary').innerHTML=kpis.map(([name,value])=>`<article class="kpi"><span>${name}</span><strong>${value}</strong></article>`).join('');
}

function updateConnection(){ const status=$('#connection-status'); status.textContent=navigator.onLine?'● En línea':'● Sin conexión'; status.classList.toggle('offline',!navigator.onLine); }
window.addEventListener('online',()=>{updateConnection(); toast('Conexión restaurada');}); window.addEventListener('offline',()=>{updateConnection();toast('Modo sin conexión');});

renderVehicles(); renderLoads(); renderReports(); updateConnection();

if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js'));
