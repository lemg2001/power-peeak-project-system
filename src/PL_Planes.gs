/**
 * POWER PEAK · v4 — Planes y pagos, tarifas y cuentas de transferencia (Fase 2).
 *
 * Pestañas: PLANES · TARIFAS · CUENTAS (las crea PL_prepararHojasV4).
 * Todo lo de pagos es SOLO para el administrador (pl_exigir_(token, ['A'])).
 * El deportista solo recibe el estado de SU plan, sin montos (ver PL_getResumen en PL_Codigo.gs).
 *
 * Fechas: se guardan como texto 'aaaa-mm-dd' y se calculan en hora de Bogotá.
 * Activador diario: ejecuta UNA VEZ  PL_instalarRevisionPlanes()  desde el editor.
 */

const PL_HOJA_PLANES = 'PLANES';
const PL_HOJA_TARIFAS = 'TARIFAS';
const PL_HOJA_CUENTAS_DESTINO = 'CUENTAS';
const PL_TIPOS = { PERSO: 'Personalizado', SEMI: 'Semipersonalizado' };
const PL_ESTADOS_PAGO = ['PAGADO', 'ABONO', 'PENDIENTE'];
const PL_METODOS = ['Efectivo', 'Transferencia'];
const PL_DIAS_VIGENCIA = 30;          // el plan vence 30 días después del inicio
const PL_TARIFA_MIN = 10000, PL_TARIFA_MAX = 10000000;
const PL_MAX_CUENTAS = 8;

// ---------- fechas (texto aaaa-mm-dd, hora de Bogotá) ----------
function pl_hoy_() { return Utilities.formatDate(new Date(), 'America/Bogota', 'yyyy-MM-dd'); }
function pl_esIso_(s) {
  const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return t.getUTCFullYear() === +m[1] && t.getUTCMonth() === +m[2] - 1 && t.getUTCDate() === +m[3];
}
function pl_sumarDias_(iso, n) {
  const p = String(iso).split('-').map(Number);
  const t = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
  return t.getUTCFullYear() + '-' + pl_pad_(t.getUTCMonth() + 1) + '-' + pl_pad_(t.getUTCDate());
}
function pl_diasEntre_(a, b) {          // días de a hasta b
  const x = String(a).split('-').map(Number), y = String(b).split('-').map(Number);
  return Math.round((Date.UTC(y[0], y[1] - 1, y[2]) - Date.UTC(x[0], x[1] - 1, x[2])) / 864e5);
}
// Convierte lo que haya en la celda (fecha, '2026-12-02', '2/12/2026') a 'aaaa-mm-dd' o ''.
function pl_iso_(v) {
  if (v instanceof Date) return isNaN(v.getTime()) ? '' : Utilities.formatDate(v, 'America/Bogota', 'yyyy-MM-dd');
  const s = String(v == null ? '' : v).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) { const r = m[1] + '-' + pl_pad_(+m[2]) + '-' + pl_pad_(+m[3]); return pl_esIso_(r) ? r : ''; }
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) { const r = m[3] + '-' + pl_pad_(+m[2]) + '-' + pl_pad_(+m[1]); return pl_esIso_(r) ? r : ''; }
  return '';
}
const PL_MESES_ = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
function pl_fechaTxt_(iso) { if (!iso) return '—'; const p = iso.split('-'); return +p[2] + ' ' + PL_MESES_[+p[1] - 1] + ' ' + p[0]; }
function pl_dinero_(n) { return '$' + String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
// Valor en pesos: acepta 180000, '180.000', '$ 180.000'. Devuelve entero o 0.
function pl_pesos_(v) {
  if (typeof v === 'number') return isFinite(v) && v > 0 ? Math.round(v) : 0;
  const s = String(v == null ? '' : v).replace(/[^\d]/g, '');
  return s ? Math.min(parseInt(s.slice(0, 10), 10), 999999999) : 0;
}
function pl_textoCorto_(s, n) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n || 200); }
function pl_planNombre_(p) { return (PL_TIPOS[p.tipo] || p.tipo || 'Plan') + ' · ' + p.freq + (p.freq > 1 ? ' sesiones' : ' sesión') + ' por semana'; }

// ---------- hojas ----------
function pl_hojaV4_(nombre) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let h = ss.getSheetByName(nombre);
  if (!h) {
    h = pl_crearHoja_(ss, nombre, PL_HOJAS_V4[nombre]);
    const ini = PL_DATOS_INICIALES[nombre];
    if (ini) h.getRange(2, 1, ini.length, ini[0].length).setValues(ini);
  } else pl_asegurarColumnas_(h, PL_HOJAS_V4[nombre], 1);
  return h;
}
function pl_filasHoja_(h) {
  if (!h || h.getLastRow() < 2) return [];
  return h.getRange(2, 1, h.getLastRow() - 1, h.getLastColumn()).getValues();
}

