/**
 * POWER PEAK · v4 — Asistencia y devoluciones (Fase 4).
 *
 * Preparador: marca ASISTIÓ / NO ASISTIÓ (solo cuando la sesión ya empezó) o CANCELADA,
 *             solo en sus propias sesiones y una sola vez (la sesión debe estar "reservada").
 * Administrador: marca o corrige cualquier sesión. Corregir una sesión ya marcada pide motivo.
 *                Devuelve una inasistencia (deja de descontarse) con motivo obligatorio.
 * NO ASISTIÓ se descuenta del plan. CANCELADA no se descuenta: se borra su evento de Google Calendar
 * y se avisa al preparador por correo.
 * Todo queda en el REGISTRO DE CAMBIOS.
 *
 * Plan vencido con sesiones sin usar: el deportista explica por qué (solicitud) y el administrador
 * decide: extender +1 o +2 semanas (el plan vuelve a ACTIVO) o no extender. Columnas de PLANES:
 * SOLICITUD · SOLICITUD ESTADO (PENDIENTE / ACEPTADA / RECHAZADA) · SOLICITUD FECHA · SOLICITUD RESPUESTA
 */

const PL_MARCAS = { asistio: 'ASISTIÓ', noasistio: 'NO ASISTIÓ (se descuenta)', cancelada: 'CANCELADA (no se descuenta)' };
const PL_MARCA_ANTES = { reservada: 'reservada', asistio: 'asistió', noasistio: 'no asistió', cancelada: 'cancelada', devuelta: 'no asistió, devuelta' };
const PL_MOTIVO_MIN = 5, PL_MOTIVO_MAX = 300;
const PL_DIAS_SOLICITUD = 30;          // días después del vencimiento en que el deportista puede pedir la extensión

function pl_motivo_(m) { return pl_textoCorto_(m, PL_MOTIVO_MAX); }
const PL_MSG_MOTIVO = 'Escribe el motivo (mínimo ' + PL_MOTIVO_MIN + ' letras; puedes escribir hasta ' + PL_MOTIVO_MAX + ').';
function pl_quien_(ses) { return ses.r === 'P' ? (ses.nombre || 'Preparador físico') : (ses.n || 'Administrador'); }

// ---------- estado del plan (los conteos de la especificación) ----------
// total · antes (tomadas antes de la v4) · asis · noA (inasistencias no devueltas) · desc (descontadas)
// · res (reservadas) · canT (canceladas a tiempo) · dev (devueltas) · canc (canceladas) · rest (restantes) · porUsar (total − desc)
function pl_conteosPlan_(p) {
  const c = pl_conteoAgenda_(p.id), desc = pl_tomadas_(p);
  return { total: p.total, antes: p.antes || 0, asis: c.asis, noA: c.noA, desc: desc, res: c.res, canT: c.canT, dev: c.dev, canc: c.canc,
    rest: Math.max(0, p.total - desc - c.res), porUsar: Math.max(0, p.total - desc) };
}

// Si el plan quedó FINALIZADO pero ahora tiene sesiones libres (devolución o corrección) y sigue vigente, vuelve a ACTIVO.
// Solo si el deportista no tiene otro plan activo. Devuelve un texto para el mensaje ('' si no hizo nada).
function pl_reabrirSiCorresponde_(planId, quien, rol) {
  const planes = pl_leerPlanes_(), p = planes.filter(x => x.id === planId)[0], hoy = pl_hoy_();
  if (!p || p.est !== 'FINALIZADO' || pl_tomadas_(p) >= p.total) return '';
  if (p.vence && p.vence < hoy) return ' El plan ya venció, así que sigue FINALIZADO.';
  if (planes.some(x => x !== p && x.dep === p.dep && x.est === 'ACTIVO')) return ' El atleta ya tiene otro plan activo, así que este sigue FINALIZADO.';
  pl_escribirFila_(pl_hojaV4_(PL_HOJA_PLANES), p.fila, { 'ESTADO PLAN': 'ACTIVO' });
  pl_registrar_(quien, rol, 'El plan ' + p.id + ' volvió a ACTIVO (le quedan sesiones por usar)', pl_nombreDep_(p.dep), '');
  return ' El plan volvió a ACTIVO.';
}

