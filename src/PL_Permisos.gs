/**
 * POWER PEAK · v4 — Permisos editables por el administrador (Fase 7) y cupos por hora (D1).
 *
 * Pestaña PERMISOS (PERFIL · PERMISO · VALOR):
 *   PERFIL = ANALISTA / PREPARADOR FÍSICO / ATLETA  → vale para todo ese perfil
 *   PERFIL = un ID (ADM-002, PF-001, DEP-003)       → excepción para esa persona
 *   VALOR  = SÍ / NO. Si no hay fila, se usa el valor por defecto del catálogo.
 * El administrador siempre puede todo (no se puede quitar, para no dejar el sistema sin dueño).
 * Los permisos VER PLAN y VER PAGOS del preparador físico siguen en su ficha (pestaña PREPARADORES).
 *
 * Pestaña AJUSTES (CLAVE · VALOR): CUPOS POR HORA PERSO / CUPOS POR HORA SEMI.
 *
 * Cada función que llama la página revisa primero la sesión (pl_exigir_) y luego el permiso (pl_permiso_).
 */

const PL_HOJA_PERMISOS = 'PERMISOS';
const PL_HOJA_AJUSTES = 'AJUSTES';
const PL_PERFIL_TXT = { N: 'ANALISTA', P: 'PREPARADOR FÍSICO', D: 'ATLETA' };

// [clave, texto, valor por defecto]
const PL_PERMISOS = {
  N: [['inf', 'Ver el informe de rendimiento', true],
      ['eva', 'Registrar y editar evaluaciones', true],
      ['fil', 'Filtrar atletas y baremos', true],
      ['cat', 'Editar modalidades y posiciones', true],
      ['foto', 'Cambiar su foto de perfil', true]],
  P: [['inf', 'Ver el informe de rendimiento', true],
      ['infTodos', 'Ver el informe de TODOS los atletas (si no: solo los suyos)', true],
      ['eva', 'Registrar y editar evaluaciones', true],
      ['agenda', 'Ver su agenda y marcar asistencia', true],
      ['disp', 'Cambiar su disponibilidad', true],
      ['foto', 'Cambiar su foto de perfil', true]],
  D: [['inf', 'Ver su informe de rendimiento', true],
      ['rec', 'Ver Récords y consistencia en su informe', true],
      ['agendar', 'Agendar sesiones', true],
      ['cancelar', 'Cancelar sus sesiones', true],
      ['foto', 'Cambiar su foto de perfil', true]]
};
const PL_CUPOS_DEF = { PERSO: 3, SEMI: 3 };   // D1 (2 dic 2026): hasta 3 atletas por hora en personalizado y en semipersonalizado; lo cambia el administrador

// ---------- lectura (con caché de 5 minutos; se borra al guardar) ----------
function pl_leerPermisos_() {
  const cache = CacheService.getScriptCache(), c0 = cache.get('pl_permisos');
  if (c0) { try { return JSON.parse(c0); } catch (e) {} }
  const out = {};
  const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PL_HOJA_PERMISOS);
  if (h && h.getLastRow() >= 2) {
    const c = pl_columnas_(h, 1);
    if (c['PERFIL'] && c['PERMISO'] && c['VALOR']) {
      h.getRange(2, 1, h.getLastRow() - 1, h.getLastColumn()).getValues().forEach(f => {
        const per = pl_norm_(f[c['PERFIL'] - 1]), k = String(f[c['PERMISO'] - 1] || '').trim(), v = pl_norm_(f[c['VALOR'] - 1]);
        if (!per || !k || (v !== 'SÍ' && v !== 'SI' && v !== 'NO')) return;
        (out[per] = out[per] || {})[k] = v !== 'NO';
      });
    }
  }
  cache.put('pl_permisos', JSON.stringify(out), 300);
  return out;
}
// Permisos efectivos de un perfil (y, si se da, de una persona): { clave: true/false }
function pl_permisosDe_(rol, id) {
  const cat = PL_PERMISOS[rol]; if (!cat) return {};
  const T = pl_leerPermisos_(), r = T[PL_PERFIL_TXT[rol]] || {}, p = (id && T[String(id).toUpperCase()]) || {};
  const out = {};
  cat.forEach(([k, , def]) => { out[k] = k in p ? p[k] : k in r ? r[k] : def; });
  return out;
}
function pl_puede_(ses, k) {
  if (!ses || ses.r === 'A') return true;
  const m = pl_permisosDe_(ses.r, ses.id);
  return !(k in m) || m[k];
}
// Úsala justo después de pl_exigir_: corta la llamada si el perfil no tiene ese permiso.
function pl_permiso_(ses, k) {
  if (!pl_puede_(ses, k)) throw new Error('SIN_PERMISO');
  return ses;
}