// ---------- TARIFAS ----------
function pl_leerTarifas_() {
  const t = { PERSO: { 1: 0, 2: 0, 3: 0 }, SEMI: { 1: 0, 2: 0, 3: 0 } };
  const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PL_HOJA_TARIFAS);
  if (!h) return t;
  const c = pl_columnas_(h, 1);
  pl_filasHoja_(h).forEach(f => {
    const tipo = c['TIPO'] ? pl_norm_(f[c['TIPO'] - 1]) : '';
    if (!t[tipo]) return;
    [1, 2, 3].forEach(n => { const k = c[n + ' POR SEMANA']; if (k) t[tipo][n] = pl_pesos_(f[k - 1]); });
  });
  return t;
}

// ---------- CUENTAS (de transferencia) ----------
function pl_leerCuentasDestino_() {
  const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PL_HOJA_CUENTAS_DESTINO);
  if (!h) return [];
  const c = pl_columnas_(h, 1);
  if (!c['TITULAR']) return [];
  const out = [];
  pl_filasHoja_(h).forEach((f, i) => {
    const n = pl_textoCorto_(f[c['TITULAR'] - 1], 40); if (!n) return;
    const a = c['ACTIVA'] ? pl_norm_(f[c['ACTIVA'] - 1]) : '';
    out.push({ fila: i + 2, n: n, activa: a === '' || a === 'SÍ' || a === 'SI' || a === 'TRUE' || a === 'ACTIVA' });
  });
  return out;
}
const pl_cuentasActivas_ = () => pl_leerCuentasDestino_().filter(x => x.activa).map(x => x.n);

// ---------- AJUSTES (solo administrador) ----------
function PL_ajustesLeer(token) {
  pl_exigir_(token, ['A']);
  return { tarifas: pl_leerTarifas_(), cuentas: pl_cuentasActivas_(), cupos: pl_cupos_() };
}

// t = { PERSO1: '180000', PERSO2: …, SEMI3: … }  (vacío = sin tarifa)
function PL_tarifasGuardar(token, t) {
  const ses = pl_exigir_(token, ['A']);
  t = t || {};
  const nuevas = { PERSO: {}, SEMI: {} };
  for (const tp of ['PERSO', 'SEMI']) for (const n of [1, 2, 3]) {
    const crudo = String(t[tp + n] == null ? '' : t[tp + n]).trim();
    const v = pl_pesos_(crudo);
    if (crudo && !(v >= PL_TARIFA_MIN && v <= PL_TARIFA_MAX))
      return { ok: false, msg: 'Revisa la tarifa de ' + PL_TIPOS[tp] + ' ' + n + ' por semana (entre $10.000 y $10.000.000, o vacía).' };
    nuevas[tp][n] = v;
  }
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const antes = pl_leerTarifas_(), cambios = [];
    for (const tp of ['PERSO', 'SEMI']) for (const n of [1, 2, 3])
      if (antes[tp][n] !== nuevas[tp][n]) cambios.push(PL_TIPOS[tp] + ' ' + n + '/sem: ' + (antes[tp][n] ? pl_dinero_(antes[tp][n]) : 'vacía') + ' → ' + (nuevas[tp][n] ? pl_dinero_(nuevas[tp][n]) : 'vacía'));
    if (!cambios.length) return { ok: false, msg: 'No cambiaste ninguna tarifa.' };
    const h = pl_hojaV4_(PL_HOJA_TARIFAS);
    const c = pl_columnas_(h, 1);
    const filas = pl_filasHoja_(h);
    for (const tp of ['PERSO', 'SEMI']) {
      let fila = 0;
      filas.forEach((f, i) => { if (!fila && c['TIPO'] && pl_norm_(f[c['TIPO'] - 1]) === tp) fila = i + 2; });
      if (!fila) fila = h.getLastRow() + 1;
      const val = { 'TIPO': tp };
      [1, 2, 3].forEach(n => { val[n + ' POR SEMANA'] = nuevas[tp][n] || ''; });
      pl_escribirFila_(h, fila, val);
    }
    pl_registrar_(ses.n || 'Administrador', 'A', 'Actualizó tarifas: ' + cambios.join('; '), '', '');
    return { ok: true, tarifas: pl_leerTarifas_() };
  } finally { lock.releaseLock(); }
}

