/**
 * POWER PEAK · v4 — Hojas de la versión 4 y REGISTRO DE CAMBIOS.
 *
 * EJECUTA UNA VEZ  PL_prepararHojasV4()  desde el editor de Apps Script.
 *  - Crea las pestañas nuevas que falten, con sus encabezados en la fila 1.
 *  - En ACCESOS agrega al final las columnas nuevas y le pone ID a cada deportista.
 *  - No borra ni mueve nada. Se puede ejecutar varias veces sin problema.
 */

const PL_HOJAS_V4 = {
  'PREPARADORES': ['ID', 'NOMBRE', 'NOMBRE CORTO', 'CÓDIGO', 'ESTADO', 'CLAVE HASH', 'SAL', 'CORREO',
    'VER PLAN', 'VER PAGOS',      // permisos del preparador (los pone el administrador)
    'FOTO'],                      // Fase 7: enlace de su foto de perfil (la sube él en Mi perfil)
  'DISPONIBILIDAD': ['PREPARADOR ID', 'DÍA', 'HORA'],
  'AGENDA': ['ID', 'DEPORTISTA ID', 'PREPARADOR ID', 'PLAN ID', 'INICIO', 'ESTADO', 'NOTA', 'EXTRA', 'DEVUELTA',
    'MOTIVO DEVOLUCIÓN', 'CREADA', 'ACTUALIZADA POR', 'EVENTO'],     // EVENTO = ID del evento en Google Calendar
  'PLANES': ['ID', 'DEPORTISTA ID', 'TIPO', 'SESIONES POR SEMANA', 'TOTAL SESIONES', 'VALOR', 'ESTADO PAGO', 'ABONO',
    'MÉTODO', 'CUENTA', 'FECHA PAGO', 'ESTADO PLAN', 'INICIO', 'VENCE', 'SEMANAS EXTENDIDAS', 'NOTA',
    'SESIONES TOMADAS ANTES',      // sesiones ya usadas antes de la v4 (migración desde PLAN DEPORTIVO)
    'SOLICITUD', 'SOLICITUD ESTADO', 'SOLICITUD FECHA', 'SOLICITUD RESPUESTA'],   // plan vencido con sesiones sin usar (Fase 4)
  'TARIFAS': ['TIPO', '1 POR SEMANA', '2 POR SEMANA', '3 POR SEMANA'],
  'CUENTAS': ['TITULAR', 'ACTIVA'],
  'CATÁLOGO': ['MODALIDAD', 'POSICIÓN'],
  'PERMISOS': ['PERFIL', 'PERMISO', 'VALOR'],     // Fase 7: qué puede ver y hacer cada perfil (y excepciones por persona)
  'AJUSTES': ['CLAVE', 'VALOR'],                  // Fase 7: cupos por hora (D1)
  'REGISTRO DE CAMBIOS': ['FECHA', 'QUIÉN', 'ROL', 'ACCIÓN', 'DEPORTISTA', 'MOTIVO']
};
const PL_HOJA_PREPARADORES = 'PREPARADORES';
const PL_HOJA_REGISTRO = 'REGISTRO DE CAMBIOS';
// Columnas que la v4 agrega al final de ACCESOS
const PL_ENC_ACCESOS_V4 = ['ID DEPORTISTA', 'PREPARADOR HABITUAL', 'CLAVE HASH', 'SAL', 'FOTO'];   // FOTO: Fase 7
// Datos iniciales (solo se escriben si la pestaña está vacía)
const PL_DATOS_INICIALES = {
  'TARIFAS': [['PERSO', '', '', ''], ['SEMI', '', '', '']],
  'CUENTAS': [['Anderson', 'SÍ'], ['Wilson', 'SÍ'], ['Leonardo', 'SÍ'], ['Juan José', 'SÍ']]
};
const PL_NOMBRES_ROL = { A: 'Administrador', N: 'Analista', P: 'Preparador físico', D: 'Atleta', S: 'Sistema' };

