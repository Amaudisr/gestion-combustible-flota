const SHEETS = ['Usuarios', 'Vehiculos', 'Cargas', 'Estaciones', 'Correcciones', 'Configuracion', 'Accesos'];

const DEFAULT_CONFIG = {
  precio_galon_dop: '0',
  tipos_combustible: 'Gasolina,Diésel',
  precios_combustible: '{"Gasolina":0,"Diésel":0}',
  moneda: 'DOP',
  unidad_combustible: 'galon',
  unidad_distancia: 'kilometro'
};

const INITIAL_USERS = [
  { nombre: 'Amaudis Rafael', correo: 'amaudisrafael@gmail.com', rol: 'Administrador' },
  { nombre: 'Amaudis', correo: 'amaudisr@gmail.com', rol: 'Conductor' }
];

function doGet(e) {
  try {
    const action = e && e.parameter ? (e.parameter.action || 'estado') : 'estado';

    if (action === 'estado') return json({ ok: true, mensaje: 'API de combustible disponible', version: '1.1.1' });
    if (action === 'auth-config') {
      const googleClientId = PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID') || '';
      return json({ ok: true, googleClientId: googleClientId });
    }
    if (action === 'google-session') return verificarSesionDesdeGoogle(e.parameter.credential);

    if (action === 'registrar-acceso') {
      const usuario = verificarUsuarioGoogle(e.parameter.credential);
      if (!usuario) return json({ ok: false, error: 'Sesión no autorizada' });
      registrarAcceso(usuario, e.parameter.tipo || 'inicio', 'exitoso', 'Google');
      return json({ ok: true, usuario: usuario });
    }

    const usuario = verificarUsuarioGoogle(e.parameter.credential);
    if (!usuario) return json({ ok: false, error: 'Debes iniciar sesión con una cuenta autorizada' });

    if (action === 'vehiculos') return json({ ok: true, datos: leerTablaSinInicializar('Vehiculos') });
    if (action === 'cargas') return json({ ok: true, datos: leerTablaSinInicializar('Cargas') });
    if (action === 'configuracion') return json({ ok: true, datos: obtenerConfiguracion() });
    if (action === 'usuarios') {
      if (usuario.rol !== 'Administrador') return json({ ok: false, error: 'Solo administradores pueden consultar usuarios' });
      return json({ ok: true, datos: leerUsuariosAdministrativos() });
    }

    return json({ ok: false, error: 'Acción no reconocida' });
  } catch (error) {
    return json({ ok: false, error: error.message });
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) throw new Error('Solicitud vacía');

    const datos = JSON.parse(e.postData.contents);
    const usuario = verificarUsuarioGoogle(datos.credential);
    if (!usuario) return json({ ok: false, error: 'Sesión no autorizada' });

    if (datos.action === 'crearCarga') {
      if (!['Administrador', 'Conductor'].includes(usuario.rol)) throw new Error('Tu rol no puede registrar cargas');
      return json({ ok: true, id: agregarCarga(datos, usuario) });
    }

    if (datos.action === 'crearVehiculo' || datos.action === 'actualizarVehiculo') {
      if (usuario.rol !== 'Administrador') throw new Error('Solo un administrador puede gestionar vehículos');
      return datos.action === 'crearVehiculo'
        ? json({ ok: true, id: agregarVehiculo(datos) })
        : json({ ok: true, id: actualizarVehiculo(datos) });
    }

    if (datos.action === 'guardarConfiguracion') {
      if (usuario.rol !== 'Administrador') throw new Error('Solo un administrador puede cambiar la configuración');
      return json({ ok: true, datos: guardarConfiguracion(datos) });
    }

    if (datos.action === 'guardarUsuario') {
      if (usuario.rol !== 'Administrador') throw new Error('Solo un administrador puede administrar usuarios');
      return json({ ok: true, datos: guardarUsuario(datos) });
    }

    throw new Error('Acción no reconocida');
  } catch (error) {
    return json({ ok: false, error: error.message });
  }
}

