const APP_VERSION = '1.1.1';
const API_URL = 'https://script.google.com/macros/s/AKfycbwFLiNUBleYXn-mQmu8hYiL6F95gjM_ThNqlXpEwcYNdWvYE45NE0LltYz1fUqEui96/exec';
const STORAGE = 'flota-combustible-v1';
const SESSION = 'flota-google-session-v1';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const saved = JSON.parse(localStorage.getItem(STORAGE) || 'null');
const state = saved || {
  vehiculos: [],
  cargas: [],
  config: { precio_galon_dop: 0, tipos_combustible: ['Gasolina', 'Diésel'] }
};

let session = null;
let googleInitialized = false;

function save() {
  localStorage.setItem(STORAGE, JSON.stringify(state));
}

function esc(value) {
  const element = document.createElement('span');
  element.textContent = String(value ?? '');
  return element.innerHTML;
}

function money(value) {
  return new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency: 'DOP'
  }).format(Number(value) || 0);
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value || '—');
  return new Intl.DateTimeFormat('es-DO', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
}

function toast(message) {
  const element = $('#toast');
  if (!element) return;
  element.textContent = message;
  element.classList.add('show');
  setTimeout(() => element.classList.remove('show'), 3500);
}

async function apiGet(action, parameters = {}) {
  const query = new URLSearchParams({
    action,
    _: String(Date.now()),
    ...parameters
  });
  const response = await fetch(`${API_URL}?${query.toString()}`, {
    cache: 'no-store',
    credentials: 'omit'
  });
  if (!response.ok) throw new Error(`La API respondió HTTP ${response.status}`);
  return response.json();
}

async function apiPost(payload) {
  if (!session?.credential) throw new Error('Sesión no iniciada');
  await fetch(API_URL, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...payload, credential: session.credential }),
    credentials: 'omit'
  });
}