// op: 'add' (agregar o reactivar) | 'del' (quitar: queda ACTIVA = NO; los pagos anteriores la conservan)
function PL_cuentaDestino(token, op, nombre) {
  const ses = pl_exigir_(token, ['A']);
  const n = pl_textoCorto_(nombre, 40);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const h = pl_hojaV4_(PL_HOJA_CUENTAS_DESTINO);
    const L = pl_leerCuentasDestino_(), activas = L.filter(x => x.activa);
    const x = L.filter(y => pl_sinTildes_(y.n) === pl_sinTildes_(n))[0];
    if (op === 'add') {
      if (n.length < 3) return { ok: false, msg: 'Escribe el nombre del titular de la cuenta (mínimo 3 letras).' };
      if (x && x.activa) return { ok: false, msg: 'Esa cuenta ya está en la lista.' };
      if (activas.length >= PL_MAX_CUENTAS) return { ok: false, msg: 'Máximo ' + PL_MAX_CUENTAS + ' cuentas activas.' };
      if (x) pl_escribirFila_(h, x.fila, { 'ACTIVA': 'SÍ' });
      else pl_escribirFila_(h, h.getLastRow() + 1, { 'TITULAR': n, 'ACTIVA': 'SÍ' });
      pl_registrar_(ses.n || 'Administrador', 'A', 'Agregó la cuenta de transferencia: ' + n, '', '');
      return { ok: true, cuentas: pl_cuentasActivas_() };
    }
    if (op === 'del') {
      if (!x || !x.activa) return { ok: false, msg: 'No encontré esa cuenta. Recarga la página.' };
      if (activas.length < 2) return { ok: false, msg: 'Debe quedar al menos una cuenta.' };
      pl_escribirFila_(h, x.fila, { 'ACTIVA': 'NO' });
      pl_registrar_(ses.n || 'Administrador', 'A', 'Quitó la cuenta de transferencia: ' + x.n + ' (los pagos anteriores la conservan)', '', '');
      return { ok: true, cuentas: pl_cuentasActivas_() };
    }
    throw new Error('Acción no válida.');
  } finally { lock.releaseLock(); }
}

// ---------- PLANES ----------
function pl_leerPlanes_() {
  const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PL_HOJA_PLANES);
  if (!h) return [];
  const c = pl_columnas_(h, 1);
  if (!c['ID'] || !c['DEPORTISTA ID']) return [];
  const g = (f, k) => c[k] ? f[c[k] - 1] : '';
  const t = (f, k) => String(g(f, k) == null ? '' : g(f, k)).trim();
  const out = [];
  pl_filasHoja_(h).forEach((f, i) => {
    const id = t(f, 'ID').toUpperCase(), dep = t(f, 'DEPORTISTA ID').toUpperCase();
    if (!id || !dep) return;
    const freq = pl_pesos_(g(f, 'SESIONES POR SEMANA'));
    const pago = pl_norm_(g(f, 'ESTADO PAGO'));
    out.push({ fila: i + 2, id: id, dep: dep, tipo: pl_norm_(g(f, 'TIPO')), freq: freq,
      total: pl_pesos_(g(f, 'TOTAL SESIONES')) || freq * 4, valor: pl_pesos_(g(f, 'VALOR')),
      pago: PL_ESTADOS_PAGO.indexOf(pago) >= 0 ? pago : 'PAGADO', abono: pl_pesos_(g(f, 'ABONO')),
      metodo: t(f, 'MÉTODO'), cuenta: t(f, 'CUENTA'), fPago: pl_iso_(g(f, 'FECHA PAGO')),
      est: pl_norm_(g(f, 'ESTADO PLAN')).replace(/ /g, '_') || 'POR_ACTIVAR',
      ini: pl_iso_(g(f, 'INICIO')), vence: pl_iso_(g(f, 'VENCE')), ext: pl_pesos_(g(f, 'SEMANAS EXTENDIDAS')),
      nota: t(f, 'NOTA'), antes: pl_pesos_(g(f, 'SESIONES TOMADAS ANTES')),
      solTxt: t(f, 'SOLICITUD'), solEst: pl_norm_(g(f, 'SOLICITUD ESTADO')), solFecha: t(f, 'SOLICITUD FECHA'), solResp: t(f, 'SOLICITUD RESPUESTA') });
  });
  return out;
}
// Sesiones ya usadas (descontadas) del plan: las de antes de la v4 + las de la AGENDA
// (asistidas + inasistencias no devueltas). Las reservadas NO cuentan aquí (ver pl_planNumeros_ en PL_Agenda.gs).
function pl_tomadas_(p) { const c = pl_conteoAgenda_(p.id); return Math.min((p.antes || 0) + c.asis + c.noA, p.total || 0); }
// ¿El plan está ACTIVO y vigente hoy?
function pl_planVigente_(p, hoy) { return p.est === 'ACTIVO' && (!p.vence || p.vence >= hoy) && pl_tomadas_(p) < p.total; }
// Estado del deportista: activo · pendiente (solo planes por activar) · inactivo (tuvo planes) · sinplan
function pl_estadoDep_(ps, hoy) {
  if (ps.some(p => pl_planVigente_(p, hoy))) return 'activo';
  if (ps.some(p => p.est === 'POR_ACTIVAR')) return 'pendiente';
  return ps.some(p => p.est !== 'ANULADO') ? 'inactivo' : 'sinplan';
}
function pl_siguienteIdPlan_(planes) {
  let max = 0;
  planes.forEach(p => { const m = String(p.id).match(/^PLA-(\d+)$/); if (m) max = Math.max(max, +m[1]); });
  return 'PLA-' + pl_pad_(max + 1, 4);
}
function pl_notaMas_(p, txt) { return pl_textoCorto_((p.nota ? p.nota + ' | ' : '') + txt, 1000); }

