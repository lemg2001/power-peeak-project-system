/**
 * POWER PEAK · v4 — Google Calendar (Fase 3b).
 *
 * Cada reserva crea un evento de 1 hora en el calendario "Power Peak Performance Agenda" de la cuenta
 * dueña del proyecto (el administrador). El preparador (columna CORREO de PREPARADORES) queda como invitado
 * y recibe el correo de invitación. El deportista NO necesita correo.
 *  - Si el deportista cancela, o el plan vence, se borra el evento y se avisa al preparador por correo.
 *  - Si cambia el correo del preparador, sus eventos futuros se vuelven a crear con el correo nuevo.
 *  - Si Google Calendar falla, la reserva igual se guarda; PL_sincronizarCalendario la pasa después
 *    (lo hace también la revisión diaria). Ejecútala a mano para pasar las reservas que ya existían.
 * El ID del evento queda en la columna EVENTO de la AGENDA.
 */

const PL_CAL_NOMBRE = 'Power Peak Performance Agenda';
const PL_CAL_PROP = 'PL_CAL_ID';
const PL_CAL_MAX_SYNC = 40;          // eventos por ejecución de la sincronización (evita pasar el tiempo límite)

// El calendario (lo crea la primera vez y guarda su ID)
function pl_calendario_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty(PL_CAL_PROP);
  let cal = id ? CalendarApp.getCalendarById(id) : null;
  if (!cal) {
    cal = CalendarApp.getCalendarsByName(PL_CAL_NOMBRE)[0] || CalendarApp.createCalendar(PL_CAL_NOMBRE, { timeZone: 'America/Bogota' });
    props.setProperty(PL_CAL_PROP, cal.getId());
  }
  return cal;
}
function pl_calLog_(txt, e) { try { Logger.log('⚠️ Calendar: ' + txt + ' — ' + (e && e.message || e)); } catch (x) {} }

// Crea el evento de la reserva a. Devuelve el ID del evento o '' si falló.
// a = { id, ini, ms, nota, extra } · depN = nombre del deportista · prep = { nombre, corto, correo }
function pl_calCrear_(a, depN, prep) {
  try {
    const ini = new Date(a.ms), fin = new Date(a.ms + PL_HORA_MS);
    const titulo = 'Sesión · ' + depN + ' · PF ' + (prep.corto || prep.nombre) + (a.extra ? ' (extra)' : '');
    const desc = 'Reserva ' + a.id + ' en Power Peak Performance System.\nPreparador: ' + prep.nombre +
      (a.nota ? '\nNota del atleta: ' + a.nota : '') +
      '\n\nNo edites este evento a mano: se maneja desde la app (si se cancela allí, se borra aquí).';
    const op = { description: desc };
    if (prep.correo) { op.guests = prep.correo; op.sendInvites = true; }
    const ev = pl_calendario_().createEvent(titulo, ini, fin, op);
    return ev.getId();
  } catch (e) { pl_calLog_('no se pudo crear el evento de ' + a.id, e); return ''; }
}
// Borra el evento. Devuelve true si ya no existe.
function pl_calBorrar_(eventoId) {
  if (!eventoId) return true;
  try {
    const ev = pl_calendario_().getEventById(eventoId);
    if (ev) ev.deleteEvent();
    return true;
  } catch (e) { pl_calLog_('no se pudo borrar el evento ' + eventoId, e); return false; }
}
// Correo al preparador cuando una sesión suya se cancela
function pl_calAvisoCancelada_(prep, depN, ini, motivo) {
  if (!prep || !prep.correo) return;
  try {
    MailApp.sendEmail({ to: prep.correo, name: 'Power Peak Performance', subject: 'Power Peak · sesión cancelada: ' + pl_sesionTxt_(ini),
      body: 'Hola ' + prep.nombre + ',\n\nLa sesión de ' + depN + ' del ' + pl_sesionTxt_(ini) + ' se canceló (' + motivo + ').\n' +
        'El cupo quedó libre y el evento se borró del calendario.\n\nPower Peak Performance System' });
  } catch (e) { pl_calLog_('no se pudo enviar el aviso de cancelación', e); }
}
function pl_calNombres_() {
  const dep = {}, prep = {};
  pl_leerAccesos_().forEach(f => { if (f.id) dep[f.id] = pl_titulo_(f.nombre) || f.nombre; });
  pl_leerPreparadores_().forEach(p => { if (p.id) prep[p.id] = p; });
  return { dep: dep, prep: prep };
}
const pl_calTieneEvento_ = a => !!a.evento && a.evento !== '-';

