/**
 * POWER PEAK · PERFORMANCE LAB  (versión 4: administrador, analista, preparador y deportista)
 * Lee "BASE DE DATOS" (evaluaciones) y "PLANES" (planes y pagos, ver PL_Planes.gs).
 * "PLAN DEPORTIVO" queda solo como histórico: lo usan los diagnósticos y la migración (PL_Migracion.gs).
 * Si cambias el nombre de una pestaña o la fila de encabezados, edita estas líneas:
 */
const PL_NOMBRE_HOJA = 'BASE DE DATOS';
const PL_FILA_ENCABEZADOS = 4;       // fila de títulos en BASE DE DATOS
const PL_HOJA_PLAN = 'PLAN DEPORTIVO';

// ====== CONFIGURACIÓN QUE PUEDES CAMBIAR ======
const PL_WHATSAPP = '573127859293';       // Tu número con indicativo de país, SIN + ni espacios. Ej: 573001234567
const PL_HOJA_ACCESOS = 'ACCESOS';         // Pestaña con los códigos de los deportistas
const PL_REQUIERE_DOCUMENTO = false;       // Cuando llenes la columna DOCUMENTO, cámbialo a true para pedir código + documento
const PL_MIN_IDLE = 20;                    // Minutos de inactividad antes de cerrar la sesión (se aplica en la página)
const PL_FILA_PLAN = 2;              // fila de títulos en PLAN DEPORTIVO (ESTADO, NOMBRE, PLAN, SEM 1...)

function doGet() {
  const out = HtmlService.createHtmlOutputFromFile('PL_Index')
    .setTitle('Power Peak Project System · Performance Lab')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  const fav = pl_faviconUrl_();                         // ícono de la pestaña (PL_configurarFavicon, en PL_Favicon.gs)
  if (fav) { try { out.setFaviconUrl(fav); } catch (e) {} }
  return out;
}

// ---------- utilidades ----------
const pl_norm_ = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toUpperCase();
function pl_num_(v) {
  if (typeof v === 'number' && isFinite(v)) return Math.round(v * 1000) / 1000;
  if (typeof v === 'string' && /^-?\d+([.,]\d+)?$/.test(v.trim()))
    return Math.round(parseFloat(v.replace(',', '.')) * 1000) / 1000;
  return null;
}
const PL_SIGLAS_ = ['CD', 'FC', 'SC', 'AC', 'UD', 'CF'];
const PL_MINUS_ = ['DE', 'DEL', 'LA', 'LAS', 'EL', 'LOS', 'Y'];
function pl_titulo_(s) {
  if (s == null || String(s).trim() === '') return null;
  return String(s).trim().split(/\s+/).map((w, i) => {
    const u = w.toUpperCase();
    if (PL_SIGLAS_.indexOf(u) >= 0) return u;
    if (i > 0 && PL_MINUS_.indexOf(u) >= 0) return u.toLowerCase();
    return u.charAt(0) + u.slice(1).toLowerCase();
  }).join(' ').replace('Futbol', 'Fútbol');
}
function pl_foto_(v) {
  if (!v) return '';
  const t = String(v).trim();
  const m = t.match(/\/d\/([\w-]+)/) || t.match(/[?&]id=([\w-]+)/);
  return m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w600' : t;
}
const pl_tokens_ = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toUpperCase().replace(/[^A-Z ]/g, ' ').split(/\s+/).filter(Boolean);
// dos nombres son la misma persona si el más corto (mínimo 2 palabras) está completo dentro del otro
function pl_mismo_(a, b) {
  const m = Math.min(a.length, b.length);
  return m >= 2 && a.filter(t => b.indexOf(t) >= 0).length === m;
}
const pl_pad_ = (n, w) => String(n).length >= (w || 2) ? String(n) : ('000000' + n).slice(-(w || 2));