// Pasa a VENCIDO los planes activos cuya fecha de vencimiento ya pasó, y a FINALIZADO los que usaron todas sus sesiones.
// Debe llamarse dentro de un LockService. Devuelve cuántos cambió.
function pl_revisarPlanes_(quien) {
  const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PL_HOJA_PLANES);
  if (!h) return 0;
  const hoy = pl_hoy_(), nombres = {};
  pl_leerAccesos_().forEach(f => { if (f.id) nombres[f.id] = f.nombre; });
  let n = 0;
  pl_leerPlanes_().forEach(p => {
    if (p.est !== 'ACTIVO') return;
    let nuevo = '';
    if (pl_tomadas_(p) >= p.total) nuevo = 'FINALIZADO';
    else if (p.vence && p.vence < hoy) nuevo = 'VENCIDO';
    if (!nuevo) return;
    pl_escribirFila_(h, p.fila, { 'ESTADO PLAN': nuevo });
    const canc = nuevo === 'VENCIDO' ? pl_agCancelarFuturas_(p.id, 'Sistema (plan vencido)') : 0;
    pl_registrar_(quien || 'Sistema (revisión diaria)', 'S', 'Plan ' + pl_planNombre_(p) + ' pasó a ' + nuevo +
      (nuevo === 'VENCIDO' ? ' (venció el ' + pl_fechaTxt_(p.vence) + ')' : ' (usó todas sus sesiones)') +
      (canc ? '; se cancelaron ' + canc + (canc === 1 ? ' reserva futura' : ' reservas futuras') : ''), nombres[p.dep] || p.dep, '');
    n++;
  });
  return n;
}
// La llama el activador diario. También se puede ejecutar a mano.
function PL_revisarPlanes() {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const n = pl_revisarPlanes_(); Logger.log('✅ Revisión de planes: ' + n + ' plan(es) cambiaron de estado.');
    try { const r = pl_calSincronizar_(); Logger.log('📅 Calendario: ' + r.creados + ' creados, ' + r.borrados + ' borrados, ' + r.pendientes + ' pendientes.'); }
    catch (e) { Logger.log('⚠️ Calendario: ' + e.message); }
    return n;
  }
  finally { lock.releaseLock(); }
}
// EJECÚTALA UNA VEZ desde el editor: programa la revisión diaria (entre 12 y 1 a. m.) y hace la primera.
function PL_instalarRevisionPlanes() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'PL_revisarPlanes').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('PL_revisarPlanes').timeBased().everyDays(1).atHour(0).inTimezone('America/Bogota').create();
  PL_revisarPlanes();
  Logger.log('✅ Listo: cada noche (entre 12 y 1 a. m.) los planes vencidos pasan a VENCIDO.');
}

