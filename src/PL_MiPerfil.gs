/**
 * POWER PEAK · v4 — "Mi perfil" (Fase 7): cada persona ve y edita SU perfil, sin importar el rol.
 *
 *  Todos:                 foto de perfil (PL_fotoGuardar, en PL_Fotos.gs; permiso "foto").
 *  Administrador/analista: nombre y contraseña (el correo lo cambia un administrador en Perfiles y accesos,
 *                          porque es con lo que ingresa).
 *  Preparador físico:      nombre, nombre corto, correo (para el calendario) y su clave opcional de 4–8 números.
 *  Atleta:                 su clave opcional de 4–8 números. El nombre NO lo cambia él: une sus evaluaciones
 *                          en BASE DE DATOS (lo cambia el administrador).
 * Para cambiar contraseña o clave hay que escribir la actual (si tiene). 5 intentos fallidos → 10 minutos de espera.
 */

function pl_miCuenta_(ses) {
  if (ses.r === 'D') return { tipo: 'D', x: pl_deportistaDeSesion_(ses) };
  if (ses.r === 'P') { const x = pl_leerPreparadores_().filter(p => p.id === ses.id)[0]; return x ? { tipo: 'P', x: x } : null; }
  const x = ses.id && pl_leerCuentas_().filter(c => c.id === String(ses.id).toUpperCase())[0];
  return x ? { tipo: 'C', x: x } : null;
}

function PL_miPerfil(token) {
  const ses = pl_exigir_(token, ['A', 'N', 'P', 'D']);
  const m = pl_miCuenta_(ses), out = { ok: true, rol: ses.r, rolTxt: PL_NOMBRES_ROL[ses.r] || ses.r };
  if (!m) return Object.assign(out, { legado: true, nombre: ses.n || out.rolTxt, puedeFoto: false, fotoData: '' });
  const x = m.x, d = pl_fotoDestino_(ses);
  out.puedeFoto = pl_puede_(ses, 'foto');
  out.fotoData = d ? pl_fotoData_(pl_fotoIdDe_(d.link)) : '';
  if (m.tipo === 'C') Object.assign(out, { nombre: x.nombre, correo: x.correo, id: x.id });
  else if (m.tipo === 'P') Object.assign(out, { nombre: x.nombre, corto: x.corto, correo: x.correo, codigo: x.codTxt, id: x.id, tieneClave: !!(x.hash && x.sal) });
  else {
    const pf = x.prepHab && pl_leerPreparadores_().filter(p => p.id === x.prepHab)[0];
    Object.assign(out, { nombre: pl_titulo_(x.nombre) || x.nombre, codigo: x.codTxt, id: x.id, tieneClave: !!(x.hash && x.sal), prepHab: pf ? pf.nombre : '' });
  }
  return out;
}

// f = { nombre, corto, correo }  (lo que no aplica a su rol se ignora)
function PL_miPerfilGuardar(token, f) {
  const ses = pl_exigir_(token, ['A', 'N', 'P', 'D']);
  f = f || {};
  if (ses.r === 'D') return { ok: false, msg: 'Tu nombre lo cambia el administrador (une tus evaluaciones). Escríbenos si hay un error.' };
  const lock = pl_lock_(); if (!lock) return { ok: false, msg: PL_MSG_OCUPADO };
  try {
    const m = pl_miCuenta_(ses);
    if (!m) return { ok: false, msg: 'Para editar tu perfil necesitas ingresar con tu cuenta (correo y contraseña).' };
    const x = m.x, val = {}, cambios = [];
    const nombre = pl_nombreLimpio_(f.nombre);
    if (nombre.length < 3) return { ok: false, msg: 'Escribe tu nombre (al menos 3 letras).' };
    if (nombre !== x.nombre) { val['NOMBRE'] = nombre; cambios.push('nombre: ' + x.nombre + ' → ' + nombre); }
    let correoNuevo = null;
    if (m.tipo === 'P') {
      const corto = pl_nombreLimpio_(f.corto).slice(0, 20) || nombre.split(' ')[0];
      if (corto !== x.corto) { val['NOMBRE CORTO'] = corto; cambios.push('nombre corto: ' + corto); }
      const txt = String(f.correo == null ? '' : f.correo).trim(), c = pl_correoNorm_(txt);
      if (txt && !c) return { ok: false, msg: 'Ese correo no es válido. Revisa que esté bien escrito.' };
      if (c !== x.correo) { val['CORREO'] = c; correoNuevo = c; cambios.push(c ? 'correo para el calendario' : 'quitó su correo del calendario'); }
    }
    if (!cambios.length) return { ok: false, msg: 'No cambiaste nada.' };
    pl_escribirFila_(m.tipo === 'P' ? pl_hojaPerfil_('P') : pl_hojaAdmins_(), x.fila, val);
    let extra = '';
    if (correoNuevo !== null) { const n = pl_calCambioCorreo_(x.id); if (n) extra = ' (' + n + ' evento(s) futuros del calendario actualizados)'; }
    pl_registrar_(nombre, ses.r, 'Editó su perfil: ' + cambios.join(' · ') + extra, '', '');
    return { ok: true, msg: 'Perfil guardado.' + (val['NOMBRE'] ? ' Tu nombre nuevo se ve completo la próxima vez que ingreses.' : '') };
  } finally { lock.releaseLock(); }
}

