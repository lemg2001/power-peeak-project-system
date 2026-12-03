/**
 * POWER PEAK · v4 — Evaluaciones por secciones y catálogo de modalidades (Fase 5).
 *
 * Evaluaciones (administrador, analista y preparador):
 *  - Cada evaluación es UNA FILA de BASE DE DATOS (encabezados en la fila 4). Se escribe por nombre de encabezado.
 *  - Evaluación nueva = fila nueva debajo de la última fila con nombre. Las columnas con fórmula
 *    (índices, % de contribución, RESULT., …) se llenan copiando la fórmula de la fila anterior.
 *  - Editar: solo cambian las secciones marcadas; las demás columnas quedan como estaban.
 *  - Encoder: bloques C-1…C-6 / V-1…V-6 (bloque 1 = sentadilla, bloque 2 = press banco).
 *  - Columnas nuevas de la v4 (las agrega PL_prepararHojasV4): ver PL_ENC_BD_V4.
 *  - Las filas viejas sin ID reciben uno cuando alguien las edita.
 *
 * Catálogo (pestaña CATÁLOGO: MODALIDAD · POSICIÓN): solo el ANALISTA crea y quita.
 *  Una fila con MODALIDAD y POSICIÓN vacía = la modalidad; una fila con las dos = una posición.
 *  El formulario solo deja elegir de esta lista (una evaluación vieja conserva su valor).
 */

const PL_ENC_BD_V4 = ['ID EVALUACIÓN', 'FECHA FIN EVALUACIÓN', 'NOTAS EVALUACIÓN', 'LATERALIDAD',
  '10 METROS', '15 METROS', '20 METROS', '30 METROS', 'REGISTRADO POR', 'EDITADO POR', 'SEXO'];
const PL_HOJA_CATALOGO = 'CATÁLOGO';
const PL_EV_DIAS_AVISO = 5, PL_EV_DIAS_MAX = 14;     // días entre inicio y fin: más de 5 pide confirmar; más de 14 no se permite
const PL_EV_MAX_CARGAS = 6;
const PL_LATERALIDAD = ['Diestro', 'Zurdo', 'Ambidiestro'];
const PL_SEXOS = ['Masculino', 'Femenino'];          // D5 (Fase 6): para separar los baremos por sexo
const PL_MSG_OCUPADO_EV = 'Hay muchas personas guardando datos en este momento. Intenta de nuevo en unos segundos.';

// Secciones del formulario: [clave, nombre, [[campo, ENCABEZADO, mínimo, máximo, etiqueta], …]]
const PL_EV_SEC = [
  ['ant', 'Antropometría', [['edad', 'EDAD', 5, 80, 'Edad (años)'], ['peso', 'PESO', 15, 200, 'Peso (kg)'], ['talla', 'TALLA', 1, 2.3, 'Talla (m)']]],
  ['sal', 'Saltabilidad', [['sj', 'SJ', 3, 100, 'SJ (cm)'], ['cmj', 'CMJ', 3, 100, 'CMJ (cm)'], ['abk', 'ABK', 3, 110, 'ABK (cm)'],
    ['sh', 'SALTO HORIZONTAL "CM"', 30, 400, 'Salto horizontal (cm)'], ['cmji', 'CMJ IZQ.', 1, 70, 'CMJ unipodal izq. (cm)'], ['cmjd', 'CMJ DER.', 1, 70, 'CMJ unipodal der. (cm)']]],
  ['fza', 'Fuerza prensil', [['izq', 'IZQUIERDO', 2, 100, 'Prensil izquierda (kg)'], ['der', 'DERECHO', 2, 100, 'Prensil derecha (kg)']]],
  ['enc', 'Fuerza–velocidad (encoder)', []],
  ['vel', 'Velocidad y aceleración', [['t5', '5 METROS', 0.6, 3, '5 m (s)'], ['t10', '10 METROS', 1.2, 4, '10 m (s)'], ['t15', '15 METROS', 1.8, 5, '15 m (s)'],
    ['t20', '20 METROS', 2.3, 6, '20 m (s)'], ['t30', '30 METROS', 3.2, 8, '30 m (s)']]],
  ['per', 'Perfil deportivo', []]
];
const PL_EV_EJ = [['sq', 'Sentadilla'], ['pb', 'Press banco plano']];      // bloque 1 y bloque 2 del encoder
const PL_EV_PER = { mod: 'MODALIDAD DEPORTIVA', pos: 'POSICIÓN EN CAMPO', lat: 'LATERALIDAD', sexo: 'SEXO', club: 'EQUIPO ACTUAL', pf: 'PF ENCARGADO' };