// ---------- utilidades de hojas ----------
// Devuelve { 'NOMBRE DEL ENCABEZADO': número de columna (1, 2, 3…) } leyendo la fila de títulos.
function pl_columnas_(hoja, filaTitulos) {
  const ancho = hoja.getLastColumn();
  const mapa = {};
  if (!ancho) return mapa;
  hoja.getRange(filaTitulos || 1, 1, 1, ancho).getValues()[0].forEach((t, i) => {
    const k = pl_norm_(t);
    if (k && !mapa[k]) mapa[k] = i + 1;
  });
  return mapa;
}
// Agrega al final de la fila de títulos los encabezados que falten. Devuelve los que agregó.
function pl_asegurarColumnas_(hoja, encabezados, filaTitulos) {
  const fila = filaTitulos || 1;
  const mapa = pl_columnas_(hoja, fila);
  const faltan = encabezados.filter(e => !mapa[pl_norm_(e)]);
  if (faltan.length) {
    const desde = hoja.getLastColumn() + 1;
    if (hoja.getMaxColumns() < desde + faltan.length - 1) hoja.insertColumnsAfter(hoja.getMaxColumns(), desde + faltan.length - 1 - hoja.getMaxColumns());
    hoja.getRange(fila, desde, 1, faltan.length).setValues([faltan])
      .setFontWeight('bold').setBackground('#0b0e14').setFontColor('#ffffff');
  }
  return faltan;
}
function pl_crearHoja_(ss, nombre, encabezados) {
  const h = ss.insertSheet(nombre);
  h.getRange(1, 1, 1, encabezados.length).setValues([encabezados])
    .setFontWeight('bold').setBackground('#0b0e14').setFontColor('#ffffff');
  h.setFrozenRows(1);
  return h;
}
// Evita que un texto escrito por alguien se convierta en fórmula al guardarlo en la hoja.
function pl_textoSeguro_(v) {
  if (v == null) return '';
  if (v instanceof Date || typeof v === 'number' || typeof v === 'boolean') return v;
  const s = String(v).slice(0, 500);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

// ---------- REGISTRO DE CAMBIOS ----------
// quien: nombre de la persona · rol: 'A' | 'N' | 'P' | 'D' | 'S' · accion: qué hizo · deportista y motivo: opcionales.
function pl_registrar_(quien, rol, accion, deportista, motivo) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let h = ss.getSheetByName(PL_HOJA_REGISTRO);
  if (!h) h = pl_crearHoja_(ss, PL_HOJA_REGISTRO, PL_HOJAS_V4[PL_HOJA_REGISTRO]);
  const c = pl_columnas_(h, 1);
  const fila = new Array(h.getLastColumn()).fill('');
  const poner = (enc, v) => { if (c[enc]) fila[c[enc] - 1] = pl_textoSeguro_(v); };
  poner('FECHA', new Date());
  poner('QUIÉN', quien || '');
  poner('ROL', PL_NOMBRES_ROL[rol] || rol || '');
  poner('ACCIÓN', accion || '');
  poner('DEPORTISTA', deportista || '');
  poner('MOTIVO', motivo || '');
  h.appendRow(fila);
  if (c['FECHA']) h.getRange(h.getLastRow(), c['FECHA']).setNumberFormat('yyyy-mm-dd hh:mm');
}

// ---------- ACCESOS: ID de cada deportista ----------
// El ID usa el mismo número del código: PP-001-K7X4 → DEP-001. Sin código: el siguiente número libre.
// Devuelve cuántos IDs nuevos escribió.
function pl_completarIdsDeportistas_(h) {
  const c = pl_columnas_(h, 1);
  const iN = c['NOMBRE'], iC = c['CÓDIGO'], iId = c['ID DEPORTISTA'];
  if (!iN || !iC || !iId || h.getLastRow() < 2) return 0;
  const v = h.getRange(2, 1, h.getLastRow() - 1, h.getLastColumn()).getValues();
  const usados = {};
  let max = 0;
  v.forEach(f => {
    const id = String(f[iId - 1] || '').trim().toUpperCase();
    const m = id.match(/^DEP-(\d+)$/);
    if (m) { usados[+m[1]] = true; max = Math.max(max, +m[1]); }
    const mc = String(f[iC - 1] || '').trim().toUpperCase().match(/^PP-(\d+)-/);
    if (mc) max = Math.max(max, +mc[1]);
  });
  const ids = v.map(f => [f[iId - 1]]);
  let nuevos = 0;
  v.forEach((f, i) => {
    if (!String(f[iN - 1] || '').trim() || String(f[iId - 1] || '').trim()) return;   // fila vacía o ya tiene ID
    const mc = String(f[iC - 1] || '').trim().toUpperCase().match(/^PP-(\d+)-/);
    let num = mc ? +mc[1] : 0;
    if (!num || usados[num]) num = ++max;
    usados[num] = true;
    ids[i][0] = 'DEP-' + pl_pad_(num, 3);
    nuevos++;
  });
  if (nuevos) h.getRange(2, iId, ids.length, 1).setNumberFormat('@').setValues(ids);
  return nuevos;
}

