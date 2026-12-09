(() => {
  const style = document.createElement('style');
  style.textContent = `
    #configuracion, #usuarios { max-width: 1180px; }
    #configuracion .section-title, #usuarios .section-title { height: 58px; margin: 0 0 18px; padding-bottom: 14px; align-items: flex-end; border-bottom: 1px solid #e3e9ef; }
    #configuracion .section-title h2, #usuarios .section-title h2 { font-size: 24px; letter-spacing: -.7px; }
    #configuracion .panel, #usuarios .panel { padding: 24px; border: 1px solid #e3e8ef; border-radius: 16px; box-shadow: 0 10px 28px rgba(23,43,70,.07); }
    #configuracion .form-intro { height: 52px; display: flex; align-items: center; gap: 12px; padding-bottom: 16px; }
    #configuracion .form-intro h3 { margin: 0 0 4px; font-size: 15px; }
    #configuracion .form-intro p { margin: 0; color: #8794a5; font-size: 11px; }
    #configuracion .form-icon { width: 40px; height: 40px; display: grid; place-items: center; flex: none; border-radius: 12px; background: #edf4fb; color: #2878c9; font-size: 18px; }
    #configuracion .config-grid { grid-template-columns: repeat(2, minmax(0,1fr)); gap: 14px 18px; margin: 18px 0; padding-top: 18px; border-top: 1px solid #edf1f5; }
    #configuracion .grid label, #usuarios .muted { line-height: 1.5; }
    #configuracion .pin-field { max-width: 420px; margin: 4px 0 16px; }
    #configuracion .pin-field input { margin-top: 7px; }
    #configuracion #save-settings { min-width: 158px; }
    #configuracion #settings-status { min-height: 18px; margin: 12px 0 0; }
    #usuarios .panel > h3 { margin: 0 0 5px; font-size: 16px; }
    #usuarios .panel > .muted { margin: 0; }
    #usuarios .role-cards { grid-template-columns: repeat(3, minmax(0,1fr)); gap: 14px; margin-top: 20px; }
    #usuarios .role-card { position: relative; min-height: 220px; overflow: hidden; padding: 18px; border: 1px solid #e3e9ef; border-radius: 14px; background: linear-gradient(145deg,#fff,#f9fbfd); }
    #usuarios .role-card:before { content: ''; position: absolute; top: 0; left: 0; width: 100%; height: 3px; background: linear-gradient(90deg,#65a8df,#2878c9); }
    #usuarios .role-card h3 { display: flex; align-items: center; min-height: 34px; margin: 0 0 8px; padding-bottom: 10px; border-bottom: 1px solid #edf1f5; font-size: 14px; }
    #usuarios .role-card p { min-height: 42px; margin: 8px 0 10px; font-size: 10px; line-height: 1.55; }
    #usuarios .role-card ul { margin: 0; padding-left: 17px; }
    #usuarios .role-card li { margin: 7px 0; color: #68788b; font-size: 10px; }
    #usuarios .user-preview { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); column-gap: 14px; row-gap: 8px; margin-top: 18px; padding: 16px 18px; border: 1px solid #e4eaf1; border-radius: 12px; background: #f8fafc; }
    #usuarios .user-preview > strong { grid-column: 1 / -1; margin-bottom: 3px; color: #41546b; font-size: 11px; }
    #usuarios .user-preview p { margin: 0; padding: 10px 12px; border-left: 3px solid #69a4d5; border-radius: 8px; background: #fff; color: #64758a; font-size: 10px; line-height: 1.5; }
    @media(max-width:900px) { #usuarios .role-cards { grid-template-columns: 1fr 1fr; } }
    @media(max-width:680px) {
      #configuracion, #usuarios { max-width: none; }
      #configuracion .section-title, #usuarios .section-title { height: 50px; margin: 0 0 13px; }
      #configuracion .section-title h2, #usuarios .section-title h2 { font-size: 20px; }
      #configuracion .panel, #usuarios .panel { padding: 17px; border-radius: 13px; }
      #configuracion .config-grid, #usuarios .role-cards, #usuarios .user-preview { grid-template-columns: 1fr; }
      #usuarios .role-card { min-height: 0; }
      #usuarios .role-card p { min-height: 0; }
      #usuarios .user-preview { column-gap: 0; }
    }
  `;
  document.head.appendChild(style);

  const roles = [
    { name: 'Administrador', summary: 'Control total de configuración y operaciones.', permissions: ['Administrar vehículos', 'Cambiar configuración', 'Consultar informes', 'Administrar usuarios'] },
    { name: 'Conductor', summary: 'Registra cargas y consulta la operación asignada.', permissions: ['Registrar cargas', 'Adjuntar comprobantes', 'Consultar vehículos asignados', 'Sin permisos administrativos'] },
    { name: 'Auditor', summary: 'Consulta información para revisión y seguimiento.', permissions: ['Consultar cargas e informes', 'Revisar comprobantes', 'No puede registrar cargas', 'Solo tiene acceso de lectura'] }
  ];

  const escapeHtml = value => {
    const node = document.createElement('span');
    node.textContent = value;
    return node.innerHTML;
  };

  const container = document.getElementById('role-cards');
  if (container) {
    container.innerHTML = roles.map(role => `
      <article class="role-card">
        <h3>${escapeHtml(role.name)}</h3>
        <p class="muted">${escapeHtml(role.summary)}</p>
        <ul>${role.permissions.map(permission => `<li>${escapeHtml(permission)}</li>`).join('')}</ul>
      </article>`).join('');
  }
})();