function inicializarHojas() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  const encabezados = {
    Usuarios: ['id', 'nombre', 'correo', 'rol', 'activo', 'creado_en'],
    Vehiculos: ['id', 'nombre', 'tipo', 'conductor_id', 'conductor', 'activo', 'creado_en'],
    Cargas: ['id', 'vehiculo_id', 'vehiculo', 'combustible', 'estacion', 'fecha', 'galones', 'precio_galon', 'total', 'kilometraje', 'tanque_lleno', 'foto_odometro', 'foto_dispensador', 'usuario_id', 'estado', 'creado_en'],
    Estaciones: ['id', 'nombre', 'activo'],
    Correcciones: ['id', 'carga_id', 'usuario_id', 'usuario', 'campo', 'valor_anterior', 'valor_nuevo', 'fecha'],
    Configuracion: ['clave', 'valor'],
    Accesos: ['id', 'correo', 'nombre', 'rol', 'tipo', 'resultado', 'metodo', 'fecha', 'detalles']
  };

  Object.entries(encabezados).forEach(([nombre, columnas]) => {
    let hoja = libro.getSheetByName(nombre);
    if (!hoja) hoja = libro.insertSheet(nombre);
    if (hoja.getLastRow() === 0) {
      hoja.getRange(1, 1, 1, columnas.length).setValues([columnas]);
      hoja.setFrozenRows(1);
    } else if (hoja.getRange(1, 1, 1, columnas.length).getDisplayValues()[0].every(valor => valor === '')) {
      hoja.getRange(1, 1, 1, columnas.length).setValues([columnas]);
      hoja.setFrozenRows(1);
    }
  });

  const usuarios = libro.getSheetByName('Usuarios');
  INITIAL_USERS.forEach(usuario => {
    const ultima = usuarios.getLastRow();
    const filas = ultima >= 2 ? usuarios.getRange(2, 1, ultima - 1, 6).getDisplayValues() : [];
    const existe = filas.some(fila => String(fila[2] || '').trim().toLowerCase() === usuario.correo.toLowerCase());
    if (!existe) usuarios.appendRow([Utilities.getUuid(), usuario.nombre, usuario.correo, usuario.rol, true, new Date()]);
  });

  const configuracion = libro.getSheetByName('Configuracion');
  const ultima = configuracion.getLastRow();
  const existentes = ultima >= 2 ? configuracion.getRange(2, 1, ultima - 1, 1).getDisplayValues().flat() : [];
  Object.entries(DEFAULT_CONFIG).forEach(([clave, valor]) => {
    if (!existentes.includes(clave)) configuracion.appendRow([clave, valor]);
  });

  usuarios.getRange('D2:D1000').setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(['Administrador', 'Conductor', 'Auditor'], true).setAllowInvalid(false).build()
  );
  SpreadsheetApp.flush();
}

function verificarSesionDesdeGoogle(credential) {
  if (!credential) return json({ ok: false, error: 'No se recibió una credencial de Google' });
  const usuario = verificarUsuarioGoogle(credential, true);
  if (!usuario) return json({ ok: false, error: 'Cuenta no autorizada' });
  return json({ ok: true, usuario: usuario });
}

function verificarUsuarioGoogle(credential, registrarIntentoRechazado) {
  if (!credential) return null;
  const clientId = PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID');
  if (!clientId) return null;

  try {
    const response = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential), { muteHttpExceptions: true });
    if (response.getResponseCode() !== 200) return null;

    const identidad = JSON.parse(response.getContentText());
    if (identidad.aud !== clientId) return null;
    if (String(identidad.email_verified || '').toLowerCase() !== 'true') return null;

    const ahora = Date.now();
    if (!identidad.exp || Number(identidad.exp) * 1000 <= ahora) return null;

    const correo = String(identidad.email || '').trim().toLowerCase();
    if (!correo) return null;

    const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Usuarios');
    if (!hoja) return null;

    const valores = hoja.getDataRange().getDisplayValues();
    if (valores.length < 2) return null;

    const encabezados = valores.shift();
    const filas = valores
      .filter(fila => fila.some(valor => String(valor).trim() !== ''))
      .map(fila => Object.fromEntries(encabezados.map((encabezado, indice) => [encabezado, fila[indice]])))
      .filter(fila => {
        const correoFila = String(fila.correo || '').trim().toLowerCase();
        const activo = String(fila.activo || '').trim().toLowerCase();
        return correoFila === correo && activo !== 'false';
      });

    if (!filas.length) {
      if (registrarIntentoRechazado) registrarAcceso({ correo: correo, nombre: identidad.name || correo, rol: 'Sin rol' }, 'intento', 'rechazado', 'Google');
      return null;
    }

    const fila = filas[0];
    return { correo: correo, nombre: fila.nombre || identidad.name || correo, rol: fila.rol, id: fila.id || '' };
  } catch (error) {
    return null;
  }
}