// ---------- BASE DE DATOS: evaluaciones ----------
// Lectura directa de la hoja. Úsala a través de pl_leerEvaluaciones_ (PL_Rapidez.gs), que guarda el resultado en memoria.
function pl_leerEvaluacionesHoja_(informe) {
  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PL_NOMBRE_HOJA);
  if (!hoja) throw new Error('No encuentro la pestaña "' + PL_NOMBRE_HOJA + '"');
  const filas = hoja.getDataRange().getValues();
  const hdr = filas[PL_FILA_ENCABEZADOS - 1];
  const col = {};
  hdr.forEach((h, i) => { const k = pl_norm_(h); if (k) (col[k] = col[k] || []).push(i); });
  const tz = Session.getScriptTimeZone();
  let r = null;
  const val = (k, occ) => { const i = (col[k] || [])[occ || 0]; return i == null ? null : r[i]; };
  const numero = k => pl_num_(val(k));
  const texto = k => { const v = val(k); return v == null || String(v).trim() === '' ? null : String(v).trim(); };
  const lista = (pref, n) => (col[pref + n] || []).concat(col[pref + n + ' 2'] || [], col[pref + n + '.1'] || []);
  const pares = bloque => {
    const out = [];
    for (let n = 1; n <= 6; n++) {
      const c = lista('C-', n)[bloque], v = lista('V-', n)[bloque];
      if (c == null || v == null) continue;
      const cc = pl_num_(r[c]), vv = pl_num_(r[v]);
      if (cc != null && vv != null) out.push([cc, vv]);
    }
    return out;
  };
  const atletas = {};
  for (let i = PL_FILA_ENCABEZADOS; i < filas.length; i++) {
    r = filas[i];
    const crudo = val('COLUMNA 1') != null ? val('COLUMNA 1') : r[0];
    let f = val('FECHA DE EVALUACIÓN');
    const tieneNombre = crudo && String(crudo).trim() !== '';
    if (!tieneNombre) { if (f) informe.saltadas.push('Fila ' + (i + 1) + ': tiene fecha pero no nombre'); continue; }
    const nombre = pl_titulo_(crudo), clave = pl_clave_(nombre);
    const a = atletas[clave] = atletas[clave] || { n: nombre, foto: '', ev: [], perfil: {}, plan: null };
    [['mod', 'MODALIDAD DEPORTIVA'], ['pos', 'POSICIÓN EN CAMPO'], ['eq', 'EQUIPO ACTUAL'], ['pf', 'PF ENCARGADO'], ['lat', 'LATERALIDAD'], ['sexo', 'SEXO']].forEach(([k, h]) => {
      const t = texto(h); if (t) a.perfil[k] = k === 'pf' || k === 'lat' || k === 'sexo' ? t : pl_titulo_(t);
    });
    const fo = texto('FOTO'); if (fo && !a.foto) a.foto = pl_foto_(fo);
    if (!f) { informe.saltadas.push('Fila ' + (i + 1) + ' (' + nombre + '): sin fecha de evaluación'); continue; }
    if (!(f instanceof Date)) f = new Date(f);
    if (isNaN(f.getTime())) { informe.saltadas.push('Fila ' + (i + 1) + ' (' + nombre + '): la fecha no se entiende (¿está escrita como texto?)'); continue; }
    const peso = numero('PESO'), talla = numero('TALLA');
    const sj = numero('SJ'), cmj = numero('CMJ'), abk = numero('ABK');
    const t5 = numero('5 METROS'), ok = cmj != null, res = val('RESULT.');
    a.ev.push({
      f: Utilities.formatDate(f, tz, 'yyyy-MM-dd'),
      edad: numero('EDAD'), peso: peso,
      imc: peso && talla ? Math.round(peso / (talla * talla) * 10) / 10 : null,
      sj: sj, cmj: cmj, abk: abk, sh: numero('SALTO HORIZONTAL "CM"'),
      izq: numero('IZQUIERDO'), der: numero('DERECHO'), cmji: numero('CMJ IZQ.'), cmjd: numero('CMJ DER.'),
      v5: t5 ? Math.round(5 / t5 * 100) / 100 : null,
      brazos: ok && abk ? Math.round((abk - cmj) / cmj * 1000) / 10 : null,
      cm: ok ? numero('% CONTRIBUCION COMPONENTE MUSCULAR') : null,
      cel: ok ? numero('% CONTRIBUCION COMPONENTE ELASTICO') : null,
      cco: ok ? numero('% CONTRIBUCION COMPONENTE COORDINATIVO') : null,
      res: typeof res === 'string' && res.trim() && res.charAt(0) !== '#' ? res.trim() : null,
      sq: pares(0), pb: pares(1), talla: talla,
      ic: ok ? numero('INDICE CONTRACTIL') : null, iee: ok ? numero('INDICE ELASTICO EXPLOSIVO') : null,
      ico: ok ? numero('INDICE COORDINATIVO') : null,
      mod: pl_titulo_(texto('MODALIDAD DEPORTIVA')), pos: pl_titulo_(texto('POSICIÓN EN CAMPO')),
      eq: pl_titulo_(texto('EQUIPO ACTUAL')), pf: texto('PF ENCARGADO'),
      lat: texto('LATERALIDAD'), sexo: texto('SEXO'),          // Fase 6
      t5: t5, t10: numero('10 METROS'), t15: numero('15 METROS'), t20: numero('20 METROS'), t30: numero('30 METROS')
    });
  }
  Object.keys(atletas).forEach(k => atletas[k].ev.sort((x, y) => x.f < y.f ? -1 : x.f > y.f ? 1 : 0));
  return atletas;
}

