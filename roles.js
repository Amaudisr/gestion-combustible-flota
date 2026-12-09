(() => {
  const roles=[{name:'Administrador',summary:'Control total de configuración y operaciones.',permissions:['Administrar vehículos','Cambiar configuración','Consultar informes','Administrar usuarios']},{name:'Conductor',summary:'Registra cargas y consulta la operación asignada.',permissions:['Registrar cargas','Adjuntar fotos','Consultar vehículos asignados','Sin permisos administrativos']},{name:'Auditor',summary:'Revisa cargas e informes sin modificar registros.',permissions:['Consultar cargas','Consultar informes','Revisar comprobantes','Solo lectura']}];
  const container=$('#role-cards');
  if(!container)return;
  container.innerHTML=roles.map(role=>`<article class="role-card"><h3>${role.name}</h3><p class="muted">${role.summary}</p><ul>${role.permissions.map(p=>`<li>${p}</li>`).join('')}</ul></article>`).join('');
})();
