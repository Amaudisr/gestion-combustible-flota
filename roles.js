(() => {
  const APP_VERSION = '1.2.1';
  const style = document.createElement('style');
  style.textContent = `
    /* Sidebar: usuario y cierre de sesión */
    .sidebar{overflow-y:auto;overscroll-behavior:contain}.sidebar-bottom{flex:0 0 auto;padding-bottom:8px}.logged-user{align-items:center;gap:10px;padding:13px 5px 10px}.logged-user>div{flex:1;min-width:0}.logged-user strong,.logged-user small{display:block;overflow:visible;text-overflow:clip;white-space:normal;overflow-wrap:anywhere;line-height:1.45}.sidebar-logout{width:34px;height:34px;display:grid;place-items:center;flex:none;padding:0;border:1px solid #ffffff20;border-radius:10px;background:#ffffff0b;color:#b9ccdc;font-size:17px;transition:background .16s,color .16s,transform .16s}.sidebar-logout:hover{background:#ffffff18;color:#fff;transform:translateY(-1px)}.sidebar-meta{justify-content:flex-start;padding-top:9px}.sidebar-meta .sidebar-online{display:none!important}.header-actions .logout-button{display:none}

    /* Administración: paneles limpios y alineados */
    #configuracion,#usuarios{max-width:1180px}#configuracion .page-section-title,#usuarios .page-section-title{min-height:56px;margin:0 0 18px;padding-bottom:13px;align-items:flex-end;border-bottom:1px solid #e3e9ef}#configuracion .page-section-title h2,#usuarios .page-section-title h2{font-size:23px;letter-spacing:-.6px}#configuracion .panel,#usuarios .panel{padding:24px;border:1px solid #e3e8ef;border-radius:16px;background:#fff;box-shadow:0 10px 28px rgba(23,43,70,.06)}
    .admin-section-head{display:flex;align-items:center;gap:12px;padding-bottom:17px;border-bottom:1px solid #edf1f5}.admin-section-icon{width:40px;height:40px;display:grid;place-items:center;flex:none;border-radius:12px;background:#edf4fb;color:#2878c9;font-size:18px}.admin-section-head h3{margin:0 0 4px;color:#263a51;font-size:15px}.admin-section-head p{margin:0;color:#8794a5;font-size:11px;line-height:1.5}

    /* Configuración y catálogo de precios */
    .settings-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 18px;margin:18px 0}.settings-grid label,.fuel-price-row label,.settings-footer .pin-field,.user-form label{display:flex;flex-direction:column;gap:7px;color:#53647a;font-size:10px;font-weight:700;line-height:1.4}.settings-grid input,.fuel-price-row input,.user-form input,.user-form select{height:42px;border:1px solid #dfe6ed;border-radius:9px;background:#fff;color:#304258;font-size:11px}.settings-grid input[readonly]{background:#f5f7f9;color:#728196}.settings-subtitle{margin:22px 0 10px;color:#8492a2;font-size:9px;font-weight:800;letter-spacing:1.2px}.fuel-price-editor{display:grid;gap:9px}.fuel-price-row{display:grid;grid-template-columns:minmax(160px,1fr) minmax(160px,220px) 40px;align-items:end;gap:11px;padding:12px;border:1px solid #e7edf3;border-radius:11px;background:#fafcfe}.fuel-price-row .remove-fuel{width:40px;height:42px;border:1px solid #efdfda;border-radius:9px;background:#fff8f6;color:#ae6b57;font-size:18px}.fuel-price-row .remove-fuel:hover{background:#fff0eb}.add-fuel-row{min-height:38px;margin-top:10px;padding:0 12px;border:1px dashed #cbdceb;border-radius:9px;background:#f8fbfe;color:#2e74b4;font-size:10px;font-weight:800}.add-fuel-row:hover{background:#eef6fd}.settings-footer{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-top:19px;padding-top:17px;border-top:1px solid #edf1f5}.settings-footer .pin-field{width:min(420px,100%);margin:0}.settings-footer .primary{min-height:41px;white-space:nowrap}.settings-status{min-height:18px;margin:11px 0 0!important}

    /* Usuarios */
    .user-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:17px 0 12px}.user-toolbar input{width:min(380px,100%);height:41px}.user-toolbar .primary{min-height:40px;white-space:nowrap}.user-form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding:16px;margin:0 0 14px;border:1px solid #e3e9ef;border-radius:12px;background:#f8fafc}.user-form-actions{grid-column:1/-1;display:flex;justify-content:flex-end;gap:9px}.users-load-status{margin:9px 0;color:#8491a1;font-size:10px;line-height:1.5}.users-load-status.error{color:#ae5d4c}.users-table-wrap{min-height:58px;overflow:auto;border:1px solid #e4eaf0;border-radius:12px;background:#fff}.users-table{width:100%;min-width:650px;border-collapse:collapse}.users-table th,.users-table td{height:49px;padding:10px 12px;border-bottom:1px solid #edf1f5;text-align:left;vertical-align:middle;line-height:1.4}.users-table th{background:#f8fafc;color:#7a899a;font-size:9px;font-weight:800;letter-spacing:.4px;text-transform:uppercase}.users-table td{color:#40536a;font-size:10px}.users-table tr:last-child td{border-bottom:0}.role-badge,.status-badge{display:inline-flex;align-items:center;padding:5px 9px;border-radius:20px;font-size:9px;font-weight:800}.role-badge{background:#edf5fc;color:#2878c9}.status-badge.active{background:#eaf7f0;color:#21845e}.status-badge.inactive{background:#f2f3f5;color:#7d8793}.user-actions{display:flex;gap:7px}.user-actions button{height:31px;padding:0 9px;border:1px solid #dfe6ed;border-radius:8px;background:#fff;color:#526278;font-size:9px;font-weight:700}.user-actions button:hover{background:#f6f9fc}.user-actions button.danger{border-color:#efddd6;color:#b0644f}.empty-users{padding:22px;text-align:center;color:#8491a1;font-size:10px}
    @media(max-width:820px){#configuracion .panel,#usuarios .panel{padding:18px}.settings-grid,.user-form{grid-template-columns:1fr}.fuel-price-row{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 38px;gap:8px;padding:10px}.fuel-price-row .remove-fuel{width:38px}.settings-footer{align-items:stretch;flex-direction:column}.settings-footer .pin-field{width:100%}.settings-footer .primary{width:100%}.user-toolbar{align-items:stretch;flex-direction:column}.user-toolbar input,.user-toolbar .primary{width:100%}}
    @media(max-width:520px){.fuel-price-row{grid-template-columns:1fr 38px}.fuel-price-row label:first-child{grid-column:1/-1}.fuel-price-row .remove-fuel{grid-column:2;grid-row:2}.user-form-actions{grid-column:1}.sidebar-logout{width:32px;height:32px}}
    @media(max-height:760px){.sidebar{padding-top:14px}.sidebar .brand{margin-bottom:16px}.sidebar .nav-button{min-height:40px}.admin-caption{margin-top:14px}.sidebar-tip{margin-bottom:7px;padding:9px}.logged-user{padding:9px 5px 8px}}
  `;
  document.head.appendChild(style);

  const escapeHtml = value => {
    const node = document.createElement('span');
    node.textContent = value == null ? '' : String(value);
    return node.innerHTML;
  };

  function updateVersion() {
    const sidebarMeta = document.querySelector('.sidebar-meta');
    if (sidebarMeta) sidebarMeta.innerHTML = `<span>Versión <strong>${APP_VERSION}</strong></span>`;
    const loginFooter = document.querySelector('.login-footer');
    if (loginFooter?.lastElementChild) loginFooter.lastElementChild.textContent = `Versión ${APP_VERSION}`;
  }

  function placeLogoutButton() {
    const button = document.getElementById('logout-button');
    const user = document.getElementById('logged-user');
    const actions = document.querySelector('.header-actions');
    if (!button || !user || !actions) return;

    button.classList.add('sidebar-logout');
    button.setAttribute('aria-label', 'Cerrar sesión');
    button.setAttribute('title', 'Cerrar sesión');
    button.innerHTML = '<span aria-hidden="true">↪</span>';

    if (window.matchMedia('(max-width: 820px)').matches) {
      button.classList.remove('sidebar-logout');
      button.innerHTML = '<span aria-hidden="true">↪</span><span class="logout-label">Salir</span>';
      button.setAttribute('aria-label', 'Cerrar sesión');
      actions.appendChild(button);
    } else {
      user.insertAdjacentElement('afterend', button);
    }
  }

  updateVersion();
  placeLogoutButton();
  window.addEventListener('resize', placeLogoutButton);

  const roles = [
    { name: 'Administrador', summary: 'Control total de configuración y operaciones.', permissions: ['Administrar vehículos', 'Cambiar configuración', 'Consultar informes', 'Administrar usuarios'] },
    { name: 'Conductor', summary: 'Registra cargas y consulta la operación asignada.', permissions: ['Registrar cargas', 'Adjuntar comprobantes', 'Consultar vehículos asignados', 'Sin permisos administrativos'] },
    { name: 'Auditor', summary: 'Consulta información para revisión y seguimiento.', permissions: ['Consultar cargas e informes', 'Revisar comprobantes', 'No puede registrar cargas', 'Solo tiene acceso de lectura'] }
  ];
  const roleContainer = document.getElementById('role-cards');
  if (roleContainer) roleContainer.innerHTML = roles.map(role => `<article class="role-card"><h3>${escapeHtml(role.name)}</h3><p class="muted">${escapeHtml(role.summary)}</p><ul>${role.permissions.map(permission => `<li>${escapeHtml(permission)}</li>`).join('')}</ul></article>`).join('');

  let adminUsers = [];
  const isAdmin = () => Boolean(session && session.rol === 'Administrador');

  function buildConfigurationUI() {
    const panel = document.querySelector('#configuracion .panel');
    if (!panel) return;
    const config = state.config || {};
    const types = Array.isArray(config.tipos_combustible) ? config.tipos_combustible : String(config.tipos_combustible || 'Gasolina,Diésel').split(',').map(value => value.trim()).filter(Boolean);
    let prices = config.precios_combustible || {};
    if (typeof prices === 'string') { try { prices = JSON.parse(prices); } catch { prices = {}; } }

    panel.innerHTML = `<div class="admin-section-head"><span class="admin-section-icon">⚙</span><div><h3>Parámetros generales</h3><p>Actualiza las unidades y los precios utilizados por la operación.</p></div></div>
      <div class="settings-grid"><label>Moneda<input value="Peso dominicano (DOP)" readonly></label><label>Unidad de combustible<input value="Galón" readonly></label><label>Unidad de distancia<input value="Kilómetro" readonly></label><label>Precio general de respaldo (DOP)<input id="setting-fuel-price" type="number" min="0.01" step="0.01" value="${escapeHtml(Number(config.precio_galon_dop) || '')}"></label></div>
      <h4 class="settings-subtitle">PRECIOS POR TIPO DE COMBUSTIBLE</h4><div id="fuel-price-editor" class="fuel-price-editor">${types.map(type => `<div class="fuel-price-row"><label>Tipo de combustible<input class="fuel-type-name" value="${escapeHtml(type)}"></label><label>Precio por galón (DOP)<input class="fuel-type-price" type="number" min="0.01" step="0.01" value="${escapeHtml(Number(prices[type] || config.precio_galon_dop) || '')}"></label><button type="button" class="remove-fuel" title="Eliminar tipo" aria-label="Eliminar ${escapeHtml(type)}">×</button></div>`).join('')}</div>
      <button type="button" id="add-fuel-type" class="add-fuel-row">＋ Agregar tipo de combustible</button>
      <div class="settings-footer"><label class="pin-field">Confirmación administrativa<input id="admin-pin" type="password" minlength="8" placeholder="Ingresa tu PIN administrativo"></label><button type="button" id="save-settings" class="primary">Guardar configuración <span>→</span></button></div><p id="settings-status" class="muted settings-status"></p>`;

    panel.querySelectorAll('.remove-fuel').forEach(button => button.addEventListener('click', () => button.closest('.fuel-price-row').remove()));
    panel.querySelector('#add-fuel-type')?.addEventListener('click', () => {
      const row = document.createElement('div');
      row.className = 'fuel-price-row';
      row.innerHTML = '<label>Tipo de combustible<input class="fuel-type-name" placeholder="Ej. GLP"></label><label>Precio por galón (DOP)<input class="fuel-type-price" type="number" min="0.01" step="0.01"></label><button type="button" class="remove-fuel" title="Eliminar tipo" aria-label="Eliminar tipo">×</button>';
      panel.querySelector('#fuel-price-editor').appendChild(row);
      row.querySelector('.remove-fuel').addEventListener('click', () => row.remove());
      row.querySelector('.fuel-type-name').focus();
    });
    panel.querySelector('#save-settings')?.addEventListener('click', saveConfiguration);
  }

  async function saveConfiguration() {
    if (!isAdmin()) return toast('Solo un administrador puede cambiar la configuración');
    const panel = document.querySelector('#configuracion .panel');
    const fallback = Number(panel.querySelector('#setting-fuel-price').value);
    const pin = panel.querySelector('#admin-pin').value;
    const types = [];
    const prices = {};
    panel.querySelectorAll('.fuel-price-row').forEach(row => {
      const name = row.querySelector('.fuel-type-name').value.trim();
      const price = Number(row.querySelector('.fuel-type-price').value);
      if (name) { types.push(name); if (price > 0) prices[name] = price; }
    });
    if (!(fallback > 0) || !types.length || types.some(type => !(prices[type] > 0))) return toast('Revisa el precio general y asigna un precio válido a cada combustible');
    try {
      await apiPost({ action: 'guardarConfiguracion', adminPin: pin, configuracion: { precio_galon_dop: fallback, tipos_combustible: types, precios_combustible: prices, moneda: 'DOP', unidad_combustible: 'galon', unidad_distancia: 'kilometro' } });
      state.config = { ...state.config, precio_galon_dop: fallback, tipos_combustible: types, precios_combustible: prices, moneda: 'DOP', unidad_combustible: 'galon', unidad_distancia: 'kilometro' };
      save();
      panel.querySelector('#admin-pin').value = '';
      panel.querySelector('#settings-status').textContent = 'Solicitud enviada. La vista se actualizará al sincronizar.';
      renderAll();
      toast('Solicitud de configuración enviada');
    } catch { toast('No se pudo enviar la configuración'); }
  }

  function renderUsersTable() {
    const wrap = document.getElementById('users-table-wrap');
    if (!wrap) return;
    const search = (document.getElementById('user-search')?.value || '').trim().toLowerCase();
    const rows = adminUsers.filter(user => `${user.nombre || ''} ${user.correo || ''} ${user.rol || ''}`.toLowerCase().includes(search));
    wrap.innerHTML = `<table class="users-table"><thead><tr><th>Usuario</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${rows.map(user => {
      const inactive = String(user.activo).toLowerCase() === 'false';
      return `<tr><td>${escapeHtml(user.nombre || 'Sin nombre')}</td><td>${escapeHtml(user.correo || '')}</td><td><span class="role-badge">${escapeHtml(user.rol || 'Sin rol')}</span></td><td><span class="status-badge ${inactive ? 'inactive' : 'active'}">${inactive ? 'Inactivo' : 'Activo'}</span></td><td><div class="user-actions"><button type="button" data-edit-user="${escapeHtml(user.id || '')}" data-user-email="${escapeHtml(user.correo || '')}">Editar</button><button type="button" class="danger" data-toggle-user="${escapeHtml(user.id || '')}" data-user-email="${escapeHtml(user.correo || '')}" data-next-active="${inactive}">${inactive ? 'Activar' : 'Desactivar'}</button></div></td></tr>`;
    }).join('') || '<tr><td colspan="5" class="empty-users">No hay usuarios que coincidan con la búsqueda.</td></tr>'}</tbody></table>`;
    wrap.querySelectorAll('[data-edit-user]').forEach(button => button.addEventListener('click', () => editUser(button.dataset.editUser, button.dataset.userEmail)));
    wrap.querySelectorAll('[data-toggle-user]').forEach(button => button.addEventListener('click', () => toggleUser(button.dataset.userEmail, button.dataset.nextActive === 'true')));
  }

  async function loadUsers() {
    const wrap = document.getElementById('users-table-wrap');
    const status = document.getElementById('users-load-status');
    if (!isAdmin() || !wrap) return;
    if (status) { status.className = 'users-load-status'; status.textContent = 'Consultando usuarios autorizados…'; }
    try {
      const result = await apiGet('usuarios', { credential: session.credential });
      if (!result.ok) throw new Error(result.error || 'El servidor no pudo devolver los usuarios.');
      adminUsers = Array.isArray(result.datos) ? result.datos : [];
      renderUsersTable();
      if (status) status.textContent = adminUsers.length ? `${adminUsers.length} usuario(s) cargado(s) desde la hoja Usuarios.` : 'La hoja Usuarios no contiene usuarios todavía.';
    } catch (error) {
      if (status) { status.className = 'users-load-status error'; status.textContent = `${error.message || 'No se pudieron cargar los usuarios.'} Verifica que Apps Script esté actualizado y desplegado como nueva versión.`; }
      wrap.innerHTML = '<div class="empty-users">No fue posible cargar la lista. Revisa la implementación del backend y vuelve a intentar.</div>';
    }
  }

  function buildUsersUI() {
    const panel = document.querySelector('#usuarios .panel');
    if (!panel) return;
    panel.innerHTML = `<div class="admin-section-head"><span class="admin-section-icon">♙</span><div><h3>Usuarios autorizados</h3><p>Administra las cuentas y sus permisos para acceder a la plataforma.</p></div></div>
      <div class="user-toolbar"><input id="user-search" type="search" placeholder="Buscar por nombre o correo"><button type="button" id="show-user-form" class="primary">＋ Agregar usuario</button></div>
      <form id="user-form" class="user-form hidden"><label>Nombre completo<input name="nombre" required placeholder="Nombre del usuario"></label><label>Correo electrónico<input name="correo" type="email" required placeholder="usuario@gmail.com"></label><label>Rol<select name="rol"><option>Administrador</option><option>Conductor</option><option>Auditor</option></select></label><div class="user-form-actions"><button type="button" id="cancel-user" class="secondary">Cancelar</button><button type="submit" class="primary">Guardar usuario</button></div></form>
      <p id="users-load-status" class="users-load-status" role="status">Preparando lista de usuarios…</p><div id="users-table-wrap" class="users-table-wrap"><div class="empty-users">Cargando usuarios…</div></div>`;
    panel.querySelector('#show-user-form').addEventListener('click', () => {
      const form = panel.querySelector('#user-form');
      form.reset(); delete form.dataset.editId;
      form.querySelector('[name="correo"]').disabled = false;
      form.classList.remove('hidden');
      form.querySelector('[name="nombre"]').focus();
    });
    panel.querySelector('#cancel-user').addEventListener('click', () => { panel.querySelector('#user-form').reset(); panel.querySelector('#user-form').classList.add('hidden'); });
    panel.querySelector('#user-search').addEventListener('input', renderUsersTable);
    panel.querySelector('#user-form').addEventListener('submit', saveUser);
    loadUsers();
  }

  function editUser(id, email) {
    const user = adminUsers.find(item => (id && String(item.id) === String(id)) || String(item.correo).toLowerCase() === String(email).toLowerCase());
    const form = document.getElementById('user-form');
    if (!user || !form) return;
    form.dataset.editId = user.id || '';
    form.querySelector('[name="nombre"]').value = user.nombre || '';
    form.querySelector('[name="correo"]').value = user.correo || '';
    form.querySelector('[name="correo"]').disabled = true;
    form.querySelector('[name="rol"]').value = user.rol || 'Conductor';
    form.classList.remove('hidden');
    form.querySelector('[name="nombre"]').focus();
  }

  async function saveUser(event) {
    event.preventDefault();
    if (!isAdmin()) return toast('Solo un administrador puede administrar usuarios');
    const form = event.currentTarget;
    const payload = { action: 'guardarUsuario', id: form.dataset.editId || '', nombre: form.querySelector('[name="nombre"]').value.trim(), correo: form.querySelector('[name="correo"]').value.trim().toLowerCase(), rol: form.querySelector('[name="rol"]').value, activo: true };
    if (!payload.nombre || !payload.correo) return toast('Completa el nombre y el correo electrónico');
    try {
      await apiPost(payload);
      form.reset(); delete form.dataset.editId;
      form.querySelector('[name="correo"]').disabled = false;
      form.classList.add('hidden');
      toast('Solicitud enviada; actualizando la lista…');
      setTimeout(loadUsers, 1200);
    } catch { toast('No se pudo enviar el usuario'); }
  }

  async function toggleUser(email, nextActive) {
    if (!isAdmin()) return toast('Solo un administrador puede administrar usuarios');
    const user = adminUsers.find(item => String(item.correo).toLowerCase() === String(email).toLowerCase());
    if (!user) return;
    try {
      await apiPost({ action: 'guardarUsuario', id: user.id || '', nombre: user.nombre || '', correo: user.correo || '', rol: user.rol || 'Conductor', activo: nextActive });
      toast(nextActive ? 'Solicitud de activación enviada' : 'Solicitud de desactivación enviada');
      setTimeout(loadUsers, 1200);
    } catch { toast('No se pudo cambiar el estado del usuario'); }
  }

  function initializeAdminUI() {
    placeLogoutButton();
    updateVersion();
    if (!isAdmin()) return;
    buildConfigurationUI();
    buildUsersUI();
  }

  if (typeof enterApplication === 'function') {
    const originalEnterApplication = enterApplication;
    enterApplication = function() { originalEnterApplication(); initializeAdminUI(); };
  }
  if (typeof syncFromSheet === 'function') {
    const originalSyncFromSheet = syncFromSheet;
    syncFromSheet = async function() {
      await originalSyncFromSheet();
      updateVersion();
      if (isAdmin()) { buildConfigurationUI(); loadUsers(); }
    };
  }
})();
