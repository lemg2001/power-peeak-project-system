/**
 * POWER PEAK · v4 — Perfiles y accesos (solo el ADMINISTRADOR).
 * Deportistas → pestaña ACCESOS · Preparadores → pestaña PREPARADORES.
 * Las claves nunca salen del servidor: solo se dice si la persona tiene clave o no.
 */

const PL_ESTADO_INACTIVO = { D: 'DESACTIVADO', P: 'INACTIVO' };

function pl_nombreLimpio_(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 80); }
const pl_sinTildes_ = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// Hoja + mapa de columnas + fila (número) de la persona con ese ID
function pl_hojaPerfil_(tipo) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const h = tipo === 'D' ? pl_hojaAccesos_(false) : ss.getSheetByName(PL_HOJA_PREPARADORES);
  if (!h) throw new Error('Falta la pestaña ' + (tipo === 'D' ? PL_HOJA_ACCESOS : PL_HOJA_PREPARADORES) + '. Ejecuta PL_prepararHojasV4 en el editor.');
  if (tipo === 'D') pl_asegurarColumnas_(h, PL_ENC_ACCESOS_V4, 1); else pl_asegurarColumnas_(h, PL_HOJAS_V4[PL_HOJA_PREPARADORES], 1);
  return h;
}
function pl_filaPorId_(h, colId, id) {
  if (!colId || h.getLastRow() < 2) return 0;
  const ids = h.getRange(2, colId, h.getLastRow() - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]).trim().toUpperCase() === id) return i + 2;
  return 0;
}
// Escribe en la fila los valores { 'ENCABEZADO': valor } sin tocar las demás columnas
function pl_escribirFila_(h, fila, valores) {
  const c = pl_columnas_(h, 1);
  const ancho = h.getLastColumn();
  const r = h.getRange(fila, 1, 1, ancho);
  const v = fila <= h.getLastRow() ? r.getValues()[0] : new Array(ancho).fill('');
  Object.keys(valores).forEach(k => { if (c[k]) v[c[k] - 1] = pl_textoSeguro_(valores[k]); });
  r.setNumberFormat('@').setValues([v]);
  const nh = h.getName();
  if (nh === PL_HOJA_PREPARADORES || nh === PL_HOJA_ADMINS) pl_olvidarPortero_();   // el portero ve el cambio al instante
}
// Todos los códigos en uso (deportistas y preparadores), normalizados
function pl_codigosEnUso_() {
  const u = {};
  pl_leerAccesos_().forEach(f => { if (f.cod) u[f.cod] = f.id || f.nombre; });
  pl_leerPreparadores_().forEach(p => { if (p.cod) u[p.cod] = p.id; });
  return u;
}
// Código nuevo con el mismo número: PP-001-XXXX / PF-001-XXXX (parte aleatoria sin letras confusas)
function pl_codigoNuevo_(prefijo, num, enUso) {
  let c;
  do { c = prefijo + '-' + pl_pad_(num, 3) + '-' + pl_aleatorio_(); } while (enUso[pl_codigoNorm_(c)]);
  return c;
}
function pl_siguienteNumero_(tipo) {
  let max = 0;
  if (tipo === 'D') pl_leerAccesos_().forEach(f => {
    const a = String(f.id).match(/^DEP-(\d+)$/), b = String(f.codTxt).toUpperCase().match(/^PP-(\d+)-/);
    if (a) max = Math.max(max, +a[1]); if (b) max = Math.max(max, +b[1]);
  });
  else pl_leerPreparadores_().forEach(p => {
    const a = String(p.id).match(/^PRE-(\d+)$/), b = String(p.codTxt).toUpperCase().match(/^PF-(\d+)-/);
    if (a) max = Math.max(max, +a[1]); if (b) max = Math.max(max, +b[1]);
  });
  return max + 1;
}

// ---------- lo que ve el administrador ----------
function PL_perfilesListar(token) {
  pl_exigir_(token, ['A']);
  let acc = pl_leerAccesos_();
  if (acc.some(f => !f.id)) {          // filas nuevas sin ID (por ejemplo, creadas con PL_generarCodigos)
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try { pl_completarIdsDeportistas_(pl_hojaPerfil_('D')); } finally { lock.releaseLock(); }
    acc = pl_leerAccesos_();
  }
  const prep = pl_leerPreparadores_();
  return {
    dep: acc.filter(f => f.id).map(f => ({ id: f.id, n: f.nombre, cod: f.codTxt, activo: f.activo, doc: f.doc, pf: f.prepHab, clave: !!(f.hash && f.sal) })),
    prep: prep.filter(p => p.id).map(p => ({ id: p.id, n: p.nombre, corto: p.corto, cod: p.codTxt, activo: p.activo, clave: !!(p.hash && p.sal), correo: p.correo, verPlan: p.verPlan, verPagos: p.verPagos }))
  };
}

