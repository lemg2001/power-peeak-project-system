/**
 * POWER PEAK · v4 — Agenda (Fase 3): disponibilidad de los preparadores, reservas y cancelaciones.
 *
 * Pestañas: DISPONIBILIDAD (PREPARADOR ID · DÍA 1=lun…7=dom · HORA 6…20)
 *           AGENDA (ID · DEPORTISTA ID · PREPARADOR ID · PLAN ID · INICIO · ESTADO · NOTA · EXTRA · DEVUELTA · …)
 *
 * INICIO se guarda como texto 'aaaa-mm-dd HH:mm' en hora de Bogotá (sesiones de 1 hora, de 6:00 a. m. a 9:00 p. m.).
 * Bogotá no cambia de horario (siempre UTC−5), así que la hora exacta se calcula sin sorpresas.
 * ESTADO: reservada · asistio · noasistio · cancelada · cancelada_a_tiempo
 *
 * Reglas (todas aquí, en el servidor):
 *  - Solo se reserva dentro de la vigencia del plan ACTIVO y si quedan sesiones.
 *  - Cupos por preparador y hora según el tipo de plan (D1, Fase 7: Personalizado 1 y Semipersonalizado 3 por defecto;
 *    el administrador los cambia en Ajustes). Dentro de un LockService se relee la AGENDA antes de guardar.
 *  - Más sesiones que las del plan en una semana = sesión extra (el deportista la confirma; se descuenta del paquete).
 *  - El deportista cancela con 12 horas o más de anticipación (no se descuenta y el cupo queda libre).
 * Marcar asistencia y devolver sesiones es de la Fase 4.
 */

const PL_HOJA_DISP = 'DISPONIBILIDAD';
const PL_HOJA_AGENDA = 'AGENDA';
const PL_HORA_MIN = 6, PL_HORA_MAX = 20;         // última sesión empieza a las 8 p. m. y termina a las 9 p. m.
const PL_HORAS_CANCELAR = 12;
const PL_ESTADOS_OCUPAN = ['reservada', 'asistio', 'noasistio'];   // estados que ocupan el cupo
const PL_SEM_ATRAS = 8, PL_SEM_ADELANTE = 22;    // agenda del administrador y del preparador
const PL_HORA_MS = 36e5, PL_DIA_MS = 864e5;

// ---------- fechas y horas (Bogotá = UTC−5 todo el año) ----------
function pl_ahoraMs_() { return Date.now(); }
function pl_agMs_(txt) {                      // 'aaaa-mm-dd HH:mm' (Bogotá) → milisegundos
  const m = String(txt || '').match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/);
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] + 5, +m[5]) : NaN;
}
function pl_agTxt_(ms) { return Utilities.formatDate(new Date(ms), 'America/Bogota', 'yyyy-MM-dd HH:mm'); }
// Lo que haya en la celda INICIO → 'aaaa-mm-dd HH:mm' o ''
function pl_agInicio_(v) {
  if (v instanceof Date && !isNaN(v)) return pl_agTxt_(v.getTime());
  const s = String(v == null ? '' : v).trim().replace('T', ' ');
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2}) (\d{1,2}):(\d{2})/);
  return m ? m[1] + '-' + pl_pad_(+m[2]) + '-' + pl_pad_(+m[3]) + ' ' + pl_pad_(+m[4]) + ':' + m[5] : '';
}
function pl_diaSemana_(iso) {                 // 1 = lunes … 7 = domingo
  const p = String(iso).split('-').map(Number);
  return (new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay() + 6) % 7 + 1;
}
function pl_lunesDe_(iso) { return pl_sumarDias_(iso, 1 - pl_diaSemana_(iso)); }
const PL_DIAS_ = ['', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
function pl_horaTxt_(h) { return (h % 12 || 12) + (h < 12 ? ' a. m.' : ' p. m.'); }
function pl_sesionTxt_(ini) {                 // 'mié 3 dic 2026, 7 a. m.'
  const d = ini.slice(0, 10);
  return PL_DIAS_[pl_diaSemana_(d)] + ' ' + pl_fechaTxt_(d) + ', ' + pl_horaTxt_(+ini.slice(11, 13));
}
const pl_siNo_ = v => { const t = pl_norm_(v); return t === 'SÍ' || t === 'SI' || t === 'TRUE' || t === 'X'; };

// ---------- DISPONIBILIDAD ----------
// { 'PF-001': { '1-6': true, '3-18': true }, … }  (día-hora)
function pl_leerDisp_() {
  const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PL_HOJA_DISP);
  const out = {};
  if (!h) return out;
  const c = pl_columnas_(h, 1);
  if (!c['PREPARADOR ID'] || !c['DÍA'] || !c['HORA']) return out;
  pl_filasHoja_(h).forEach(f => {
    const pf = String(f[c['PREPARADOR ID'] - 1] || '').trim().toUpperCase();
    const d = Math.round(+f[c['DÍA'] - 1]), hr = Math.round(+f[c['HORA'] - 1]);
    if (!pf || !(d >= 1 && d <= 7) || !(hr >= PL_HORA_MIN && hr <= PL_HORA_MAX)) return;
    (out[pf] = out[pf] || {})[d + '-' + hr] = true;
  });
  return out;
}
const pl_bloques_ = m => Object.keys(m || {}).sort((a, b) => { const x = a.split('-').map(Number), y = b.split('-').map(Number); return x[0] - y[0] || x[1] - y[1]; });

