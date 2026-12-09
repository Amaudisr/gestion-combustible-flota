const SHEETS=['Usuarios','Vehiculos','Cargas','Estaciones','Correcciones','Configuracion'];
const DEFAULT_CONFIG={precio_galon_dop:'0',moneda:'DOP',unidad_combustible:'galon',unidad_distancia:'kilometro'};

function doGet(e){
  try{
    const action=e&&e.parameter?(e.parameter.action||'estado'):'estado';
    if(action==='estado')return json({ok:true,mensaje:'API de combustible disponible'});
    if(action==='vehiculos')return json({ok:true,datos:leerTablaSinInicializar('Vehiculos')});
    if(action==='cargas')return json({ok:true,datos:leerTablaSinInicializar('Cargas')});
    if(action==='configuracion')return json({ok:true,datos:obtenerConfiguracionSinInicializar()});
    return json({ok:false,error:'Acción no reconocida'});
  }catch(error){return json({ok:false,error:error.message});}
}

function doPost(e){
  try{
    if(!e||!e.postData||!e.postData.contents)throw new Error('Solicitud vacía');
    const datos=JSON.parse(e.postData.contents);
    if(datos.action==='crearCarga')return json({ok:true,id:agregarCarga(datos)});
    if(datos.action==='crearVehiculo')return json({ok:true,id:agregarVehiculo(datos)});
    if(datos.action==='actualizarVehiculo')return json({ok:true,id:actualizarVehiculo(datos)});
    if(datos.action==='guardarConfiguracion')return json({ok:true,datos:guardarConfiguracion(datos)});
    throw new Error('Acción no reconocida');
  }catch(error){console.error(error&&error.stack?error.stack:error);return json({ok:false,error:error.message});}
}

function inicializarHojas(){
  const libro=SpreadsheetApp.getActiveSpreadsheet();
  const encabezados={
    Usuarios:['id','nombre','correo','rol','activo','creado_en'],
    Vehiculos:['id','nombre','tipo','conductor_id','conductor','activo','creado_en'],
    Cargas:['id','vehiculo_id','vehiculo','estacion','fecha','galones','precio_galon','total','kilometraje','tanque_lleno','foto_odometro','foto_dispensador','usuario_id','sincronizada','creada_en'],
    Estaciones:['id','nombre','activo'],
    Correcciones:['id','carga_id','usuario_id','usuario','campo','valor_anterior','valor_nuevo','fecha'],
    Configuracion:['clave','valor']
  };

  Object.entries(encabezados).forEach(([nombre,columnas])=>{
    let hoja=libro.getSheetByName(nombre);
    if(!hoja)hoja=libro.insertSheet(nombre);
    if(hoja.getRange(1,1,1,columnas.length).getValues()[0].every(v=>v==='')){
      hoja.getRange(1,1,1,columnas.length).setValues([columnas]);
      hoja.setFrozenRows(1);
    }
  });

  const hojaConfiguracion=libro.getSheetByName('Configuracion');
  const ultimaFila=hojaConfiguracion.getLastRow();
  const claves=ultimaFila>=2?hojaConfiguracion.getRange(2,1,ultimaFila-1,1).getDisplayValues().flat():[];
  Object.entries(DEFAULT_CONFIG).forEach(([clave,valor])=>{
    if(!claves.includes(clave))hojaConfiguracion.appendRow([clave,valor]);
  });
  SpreadsheetApp.flush();
}

function obtenerHojaSinInicializar(nombre){
  const hoja=SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre);
  if(!hoja)throw new Error('La hoja '+nombre+' no existe. Ejecuta inicializarHojas primero.');
  return hoja;
}

function obtenerHoja(nombre){
  inicializarHojas();
  return obtenerHojaSinInicializar(nombre);
}

function agregarVehiculo(datos){
  if(!datos.nombre)throw new Error('Falta el nombre o placa del vehículo');
  const hoja=obtenerHojaSinInicializar('Vehiculos');
  const id=datos.id||Utilities.getUuid();
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    if(buscarFilaPorId(hoja,id)===-1){
      hoja.appendRow([id,datos.nombre,datos.tipo||'Camión','',datos.conductor||'',datos.activo!==false,new Date()]);
      SpreadsheetApp.flush();
    }
  }finally{lock.releaseLock();}
  return id;
}

function actualizarVehiculo(datos){
  const hoja=obtenerHojaSinInicializar('Vehiculos');
  const fila=buscarFilaPorId(hoja,datos.id);
  if(fila===-1)throw new Error('No se encontró el vehículo para actualizar');
  hoja.getRange(fila,6).setValue(datos.activo);
  SpreadsheetApp.flush();
  return datos.id;
}

