(() => {
  const style = document.createElement('style');
  style.textContent = `
    #configuracion,#usuarios{max-width:1180px}
    #configuracion .section-title,#usuarios .section-title{height:58px;margin:0 0 18px;padding-bottom:14px;align-items:flex-end;border-bottom:1px solid #e3e9ef}
    #configuracion .section-title h2,#usuarios .section-title h2{font-size:24px;letter-spacing:-.7px}
    #configuracion .panel,#usuarios .panel{padding:24px;border:1px solid #e3e8ef;border-radius:16px;box-shadow:0 10px 28px rgba(23,43,70,.07)}
    .admin-section-head{display:flex;align-items:center;gap:12px;padding-bottom:18px;border-bottom:1px solid #edf1f5}.admin-section-icon{width:40px;height:40px;display:grid;place-items:center;flex:none;border-radius:12px;background:#edf4fb;color:#2878c9;font-size:18px}.admin-section-head h3{margin:0 0 4px;font-size:15px}.admin-section-head p{margin:0;color:#8794a5;font-size:11px}
    .settings-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 18px;margin:18px 0}.settings-grid label,.fuel-price-editor label,.user-form label{display:flex;flex-direction:column;gap:7px;color:#53647a;font-size:10px;font-weight:700}.settings-grid input[readonly]{background:#f5f7f9}.settings-subtitle{margin:21px 0 10px;color:#8492a2;font-size:9px;font-weight:800;letter-spacing:1.25px}.fuel-price-editor{display:grid;gap:9px}.fuel-price-row{display:grid;grid-template-columns:minmax(140px,1fr) 190px 40px;align-items:end;gap:9px}.fuel-price-row input{height:41px}.remove-fuel{height:41px;border:1px solid #e7d9d3;border-radius:9px;background:#fff9f7;color:#b66d55}.add-fuel-row{height:39px;margin-top:10px;border:1px solid #dbe7f2;border-radius:9px;background:#f7fbff;color:#2e74b4;font-size:10px;font-weight:800}.settings-footer{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-top:18px;padding-top:17px;border-top:1px solid #edf1f5}.settings-footer .pin-field{width:min(420px,100%);margin:0}.settings-status{min-height:18px;margin:12px 0 0!important}.user-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:18px 0 14px}.user-toolbar input{width:min(360px,100%)}.user-form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding:16px;margin-bottom:14px;border:1px solid #e3e9ef;border-radius:12px;background:#f8fafc}.user-form-actions{grid-column:1/-1;display:flex;justify-content:flex-end;gap:9px}.users-table-wrap{overflow:auto;border:1px solid #e4eaf0;border-radius:12px}.users-table{width:100%;border-collapse:collapse;min-width:650px}.users-table th,.users-table td{height:50px;padding:10px 12px;border-bottom:1px solid #edf1f5;text-align:left}.users-table th{background:#f8fafc;color:#7a899a;font-size:9px;text-transform:uppercase}.users-table td{color:#40536a;font-size:10px}.users-table tr:last-child td{border-bottom:0}.role-badge,.status-badge{display:inline-flex;padding:5px 9px;border-radius:20px;font-size:9px;font-weight:800}.role-badge{background:#edf5fc;color:#2878c9}.status-badge.active{background:#eaf7f0;color:#21845e}.status-badge.inactive{background:#f2f3f5;color:#7d8793}.user-actions{display:flex;gap:7px}.user-actions button{height:32px;padding:0 9px;border:1px solid #dfe6ed;border-radius8px;background:#fff;color:#526278;font-size9px;font-weight750}.user-actions button.danger{border-color:#efddd6;color:#b0644f}.empty-users{padding:25px;text-align:center;color:#8491a1;font-size10px}
    @media(max-width:820px){.settings-grid,.user-form{grid-template-columns:1fr}.fuel-price-row{grid-template-columns:minmax(120px,1fr) 130px 40px}.settings-footer{align-items:stretch;flex-direction:column}.settings-footer .primary{width:100%}.user-toolbar{align-items:stretch;flex-direction:column}.user-toolbar input{width:100%}.user-toolbar .primary{width:100%}}
  `;
  document.head.appendChild(style);

  const escapeHtml = value => {
    const node = document.createElement('span');
    node.textContent = value == null ? '' : String(value);
    return node.innerHTML;
  };

  const roles = [
    { name: 'Administrador', summary: 'Control total de configuración y operaciones.', permissions: ['Administrar vehículos', 'Cambiar configuración', 'Consultar informes', 'Administrar usuarios'] },
    { name: 'Conductor', summary: 'Registra cargas y consulta la operación asignada.', permissions: ['Registrar cargas', 'Adjuntar comprobantes', 'Consultar vehículos asignados', 'Sin permisos administrativos'] },
    { name: 'Auditor', summary: 'Consulta información para revisión y seguimiento.', permissions: ['Consultar cargas e informes', 'Revisar comprobantes', 'No puede registrar cargas', 'Solo tiene acceso de lectura'] }
  ];

  const roleContainer = document.getElementById('role-cards');
  if (roleContainer) {
    roleContainer.innerHTML = roles.map(role => `
      <article class="role-card">
        <h3>${escapeHtml(role.name)}</h3>
        <p class="muted">${escapeHtml(role.summary)}</p>
        <ul>${role.permissions.map(permission => `<li>${escapeHtml(permission)}</li>`).join('')}</ul>
      </article>`).join('');
  }

  let adminUsers = [];

  function currentSessionIsAdmin() {
    return session && session.rol === 'Administrador';
  }

  function buildConfigurationUI() {
    const section = document.getElementById('configuracion');
    if (!section) return;
    const panel = section.querySelector('.panel');
    if (!panel) return;

    const config = state.config || {};
    const types = Array.isArray(config.tipos_combustible)
      ? config.tipos_combustible
      : (typeof config.tipos_combustible === 'string'
        ? config.tipos_combustible.split(',').map(value => value.trim()).filter(Boolean)
        : ['Gasolina', 'Diésel']);
    let prices = config.precios_combustible || {};
    if (typeof prices === 'string') {
      try { prices = JSON.parse(prices); } catch (error) { prices = {}; }
    }

    panel.innerHTML = `
      <div class="admin-section-head"><span class="admin-section-icon">⚙</span><div><h3>Parámetros generales</h3><p>Actualiza las unidades y los precios utilizados por la operación.</p></div></div>
      <div class="settings-grid">
        <label>Moneda<input value="Peso dominicano (DOP)" readonly></label>
        <label>Unidad de combustible<input value="Galón" readonly></label>
        <label>Unidad de distancia<input value="Kilómetro" readonly></label>
        <label>Precio general de respaldo (DOP)<input id="setting-fuel-price" type="number" min="0.01" step="0.01" value="${escapeHtml(Number(config.precio_galon_dop) || '')}"></label>
      </div>
      <h4 class="settings-subtitle">PRECIOS POR TIPO DE COMBUSTIBLE</h4>
      <div id="fuel-price-editor" class="fuel-price-editor">
        ${types.map(type => `
          <div class="fuel-price-row">
            <label>Tipo de combustible<input class="fuel-type-name" value="${escapeHtml(type)}"></label>
            <label>Precio por galón (DOP)<input class="fuel-type-price" type="number" min="0.01" step="0.01" value="${escapeHtml(Number(prices[type] || config.precio_galon_dop) || '')}"></label>
            <button type="button" class="remove-fuel" title="Eliminar tipo">×</button>
          </div>`).join('')}
      </div>
      <button type="button" id="add-fuel-type" class="add-fuel-row">＋ Agregar tipo de combustible</button>
      <div class="settings-footer">
        <label class="pin-field">Confirmación administrativa<input id="admin-pin" type="password" minlength="8" placeholder="Ingresa tu PIN administrativo"></label>
        <button type="button" id="save-settings" class="primary">Guardar configuración <span>→</span></button>
      </div>
      <p id="settings-status" class="muted settings-status"></p>`;

    panel.querySelectorAll('.remove-fuel').forEach(button => {
      button.addEventListener('click', () => button.closest('.fuel-price-row').remove());
    });

    panel.querySelector('#add-fuel-type')?.addEventListener('click', () => {
      const row = document.createElement('div');
      row.className = 'fuel-price-row';
      row.innerHTML = `<label>Tipo de combustible<input class="fuel-type-name" placeholder="Ej. GLP"></label><label>Precio por galón (DOP)<input class="fuel-type-price" type="number" min="0.01" step="0.01"></label><button type="button" class="remove-fuel" title="Eliminar tipo">×</button>`;
      panel.querySelector('#fuel-price-editor').appendChild(row);
      row.querySelector('.remove-fuel').addEventListener('click', () => row.remove());
      row.querySelector('.fuel-type-name').focus();
    });

    panel.querySelector('#save-settings')?.addEventListener('click', saveAdminConfiguration);
  }

  async function saveAdminConfiguration() {
    if (!currentSessionIsAdmin()) {
      toast('Solo un administrador puede cambiar la configuración');
      return;
    }

    const panel = document.querySelector('#configuracion .panel');
    const fallback = Number(panel.querySelector('#setting-fuel-price')?.value);
    const pin = panel.querySelector('#admin-pin')?.value || '';
    const types = [];
    const prices = {};

    panel.querySelectorAll('.fuel-price-row').forEach(row => {
      const name = row.querySelector('.fuel-type-name')?.value.trim();
      const price = Number(row.querySelector('.fuel-type-price')?.value);
      if (!name) return;
      types.push(name);
      if (price > 0) prices[name] = price;
    });

    if (!(fallback > 0)) {
      toast('Escribe un precio general válido');
      return;
    }
    if (!types.length) {
      toast('Agrega al menos un tipo de combustible');
      return;
    }
    if (types.some(type => !(prices[type] > 0))) {
      toast('Asigna un precio válido a cada tipo de combustible');
      return;
    }

    try {
      await apiPost({
        action: 'guardarConfiguracion',
        adminPin: pin,
        configuracion: {
          precio_galon_dop: fallback,
          tipos_combustible: types,
          precios_combustible: prices,
          moneda: 'DOP',
          unidad_combustible: 'galon',
          unidad_distancia: 'kilometro'
        }
      });
      state.config = {
        ...state.config,
        precio_galon_dop: fallback,
        tipos_combustible: types,
        precios_combustible: prices,
        moneda: 'DOP',
        unidad_combustible: 'galon',
        unidad_distancia: 'kilometro'
      };
      save();
      panel.querySelector('#admin-pin').value = '';
      panel.querySelector('#settings-status').textContent = 'Configuración enviada al servidor.';
      renderAll();
      toast('Configuración enviada al servidor');
    } catch (error) {
      toast('No se pudo guardar la configuración');
    }
  }

  function buildUsersUI() {
    const section = document.getElementById('usuarios');
    if (!section) return;
    const panel = section.querySelector('.panel');
    if (!panel) return;

    panel.innerHTML = `
      <div class="admin-section-head"><span class="admin-section-icon">♙</span><div><h3>Usuarios y roles</h3><p>Autoriza cuentas y administra los permisos de acceso.</p></div></div>
      <div class="user-toolbar">
        <input id="user-search" type="search" placeholder="Buscar por nombre o correo">
        <button type="button" id="show-user-form" class="primary">＋ Agregar usuario</button>
      </div>
      <form id="user-form" class="user-form hidden">
        <label>Nombre completo<input name="nombre" required placeholder="Nombre del usuario"></label>
        <label>Correo electrónico<input name="correo" type="email" required placeholder="usuario@gmail.com"></label>
        <label>Rol<select name="rol"><option>Administrador</option><option>Conductor</option><option>Auditor</option></select></label>
        <div class="user-form-actions"><button type="button" id="cancel-user" class="secondary">Cancelar</button><button type="submit" class="primary">Guardar usuario</button></div>
      </form>
      <div id="users-table-wrap" class="users-table-wrap"><div class="empty-users">Cargando usuarios…</div></div>`;

    panel.querySelector('#show-user-form')?.addEventListener('click', () => panel.querySelector('#user-form').classList.remove('hidden'));
    panel.querySelector('#cancel-user')?.addEventListener('click', () => {
      panel.querySelector('#user-form').reset();
      panel.querySelector('#user-form').classList.add('hidden');
    });
    panel.querySelector('#user-search')?.addEventListener('input', renderUsersTable);
    panel.querySelector('#user-form')?.addEventListener('submit', saveUser);
    loadUsers();
  }

  async function loadUsers() {
    if (!currentSessionIsAdmin()) return;
    try {
      const result = await apiGet('usuarios');
      if (result.ok) {
        adminUsers = result.datos || [];
        renderUsersTable();
      } else {
        toast(result.error || 'No se pudieron cargar los usuarios');
      }
    } catch (error) {
      toast('No se pudo conectar con la lista de usuarios');
    }
  }

  function renderUsersTable() {
    const wrap = document.getElementById('users-table-wrap');
    if (!wrap) return;
    const search = (document.getElementById('user-search')?.value || '').trim().toLowerCase();
    const rows = adminUsers.filter(user => `${user.nombre || ''} ${user.correo || ''} ${user.rol || ''}`.toLowerCase().includes(search));

    wrap.innerHTML = `
      <table class="users-table">
        <thead><tr><th>Usuario</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead>
        <tbody>${rows.map(user => `
          <tr>
            <td>${escapeHtml(user.nombre || 'Sin nombre')}</td>
            <td>${escapeHtml(user.correo || '')}</td>
            <td><span class="role-badge">${escapeHtml(user.rol || 'Sin rol')}</span></td>
            <td><span class="status-badge ${String(user.activo).toLowerCase() === 'false' ? 'inactive' : 'active'}">${String(user.activo).toLowerCase() === 'false' ? 'Inactivo' : 'Activo'}</span></td>
            <td><div class="user-actions"><button type="button" data-edit-user="${escapeHtml(user.id || '')}" data-user-email="${escapeHtml(user.correo || '')}">Editar</button><button type="button" class="danger" data-disable-user="${escapeHtml(user.id || '')}" data-user-email="${escapeHtml(user.correo || '')}">${String(user.activo).toLowerCase() === 'false' ? 'Activar' : 'Desactivar'}</button></div></td>
          </tr>`).join('') || '<tr><td colspan="5" class="empty-users">No hay usuarios que coincidan con la búsqueda.</td></tr>'}
        </tbody>
      </table>`;

    wrap.querySelectorAll('[data-edit-user]').forEach(button => button.addEventListener('click', () => editUser(button.dataset.editUser, button.dataset.userEmail)));
    wrap.querySelectorAll('[data-disable-user]').forEach(button => button.addEventListener('click', () => toggleUser(button.dataset.disableUser, button.dataset.userEmail)));
  }

  function editUser(id, email) {
    const user = adminUsers.find(item => (id && item.id === id) || item.correo === email);
    if (!user) return;
    const form = document.getElementById('user-form');
    if (!form) return;
    form.classList.remove('hidden');
    form.dataset.editId = user.id || '';
    form.querySelector('[name="nombre"]').value = user.nombre || '';
    form.querySelector('[name="correo"]').value = user.correo || '';
    form.querySelector('[name="rol"]').value = user.rol || 'Conductor';
    form.querySelector('[name="nombre"]').focus();
  }

  async function saveUser(event) {
    event.preventDefault();
    if (!currentSessionIsAdmin()) return;

    const form = event.currentTarget;
    const nombre = form.querySelector('[name="nombre"]').value.trim();
    const correo = form.querySelector('[name="correo"]').value.trim().toLowerCase();
    const rol = form.querySelector('[name="rol"]').value;

    if (!nombre || !correo || !rol) {
      toast('Completa todos los datos del usuario');
      return;
    }

    try {
      await apiPost({ action: 'guardarUsuario', id: form.dataset.editId || '', nombre, correo, rol, activo: true });
      form.reset();
      delete form.dataset.editId;
      form.classList.add('hidden');
      toast('Usuario enviado al servidor');
      setTimeout(loadUsers, 600);
    } catch (error) {
      toast('No se pudo guardar el usuario');
    }
  }

  async function toggleUser(id, email) {
    const user = adminUsers.find(item => (id && item.id === id) || item.correo === email);
    if (!user) return;
    const currentlyActive = String(user.activo).toLowerCase() !== 'false';

    try {
      await apiPost({ action: 'guardarUsuario', id: user.id || '', nombre: user.nombre || '', correo: user.correo || '', rol: user.rol || 'Conductor', activo: currentlyActive ? false : true });
      toast(currentlyActive ? 'Usuario desactivado' : 'Usuario activado');
      setTimeout(loadUsers, 600);
    } catch (error) {
      toast('No se pudo cambiar el estado del usuario');
    }
  }

  function initializeAdminUI() {
    if (!currentSessionIsAdmin()) return;
    buildConfigurationUI();
    buildUsersUI();
  }

  const originalEnterApplication = typeof enterApplication === 'function' ? enterApplication : null;
  if (originalEnterApplication) {
    enterApplication = function() {
      originalEnterApplication();
      initializeAdminUI();
    };
  }

  const originalSyncFromSheet = typeof syncFromSheet === 'function' ? syncFromSheet : null;
  if (originalSyncFromSheet) {
    syncFromSheet = async function() {
      await originalSyncFromSheet();
      if (currentSessionIsAdmin()) {
        buildConfigurationUI();
        if (document.getElementById('usuarios')) loadUsers();
      }
    };
  }
})();