function pl_quienEv_(ses) { return ses.r === 'P' ? (ses.nombre || 'Preparador físico') : (ses.n || (ses.r === 'N' ? 'Analista' : 'Administrador')); }
// '' → null · '1,75' / '1.75' → 1.75 · cualquier otra cosa → NaN
function pl_evNum_(v) {
  if (typeof v === 'number') return isFinite(v) ? v : NaN;
  const s = String(v == null ? '' : v).trim().replace(',', '.');
  if (s === '') return null;
  return /^\d+(\.\d+)?$/.test(s) ? +s : NaN;
}
const pl_evFmt_ = v => v == null || v === '' ? '—' : String(v).replace('.', ',');
// Fecha 'aaaa-mm-dd' → Date a mediodía de Bogotá (así ninguna zona horaria la cambia de día)
function pl_evFecha_(iso) { const p = iso.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2], 17, 0)); }

// ---------- BASE DE DATOS: lectura cruda ----------
// { h, filas, mapa: { 'ENCABEZADO': [columnas 1, 2, …] }, cNom, ... }
function pl_evHoja_(asegurar) {
  const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PL_NOMBRE_HOJA);
  if (!h) throw new Error('No encuentro la pestaña "' + PL_NOMBRE_HOJA + '".');
  if (asegurar) pl_asegurarColumnas_(h, PL_ENC_BD_V4, PL_FILA_ENCABEZADOS);
  const filas = h.getDataRange().getValues();
  const hdr = filas[PL_FILA_ENCABEZADOS - 1] || [];
  const mapa = {};
  hdr.forEach((t, i) => { const k = pl_norm_(t); if (k) (mapa[k] = mapa[k] || []).push(i + 1); });
  const uno = k => (mapa[k] || [])[0] || 0;
  // columnas del encoder: igual que pl_leerEvaluaciones_ (bloque 0 = sentadilla, bloque 1 = press banco)
  const enc = n => ({ c: (mapa['C-' + n] || []).concat(mapa['C-' + n + ' 2'] || [], mapa['C-' + n + '.1'] || []),
    v: (mapa['V-' + n] || []).concat(mapa['V-' + n + ' 2'] || [], mapa['V-' + n + '.1'] || []) });
  const cEnc = [];
  for (let n = 1; n <= PL_EV_MAX_CARGAS; n++) cEnc.push(enc(n));
  return { h: h, filas: filas, mapa: mapa, uno: uno, cNom: uno('COLUMNA 1') || 1, cFecha: uno('FECHA DE EVALUACIÓN'), cEnc: cEnc };
}
// Columnas (carga, velocidad) de la carga n (0…5) del ejercicio b (0 sentadilla, 1 press banco)
function pl_evColEnc_(B, b, n) { const e = B.cEnc[n]; return e && e.c[b] && e.v[b] ? [e.c[b], e.v[b]] : null; }

// Agrupa las filas de BASE DE DATOS por deportista y las une con ACCESOS (igual que el informe).
// Devuelve { B, deps: { clave: { k, n, cod, nombreHoja, filas: [índices de B.filas] } } }
function pl_evIndice_(asegurar) {
  const B = pl_evHoja_(asegurar);
  const grupos = {};
  for (let i = PL_FILA_ENCABEZADOS; i < B.filas.length; i++) {
    const crudo = B.filas[i][B.cNom - 1];
    if (!crudo || !String(crudo).trim()) continue;
    const nombre = pl_titulo_(crudo), cl = pl_clave_(nombre);
    const g = grupos[cl] = grupos[cl] || { n: nombre, nombreHoja: String(crudo).trim(), filas: [] };
    g.filas.push(i);
  }
  const claves = Object.keys(grupos), deps = {}, usadas = {};
  pl_leerAccesos_().forEach(f => {
    if (!f.id || deps[f.id]) return;
    let k = grupos[f.clave] ? f.clave : null;
    if (!k) { const t = pl_tokens_(f.nombre); const c = claves.filter(x => pl_mismo_(t, pl_tokens_(grupos[x].n))); if (c.length === 1) k = c[0]; }
    if (k && usadas[k]) k = null;              // ya unido con otra fila de ACCESOS
    if (k) usadas[k] = true;
    const g = k ? grupos[k] : null;
    deps[f.id] = { k: f.id, n: g ? g.n : pl_titulo_(f.nombre), cod: f.codTxt, activo: f.activo,
      nombreHoja: g ? g.nombreHoja : pl_titulo_(f.nombre), filas: g ? g.filas : [] };
  });
  claves.forEach(k => { if (!usadas[k]) deps['n:' + k] = { k: 'n:' + k, n: grupos[k].n, cod: '', activo: true, nombreHoja: grupos[k].nombreHoja, filas: grupos[k].filas }; });
  return { B: B, deps: deps };
}

