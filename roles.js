(() => {
  const APP_VERSION = '1.2.2';
  const style = document.createElement('style');
  style.textContent = `
    .sidebar{overflow-y:auto;overscroll-behavior:contain}.sidebar-bottom{flex:0 0 auto;padding-bottom:8px}.logged-user{align-items:center}.logged-user>div{flex:1;min-width:0}.logged-user strong,.logged-user small{display:block;overflow:visible;text-overflow:clip;white-space:normal;overflow-wrap:anywhere;line-height:1.45}.sidebar-logout{width:34px;height:34px;display:grid;place-items:center;flex:none;padding:0;border:1px solid #ffffff20;border-radius:10px;background:#ffffff0b;color:#b9ccdc;font-size:17px}.sidebar-logout:hover{background:#ffffff18;color:#fff}.sidebar-meta{justify-content:flex-start}.sidebar-meta .sidebar-online{display:none!important}.header-actions .logout-button{display:none}
    #configuracion,#usuarios{max-width:1180px}#configuracion .page-section-title,#usuarios .page-section-title{min-height:56px;margin:0 0 18px;padding-bottom:13px;border-bottom:1px solid #e3e9ef}#configuracion .panel,#usuarios .panel{padding:24px;border:1px solid #e3e8ef;border-radius:16px;box-shadow:0 10px 28px rgba(23,43,70,.06)}
    .admin-section-head{display:flex;align-items:center;gap:12px;padding-bottom:17px;border-bottom:1px solid #edf1f5}.admin-section-icon{width:40px;height:40px;display:grid;place-items:center;flex:none;border-radius:12px;background:#edf4fb;color:#2878c9}.admin-section-head h3{margin:0 0 4px;color:#263a51;font-size:15px}.admin-section-head p{margin:0;color:#8794a5;font-size:11px}
    .settings-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 18px;margin:18px 0}.settings-grid label,.fuel-price-row label,.settings-footer .pin-field,.user-form label{display:flex;flex-direction:column;gap:7px;color:#53647a;font-size:10px;font-weight:700}.settings-subtitle{margin:22px 0 10px;color:#8492a2;font-size:9px;font-weight:800;letter-spacing:1.2px}.fuel-price-editor{display:grid;gap:9px}.fuel-price-row{display:grid;grid-template-columns:minmax(160px,1fr) minmax(160px,220px) 40px;align-items:end;gap:11px;padding:12px;border:1px solid #e7edf3;border-radius:11px;background:#fafcfe}.fuel-price-row input,.settings-grid input,.settings-grid select,.settings-footer input{height:42px}.fuel-price-row .remove-fuel{width:40px;height:42px;border:1px solid #efdfda;border-radius:9px;background:#fff8f6;color:#ae6b57}.add-fuel-row{min-height:38px;margin-top:10px;padding:0 12px;border:1px dashed #cbdceb;border-radius:9px;background:#f8fbfe;color:#2e74b4;font-size:10px;font-weight:800}.settings-footer{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-top:19px;padding-top:17px;border-top:1px solid #edf1f5}.settings-footer .pin-field{width:min(420px,100%);margin:0}.settings-status{min-height:18px;margin:11px 0 0!important}
    .user-toolbar{display:flex;justify-content:space-between;gap:12px;margin:17px 0 12px}.user-toolbar input{width:min(380px,100%);height:41px}.user-form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding:16px;margin:0 0 14px;border:1px solid #e3e9ef;border-radius:12px;background:#f8fafc}.user-form-actions{grid-column:1/-1;display:flex;justify-content:flex-end;gap:9px}.users-load-status{margin:9px 0;color:#8491a1;font-size:10px}.users-load-status.error{color:#ae5d4c}.users-table-wrap{overflow:auto;border:1px solid #e4eaf0;border-radius:12px}.users-table{width:100%;min-width:650px;border-collapse:collapse}.users-table th,.users-table td{height:49px;padding:10px 12px;border-bottom:1px solid #edf1f5;text-align:left}.users-table th{background:#f8fafc;color:#7a899a;font-size:9px;text-transform:uppercase}.users-table td{font-size:10px}.role-badge,.status-badge{display:inline-flex;padding:5px 9px;border-radius:20px;font-size:9px;font-weight:800}.role-badge{background:#edf5fc;color:#2878c9}.status-badge.active{background:#eaf7f0;color:#21845e}.status-badge.inactive{background:#f2f3f5;color:#7d8793}.user-actions{display:flex;gap:7px}.user-actions button{height:31px;padding:0 9px;border:1px solid #dfe6ed;border-radius:8px;background:#fff;font-size:9px}.empty-users{padding:22px;text-align:center;color:#8491a1;font-size:10px}
    @media(max-width:820px){#configuracion .panel,#usuarios .panel{padding:18px}.settings-grid,.user-form{grid-template-columns:1fr}.fuel-price-row{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 38px;gap:8px;padding:10px}.settings-footer{align-items:stretch;flex-direction:column}.settings-footer .pin-field,.settings-footer .primary,.user-toolbar input,.user-toolbar .primary{width:100%}.user-toolbar{align-items:stretch;flex-direction:column}}
  `;
  document.head.appendChild(style);

  const esc = value => { const el = document.createElement('span'); el.textContent = value == null ? '' : String(value); return el.innerHTML; };
  const isAdmin = () => Boolean(session && session.rol === 'Administrador');

  function updateVersion() {
    const meta = document.querySelector('.sidebar-meta');
    if (meta) meta.innerHTML = `<span>Versión <strong>${APP_VERSION}</strong></span>`;
    const footer = document.querySelector('.login-footer');
    if (footer?.lastElementChild) footer.lastElementChild.textContent = `Versión ${APP_VERSION}`;
  }

  function placeLogout() {
    const button = document.getElementById('logout-button');
    const user = document.getElementById('logged-user');
    const actions = document.querySelector('.header-actions');
    if (!button || !user || !actions) return;
    if (matchMedia('(max-width:820px)').matches) {
      button.className = 'logout-button'; button.innerHTML = '<span>↪</span><span>Salir</span>'; actions.appendChild(button);
    } else {
      button.className = 'sidebar-logout'; button.innerHTML = '<span aria-hidden="true">↪</span>'; button.setAttribute('aria-label','Cerrar sesión'); button.title='Cerrar sesión'; user.insertAdjacentElement('afterend',button);
    }
  }

  updateVersion(); placeLogout(); window.addEventListener('resize', placeLogout);

  const originalCalculate = typeof calculateTotal === 'function' ? calculateTotal : null;
  function calculateFuelPrice() {
    const gallons = Number(document.querySelector('#fuel-form [name="galones"]')?.value) || 0;
    const type = document.getElementById('fuel-type')?.value || '';
    const prices = state.config?.precios_combustible || {};
    const price = Number(prices[type]) || Number(state.config?.precio_galon_dop) || 0;
    if (document.getElementById('fuel-price')) document.getElementById('fuel-price').value = price || '';
    if (document.getElementById('fuel-total')) document.getElementById('fuel-total').textContent = money(gallons * price);
  }
  if (typeof calculateTotal === 'function') calculateTotal = calculateFuelPrice;

  const originalRenderTypes = typeof renderFuelTypes === 'function' ? renderFuelTypes : null;
  function renderAdvancedFuelTypes() {
    const select = document.getElementById('fuel-type');
    if (!select) return;
    const current = select.value;
    const types = Array.isArray(state.config?.tipos_combustible) ? state.config.tipos_combustible : ['Gasolina','Diésel'];
    select.innerHTML = types.map(type => `<option value="${esc(type)}">${esc(type)}</option>`).join('');
    if (types.includes(current)) select.value = current;
    calculateFuelPrice();
  }
  if (typeof renderFuelTypes === 'function') renderFuelTypes = renderAdvancedFuelTypes;

  function buildConfigurationUI() {
    const panel = document.querySelector('#configuracion .panel');
    if (!panel) return;
    const config = state.config || {};
    const types = Array.isArray(config.tipos_combustible) ? config.tipos_combustible : String(config.tipos_combustible || 'Gasolina,Diésel').split(',').map(v => v.trim()).filter(Boolean);
    let prices = config.precios_combustible || {};
    if (typeof prices === 'string') { try { prices = JSON.parse(prices); } catch { prices = {}; } }

    panel.innerHTML = `<div class="admin-section-head"><span class="admin-section-icon">⚙</span><div><h3>Parámetros generales</h3><p>Administra unidades y precios por tipo de combustible.</p></div></div>
      <div class="settings-grid"><label>Moneda<select id="setting-moneda"><option value="DOP">Peso dominicano (DOP)</option></select></label><label>Unidad de combustible<select id="setting-unidad-combustible"><option value="galon">Galón</option><option value="litro">Litro</option></select></label><label>Unidad de distancia<select id="setting-unidad-distancia"><option value="kilometro">Kilómetro</option><option value="milla">Milla</option></select></label><label>Precio general de respaldo (DOP)<input id="setting-fuel-price" type="number" min="0.01" step="0.01" value="${esc(Number(config.precio_galon_dop)||'')}"></label></div>
      <h4 class="settings-subtitle">PRECIOS POR TIPO DE COMBUSTIBLE</h4><div id="fuel-price-editor" class="fuel-price-editor">${types.map(type => `<div class="fuel-price-row"><label>Tipo de combustible<input class="fuel-type-name" value="${esc(type)}"></label><label>Precio por unidad (DOP)<input class="fuel-type-price" type="number" min="0.01" step="0.01" value="${esc(Number(prices[type] || config.precio_galon_dop)||'')}"></label><button type="button" class="remove-fuel" title="Eliminar">×</button></div>`).join('')}</div>
      <button type="button" id="add-fuel-type" class="add-fuel-row">＋ Agregar tipo de combustible</button>
      <div class="settings-footer"><label class="pin-field">Confirmación administrativa<input id="admin-pin" type="password" minlength="8" placeholder="Ingresa tu PIN administrativo"></label><button type="button" id="save-settings" class="primary">Guardar configuración <span>→</span></button></div><p id="settings-status" class="muted settings-status"></p>`;

    panel.querySelector('#setting-unidad-combustible').value = config.unidad_combustible || 'galon';
    panel.querySelector('#setting-unidad-distancia').value = config.unidad_distancia || 'kilometro';
    panel.querySelectorAll('.remove-fuel').forEach(button => button.addEventListener('click', () => button.closest('.fuel-price-row').remove()));
    panel.querySelector('#add-fuel-type').addEventListener('click', () => {
      const row = document.createElement('div'); row.className='fuel-price-row';
      row.innerHTML='<label>Tipo de combustible<input class="fuel-type-name" placeholder="Ej. GLP"></label><label>Precio por unidad (DOP)<input class="fuel-type-price" type="number" min="0.01" step="0.01"></label><button type="button" class="remove-fuel" title="Eliminar">×</button>'; 
      panel.querySelector('#fuel-price-editor').appendChild(row); row.querySelector('.remove-fuel').addEventListener('click',()=>row.remove()); row.querySelector('.fuel-type-name').focus();
    });
    panel.querySelector('#save-settings').addEventListener('click', saveConfiguration);
  }

  async function saveConfiguration() {
    if (!isAdmin()) return toast('Solo un administrador puede cambiar la configuración');
    const panel = document.querySelector('#configuracion .panel');
    const fallback = Number(panel.querySelector('#setting-fuel-price').value);
    const pin = panel.querySelector('#admin-pin').value;
    const unidadCombustible = panel.querySelector('#setting-unidad-combustible').value;
    const unidadDistancia = panel.querySelector('#setting-unidad-distancia').value;
    const types=[]; const prices={};
    panel.querySelectorAll('.fuel-price-row').forEach(row=>{
      const name=row.querySelector('.fuel-type-name').value.trim(); const price=Number(row.querySelector('.fuel-type-price').value);
      if(name){types.push(name); if(price>0)prices[name]=price;}
    });
    const normalized=types.map(v=>v.toLowerCase());
    if(!(fallback>0)||!types.length||types.some(type=>!(prices[type]>0))) return toast('Revisa el precio general y asigna un precio válido a cada combustible');
    if(new Set(normalized).size!==normalized.length) return toast('No puede haber tipos de combustible duplicados');
    try {
      await apiPost({action:'guardarConfiguracion',adminPin:pin,configuracion:{precio_galon_dop:fallback,tipos_combustible:types,precios_combustible:prices,moneda:'DOP',unidad_combustible:unidadCombustible,unidad_distancia:unidadDistancia}});
      state.config={...state.config,precio_galon_dop:fallback,tipos_combustible:types,precios_combustible:prices,moneda:'DOP',unidad_combustible:unidadCombustible,unidad_distancia:unidadDistancia}; save();
      panel.querySelector('#admin-pin').value=''; panel.querySelector('#settings-status').textContent='Configuración enviada al servidor.';
      renderAdvancedFuelTypes(); toast('Configuración enviada al servidor');
    } catch { toast('No se pudo guardar la configuración'); }
  }

  let adminUsers=[];
  function buildUsersUI(){
    const panel=document.querySelector('#usuarios .panel'); if(!panel)return;
    panel.innerHTML=`<div class="admin-section-head"><span class="admin-section-icon">♙</span><div><h3>Usuarios autorizados</h3><p>Administra las cuentas y sus permisos de acceso.</p></div></div><div class="user-toolbar"><input id="user-search" type="search" placeholder="Buscar por nombre o correo"><button type="button" id="show-user-form" class="primary">＋ Agregar usuario</button></div><form id="user-form" class="user-form hidden"><label>Nombre completo<input name="nombre" required></label><label>Correo electrónico<input name="correo" type="email" required></label><label>Rol<select name="rol"><option>Administrador</option><option>Conductor</option><option>Auditor</option></select></label><div class="user-form-actions"><button type="button" id="cancel-user" class="secondary">Cancelar</button><button type="submit" class="primary">Guardar usuario</button></div></form><p id="users-load-status" class="users-load-status">Preparando lista…</p><div id="users-table-wrap" class="users-table-wrap"><div class="empty-users">Cargando usuarios…</div></div>`;
    panel.querySelector('#show-user-form').addEventListener('click',()=>{const form=panel.querySelector('#user-form'); form.reset(); delete form.dataset.editId; form.querySelector('[name="correo"]').disabled=false; form.classList.remove('hidden');});
    panel.querySelector('#cancel-user').addEventListener('click',()=>panel.querySelector('#user-form').classList.add('hidden')); panel.querySelector('#user-search').addEventListener('input',renderUsers); panel.querySelector('#user-form').addEventListener('submit',saveUser); loadUsers();
  }
  async function loadUsers(){const status=document.getElementById('users-load-status'); const wrap=document.getElementById('users-table-wrap'); if(!isAdmin()||!wrap)return; try{const r=await apiGet('usuarios',{credential:session.credential}); if(!r.ok)throw new Error(r.error||'No autorizado'); adminUsers=r.datos||[];renderUsers();if(status)status.textContent=`${adminUsers.length} usuario(s) cargado(s) desde la hoja Usuarios.`;}catch(e){if(status){status.className='users-load-status error';status.textContent=`${e.message||'No se pudieron cargar los usuarios.'} Verifica que el backend esté actualizado y desplegado.`;}wrap.innerHTML='<div class="empty-users">No fue posible cargar la lista.</div>';}}
  function renderUsers(){const wrap=document.getElementById('users-table-wrap');if(!wrap)return;const q=(document.getElementById('user-search')?.value||'').toLowerCase();const rows=adminUsers.filter(u=>`${u.nombre||''} ${u.correo||''} ${u.rol||''}`.toLowerCase().includes(q));wrap.innerHTML=`<table class="users-table"><thead><tr><th>Usuario</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${rows.map(u=>{const inactive=String(u.activo).toLowerCase()==='false';return `<tr><td>${esc(u.nombre||'Sin nombre')}</td><td>${esc(u.correo||'')}</td><td><span class="role-badge">${esc(u.rol||'Sin rol')}</span></td><td><span class="status-badge ${inactive?'inactive':'active'}">${inactive?'Inactivo':'Activo'}</span></td><td><div class="user-actions"><button type="button" data-edit="${esc(u.id||'')}" data-email="${esc(u.correo||'')}">Editar</button><button type="button" data-toggle="${esc(u.id||'')}" data-email="${esc(u.correo||'')}" data-active="${inactive}">${inactive?'Activar':'Desactivar'}</button></div></td></tr>`;}).join('')||'<tr><td colspan="5" class="empty-users">Sin resultados.</td></tr>'}</tbody></table>`;wrap.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editUser(b.dataset.edit,b.dataset.email));wrap.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>toggleUser(b.dataset.email,b.dataset.active==='true'));}
  function editUser(id,email){const u=adminUsers.find(x=>(id&&String(x.id)===String(id))||String(x.correo).toLowerCase()===String(email).toLowerCase());const f=document.getElementById('user-form');if(!u||!f)return;f.dataset.editId=u.id||'';f.querySelector('[name="nombre"]').value=u.nombre||'';f.querySelector('[name="correo"]').value=u.correo||'';f.querySelector('[name="correo"]').disabled=true;f.querySelector('[name="rol"]').value=u.rol||'Conductor';f.classList.remove('hidden');}
  async function saveUser(e){e.preventDefault();if(!isAdmin())return;const f=e.currentTarget,p={action:'guardarUsuario',id:f.dataset.editId||'',nombre:f.querySelector('[name="nombre"]').value.trim(),correo:f.querySelector('[name="correo"]').value.trim().toLowerCase(),rol:f.querySelector('[name="rol"]').value,activo:true};if(!p.nombre||!p.correo)return toast('Completa nombre y correo');try{await apiPost(p);f.reset();delete f.dataset.editId;f.querySelector('[name="correo"]').disabled=false;f.classList.add('hidden');toast('Usuario enviado al servidor');setTimeout(loadUsers,1200);}catch{toast('No se pudo guardar el usuario');}}
  async function toggleUser(email,nextActive){const u=adminUsers.find(x=>String(x.correo).toLowerCase()===String(email).toLowerCase());if(!u)return;try{await apiPost({action:'guardarUsuario',id:u.id||'',nombre:u.nombre||'',correo:u.correo||'',rol:u.rol||'Conductor',activo:nextActive});toast(nextActive?'Usuario activado':'Usuario desactivado');setTimeout(loadUsers,1200);}catch{toast('No se pudo cambiar el estado');}}

  function initializeAdminUI(){placeLogout();updateVersion();if(!isAdmin())return;buildConfigurationUI();buildUsersUI();renderAdvancedFuelTypes();}
  if(typeof enterApplication==='function'){const original=enterApplication;enterApplication=function(){original();initializeAdminUI();};}
  if(typeof syncFromSheet==='function'){const original=syncFromSheet;syncFromSheet=async function(){await original();updateVersion();if(isAdmin()){buildConfigurationUI();loadUsers();renderAdvancedFuelTypes();}};}
})();