// =====================================================================
// EJECÚTALA UNA VEZ desde el editor (y otra vez si alguien borra una pestaña por error).
function PL_prepararHojasV4() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  pl_olvidarBase_(); pl_olvidarPortero_();
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const tz = ss.getSpreadsheetTimeZone();
    if (tz !== 'America/Bogota') Logger.log('⚠️ La zona horaria del Sheet es ' + tz + '. Cámbiala en Archivo → Configuración → Zona horaria → (GMT-05:00) Bogotá.');

    const resumen = [];
    Object.keys(PL_HOJAS_V4).forEach(nombre => {
      const enc = PL_HOJAS_V4[nombre];
      let h = ss.getSheetByName(nombre);
      if (!h) {
        h = pl_crearHoja_(ss, nombre, enc);
        resumen.push('🆕 Pestaña creada: ' + nombre);
      } else {
        const faltan = pl_asegurarColumnas_(h, enc, 1);
        resumen.push(faltan.length ? '➕ ' + nombre + ': columnas agregadas → ' + faltan.join(', ') : '✔ ' + nombre + ': ya estaba lista');
      }
      // Los ID, códigos, claves y valores se guardan como texto (así "001" no se vuelve 1).
      const c = pl_columnas_(h, 1);
      ['ID', 'DEPORTISTA ID', 'PREPARADOR ID', 'PLAN ID', 'CÓDIGO', 'CLAVE HASH', 'SAL'].forEach(k => {
        if (c[k] && h.getMaxRows() > 1) h.getRange(2, c[k], h.getMaxRows() - 1, 1).setNumberFormat('@');
      });
      const ini = PL_DATOS_INICIALES[nombre];
      if (ini && h.getLastRow() < 2) {
        h.getRange(2, 1, ini.length, ini[0].length).setValues(ini);
        resumen.push('   datos iniciales escritos en ' + nombre);
      }
    });

    // ACCESOS: columnas nuevas al final + ID de cada deportista
    const acc = pl_hojaAccesos_(true);
    const faltan = pl_asegurarColumnas_(acc, PL_ENC_ACCESOS_V4, 1);
    resumen.push(faltan.length ? '➕ ACCESOS: columnas agregadas → ' + faltan.join(', ') : '✔ ACCESOS: ya tenía las columnas nuevas');
    const ca = pl_columnas_(acc, 1);
    ['ID DEPORTISTA', 'PREPARADOR HABITUAL', 'CLAVE HASH', 'SAL'].forEach(k => {
      if (ca[k] && acc.getMaxRows() > 1) acc.getRange(2, ca[k], acc.getMaxRows() - 1, 1).setNumberFormat('@');
    });
    const nuevosIds = pl_completarIdsDeportistas_(acc);
    resumen.push('🆔 IDs de atleta nuevos en ACCESOS: ' + nuevosIds);

    // BASE DE DATOS: columnas de la v4 al final de la fila 4 (Fase 5) + catálogo inicial
    const bd = ss.getSheetByName(PL_NOMBRE_HOJA);
    if (bd) {
      const fb = pl_asegurarColumnas_(bd, PL_ENC_BD_V4, PL_FILA_ENCABEZADOS);
      resumen.push(fb.length ? '➕ ' + PL_NOMBRE_HOJA + ' (fila ' + PL_FILA_ENCABEZADOS + '): columnas agregadas → ' + fb.join(', ') : '✔ ' + PL_NOMBRE_HOJA + ': ya tenía las columnas de evaluaciones de la v4');
      const nc = pl_catalogoInicial_();
      if (nc) resumen.push('📋 CATÁLOGO: ' + nc + ' filas copiadas de las modalidades y posiciones que ya había en ' + PL_NOMBRE_HOJA + ' (el analista puede quitar o agregar)');
    } else resumen.push('⚠️ No encontré la pestaña ' + PL_NOMBRE_HOJA);

    pl_registrar_('Dueño (editor)', 'S', 'Preparó las hojas de la versión 4', '', '');
    resumen.forEach(s => Logger.log(s));
    Logger.log('✅ Listo. Revisa las pestañas nuevas en el Sheet. Puedes volver a ejecutar esta función sin problema.');
  } finally {
    lock.releaseLock();
  }
}