// ================= MARCAR (preparador y administrador) =================
// est: 'asistio' | 'noasistio' | 'cancelada' · motivo: obligatorio cuando el administrador corrige una sesión ya marcada
function PL_marcarSesion(token, id, est, motivo) {
  const ses = pl_permiso_(pl_exigir_(token, ['A', 'P']), 'agenda');
  id = String(id || '').trim().toUpperCase(); est = String(est || '');
  if (!PL_MARCAS[est]) return { ok: false, msg: 'Elige asistió, no asistió o cancelada.' };
  const mot = pl_motivo_(motivo);
  const lock = pl_lock_(); if (!lock) return { ok: false, msg: PL_MSG_OCUPADO };
  try {
    pl_agOlvidar_();
    const ag = pl_leerAgenda_(), a = ag.filter(x => x.id === id)[0];
    if (!a) return { ok: false, msg: 'No encontré esa sesión. Recarga la agenda.' };
    if (ses.r === 'P' && a.pf !== ses.id) return { ok: false, msg: 'Solo puedes modificar tus propias sesiones.' };
    if (a.est === 'cancelada_a_tiempo') return { ok: false, msg: 'El atleta canceló esta sesión a tiempo: no se puede marcar.' };
    if (ses.r === 'P' && a.est !== 'reservada') return { ok: false, msg: 'Esta sesión ya fue marcada. Si hay un error, avísale al administrador.' };
    const antes = a.est === 'noasistio' && a.dev ? 'devuelta' : a.est;
    if (antes === est) return { ok: false, msg: 'La sesión ya está marcada así.' };
    const corrige = a.est !== 'reservada';
    if (corrige && mot.length < PL_MOTIVO_MIN) return { ok: false, pedirMotivo: true, msg: 'Para corregir una sesión ya marcada, ' + PL_MSG_MOTIVO.charAt(0).toLowerCase() + PL_MSG_MOTIVO.slice(1) };
    if (est !== 'cancelada' && a.ms > pl_ahoraMs_()) return { ok: false, msg: 'La asistencia se marca cuando la sesión ya empezó.' };
    if (a.est === 'cancelada') {            // vuelve a ocupar el cupo y una sesión del plan: revisar que se pueda
      if (ag.some(x => x !== a && x.pf === a.pf && x.ini === a.ini && pl_ocupa_(x)))
        return { ok: false, msg: 'Ese cupo ya lo tomó otra reserva: no se puede cambiar esta sesión cancelada.' };
      if (ag.some(x => x !== a && x.dep === a.dep && x.ini === a.ini && pl_ocupa_(x)))
        return { ok: false, msg: 'El atleta ya tiene otra sesión a esa hora.' };
      const p = pl_leerPlanes_().filter(x => x.id === a.plan)[0];
      if (p && pl_conteosPlan_(p).rest <= 0) return { ok: false, msg: 'El plan del atleta ya no tiene sesiones disponibles.' };
    }
    const quien = pl_quien_(ses), N = pl_calNombres_(), depN = N.dep[a.dep] || a.dep;
    const val = { 'ESTADO': est, 'DEVUELTA': 'NO', 'MOTIVO DEVOLUCIÓN': '', 'ACTUALIZADA POR': quien };
    if (est === 'cancelada') {
      if (pl_calBorrar_(a.evento)) val['EVENTO'] = '';           // si falla, la sincronización lo borra después
      pl_calAvisoCancelada_(N.prep[a.pf], depN, a.ini, ses.r === 'P' ? 'la marcaste como cancelada en la app' : 'la canceló el administrador');
    }
    pl_escribirFila_(pl_hojaV4_(PL_HOJA_AGENDA), a.fila, val);
    pl_agOlvidar_();
    pl_registrar_(quien, ses.r, (corrige ? 'Corrigió a ' : 'Marcó ') + PL_MARCAS[est] + ' la sesión ' + a.id + ' del ' + pl_sesionTxt_(a.ini) +
      (corrige ? ' (antes: ' + PL_MARCA_ANTES[antes] + ')' : ''), depN, corrige ? mot : '');
    let extra = '';
    if (a.plan) {
      pl_revisarPlanes_('Sistema (al marcar asistencia)');       // si usó todas sus sesiones, pasa a FINALIZADO
      extra = pl_reabrirSiCorresponde_(a.plan, quien, ses.r);
    }
    const T = { asistio: 'Asistencia registrada.', noasistio: 'Marcada como NO ASISTIÓ: se descuenta del plan.', cancelada: 'Sesión cancelada: no se descuenta y se borró del calendario.' };
    return { ok: true, msg: (corrige ? 'Corrección guardada. ' : '') + T[est] + extra };
  } finally { lock.releaseLock(); }
}