// ---------- PLAN DEPORTIVO: estado del plan ----------
function pl_sesion_(v, anio, semana, tz) {
  if (v === '' || v == null) return null;
  if (v instanceof Date) return { w: semana, f: Utilities.formatDate(v, tz, 'yyyy-MM-dd'), t: null };
  const t = String(v).trim(); if (!t) return null;
  const m = t.match(/(\d{1,2})\s*[\/\-]\s*(\d{1,2})/);
  let f = null;
  if (m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12) f = anio + '-' + pl_pad_(+m[2]) + '-' + pl_pad_(+m[1]);
  return { w: semana, f: f, t: t };           // t: lo que escribieron (X, L, 24/11 L...)
}
function pl_leerPlan_(informe) {
  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PL_HOJA_PLAN);
  if (!hoja) { informe.saltadas.push('No encuentro la pestaña "' + PL_HOJA_PLAN + '"'); return []; }
  const filas = hoja.getDataRange().getValues();
  const hdr = filas[PL_FILA_PLAN - 1].map(pl_norm_);
  const c = n => hdr.indexOf(n);
  const iEst = c('ESTADO'), iNom = c('NOMBRE'), iPlan = c('PLAN'), iVal = c('VALOR'), iPago = c('FECHA DE PAGO'), iVence = c('VENCE');
  const starts = []; hdr.forEach((h, i) => { if (h === 'SEM 1') starts.push(i); });
  const tz = Session.getScriptTimeZone();
  const anioActual = Utilities.formatDate(new Date(), tz, 'yyyy');
  const out = [];
  for (let i = PL_FILA_PLAN; i < filas.length; i++) {
    const r = filas[i];
    if (!r[iNom] || String(r[iNom]).trim() === '') continue;
    const txt = j => (j < 0 || r[j] == null || r[j] === '') ? null : (r[j] instanceof Date ? Utilities.formatDate(r[j], tz, 'yyyy-MM-dd') : String(r[j]).trim());
    const plan = txt(iPlan), nota = txt(iPago);
    const fm = plan && plan.match(/(\d)\s*sem/i), freq = fm ? +fm[1] : null;
    const tipo = plan ? (/^SEMI/i.test(plan) ? 'Semipersonalizado' : /^PERSO/i.test(plan) ? 'Personalizado' : plan) : null;
    const paquetes = [];
    starts.forEach((s, b) => {
      const fin = Math.min(b + 1 < starts.length ? starts[b + 1] : r.length, s + 12);
      let anio = anioActual;
      for (let j = s; j < fin; j++) if (r[j] instanceof Date) { anio = Utilities.formatDate(r[j], tz, 'yyyy'); break; }
      const ses = [];
      for (let j = s; j < fin; j++) { const x = pl_sesion_(r[j], anio, Math.floor((j - s) / 3) + 1, tz); if (x) ses.push(x); }
      paquetes.push({ n: b + 1, ses: ses, total: freq ? freq * 4 : null });
    });
    out.push({
      nombre: String(r[iNom]).trim(), estado: txt(iEst) ? txt(iEst).toUpperCase() : null, plan: plan, tipo: tipo, freq: freq,
      total: freq ? freq * 4 : null, valor: pl_num_(r[iVal]), nota: nota, vence: txt(iVence),
      pagoPend: !!(nota && /DEBE|FALTA|ABON/i.test(nota)),
      paquetes: paquetes.filter((p, k) => p.ses.length || k === 0)
    });
  }
  return out;
}


// =====================================================================
//  ACCESO (todo se valida aquí, en el servidor)
//  · Administrador: contraseña (solo se guarda su "hash", nunca el texto).
//  · Deportista: código personal de la pestaña ACCESOS. El servidor solo
//    entrega los datos del dueño del código, y ninguno si el plan no está activo.
// =====================================================================
const PL_MAX_INTENTOS = 5;        // intentos fallidos del administrador antes de bloquear
const PL_MAX_INTENTOS_DEP = 12;   // intentos fallidos de códigos (global) antes de bloquear
const PL_BLOQUEO_SEG = 600;       // bloqueo: 10 minutos
const PL_SESION_SEG = 21600;      // sesión del administrador: 6 horas (máximo de Google)
const PL_SESION_DEP_SEG = 7200;   // sesión del deportista: 2 horas

