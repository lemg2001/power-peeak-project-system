/**
 * POWER PEAK · v4 — Rapidez: memoria (caché) para no leer las hojas grandes en cada clic.
 *
 *  - BASE DE DATOS ya leída se guarda 10 minutos. Se olvida al instante cuando la app guarda una evaluación
 *    (pl_evEscribir_) o cuando alguien edita a mano esa pestaña (onEdit, más abajo).
 *  - El "portero" (pl_exigir_) recuerda 2 minutos qué cuentas y preparadores están activos.
 *    Se olvida al instante cuando la app escribe en una de esas filas (pl_escribirFila_) o al editarlas a mano.
 *
 * Cada memoria lleva una "versión": olvidar = cambiar la versión. Así, si una lectura vieja termina después
 * de un cambio, su resultado no se usa.
 */

const PL_CACHE_TROZO = 90000;     // CacheService guarda hasta 100 KB por clave: lo grande se parte en trozos

function pl_cacheVersion_(k) {
  const c = CacheService.getScriptCache();
  let v = c.get(k + '#ver');
  if (!v) { v = Utilities.getUuid(); c.put(k + '#ver', v, 21600); }
  return v;
}
function pl_cacheOlvidar_(k) {
  try { CacheService.getScriptCache().put(k + '#ver', Utilities.getUuid(), 21600); } catch (e) {}
}
// Guarda un objeto (comprimido y en trozos). Si algo falla, simplemente no se guarda.
function pl_cachePoner_(k, ver, obj, seg) {
  try {
    const z = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(obj), 'application/json')).getBytes());
    const n = Math.ceil(z.length / PL_CACHE_TROZO), todo = {};
    if (n > 80) return;                                   // demasiado grande: mejor leer la hoja
    for (let i = 0; i < n; i++) todo[k + '#' + i] = z.slice(i * PL_CACHE_TROZO, (i + 1) * PL_CACHE_TROZO);
    todo[k + '#n'] = ver + '|' + n;
    CacheService.getScriptCache().putAll(todo, seg);
  } catch (e) {}
}
function pl_cacheSacar_(k, ver) {
  try {
    const c = CacheService.getScriptCache(), cab = c.get(k + '#n');
    if (!cab) return null;
    const p = cab.split('|');
    if (p[0] !== ver) return null;
    const n = +p[1], claves = [];
    for (let i = 0; i < n; i++) claves.push(k + '#' + i);
    const m = c.getAll(claves);
    let z = '';
    for (let i = 0; i < n; i++) { if (!m[claves[i]]) return null; z += m[claves[i]]; }
    return JSON.parse(Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(z), 'application/x-gzip')).getDataAsString());
  } catch (e) { return null; }
}
// Lee de la memoria; si no está (o cambió la versión), ejecuta leer() y lo guarda.
function pl_conMemoria_(k, seg, leer) {
  let ver = '';
  try { ver = pl_cacheVersion_(k); } catch (e) { return leer(); }
  const hit = pl_cacheSacar_(k, ver);
  if (hit) return hit;
  const v = leer();
  pl_cachePoner_(k, ver, v, seg);
  return v;
}

// ---------- BASE DE DATOS ----------
let PL_EV_MEMO_ = null;           // dentro de una misma ejecución: texto JSON (cada uso recibe su propia copia)
function pl_leerEvaluaciones_(informe) {
  if (!PL_EV_MEMO_) {
    const c = pl_conMemoria_('pl_bd', 600, () => { const inf = { saltadas: [] }; return { a: pl_leerEvaluacionesHoja_(inf), s: inf.saltadas }; });
    PL_EV_MEMO_ = JSON.stringify(c);
  }
  const c = JSON.parse(PL_EV_MEMO_);
  if (informe && informe.saltadas) c.s.forEach(x => informe.saltadas.push(x));
  return c.a;
}
function pl_olvidarBase_() {
  PL_EV_MEMO_ = null;
  pl_cacheOlvidar_('pl_bd');
  try { CacheService.getScriptCache().removeAll(['pl_perfAg', 'pl_mapaFotos']); } catch (e) {}
}

// ---------- portero: estado de cuentas y preparadores ----------
let PL_PORTERO_MEMO_ = null;
function pl_portero_() {
  if (PL_PORTERO_MEMO_) return PL_PORTERO_MEMO_;
  PL_PORTERO_MEMO_ = pl_conMemoria_('pl_portero', 120, () => {
    const o = { P: {}, C: {} };
    pl_leerPreparadores_().forEach(p => { if (p.id) o.P[p.id] = { a: p.activo, n: p.nombre, vp: p.verPlan, vg: p.verPagos }; });
    pl_leerCuentas_().forEach(x => { if (x.id) o.C[x.id] = { a: x.activo, r: x.rol, n: x.nombre }; });
    return o;
  });
  return PL_PORTERO_MEMO_;
}
function pl_olvidarPortero_() { PL_PORTERO_MEMO_ = null; pl_cacheOlvidar_('pl_portero'); }

// Ediciones a mano en el Sheet: se olvida lo que corresponda (activador simple, no pide permisos).
function onEdit(e) {
  try {
    const n = e && e.range && e.range.getSheet().getName();
    if (n === PL_NOMBRE_HOJA) pl_olvidarBase_();
    else if (n === PL_HOJA_PREPARADORES || n === PL_HOJA_ADMINS) pl_olvidarPortero_();
    else if (n === PL_HOJA_PERMISOS) CacheService.getScriptCache().remove('pl_permisos');
  } catch (err) {}
}