// Cambiar la contraseña (administrador/analista) o la clave de números (preparador físico/atleta).
// nueva = '' (solo preparador físico/atleta) → quita la clave y vuelve a entrar solo con el código.
function PL_miClave(token, actual, nueva) {
  const ses = pl_exigir_(token, ['A', 'N', 'P', 'D']);
  const m = pl_miCuenta_(ses);
  if (!m) return { ok: false, msg: 'Para cambiar tu contraseña necesitas ingresar con tu cuenta (correo y contraseña).' };
  const x = m.x, cache = CacheService.getScriptCache(), kf = 'pl_mc_' + x.id, fallos = +(cache.get(kf) || 0);
  if (fallos >= PL_MAX_INTENTOS) return { ok: false, msg: 'Demasiados intentos fallidos. Espera 10 minutos.' };
  nueva = String(nueva == null ? '' : nueva); actual = String(actual == null ? '' : actual);
  if (m.tipo === 'C') { const e = pl_validarClaveNueva_(nueva); if (e) return { ok: false, msg: e }; }
  else if (nueva && !/^\d{4,8}$/.test(nueva)) return { ok: false, msg: 'La clave debe tener de 4 a 8 números.' };
  else if (!nueva && !(x.hash && x.sal)) return { ok: false, msg: 'No tienes clave: escribe una de 4 a 8 números para ponerla.' };
  if (x.hash && x.sal && !pl_igual_(pl_hash_(actual, x.sal), x.hash)) {
    cache.put(kf, String(fallos + 1), PL_BLOQUEO_SEG);
    return { ok: false, msg: (m.tipo === 'C' ? 'La contraseña actual' : 'La clave actual') + ' no es correcta.' };
  }
  const lock = pl_lock_(); if (!lock) return { ok: false, msg: PL_MSG_OCUPADO };
  try {
    const h = m.tipo === 'C' ? pl_hojaAdmins_() : pl_hojaPerfil_(m.tipo), val = {};
    if (nueva) { const sal = Utilities.getUuid(); val['SAL'] = sal; val['CLAVE HASH'] = pl_hash_(nueva, sal); }
    else { val['SAL'] = ''; val['CLAVE HASH'] = ''; }
    pl_escribirFila_(h, x.fila, val);
    cache.remove(kf);
    const nombre = m.tipo === 'D' ? (pl_titulo_(x.nombre) || x.nombre) : x.nombre;
    const que = m.tipo === 'C' ? 'Cambió su contraseña' : !nueva ? 'Quitó su clave' : x.hash ? 'Cambió su clave' : 'Puso clave';
    pl_registrar_(nombre, ses.r, que + ' (desde Mi perfil)', m.tipo === 'D' ? nombre : '', '');
    return { ok: true, tieneClave: !!nueva,
      msg: m.tipo === 'C' ? 'Contraseña cambiada. Úsala la próxima vez que ingreses.' : nueva ? 'Clave guardada. Desde ahora ingresas con tu código y esta clave.' : 'Clave quitada. Ingresas solo con tu código.' };
  } finally { lock.releaseLock(); }
}
