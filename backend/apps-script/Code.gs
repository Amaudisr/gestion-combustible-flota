const SHEETS=['Usuarios','Vehiculos','Cargas','Estaciones','Correcciones','Configuracion','Accesos'];
const DEFAULT_CONFIG={precio_galon_dop:'0',moneda:'DOP',unidad_combustible:'galon',unidad_distancia:'kilometro'};
const INITIAL_USERS=[
  {nombre:'Amaudis Rafael',correo:'amaudisrafael@gmail.com',rol:'Administrador'},
  {nombre:'Amaudis',correo:'amaudisr@gmail.com',rol:'Conductor'}
];

function doGet(e){
  try{
    const action=e&&e.parameter?(e.parameter.action||'estado'):'estado';
    if(action==='estado')return json({ok:true,mensaje:'API de combustible disponible',version:'1.1.0'});
    if(action==='auth-config')return json({ok:true,googleClientId:PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID')||''});
    if(action==='google-session')return verificarSesionDesdeGoogle(e.parameter.credential);
    if(action==='registrar-acceso'){
      const usuario=verificarUsuarioGoogle(e.parameter.credential);
      if(!usuario)return json({ok:false,error:'Sesión no autorizada'});
      registrarAcceso(usuario,e.parameter.tipo||'inicio','exitoso','Google');
      return json({ok:true,usuario:usuario});
    }
    const usuario=verificarUsuarioGoogle(e.parameter.credential);
    if(!usuario)return json({ok:false,error:'Debes iniciar sesión con una cuenta autorizada'});
    if(action==='vehiculos')return json({ok:true,datos:leerTablaSinInicializar('Vehiculos')});
    if(action==='cargas')return json({ok:true,datos:leerTablaSinInicializar('Cargas')});
    if(action==='configuracion')return json({ok:true,datos:obtenerConfiguracion()});
    return json({ok:false,error:'Acción no reconocida'});
  }catch(error){return json({ok:false,error:error.message});}
}

function doPost(e){
  try{
    if(!e||!e.postData||!e.postData.contents)throw new Error('Solicitud vacía');
    const datos=JSON.parse(e.postData.contents);
    const usuario=verificarUsuarioGoogle(datos.credential);
    if(!usuario)return json({ok:false,error:'Sesión no autorizada'});

    if(datos.action==='crearCarga'){
      if(!['Administrador','Conductor'].includes(usuario.rol))throw new Error('Tu rol no puede registrar cargas');
      return json({ok:true,id:agregarCarga(datos)});
    }
    if(datos.action==='crearVehiculo'||datos.action==='actualizarVehiculo'){
      if(usuario.rol!=='Administrador')throw new Error('Solo un administrador puede gestionar vehículos');
      return datos.action==='crearVehiculo'?json({ok:true,id:agregarVehiculo(datos)}):json({ok:true,id:actualizarVehiculo(datos)});
    }
    if(datos.action==='guardarConfiguracion'){
      if(usuario.rol!=='Administrador')throw new Error('Solo un administrador puede cambiar la configuración');
      return json({ok:true,datos:guardarConfiguracion(datos)});
    }
    throw new Error('Acción no reconocida');
  }catch(error){return json({ok:false,error:error.message});}
}

function inicializarHojas(){
  const libro=SpreadsheetApp.getActiveSpreadsheet();
  const encabezados={
    Usuarios:['id','nombre','correo','rol','activo','creado_en'],
    Vehiculos:['id','nombre','tipo','conductor_id','conductor','activo','creado_en'],
    Cargas:['id','vehiculo_id','vehiculo','estacion','fecha','galones','precio_galon','total','kilometraje','tanque_lleno','foto_odometro','foto_dispensador','usuario_id','sincronizada','creada_en'],
    Estaciones:['id','nombre','activo'],
    Correcciones:['id','carga_id','usuario_id','usuario','campo','valor_anterior','valor_nuevo','fecha'],
    Configuracion:['clave','valor'],
    Accesos:['id','correo','nombre','rol','tipo','resultado','metodo','fecha','detalles']
  };
  Object.entries(encabezados).forEach(([nombre,columnas])=>{let hoja=libro.getSheetByName(nombre);if(!hoja)hoja=libro.insertSheet(nombre);if(hoja.getRange(1,1,1,columnas.length).getValues()[0].every(v=>v==='')){hoja.getRange(1,1,1,columnas.length).setValues([columnas]);hoja.setFrozenRows(1);}});

  const usuarios=libro.getSheetByName('Usuarios');
  INITIAL_USERS.forEach(usuario=>{const filas=usuarios.getRange(2,1,Math.max(1,usuarios.getLastRow()-1),3).getDisplayValues();const existe=filas.some(fila=>String(fila[2]||fila[1]).toLowerCase().trim()===usuario.correo.toLowerCase());if(!existe)usuarios.appendRow([Utilities.getUuid(),usuario.nombre,usuario.correo,usuario.rol,true,new Date()]);});

  const hoja=libro.getSheetByName('Configuracion');const ultima=hoja.getLastRow();const existentes=ultima>=2?hoja.getRange(2,1,ultima-1,1).getDisplayValues().flat():[];Object.entries(DEFAULT_CONFIG).forEach(([clave,valor])=>{if(!existentes.includes(clave))hoja.appendRow([clave,valor]);});SpreadsheetApp.flush();
}

function verificarSesionDesdeGoogle(credential){
  if(!credential)return json({ok:false,error:'No se recibió una credencial de Google'});
  const usuario=verificarUsuarioGoogle(credential,true);
  if(!usuario)return json({ok:false,error:'Cuenta no autorizada'});
  registrarAcceso(usuario,'inicio','exitoso','Google');
  return json({ok:true,usuario:usuario});
}

function verificarUsuarioGoogle(credential,registrarRechazo){
  if(!credential)return null;
  const clientId=PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID');
  if(!clientId)return null;
  try{
    const response=UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token='+encodeURIComponent(credential),{muteHttpExceptions:true});
    if(response.getResponseCode()!==200)return null;
    const identidad=JSON.parse(response.getContentText());
    if(identidad.aud!==clientId)return null;
    if(!identidad.email_verified || identidad.email_verified==='false')return null;
    if(Number(identidad.exp)*1000<Date.now())return null;
    const correo=String(identidad.email||'').trim().toLowerCase();
    const hoja=SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Usuarios');
    if(!hoja)return null;
    const valores=hoja.getDataRange().getDisplayValues();
    if(valores.length<2)return null;
    const encabezados=valores.shift();
    const filas=valores.map(fila=>Object.fromEntries(encabezados.map((h,i)=>[h,fila[i]]))).filter(fila=>String(fila.correo||'').trim().toLowerCase()===correo&&String(fila.activo||'').toLowerCase()!=='false');
    const fila=filas[0];
    if(!fila){if(registrarRechazo)registrarAcceso({correo:correo,nombre:identidad.name||correo,rol:'Sin rol'},'intento','rechazado','Google');return null;}
    return {correo:correo,nombre:fila.nombre||identidad.name||correo,rol:fila.rol,id:fila.id||''};
  }catch(error){return null;}
}

function registrarAcceso(usuario,tipo,resultado,metodo){
  const hoja=SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Accesos');
  if(!hoja)return;
  hoja.appendRow([Utilities.getUuid(),usuario.correo||'',usuario.nombre||'',usuario.rol||'Sin rol',tipo||'inicio',resultado||'exitoso',metodo||'Google',new Date(),'']);
}

function obtenerHojaSinInicializar(nombre){const hoja=SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre);if(!hoja)throw new Error('Ejecuta inicializarHojas primero');return hoja;}
function leerTablaSinInicializar(nombre){const hoja=obtenerHojaSinInicializar(nombre);const valores=hoja.getDataRange().getDisplayValues();if(valores.length<2)return[];const encabezados=valores.shift();return valores.filter(fila=>fila.some(v=>v!=='')).map(fila=>Object.fromEntries(encabezados.map((h,i)=>[h,fila[i]])));}
function obtenerConfiguracion(){const resultado=Object.assign({},DEFAULT_CONFIG);leerTablaSinInicializar('Configuracion').forEach(fila=>{if(fila.clave)resultado[fila.clave]=fila.valor;});return resultado;}

function agregarVehiculo(datos){if(!datos.nombre)throw new Error('Falta el nombre');const hoja=obtenerHojaSinInicializar('Vehiculos');const id=datos.id||Utilities.getUuid();hoja.appendRow([id,datos.nombre,datos.tipo||'Camión','',datos.conductor||'',datos.activo!==false,new Date()]);return id;}
function actualizarVehiculo(datos){const hoja=obtenerHojaSinInicializar('Vehiculos');const fila=buscarFilaPorId(hoja,datos.id);if(fila===-1)throw new Error('Vehículo no encontrado');hoja.getRange(fila,6).setValue(datos.activo);return datos.id;}
function agregarCarga(datos){if(!datos.vehiculoId||!datos.estacion||!datos.fecha||!datos.fotoOdometro||!datos.fotoDispensador)throw new Error('Faltan datos obligatorios');const hoja=obtenerHojaSinInicializar('Cargas');const id=datos.id||Utilities.getUuid();const galones=Number(datos.galones),precio=Number(obtenerConfiguracion().precio_galon_dop),kilometraje=Number(datos.kilometraje);if(!(galones>0)||!(precio>0)||!(kilometraje>=0))throw new Error('Datos numéricos inválidos');hoja.appendRow([id,datos.vehiculoId,datos.vehiculo||'',datos.estacion,datos.fecha,galones,precio,galones*precio,kilometraje,datos.tanqueLlena||'',datos.fotoOdometro,datos.fotoDispensador,'',true,new Date()]);return id;}
function guardarConfiguracion(datos){if(!validarPinAdministrador(datos.adminPin))throw new Error('Confirmación administrativa incorrecta');const valor=Number(datos.valor);if(!(valor>0))throw new Error('Precio inválido');const hoja=obtenerHojaSinInicializar('Configuracion');const fila=buscarFilaPorClave(hoja,datos.clave);if(fila===-1)hoja.appendRow([datos.clave,valor]);else hoja.getRange(fila,2).setValue(valor);return obtenerConfiguracion();}
function validarPinAdministrador(pin){const configurado=PropertiesService.getScriptProperties().getProperty('ADMIN_PIN');return Boolean(configurado&&String(pin)===configurado);}
function buscarFilaPorClave(hoja,clave){const ultima=hoja.getLastRow();if(ultima<2)return-1;const valores=hoja.getRange(2,1,ultima-1,1).getValues();const i=valores.findIndex(fila=>String(fila[0])===String(clave));return i<0?-1:i+2;}
function buscarFilaPorId(hoja,id){const ultima=hoja.getLastRow();if(ultima<2)return-1;const ids=hoja.getRange(2,1,ultima-1,1).getValues();const i=ids.findIndex(fila=>String(fila[0])===String(id));return i<0?-1:i+2;}
function json(datos){return ContentService.createTextOutput(JSON.stringify(datos)).setMimeType(ContentService.MimeType.JSON);}