// ---------- lo que ve el administrador en PLANES Y PAGOS ----------
function PL_planesListar(token) {
  pl_exigir_(token, ['A']);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  let acc;
  try {
    pl_revisarPlanes_('Sistema (al abrir Planes)');
    acc = pl_leerAccesos_();
    if (acc.some(f => !f.id)) { pl_completarIdsDeportistas_(pl_hojaPerfil_('D')); acc = pl_leerAccesos_(); }
  } finally { lock.releaseLock(); }
  return {
    hoy: pl_hoy_(),
    dep: acc.filter(f => f.id).map(f => ({ id: f.id, n: pl_titulo_(f.nombre) || f.nombre, cod: f.codTxt, activo: f.activo })),
    planes: pl_leerPlanes_().map(p => ({ id: p.id, dep: p.dep, tipo: p.tipo, freq: p.freq, total: p.total, tomadas: pl_tomadas_(p), reservadas: pl_conteoAgenda_(p.id).res,
      valor: p.valor, pago: p.pago, abono: p.abono, metodo: p.metodo, cuenta: p.cuenta, fPago: p.fPago, est: p.est,
      ini: p.ini, vence: p.vence, ext: p.ext, nota: p.nota, cnt: pl_conteosPlan_(p),
      alerta: pl_alertaVencido_(p, pl_hoy_()), solTxt: p.solTxt, solEst: p.solEst, solFecha: p.solFecha, solResp: p.solResp })),
    // Inasistencias (descontadas o devueltas) para la lista "Devolver sesión" de cada plan
    inas: pl_leerAgenda_().filter(a => a.est === 'noasistio' && a.plan).sort((a, b) => b.ms - a.ms)
      .map(a => ({ id: a.id, plan: a.plan, ini: a.ini, dev: a.dev, devM: a.devM, pf: a.pf })),
    prep: pl_leerPreparadores_().filter(x => x.id).map(x => ({ id: x.id, n: x.nombre })),
    tarifas: pl_leerTarifas_(), cuentas: pl_cuentasActivas_()
  };
}

// Activa el plan p (ya leído) dentro de un lock. Devuelve { ok, msg }.
function pl_activar_(ses, h, planes, p, ini, nombre) {
  if (!p || p.est !== 'POR_ACTIVAR') return { ok: false, msg: 'Ese plan no está por activar. Recarga la lista.' };
  const hoy = pl_hoy_();
  const act = planes.filter(x => x.dep === p.dep && x.est === 'ACTIVO')[0];
  if (act) return { ok: false, msg: 'Ya tiene un plan activo' + (act.vence ? ' hasta el ' + pl_fechaTxt_(act.vence) : '') + '. Activa este cuando ese termine.' };
  if (p.pago === 'PENDIENTE') return { ok: false, msg: 'No se activa un plan con pago pendiente sin abono. Registra primero un abono o el pago.' };
  ini = String(ini || '').trim();
  if (!pl_esIso_(ini)) return { ok: false, msg: 'Elige la fecha de inicio.' };
  if (ini < pl_sumarDias_(hoy, -7) || ini > pl_sumarDias_(hoy, 30)) return { ok: false, msg: 'La fecha de inicio debe estar entre hace 7 días y dentro de 30 días.' };
  const vence = pl_sumarDias_(ini, PL_DIAS_VIGENCIA);
  pl_escribirFila_(h, p.fila, { 'ESTADO PLAN': 'ACTIVO', 'INICIO': ini, 'VENCE': vence });
  p.est = 'ACTIVO'; p.ini = ini; p.vence = vence;
  pl_registrar_(ses.n || 'Administrador', 'A', 'Activó el plan ' + p.id + ' ' + pl_planNombre_(p) + ' (inicio ' + pl_fechaTxt_(ini) + ', vence ' + pl_fechaTxt_(vence) + ')', nombre, '');
  return { ok: true, msg: 'Plan activado: inicia el ' + pl_fechaTxt_(ini) + ' y vence el ' + pl_fechaTxt_(vence) + '.' };
}
function pl_nombreDep_(id) { const f = pl_leerAccesos_().filter(x => x.id === id)[0]; return f ? f.nombre : id; }