// ---------- AGENDA ----------
// Se lee una vez por ejecución; toda escritura llama a pl_agOlvidar_().
let PL_AG_MEMO_ = null, PL_AG_CONTEO_ = null;
function pl_agOlvidar_() { PL_AG_MEMO_ = null; PL_AG_CONTEO_ = null; }
function pl_leerAgenda_() {
  if (PL_AG_MEMO_) return PL_AG_MEMO_;
  const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PL_HOJA_AGENDA);
  const out = [];
  if (h) {
    const c = pl_columnas_(h, 1);
    if (c['ID'] && c['INICIO']) {
      const g = (f, k) => c[k] ? f[c[k] - 1] : '';
      const t = (f, k) => String(g(f, k) == null ? '' : g(f, k)).trim();
      pl_filasHoja_(h).forEach((f, i) => {
        const id = t(f, 'ID').toUpperCase(), ini = pl_agInicio_(g(f, 'INICIO'));
        if (!id || !ini) return;
        out.push({ fila: i + 2, id: id, dep: t(f, 'DEPORTISTA ID').toUpperCase(), pf: t(f, 'PREPARADOR ID').toUpperCase(),
          plan: t(f, 'PLAN ID').toUpperCase(), ini: ini, ms: pl_agMs_(ini), est: t(f, 'ESTADO').toLowerCase() || 'reservada',
          nota: t(f, 'NOTA'), extra: pl_siNo_(g(f, 'EXTRA')), dev: pl_siNo_(g(f, 'DEVUELTA')), devM: t(f, 'MOTIVO DEVOLUCIÓN'), por: t(f, 'ACTUALIZADA POR'), evento: t(f, 'EVENTO') });
      });
    }
  }
  PL_AG_MEMO_ = out;
  return out;
}
const pl_ocupa_ = a => PL_ESTADOS_OCUPAN.indexOf(a.est) >= 0;
// Conteo por plan: { 'PLA-0001': { res, asis, noA, dev, canT, canc } }
function pl_conteoAgenda_(planId) {
  if (!PL_AG_CONTEO_) {
    PL_AG_CONTEO_ = {};
    pl_leerAgenda_().forEach(a => {
      if (!a.plan) return;
      const k = PL_AG_CONTEO_[a.plan] = PL_AG_CONTEO_[a.plan] || { res: 0, asis: 0, noA: 0, dev: 0, canT: 0, canc: 0 };
      if (a.est === 'reservada') k.res++;
      else if (a.est === 'asistio') k.asis++;
      else if (a.est === 'noasistio') { if (a.dev) k.dev++; else k.noA++; }
      else if (a.est === 'cancelada_a_tiempo') k.canT++;
      else if (a.est === 'cancelada') k.canc++;
    });
  }
  return PL_AG_CONTEO_[planId] || { res: 0, asis: 0, noA: 0, dev: 0, canT: 0, canc: 0 };
}
function pl_siguienteIdAgenda_(ag) {
  let max = 0;
  ag.forEach(a => { const m = a.id.match(/^AG-(\d+)$/); if (m) max = Math.max(max, +m[1]); });
  return 'AG-' + pl_pad_(max + 1, 6);
}
// Cancela las reservas futuras de un plan (cuando vence). Devuelve cuántas canceló.
function pl_agCancelarFuturas_(planId, quien) {
  const ahora = pl_ahoraMs_();
  const fut = pl_leerAgenda_().filter(a => a.plan === planId && a.est === 'reservada' && a.ms > ahora);
  if (!fut.length) return 0;
  const h = pl_hojaV4_(PL_HOJA_AGENDA), N = pl_calNombres_();
  fut.forEach(a => {
    const borrado = pl_calBorrar_(a.evento);
    pl_escribirFila_(h, a.fila, Object.assign({ 'ESTADO': 'cancelada', 'ACTUALIZADA POR': quien }, borrado ? { 'EVENTO': '' } : {}));
    pl_calAvisoCancelada_(N.prep[a.pf], N.dep[a.dep] || a.dep, a.ini, 'el plan del atleta venció');
  });
  pl_agOlvidar_();
  return fut.length;
}

