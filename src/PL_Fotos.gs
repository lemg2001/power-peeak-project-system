/**
 * POWER PEAK · v4 — Foto de perfil del atleta (Fase 7).
 *
 * - El atleta elige su foto en la app; la página la recorta a 320×320 (JPG) y la envía aquí.
 * - Se guarda en la carpeta de Drive "Power Peak · Fotos atletas" (dentro de la carpeta donde está el Sheet).
 * - El enlace se escribe en la columna FOTO de ACCESOS (una fila por atleta). Si un atleta no tiene foto en ACCESOS,
 *   se usa la de la columna FOTO de BASE DE DATOS (fotos de la versión 3).
 * - Las fotos NO se comparten públicamente: la app las lee (se ejecuta como el dueño) y las envía a la página
 *   como imagen incrustada, solo a quien puede verlas (el propio atleta o el personal con permiso de informe).
 */

const PL_CARPETA_FOTOS = 'Power Peak · Fotos atletas';
const PL_FOTO_MAX_BYTES = 300 * 1024;        // la foto recortada pesa ~30 KB; 300 KB es el tope de seguridad

function pl_fotoIdDe_(txt) {
  const t = String(txt || '');
  const m = t.match(/\/d\/([\w-]{20,})/) || t.match(/[?&]id=([\w-]{20,})/);
  return m ? m[1] : '';
}
// ID del atleta → ID del archivo de Drive de su foto
function pl_mapaFotos_(lista) {
  const m = {};
  pl_leerAccesos_().forEach(f => { const x = f.id && pl_fotoIdDe_(f.foto); if (x) m[f.id] = x; });
  (lista || []).forEach(a => { if (a.id && !m[a.id]) { const x = pl_fotoIdDe_(a.foto); if (x) m[a.id] = x; } });
  return m;
}
// La foto como 'data:image/jpeg;base64,…' (guardada 6 horas en caché). '' si no se puede leer.
function pl_fotoData_(fileId) {
  if (!fileId) return '';
  const cache = CacheService.getScriptCache(), k = 'pl_f_' + fileId, c = cache.get(k);
  if (c) return c === '-' ? '' : c;
  let out = '';
  try {
    const f = DriveApp.getFileById(fileId);
    let b = f.getSize() <= 95 * 1024 ? f.getBlob() : f.getThumbnail();     // fotos viejas muy pesadas: miniatura de Drive
    if (b) {
      const tipo = String(b.getContentType() || 'image/jpeg');
      if (tipo.indexOf('image/') === 0) out = 'data:' + tipo + ';base64,' + Utilities.base64Encode(b.getBytes());
    }
  } catch (e) { out = ''; }
  if (out.length < 99000) cache.put(k, out || '-', 21600);
  return out;
}
function pl_carpetaFotos_() {
  const padres = DriveApp.getFileById(SpreadsheetApp.getActiveSpreadsheet().getId()).getParents();
  if (!padres.hasNext()) throw new Error('No encontré la carpeta donde está el Sheet.');
  const sis = padres.next(), it = sis.getFoldersByName(PL_CARPETA_FOTOS);
  return it.hasNext() ? it.next() : sis.createFolder(PL_CARPETA_FOTOS);
}

// La página pide la foto de un atleta. Atleta: solo la suya. Personal: con permiso de ver el informe.
function PL_fotoVer(token, depId) {
  const ses = pl_exigir_(token, ['A', 'N', 'P', 'D']);
  let id = String(depId || '').trim().toUpperCase();
  if (ses.r === 'D') id = pl_deportistaDeSesion_(ses).id;
  else pl_permiso_(ses, 'inf');
  if (!id) return { ok: false, data: '' };
  return { ok: true, data: pl_fotoData_(pl_mapaFotosCache_()[id]) };
}
// Mapa de fotos guardado 10 minutos (se borra al guardar una foto)
function pl_mapaFotosCache_(lista) {
  const cache = CacheService.getScriptCache(), c = cache.get('pl_mapaFotos');
  if (c && !lista) { try { return JSON.parse(c); } catch (e) {} }
  const m = pl_mapaFotos_(lista || pl_armarV4_({ saltadas: [] }));
  cache.put('pl_mapaFotos', JSON.stringify(m), 600);
  return m;
}

// El atleta guarda su foto (ya recortada en la página). dataUrl = 'data:image/jpeg;base64,…'
function PL_fotoGuardar(token, dataUrl) {
  const ses = pl_permiso_(pl_exigir_(token, ['D']), 'foto');
  const acc = pl_deportistaDeSesion_(ses);
  const m = String(dataUrl || '').match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return { ok: false, msg: 'La foto no llegó bien. Inténtalo de nuevo.' };
  const bytes = Utilities.base64Decode(m[1]);
  if (!bytes.length || bytes.length > PL_FOTO_MAX_BYTES) return { ok: false, msg: 'La foto pesa demasiado. Inténtalo de nuevo.' };
  const lock = pl_lock_(); if (!lock) return { ok: false, msg: PL_MSG_OCUPADO };
  try {
    const h = pl_hojaAccesos_(false); if (!h) return { ok: false, msg: 'No encontré la pestaña ACCESOS.' };
    pl_asegurarColumnas_(h, ['FOTO'], 1);
    const c = pl_columnas_(h, 1), fila = pl_leerAccesos_().filter(f => f.id === acc.id)[0];
    if (!fila || !c['FOTO']) return { ok: false, msg: 'No encontré tu registro. Escríbenos.' };
    const carpeta = pl_carpetaFotos_(), nombre = pl_titulo_(acc.nombre) || acc.nombre;
    const viejo = pl_fotoIdDe_(fila.foto);
    const archivo = carpeta.createFile(Utilities.newBlob(bytes, 'image/jpeg', acc.id + ' · ' + nombre + '.jpg'));
    h.getRange(fila.fila, c['FOTO']).setValue('https://drive.google.com/file/d/' + archivo.getId() + '/view');
    if (viejo) {                                       // la foto anterior (solo si estaba en la carpeta de fotos) va a la papelera
      try { const f = DriveApp.getFileById(viejo), p = f.getParents(); if (p.hasNext() && p.next().getName() === PL_CARPETA_FOTOS) f.setTrashed(true); } catch (e) {}
      CacheService.getScriptCache().remove('pl_f_' + viejo);
    }
    CacheService.getScriptCache().remove('pl_mapaFotos');
    pl_registrar_(nombre, 'D', 'Cambió su foto de perfil', nombre, '');
    return { ok: true, msg: 'Foto guardada.', data: dataUrl };
  } finally { lock.releaseLock(); }
}