// f = { dep, tipo, freq, valor, pago, abono, fPago, metodo, cuenta, nota, activar, ini }
function PL_planRegistrar(token, f) {
  const ses = pl_exigir_(token, ['A']);
  f = f || {};
  const dep = String(f.dep || '').trim().toUpperCase();
  const tipo = String(f.tipo || '').toUpperCase(), freq = +f.freq;
  const valor = pl_pesos_(f.valor), abono = pl_pesos_(f.abono), pago = String(f.pago || '').toUpperCase();
  const fPago = String(f.fPago || '').trim(), metodo = String(f.metodo || ''), cuenta = pl_textoCorto_(f.cuenta, 40);
  const nota = pl_textoCorto_(f.nota, 200), hoy = pl_hoy_();
  if (!PL_TIPOS[tipo]) return { ok: false, msg: 'Elige el tipo de plan.' };
  if ([1, 2, 3].indexOf(freq) < 0) return { ok: false, msg: 'Las sesiones por semana deben ser 1, 2 o 3.' };
  if (!(valor >= 1000)) return { ok: false, msg: 'Escribe el valor del plan.' };
  if (PL_ESTADOS_PAGO.indexOf(pago) < 0) return { ok: false, msg: 'Elige el estado del pago.' };
  if (pago === 'ABONO' && !(abono > 0 && abono < valor)) return { ok: false, msg: 'El abono debe ser mayor que 0 y menor que el valor del plan.' };
  if (!pl_esIso_(fPago) || fPago > hoy || fPago < pl_sumarDias_(hoy, -365)) return { ok: false, msg: 'Revisa la fecha de pago (no puede ser futura).' };
  if (pago !== 'PENDIENTE' && PL_METODOS.indexOf(metodo) < 0) return { ok: false, msg: 'Elige el método de pago.' };
  if (pago !== 'PENDIENTE' && metodo === 'Transferencia' && pl_cuentasActivas_().indexOf(cuenta) < 0) return { ok: false, msg: 'Elige la cuenta a la que llegó la transferencia.' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const d = pl_leerAccesos_().filter(x => x.id && x.id === dep)[0];
    if (!d) return { ok: false, msg: 'Elige el atleta de la lista.' };
    const h = pl_hojaV4_(PL_HOJA_PLANES);
    pl_revisarPlanes_('Sistema (al registrar un pago)');
    const planes = pl_leerPlanes_();
    const p = { id: pl_siguienteIdPlan_(planes), dep: dep, tipo: tipo, freq: freq, total: freq * 4, valor: valor, pago: pago,
      abono: pago === 'ABONO' ? abono : 0, metodo: pago === 'PENDIENTE' ? '' : metodo,
      cuenta: pago !== 'PENDIENTE' && metodo === 'Transferencia' ? cuenta : '', fPago: fPago, est: 'POR_ACTIVAR', nota: nota };
    p.fila = h.getLastRow() + 1;
    pl_escribirFila_(h, p.fila, { 'ID': p.id, 'DEPORTISTA ID': dep, 'TIPO': tipo, 'SESIONES POR SEMANA': freq, 'TOTAL SESIONES': p.total,
      'VALOR': valor, 'ESTADO PAGO': pago, 'ABONO': p.abono || '', 'MÉTODO': p.metodo, 'CUENTA': p.cuenta, 'FECHA PAGO': fPago,
      'ESTADO PLAN': 'POR_ACTIVAR', 'INICIO': '', 'VENCE': '', 'SEMANAS EXTENDIDAS': 0, 'NOTA': nota, 'SESIONES TOMADAS ANTES': 0 });
    planes.push(p);
    const pagoTxt = pago === 'PAGADO' ? pl_dinero_(valor) : pago === 'ABONO' ? 'abono ' + pl_dinero_(abono) + ' de ' + pl_dinero_(valor) : 'pendiente ' + pl_dinero_(valor);
    pl_registrar_(ses.n || 'Administrador', 'A', 'Registró el pago del plan ' + p.id + ' ' + pl_planNombre_(p) + ': ' + pagoTxt +
      (p.metodo ? ' · ' + p.metodo + (p.cuenta ? ' a la cuenta de ' + p.cuenta : '') : '') + ' (queda por activar)', d.nombre, nota);
    let msg = 'Pago registrado para ' + d.nombre + ' (' + pl_planNombre_(p) + '). Queda por activar.';
    if (f.activar) {
      const r = pl_activar_(ses, h, planes, p, f.ini, d.nombre);
      msg = r.ok ? 'Pago registrado y plan activado para ' + d.nombre + '. ' + r.msg : 'Pago registrado para ' + d.nombre + ', pero no se activó: ' + r.msg;
    }
    return { ok: true, id: p.id, dep: dep, msg: msg };
  } finally { lock.releaseLock(); }
}

// Busca el plan por ID dentro de un lock. Devuelve { h, planes, p }.
function pl_planPorId_(id) {
  const h = pl_hojaV4_(PL_HOJA_PLANES);
  const planes = pl_leerPlanes_();
  id = String(id || '').trim().toUpperCase();
  return { h: h, planes: planes, p: planes.filter(x => x.id === id)[0] || null };
}

function PL_planActivar(token, id, ini) {
  const ses = pl_exigir_(token, ['A']);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    pl_revisarPlanes_('Sistema (al activar un plan)');
    const x = pl_planPorId_(id);
    return pl_activar_(ses, x.h, x.planes, x.p, ini, x.p ? pl_nombreDep_(x.p.dep) : '');
  } finally { lock.releaseLock(); }
}