// ---------- utilidades comunes ----------
function pl_lock_(seg) {
  const lock = LockService.getScriptLock();
  try { lock.waitLock((seg || 15) * 1000); } catch (e) { return null; }
  return lock;
}
const PL_MSG_OCUPADO = 'Hay muchas personas usando la agenda en este momento. Intenta de nuevo en unos segundos.';
function pl_prepActivos_() { return pl_leerPreparadores_().filter(p => p.id && p.activo); }
function pl_deportistaDeSesion_(ses) {
  const acc = pl_accesoDeSesion_(ses);
  if (!acc || !acc.activo || !acc.id) throw new Error('SESION_EXPIRADA');
  return acc;
}
function pl_planActivoDe_(depId) {
  const hoy = pl_hoy_();
  return pl_leerPlanes_().filter(p => p.dep === depId && pl_planVigente_(p, hoy))[0] || null;
}
function pl_planNumeros_(p) {
  const c = pl_conteoAgenda_(p.id), tomadas = pl_tomadas_(p);
  return { tomadas: tomadas, reservadas: c.res, restantes: Math.max(0, p.total - tomadas - c.res) };
}
function pl_waBase_() { return 'https://wa.me/' + String(PL_WHATSAPP).replace(/\D/g, ''); }

// ================= DISPONIBILIDAD (preparador: la suya · administrador: la de cualquiera) =================
function PL_dispLeer(token, pfId) {
  const ses = pl_exigir_(token, ['A', 'P']);
  const prep = pl_leerPreparadores_().filter(p => p.id);
  const id = ses.r === 'P' ? ses.id : String(pfId || '').trim().toUpperCase() || (prep.filter(p => p.activo)[0] || prep[0] || {}).id || '';
  const p = prep.filter(x => x.id === id)[0];
  if (!p) return { ok: false, msg: 'No hay preparadores físicos registrados. Créalos en Perfiles y accesos.', preparadores: [] };
  return { ok: true, pf: id, nombre: p.nombre, bloques: pl_bloques_(pl_leerDisp_()[id]),
    preparadores: ses.r === 'A' ? prep.map(x => ({ id: x.id, n: x.nombre, corto: x.corto, activo: x.activo })) : [] };
}
function PL_dispGuardar(token, pfId, bloques) {
  const ses = pl_permiso_(pl_exigir_(token, ['A', 'P']), 'disp');
  const id = ses.r === 'P' ? ses.id : String(pfId || '').trim().toUpperCase();
  const p = pl_leerPreparadores_().filter(x => x.id && x.id === id)[0];
  if (!p) return { ok: false, msg: 'No encontré ese preparador físico.' };
  if (!Array.isArray(bloques) || bloques.length > 7 * (PL_HORA_MAX - PL_HORA_MIN + 1)) return { ok: false, msg: 'Los bloques no son válidos.' };
  const set = {};
  for (let i = 0; i < bloques.length; i++) {
    const m = String(bloques[i]).match(/^([1-7])-(\d{1,2})$/);
    if (!m || +m[2] < PL_HORA_MIN || +m[2] > PL_HORA_MAX) return { ok: false, msg: 'Los bloques no son válidos.' };
    set[+m[1] + '-' + +m[2]] = true;
  }
  const lock = pl_lock_(); if (!lock) return { ok: false, msg: PL_MSG_OCUPADO };
  try {
    const h = pl_hojaV4_(PL_HOJA_DISP);
    const c = pl_columnas_(h, 1), ancho = h.getLastColumn();
    const viejas = pl_filasHoja_(h);
    const quedan = viejas.filter(f => String(f[c['PREPARADOR ID'] - 1] || '').trim().toUpperCase() !== id);
    const nuevas = pl_bloques_(set).map(k => {
      const f = new Array(ancho).fill(''), x = k.split('-');
      f[c['PREPARADOR ID'] - 1] = id; f[c['DÍA'] - 1] = +x[0]; f[c['HORA'] - 1] = +x[1];
      return f;
    });
    const todas = quedan.concat(nuevas);
    if (todas.length) h.getRange(2, 1, todas.length, ancho).setValues(todas);
    if (viejas.length > todas.length) {
      const vacias = []; for (let i = todas.length; i < viejas.length; i++) vacias.push(new Array(ancho).fill(''));
      h.getRange(2 + todas.length, 1, vacias.length, ancho).setValues(vacias);
    }
    const n = nuevas.length;
    pl_registrar_(ses.r === 'P' ? p.nombre : (ses.n || 'Administrador'), ses.r,
      'Actualizó la disponibilidad de ' + p.nombre + ' (' + n + (n === 1 ? ' bloque' : ' bloques') + ' de 1 hora por semana)', '', '');
    return { ok: true, msg: 'Disponibilidad guardada: ' + n + (n === 1 ? ' bloque' : ' bloques') + ' de 1 hora por semana.', bloques: pl_bloques_(set) };
  } finally { lock.releaseLock(); }
}

