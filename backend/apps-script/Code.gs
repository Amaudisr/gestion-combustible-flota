/**
 * Plantilla inicial para Google Apps Script.
 * Cada función se debe publicar como aplicación web y usar el código como API.
 * Las hojas esperadas son: Usuarios, Vehiculos, Cargas, Estaciones, Correcciones.
 */

const SHEETS = ['Usuarios','Vehiculos','Cargas','Estaciones','Correcciones','Configuracion'];

function doGet(e) {
  const action = e.parameter.action || 'estado';
  if (action === 'estado') return json({ok:true, mensaje:'API de combustible disponible'});
  if (action === 'vehiculos') return json({ok:true, datos:leerTabla('Vehiculos')});
  if (action === 'cargas') return json({ok:true, datos:leerTabla('Cargas')});
  return json({ok:false, error:'Acción no reconocida'});
}

function doPost(e) {
  try {
    if (!e.postData || !e.postData.contents) throw new Error('Solicitud vacía');
    const datos = JSON.parse(e.postData.contents);
    if (datos.action === 'crearCarga') {
      return json({ok:true, id:agregarCarga(datos)});
    }
    if (datos.action === 'crearVehiculo') {
      return json({ok:true, id:agregarVehiculo(datos)});
    }
    throw new Error('Acción no reconocida');
  } catch (error) {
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
    let hoja = libro.getSheetByName(nombre) || libro.insertSheet(nombre);
    const fila = encabezados[nombre];
    if (hoja.getRange(1,1,1,fila.length).getValues()[0].every(v => !v)) {
      hoja.getRange(1,1,1,fila.length).setValues([fila]);
      hoja.setFrozenRows(1);
    }
  });
}

function agregarVehiculo(datos) {
  const hoja = obtenerHoja('Vehiculos');
  const id = Utilities.getUuid();
  hoja.appendRow([id,datos.nombre,datos.tipo,datos.conductorId||'',datos.conductor||'',datos.activo!==false,new Date()]);
  return id;
}

function agregarCarga(datos) {
  const hoja = obtenerHoja('Cargas');
  const id = Utilities.getUuid();
  const galones = Number(datos.galones); const precio = Number(datos.precio); const total = galones*precio;
  hoja.appendRow([id,datos.vehiculoId,datos.vehiculo,datos.estacion,datos.fecha,galones,precio,total,Number(datos.kilometraje),datos.tanqueLlena,datos.fotoOdometro||'',datos.fotoDispensador||'',datos.usuarioId||'',true,new Date()]);
  return id;
}

function leerTabla(nombre) {
  const hoja = obtenerHoja(nombre); const valores = hoja.getDataRange().getDisplayValues();
  if (valores.length < 2) return [];
  const encabezados = valores.shift();
  return valores.map(fila => Object.fromEntries(encabezados.map((enc,i)=>[enc,fila[i]])));
}

function obtenerHoja(nombre) {
  inicializarHojas(); return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre);
}

function json(datos) { return ContentService.createTextOutput(JSON.stringify(datos)).setMimeType(ContentService.MimeType.JSON); }
