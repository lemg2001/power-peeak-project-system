/**
 * POWER PEAK · v4 — Mantenimiento (Fase 7): protección de pestañas y archivo anual.
 *
 * Se ejecutan desde el editor de Apps Script (no desde la página):
 *   PL_protegerPestanas()     → UNA vez: deja las pestañas de la app editables solo por el dueño.
 *                               La app sigue escribiendo porque se ejecuta "como el dueño".
 *   PL_instalarArchivoAnual() → UNA vez: programa el archivo automático (día 1 de cada mes, 2 a. m.).
 *   PL_archivarAnio()         → la llama el activador; también se puede ejecutar a mano.
 *
 * Archivo anual: las filas de AGENDA y de REGISTRO DE CAMBIOS de años anteriores pasan a pestañas
 * "AGENDA 2026", "REGISTRO 2026", etc. Las sesiones de un plan que sigue ACTIVO o POR ACTIVAR NO se mueven
 * (cuentan para ese plan); se archivan en el mes siguiente a que el plan termine.
 */

const PL_HOJAS_PROTEGIDAS = ['ACCESOS', 'PREPARADORES', 'DISPONIBILIDAD', 'AGENDA', 'PLANES', 'TARIFAS', 'CUENTAS',
  'CATÁLOGO', 'REGISTRO DE CAMBIOS', 'ADMINISTRADORES', 'PERMISOS', 'AJUSTES'];

function PL_protegerPestanas() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), yo = Session.getEffectiveUser();
  const hechas = [], faltan = [];
  PL_HOJAS_PROTEGIDAS.forEach(n => {
    const h = ss.getSheetByName(n);
    if (!h) { faltan.push(n); return; }
    h.getProtections(SpreadsheetApp.ProtectionType.SHEET).forEach(p => p.remove());
    const p = h.protect().setDescription('Power Peak: la maneja la app. Solo el dueño puede editarla a mano.');
    p.setWarningOnly(false);
    p.addEditor(yo);
    p.removeEditors(p.getEditors().filter(e => e.getEmail() !== yo.getEmail()));
    if (p.canDomainEdit()) p.setDomainEdit(false);
    hechas.push(n);
  });
  pl_registrar_('Dueño (editor)', 'S', 'Protegió las pestañas de la app: ' + hechas.join(', '), '', '');
  Logger.log('✅ Pestañas protegidas (solo tú puedes editarlas): ' + hechas.join(', '));
  if (faltan.length) Logger.log('ℹ️ No existen todavía (se protegen cuando ejecutes esto de nuevo): ' + faltan.join(', '));
}

function PL_instalarArchivoAnual() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'PL_archivarAnio').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('PL_archivarAnio').timeBased().onMonthDay(1).atHour(2).inTimezone('America/Bogota').create();
  Logger.log('✅ Archivo anual programado: el día 1 de cada mes a las 2 a. m. revisa si hay filas de años anteriores para archivar.');
  PL_archivarAnio();
}

// Año (número) de lo que haya en una celda de fecha: Date o texto 'aaaa-mm-dd…'
function pl_anioDe_(v) {
  if (v instanceof Date && !isNaN(v)) return +Utilities.formatDate(v, 'America/Bogota', 'yyyy');
  const m = String(v == null ? '' : v).trim().match(/^(\d{4})-\d{1,2}-\d{1,2}/);
  return m ? +m[1] : 0;
}

// Mueve las filas que cumplen `mover(fila)` a "<prefijo> <año>". Devuelve { año: cuántas }.
function pl_archivarHoja_(h, prefijo, colFecha, mover) {
  const n = h.getLastRow() - 1, w = h.getLastColumn(), cuenta = {};
  if (n < 1) return cuenta;
  const enc = h.getRange(1, 1, 1, w).getValues()[0], filas = h.getRange(2, 1, n, w).getValues();
  const quedan = [], porAnio = {};
  filas.forEach(f => {
    const a = pl_anioDe_(f[colFecha - 1]);
    if (a && mover(f, a)) (porAnio[a] = porAnio[a] || []).push(f); else quedan.push(f);
  });
  const anios = Object.keys(porAnio);
  if (!anios.length) return cuenta;
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  anios.forEach(a => {
    const nom = prefijo + ' ' + a;
    let d = ss.getSheetByName(nom);
    if (!d) { d = ss.insertSheet(nom); d.getRange(1, 1, 1, w).setValues([enc]).setFontWeight('bold'); d.setFrozenRows(1); }
    d.getRange(d.getLastRow() + 1, 1, porAnio[a].length, w).setValues(porAnio[a]);
    cuenta[a] = porAnio[a].length;
  });
  h.getRange(2, 1, n, w).clearContent();
  if (quedan.length) h.getRange(2, 1, quedan.length, w).setValues(quedan);
  return cuenta;
}

function PL_archivarAnio() {
  const lock = pl_lock_(60);
  if (!lock) { Logger.log('⚠️ La app está ocupada. Vuelve a ejecutarlo en unos minutos.'); return; }
  try {
    const anio = +pl_hoy_().slice(0, 4), ss = SpreadsheetApp.getActiveSpreadsheet(), res = [];
    const ag = ss.getSheetByName(PL_HOJA_AGENDA);
    if (ag) {
      const c = pl_columnas_(ag, 1), vivos = {};
      pl_leerPlanes_().forEach(p => { if (p.est === 'ACTIVO' || p.est === 'POR_ACTIVAR') vivos[p.id] = true; });
      if (c['INICIO']) {
        const r = pl_archivarHoja_(ag, 'AGENDA', c['INICIO'], (f, a) => a < anio && !vivos[String(f[(c['PLAN ID'] || 0) - 1] || '').trim().toUpperCase()]);
        Object.keys(r).forEach(a => res.push(r[a] + ' sesiones → AGENDA ' + a));
        if (typeof pl_agOlvidar_ === 'function') pl_agOlvidar_();
      }
    }
    const rg = ss.getSheetByName(PL_HOJA_REGISTRO);
    if (rg) {
      const c = pl_columnas_(rg, 1);
      if (c['FECHA']) {
        const r = pl_archivarHoja_(rg, 'REGISTRO', c['FECHA'], (f, a) => a < anio);
        Object.keys(r).forEach(a => res.push(r[a] + ' filas → REGISTRO ' + a));
      }
    }
    if (res.length) pl_registrar_('Sistema (archivo anual)', 'S', 'Archivó filas de años anteriores: ' + res.join(' · '), '', '');
    Logger.log(res.length ? '✅ Archivado: ' + res.join(' · ') : 'ℹ️ No hay filas de años anteriores para archivar.');
    return res;
  } finally { lock.releaseLock(); }
}
