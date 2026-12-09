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
  const id = datos.id || Utilities.getUuid();
  const filaExistente = buscarFilaPorId(hoja,id);
  if (filaExistente === -1) {
    hoja.appendRow([id,datos.nombre,datos.tipo,'',datos.conductor||'',datos.activo!==false,new Date()]);
  }
  return id;
}

function actualizarVehiculo(datos) {
  const hoja = obtenerHoja('Vehiculos');
  const fila = buscarFilaPorId(hoja,datos.id);
  if (fila !== -1) hoja.getRange(fila,6).setValue(datos.activo);
  return datos.id;
}

function agregarCarga(datos) {
  const hoja = obtenerHoja('Cargas');
  const id = datos.id || Utilities.getUuid();
  if (buscarFilaPorId(hoja,id) !== -1) return id;
  const galones = Number(datos.galones);
  const precio = Number(datos.precio);
  const total = Number(datos.total) || galones*precio;
  const fotoOdometro = guardarFoto(datos.fotoOdometro,'odometro-'+id);
  const fotoDispensador = guardarFoto(datos.fotoDispensador,'dispensador-'+id);
  hoja.appendRow([id,datos.vehiculoId,datos.vehiculo,datos.estacion,datos.fecha,galones,precio,total,Number(datos.kilometraje),datos.tanqueLlena,fotoOdometro,fotoDispensador,'',true,new Date()]);
  return id;
}

function guardarFoto(dataUrl,nombre) {
  if (!dataUrl || dataUrl.indexOf('base64,') === -1) return '';
  try {
    const partes = dataUrl.split('base64,');
    const contenido = Utilities.base64Decode(partes[1]);
    const tipo = partes[0].replace('data:','').replace(';','') || 'image/jpeg';
    const carpeta = obtenerCarpetaFotos();
    const archivo = carpeta.createFile(Utilities.newBlob(contenido,tipo,nombre+'.jpg'));
    archivo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return archivo.getUrl();
  } catch (error) {
    return '';
  }
}

function obtenerCarpetaFotos() {
  const nombre='Flota - Fotos combustible';
  const coincidencias=DriveApp.getFoldersByName(nombre);
  return coincidencias.hasNext()?coincidencias.next():DriveApp.createFolder(nombre);
}

function buscarFilaPorId(hoja,id) {
  const ids=hoja.getRange(2,1,Math.max(hoja.getLastRow()-1,0),1).getValues();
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
