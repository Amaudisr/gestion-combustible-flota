const SHEETS = ['Usuarios','Vehiculos','Cargas','Estaciones','Correcciones','Configuracion'];

function doGet(e) {
  try {
    const action = e && e.parameter ? (e.parameter.action || 'estado') : 'estado';
    if (action === 'estado') return json({ok:true, mensaje:'API de combustible disponible'});
    if (action === 'vehiculos') return json({ok:true, datos:leerTabla('Vehiculos')});
    if (action === 'cargas') return json({ok:true, datos:leerTabla('Cargas')});
    return json({ok:false, error:'Acción no reconocida'});
  } catch (error) {
    return json({ok:false, error:error.message});
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) throw new Error('Solicitud vacía');
    const datos = JSON.parse(e.postData.contents);
    if (datos.action === 'crearCarga') return json({ok:true, id:agregarCarga(datos)});
    if (datos.action === 'crearVehiculo') return json({ok:true, id:agregarVehiculo(datos)});
    if (datos.action === 'actualizarVehiculo') return json({ok:true, id:actualizarVehiculo(datos)});
    throw new Error('Acción no reconocida');
  } catch (error) {
    console.error(error && error.stack ? error.stack : error);
    return json({ok:false, error:error.message});
  }
}

function inicializarHojas() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  const encabezados = {
    Usuarios:['id','nombre','correo','rol','activo','creado_en'],
    Vehiculos:['id','nombre','tipo','conductor_id','conductor','activo','creado_en'],
    Cargas:['id','vehiculo_id','vehiculo','estacion','fecha','galones','precio_galon','total','kilometraje','tanque_lleno','foto_odometro','foto_dispensador','usuario_id','sincronizada','creada_en'],
    Estaciones:['id','nombre','activo'],
    Correcciones:['id','carga_id','usuario_id','usuario','campo','valor_anterior','valor_nuevo','fecha'],
    Configuracion:['clave','valor']
  };
  SHEETS.forEach(nombre => {
    const hoja = libro.getSheetByName(nombre) || libro.insertSheet(nombre);
    const fila = encabezados[nombre];
    if (hoja.getRange(1,1,1,fila.length).getValues()[0].every(v => !v)) {
      hoja.getRange(1,1,1,fila.length).setValues([fila]);
      hoja.setFrozenRows(1);
    }
  });
}

function agregarVehiculo(datos) {
  if (!datos.nombre) throw new Error('Falta el nombre o placa del vehículo');
  const hoja = obtenerHoja('Vehiculos');
  const id = datos.id || Utilities.getUuid();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (buscarFilaPorId(hoja,id) === -1) {
      hoja.appendRow([id,datos.nombre,datos.tipo || 'Camión','',datos.conductor || '',datos.activo !== false,new Date()]);
      SpreadsheetApp.flush();
    }
  } finally {
    lock.releaseLock();
  }
  return id;
}

function actualizarVehiculo(datos) {
  const hoja = obtenerHoja('Vehiculos');
  const fila = buscarFilaPorId(hoja,datos.id);
  if (fila === -1) throw new Error('No se encontró el vehículo para actualizar');
  hoja.getRange(fila,6).setValue(datos.activo);
  SpreadsheetApp.flush();
  return datos.id;
}

function agregarCarga(datos) {
  if (!datos.vehiculoId || !datos.estacion || !datos.fecha) throw new Error('Faltan datos obligatorios de la carga');
  if (!datos.fotoOdometro || !datos.fotoDispensador) throw new Error('Las dos fotos son obligatorias');
  const galones = Number(datos.galones);
  const precio = Number(datos.precio);
  const kilometraje = Number(datos.kilometraje);
  if (!(galones > 0) || !(precio > 0) || !(kilometraje >= 0)) throw new Error('Galones, precio o kilometraje inválidos');

  const hoja = obtenerHoja('Cargas');
  const id = datos.id || Utilities.getUuid();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (buscarFilaPorId(hoja,id) !== -1) return id;
    const fotoOdometro = guardarFoto(datos.fotoOdometro,'odometro-'+id);
    const fotoDispensador = guardarFoto(datos.fotoDispensador,'dispensador-'+id);
    hoja.appendRow([id,datos.vehiculoId,datos.vehiculo || '',datos.estacion,datos.fecha,galones,precio,galones*precio,kilometraje,datos.tanqueLlena || '',fotoOdometro,fotoDispensador,datos.usuarioId || '',true,new Date()]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return id;
}

function guardarFoto(dataUrl,nombre) {
  const coincidencia = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/.exec(dataUrl || '');
  if (!coincidencia) throw new Error('Formato de foto inválido: '+nombre);
  const contenido = Utilities.base64Decode(coincidencia[2]);
  const tipo = coincidencia[1];
  const carpeta = obtenerCarpetaFotos();
  const extension = tipo.split('/')[1].replace('jpeg','jpg');
  const archivo = carpeta.createFile(Utilities.newBlob(contenido,tipo,nombre+'.'+extension));
  // Las fotos quedan privadas en Drive. No se habilita el acceso público por enlace.
  return archivo.getUrl();
}

function obtenerCarpetaFotos() {
  const nombre='Flota - Fotos combustible';
  const coincidencias=DriveApp.getFoldersByName(nombre);
  return coincidencias.hasNext()?coincidencias.next():DriveApp.createFolder(nombre);
}

function buscarFilaPorId(hoja,id) {
  // Una hoja recién inicializada solo tiene encabezados; no se debe pedir un rango de 0 filas.
  const ultimaFila=hoja.getLastRow();
  if (ultimaFila < 2) return -1;
  const ids=hoja.getRange(2,1,ultimaFila-1,1).getValues();
  const indice=ids.findIndex(fila=>String(fila[0])===String(id));
  return indice === -1 ? -1 : indice+2;
}

function leerTabla(nombre) {
  const hoja=obtenerHoja(nombre);
  const valores=hoja.getDataRange().getDisplayValues();
  if(valores.length<2)return[];
  const encabezados=valores.shift();
  return valores.filter(fila=>fila.some(v=>v!=='')).map(fila=>Object.fromEntries(encabezados.map((enc,i)=>[enc,fila[i]])));
}

function obtenerHoja(nombre) {
  inicializarHojas();
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre);
}

function json(datos) {
  return ContentService.createTextOutput(JSON.stringify(datos)).setMimeType(ContentService.MimeType.JSON);
}