function showPage(page) {
  const target = document.getElementById(page);
  if (!target || !target.classList.contains('page') || target.classList.contains('admin-only-page') && session?.rol !== 'Administrador') {
    page = 'inicio';
  }

  $$('.page').forEach(element => element.classList.toggle('active', element.id === page));
  $$('.nav-button').forEach(element => {
    const active = element.dataset.page === page;
    element.classList.toggle('active', active);
    if (active) element.setAttribute('aria-current', 'page');
    else element.removeAttribute('aria-current');
  });

  const titles = {
    inicio: 'Inicio',
    vehiculos: 'Vehículos',
    carga: 'Nueva carga',
    historial: 'Historial',
    informes: 'Informes',
    configuracion: 'Configuración',
    usuarios: 'Usuarios y roles'
  };
  const title = $('#page-title');
  if (title) title.textContent = titles[page] || 'Inicio';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

$$('.nav-button').forEach(button => {
  button.addEventListener('click', () => showPage(button.dataset.page));
});

$$('[data-go-page]').forEach(button => {
  button.addEventListener('click', () => showPage(button.dataset.goPage));
});

function applyRoleVisibility() {
  const isAdmin = session?.rol === 'Administrador';
  $$('.admin-only').forEach(element => element.classList.toggle('hidden', !isAdmin));
  $$('.admin-only-page').forEach(element => element.classList.toggle('hidden', !isAdmin));
  $$('.admin-only-inline').forEach(element => element.classList.toggle('hidden', !isAdmin));
}

function enterApplication() {
  if (!session) return;

  $('#login-screen').classList.add('hidden');
  $('#app-shell').classList.remove('hidden');

  const words = (session.nombre || session.correo || '?')
    .split(/\s|@/)
    .filter(Boolean)
    .slice(0, 2);
  const initials = words.map(word => word[0]).join('').toUpperCase();

  $('#logged-user').innerHTML = `
    <span class="avatar">${esc(initials)}</span>
    <div>
      <strong>${esc(session.nombre || session.correo)}</strong>
      <small>${esc(session.rol)} · ${esc(session.correo)}</small>
    </div>`;

  applyRoleVisibility();
  renderAll();
  syncFromSheet();
}

async function initializeGoogle() {
  try {
    const configuration = await apiGet('auth-config');

    if (!configuration.ok) {
      $('#login-status').textContent = 'El backend no respondió una configuración válida.';
      return;
    }

    if (!configuration.googleClientId) {
      $('#login-status').innerHTML = 'Falta configurar <strong>GOOGLE_CLIENT_ID</strong> en las propiedades de secuencia de comandos de Apps Script.';
      $('#google-login-button').innerHTML = '';
      return;
    }

    if (!window.google?.accounts?.id) {
      setTimeout(initializeGoogle, 300);
      return;
    }

    google.accounts.id.initialize({
      client_id: configuration.googleClientId,
      callback: handleGoogleCredential,
      auto_select: false,
      cancel_on_tap_outside: false
    });

    google.accounts.id.renderButton($('#google-login-button'), {
      theme: 'outline',
      size: 'large',
      shape: 'pill',
      text: 'signin_with',
      width: 320,
      locale: 'es'
    });

    $('#login-status').textContent = 'Inicia sesión con una cuenta Google autorizada.';
    googleInitialized = true;
  } catch (error) {
    $('#login-status').textContent = 'No se pudo cargar la configuración de autenticación desde Apps Script.';
  }
}

async function handleGoogleCredential(response) {
  try {
    $('#login-status').textContent = 'Verificando cuenta…';

    const result = await apiGet('google-session', {
      credential: response.credential
    });

    if (!result.ok) {
      $('#login-status').textContent = result.error || 'Cuenta no autorizada.';
      toast(result.error || 'Acceso rechazado');
      return;
    }

    session = {
      ...result.usuario,
      credential: response.credential
    };
    localStorage.setItem(SESSION, JSON.stringify(session));

    try {
      await apiGet('registrar-acceso', {
        credential: response.credential,
        tipo: 'inicio'
      });
    } catch (error) {
      // La sesión ya fue validada por el backend.
    }

    enterApplication();
  } catch (error) {
    $('#login-status').textContent = 'No se pudo verificar la cuenta con el servidor.';
    toast('Error de autenticación');
  }
}

async function restoreSession() {
  const savedSession = JSON.parse(localStorage.getItem(SESSION) || 'null');
  if (!savedSession?.credential) return;

  try {
    const result = await apiGet('google-session', {
      credential: savedSession.credential
    });

    if (!result.ok) throw new Error(result.error || 'Sesión vencida');

    session = {
      ...result.usuario,
      credential: savedSession.credential
    };
    localStorage.setItem(SESSION, JSON.stringify(session));
    enterApplication();
  } catch (error) {
    session = null;
    localStorage.removeItem(SESSION);
  }
}

$('#logout-button')?.addEventListener('click', async () => {
  if (session?.credential) {
    try {
      await apiGet('registrar-acceso', {
        credential: session.credential,
        tipo: 'cierre'
      });
    } catch (error) {
      // El cierre local sigue disponible aunque no haya conexión.
    }
  }

  session = null;
  localStorage.removeItem(SESSION);
  $('#app-shell').classList.add('hidden');
  $('#login-screen').classList.remove('hidden');
  $('#login-status').textContent = 'Sesión cerrada.';

  if (googleInitialized && window.google?.accounts?.id) {
    google.accounts.id.disableAutoSelect();
  }
});

function renderVehicles() {
  const search = ($('#vehicle-search')?.value || '').toLowerCase();
  const rows = state.vehiculos.filter(vehicle => (
    `${vehicle.nombre || ''} ${vehicle.tipo || ''} ${vehicle.conductor || ''}`
  ).toLowerCase().includes(search));

  $('#vehicle-list').innerHTML = `
    <table>
      <thead><tr><th>Vehículo</th><th>Tipo</th><th>Conductor</th><th>Estado</th></tr></thead>
      <tbody>${rows.map(vehicle => `
        <tr>
          <td>${esc(vehicle.nombre)}</td>
          <td>${esc(vehicle.tipo)}</td>
          <td>${esc(vehicle.conductor || 'Sin asignar')}</td>
          <td><span class="badge">${vehicle.activo === false ? 'Inactivo' : 'Activo'}</span></td>
        </tr>`).join('') || '<tr><td colspan="4">No hay vehículos para mostrar.</td></tr>'}
      </tbody>
    </table>`;

  renderFuelVehicles();
}

function renderFuelVehicles() {
  const select = $('#fuel-vehicle');
  if (!select) return;
  const current = select.value;
  const vehicles = state.vehiculos.filter(vehicle => vehicle.activo !== false);
  select.innerHTML = vehicles.length
    ? vehicles.map(vehicle => `<option value="${esc(vehicle.id)}">${esc(vehicle.nombre)}</option>`).join('')
    : '<option value="">No hay vehículos activos</option>';
  if (current) select.value = current;
}

function renderFuelTypes() {
  const select = $('#fuel-type');
  if (!select) return;
  const types = state.config?.tipos_combustible?.length
    ? state.config.tipos_combustible
    : ['Gasolina', 'Diésel'];
  select.innerHTML = types
    .map(type => `<option value="${esc(type)}">${esc(type)}</option>`)
    .join('');
}

function calculateTotal() {
  const gallons = Number($('#fuel-form [name="galones"]')?.value) || 0;
  const price = Number(state.config?.precio_galon_dop) || 0;
  if ($('#fuel-price')) $('#fuel-price').value = price || '';
  if ($('#fuel-total')) $('#fuel-total').textContent = money(gallons * price);
}

$('#show-vehicle-form')?.addEventListener('click', () => $('#vehicle-form').classList.remove('hidden'));
$('#cancel-vehicle')?.addEventListener('click', () => {
  $('#vehicle-form').reset();
  $('#vehicle-form').classList.add('hidden');
});
$('#vehicle-search')?.addEventListener('input', renderVehicles);
$('#fuel-form')?.addEventListener('input', calculateTotal);

$('#save-settings')?.addEventListener('click', async () => {
  const price = Number($('#setting-fuel-price').value);
  const pin = $('#admin-pin').value;

  if (!(price > 0)) {
    toast('Escribe un precio válido');
    return;
  }

  try {
    await apiPost({
      action: 'guardarConfiguracion',
      clave: 'precio_galon_dop',
      valor: price,
      adminPin: pin
    });

    state.config.precio_galon_dop = price;
    save();
    $('#admin-pin').value = '';
    renderAll();
    toast('Solicitud enviada al servidor.');
  } catch (error) {
    toast('No se pudo enviar la configuración.');
  }
});

function renderLoads() {
  const rows = [...state.cargas].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  $('#fuel-list').innerHTML = `
    <table>
      <thead><tr><th>Fecha</th><th>Vehículo</th><th>Estación</th><th>Galones</th><th>Total</th></tr></thead>
      <tbody>${rows.map(load => `
        <tr>
          <td>${esc(formatDate(load.fecha))}</td>
          <td>${esc(load.vehiculo)}</td>
          <td>${esc(load.estacion)}</td>
          <td>${(Number(load.galones) || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td>${money(load.total)}</td>
        </tr>`).join('') || '<tr><td colspan="5">Todavía no hay cargas registradas.</td></tr>'}
      </tbody>
    </table>`;
}

function renderReports() {
  const loads = state.cargas;
  const gallons = loads.reduce((sum, load) => sum + Number(load.galones || 0), 0);
  const spend = loads.reduce((sum, load) => sum + Number(load.total || 0), 0);

  const items = [
    ['Gasto total', money(spend)],
    ['Combustible utilizado', `${gallons.toLocaleString('es-DO', { maximumFractionDigits: 2 })} gal`],
    ['Vehículos registrados', state.vehiculos.length],
    ['Precio promedio por galón', money(gallons ? spend / gallons : 0)]
  ];

  const html = items.map(([label, value]) => `
    <article class="kpi"><span>${esc(label)}</span><strong>${esc(value)}</strong></article>
  `).join('');

  $('#kpis').innerHTML = html;
  $('#report-summary').innerHTML = html;
}

function renderAll() {
  renderVehicles();
  renderFuelTypes();
  renderLoads();
  renderReports();
  calculateTotal();

  if ($('#setting-fuel-price')) {
    $('#setting-fuel-price').value = Number(state.config?.precio_galon_dop) || '';
  }
  if ($('#settings-status')) {
    $('#settings-status').textContent = Number(state.config?.precio_galon_dop) > 0
      ? `Precio activo: ${money(state.config.precio_galon_dop)} por galón.`
      : 'Aún no se ha configurado el precio por galón.';
  }
  $$('.version').forEach(element => {
    element.innerHTML = `Versión <strong>${APP_VERSION}</strong>`;
  });
}

async function syncFromSheet() {
  if (!session?.credential) return;
  try {
    const [vehicles, loads, configuration] = await Promise.all([
      apiGet('vehiculos', { credential: session.credential }),
      apiGet('cargas', { credential: session.credential }),
      apiGet('configuracion', { credential: session.credential })
    ]);

    if (vehicles.ok) state.vehiculos = vehicles.datos || [];
    if (loads.ok) state.cargas = loads.datos || [];
    if (configuration.ok) {
      state.config = configuration.datos || state.config;
      if (typeof state.config.tipos_combustible === 'string') {
        state.config.tipos_combustible = state.config.tipos_combustible
          .split(',').map(value => value.trim()).filter(Boolean);
      }
    }

    save();
    renderAll();
  } catch (error) {
    toast('No se pudo sincronizar. Se muestran los datos guardados en este dispositivo.');
  }
}

function updateConnection() {
  const element = $('#connection-status');
  if (!element) return;
  const online = navigator.onLine;
  element.classList.toggle('offline', !online);
  element.innerHTML = `<span class="status-dot" aria-hidden="true"></span>${online ? 'Conexión activa' : 'Sin conexión'}`;
  const sidebarStatus = $('.sidebar-online');
  if (sidebarStatus) sidebarStatus.innerHTML = `<i></i>${online ? 'En línea' : 'Sin conexión'}`;
}

window.addEventListener('online', () => {
  updateConnection();
  syncFromSheet();
});
window.addEventListener('offline', updateConnection);

updateConnection();
renderAll();
restoreSession();
initializeGoogle();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js');
  });
}