// ---------- lo que pide la página ----------
function PL_misPermisos(token) {
  const ses = pl_exigir_(token, ['A', 'N', 'P', 'D']);
  if (ses.r === 'A') return { rol: 'A', p: {} };
  return { rol: ses.r, p: pl_permisosDe_(ses.r, ses.id) };
}

// Pantalla "Permisos" del administrador
function PL_permisosLeer(token) {
  pl_exigir_(token, ['A']);
  const T = pl_leerPermisos_(), roles = {}, excep = {};
  Object.keys(PL_PERMISOS).forEach(r => { roles[r] = pl_permisosDe_(r, null); });
  const personas = { N: [], P: [], D: [] };
  pl_leerCuentas_().filter(a => a.rol === 'N').forEach(a => personas.N.push({ id: a.id, n: a.nombre || a.correo, activo: a.activo }));
  pl_leerPreparadores_().filter(p => p.id).forEach(p => personas.P.push({ id: p.id, n: p.nombre, activo: p.activo }));
  pl_leerAccesos_().filter(a => a.id).forEach(a => personas.D.push({ id: a.id, n: pl_titulo_(a.nombre) || a.nombre, activo: a.activo }));
  Object.keys(personas).forEach(r => personas[r].sort((a, b) => a.n.localeCompare(b.n, 'es')).forEach(x => {
    const e = T[x.id]; if (e && Object.keys(e).length) excep[x.id] = e;
  }));
  const cat = {}; Object.keys(PL_PERMISOS).forEach(r => { cat[r] = PL_PERMISOS[r].map(([k, t, d]) => ({ k: k, t: t, d: d })); });
  return { ok: true, cat: cat, roles: roles, personas: personas, excep: excep };
}

// perfil = 'N' | 'P' | 'D' (todo el perfil)  ó  { rol: 'P', id: 'PF-001' } (una persona)
// valores = { clave: true | false | null }   (null = quitar la excepción y usar lo del perfil)
function PL_permisosGuardar(token, perfil, valores) {
  const ses = pl_exigir_(token, ['A']);
  let rol, clave, nombre;
  if (typeof perfil === 'string') { rol = perfil; clave = PL_PERFIL_TXT[rol]; nombre = 'todo el perfil ' + (PL_NOMBRES_ROL[rol] || rol); }
  else if (perfil && typeof perfil === 'object') {
    rol = String(perfil.rol || ''); clave = String(perfil.id || '').trim().toUpperCase();
    const L = (PL_permisosLeer(token).personas[rol] || []).filter(x => x.id === clave)[0];
    if (!L) return { ok: false, msg: 'No encontré esa persona. Recarga la página.' };
    nombre = L.n;
  }
  const cat = PL_PERMISOS[rol];
  if (!cat || !clave) return { ok: false, msg: 'Perfil no válido.' };
  if (!valores || typeof valores !== 'object') return { ok: false, msg: 'No llegaron los permisos.' };
  const lock = pl_lock_(); if (!lock) return { ok: false, msg: PL_MSG_OCUPADO };
  try {
    const h = pl_hojaV4_(PL_HOJA_PERMISOS), c = pl_columnas_(h, 1);
    const filas = pl_filasHoja_(h), cambios = [], efect = typeof perfil === 'string' ? pl_permisosDe_(rol, null) : null;
    cat.forEach(([k, t]) => {
      if (!(k in valores)) return;
      const v = valores[k] === true ? 'SÍ' : valores[k] === false ? 'NO' : '';
      if (typeof perfil === 'string' && v === '') return;                 // el perfil siempre tiene valor
      const i = filas.findIndex(f => pl_norm_(f[c['PERFIL'] - 1]) === clave && String(f[c['PERMISO'] - 1]).trim() === k);
      const antes = i >= 0 ? pl_norm_(filas[i][c['VALOR'] - 1]) : '';
      if ((antes === 'SI' ? 'SÍ' : antes) === v) return;
      if (i < 0 && efect && (v === 'SÍ') === efect[k]) return;     // ya era así (valor por defecto): no hace falta escribirlo
      if (i >= 0) h.getRange(i + 2, c['VALOR']).setValue(v);
      else if (v) { pl_escribirFila_(h, h.getLastRow() + 1, { 'PERFIL': clave, 'PERMISO': k, 'VALOR': v }); filas.push(['']); }
      cambios.push(t + ': ' + (v || 'según el perfil'));
    });
    CacheService.getScriptCache().remove('pl_permisos');
    if (!cambios.length) return { ok: true, msg: 'No había cambios.' };
    pl_registrar_(ses.n || 'Administrador', 'A', 'Cambió permisos de ' + nombre + ': ' + cambios.join(' · '),
      rol === 'D' && typeof perfil === 'object' ? nombre : '', '');
    return { ok: true, msg: 'Permisos guardados (' + cambios.length + (cambios.length === 1 ? ' cambio' : ' cambios') + '). Se aplican en la siguiente acción de cada persona.' };
  } finally { lock.releaseLock(); }
}