// ================= DEPORTISTA: calendario, reservar, cancelar =================
// Todo lo que necesita el calendario del deportista. No incluye nombres de otros deportistas.
function PL_agendaDeportista(token) {
  const ses = pl_exigir_(token, ['D']);
  const acc = pl_deportistaDeSesion_(ses);
  const p = pl_planActivoDe_(acc.id);
  if (!p) return { ok: false, inactivo: true, msg: 'Tu plan no está activo: no puedes agendar. Renueva tu plan.' };
  const ahora = pl_ahoraMs_(), hoyTxt = pl_agTxt_(ahora), lunes = pl_lunesDe_(hoyTxt.slice(0, 10));
  const desde = pl_agMs_(lunes + ' 00:00');
  const act = pl_prepActivos_(), esAct = {}, disp = pl_leerDisp_(), dsp = {};
  act.forEach(x => { esAct[x.id] = x; dsp[x.id] = pl_bloques_(disp[x.id]); });
  const ag = pl_leerAgenda_().filter(a => a.ms >= desde && pl_ocupa_(a));
  const cupos = pl_cupos_(), tipoDe = {}, grupos = {};
  pl_leerPlanes_().forEach(x => { tipoDe[x.id] = x.tipo; });
  ag.filter(a => esAct[a.pf] && a.dep !== acc.id).forEach(a => { const k = a.pf + '|' + a.ini; (grupos[k] = grupos[k] || []).push({ t: tipoDe[a.plan] || 'PERSO', dep: a.dep }); });
  const llenos = [], comp = {}, conCupo = [];
  Object.keys(grupos).forEach(k => { if (!pl_cabe_(p.tipo, grupos[k].map(x => x.t), cupos)) llenos.push(k); else if (k.split('|')[1] > hoyTxt) conCupo.push(k); });
  if (conCupo.length) {         // horarios compartidos con cupo: SOLO edad y disciplina de quien ya está (nunca nombre ni ID)
    const perf = pl_perfilAgenda_();
    conCupo.forEach(k => { comp[k] = grupos[k].map(x => perf[x.dep] || { e: null, m: '' })
      .sort((x, y) => (x.e || 0) - (y.e || 0) || String(x.m).localeCompare(String(y.m), 'es')); });
  }
  const nomPf = id => esAct[id] ? esAct[id].nombre : (pl_leerPreparadores_().filter(x => x.id === id)[0] || { nombre: '—' }).nombre;
  return { ok: true, ahora: hoyTxt, lunes: lunes, horas: [PL_HORA_MIN, PL_HORA_MAX], cancelarH: PL_HORAS_CANCELAR,
    plan: Object.assign({ id: p.id, tipo: PL_TIPOS[p.tipo] || p.tipo, tipoK: p.tipo, freq: p.freq, total: p.total, inicio: p.ini, vence: p.vence }, pl_planNumeros_(p)),
    prep: act.map(x => ({ id: x.id, n: x.nombre, corto: x.corto })), prepHab: acc.prepHab, disp: dsp,
    ocupados: llenos,            // horas llenas PARA ESTE atleta
    comp: comp,                  // 'PF-001|aaaa-mm-dd HH:00' → [{ e: edad, m: disciplina }] de los atletas ya agendados
    mias: ag.filter(a => a.dep === acc.id).sort((a, b) => a.ms - b.ms)
      .map(a => ({ id: a.id, ini: a.ini, pf: a.pf, pfN: nomPf(a.pf), est: a.est, nota: a.nota, extra: a.extra })),
    wa: pl_waBase_() };
}

