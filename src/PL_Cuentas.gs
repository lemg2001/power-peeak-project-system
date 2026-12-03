/**
 * POWER PEAK · v4 — Cuentas con CORREO + CONTRASEÑA para administradores y analistas.
 *
 * Pestaña ADMINISTRADORES:  ID · CORREO · NOMBRE · ROL (ADMINISTRADOR / ANALISTA) · ESTADO · CLAVE HASH · SAL · CREADA
 *
 * PRIMERA VEZ: escribe tu correo y tu nombre en PL_crearAdministrador() y ejecútala desde el editor.
 * Te llega un correo con un código de 6 números. En la app: "¿Olvidaste tu contraseña o tienes un código?"
 * → escribe el correo, el código y tu contraseña nueva. Desde ahí todo se maneja en Perfiles y accesos.
 *
 * Mientras no exista ninguna cuenta con contraseña, la contraseña antigua (PL_configurarClave /
 * PL_configurarClaveAnalista) sigue funcionando. Apenas hay una cuenta lista, la antigua deja de servir.
 */

const PL_HOJA_ADMINS = 'ADMINISTRADORES';
const PL_ENC_ADMINS = ['ID', 'CORREO', 'NOMBRE', 'ROL', 'ESTADO', 'CLAVE HASH', 'SAL', 'CREADA', 'FOTO'];   // FOTO: Fase 7 (Mi perfil)
const PL_ROL_CUENTA = { ADMINISTRADOR: 'A', ANALISTA: 'N' };
const PL_ROL_TEXTO = { A: 'ADMINISTRADOR', N: 'ANALISTA' };
const PL_CODIGO_SEG = 900;          // código de recuperación: 15 minutos
const PL_INVITACION_SEG = 21600;    // código de invitación (cuenta nueva): 6 horas (máximo de Google)
const PL_MIN_CLAVE = 8;             // largo mínimo de la contraseña

// EJECÚTALA desde el editor para crear (o recuperar) una cuenta de ADMINISTRADOR.
// Escribe tu correo y tu nombre, ejecuta y revisa tu correo. Después puedes dejar los datos así; no son secretos.
function PL_crearAdministrador() {
  const CORREO = 'escribe-tu-correo@gmail.com';
  const NOMBRE = 'Tu nombre y apellido';
  const c = pl_correoNorm_(CORREO);
  if (!c || c === 'escribe-tu-correo@gmail.com') { Logger.log('⚠️ Escribe tu correo en CORREO antes de ejecutar.'); return; }
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const h = pl_hojaAdmins_();
    let x = pl_leerCuentas_().filter(a => a.correo === c)[0];
    if (!x) {
      pl_escribirFila_(h, h.getLastRow() + 1, { 'ID': pl_siguienteIdCuenta_(), 'CORREO': c, 'NOMBRE': pl_nombreLimpio_(NOMBRE),
        'ROL': 'ADMINISTRADOR', 'ESTADO': 'ACTIVO', 'CREADA': Utilities.formatDate(new Date(), 'America/Bogota', 'yyyy-MM-dd HH:mm') });
      pl_registrar_('Dueño (editor)', 'S', 'Creó la cuenta de administrador ' + c, '', '');
    } else {
      pl_escribirFila_(h, x.fila, { 'ROL': 'ADMINISTRADOR', 'ESTADO': 'ACTIVO' });
      pl_registrar_('Dueño (editor)', 'S', 'Reactivó la cuenta de administrador ' + c + ' y envió un código', '', '');
    }
    pl_enviarCodigo_(c, true);
    Logger.log('✅ Listo. Revisa el correo ' + c + ' (también la carpeta de spam). El código vale 6 horas.');
  } finally { lock.releaseLock(); }
}