// ================= DEVOLVER una inasistencia (solo administrador) =================
function PL_devolverSesion(token, id, motivo) {
  const ses = pl_exigir_(token, ['A']);
  id = String(id || '').trim().toUpperCase();
  const mot = pl_motivo_(motivo);
  if (mot.length < PL_MOTIVO_MIN) return { ok: false, msg: PL_MSG_MOTIVO };
  const lock = pl_lock_(); if (!lock) return { ok: false, msg: PL_MSG_OCUPADO };
  try {
    pl_agOlvidar_();
    const a = pl_leerAgenda_().filter(x => x.id === id)[0];
    if (!a || a.est !== 'noasistio' || a.dev) return { ok: false, msg: 'Esa sesión no está descontada por inasistencia. Recarga la lista.' };
    const quien = pl_quien_(ses), depN = pl_nombreDep_(a.dep);
    pl_escribirFila_(pl_hojaV4_(PL_HOJA_AGENDA), a.fila, { 'DEVUELTA': 'SÍ', 'MOTIVO DEVOLUCIÓN': mot, 'ACTUALIZADA POR': quien });
    pl_agOlvidar_();
    pl_registrar_(quien, 'A', 'Devolvió la sesión ' + a.id + ' del ' + pl_sesionTxt_(a.ini) + ' (ya no se descuenta)', pl_titulo_(depN) || depN, mot);
    const extra = a.plan ? pl_reabrirSiCorresponde_(a.plan, quien, 'A') : '';
    return { ok: true, msg: 'Sesión devuelta: ya no se descuenta del plan.' + extra };
  } finally { lock.releaseLock(); }
}

// ================= PLAN VENCIDO con sesiones sin usar =================
// ¿El plan p tiene una alerta de vencido? (vencido, con sesiones sin usar, y sin respuesta del administrador)
function pl_alertaVencido_(p, hoy) {
  if (p.est !== 'VENCIDO' || !p.vence) return false;
  if (pl_conteosPlan_(p).porUsar <= 0) return false;
  if (p.solEst === 'PENDIENTE') return true;
  return !p.solEst && pl_diasEntre_(p.vence, hoy) <= PL_DIAS_SOLICITUD;
}
// Último plan vencido del deportista que todavía se puede pedir extender (o cuya respuesta debe ver). null si no hay.
function pl_vencidoParaDep_(ps, hoy) {
  if (ps.some(p => p.est === 'ACTIVO' && pl_planVigente_(p, hoy))) return null;
  const v = ps.filter(p => p.est === 'VENCIDO' && p.vence && pl_diasEntre_(p.vence, hoy) <= PL_DIAS_SOLICITUD && p.solEst !== 'ACEPTADA')
    .sort((a, b) => b.vence.localeCompare(a.vence))[0];
  if (!v) return null;
  const sinUsar = pl_conteosPlan_(v).porUsar;
  if (sinUsar <= 0) return null;
  return { id: v.id, vence: v.vence, sinUsar: sinUsar, total: v.total, estado: v.solEst || '', texto: v.solTxt || '', respuesta: v.solEst === 'RECHAZADA' ? v.solResp : '',
    hasta: pl_sumarDias_(v.vence, PL_DIAS_SOLICITUD) };
}

// El deportista explica por qué no usó sus sesiones (o corrige su explicación mientras está en revisión)
function PL_solicitarExtension(token, texto) {
  const ses = pl_exigir_(token, ['D']);
  const acc = pl_deportistaDeSesion_(ses);
  const t = pl_textoCorto_(texto, 500);
  if (t.length < 10) return { ok: false, msg: 'Cuéntanos la razón con un poco más de detalle (mínimo 10 letras).' };
  const lock = pl_lock_(); if (!lock) return { ok: false, msg: PL_MSG_OCUPADO };
  try {
    pl_revisarPlanes_('Sistema (al pedir extensión)');
    const ps = pl_leerPlanes_().filter(p => p.dep === acc.id), v = pl_vencidoParaDep_(ps, pl_hoy_());
    if (!v) return { ok: false, msg: 'No tienes un plan vencido con sesiones sin usar para revisar.' };
    if (v.estado === 'RECHAZADA') return { ok: false, msg: 'El administrador ya revisó tu solicitud.' };
    const p = ps.filter(x => x.id === v.id)[0], nombre = pl_titulo_(acc.nombre) || acc.nombre;
    pl_escribirFila_(pl_hojaV4_(PL_HOJA_PLANES), p.fila, { 'SOLICITUD': t, 'SOLICITUD ESTADO': 'PENDIENTE', 'SOLICITUD FECHA': pl_agTxt_(pl_ahoraMs_()) });
    pl_registrar_(nombre, 'D', (v.estado === 'PENDIENTE' ? 'Corrigió su' : 'Envió una') + ' solicitud de extensión del plan vencido ' + p.id +
      ' (' + v.sinUsar + (v.sinUsar === 1 ? ' sesión sin usar' : ' sesiones sin usar') + ')', nombre, t);
    return { ok: true, msg: 'Recibimos tu explicación. El administrador la revisará y te responderá aquí.' };
  } finally { lock.releaseLock(); }
}