// Edad y disciplina de cada atleta (por ID), para mostrar en los horarios compartidos sin decir quién es.
// Edad = la de su última evaluación + los años cumplidos desde entonces. Disciplina = la última registrada.
// Se guarda 10 minutos en caché (leer BASE DE DATOS completa es lo más pesado).
function pl_perfilAgenda_() {
  const cache = CacheService.getScriptCache(), c = cache.get('pl_perfAg');
  if (c) { try { return JSON.parse(c); } catch (e) {} }
  const out = {}, hoy = pl_hoy_();
  pl_armarV4_({ saltadas: [] }).forEach(a => {
    if (!a.id) return;
    let e = null, m = '';
    (a.ev || []).forEach(v => {
      if (v.edad != null && v.edad > 0) { const anios = Math.floor((pl_agMs_(hoy + ' 00:00') - pl_agMs_(v.f + ' 00:00')) / (365.25 * PL_DIA_MS)); e = Math.round(v.edad) + Math.max(0, anios); }
      if (v.mod) m = v.mod;
    });
    out[a.id] = { e: e, m: m };
  });
  try { cache.put('pl_perfAg', JSON.stringify(out), 600); } catch (e) {}
  return out;
}

// ini = 'aaaa-mm-dd HH:00' · extraOk = el deportista confirmó la sesión extra
function PL_reservar(token, pfId, ini, nota, extraOk) {
  const ses = pl_permiso_(pl_exigir_(token, ['D']), 'agendar');
  const acc = pl_deportistaDeSesion_(ses);
  ini = String(ini || '').trim(); const pf = String(pfId || '').trim().toUpperCase();
  const ms = pl_agMs_(ini), hr = +ini.slice(11, 13);
  if (isNaN(ms) || !pl_esIso_(ini.slice(0, 10)) || ini.slice(14) !== '00' || hr < PL_HORA_MIN || hr > PL_HORA_MAX)
    return { ok: false, msg: 'Ese horario no es válido.' };
  nota = pl_textoCorto_(nota, 200);
  const lock = pl_lock_(); if (!lock) return { ok: false, msg: PL_MSG_OCUPADO };
  try {
    pl_revisarPlanes_('Sistema (al reservar)');
    pl_agOlvidar_();                                   // vuelve a leer la AGENDA dentro del candado
    const p = pl_planActivoDe_(acc.id);
    if (!p) return { ok: false, inactivo: true, msg: 'Tu plan no está activo: no puedes agendar. Renueva tu plan.' };
    if (ms <= pl_ahoraMs_()) return { ok: false, msg: 'Ese horario ya pasó. Elige otro.' };
    const dia = ini.slice(0, 10);
    if (!p.ini || dia < p.ini || (p.vence && dia > p.vence))
      return { ok: false, msg: 'Esa fecha está fuera de la vigencia de tu plan (del ' + pl_fechaTxt_(p.ini) + ' al ' + pl_fechaTxt_(p.vence) + ').' };
    const prep = pl_prepActivos_().filter(x => x.id === pf)[0];
    if (!prep || !(pl_leerDisp_()[pf] || {})[pl_diaSemana_(dia) + '-' + hr])
      return { ok: false, msg: 'El preparador físico ya no tiene disponible ese horario. Elige otro.' };
    const ag = pl_leerAgenda_();
    const cupos = pl_cupos_(), tipoDe = {}; pl_leerPlanes_().forEach(x => { tipoDe[x.id] = x.tipo; });
    const enHora = ag.filter(a => a.pf === pf && a.ini === ini && pl_ocupa_(a) && a.dep !== acc.id).map(a => tipoDe[a.plan] || 'PERSO');
    if (!pl_cabe_(p.tipo, enHora, cupos))
      return { ok: false, ocupado: true, msg: 'Otro atleta acaba de reservar este cupo. Elige otro horario.' };
    if (ag.some(a => a.dep === acc.id && a.ini === ini && pl_ocupa_(a))) return { ok: false, msg: 'Ya tienes una sesión a esa hora.' };
    const num = pl_planNumeros_(p);
    if (num.restantes <= 0) return { ok: false, msg: 'Ya no te quedan sesiones en este paquete.' };
    const L = pl_agMs_(pl_lunesDe_(dia) + ' 00:00'), F = L + 7 * PL_DIA_MS;
    const enSemana = ag.filter(a => a.dep === acc.id && pl_ocupa_(a) && a.ms >= L && a.ms < F).length;
    const extra = enSemana >= p.freq;
    if (extra && !extraOk) return { ok: false, pedirExtra: true, enSemana: enSemana, freq: p.freq,
      msg: 'Ya completaste tus ' + p.freq + ' sesiones de esa semana. Confirma que quieres una sesión extra: se descuenta de tu paquete como una sesión de otra semana.' };
    const h = pl_hojaV4_(PL_HOJA_AGENDA), id = pl_siguienteIdAgenda_(ag), nombre = pl_titulo_(acc.nombre) || acc.nombre;
    const fila = h.getLastRow() + 1;
    pl_escribirFila_(h, fila, { 'ID': id, 'DEPORTISTA ID': acc.id, 'PREPARADOR ID': pf, 'PLAN ID': p.id, 'INICIO': ini,
      'ESTADO': 'reservada', 'NOTA': nota, 'EXTRA': extra ? 'SÍ' : 'NO', 'DEVUELTA': 'NO', 'MOTIVO DEVOLUCIÓN': '',
      'CREADA': pl_agTxt_(pl_ahoraMs_()), 'ACTUALIZADA POR': nombre, 'EVENTO': '' });
    const ev = pl_calCrear_({ id: id, ini: ini, ms: ms, nota: nota, extra: extra }, nombre, prep);   // si falla, la sincronización lo reintenta
    if (ev) pl_escribirFila_(h, fila, { 'EVENTO': ev });
    pl_agOlvidar_();
    pl_registrar_(nombre, 'D', 'Agendó sesión ' + id + ' con ' + prep.nombre + ' · ' + pl_sesionTxt_(ini) +
      (extra ? ' (sesión extra: se descuenta como de otra semana)' : ''), nombre, '');
    return { ok: true, id: id, extra: extra,
      msg: 'Sesión reservada con ' + prep.nombre + ' para el ' + pl_sesionTxt_(ini) + (extra ? '. Es una sesión extra: se descuenta de tu paquete.' : '') };
  } finally { lock.releaseLock(); }
}