// ---------- utilidades ----------
function pl_correoNorm_(s) {
  const c = String(s == null ? '' : s).trim().toLowerCase();
  return /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/.test(c) && c.length <= 120 ? c : '';
}
function pl_hojaAdmins_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let h = ss.getSheetByName(PL_HOJA_ADMINS);
  if (!h) {
    h = pl_crearHoja_(ss, PL_HOJA_ADMINS, PL_ENC_ADMINS);
    h.getRange(2, 1, h.getMaxRows() - 1, PL_ENC_ADMINS.length).setNumberFormat('@');
  } else pl_asegurarColumnas_(h, PL_ENC_ADMINS, 1);
  return h;
}
function pl_leerCuentas_() {
  const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PL_HOJA_ADMINS);
  if (!h || h.getLastRow() < 2) return [];
  const c = pl_columnas_(h, 1);
  if (!c['CORREO']) return [];
  const v = h.getRange(2, 1, h.getLastRow() - 1, h.getLastColumn()).getValues();
  const t = (f, k) => c[k] ? String(f[c[k] - 1] == null ? '' : f[c[k] - 1]).trim() : '';
  const out = [];
  v.forEach((f, i) => {
    const correo = pl_correoNorm_(t(f, 'CORREO')); if (!correo) return;
    out.push({ fila: i + 2, id: t(f, 'ID').toUpperCase(), correo: correo, nombre: t(f, 'NOMBRE') || correo,
      rol: PL_ROL_CUENTA[pl_norm_(t(f, 'ROL'))] || 'N', activo: pl_norm_(t(f, 'ESTADO') || 'ACTIVO') === 'ACTIVO',
      hash: t(f, 'CLAVE HASH'), sal: t(f, 'SAL') });
  });
  return out;
}
function pl_siguienteIdCuenta_() {
  let max = 0;
  pl_leerCuentas_().forEach(a => { const m = String(a.id).match(/^ADM-(\d+)$/); if (m) max = Math.max(max, +m[1]); });
  return 'ADM-' + pl_pad_(max + 1, 3);
}
// ¿Ya hay al menos una cuenta activa con contraseña para ese rol? Entonces la contraseña antigua deja de servir.
function pl_hayCuentas_(rol) { return pl_leerCuentas_().some(a => a.rol === rol && a.activo && a.hash && a.sal); }
const pl_llave_ = (pre, correo) => pre + pl_hash_(correo, 'pl').slice(0, 24);
function pl_validarClaveNueva_(clave) {
  const s = String(clave == null ? '' : clave);
  if (s.length < PL_MIN_CLAVE) return 'La contraseña debe tener al menos ' + PL_MIN_CLAVE + ' caracteres.';
  if (s.length > 100) return 'La contraseña es demasiado larga.';
  if (!/[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(s) || !/\d/.test(s)) return 'La contraseña debe tener letras y números.';
  return '';
}

// ---------- código por correo (recuperar contraseña o cuenta nueva) ----------
// Guarda solo el hash del código. invitacion = true → vale 6 horas; si no, 15 minutos.
function pl_enviarCodigo_(correo, invitacion) {
  const x = pl_leerCuentas_().filter(a => a.correo === correo && a.activo)[0];
  if (!x) return false;
  const codigo = ('000000' + (parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 12), 16) % 1000000)).slice(-6);
  const sal = Utilities.getUuid();
  const seg = invitacion ? PL_INVITACION_SEG : PL_CODIGO_SEG;
  const cache = CacheService.getScriptCache();
  cache.put(pl_llave_('pl_cod_', correo), JSON.stringify({ h: pl_hash_(codigo, sal), s: sal, i: 0 }), seg);
  const rol = x.rol === 'A' ? 'administrador' : 'analista de rendimiento';
  const vence = invitacion ? '6 horas' : '15 minutos';
  MailApp.sendEmail({
    to: correo,
    subject: 'Power Peak · tu código de acceso: ' + codigo,
    body: 'Hola ' + x.nombre + ',\n\n' +
      (invitacion ? 'Se creó (o reactivó) tu cuenta de ' + rol + ' en Power Peak Performance System.\n\n'
        : 'Pediste cambiar tu contraseña de Power Peak Performance System.\n\n') +
      'Tu código es: ' + codigo + '\n(vale ' + vence + ' y sirve una sola vez)\n\n' +
      'Cómo usarlo: abre la app → elige ' + (x.rol === 'A' ? 'ADMINISTRADOR' : 'ANALISTA') +
      ' → "¿Olvidaste tu contraseña o tienes un código?" → escribe tu correo, este código y tu contraseña nueva.\n\n' +
      'Si no fuiste tú, ignora este mensaje: tu contraseña actual sigue igual.\n\nPower Peak Performance System',
    name: 'Power Peak'
  });
  return true;
}

// La página pide un código. Siempre responde lo mismo (así nadie puede averiguar qué correos existen).
function PL_pedirCodigo(correo) {
  const c = pl_correoNorm_(correo);
  const resp = { ok: true, msg: 'Si ese correo tiene una cuenta activa, te enviamos un código. Revisa también la carpeta de spam. Vale 15 minutos.' };
  if (!c) return { ok: false, msg: 'Escribe un correo válido.' };
  const cache = CacheService.getScriptCache();
  const kEsp = pl_llave_('pl_env_', c);
  const envios = +(cache.get(kEsp) || 0);
  if (envios >= 3) return { ok: false, msg: 'Ya pediste varios códigos. Espera 15 minutos e inténtalo de nuevo.' };
  cache.put(kEsp, String(envios + 1), PL_CODIGO_SEG);
  try { pl_enviarCodigo_(c, false); } catch (e) { return { ok: false, msg: 'No se pudo enviar el correo. Inténtalo más tarde.' }; }
  return resp;
}