function pl_hash_(clave, sal) {
  const b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sal + '|' + clave, Utilities.Charset.UTF_8);
  return b.map(x => ('0' + (x & 0xff).toString(16)).slice(-2)).join('');
}
function pl_igual_(a, b) {        // comparación sin atajos
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// EJECÚTALA UNA VEZ para fijar o cambiar la contraseña del ADMINISTRADOR.
// Después de ejecutarla, cambia el texto de la contraseña por 'BORRADA' y guarda.
function PL_configurarClave() {
  const CLAVE_NUEVA = 'BORRADA';
  if (!CLAVE_NUEVA || CLAVE_NUEVA === 'BORRADA') { Logger.log('⚠️ Escribe la contraseña en CLAVE_NUEVA antes de ejecutar.'); return; }
  const sal = Utilities.getUuid();
  const props = PropertiesService.getScriptProperties();
  props.setProperty('PL_CLAVE_SAL', sal);
  props.setProperty('PL_CLAVE_HASH', pl_hash_(CLAVE_NUEVA, sal));
  CacheService.getScriptCache().remove('pl_fallos');
  Logger.log('✅ Contraseña guardada. Ahora cambia la línea CLAVE_NUEVA por \'BORRADA\' y guarda el archivo.');
}

function pl_crearSesion_(datos, seg) {
  const token = Utilities.getUuid() + Utilities.getUuid();
  CacheService.getScriptCache().put('pl_s_' + token, JSON.stringify(datos), seg);
  return token;
}
function pl_sesion_get_(token) {
  if (!token || typeof token !== 'string' || token.length < 40) return null;
  const v = CacheService.getScriptCache().get('pl_s_' + token);
  if (!v) return null;
  try { const s = JSON.parse(v); return s && s.r ? s : null; } catch (e) { return null; }
}

// --- Administrador ---
function PL_loginAdmin(clave) {
  return pl_loginContrasena_(clave, 'PL_CLAVE_HASH', 'PL_CLAVE_SAL', 'pl_fallos', 'A', 'PL_configurarClave');
}
function PL_login(clave) { return PL_loginAdmin(clave); }   // compatibilidad con la versión anterior

// --- Deportista ---
const pl_codigoNorm_ = s => String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, '');
const pl_docNorm_ = s => String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, '');

function PL_loginDeportista(codigo, documento, clave) {
  const cache = CacheService.getScriptCache();
  const fallos = +(cache.get('pl_fallos_d') || 0);
  if (fallos >= PL_MAX_INTENTOS_DEP) return { ok: false, msg: 'Demasiados intentos fallidos. Espera 10 minutos e inténtalo de nuevo.' };
  const cod = pl_codigoNorm_(codigo);
  const fallar = () => {
    cache.put('pl_fallos_d', String(fallos + 1), PL_BLOQUEO_SEG);
    return { ok: false, msg: 'Código incorrecto o desactivado. Revisa que esté bien escrito.' };
  };
  if (cod.length < 6 || cod.length > 30) return fallar();
  const filas = pl_leerAccesos_();
  let hit = null;
  filas.forEach(f => { if (f.cod && f.activo && pl_igual_(f.cod, cod)) hit = f; });   // recorre todas: sin atajos
  if (!hit) return fallar();
  // segundo dato (documento): preparado, se activa con PL_REQUIERE_DOCUMENTO
  if (PL_REQUIERE_DOCUMENTO && hit.doc) {
    const d = pl_docNorm_(documento);
    if (!d) return { ok: false, pedirDoc: true, msg: 'Escribe también tu número de documento.' };
    if (!pl_igual_(d, hit.doc)) return fallar();
  }
  // clave opcional (4 a 8 números): solo si el administrador le puso una
  if (hit.hash && hit.sal) {
    const pin = String(clave == null ? '' : clave).replace(/\D/g, '');
    if (!pin) return { ok: false, pedirClave: true, msg: 'Escribe también tu clave.' };
    if (!pl_igual_(pl_hash_(pin, hit.sal), hit.hash)) {
      cache.put('pl_fallos_d', String(fallos + 1), PL_BLOQUEO_SEG);
      return { ok: false, pedirClave: true, msg: 'Código o clave incorrectos.' };
    }
  }
  cache.remove('pl_fallos_d');
  return { ok: true, rol: 'D', idle: PL_MIN_IDLE, perm: pl_permisosDe_('D', hit.id), token: pl_crearSesion_({ r: 'D', k: hit.clave, id: hit.id }, PL_SESION_DEP_SEG) };
}

function PL_logout(token) { if (token && typeof token === 'string') CacheService.getScriptCache().remove('pl_s_' + token); }

// ---------- pestaña ACCESOS ----------
const PL_ENC_ACCESOS = ['NOMBRE', 'CÓDIGO', 'ESTADO DEL CÓDIGO', 'DOCUMENTO'];
const pl_clave_ = s => pl_tokens_(s).join(' ').toLowerCase();    // sin tildes, sin mayúsculas, sin espacios dobles