function registrarAcceso(usuario, tipo, resultado, metodo) {
  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Accesos');
  if (!hoja) return;
  hoja.appendRow([Utilities.getUuid(), usuario.correo || '', usuario.nombre || '', usuario.rol || 'Sin rol', tipo || 'inicio', resultado || 'exitoso', metodo || 'Google', new Date(), '']);
}

function obtenerHojaSinInicializar(nombre) {
  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre);
  if (!hoja) throw new Error('Ejecuta inicializarHojas primero');
  return hoja;
}

function leerTablaSinInicializar(nombre) {
  const hoja = obtenerHojaSinInicializar(nombre);
  const valores = hoja.getDataRange().getDisplayValues();
  if (valores.length < 2) return [];
  const encabezados = valores.shift();
  return valores.filter(fila => fila.some(valor => valor !== '')).map(fila => Object.fromEntries(encabezados.map((encabezado, indice) => [encabezado, fila[indice]])));
}

function leerUsuariosAdministrativos() {
  const hoja = obtenerHojaSinInicializar('Usuarios');
  const valores = hoja.getDataRange().getDisplayValues();
  if (valores.length < 2) return [];
  const encabezados = valores.shift();
  return valores.filter(fila => fila.some(valor => String(valor).trim() !== '')).map(fila => Object.fromEntries(encabezados.map((encabezado, indice) => [encabezado, fila[indice]])));
}

function obtenerConfiguracion() {
  const resultado = Object.assign({}, DEFAULT_CONFIG);
  leerTablaSinInicializar('Configuracion').forEach(fila => { if (fila.clave) resultado[fila.clave] = fila.valor; });

  if (typeof resultado.tipos_combustible === 'string') {
    resultado.tipos_combustible = resultado.tipos_combustible.split(',').map(valor => valor.trim()).filter(Boolean);
  }
  if (typeof resultado.precios_combustible === 'string') {
    try { resultado.precios_combustible = JSON.parse(resultado.precios_combustible); }
    catch (error) { resultado.precios_combustible = {}; }
  }
  resultado.precio_galon_dop = Number(resultado.precio_galon_dop) || 0;
  return resultado;
}

function agregarVehiculo(datos) {
  if (!datos.nombre) throw new Error('Falta el nombre');
  const hoja = obtenerHojaSinInicializar('Vehiculos');
  const id = datos.id || Utilities.getUuid();
  hoja.appendRow([id, datos.nombre, datos.tipo || 'Camión', '', datos.conductor || '', datos.activo !== false, new Date()]);
  return id;
}

function actualizarVehiculo(datos) {
  const hoja = obtenerHojaSinInicializar('Vehiculos');
  const fila = buscarFilaPorId(hoja, datos.id);
  if (fila === -1) throw new Error('Vehículo no encontrado');
  hoja.getRange(fila, 6).setValue(datos.activo);
  return datos.id;
}

function agregarCarga(datos, usuario) {
  if (!datos.vehiculoId || !datos.estacion || !datos.fecha) throw new Error('Faltan datos obligatorios');
  const galones = Number(datos.galones);
  const kilometraje = Number(datos.kilometraje);
  const config = obtenerConfiguracion();
  const tipos = Array.isArray(config.tipos_combustible) ? config.tipos_combustible : [];
  if (datos.combustible && !tipos.includes(datos.combustible)) throw new Error('Tipo de combustible no permitido');

  const precioPorTipo = config.precios_combustible && config.precios_combustible[datos.combustible];
  const precio = Number(precioPorTipo) || Number(config.precio_galon_dop);

  if (!(galones > 0) || !(precio > 0) || !(kilometraje >= 0)) throw new Error('Datos numéricos inválidos');

  const hoja = obtenerHojaSinInicializar('Cargas');
  const id = datos.id || Utilities.getUuid();
  hoja.appendRow([id, datos.vehiculoId, datos.vehiculo || '', datos.combustible || '', datos.estacion, datos.fecha, galones, precio, galones * precio, kilometraje, datos.tanqueLlena || '', datos.fotoOdometro || '', datos.fotoDispensador || '', usuario.id || usuario.correo, true, new Date()]);
  return id;
}