// Cambia la contraseña con el código recibido por correo.
function PL_cambiarClaveConCodigo(correo, codigo, nueva) {
  const c = pl_correoNorm_(correo);
  const cod = String(codigo == null ? '' : codigo).replace(/\D/g, '');
  if (!c || cod.length !== 6) return { ok: false, msg: 'Revisa el correo y el código de 6 números.' };
  const err = pl_validarClaveNueva_(nueva); if (err) return { ok: false, msg: err };
  const cache = CacheService.getScriptCache();
  const k = pl_llave_('pl_cod_', c);
  let g = null; try { g = JSON.parse(cache.get(k) || 'null'); } catch (e) { g = null; }
  if (!g) return { ok: false, msg: 'El código venció o no es válido. Pide uno nuevo.' };
  if (!pl_igual_(pl_hash_(cod, g.s), g.h)) {
    g.i++;
    if (g.i >= 5) { cache.remove(k); return { ok: false, msg: 'Demasiados intentos. Pide un código nuevo.' }; }
    cache.put(k, JSON.stringify(g), PL_CODIGO_SEG);
    return { ok: false, msg: 'Código incorrecto. Te quedan ' + (5 - g.i) + ' intentos.' };
  }
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const x = pl_leerCuentas_().filter(a => a.correo === c && a.activo)[0];
    if (!x) { cache.remove(k); return { ok: false, msg: 'La cuenta no está activa.' }; }
    const sal = Utilities.getUuid();
    pl_escribirFila_(pl_hojaAdmins_(), x.fila, { 'SAL': sal, 'CLAVE HASH': pl_hash_(String(nueva), sal) });
    cache.remove(k); cache.remove(pl_llave_('pl_fc_', c));
    pl_registrar_(x.nombre, x.rol, 'Puso una contraseña nueva con código de correo', '', '');
    return { ok: true, msg: 'Contraseña guardada. Ya puedes ingresar con tu correo y tu contraseña nueva.' };
  } finally { lock.releaseLock(); }
}

// ---------- ingreso con correo + contraseña ----------
function PL_loginCorreo(correo, clave) {
  const cache = CacheService.getScriptCache();
  const global = +(cache.get('pl_fallos_c') || 0);
  if (global >= 30) return { ok: false, msg: 'Demasiados intentos fallidos. Espera 10 minutos.' };
  const c = pl_correoNorm_(correo);
  if (!c) return { ok: false, msg: 'Escribe un correo válido.' };
  const kf = pl_llave_('pl_fc_', c);
  const fallos = +(cache.get(kf) || 0);
  if (fallos >= PL_MAX_INTENTOS) return { ok: false, msg: 'Demasiados intentos fallidos con este correo. Espera 10 minutos o cambia tu contraseña con un código.' };
  const x = pl_leerCuentas_().filter(a => a.correo === c && a.activo && a.hash && a.sal)[0];
  const okClave = x && pl_igual_(pl_hash_(String(clave == null ? '' : clave), x.sal), x.hash);
  if (!okClave) {
    cache.put(kf, String(fallos + 1), PL_BLOQUEO_SEG);
    cache.put('pl_fallos_c', String(global + 1), PL_BLOQUEO_SEG);
    const q = PL_MAX_INTENTOS - fallos - 1;
    return { ok: false, msg: q > 0 ? 'Correo o contraseña incorrectos. Intentos restantes: ' + q : 'Demasiados intentos fallidos. Espera 10 minutos.' };
  }
  cache.remove(kf);
  return { ok: true, rol: x.rol, nombre: x.nombre, idle: PL_MIN_IDLE,
    perm: pl_permisosDe_(x.rol, x.id), token: pl_crearSesion_({ r: x.rol, id: x.id, n: x.nombre }, PL_SESION_SEG) };
}

// ---------- Perfiles y accesos: cuentas (solo ADMINISTRADOR) ----------
function PL_cuentasListar(token) {
  const ses = pl_exigir_(token, ['A']);
  return pl_leerCuentas_().map(a => ({ id: a.id, correo: a.correo, n: a.nombre, rol: a.rol, activo: a.activo, clave: !!(a.hash && a.sal), yo: a.id === ses.id }));
}