function pl_hojaAccesos_(crear) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let h = ss.getSheetByName(PL_HOJA_ACCESOS);
  if (!h && crear) {
    h = ss.insertSheet(PL_HOJA_ACCESOS);
    h.getRange(1, 1, 1, PL_ENC_ACCESOS.length).setValues([PL_ENC_ACCESOS]).setFontWeight('bold').setBackground('#0b0e14').setFontColor('#ffffff');
    h.setFrozenRows(1);
    h.setColumnWidth(1, 300); h.setColumnWidth(2, 150); h.setColumnWidth(3, 170); h.setColumnWidth(4, 160);
    h.getRange('D:D').setNumberFormat('@');     // el documento se guarda como texto
  }
  return h;
}
function pl_leerAccesos_() {
  const h = pl_hojaAccesos_(false); if (!h) return [];
  const v = h.getDataRange().getValues(); if (v.length < 2) return [];
  const hdr = v[0].map(pl_norm_);
  const iN = hdr.indexOf('NOMBRE'), iC = hdr.indexOf('CÓDIGO'), iE = hdr.indexOf('ESTADO DEL CÓDIGO'), iD = hdr.indexOf('DOCUMENTO');
  const iId = hdr.indexOf('ID DEPORTISTA'), iPh = hdr.indexOf('PREPARADOR HABITUAL'), iH = hdr.indexOf('CLAVE HASH'), iS = hdr.indexOf('SAL'), iF = hdr.indexOf('FOTO');
  const txt = (f, i) => i < 0 ? '' : String(f[i] == null ? '' : f[i]).trim();
  if (iN < 0 || iC < 0) return [];
  const out = [];
  for (let i = 1; i < v.length; i++) {
    const nombre = String(v[i][iN] || '').trim(); if (!nombre) continue;
    const est = iE < 0 ? 'ACTIVO' : pl_norm_(v[i][iE] || 'ACTIVO');
    out.push({ fila: i + 1, nombre: nombre, clave: pl_clave_(nombre), cod: pl_codigoNorm_(v[i][iC]), codTxt: String(v[i][iC] || '').trim(),
      activo: est === 'ACTIVO', doc: iD < 0 ? '' : pl_docNorm_(v[i][iD]),
      id: txt(v[i], iId).toUpperCase(), prepHab: txt(v[i], iPh).toUpperCase(), hash: txt(v[i], iH), sal: txt(v[i], iS), foto: txt(v[i], iF) });
  }
  return out;
}
function pl_aleatorio_() {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // sin letras que se confunden (I, L, O, 0, 1)
  const u = Utilities.getUuid().replace(/-/g, '');
  let s = ''; for (let i = 0; i < 4; i++) s += abc[parseInt(u.substr(i * 2, 2), 16) % abc.length];
  return s;
}

// Crea ACCESOS (si no existe) y asigna código SOLO a quienes aún no tienen. Nunca cambia uno existente.
function PL_generarCodigos() {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const informe = { saltadas: [], emparejados: [], sinPareja: [] };
    const atletas = pl_armar_(informe);
    const h = pl_hojaAccesos_(true);
    const v = h.getDataRange().getValues();
    const hdr = v[0].map(pl_norm_);
    const iN = hdr.indexOf('NOMBRE') + 1, iC = hdr.indexOf('CÓDIGO') + 1, iE = hdr.indexOf('ESTADO DEL CÓDIGO') + 1;
    if (!iN || !iC || !iE) { Logger.log('⚠️ La pestaña ACCESOS debe tener las columnas NOMBRE, CÓDIGO y ESTADO DEL CÓDIGO en la fila 1.'); return; }
    const porClave = {}; let maxNum = 0; const usados = {};
    for (let i = 1; i < v.length; i++) {
      const n = String(v[i][iN - 1] || '').trim(); if (!n) continue;
      porClave[pl_clave_(n)] = i + 1;
      const c = String(v[i][iC - 1] || '').trim().toUpperCase();
      const m = c.match(/^PP-(\d+)-([A-Z0-9]+)$/);
      if (m) { maxNum = Math.max(maxNum, +m[1]); usados[m[2]] = true; }
    }
    let nuevos = 0, completados = 0;
    atletas.forEach(a => {
      const k = pl_clave_(a.n);
      const fila = porClave[k];
      if (fila) {
        if (!String(h.getRange(fila, iC).getValue() || '').trim()) {     // fila existe pero sin código
          maxNum++; let r; do { r = pl_aleatorio_(); } while (usados[r]); usados[r] = true;
          h.getRange(fila, iC).setValue('PP-' + pl_pad_(maxNum, 3) + '-' + r);
          if (!String(h.getRange(fila, iE).getValue() || '').trim()) h.getRange(fila, iE).setValue('ACTIVO');
          completados++;
        }
        return;
      }
      maxNum++; let r; do { r = pl_aleatorio_(); } while (usados[r]); usados[r] = true;
      const nf = h.getLastRow() + 1;
      h.getRange(nf, 1, 1, 4).setValues([[a.n, 'PP-' + pl_pad_(maxNum, 3) + '-' + r, 'ACTIVO', '']]);
      porClave[k] = nf; nuevos++;
    });
    h.getRange('D:D').setNumberFormat('@');
    Logger.log('✅ Códigos nuevos: ' + nuevos + ' · códigos completados en filas vacías: ' + completados + ' · atletas en total: ' + atletas.length + '. Los códigos ya existentes NO se tocaron.');
  } finally { lock.releaseLock(); }
}