// Una fila de BASE DE DATOS → evaluación (valores tal como están en la hoja)
function pl_evDeFila_(B, i) {
  const r = B.filas[i], val = k => { const c = B.uno(k); return c ? r[c - 1] : ''; };
  const txt = k => { const v = val(k); return v == null ? '' : v instanceof Date ? pl_iso_(v) : String(v).trim(); };
  const ini = pl_iso_(val('FECHA DE EVALUACIÓN')), id = txt('ID EVALUACIÓN').toUpperCase();
  const e = { key: id || ('F' + (i + 1) + '|' + ini), id: id, ini: ini, fin: pl_iso_(val('FECHA FIN EVALUACIÓN')) || '',
    nota: txt('NOTAS EVALUACIÓN'), by: txt('REGISTRADO POR'), edit: txt('EDITADO POR') };
  PL_EV_SEC.forEach(s => s[2].forEach(x => { const n = pl_num_(val(x[1])); e[x[0]] = n == null ? null : n; }));
  Object.keys(PL_EV_PER).forEach(k => { e[k] = txt(PL_EV_PER[k]); });
  PL_EV_EJ.forEach((ej, b) => {
    const rows = [];
    for (let n = 0; n < PL_EV_MAX_CARGAS; n++) {
      const cc = pl_evColEnc_(B, b, n); if (!cc) continue;
      const c = pl_num_(r[cc[0] - 1]), v = pl_num_(r[cc[1] - 1]);
      if (c != null && v != null) rows.push([c, v]);
    }
    e[ej[0]] = rows;
  });
  return e;
}

// ================= lo que pide la página =================
// Datos para abrir la pestaña: lista de deportistas, catálogo, preparadores (para "PF encargado") y secciones.
function PL_evalInicio(token) {
  const ses = pl_permiso_(pl_exigir_(token, ['A', 'N', 'P']), 'eva');
  const I = pl_evIndice_(false);
  const deps = Object.keys(I.deps).map(k => { const d = I.deps[k]; return { k: d.k, n: d.n, cod: d.cod, activo: d.activo, nEv: d.filas.length }; })
    .sort((a, b) => a.n.localeCompare(b.n, 'es'));
  const pfs = pl_leerPreparadores_().filter(p => p.activo).map(p => p.nombre);
  return { ok: true, hoy: pl_hoy_(), deps: deps, cat: pl_leerCatalogo_(), pfs: pfs, yo: ses.r === 'P' ? ses.nombre : '',
    sec: PL_EV_SEC.map(s => [s[0], s[1], s[2].map(x => [x[0], x[4], x[2], x[3]])]), ej: PL_EV_EJ, lat: PL_LATERALIDAD, sexos: PL_SEXOS,
    maxCargas: PL_EV_MAX_CARGAS, diasAviso: PL_EV_DIAS_AVISO, diasMax: PL_EV_DIAS_MAX };
}

// Evaluaciones de un deportista (k = 'DEP-001' o 'n:nombre'), de la más reciente a la más antigua.
function PL_evalListar(token, k) {
  pl_permiso_(pl_exigir_(token, ['A', 'N', 'P']), 'eva');
  const I = pl_evIndice_(false), d = I.deps[String(k || '')];
  if (!d) return { ok: false, msg: 'No encontré ese atleta. Recarga la página.' };
  const ev = d.filas.map(i => pl_evDeFila_(I.B, i)).sort((a, b) => a.ini < b.ini ? 1 : a.ini > b.ini ? -1 : 0);
  return { ok: true, k: d.k, n: d.n, ev: ev };
}