// Pasa al calendario lo pendiente: crea eventos de reservas futuras sin evento y borra los de sesiones canceladas.
// Debe llamarse dentro de un LockService. Devuelve { creados, borrados, pendientes }.
function pl_calSincronizar_() {
  const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PL_HOJA_AGENDA);
  const r = { creados: 0, borrados: 0, pendientes: 0 };
  if (!h) return r;
  pl_asegurarColumnas_(h, PL_HOJAS_V4[PL_HOJA_AGENDA], 1);
  pl_agOlvidar_();
  const ahora = pl_ahoraMs_(), N = pl_calNombres_();
  let n = 0;
  pl_leerAgenda_().forEach(a => {
    const crear = a.est === 'reservada' && a.ms > ahora && !a.evento;
    const borrar = (a.est === 'cancelada' || a.est === 'cancelada_a_tiempo') && pl_calTieneEvento_(a);
    if (!crear && !borrar) return;
    if (n >= PL_CAL_MAX_SYNC) { r.pendientes++; return; }
    n++;
    if (crear) {
      const p = N.prep[a.pf] || { nombre: a.pf, corto: a.pf, correo: '' };
      const ev = pl_calCrear_(a, N.dep[a.dep] || a.dep, p);
      if (ev) { pl_escribirFila_(h, a.fila, { 'EVENTO': ev }); r.creados++; } else r.pendientes++;
    } else if (pl_calBorrar_(a.evento)) { pl_escribirFila_(h, a.fila, { 'EVENTO': '' }); r.borrados++; } else r.pendientes++;
  });
  pl_agOlvidar_();
  return r;
}
// EJECÚTALA desde el editor la primera vez (autoriza el permiso de Calendar y pasa las reservas que ya existían).
// También la llama la revisión diaria.
function PL_sincronizarCalendario() {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const cal = pl_calendario_();
    const r = pl_calSincronizar_();
    Logger.log('✅ Calendario "' + cal.getName() + '": ' + r.creados + ' evento(s) creados, ' + r.borrados + ' borrados' +
      (r.pendientes ? ', ' + r.pendientes + ' pendientes (ejecútala otra vez)' : '') + '.');
    return r;
  } finally { lock.releaseLock(); }
}

// Cuando cambia el correo de un preparador: vuelve a crear sus eventos futuros con el correo nuevo.
// Debe llamarse dentro de un LockService.
function pl_calCambioCorreo_(pfId) {
  const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PL_HOJA_AGENDA);
  if (!h) return 0;
  pl_agOlvidar_();
  const ahora = pl_ahoraMs_(), N = pl_calNombres_(), p = N.prep[pfId];
  if (!p) return 0;
  let n = 0;
  pl_leerAgenda_().filter(a => a.pf === pfId && a.est === 'reservada' && a.ms > ahora).forEach(a => {
    if (n >= PL_CAL_MAX_SYNC) return;
    if (pl_calTieneEvento_(a) && !pl_calBorrar_(a.evento)) return;
    pl_escribirFila_(h, a.fila, { 'EVENTO': pl_calCrear_(a, N.dep[a.dep] || a.dep, p) });
    n++;
  });
  pl_agOlvidar_();
  return n;
}

// ---------- correo del preparador ----------
// El preparador cambia SU correo (el administrador lo hace en Perfiles y accesos).
function PL_miCorreo(token, correo) {
  const ses = pl_permiso_(pl_exigir_(token, ['P']), 'agenda');
  const txt = String(correo == null ? '' : correo).trim();
  const c = pl_correoNorm_(txt);
  if (txt && !c) return { ok: false, msg: 'Ese correo no es válido. Revisa que esté bien escrito.' };
  const lock = pl_lock_(); if (!lock) return { ok: false, msg: PL_MSG_OCUPADO };
  try {
    const h = pl_hojaPerfil_('P');
    const p = pl_leerPreparadores_().filter(x => x.id === ses.id)[0];
    if (!p) return { ok: false, msg: 'No encontré tu perfil.' };
    if (p.correo === c) return { ok: false, msg: 'No cambiaste nada.' };
    pl_escribirFila_(h, p.fila, { 'CORREO': c });
    const n = pl_calCambioCorreo_(p.id);
    pl_registrar_(p.nombre, 'P', c ? 'Cambió su correo para el calendario' + (n ? ' (' + n + ' evento(s) futuros actualizados)' : '') : 'Quitó su correo del calendario', '', '');
    return { ok: true, correo: c, msg: c ? 'Correo guardado. Las sesiones que te agenden llegarán a ' + c + '.' : 'Correo quitado: ya no recibirás invitaciones.' };
  } finally { lock.releaseLock(); }
}