function PL_planExtender(token, id, semanas, motivo) {
  const ses = pl_exigir_(token, ['A']);
  const sem = +semanas, mot = pl_textoCorto_(motivo, 200);
  if ([1, 2].indexOf(sem) < 0) return { ok: false, msg: 'Elige 1 o 2 semanas.' };
  if (mot.length < 5) return { ok: false, msg: 'Escribe el motivo (mínimo 5 letras).' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const x = pl_planPorId_(id), p = x.p;
    if (!p || p.est !== 'ACTIVO' || !p.vence) return { ok: false, msg: 'Solo se puede extender un plan activo. Recarga la lista.' };
    const vence = pl_sumarDias_(p.vence, 7 * sem), hoy = pl_hoy_();
    pl_escribirFila_(x.h, p.fila, { 'VENCE': vence, 'SEMANAS EXTENDIDAS': (p.ext || 0) + sem,
      'NOTA': pl_notaMas_(p, hoy + ' extendido +' + sem + ' sem: ' + mot) });
    pl_registrar_(ses.n || 'Administrador', 'A', 'Extendió la vigencia del plan ' + p.id + ' +' + sem + (sem > 1 ? ' semanas' : ' semana') +
      ' (vencía el ' + pl_fechaTxt_(p.vence) + ', ahora vence el ' + pl_fechaTxt_(vence) + ')', pl_nombreDep_(p.dep), mot);
    return { ok: true, msg: 'Vigencia extendida: ahora vence el ' + pl_fechaTxt_(vence) + '.' };
  } finally { lock.releaseLock(); }
}

// Registra el pago del saldo (o del total si estaba pendiente). El plan queda PAGADO.
function PL_planSaldo(token, id, metodo, cuenta) {
  const ses = pl_exigir_(token, ['A']);
  metodo = String(metodo || ''); cuenta = pl_textoCorto_(cuenta, 40);
  if (PL_METODOS.indexOf(metodo) < 0) return { ok: false, msg: 'Elige el método de pago.' };
  if (metodo === 'Transferencia' && pl_cuentasActivas_().indexOf(cuenta) < 0) return { ok: false, msg: 'Elige la cuenta a la que llegó la transferencia.' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const x = pl_planPorId_(id), p = x.p;
    if (!p || p.est === 'ANULADO') return { ok: false, msg: 'No encontré ese plan. Recarga la lista.' };
    if (p.pago === 'PAGADO') return { ok: false, msg: 'Ese plan ya está pagado.' };
    const falta = Math.max(0, p.valor - (p.pago === 'ABONO' ? p.abono : 0)), hoy = pl_hoy_();
    const val = { 'ESTADO PAGO': 'PAGADO', 'NOTA': pl_notaMas_(p, hoy + ' saldo ' + pl_dinero_(falta) + ' · ' + metodo + (metodo === 'Transferencia' ? ' a ' + cuenta : '')) };
    if (!p.metodo) { val['MÉTODO'] = metodo; val['CUENTA'] = metodo === 'Transferencia' ? cuenta : ''; }
    pl_escribirFila_(x.h, p.fila, val);
    pl_registrar_(ses.n || 'Administrador', 'A', 'Registró el pago del saldo del plan ' + p.id + ': ' + pl_dinero_(falta) + ' · ' + metodo +
      (metodo === 'Transferencia' ? ' a la cuenta de ' + cuenta : '') + ' (el plan queda pagado)', pl_nombreDep_(p.dep), '');
    return { ok: true, msg: 'Saldo registrado (' + pl_dinero_(falta) + '). El plan queda pagado.' };
  } finally { lock.releaseLock(); }
}

function PL_planAnular(token, id, motivo) {
  const ses = pl_exigir_(token, ['A']);
  const mot = pl_textoCorto_(motivo, 200);
  if (mot.length < 5) return { ok: false, msg: 'Escribe el motivo (mínimo 5 letras).' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const x = pl_planPorId_(id), p = x.p;
    if (!p || p.est !== 'POR_ACTIVAR') return { ok: false, msg: 'Solo se anula un plan que aún no se ha activado.' };
    pl_escribirFila_(x.h, p.fila, { 'ESTADO PLAN': 'ANULADO', 'NOTA': pl_notaMas_(p, pl_hoy_() + ' anulado: ' + mot) });
    pl_registrar_(ses.n || 'Administrador', 'A', 'Anuló el plan por activar ' + p.id + ' ' + pl_planNombre_(p), pl_nombreDep_(p.dep), mot);
    return { ok: true, msg: 'Plan anulado. Queda en el historial.' };
  } finally { lock.releaseLock(); }
}

