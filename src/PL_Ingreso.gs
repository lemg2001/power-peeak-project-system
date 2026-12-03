/**
 * POWER PEAK · v4 — Ingreso de los 4 perfiles y revisión de permisos.
 *
 *  A = Administrador (contraseña)        → PL_loginAdmin
 *  N = Analista (contraseña)             → PL_loginAnalista
 *  P = Preparador (código + clave opc.)  → PL_loginPreparador   (pestaña PREPARADORES)
 *  D = Deportista (código + clave opc.)  → PL_loginDeportista   (pestaña ACCESOS)
 *
 * Toda función que llama la página debe empezar con  pl_exigir_(token, [roles permitidos]).
 */

const PL_MAX_INTENTOS_PREP = 12;   // intentos fallidos de códigos de preparador (global) antes de bloquear

// EJECÚTALA UNA VEZ para fijar o cambiar la contraseña del ANALISTA.
// Después de ejecutarla, cambia el texto de la contraseña por 'BORRADA' y guarda.
function PL_configurarClaveAnalista() {
  const CLAVE_NUEVA = 'BORRADA';
  if (!CLAVE_NUEVA || CLAVE_NUEVA === 'BORRADA') { Logger.log('⚠️ Escribe la contraseña en CLAVE_NUEVA antes de ejecutar.'); return; }
  if (String(CLAVE_NUEVA).length < 6) { Logger.log('⚠️ Usa una contraseña de al menos 6 caracteres.'); return; }
  const sal = Utilities.getUuid();
  const props = PropertiesService.getScriptProperties();
  props.setProperty('PL_CLAVE_ANA_SAL', sal);
  props.setProperty('PL_CLAVE_ANA_HASH', pl_hash_(CLAVE_NUEVA, sal));
  CacheService.getScriptCache().remove('pl_fallos_n');
  pl_registrar_('Dueño (editor)', 'S', 'Configuró la contraseña del analista', '', '');
  Logger.log('✅ Contraseña del analista guardada. Ahora cambia la línea CLAVE_NUEVA por \'BORRADA\' y guarda el archivo.');
}

// Ingreso con contraseña (administrador y analista). Bloquea 10 minutos tras 5 intentos fallidos.
function pl_loginContrasena_(clave, propHash, propSal, llaveFallos, rol, funcionConfig) {
  const cache = CacheService.getScriptCache();
  const fallos = +(cache.get(llaveFallos) || 0);
  if (fallos >= PL_MAX_INTENTOS) return { ok: false, msg: 'Demasiados intentos fallidos. Espera 10 minutos.' };
  if (pl_hayCuentas_(rol)) return { ok: false, msg: 'Ahora se ingresa con correo y contraseña. Escribe tu correo arriba.' };
  const props = PropertiesService.getScriptProperties();
  const hash = props.getProperty(propHash), sal = props.getProperty(propSal);
  if (!hash || !sal) return { ok: false, msg: 'La contraseña aún no está configurada (ejecuta ' + funcionConfig + ').' };
  if (pl_igual_(pl_hash_(String(clave == null ? '' : clave), sal), hash)) {
    cache.remove(llaveFallos);
    return { ok: true, rol: rol, idle: PL_MIN_IDLE, perm: pl_permisosDe_(rol, ''), token: pl_crearSesion_({ r: rol, legado: true }, PL_SESION_SEG) };
  }
  cache.put(llaveFallos, String(fallos + 1), PL_BLOQUEO_SEG);
  const q = PL_MAX_INTENTOS - fallos - 1;
  return { ok: false, msg: q > 0 ? 'Contraseña incorrecta. Intentos restantes: ' + q : 'Demasiados intentos fallidos. Espera 10 minutos.' };
}

function PL_loginAnalista(clave) {
  return pl_loginContrasena_(clave, 'PL_CLAVE_ANA_HASH', 'PL_CLAVE_ANA_SAL', 'pl_fallos_n', 'N', 'PL_configurarClaveAnalista');
}