// Fila seleccionada en ACCESOS (haz clic en cualquier celda de la fila del deportista y ejecuta la función)
function pl_filaSeleccionada_() {
  const h = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  if (!h || h.getName() !== PL_HOJA_ACCESOS) { Logger.log('⚠️ Primero abre la pestaña ACCESOS y haz clic en una celda de la fila del atleta.'); return null; }
  const r = h.getActiveRange().getRow();
  if (r < 2) { Logger.log('⚠️ Selecciona una fila de atleta, no el encabezado.'); return null; }
  const v = h.getDataRange().getValues(), hdr = v[0].map(pl_norm_);
  return { h: h, r: r, iC: hdr.indexOf('CÓDIGO') + 1, iE: hdr.indexOf('ESTADO DEL CÓDIGO') + 1, nombre: String(h.getRange(r, 1).getValue() || '') };
}
// Genera un código NUEVO (mismo número, parte aleatoria distinta) para la fila seleccionada. El anterior deja de servir.
function PL_regenerarCodigoFila() {
  const s = pl_filaSeleccionada_(); if (!s || !s.nombre) return;
  const actual = String(s.h.getRange(s.r, s.iC).getValue() || '').toUpperCase();
  const m = actual.match(/^PP-(\d+)-/);
  let num = m ? +m[1] : 0;
  if (!num) { const v = s.h.getDataRange().getValues(); v.forEach((f, i) => { if (i) { const x = String(f[s.iC - 1] || '').match(/^PP-(\d+)-/i); if (x) num = Math.max(num, +x[1]); } }); num++; }
  const nuevo = 'PP-' + pl_pad_(num, 3) + '-' + pl_aleatorio_();
  s.h.getRange(s.r, s.iC).setValue(nuevo);
  s.h.getRange(s.r, s.iE).setValue('ACTIVO');
  CacheService.getScriptCache().remove('pl_fallos_d');
  Logger.log('✅ Nuevo código para ' + s.nombre + ': ' + nuevo + ' (el anterior ya no funciona).');
}
function PL_desactivarCodigoFila() {
  const s = pl_filaSeleccionada_(); if (!s || !s.nombre) return;
  s.h.getRange(s.r, s.iE).setValue('DESACTIVADO');
  Logger.log('⛔ Código de ' + s.nombre + ' desactivado. (Sus sesiones abiertas se cierran al terminar o al refrescar.)');
}
function PL_activarCodigoFila() {
  const s = pl_filaSeleccionada_(); if (!s || !s.nombre) return;
  s.h.getRange(s.r, s.iE).setValue('ACTIVO');
  Logger.log('✅ Código de ' + s.nombre + ' activado.');
}

