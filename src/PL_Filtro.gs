/**
 * POWER PEAK · v4 — Filtrar deportistas y baremos (Fase 6). SOLO el ANALISTA.
 *
 * El servidor entrega, por cada deportista con al menos una evaluación, la ÚLTIMA medición de
 * cada variable (con su fecha), su perfil (modalidad, posición, lateralidad, sexo) y el estado
 * de su plan (activo / pendiente / inactivo / sinplan). Nunca valores ni pagos.
 * Los filtros, los baremos (n, media, DE, mín., máx., cortes) y el listado se calculan en la página,
 * así cambiar un filtro es instantáneo.
 */

// [clave, nombre, unidad, decimales, dirección]  dirección: 1 = más es mejor · -1 = menos es mejor · 0 = no se califica
const PL_FIL_VARS = [
  ['edad', 'Edad', 'años', 0, 0], ['peso', 'Peso', 'kg', 1, 0], ['talla', 'Talla', 'm', 2, 0], ['imc', 'IMC', '', 1, 0],
  ['sj', 'SJ', 'cm', 1, 1], ['cmj', 'CMJ', 'cm', 1, 1], ['abk', 'ABK', 'cm', 1, 1], ['sh', 'Salto horiz.', 'cm', 0, 1],
  ['izq', 'Prensil izq.', 'kg', 1, 1], ['der', 'Prensil der.', 'kg', 1, 1],
  ['asp', 'Asim. prensil', '%', 1, -1], ['asc', 'Asim. CMJ unip.', '%', 1, -1],
  ['t5', '5 m', 's', 2, -1], ['t10', '10 m', 's', 2, -1], ['t15', '15 m', 's', 2, -1], ['t20', '20 m', 's', 2, -1], ['t30', '30 m', 's', 2, -1]
];
// medidas que se buscan "hacia atrás" (la última evaluación que la tenga)
const PL_FIL_MEDIDAS = ['edad', 'peso', 'talla', 'sj', 'cmj', 'abk', 'sh', 'izq', 'der', 'cmji', 'cmjd', 't5', 't10', 't15', 't20', 't30'];
const PL_FIL_PERFIL = ['mod', 'pos', 'lat', 'sexo'];

const pl_r_ = (v, d) => v == null || !isFinite(v) ? null : Math.round(v * Math.pow(10, d)) / Math.pow(10, d);
const pl_asim_ = (a, b) => a && b ? Math.abs(a - b) / ((a + b) / 2) * 100 : null;

// Perfil actual de un deportista del informe: última medición de cada variable. null si no tiene evaluaciones.
function pl_perfilActual_(a, cat) {
  const ev = a.ev || [];
  if (!ev.length) return null;
  const p = { id: a.id || ('n:' + pl_clave_(a.n)), n: a.n, ult: ev[ev.length - 1].f, fe: {},
    plan: a.plan && a.plan.depEstado ? a.plan.depEstado : 'sinplan' };
  PL_FIL_MEDIDAS.concat(PL_FIL_PERFIL).forEach(k => {
    p[k] = null;
    for (let i = ev.length - 1; i >= 0; i--) {
      const v = ev[i][k];
      if (v != null && v !== '') { p[k] = v; if (PL_FIL_MEDIDAS.indexOf(k) >= 0) p.fe[k] = ev[i].f; break; }
    }
  });
  PL_FIL_PERFIL.forEach(k => { if (!p[k] && a.perfil && a.perfil[k]) p[k] = a.perfil[k]; });
  if (p.lat) { const l = PL_LATERALIDAD.filter(x => pl_sinTildes_(x) === pl_sinTildes_(p.lat))[0]; if (l) p.lat = l; }
  if (p.sexo) { const s = PL_SEXOS.filter(x => pl_sinTildes_(x) === pl_sinTildes_(p.sexo) || pl_sinTildes_(x).charAt(0) === pl_sinTildes_(p.sexo))[0]; p.sexo = s || null; }
  // modalidad y posición con la escritura del catálogo (así coinciden con los filtros)
  const m = (cat || []).filter(x => pl_sinTildes_(x.m) === pl_sinTildes_(p.mod))[0];
  if (m) { p.mod = m.m; const q = m.pos.filter(x => pl_sinTildes_(x) === pl_sinTildes_(p.pos))[0]; if (q) p.pos = q; }
  p.imc = p.peso && p.talla ? pl_r_(p.peso / (p.talla * p.talla), 1) : null;
  p.asp = pl_r_(pl_asim_(p.izq, p.der), 1);
  p.asc = pl_r_(pl_asim_(p.cmji, p.cmjd), 1);
  return p;
}

// Lo que pide la pestaña "Filtrar deportistas"
function PL_filtroDatos(token) {
  pl_permiso_(pl_exigir_(token, ['N']), 'fil');
  const cat = pl_leerCatalogo_();
  const deps = pl_armarV4_({ saltadas: [] }).map(a => pl_perfilActual_(a, cat)).filter(Boolean);
  return { ok: true, hoy: pl_hoy_(), deps: deps, vars: PL_FIL_VARS, cat: cat, lat: PL_LATERALIDAD, sexos: PL_SEXOS };
}