// Registrar (key vacío) o editar (key = ID EVALUACIÓN o 'F<fila>|<fecha>' para filas viejas sin ID).
// raw = { ini, fin, nota, edad, peso, …, sq: [[carga, vel], …], pb: […], mod, pos, lat, club, pf }
// secs = secciones marcadas ('ant', 'sal', 'fza', 'enc', 'vel', 'per') · forzar = confirmó más de 5 días
function PL_evalGuardar(token, k, key, raw, secs, forzar) {
  const ses = pl_permiso_(pl_exigir_(token, ['A', 'N', 'P']), 'eva');
  raw = raw || {}; key = String(key || '').trim();
  secs = (Array.isArray(secs) ? secs : []).filter(s => PL_EV_SEC.some(x => x[0] === s));
  const hoy = pl_hoy_();
  // ---- fechas ----
  const ini = String(raw.ini || '').trim(), fin = String(raw.fin || '').trim() || ini;
  if (!pl_esIso_(ini) || ini > hoy || ini < '2000-01-01') return { ok: false, msg: 'Revisa la fecha de inicio (no puede ser futura).' };
  if (!pl_esIso_(fin) || fin < ini || fin > hoy) return { ok: false, msg: 'La fecha de finalización debe ser igual o posterior al inicio y no puede ser futura.' };
  const span = pl_diasEntre_(ini, fin);
  if (span > PL_EV_DIAS_MAX) return { ok: false, msg: 'Entre el inicio y el final no pueden pasar más de ' + PL_EV_DIAS_MAX + ' días.' };
  if (span > PL_EV_DIAS_AVISO && !forzar) return { ok: false, span: true, msg: 'Pasaron ' + span + ' días entre el inicio y el final. Lo recomendable es completar la evaluación en máximo ' + PL_EV_DIAS_AVISO + ' días.' };
  if (!secs.length) return { ok: false, msg: 'Elige al menos una sección.' };
  const nota = pl_textoCorto_(raw.nota, 300);

  const lock = pl_lock_(20); if (!lock) return { ok: false, msg: PL_MSG_OCUPADO_EV };
  try {
    const I = pl_evIndice_(true), B = I.B, d = I.deps[String(k || '')];
    if (!d) return { ok: false, msg: 'No encontré ese atleta. Recarga la página.' };
    // ---- la fila que se edita ----
    let iFila = -1, antes = null;
    if (key) {
      const m = key.match(/^F(\d+)\|(.*)$/);
      d.filas.forEach(i => {
        const e = pl_evDeFila_(B, i);
        if (m ? (i + 1 === +m[1] && !e.id && e.ini === m[2]) : e.id === key.toUpperCase()) { iFila = i; antes = e; }
      });
      if (iFila < 0) return { ok: false, msg: 'No encontré esa evaluación (quizás alguien cambió la hoja). Recarga la lista.' };
    }
    // ---- validar y armar lo que se escribe: { columna: valor } ----
    const out = {}, cambios = [];
    let n = 0;
    const poner = (col, v, etq, viejo) => {
      if (!col) return;
      out[col] = v;
      if (antes && etq && String(viejo == null ? '' : viejo) !== String(v == null ? '' : v)) cambios.push(etq + ': ' + pl_evFmt_(viejo) + ' → ' + pl_evFmt_(v));
    };
    for (const s of PL_EV_SEC) {
      const sec = s[0];
      if (secs.indexOf(sec) < 0) continue;
      const vals = {};
      for (const x of s[2]) {
        const v = pl_evNum_(raw[x[0]]);
        if (v != null && (isNaN(v) || v < x[2] || v > x[3]))
          return { ok: false, msg: 'Valor fuera de rango en ' + x[4] + ' (' + pl_evFmt_(x[2]) + ' a ' + pl_evFmt_(x[3]) + ').' + (x[0] === 'talla' ? ' La talla va en metros, por ejemplo 1,75.' : '') };
        vals[x[0]] = v;
        if (v != null && (sec !== 'ant' || x[0] === 'peso')) n++;
        const col = B.uno(x[1]);
        if (!col && v != null) return { ok: false, msg: 'La hoja BASE DE DATOS no tiene la columna "' + x[1] + '". Ejecuta PL_prepararHojasV4 o revisa los encabezados de la fila 4.' };
        poner(col, v == null ? '' : v, x[4], antes ? antes[x[0]] : null);
      }
      if (sec === 'vel') {
        const t = ['t5', 't10', 't15', 't20', 't30'].map(c => vals[c]).filter(v => v != null);
        if (t.some((v, i) => i && v <= t[i - 1])) return { ok: false, msg: 'Los tiempos deben aumentar con la distancia (5 m < 10 m < 15 m < 20 m < 30 m).' };
      }
      if (sec === 'enc') {
        for (let b = 0; b < PL_EV_EJ.length; b++) {
          const ej = PL_EV_EJ[b][0], nm = PL_EV_EJ[b][1], filas = [];
          for (const par of (Array.isArray(raw[ej]) ? raw[ej] : []).slice(0, 20)) {
            const c = pl_evNum_(par && par[0]), v = pl_evNum_(par && par[1]);
            if (c == null && v == null) continue;
            if (c == null || v == null || isNaN(c) || isNaN(v)) return { ok: false, msg: nm + ': cada fila necesita carga y velocidad.' };
            if (c < 1 || c > 400 || v < 0.05 || v > 3) return { ok: false, msg: nm + ': carga entre 1 y 400 kg y velocidad entre 0,05 y 3 m/s.' };
            filas.push([c, v]);
          }
          if (filas.length > PL_EV_MAX_CARGAS) return { ok: false, msg: nm + ': máximo ' + PL_EV_MAX_CARGAS + ' cargas.' };
          filas.sort((x, y) => x[0] - y[0]);
          if (filas.length && !pl_evColEnc_(B, b, filas.length - 1))
            return { ok: false, msg: 'La hoja BASE DE DATOS no tiene columnas C-' + filas.length + ' / V-' + filas.length + ' para ' + nm.toLowerCase() + '.' };
          for (let i = 0; i < PL_EV_MAX_CARGAS; i++) {
            const cc = pl_evColEnc_(B, b, i); if (!cc) continue;
            out[cc[0]] = filas[i] ? filas[i][0] : ''; out[cc[1]] = filas[i] ? filas[i][1] : '';
          }
          n += filas.length;
          const txt = L => L.map(p => pl_evFmt_(p[0]) + ' kg/' + pl_evFmt_(p[1])).join(', ') || '—';
          if (antes && txt(antes[ej]) !== txt(filas)) cambios.push(nm + ': ' + txt(antes[ej]) + ' → ' + txt(filas));
        }
      }
      if (sec === 'per') {
        const t = c => pl_textoCorto_(raw[c], 60);
        let mod = t('mod'), pos = t('pos');
        const lat = t('lat'), sexo = t('sexo'), club = t('club'), pf = t('pf');
        const cat = pl_leerCatalogo_(), igual = (a, b) => pl_sinTildes_(a) === pl_sinTildes_(b);
        const m = cat.filter(x => igual(x.m, mod))[0];
        if (mod && !m && !(antes && antes.mod === mod)) return { ok: false, msg: 'Elige una modalidad de la lista (la define el analista).' };
        if (m) mod = m.m;
        if (pos && !mod) return { ok: false, msg: 'Elige primero la modalidad.' };
        const p = m ? m.pos.filter(x => igual(x, pos))[0] : null;
        if (pos && !p && !(antes && antes.pos === pos)) return { ok: false, msg: 'Elige una posición de ' + mod + '.' };
        if (p) pos = p;
        if (lat && PL_LATERALIDAD.indexOf(lat) < 0) return { ok: false, msg: 'Elige la lateralidad.' };
        if (sexo && PL_SEXOS.indexOf(sexo) < 0) return { ok: false, msg: 'Elige el sexo (Masculino o Femenino).' };
        const pfOk = pl_leerPreparadores_().some(x => x.activo && (x.nombre === pf || x.corto === pf)) || (antes && antes.pf && antes.pf === pf);
        if (!pf || !pfOk) return { ok: false, msg: 'Elige el PF encargado.' };
        const per = { mod: mod, pos: pos, lat: lat, sexo: sexo, club: club, pf: pf };
        const etq = { mod: 'Modalidad', pos: 'Posición', lat: 'Lateralidad', sexo: 'Sexo', club: 'Club', pf: 'PF' };
        Object.keys(PL_EV_PER).forEach(c => {
          const col = B.uno(PL_EV_PER[c]);
          if (!col && per[c]) throw new Error('La hoja BASE DE DATOS no tiene la columna "' + PL_EV_PER[c] + '".');
          poner(col, per[c], etq[c], antes ? antes[c] : null);
        });
        if (mod || pos || lat || sexo || club) n++;
      }
    }
    if (!antes && !n) return { ok: false, msg: 'Escribe al menos una medición en las secciones elegidas.' };

    const quien = pl_quienEv_(ses), sello = quien + ' · ' + hoy;
    const secTxt = secs.map(s => PL_EV_SEC.filter(x => x[0] === s)[0][1]).join(', ');
    const fechaTxt = pl_fechaTxt_(ini) + (fin !== ini ? ' al ' + pl_fechaTxt_(fin) : '');
    let id = antes && antes.id;
    if (!id) {        // evaluación nueva o fila vieja sin ID: se le da uno
      let max = 0; const cId = B.uno('ID EVALUACIÓN');
      for (let i = PL_FILA_ENCABEZADOS; i < B.filas.length; i++) { const mm = String(B.filas[i][cId - 1] || '').toUpperCase().match(/^EV-(\d+)$/); if (mm) max = Math.max(max, +mm[1]); }
      id = 'EV-' + pl_pad_(max + 1, 5);
      out[cId] = id;
    }
    if (antes) {
      if (antes.ini !== ini) cambios.unshift('Inicio: ' + antes.ini + ' → ' + ini);
      if ((antes.fin || antes.ini) !== fin) cambios.push('Fin: ' + (antes.fin || antes.ini) + ' → ' + fin);
      if (antes.nota !== nota) cambios.push('Notas');
    }
    out[B.cFecha] = pl_evFecha_(ini);
    out[B.uno('FECHA FIN EVALUACIÓN')] = pl_evFecha_(fin);
    out[B.uno('NOTAS EVALUACIÓN')] = nota;
    if (antes) {
      out[B.uno('EDITADO POR')] = sello;
      pl_evEscribir_(B, iFila + 1, out, null);
      pl_registrar_(quien, ses.r, 'Editó la evaluación ' + id + ' del ' + fechaTxt + ' (' + secTxt + ')' +
        (cambios.length ? ': ' + cambios.join('; ') : ': sin cambios en los valores'), d.n, '');
      return { ok: true, id: id, msg: 'Evaluación actualizada.' };
    }
    out[B.cNom] = d.nombreHoja;
    out[B.uno('REGISTRADO POR')] = sello;
    const fila = pl_evFilaNueva_(B, d);
    pl_evEscribir_(B, fila, out, pl_evPlantilla_(B, fila));
    pl_registrar_(quien, ses.r, 'Registró la evaluación ' + id + ' del ' + fechaTxt + ' en BASE DE DATOS (' + secTxt + ')', d.n, nota);
    return { ok: true, id: id, msg: 'Evaluación guardada en BASE DE DATOS.' };
  } finally { lock.releaseLock(); }
}

