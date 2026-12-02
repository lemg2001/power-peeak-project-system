/**
 * POWER PEAK · v4 — Migración inicial: PLAN DEPORTIVO → PLANES (Fase 2).
 *
 * PASO 1: ejecuta  PL_migrarPlanesRevisar()  → solo MUESTRA en el registro qué se copiaría. No escribe nada.
 * PASO 2: si el resumen está bien, ejecuta  PL_migrarPlanesEscribir()  → copia los planes a PLANES.
 *
 * - PLAN DEPORTIVO NO se modifica (queda como histórico).
 * - De cada deportista se copia su paquete ACTUAL (el último con sesiones). Las sesiones ya tomadas
 *   se guardan en la columna SESIONES TOMADAS ANTES, para que el conteo siga donde iba.
 * - Se puede ejecutar varias veces: quien ya tiene un plan migrado se salta.
 * - Si un nombre de PLAN DEPORTIVO no coincide con ACCESOS, se avisa y no se copia (corrige el nombre y repite).
 */

const PL_MARCA_MIGRACION = 'Migrado de PLAN DEPORTIVO';

function PL_migrarPlanesRevisar() { pl_migrarPlanes_(false); }
function PL_migrarPlanesEscribir() { pl_migrarPlanes_(true); }

// Fecha de PLAN DEPORTIVO ('2026-11-24', '24/11/2026' o '24/11') → 'aaaa-mm-dd'
function pl_isoPlanViejo_(txt, anio) {
  const r = pl_iso_(txt);
  if (r) return r;
  const m = String(txt || '').trim().match(/^(\d{1,2})\s*[\/\-]\s*(\d{1,2})$/);
  if (!m) return '';
  const x = anio + '-' + pl_pad_(+m[2]) + '-' + pl_pad_(+m[1]);
  return pl_esIso_(x) ? x : '';
}

// Calcula las filas a copiar. Devuelve { filas: [...], lineas: [...], saltados: [...] }
function pl_planMigracion_() {
  const informe = { saltadas: [] };
  const viejos = pl_leerPlan_(informe);
  const acc = pl_leerAccesos_().filter(f => f.id);
  const actuales = pl_leerPlanes_();
  const yaMigrados = {};
  const conPlanes = {};
  actuales.forEach(p => { if (p.nota.indexOf(PL_MARCA_MIGRACION) === 0) yaMigrados[p.dep] = true; else conPlanes[p.dep] = true; });
  const hoy = pl_hoy_(), anio = hoy.slice(0, 4), usados = {};
  const filas = [], lineas = [], saltados = informe.saltadas.slice();

  viejos.forEach(v => {
    const t = pl_tokens_(v.nombre), cl = pl_clave_(v.nombre);
    let d = acc.filter(f => f.clave === cl);
    if (d.length !== 1) d = acc.filter(f => pl_mismo_(t, pl_tokens_(f.nombre)));
    if (d.length !== 1) { saltados.push(v.nombre + ': ' + (d.length ? 'coincide con varios en ACCESOS (' + d.map(f => f.nombre).join(', ') + ')' : 'no está en ACCESOS (revisa que el nombre sea igual)')); return; }
    d = d[0];
    if (yaMigrados[d.id]) { saltados.push(v.nombre + ': ya tiene un plan migrado (no se repite)'); return; }
    if (conPlanes[d.id]) { saltados.push(v.nombre + ': ya tiene planes registrados en la app (no se copia para no duplicar)'); return; }
    if (usados[d.id]) { saltados.push(v.nombre + ': nombre repetido en PLAN DEPORTIVO (ya se tomó la otra fila de ' + d.nombre + ')'); return; }
    const tipo = /^\s*SEMI/i.test(v.plan || '') ? 'SEMI' : /^\s*PERSO/i.test(v.plan || '') ? 'PERSO' : '';
    if (!tipo) { saltados.push(v.nombre + ': no reconozco el tipo de plan "' + (v.plan || 'vacío') + '" (debe empezar por PERSO o SEMI)'); return; }
    if ([1, 2, 3].indexOf(v.freq) < 0) { saltados.push(v.nombre + ': no reconozco las sesiones por semana en "' + (v.plan || '') + '" (ej.: PERSO 2 SEM)'); return; }
    usados[d.id] = true;

    const pk = v.paquetes || [], cp = pk.length ? pk[pk.length - 1] : { n: 1, ses: [] };
    const total = v.freq * 4, tomadas = Math.min(cp.ses.length, total);
    const fechas = cp.ses.map(s => s.f).filter(Boolean).sort();
    let vence = pl_isoPlanViejo_(v.vence, anio);
    let ini = fechas[0] || (vence ? pl_sumarDias_(vence, -PL_DIAS_VIGENCIA) : '');
    let estimado = false;
    if (!vence && ini) { vence = pl_sumarDias_(ini, PL_DIAS_VIGENCIA); estimado = true; }
    let est;
    if (tomadas >= total) est = 'FINALIZADO';
    else if (v.estado === 'ACTIVO') {
      if (!ini) { ini = hoy; vence = pl_sumarDias_(hoy, PL_DIAS_VIGENCIA); estimado = true; }
      est = vence < hoy ? 'VENCIDO' : 'ACTIVO';
    } else est = 'VENCIDO';
    const fPago = pl_isoPlanViejo_(v.nota, anio);
    const pago = v.pagoPend ? (/ABON/i.test(v.nota || '') ? 'ABONO' : 'PENDIENTE') : 'PAGADO';
    const nota = PL_MARCA_MIGRACION + ' (paquete ' + cp.n + ', plan "' + (v.plan || '') + '", estado "' + (v.estado || '') + '")' +
      (estimado ? ' · fechas estimadas' : '') + (v.nota && !fPago ? ' · nota de pago: ' + v.nota : '');
    filas.push({ dep: d.id, 'TIPO': tipo, 'SESIONES POR SEMANA': v.freq, 'TOTAL SESIONES': total, 'VALOR': v.valor || '', 'ESTADO PAGO': pago,
      'ABONO': '', 'MÉTODO': '', 'CUENTA': '', 'FECHA PAGO': fPago, 'ESTADO PLAN': est, 'INICIO': ini, 'VENCE': vence,
      'SEMANAS EXTENDIDAS': 0, 'NOTA': pl_textoCorto_(nota, 500), 'SESIONES TOMADAS ANTES': tomadas, nombre: d.nombre });
    lineas.push('• ' + d.nombre + ' (' + d.id + '): ' + PL_TIPOS[tipo] + ' ' + v.freq + '/sem · ' + tomadas + ' de ' + total + ' sesiones tomadas · ' +
      est + ' · inicio ' + pl_fechaTxt_(ini) + ', vence ' + pl_fechaTxt_(vence) + (estimado ? ' (estimadas)' : '') + ' · pago ' + pago + (v.valor ? ' ' + pl_dinero_(v.valor) : ''));
  });
  return { filas: filas, lineas: lineas, saltados: saltados };
}