function PL_cancelarReserva(token, id) {
  const ses = pl_permiso_(pl_exigir_(token, ['D']), 'cancelar');
  const acc = pl_deportistaDeSesion_(ses);
  id = String(id || '').trim().toUpperCase();
  const lock = pl_lock_(); if (!lock) return { ok: false, msg: PL_MSG_OCUPADO };
  try {
    pl_agOlvidar_();
    const a = pl_leerAgenda_().filter(x => x.id === id)[0];
    if (!a || a.dep !== acc.id || a.est !== 'reservada') return { ok: false, msg: 'Esa sesión ya no está reservada.' };
    if (a.ms - pl_ahoraMs_() < PL_HORAS_CANCELAR * PL_HORA_MS)
      return { ok: false, msg: 'Faltan menos de 12 horas: ya no se puede cancelar desde la app y la sesión se descuenta de tu plan. Si tienes una causa justificada, escríbenos por WhatsApp.' };
    const nombre = pl_titulo_(acc.nombre) || acc.nombre;
    const borrado = pl_calBorrar_(a.evento);      // si falla, la sincronización lo borra después
    pl_escribirFila_(pl_hojaV4_(PL_HOJA_AGENDA), a.fila, Object.assign({ 'ESTADO': 'cancelada_a_tiempo', 'ACTUALIZADA POR': nombre }, borrado ? { 'EVENTO': '' } : {}));
    pl_calAvisoCancelada_(pl_leerPreparadores_().filter(x => x.id === a.pf)[0], nombre, a.ini, 'el atleta la canceló a tiempo');
    pl_agOlvidar_();
    pl_registrar_(nombre, 'D', 'Canceló a tiempo la sesión ' + a.id + ' del ' + pl_sesionTxt_(a.ini) + ' (no se descuenta; el cupo quedó libre)', nombre, '');
    return { ok: true, msg: 'Sesión cancelada. No se descuenta y el cupo quedó libre.' };
  } finally { lock.releaseLock(); }
}