// Fila (número) donde va la evaluación nueva: la primera vacía debajo de la última fila con nombre.
// Una fila "vacía" puede tener fórmulas ya copiadas hacia abajo: esas se conservan.
function pl_evFilaNueva_(B, d) {
  let ult = PL_FILA_ENCABEZADOS;
  for (let i = PL_FILA_ENCABEZADOS; i < B.filas.length; i++) { const v = B.filas[i][B.cNom - 1]; if (v != null && String(v).trim()) ult = i + 1; }
  let fila = ult + 1;
  const ancho = B.h.getLastColumn();
  for (let n = 0; n < 200; n++, fila++) {
    if (fila > B.h.getMaxRows()) { B.h.insertRowsAfter(B.h.getMaxRows(), 10); break; }
    if (fila > B.filas.length) break;
    const f = B.h.getRange(fila, 1, 1, ancho).getFormulas()[0], v = B.filas[fila - 1];
    if (!v.some((x, j) => x !== '' && x != null && !f[j])) break;      // solo fórmulas (o nada): se puede usar
  }
  return fila;
}
// Fórmulas (formato R1C1) de la fila con fórmulas más cercana por encima: { columna: fórmula }
function pl_evPlantilla_(B, fila) {
  const ancho = B.h.getLastColumn();
  for (let r = fila - 1; r > PL_FILA_ENCABEZADOS && r >= fila - 50; r--) {
    const f = B.h.getRange(r, 1, 1, ancho).getFormulasR1C1()[0], out = {};
    let hay = false;
    f.forEach((x, j) => { if (x) { out[j + 1] = x; hay = true; } });
    if (hay) return { fila: r, f: out };
  }
  return null;
}
// Escribe en la fila: valores { columna: valor } y, si hay plantilla, las fórmulas de las columnas que no se escriben.
// Nunca borra una fórmula que ya esté en la fila con un valor vacío.
function pl_evEscribir_(B, fila, valores, plantilla) {
  const h = B.h, ancho = h.getLastColumn();
  const actuales = fila <= h.getLastRow() ? h.getRange(fila, 1, 1, ancho).getFormulas()[0] : [];
  const vals = {}, forms = {};
  Object.keys(valores).forEach(c => {
    c = +c; if (!c) return;
    const v = valores[c];
    if ((v === '' || v == null) && (actuales[c - 1] || (plantilla && plantilla.f[c]))) return;   // vacío sobre una fórmula: queda la fórmula
    vals[c] = v instanceof Date || typeof v === 'number' ? v : pl_textoSeguro_(v);
  });
  if (plantilla) {
    try { h.getRange(plantilla.fila, 1, 1, ancho).copyTo(h.getRange(fila, 1, 1, ancho), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false); } catch (e) { /* solo formato */ }
    Object.keys(plantilla.f).forEach(c => { c = +c; if (!(c in vals) && !actuales[c - 1]) forms[c] = plantilla.f[c]; });
  }
  const tramos = obj => {          // columnas seguidas → un solo setValues
    const cols = Object.keys(obj).map(Number).sort((a, b) => a - b), out = [];
    cols.forEach(c => { const t = out[out.length - 1]; if (t && t.c + t.v.length === c) t.v.push(obj[c]); else out.push({ c: c, v: [obj[c]] }); });
    return out;
  };
  tramos(vals).forEach(t => h.getRange(fila, t.c, 1, t.v.length).setValues([t.v]));
  tramos(forms).forEach(t => h.getRange(fila, t.c, 1, t.v.length).setFormulasR1C1([t.v]));
  const cFin = B.uno('FECHA FIN EVALUACIÓN');
  if (cFin && vals[cFin] instanceof Date) h.getRange(fila, cFin).setNumberFormat('yyyy-mm-dd');
  pl_olvidarBase_();               // el informe debe ver la evaluación nueva de inmediato
}