// ---------- AJUSTES: cupos por hora (D1) ----------
function pl_leerAjustes_() {
  const out = {};
  const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PL_HOJA_AJUSTES);
  if (!h || h.getLastRow() < 2) return out;
  const c = pl_columnas_(h, 1); if (!c['CLAVE'] || !c['VALOR']) return out;
  h.getRange(2, 1, h.getLastRow() - 1, h.getLastColumn()).getValues().forEach(f => {
    const k = pl_norm_(f[c['CLAVE'] - 1]); if (k) out[k] = f[c['VALOR'] - 1];
  });
  return out;
}
function pl_cupos_() {
  const a = pl_leerAjustes_(), out = {};
  ['PERSO', 'SEMI'].forEach(t => { const n = Math.round(+a['CUPOS POR HORA ' + t]); out[t] = n >= 1 && n <= 10 ? n : PL_CUPOS_DEF[t]; });
  return out;
}
// ¿Cabe un atleta con plan de tipo `tipo` en una hora donde ya hay sesiones de planes con tipos `tipos`?
// El cupo de la hora es el MENOR de los tipos presentes: un personalizado no se mezcla con un grupo lleno.
function pl_cabe_(tipo, tipos, cupos) {
  const k = [tipo].concat(tipos).map(t => cupos[t] || 1);
  return tipos.length < Math.min.apply(null, k);
}
function PL_cuposGuardar(token, v) {
  const ses = pl_exigir_(token, ['A']);
  const n = {}; for (const t of ['PERSO', 'SEMI']) {
    const x = Math.round(+(v && v[t]));
    if (!(x >= 1 && x <= 10)) return { ok: false, msg: 'Los cupos por hora deben ser un número de 1 a 10.' };
    n[t] = x;
  }
  const lock = pl_lock_(); if (!lock) return { ok: false, msg: PL_MSG_OCUPADO };
  try {
    const h = pl_hojaV4_(PL_HOJA_AJUSTES), c = pl_columnas_(h, 1), filas = pl_filasHoja_(h), antes = pl_cupos_();
    ['PERSO', 'SEMI'].forEach(t => {
      const k = 'CUPOS POR HORA ' + t, i = filas.findIndex(f => pl_norm_(f[c['CLAVE'] - 1]) === k);
      if (i >= 0) h.getRange(i + 2, c['VALOR']).setValue(n[t]);
      else { pl_escribirFila_(h, h.getLastRow() + 1, { 'CLAVE': k, 'VALOR': n[t] }); filas.push(['']); }
    });
    if (antes.PERSO !== n.PERSO || antes.SEMI !== n.SEMI)
      pl_registrar_(ses.n || 'Administrador', 'A', 'Cambió los cupos por hora: Personalizado ' + antes.PERSO + ' → ' + n.PERSO +
        ' · Semipersonalizado ' + antes.SEMI + ' → ' + n.SEMI, '', '');
    return { ok: true, msg: 'Cupos guardados: Personalizado ' + n.PERSO + ' · Semipersonalizado ' + n.SEMI + ' atletas por hora con cada preparador físico.', cupos: n };
  } finally { lock.releaseLock(); }
}