// ---------- PREPARADORES ----------
function pl_leerPreparadores_() {
  const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PL_HOJA_PREPARADORES);
  if (!h || h.getLastRow() < 2) return [];
  const c = pl_columnas_(h, 1);
  if (!c['ID'] || !c['NOMBRE'] || !c['CÓDIGO']) return [];
  const v = h.getRange(2, 1, h.getLastRow() - 1, h.getLastColumn()).getValues();
  const t = (f, k) => c[k] ? String(f[c[k] - 1] == null ? '' : f[c[k] - 1]).trim() : '';
  const out = [];
  v.forEach((f, i) => {
    const nombre = t(f, 'NOMBRE'); if (!nombre) return;
    out.push({ fila: i + 2, id: t(f, 'ID').toUpperCase(), nombre: nombre, corto: t(f, 'NOMBRE CORTO') || nombre.split(/\s+/)[0],
      cod: pl_codigoNorm_(t(f, 'CÓDIGO')), codTxt: t(f, 'CÓDIGO'), activo: pl_norm_(t(f, 'ESTADO') || 'ACTIVO') === 'ACTIVO',
      hash: t(f, 'CLAVE HASH'), sal: t(f, 'SAL'), correo: pl_correoNorm_(t(f, 'CORREO')),
      verPlan: pl_norm_(t(f, 'VER PLAN')) !== 'NO', verPagos: pl_siNo_(t(f, 'VER PAGOS')) });   // por defecto: ve el plan, no ve pagos
  });
  return out;
}

function PL_loginPreparador(codigo, clave) {
  const cache = CacheService.getScriptCache();
  const fallos = +(cache.get('pl_fallos_p') || 0);
  if (fallos >= PL_MAX_INTENTOS_PREP) return { ok: false, msg: 'Demasiados intentos fallidos. Espera 10 minutos e inténtalo de nuevo.' };
  const fallar = (msg, pedirClave) => {
    cache.put('pl_fallos_p', String(fallos + 1), PL_BLOQUEO_SEG);
    return { ok: false, pedirClave: !!pedirClave, msg: msg || 'Código de preparador físico incorrecto o inactivo.' };
  };
  const cod = pl_codigoNorm_(codigo);
  if (cod.length < 6 || cod.length > 30) return fallar();
  let hit = null;
  pl_leerPreparadores_().forEach(p => { if (p.cod && p.activo && p.id && pl_igual_(p.cod, cod)) hit = p; });   // recorre todas
  if (!hit) return fallar();
  if (hit.hash && hit.sal) {
    const pin = String(clave == null ? '' : clave).replace(/\D/g, '');
    if (!pin) return { ok: false, pedirClave: true, msg: 'Escribe también tu clave.' };
    if (!pl_igual_(pl_hash_(pin, hit.sal), hit.hash)) return fallar('Código o clave incorrectos.', true);
  }
  cache.remove('pl_fallos_p');
  return { ok: true, rol: 'P', nombre: hit.nombre, idle: PL_MIN_IDLE,
    perm: pl_permisosDe_('P', hit.id), token: pl_crearSesion_({ r: 'P', id: hit.id }, PL_SESION_SEG) };
}

// ---------- el "portero": revisa sesión y rol en cada llamada de la página ----------
function pl_exigir_(token, roles) {
  const ses = pl_sesion_get_(token);
  if (!ses) throw new Error('SESION_EXPIRADA');
  if (roles.indexOf(ses.r) < 0) throw new Error('SIN_PERMISO');
  // El estado de cuentas y preparadores viene de la memoria del portero (PL_Rapidez.gs), que se olvida al cambiarlos.
  if (ses.r === 'P') {     // si el administrador lo inactivó, la sesión se cierra en la siguiente acción
    const p = pl_portero_().P[ses.id];
    if (!p || !p.a) { CacheService.getScriptCache().remove('pl_s_' + token); throw new Error('SESION_EXPIRADA'); }
    ses.nombre = p.n; ses.verPlan = p.vp; ses.verPagos = p.vg;
  }
  if ((ses.r === 'A' || ses.r === 'N') && !ses.legado) {   // cuenta con correo: si la desactivan o le cambian el rol, se cierra la sesión
    const a = pl_portero_().C[ses.id];
    if (!a || !a.a || a.r !== ses.r) { CacheService.getScriptCache().remove('pl_s_' + token); throw new Error('SESION_EXPIRADA'); }
    ses.n = a.n;
  }
  return ses;
}