// ================= CATÁLOGO (modalidades y posiciones) =================
// [{ m: 'Fútbol', pos: ['Arquero', 'Defensa', …] }, …] en el orden de la hoja
function pl_leerCatalogo_() {
  const cache = CacheService.getScriptCache(), c0 = cache.get('pl_cat');
  if (c0) { try { return JSON.parse(c0); } catch (e) { /* se vuelve a leer */ } }
  const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PL_HOJA_CATALOGO);
  const out = [], idx = {};
  if (h) {
    const c = pl_columnas_(h, 1);
    if (c['MODALIDAD']) pl_filasHoja_(h).forEach(f => {
      const m = pl_textoCorto_(f[c['MODALIDAD'] - 1], 40), p = c['POSICIÓN'] ? pl_textoCorto_(f[c['POSICIÓN'] - 1], 40) : '';
      if (!m) return;
      const k = pl_sinTildes_(m);
      if (idx[k] == null) { idx[k] = out.length; out.push({ m: m, pos: [] }); }
      const L = out[idx[k]].pos;
      if (p && !L.some(x => pl_sinTildes_(x) === pl_sinTildes_(p))) L.push(p);
    });
  }
  cache.put('pl_cat', JSON.stringify(out), 21600);
  return out;
}
function PL_catalogoLeer(token) { pl_exigir_(token, ['A', 'N', 'P']); return { ok: true, cat: pl_leerCatalogo_() }; }