// ---------- estado del plan según PLAN DEPORTIVO (histórico; solo lo usa PL_diagnostico) ----------
// ACTIVO = ESTADO "ACTIVO" y el paquete actual no está completo.
// INACTIVO = ESTADO distinto de ACTIVO, o paquete completo sin renovar (no hay un paquete nuevo con sesiones).
function pl_estadoPlan_(a) {
  const p = a && a.plan;
  if (!p) return { tipo: 'sinplan' };
  const pk = p.paquetes || [];
  const cp = pk.length ? pk[pk.length - 1] : { n: 1, ses: [], total: p.total };
  const tomadas = cp.ses.length, total = p.total || cp.total || null;
  const completo = !!(total && tomadas >= total);
  const activo = p.estado === 'ACTIVO' && !completo;
  return { tipo: activo ? 'activo' : 'inactivo', tomadas: tomadas, total: total, restantes: total ? Math.max(0, total - tomadas) : null,
    paquete: cp.n, completo: completo, estado: p.estado };
}
function pl_waUrl_(nombre, motivo) {
  const msg = motivo === 'sinplan'
    ? 'Hola, soy ' + nombre + '. Quiero consultar mi plan en Power Peak Performance System.'
    : 'Hola, soy ' + nombre + '. Quiero renovar mi plan en Power Peak Performance System.';
  return 'https://wa.me/' + String(PL_WHATSAPP).replace(/\D/g, '') + '?text=' + encodeURIComponent(msg);
}
// ---------- lo que recibe la página ----------
// Los planes se leen de la pestaña PLANES (Fase 2). PLAN DEPORTIVO queda solo como histórico.
// Administrador → todos, con pagos. Analista y preparador → todos, sin pagos.
// Deportista → solo lo suyo (todas sus evaluaciones, decisión de la Fase 6) y solo con plan activo.
function PL_getData(token) {
  const ses = pl_permiso_(pl_exigir_(token, ['A', 'N', 'P', 'D']), 'inf');
  let lista = pl_armarV4_({ saltadas: [] });
  if (ses.r !== 'D') {      // personal: se agrega el código de cada deportista para el buscador
    const cods = {}, acc = pl_leerAccesos_();
    acc.forEach(f => { if (f.codTxt) { cods[f.clave] = f.codTxt; if (f.id) cods['id:' + f.id] = f.codTxt; } });
    if (ses.r === 'P' && !pl_puede_(ses, 'infTodos')) {   // D3: solo sus atletas (preparador habitual o con sesiones con él)
      const suyos = {};
      acc.forEach(f => { if (f.id && f.prepHab === ses.id) suyos[f.id] = true; });
      pl_leerAgenda_().forEach(a => { if (a.pf === ses.id && a.dep) suyos[a.dep] = true; });
      lista = lista.filter(a => a.id && suyos[a.id]);
    }
    const fotos = pl_mapaFotosCache_(lista);    // la foto se pide aparte (PL_fotoVer); aquí solo si tiene
    return lista.map(a => Object.assign({}, a, { foto: !!(a.id && fotos[a.id]), cod: (a.id && cods['id:' + a.id]) || cods[pl_clave_(a.n)] || '', plan: pl_planPara_(a.plan, ses.r, ses) }));
  }
  const acc = pl_accesoDeSesion_(ses);
  if (!acc || !acc.activo) throw new Error('SESION_EXPIRADA');
  const a = lista.filter(x => x.id && x.id === acc.id)[0];
  if (!a || !a.plan || a.plan.depEstado !== 'activo') throw new Error('PLAN_INACTIVO');
  return [Object.assign({}, a, { foto: !!pl_mapaFotos_([a])[a.id], plan: pl_planPara_(a.plan, 'D') })];
}
// Pantalla de bienvenida del deportista (NO incluye datos de rendimiento ni montos de pago)
function PL_getResumen(token) {
  const ses = pl_exigir_(token, ['D']);
  const acc = pl_accesoDeSesion_(ses);
  if (!acc || !acc.activo) throw new Error('SESION_EXPIRADA');
  const lista = pl_armarV4_({ saltadas: [] });
  const a = lista.filter(x => x.id && x.id === acc.id)[0] || null;
  const nombre = a ? a.n : pl_titulo_(acc.nombre), foto = '', fotoData = pl_fotoData_(pl_mapaFotos_(a ? [a] : [])[acc.id]);
  const plan = a && a.plan, e = plan ? plan.depEstado : 'sinplan';
  if (e === 'sinplan') return { estado: 'sinplan', nombre: nombre, foto: foto, fotoData: fotoData, puedeFoto: pl_puede_(ses, 'foto'), wa: pl_waUrl_(nombre, 'sinplan') };
  if (e === 'pendiente') return { estado: 'pendiente', nombre: nombre, foto: foto, fotoData: fotoData, puedeFoto: pl_puede_(ses, 'foto'), wa: pl_waUrl_(nombre, 'sinplan'), vencido: plan.vencido || null };
  if (e !== 'activo') return { estado: 'inactivo', nombre: nombre, foto: foto, fotoData: fotoData, puedeFoto: pl_puede_(ses, 'foto'), wa: pl_waUrl_(nombre, 'renovar'), vencido: plan.vencido || null };
  return { estado: 'activo', nombre: nombre, foto: foto, fotoData: fotoData, puedeFoto: pl_puede_(ses, 'foto'), tipoPlan: plan.tipo, freq: plan.freq, inicio: plan.inicio, vence: plan.vence,
    dias: plan.dias, ext: plan.ext, tomadas: plan.tomadas, reservadas: plan.reservadas || 0, cnt: plan.cnt, total: plan.total, restantes: plan.restantes, porActivar: plan.porActivar,
    pagoPend: !!plan.pagoPend, hayEval: a.ev.length > 0, wa: pl_waUrl_(nombre, 'renovar') };
}

function pl_armar_(informe) {
  const atletas = pl_leerEvaluaciones_(informe);
  const claves = Object.keys(atletas);
  pl_leerPlan_(informe).forEach(p => {
    const tp = pl_tokens_(p.nombre);
    const cand = claves.filter(k => pl_mismo_(tp, pl_tokens_(atletas[k].n)));
    const plan = { estado: p.estado, plan: p.plan, tipo: p.tipo, freq: p.freq, total: p.total, valor: p.valor, nota: p.nota, vence: p.vence, pagoPend: p.pagoPend, paquetes: p.paquetes };
    if (cand.length === 1) { atletas[cand[0]].plan = plan; informe.emparejados.push(p.nombre + '  →  ' + atletas[cand[0]].n); }
    else if (cand.length > 1) { informe.sinPareja.push(p.nombre + ' (coincide con varios: ' + cand.map(k => atletas[k].n).join(', ') + ')'); }
    else {
      const n = pl_titulo_(p.nombre), k = 'plan:' + pl_clave_(n);
      if (atletas[k]) { informe.sinPareja.push(p.nombre + ' (nombre repetido en PLAN DEPORTIVO)'); return; }
      atletas[k] = { n: n, foto: '', ev: [], perfil: {}, plan: plan };
      informe.sinPareja.push(p.nombre + ' (solo está en PLAN DEPORTIVO)');
    }
  });
  return Object.keys(atletas).map(k => atletas[k]).sort((a, b) => a.n.localeCompare(b.n, 'es'));
}