// Crear (id vacío) o editar. tipo: 'D' deportista | 'P' preparador.
// f = { n, doc, pf, corto, cod, activo, pinAcc: 'keep'|'set'|'del', pin }
function PL_perfilGuardar(token, tipo, id, f) {
  const ses = pl_exigir_(token, ['A']);
  if (tipo !== 'D' && tipo !== 'P') throw new Error('Tipo de perfil no válido.');
  f = f || {};
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const h = pl_hojaPerfil_(tipo);
    const lista = tipo === 'D' ? pl_leerAccesos_() : pl_leerPreparadores_();
    id = String(id || '').trim().toUpperCase();
    const x = id ? lista.filter(p => p.id === id)[0] : null;
    if (id && !x) return { ok: false, msg: 'No encontré esa persona. Recarga la lista.' };

    const n = pl_nombreLimpio_(f.n);
    if (n.split(' ').length < 2) return { ok: false, msg: 'Escribe nombre y apellido.' };
    if (lista.some(p => p !== x && pl_sinTildes_(p.nombre) === pl_sinTildes_(n))) return { ok: false, msg: 'Ya existe alguien con ese nombre.' };
    const pinAcc = f.pinAcc === 'set' || f.pinAcc === 'del' ? f.pinAcc : 'keep';
    const pin = String(f.pin == null ? '' : f.pin).trim();
    if (pinAcc === 'set' && !/^\d{4,8}$/.test(pin)) return { ok: false, msg: 'La clave debe tener de 4 a 8 números.' };

    const val = { 'NOMBRE': n }, cambios = [];
    const enUso = pl_codigosEnUso_();
    let codigo = x ? x.codTxt : '';
    if (x && f.cod != null && pl_codigoNorm_(f.cod) !== x.cod) {          // el administrador escribió otro código
      const cod = String(f.cod).toUpperCase().replace(/[^A-Z0-9-]/g, '');
      const cn = pl_codigoNorm_(cod);
      if (cn.length < 6 || cod.length > 20) return { ok: false, msg: 'El código debe tener entre 6 y 20 letras o números.' };
      if (enUso[cn]) return { ok: false, msg: 'Ese código ya lo tiene otra persona.' };
      codigo = cod; val['CÓDIGO'] = cod; cambios.push('código');
    }
    if (!x) {                                                          // persona nueva: ID y código automáticos
      const num = pl_siguienteNumero_(tipo);
      codigo = pl_codigoNuevo_(tipo === 'D' ? 'PP' : 'PF', num, enUso);
      val[tipo === 'D' ? 'ID DEPORTISTA' : 'ID'] = (tipo === 'D' ? 'DEP-' : 'PRE-') + pl_pad_(num, 3);
      val['CÓDIGO'] = codigo;
    }
    if (x && x.nombre !== n) cambios.push('nombre');
    const est = f.activo === false ? PL_ESTADO_INACTIVO[tipo] : 'ACTIVO';
    const colEst = tipo === 'D' ? 'ESTADO DEL CÓDIGO' : 'ESTADO';
    if (!x || x.activo !== (est === 'ACTIVO')) { val[colEst] = est; if (x) cambios.push(est === 'ACTIVO' ? 'activado' : 'desactivado'); }

    if (tipo === 'D') {
      const doc = String(f.doc == null ? '' : f.doc).replace(/\D/g, '').slice(0, 15);
      if (!x || x.doc !== doc) { val['DOCUMENTO'] = doc; if (x) cambios.push('documento'); }
      const pf = String(f.pf || '').trim().toUpperCase();
      if (pf && !pl_leerPreparadores_().some(p => p.id === pf)) return { ok: false, msg: 'Elige un preparador físico habitual de la lista.' };
      if (!x || x.prepHab !== pf) { val['PREPARADOR HABITUAL'] = pf; if (x) cambios.push('preparador físico habitual'); }
    } else {
      const corto = pl_nombreLimpio_(f.corto).slice(0, 20) || n.split(' ')[0];
      if (!x || x.corto !== corto) { val['NOMBRE CORTO'] = corto; if (x) cambios.push('nombre corto'); }
      if (f.correo != null) {
        const ct = String(f.correo).trim(), correo = pl_correoNorm_(ct);
        if (ct && !correo) return { ok: false, msg: 'El correo del preparador físico no es válido.' };
        if (!x || x.correo !== correo) { val['CORREO'] = correo; if (x) cambios.push('correo'); }
      }
      const vp = f.verPlan == null ? (x ? x.verPlan : true) : f.verPlan !== false, vg = f.verPagos == null ? (x ? x.verPagos : false) : f.verPagos === true;          // permisos: ver estado del plan / ver pagos
      if (!x || x.verPlan !== vp) { val['VER PLAN'] = vp ? 'SÍ' : 'NO'; if (x) cambios.push(vp ? 'ahora ve el estado del plan' : 'ya no ve el estado del plan'); }
      if (!x || x.verPagos !== vg) { val['VER PAGOS'] = vg ? 'SÍ' : 'NO'; if (x) cambios.push(vg ? 'ahora ve los pagos' : 'ya no ve los pagos'); }
    }
    if (pinAcc === 'set') {
      const sal = Utilities.getUuid();
      val['SAL'] = sal; val['CLAVE HASH'] = pl_hash_(pin, sal);
      cambios.push(x && x.hash ? 'cambió la clave' : 'puso clave');
    } else if (pinAcc === 'del' && x && x.hash) {
      val['SAL'] = ''; val['CLAVE HASH'] = ''; cambios.push('quitó la clave');
    }

    if (x && !cambios.length) return { ok: false, msg: 'No cambiaste nada.' };
    const fila = x ? x.fila : h.getLastRow() + 1;
    pl_escribirFila_(h, fila, val);
    if (tipo === 'P' && x && cambios.indexOf('correo') >= 0) pl_calCambioCorreo_(x.id);   // eventos futuros al correo nuevo
    if (tipo === 'D') CacheService.getScriptCache().remove('pl_fallos_d'); else CacheService.getScriptCache().remove('pl_fallos_p');

    const quien = tipo === 'D' ? 'atleta' : 'preparador físico';
    const accion = x ? 'Editó el perfil del ' + quien + ': ' + cambios.join(', ')
      : 'Creó el ' + quien + ' ' + val[tipo === 'D' ? 'ID DEPORTISTA' : 'ID'] + ' con código ' + codigo + (pinAcc === 'set' ? ' y clave' : '');
    pl_registrar_(ses.n || 'Administrador', 'A', accion, n, '');
    return { ok: true, nuevo: !x, cod: codigo, n: n };
  } finally { lock.releaseLock(); }
}