// op: 'addmod' | 'delmod' | 'addpos' | 'delpos' — solo el analista
function PL_catalogo(token, op, mod, pos) {
  const ses = pl_permiso_(pl_exigir_(token, ['N']), 'cat');
  const m = pl_textoCorto_(mod, 40), p = pl_textoCorto_(pos, 40), igual = (a, b) => pl_sinTildes_(a) === pl_sinTildes_(b);
  if (['addmod', 'delmod', 'addpos', 'delpos'].indexOf(op) < 0) throw new Error('Acción no válida.');
  const lock = pl_lock_(20); if (!lock) return { ok: false, msg: PL_MSG_OCUPADO_EV };
  try {
    CacheService.getScriptCache().remove('pl_cat');
    const h = pl_hojaV4_(PL_HOJA_CATALOGO), c = pl_columnas_(h, 1), cat = pl_leerCatalogo_();
    const x = cat.filter(y => igual(y.m, m))[0], quien = pl_quienEv_(ses);
    let accion = '';
    if (op === 'addmod') {
      if (m.length < 3) return { ok: false, msg: 'Escribe el nombre de la modalidad (mínimo 3 letras).' };
      if (x) return { ok: false, msg: 'Esa modalidad ya existe.' };
      pl_escribirFila_(h, h.getLastRow() + 1, { 'MODALIDAD': m, 'POSICIÓN': '' });
      accion = 'Creó la modalidad ' + m;
    } else if (!x) {
      return { ok: false, msg: 'No encontré esa modalidad. Recarga la página.' };
    } else if (op === 'addpos') {
      if (p.length < 2) return { ok: false, msg: 'Escribe la posición (mínimo 2 letras).' };
      if (x.pos.some(y => igual(y, p))) return { ok: false, msg: 'Esa posición ya existe en ' + x.m + '.' };
      pl_escribirFila_(h, h.getLastRow() + 1, { 'MODALIDAD': x.m, 'POSICIÓN': p });
      accion = 'Agregó la posición ' + p + ' a ' + x.m;
    } else {
      const quitar = [];
      pl_filasHoja_(h).forEach((f, i) => {
        const fm = String(f[c['MODALIDAD'] - 1] || ''), fp = c['POSICIÓN'] ? String(f[c['POSICIÓN'] - 1] || '') : '';
        if (igual(fm, x.m) && (op === 'delmod' || (fp && igual(fp, p)))) quitar.push(i + 2);
      });
      if (op === 'delpos' && !quitar.length) return { ok: false, msg: 'No encontré esa posición. Recarga la página.' };
      quitar.reverse().forEach(r => h.deleteRow(r));
      accion = op === 'delmod' ? 'Quitó la modalidad ' + x.m + ' y sus posiciones (las evaluaciones anteriores la conservan)'
        : 'Quitó la posición ' + p + ' de ' + x.m + ' (las evaluaciones anteriores la conservan)';
    }
    CacheService.getScriptCache().remove('pl_cat');
    pl_registrar_(quien, 'N', accion, '', '');
    return { ok: true, cat: pl_leerCatalogo_() };
  } finally { lock.releaseLock(); }
}