// Crear (id vacío) o editar una cuenta. f = { n, correo, rol: 'A'|'N', activo }
function PL_cuentaGuardar(token, id, f) {
  const ses = pl_exigir_(token, ['A']);
  f = f || {};
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const h = pl_hojaAdmins_();
    const lista = pl_leerCuentas_();
    id = String(id || '').trim().toUpperCase();
    const x = id ? lista.filter(a => a.id === id)[0] : null;
    if (id && !x) return { ok: false, msg: 'No encontré esa cuenta. Recarga la lista.' };
    const n = pl_nombreLimpio_(f.n);
    if (n.split(' ').length < 2) return { ok: false, msg: 'Escribe nombre y apellido.' };
    const correo = pl_correoNorm_(f.correo);
    if (!correo) return { ok: false, msg: 'Escribe un correo válido.' };
    if (lista.some(a => a !== x && a.correo === correo)) return { ok: false, msg: 'Ya existe una cuenta con ese correo.' };
    const rol = f.rol === 'A' ? 'A' : 'N';
    const activo = f.activo !== false;
    if (x && x.id === ses.id && (rol !== 'A' || !activo)) return { ok: false, msg: 'No puedes quitarte a ti mismo el rol de administrador ni desactivar tu propia cuenta.' };
    if (x && x.rol === 'A' && x.activo && (rol !== 'A' || !activo) && lista.filter(a => a.rol === 'A' && a.activo).length < 2)
      return { ok: false, msg: 'Debe quedar al menos un administrador activo.' };

    const val = { 'NOMBRE': n, 'CORREO': correo, 'ROL': PL_ROL_TEXTO[rol], 'ESTADO': activo ? 'ACTIVO' : 'INACTIVO' }, cambios = [];
    if (x) {
      if (x.nombre !== n) cambios.push('nombre');
      if (x.correo !== correo) { cambios.push('correo'); val['CLAVE HASH'] = ''; val['SAL'] = ''; }   // correo nuevo → debe poner contraseña otra vez
      if (x.rol !== rol) cambios.push('rol → ' + PL_ROL_TEXTO[rol].toLowerCase());
      if (x.activo !== activo) cambios.push(activo ? 'activada' : 'desactivada');
      if (!cambios.length) return { ok: false, msg: 'No cambiaste nada.' };
    } else {
      val['ID'] = pl_siguienteIdCuenta_();
      val['CREADA'] = Utilities.formatDate(new Date(), 'America/Bogota', 'yyyy-MM-dd HH:mm');
    }
    pl_escribirFila_(h, x ? x.fila : h.getLastRow() + 1, val);
    let enviado = false;
    if (activo && (!x || val['SAL'] === '')) { try { enviado = pl_enviarCodigo_(correo, true); } catch (e) { enviado = false; } }
    pl_registrar_(ses.n || 'Administrador', 'A', x ? 'Editó la cuenta ' + correo + ': ' + cambios.join(', ')
      : 'Creó la cuenta de ' + PL_ROL_TEXTO[rol].toLowerCase() + ' ' + correo, '', '');
    return { ok: true, nuevo: !x, enviado: enviado, correo: correo, n: n };
  } finally { lock.releaseLock(); }
}

// Acciones rápidas: 'toggle' (activar / desactivar) · 'codigo' (enviar código para poner contraseña)
function PL_cuentaAccion(token, id, accion) {
  const ses = pl_exigir_(token, ['A']);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const lista = pl_leerCuentas_();
    const x = lista.filter(a => a.id === String(id || '').trim().toUpperCase())[0];
    if (!x) return { ok: false, msg: 'No encontré esa cuenta. Recarga la lista.' };
    if (accion === 'toggle') {
      if (x.id === ses.id) return { ok: false, msg: 'No puedes desactivar tu propia cuenta.' };
      if (x.activo && x.rol === 'A' && lista.filter(a => a.rol === 'A' && a.activo).length < 2) return { ok: false, msg: 'Debe quedar al menos un administrador activo.' };
      pl_escribirFila_(pl_hojaAdmins_(), x.fila, { 'ESTADO': x.activo ? 'INACTIVO' : 'ACTIVO' });
      pl_registrar_(ses.n || 'Administrador', 'A', (x.activo ? 'Desactivó' : 'Activó') + ' la cuenta ' + x.correo, '', '');
      return { ok: true, activo: !x.activo };
    }
    if (accion === 'codigo') {
      if (!x.activo) return { ok: false, msg: 'Primero activa la cuenta.' };
      pl_enviarCodigo_(x.correo, true);
      pl_registrar_(ses.n || 'Administrador', 'A', 'Envió un código de acceso a ' + x.correo, '', '');
      return { ok: true, correo: x.correo };
    }
    throw new Error('Acción no válida.');
  } finally { lock.releaseLock(); }
}