function agregarCarga(datos){
  if(!datos.vehiculoId||!datos.estacion||!datos.fecha)throw new Error('Faltan datos obligatorios de la carga');
  if(!datos.fotoOdometro||!datos.fotoDispensador)throw new Error('Las dos fotos son obligatorias');
  const galones=Number(datos.galones);const kilometraje=Number(datos.kilometraje);
  if(!(galones>0)||!(kilometraje>=0))throw new Error('Galones o kilometraje inválidos');
  const config=obtenerConfiguracionSinInicializar();
  const precio=Number(config.precio_galon_dop);
  if(!(precio>0))throw new Error('El administrador todavía no ha configurado un precio válido');
  const hoja=obtenerHojaSinInicializar('Cargas');
  const id=datos.id||Utilities.getUuid();
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    if(buscarFilaPorId(hoja,id)!==-1)return id;
    const fotoOdometro=guardarFoto(datos.fotoOdometro,'odometro-'+id);
    const fotoDispensador=guardarFoto(datos.fotoDispensador,'dispensador-'+id);
    hoja.appendRow([id,datos.vehiculoId,datos.vehiculo||'',datos.estacion,datos.fecha,galones,precio,galones*precio,kilometraje,datos.tanqueLlena||'',fotoOdometro,fotoDispensador,datos.usuarioId||'',true,new Date()]);
    SpreadsheetApp.flush();
  }finally{lock.releaseLock();}
  return id;
}

function guardarConfiguracion(datos){
  if(!validarPinAdministrador(datos.adminPin))throw new Error('PIN de administrador incorrecto');
  if(datos.clave!== 'precio_galon_dop')throw new Error('Ese parámetro no se puede modificar desde esta pantalla');
  const valor=Number(datos.valor);
  if(!(valor>0)||!Number.isFinite(valor))throw new Error('El precio debe ser mayor que cero');
  const hoja=obtenerHojaSinInicializar('Configuracion');
  const fila=buscarFilaPorClave(hoja,datos.clave);
  const anterior=fila===-1?'':hoja.getRange(fila,2).getValue();
  if(fila===-1)hoja.appendRow([datos.clave,valor]);else hoja.getRange(fila,2).setValue(valor);
  registrarCambioConfiguracion(datos.clave,anterior,valor);
  SpreadsheetApp.flush();
  return obtenerConfiguracionSinInicializar();
}

function validarPinAdministrador(pin){
  const configurado=PropertiesService.getScriptProperties().getProperty('ADMIN_PIN');
  return Boolean(configurado&&String(pin)===configurado);
}

function buscarFilaPorClave(hoja,clave){
  const ultima=hoja.getLastRow();if(ultima<2)return-1;
  const valores=hoja.getRange(2,1,ultima-1,1).getValues();
  const indice=valores.findIndex(fila=>String(fila[0])===String(clave));
  return indice<0?-1:indice+2;
}

function registrarCambioConfiguracion(clave,anterior,nuevo){
  const hoja=obtenerHojaSinInicializar('Correcciones');
  hoja.appendRow([Utilities.getUuid(),'','ADMIN','Administrador','configuracion.'+clave,String(anterior),String(nuevo),new Date()]);
}

function obtenerConfiguracion(){return obtenerConfiguracionSinInicializar();}

function obtenerConfiguracionSinInicializar(){
  const resultado=Object.assign({},DEFAULT_CONFIG);
  const filas=leerTablaSinInicializar('Configuracion');
  filas.forEach(fila=>{if(fila.clave)resultado[fila.clave]=fila.valor;});
  return resultado;
}

function guardarFoto(dataUrl,nombre){
  const coincidencia=/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/.exec(dataUrl||'');
  if(!coincidencia)throw new Error('Formato de foto inválido: '+nombre);
  const bytes=Utilities.base64Decode(coincidencia[2]);
  const tipo=coincidencia[1];
  const carpeta=getOrCreatePhotoFolder();
  const extension=tipo.split('/')[1].replace('jpeg','jpg');
  const archivo=carpeta.createFile(Utilities.newBlob(bytes,tipo,nombre+'.'+extension));
  return archivo.getUrl();
}

function getOrCreatePhotoFolder(){
  const nombre='Flota - Fotos combustible';
  const carpetas=DriveApp.getFoldersByName(nombre);
  return carpetas.hasNext()?carpetas.next():DriveApp.createFolder(nombre);
}

function obtenerCarpetaFotos(){return getOrCreatePhotoFolder();}

function buscarFilaPorId(hoja,id){
  const ultima=hoja.getLastRow();if(ultima<2)return-1;
  const ids=hoja.getRange(2,1,ultima-1,1).getValues();
  const indice=ids.findIndex(fila=>String(fila[0])===String(id));
  return indice<0?-1:indice+2;
}

function leerTabla(nombre){return leerTablaSinInicializar(nombre);}

function leerTablaSinInicializar(nombre){
  const hoja=obtenerHojaSinInicializar(nombre);
  const valores=hoja.getDataRange().getDisplayValues();
  if(valores.length<2)return[];
  const encabezados=valores.shift();
  return valores.filter(fila=>fila.some(valor=>valor!=='')).map(fila=>Object.fromEntries(encabezados.map((encabezado,indice)=>[encabezado,fila[indice]])));
}

function json(datos){
  return ContentService.createTextOutput(JSON.stringify(datos)).setMimeType(ContentService.MimeType.JSON);
}