// Llena CATÁLOGO (solo si está vacío) con las modalidades y posiciones que ya hay en BASE DE DATOS.
// La llama PL_prepararHojasV4. Devuelve cuántas filas escribió.
function pl_catalogoInicial_() {
  const h = pl_hojaV4_(PL_HOJA_CATALOGO);
  if (h.getLastRow() >= 2) return 0;
  const B = pl_evHoja_(false), cM = B.uno('MODALIDAD DEPORTIVA'), cP = B.uno('POSICIÓN EN CAMPO');
  if (!cM) return 0;
  const cat = [], idx = {};
  for (let i = PL_FILA_ENCABEZADOS; i < B.filas.length; i++) {
    const m = pl_titulo_(pl_textoCorto_(B.filas[i][cM - 1], 40)), p = cP ? pl_titulo_(pl_textoCorto_(B.filas[i][cP - 1], 40)) : null;
    if (!m) continue;
    const k = pl_sinTildes_(m);
    if (idx[k] == null) { idx[k] = cat.length; cat.push({ m: m, pos: [] }); }
    if (p && !cat[idx[k]].pos.some(x => pl_sinTildes_(x) === pl_sinTildes_(p))) cat[idx[k]].pos.push(p);
  }
  const filas = [];
  cat.forEach(x => { filas.push([x.m, '']); x.pos.forEach(p => filas.push([x.m, p])); });
  const c = pl_columnas_(h, 1), w = h.getLastColumn();
  if (!filas.length || !c['MODALIDAD'] || !c['POSICIÓN']) return 0;
  h.getRange(2, 1, filas.length, w).setNumberFormat('@').setValues(filas.map(f => {
    const r = new Array(w).fill(''); r[c['MODALIDAD'] - 1] = pl_textoSeguro_(f[0]); r[c['POSICIÓN'] - 1] = pl_textoSeguro_(f[1]); return r;
  }));
  CacheService.getScriptCache().remove('pl_cat');
  return filas.length;
}