// El administrador decide: decision = '1' | '2' (extender esas semanas y reactivar) | 'no' (no extender)
function PL_planVencidoResolver(token, id, decision, motivo) {
  const ses = pl_exigir_(token, ['A']);
  const mot = pl_motivo_(motivo);
  if (['1', '2', 'no'].indexOf(String(decision)) < 0) return { ok: false, msg: 'Elige extender 1 o 2 semanas, o no extender.' };
  if (mot.length < PL_MOTIVO_MIN) return { ok: false, msg: PL_MSG_MOTIVO };
  const lock = pl_lock_(); if (!lock) return { ok: false, msg: PL_MSG_OCUPADO };
  try {
    pl_revisarPlanes_('Sistema (al revisar un plan vencido)');
    const x = pl_planPorId_(id), p = x.p, hoy = pl_hoy_(), quien = pl_quien_(ses);
    if (!p || p.est !== 'VENCIDO') return { ok: false, msg: 'Ese plan ya no está vencido. Recarga la lista.' };
    const st = pl_conteosPlan_(p), depN = pl_nombreDep_(p.dep);
    if (String(decision) === 'no') {
      pl_escribirFila_(x.h, p.fila, { 'SOLICITUD ESTADO': 'RECHAZADA', 'SOLICITUD RESPUESTA': mot });
      pl_registrar_(quien, 'A', 'Decidió no extender el plan vencido ' + p.id + ' (' + st.porUsar + ' sesiones sin usar se pierden)', depN, mot);
      return { ok: true, msg: 'Listo: el plan no se extiende. El atleta verá tu respuesta.' };
    }
    if (st.porUsar <= 0) return { ok: false, msg: 'Ese plan no tiene sesiones sin usar.' };
    if (x.planes.some(o => o !== p && o.dep === p.dep && o.est === 'ACTIVO'))
      return { ok: false, msg: 'El atleta ya tiene otro plan activo. Solo puede haber uno a la vez.' };
    const sem = +decision, base = p.vence > hoy ? p.vence : hoy, vence = pl_sumarDias_(base, 7 * sem);
    pl_escribirFila_(x.h, p.fila, { 'ESTADO PLAN': 'ACTIVO', 'VENCE': vence, 'SEMANAS EXTENDIDAS': (p.ext || 0) + sem,
      'SOLICITUD ESTADO': 'ACEPTADA', 'SOLICITUD RESPUESTA': mot, 'NOTA': pl_notaMas_(p, hoy + ' reactivado +' + sem + ' sem: ' + mot) });
    pl_registrar_(quien, 'A', 'Reactivó el plan vencido ' + p.id + ' +' + sem + (sem > 1 ? ' semanas' : ' semana') +
      ' (venció el ' + pl_fechaTxt_(p.vence) + ', ahora vence el ' + pl_fechaTxt_(vence) + '; ' + st.porUsar + ' sesiones por usar)', depN, mot);
    return { ok: true, msg: 'Plan reactivado: ahora vence el ' + pl_fechaTxt_(vence) + '. El atleta ya puede agendar.' };
  } finally { lock.releaseLock(); }
}

// ---------- permisos del preparador (los pone el administrador en Perfiles y accesos) ----------
// Qué parte del plan ve el preparador: sin "ver estado del plan" no ve nada; sin "ver pagos" no ve nada de pagos.
function pl_planParaPrep_(plan, ses) {
  if (!ses.verPlan) return { v4: true, oculto: true };
  const out = {};
  ['v4', 'estado', 'depEstado', 'tipo', 'freq', 'total', 'tomadas', 'reservadas', 'restantes', 'inicio', 'vence', 'ext', 'dias', 'porActivar', 'cnt'].forEach(k => { out[k] = plan[k]; });
  if (ses.verPagos) ['pagoPend', 'valor', 'pago', 'abono', 'fPago'].forEach(k => { out[k] = plan[k]; });
  return out;
}
