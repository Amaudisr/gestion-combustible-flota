(() => {
  'use strict';

  const money = value => new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP', maximumFractionDigits: 2 }).format(Number(value) || 0);
  const number = value => new Intl.NumberFormat('es-DO', { maximumFractionDigits: 1 }).format(Number(value) || 0);
  const safe = value => { const node = document.createElement('span'); node.textContent = String(value ?? ''); return node.innerHTML; };
  const toDate = value => { const date = new Date(value); return Number.isNaN(date.getTime()) ? null : date; };
  const fmtDate = value => { const date = toDate(value); return date ? new Intl.DateTimeFormat('es-DO', { day: 'numeric', month: 'short', year: 'numeric' }).format(date) : String(value || '—'); };
  const range = { value: '30' };

  function loadsInRange() {
    const loads = Array.isArray(window.state?.cargas) ? window.state.cargas : [];
    if (range.value === 'all') return loads;
    const days = Number(range.value) || 30;
    const cutoff = new Date(); cutoff.setHours(0, 0, 0, 0); cutoff.setDate(cutoff.getDate() - days + 1);
    return loads.filter(load => { const date = toDate(load.fecha); return date && date >= cutoff; });
  }

  function svgBars(items, valueKey, formatter) {
    const max = Math.max(1, ...items.map(item => Number(item[valueKey]) || 0));
    const width = 560, height = 190, pad = 16, gap = 9;
    const barWidth = Math.max(10, (width - pad * 2 - gap * (items.length - 1)) / Math.max(1, items.length));
    const bars = items.map((item, index) => {
      const value = Number(item[valueKey]) || 0, barHeight = Math.max(value ? 4 : 0, (value / max) * 124);
      const x = pad + index * (barWidth + gap), y = 145 - barHeight;
      return `<g><rect x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" rx="5" fill="url(#dashGradient)"/><text x="${x + barWidth / 2}" y="164" text-anchor="middle">${safe(item.label)}</text><title>${safe(item.label)}: ${safe(formatter(value))}</title></g>`;
    }).join('');
    return `<svg class="dash-chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Gráfico de consumo de los últimos períodos"><defs><linearGradient id="dashGradient" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#40b8d2"/><stop offset="1" stop-color="#2878c9"/></linearGradient></defs><path d="M12 146H548" stroke="#e8eef5"/>${bars}</svg>`;
  }

  function monthSeries(loads) {
    const months = [];
    for (let i = 5; i >= 0; i--) { const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - i); months.push({ key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`, label: new Intl.DateTimeFormat('es-DO', { month: 'short' }).format(date).replace('.', '') }); }
    return months.map(month => ({ ...month, gallons: loads.reduce((sum, load) => { const date = toDate(load.fecha); return sum + (date && `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}` === month.key ? Number(load.galones) || 0 : 0); }, 0) }));
  }

  function vehicleRanking(loads) {
    const totals = new Map();
    loads.forEach(load => { const name = load.vehiculo || load.placa || 'Vehículo'; const item = totals.get(name) || { name, gallons: 0, spend: 0, count: 0 }; item.gallons += Number(load.galones) || 0; item.spend += Number(load.total) || 0; item.count++; totals.set(name, item); });
    return [...totals.values()].sort((a, b) => b.gallons - a.gallons).slice(0, 5);
  }

  function render() {
    const home = document.getElementById('inicio');
    if (!home || !window.state) return;
    const loads = loadsInRange();
    const vehicles = Array.isArray(window.state.vehiculos) ? window.state.vehiculos : [];
    const gallons = loads.reduce((sum, load) => sum + (Number(load.galones) || 0), 0);
    const spend = loads.reduce((sum, load) => sum + (Number(load.total) || 0), 0);
    const activeVehicles = vehicles.filter(vehicle => vehicle.activo !== false && String(vehicle.activo).toLowerCase() !== 'false').length;
    const average = gallons ? spend / gallons : 0;
    const series = monthSeries(loads), ranking = vehicleRanking(loads);
    const recent = [...loads].sort((a, b) => (toDate(b.fecha)?.getTime() || 0) - (toDate(a.fecha)?.getTime() || 0)).slice(0, 5);
    const colors = ['#2878c9', '#26a58a', '#f0a64b', '#8e75d4', '#e16c78'];
    const fuels = new Map(); loads.forEach(load => { const key = load.combustible || 'Sin especificar'; fuels.set(key, (fuels.get(key) || 0) + (Number(load.galones) || 0)); });
    const fuelRows = [...fuels.entries()].sort((a, b) => b[1] - a[1]);
    const totalFuel = fuelRows.reduce((sum, item) => sum + item[1], 0);
    let offset = 0;
    const conic = fuelRows.length ? `conic-gradient(${fuelRows.map(([name, value], index) => { const start = offset; offset += totalFuel ? value / totalFuel * 100 : 0; return `${colors[index % colors.length]} ${start}% ${offset}%`; }).join(',')})` : '#e8eef5';
    const isHome = home.dataset.dashboardReady === 'true';

    home.dataset.dashboardReady = 'true';
    home.innerHTML = `
      <section class="dash-hero"><div class="dash-hero-copy"><span class="dash-overline">CENTRO DE OPERACIONES</span><h2>Hola, ${safe((window.session?.nombre || 'equipo').split(' ')[0])}.</h2><p>El rendimiento de tu flota, claro y al día.</p><div class="dash-hero-actions"><button class="dash-primary" data-dash-page="carga">＋ Registrar carga</button><button class="dash-ghost" data-dash-page="informes">Ver informes <span aria-hidden="true">↗</span></button></div></div><div class="dash-hero-art" aria-hidden="true"><div class="dash-orbit orbit-a"></div><div class="dash-orbit orbit-b"></div><span class="dash-pump">⛽</span><span class="dash-art-caption">FLOTA · RD</span></div></section>
      <div class="dash-toolbar"><div><span class="dash-overline">RESUMEN DE FLOTA</span><h2>Tu operación en cifras</h2></div><label class="dash-range-label" for="dash-range">Período<select id="dash-range"><option value="30">Últimos 30 días</option><option value="90">Últimos 90 días</option><option value="all">Todo el historial</option></select></label></div>
      <section class="dash-kpis" aria-label="Indicadores principales"><article class="dash-kpi"><span class="dash-kpi-icon blue">◉</span><span class="dash-kpi-label">Combustible utilizado</span><strong>${number(gallons)} <small>gal</small></strong><span class="dash-kpi-note">En el período seleccionado</span></article><article class="dash-kpi"><span class="dash-kpi-icon teal">RD</span><span class="dash-kpi-label">Gasto en combustible</span><strong>${money(spend)}</strong><span class="dash-kpi-note">${loads.length} ${loads.length === 1 ? 'carga registrada' : 'cargas registradas'}</span></article><article class="dash-kpi"><span class="dash-kpi-icon amber">▣</span><span class="dash-kpi-label">Vehículos activos</span><strong>${activeVehicles}<small> / ${vehicles.length}</small></strong><span class="dash-kpi-note">Unidades en la flota</span></article><article class="dash-kpi"><span class="dash-kpi-icon violet">↗</span><span class="dash-kpi-label">Costo promedio / galón</span><strong>${money(average)}</strong><span class="dash-kpi-note">Promedio del período</span></article></section>
      <section class="dash-grid"><article class="dash-panel dash-consumption"><div class="dash-panel-head"><div><span class="dash-overline">TENDENCIA</span><h3>Consumo mensual</h3></div><span class="dash-unit-pill">GALONES</span></div><div class="dash-chart-legend"><i></i> Galones registrados</div>${svgBars(series, 'gallons', number)}</article><article class="dash-panel dash-fuel"><div class="dash-panel-head"><div><span class="dash-overline">DISTRIBUCIÓN</span><h3>Por combustible</h3></div></div><div class="dash-fuel-content"><div class="dash-donut" style="background:${conic}"><div><strong>${number(totalFuel)}</strong><span>galones</span></div></div><div class="dash-legend">${fuelRows.map(([name, value], index) => `<div><i style="--legend-color:${colors[index % colors.length]}"></i><span>${safe(name)}</span><strong>${number(value)} gal</strong></div>`).join('') || '<p class="dash-empty-note">Aún no hay cargas en este período.</p>'}</div></div></article></section>
      <section class="dash-grid dash-grid-lower"><article class="dash-panel dash-ranking"><div class="dash-panel-head"><div><span class="dash-overline">USO DE LA FLOTA</span><h3>Vehículos con más consumo</h3></div><button class="dash-text-button" data-dash-page="vehiculos">Ver flota →</button></div>${ranking.length ? `<div class="dash-rank-list">${ranking.map((item, index) => `<div class="dash-rank-row"><span class="dash-rank-number">0${index + 1}</span><div class="dash-rank-main"><div class="dash-rank-label"><strong>${safe(item.name)}</strong><span>${item.count} ${item.count === 1 ? 'carga' : 'cargas'}</span></div><div class="dash-track"><i style="width:${Math.max(4, item.gallons / Math.max(1, ranking[0].gallons) * 100)}%"></i></div></div><strong class="dash-rank-value">${number(item.gallons)} <small>gal</small></strong></div>`).join('')}</div>` : '<p class="dash-empty-note">Los vehículos aparecerán aquí al registrar cargas.</p>'}</article><article class="dash-panel dash-recent"><div class="dash-panel-head"><div><span class="dash-overline">ACTIVIDAD RECIENTE</span><h3>Últimas cargas</h3></div><button class="dash-text-button" data-dash-page="historial">Ver historial →</button></div><div class="dash-recent-list">${recent.map(load => `<div class="dash-recent-row"><span class="dash-recent-icon">⛽</span><div class="dash-recent-info"><strong>${safe(load.vehiculo || 'Vehículo')}</strong><span>${safe(load.estacion || 'Estación')} · ${fmtDate(load.fecha)}</span></div><div class="dash-recent-total"><strong>${money(load.total)}</strong><span>${number(load.galones)} gal</span></div></div>`).join('') || '<p class="dash-empty-note">Todavía no hay cargas registradas.</p>'}</div></article></section>
      <footer class="dash-footer"><span><i></i> Datos sincronizados con tu operación</span><span>Actualizado ${new Intl.DateTimeFormat('es-DO', { hour: '2-digit', minute: '2-digit' }).format(new Date())}</span></footer>`;

    const select = document.getElementById('dash-range');
    if (select) { select.value = range.value; select.onchange = () => { range.value = select.value; render(); }; }
    home.querySelectorAll('[data-dash-page]').forEach(button => button.addEventListener('click', () => { const nav = document.querySelector(`.nav-button[data-page="${button.dataset.dashPage}"]`); if (nav) nav.click(); }));
    document.querySelectorAll('.version').forEach(element => { element.textContent = 'Versión 1.5.0'; });
    if (!isHome) home.classList.add('dashboard-home');
  }

  function loadStyles() {
    if (document.getElementById('dashboard-styles')) return;
    const link = document.createElement('link'); link.id = 'dashboard-styles'; link.rel = 'stylesheet'; link.href = './dashboard.css?v=1.5.0'; document.head.appendChild(link);
  }

  function start() {
    loadStyles();
    render();
    window.addEventListener('online', render);
    window.addEventListener('storage', render);
    window.setInterval(render, 1500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
