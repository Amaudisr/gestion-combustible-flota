(() => {
  const APP_VERSION = '1.2.0';
  const style = document.createElement('style');
  style.textContent = `
    .sidebar{overflow-y:auto;overscroll-behavior:contain}.sidebar-bottom{flex:0 0 auto}.logged-user{align-items:flex-start}.logged-user>div{flex:1;min-width:0}.logged-user strong,.logged-user small{overflow:visible;text-overflow:clip;white-space:normal;overflow-wrap:anywhere;line-height:1.4}.sidebar-meta{flex-shrink:0}
    #usuarios .users-load-status{margin:10px 0;color:#8491a1;font-size:10px;line-height:1.5}.users-load-status.error{color:#ae5d4c}.users-table-wrap{min-height:54px}.user-actions button{border-radius:8px;font-size:9px;font-weight:700}
    @media(max-height:760px){.sidebar{padding-top:14px}.sidebar .brand{margin-bottom:16px}.sidebar .nav-button{min-height:40px}.admin-caption{margin-top:14px}.sidebar-tip{margin-bottom:8px;padding:9px}.logged-user{padding:9px 5px}}
  `;
  document.head.appendChild(style);

  const escapeHtml = value => {
    const node = document.createElement('span');
    node.textContent = value == null ? '' : String(value);
    return node.innerHTML;
  };

  function updateVersion() {
    const sidebarMeta = document.querySelector('.sidebar-meta');
    if (sidebarMeta) sidebarMeta.innerHTML = `<span>Versión <strong>${APP_VERSION}</strong></span><span class="sidebar-online"><i></i> En línea</span>`;
    const loginFooter = document.querySelector('.login-footer');
    if (loginFooter?.lastElementChild) loginFooter.lastElementChild.textContent = `Versión ${APP_VERSION}`;
  }
  updateVersion();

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
      <h4 class="settings-subtitle">PRECIOS POR TIPO DE COMBUSTIBLE</h4><div id="fuel-price-editor" class="fuel-price-editor">${types.map(type => `<div class="fuel-price-row"><label>Tipo de combustible<input class="fuel-type-name" value="${escapeHtml(type)}"></label><label>Precio por galón (DOP)<input class="fuel-type-price" type="number" min="0.01" step="0.01" value="${escapeHtml(Number(prices[type] || config.precio_galon_dop) || '')}"></label><button type="button" class="remove-fuel" title="Eliminar tipo">×</button></div>`).join('')}</div>
      <button type="button" id="add-fuel-type" class="add-fuel-row">＋ Agregar tipo de combustible</button>
      <div class="settings-footer"><label class="pin-field">Confirmación administrativa<input id="admin-pin" type="password" minlength="8" placeholder="Ingresa tu PIN administrativo"></label><button type="button" id="save-settings" class="primary">Guardar configuración <span>→</span></button></div><p id="settings-status" class="muted settings-status"></p>`;

    panel.querySelectorAll('.remove-fuel').forEach(button => button.addEventListener('click', () => button.closest('.fuel-price-row').remove()));
    panel.querySelector('#add-fuel-type')?.addEventListener('click', () => {
      const row = document.createElement('div');
      row.className = 'fuel-price-row';
      row.innerHTML = '<label>Tipo de combustible<input class="fuel-type-name" placeholder="Ej. GLP"></label><label>Precio por galón (DOP)<input class="fuel-type-price" type="number" min="0.01" step="0.01"></label><button type="button" class="remove-fuel" title="Eliminar tipo">×</button>';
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
      // El backend requiere la credencial Google también para listar la hoja Usuarios.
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
    panel.querySelector('#users-retry')?.addEventListener('click', loadUsers);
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
    if (!isAdmin()) return;
    buildConfigurationUI();
    buildUsersUI();
  }

  if (typeof enterApplication === 'function') {
    const originalEnterApplication = enterApplication;
    enterApplication = function() { originalEnterApplication(); updateVersion(); initializeAdminUI(); };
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