function guardarConfiguracion(datos) {
  if (!validarPinAdministrador(datos.adminPin)) throw new Error('Confirmación administrativa incorrecta');
  const hoja = obtenerHojaSinInicializar('Configuracion');

  if (datos.configuracion && typeof datos.configuracion === 'object') {
    const permitidas = ['precio_galon_dop', 'tipos_combustible', 'precios_combustible', 'moneda', 'unidad_combustible', 'unidad_distancia'];
    permitidas.forEach(clave => {
      if (!Object.prototype.hasOwnProperty.call(datos.configuracion, clave)) return;
      let valor = datos.configuracion[clave];
      if (clave === 'tipos_combustible' && Array.isArray(valor)) valor = valor.join(',');
      if (clave === 'precios_combustible' && typeof valor === 'object') valor = JSON.stringify(valor);
      if (clave === 'precio_galon_dop') {
        valor = Number(valor);
        if (!(valor > 0) || !Number.isFinite(valor)) throw new Error('Precio inválido');
      }
      guardarClaveConfiguracion(hoja, clave, valor);
    });
  } else {
    if (datos.clave !== 'precio_galon_dop') throw new Error('Parámetro no permitido');
    const valor = Number(datos.valor);
    if (!(valor > 0) || !Number.isFinite(valor)) throw new Error('Precio inválido');
    guardarClaveConfiguracion(hoja, datos.clave, valor);
  }

  return obtenerConfiguracion();
}

function guardarClaveConfiguracion(hoja, clave, valor) {
  const fila = buscarFilaPorClave(hoja, clave);
  if (fila === -1) hoja.appendRow([clave, valor]);
  else hoja.getRange(fila, 2).setValue(valor);
}

function guardarUsuario(datos) {
  const nombre = String(datos.nombre || '').trim();
  const correo = String(datos.correo || '').trim().toLowerCase();
  const rol = String(datos.rol || '').trim();
  const activo = datos.activo !== false;

  if (!nombre || !correo) throw new Error('Nombre y correo son obligatorios');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw new Error('Correo electrónico inválido');
  if (!['Administrador', 'Conductor', 'Auditor'].includes(rol)) throw new Error('Rol no permitido');

  const hoja = obtenerHojaSinInicializar('Usuarios');
  const ultima = hoja.getLastRow();
  const filas = ultima >= 2 ? hoja.getRange(2, 1, ultima - 1, 6).getDisplayValues() : [];

  let fila = -1;
  if (datos.id) {
    const indice = filas.findIndex(filaValores => String(filaValores[0]) === String(datos.id));
    fila = indice >= 0 ? indice + 2 : -1;
  }
  if (fila === -1) {
    const indiceCorreo = filas.findIndex(filaValores => String(filaValores[2] || '').trim().toLowerCase() === correo);
    fila = indiceCorreo >= 0 ? indiceCorreo + 2 : -1;
  }

  if (fila === -1) {
    hoja.appendRow([Utilities.getUuid(), nombre, correo, rol, activo, new Date()]);
  } else {
    hoja.getRange(fila, 1, 1, 6).setValues([[datos.id || filas[fila - 2][0], nombre, correo, rol, activo, filas[fila - 2][5] || new Date()]]);
  }

  return leerUsuariosAdministrativos();
}

function validarPinAdministrador(pin) {
  const configurado = PropertiesService.getScriptProperties().getProperty('ADMIN_PIN');
  return Boolean(configurado && String(pin) === configurado);
}

function buscarFilaPorClave(hoja, clave) {
  const ultima = hoja.getLastRow();
  if (ultima < 2) return -1;
  const valores = hoja.getRange(2, 1, ultima - 1, 1).getValues();
  const indice = valores.findIndex(fila => String(fila[0]) === String(clave));
  return indice < 0 ? -1 : indice + 2;
}

function buscarFilaPorId(hoja, id) {
  const ultima = hoja.getLastRow();
  if (ultima < 2) return -1;
  const ids = hoja.getRange(2, 1, ultima - 1, 1).getValues();
  const indice = ids.findIndex(fila => String(fila[0]) === String(id));
  return indice < 0 ? -1 : indice + 2;
}

function json(datos) {
  return ContentService.createTextOutput(JSON.stringify(datos)).setMimeType(ContentService.MimeType.JSON);
}