// ---------- PLANES en el informe y en la pantalla del deportista ----------
// Resumen del plan que se muestra (el activo; si no hay, el más reciente). Incluye datos de pago:
// SOLO el administrador lo recibe completo (ver pl_planPara_).
function pl_planResumen_(ps, hoy) {
  if (!ps.length) return null;
  const porActivar = ps.filter(p => p.est === 'POR_ACTIVAR');
  const vis = ps.filter(p => p.est !== 'ANULADO');
  const orden = (a, b) => (b.ini || b.fPago || '') < (a.ini || a.fPago || '') ? -1 : 1;
  const p = ps.filter(x => pl_planVigente_(x, hoy))[0] || ps.filter(x => x.est === 'ACTIVO')[0] || porActivar[0] || vis.slice().sort(orden)[0];
  if (!p) return null;
  const tomadas = pl_tomadas_(p), reservadas = pl_conteoAgenda_(p.id).res;
  const vencido = p.est === 'ACTIVO' && p.vence && p.vence < hoy;
  return { v4: true, id: p.id, estado: vencido ? 'VENCIDO' : p.est, depEstado: pl_estadoDep_(ps, hoy), tipo: PL_TIPOS[p.tipo] || p.tipo, freq: p.freq,
    total: p.total, tomadas: tomadas, reservadas: reservadas, restantes: Math.max(0, p.total - tomadas - reservadas), inicio: p.ini, vence: p.vence, ext: p.ext,
    cnt: pl_conteosPlan_(p), vencido: pl_vencidoParaDep_(ps, hoy),
    dias: p.vence ? pl_diasEntre_(hoy, p.vence) : null, porActivar: porActivar.filter(x => x !== p).length,
    pagoPend: p.pago !== 'PAGADO', valor: p.valor, pago: p.pago, abono: p.abono, metodo: p.metodo, cuenta: p.cuenta, fPago: p.fPago, nota: p.nota };
}
// Qué parte del plan recibe cada perfil. Administrador: todo. Deportista: sin montos (solo el aviso de pago pendiente).
// Analista y preparador: nada de pagos.
// ses: la sesión del preparador (sus permisos: ver estado del plan / ver pagos)
function pl_planPara_(plan, rol, ses) {
  if (!plan) return null;
  if (rol === 'A') return plan;
  if (rol === 'P') return pl_planParaPrep_(plan, ses || {});
  const out = {};
  ['v4', 'estado', 'depEstado', 'tipo', 'freq', 'total', 'tomadas', 'reservadas', 'restantes', 'inicio', 'vence', 'ext', 'dias', 'porActivar', 'cnt'].forEach(k => { out[k] = plan[k]; });
  if (rol === 'D') out.pagoPend = !!plan.pagoPend;
  return out;
}
// Deportistas para el informe: evaluaciones de BASE DE DATOS + su plan de PLANES (unidos por ACCESOS).
// Cada uno lleva .id (DEP-001) si se encontró en ACCESOS.
function pl_armarV4_(informe) {
  const atletas = pl_leerEvaluaciones_(informe || { saltadas: [] });
  const claves = Object.keys(atletas), hoy = pl_hoy_();
  const porDep = {};
  pl_leerPlanes_().forEach(p => { (porDep[p.dep] = porDep[p.dep] || []).push(p); });
  pl_leerAccesos_().forEach(f => {
    if (!f.id) return;
    let k = atletas[f.clave] ? f.clave : null;
    if (!k) { const t = pl_tokens_(f.nombre); const c = claves.filter(x => pl_mismo_(t, pl_tokens_(atletas[x].n))); if (c.length === 1) k = c[0]; }
    const ps = porDep[f.id] || [];
    if (!k) {
      if (!ps.length) return;
      k = 'acc:' + f.id;
      atletas[k] = { n: pl_titulo_(f.nombre), foto: '', ev: [], perfil: {}, plan: null };
    }
    if (atletas[k].id) return;            // ya unido con otra fila de ACCESOS
    atletas[k].id = f.id;
    atletas[k].plan = pl_planResumen_(ps, hoy);
  });
  Object.keys(atletas).forEach(k => { if (!atletas[k].id) atletas[k].plan = null; });
  return Object.keys(atletas).map(k => atletas[k]).sort((a, b) => a.n.localeCompare(b.n, 'es'));
}
// Fila de ACCESOS del deportista que inició sesión (por ID; las sesiones viejas sin ID, por nombre)
function pl_accesoDeSesion_(ses) {
  const acc = pl_leerAccesos_();
  return (ses.id ? acc.filter(f => f.id === ses.id)[0] : null) || acc.filter(f => f.clave === ses.k)[0] || null;
}