// ---------- diagnósticos: ejecútalos para revisar qué lee de la hoja ----------
function PL_diagnostico() {
  const informe = { saltadas: [], emparejados: [], sinPareja: [] };
  const d = pl_armar_(informe);
  Logger.log('✅ Atletas en el informe: ' + d.length);
  d.forEach(a => { const e = pl_estadoPlan_(a); Logger.log('• ' + a.n + ' — ' + a.ev.length + ' evaluación(es) — plan: ' +
    (a.plan ? (a.plan.estado || '?') + ', ' + (a.plan.plan || 'sin plan') + ' → ' + e.tipo.toUpperCase() : 'no encontrado → SIN PLAN')); });
  Logger.log('— Filas de BASE DE DATOS que no se usaron (' + informe.saltadas.length + '):');
  informe.saltadas.forEach(s => Logger.log('   ' + s));
  Logger.log('— Nombres de PLAN DEPORTIVO unidos con BASE DE DATOS (revisa que sean correctos):');
  informe.emparejados.forEach(s => Logger.log('   ' + s));
  Logger.log('— Nombres de PLAN DEPORTIVO sin pareja (si es la misma persona, escribe el nombre igual en ambas pestañas):');
  informe.sinPareja.forEach(s => Logger.log('   ' + s));
}
function PL_diagnosticoAccesos() {
  const informe = { saltadas: [], emparejados: [], sinPareja: [] };
  const d = pl_armar_(informe);
  const acc = pl_leerAccesos_();
  Logger.log('— Atletas: ' + d.length + ' · filas en ACCESOS: ' + acc.length);
  const sin = d.filter(a => !acc.some(f => f.clave === pl_clave_(a.n) && f.cod));
  Logger.log('— Atletas SIN código (ejecuta PL_generarCodigos): ' + sin.length); sin.forEach(a => Logger.log('   ' + a.n));
  const rep = {}; acc.forEach(f => { (rep[f.clave] = rep[f.clave] || []).push(f); });
  const dup = Object.keys(rep).filter(k => rep[k].length > 1);
  Logger.log('— Nombres repetidos en ACCESOS (deja una sola fila por atleta): ' + dup.length); dup.forEach(k => Logger.log('   ' + rep[k].map(f => f.nombre + ' (fila ' + f.fila + ')').join(' | ')));
  const cods = {}; acc.forEach(f => { if (f.cod) (cods[f.cod] = cods[f.cod] || []).push(f.nombre); });
  const cd = Object.keys(cods).filter(k => cods[k].length > 1);
  Logger.log('— Códigos repetidos (no debería pasar): ' + cd.length); cd.forEach(k => Logger.log('   ' + k + ': ' + cods[k].join(', ')));
  const huer = acc.filter(f => !d.some(a => pl_clave_(a.n) === f.clave || pl_mismo_(pl_tokens_(f.nombre), pl_tokens_(a.n))));
  Logger.log('— Filas de ACCESOS cuyo nombre no coincide con ningún atleta (el código no podría abrir nada): ' + huer.length); huer.forEach(f => Logger.log('   ' + f.nombre + ' (fila ' + f.fila + ')'));
  const par = [];
  for (let i = 0; i < d.length; i++) for (let j = i + 1; j < d.length; j++)
    if (pl_mismo_(pl_tokens_(d[i].n), pl_tokens_(d[j].n))) par.push(d[i].n + '  ≈  ' + d[j].n);
  Logger.log('— Nombres que podrían ser la MISMA persona escrita distinto (revisa y unifica en la hoja): ' + par.length); par.forEach(s => Logger.log('   ' + s));
  Logger.log('— Nombres de PLAN DEPORTIVO que no coinciden con BASE DE DATOS: ' + informe.sinPareja.length); informe.sinPareja.forEach(s => Logger.log('   ' + s));
  const sinPlan = d.filter(a => !a.plan);
  Logger.log('— Atletas de BASE DE DATOS sin fila en PLAN DEPORTIVO (verán "no encontramos tu plan"): ' + sinPlan.length); sinPlan.forEach(a => Logger.log('   ' + a.n));
}