// Acciones rápidas: 'toggle' (activar / desactivar) · 'codigo' (código nuevo; el anterior deja de servir)
function PL_perfilAccion(token, tipo, id, accion) {
  const ses = pl_exigir_(token, ['A']);
  if (tipo !== 'D' && tipo !== 'P') throw new Error('Tipo de perfil no válido.');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const h = pl_hojaPerfil_(tipo);
    id = String(id || '').trim().toUpperCase();
    const x = (tipo === 'D' ? pl_leerAccesos_() : pl_leerPreparadores_()).filter(p => p.id === id)[0];
    if (!x) return { ok: false, msg: 'No encontré esa persona. Recarga la lista.' };
    const quien = tipo === 'D' ? 'atleta' : 'preparador físico';
    if (accion === 'toggle') {
      const est = x.activo ? PL_ESTADO_INACTIVO[tipo] : 'ACTIVO';
      pl_escribirFila_(h, x.fila, { [tipo === 'D' ? 'ESTADO DEL CÓDIGO' : 'ESTADO']: est });
      pl_registrar_(ses.n || 'Administrador', 'A', (est === 'ACTIVO' ? 'Activó' : 'Desactivó') + ' el acceso del ' + quien, x.nombre, '');
      return { ok: true, activo: est === 'ACTIVO' };
    }
    if (accion === 'codigo') {
      const pre = tipo === 'D' ? 'PP' : 'PF';
      const m = String(x.codTxt).toUpperCase().match(new RegExp('^' + pre + '-(\\d+)-'));
      const idNum = String(x.id).match(/(\d+)$/);
      const num = m ? +m[1] : (idNum ? +idNum[1] : pl_siguienteNumero_(tipo));
      const cod = pl_codigoNuevo_(pre, num, pl_codigosEnUso_());
      pl_escribirFila_(h, x.fila, { 'CÓDIGO': cod });
      pl_registrar_(ses.n || 'Administrador', 'A', 'Generó un código nuevo para el ' + quien + ' (el anterior ya no sirve)', x.nombre, '');
      return { ok: true, cod: cod };
    }
    throw new Error('Acción no válida.');
  } finally { lock.releaseLock(); }
}