function pl_migrarPlanes_(escribir) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const m = pl_planMigracion_();
    const cuenta = {};
    m.filas.forEach(f => { cuenta[f['ESTADO PLAN']] = (cuenta[f['ESTADO PLAN']] || 0) + 1; });
    Logger.log((escribir ? '✍️ MIGRACIÓN (escribiendo en PLANES)' : '👀 REVISIÓN (no se escribe nada)') + ' — planes a copiar: ' + m.filas.length +
      ' · ' + Object.keys(cuenta).map(k => k + ': ' + cuenta[k]).join(' · '));
    m.lineas.forEach(s => Logger.log(s));
    Logger.log('— No se copian (' + m.saltados.length + '):');
    m.saltados.forEach(s => Logger.log('   ' + s));
    if (!escribir) { Logger.log('Si todo está bien, ejecuta PL_migrarPlanesEscribir. PLAN DEPORTIVO no se modifica.'); return m; }
    if (!m.filas.length) { Logger.log('No hay nada nuevo para copiar.'); return m; }
    const h = pl_hojaV4_(PL_HOJA_PLANES);
    const c = pl_columnas_(h, 1), ancho = h.getLastColumn();
    let id = +pl_siguienteIdPlan_(pl_leerPlanes_()).slice(4);
    const valores = m.filas.map(f => {
      const fila = new Array(ancho).fill('');
      const poner = (k, v) => { if (c[k]) fila[c[k] - 1] = pl_textoSeguro_(v); };
      poner('ID', 'PLA-' + pl_pad_(id++, 4)); poner('DEPORTISTA ID', f.dep);
      Object.keys(f).forEach(k => { if (k !== 'dep' && k !== 'nombre') poner(k, f[k]); });
      return fila;
    });
    const desde = h.getLastRow() + 1;
    h.getRange(desde, 1, valores.length, ancho).setNumberFormat('@').setValues(valores);
    pl_registrar_('Dueño (editor)', 'S', 'Migró ' + valores.length + ' plan(es) de PLAN DEPORTIVO a PLANES', '', '');
    Logger.log('✅ Listo: ' + valores.length + ' plan(es) copiados a PLANES (filas ' + desde + ' a ' + (desde + valores.length - 1) + ').');
    return m;
  } finally { lock.releaseLock(); }
}