// ================= AGENDA del administrador y del preparador =================
// lunes = 'aaaa-mm-dd' (lunes de la semana) o '' para esta semana · pfId = filtro del administrador ('' = todos)
function PL_agendaSemana(token, lunes, pfId) {
  const ses = pl_permiso_(pl_exigir_(token, ['A', 'P']), 'agenda');
  const hoyTxt = pl_agTxt_(pl_ahoraMs_()), lunHoy = pl_lunesDe_(hoyTxt.slice(0, 10));
  const min = pl_sumarDias_(lunHoy, -7 * PL_SEM_ATRAS), max = pl_sumarDias_(lunHoy, 7 * PL_SEM_ADELANTE);
  let L = String(lunes || '').trim();
  if (!pl_esIso_(L)) L = lunHoy;
  L = pl_lunesDe_(L);
  if (L < min) L = min; if (L > max) L = max;
  const prep = pl_leerPreparadores_().filter(x => x.id), porId = {};
  prep.forEach(x => { porId[x.id] = x; });
  const pf = ses.r === 'P' ? ses.id : (porId[String(pfId || '').trim().toUpperCase()] ? String(pfId).trim().toUpperCase() : '');
  const nom = {};
  pl_leerAccesos_().forEach(f => { if (f.id) nom[f.id] = pl_titulo_(f.nombre) || f.nombre; });
  const desde = pl_agMs_(L + ' 00:00'), hasta = desde + 7 * PL_DIA_MS;
  const ses7 = pl_leerAgenda_().filter(a => a.ms >= desde && a.ms < hasta && a.est !== 'cancelada_a_tiempo' && (!pf || a.pf === pf))
    .sort((a, b) => a.ms - b.ms || (a.pf < b.pf ? -1 : 1))
    .map(a => ({ id: a.id, ini: a.ini, dep: a.dep, depN: nom[a.dep] || a.dep, pf: a.pf, pfN: porId[a.pf] ? porId[a.pf].nombre : a.pf,
      pfC: porId[a.pf] ? porId[a.pf].corto : a.pf, est: a.est, nota: a.nota, extra: a.extra, dev: a.dev, devM: a.dev ? a.devM : '', plan: a.plan,
      mia: ses.r === 'A' || a.pf === ses.id }));
  // Estado del plan de cada sesión: el administrador siempre; el preparador según sus permisos (Perfiles y accesos)
  const verPlan = ses.r === 'A' || ses.verPlan, verPagos = ses.r === 'A' || ses.verPagos, planes = {};
  if (verPlan) {
    const hoy = pl_hoy_(), usados = {};
    ses7.forEach(a => { if (a.plan) usados[a.plan] = true; });
    pl_leerPlanes_().forEach(p => {
      if (!usados[p.id]) return;
      const st = pl_conteosPlan_(p), x = { est: p.est, nom: pl_planNombre_(p), vence: p.vence, dias: p.vence ? pl_diasEntre_(hoy, p.vence) : null,
        total: st.total, desc: st.desc, res: st.res, rest: st.rest, porUsar: st.porUsar };
      if (verPagos) x.pagoEst = p.pago;
      planes[p.id] = x;
    });
  }
  return { ok: true, ahora: hoyTxt, lunes: L, lunesHoy: lunHoy, min: min, max: max, pf: pf, horas: [PL_HORA_MIN, PL_HORA_MAX],
    sesiones: ses7, planes: verPlan ? planes : null, ahoraMs: pl_ahoraMs_(), disp: pf ? pl_bloques_(pl_leerDisp_()[pf]) : null,
    preparadores: ses.r === 'A' ? prep.map(x => ({ id: x.id, n: x.nombre, corto: x.corto, activo: x.activo })) : [],
    miCorreo: ses.r === 'P' && porId[ses.id] ? porId[ses.id].correo : null };
}
