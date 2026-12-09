(() => {
  const roles = [
    {
      name: 'Administrador',
      summary: 'Gestiona la plataforma y su configuración.',
      permissions: [
        'Gestionar vehículos y parámetros',
        'Configurar precio y tipos de combustible',
        'Consultar cargas e informes',
        'Administrar usuarios y asignar roles (al habilitar cuentas)'
      ]
    },
    {
      name: 'Conductor',
      summary: 'Registra las cargas de combustible de su operación.',
      permissions: [
        'Registrar cargas y adjuntar comprobantes',
        'Consultar los vehículos que se le asignen',
        'No puede cambiar la configuración',
        'No puede administrar cuentas ni roles'
      ]
    },
    {
      name: 'Auditor',
      summary: 'Consulta información para revisión y seguimiento.',
      permissions: [
        'Consultar cargas e informes',
        'Revisar datos y comprobantes',
        'No puede registrar ni modificar cargas',
        'No puede cambiar configuración ni administrar cuentas'
      ]
    }
  ];

  const container = document.getElementById('role-cards');
  if (!container) return;

  const escapeHtml = value => {
    const node = document.createElement('span');
    node.textContent = value;
    return node.innerHTML;
  };

  container.innerHTML = roles.map(role => `
    <article class="role-card">
      <div class="role-card-heading">
        <h3>${escapeHtml(role.name)}</h3>
        <span class="role-status">Definido</span>
      </div>
      <p>${escapeHtml(role.summary)}</p>
      <ul>${role.permissions.map(permission => `<li>${escapeHtml(permission)}</li>`).join('')}</ul>
    </article>
  `).join('');
})();
