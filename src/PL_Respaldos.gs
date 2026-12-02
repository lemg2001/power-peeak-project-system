/**
 * POWER PEAK - Copias de seguridad diarias del Sheet
 *
 * Cada madrugada (entre 3 y 4 a. m., hora de Bogotá) se guarda una copia completa del Sheet
 * en la subcarpeta "Respaldos", dentro de la misma carpeta de Drive donde vive el Sheet.
 * Se conservan las últimas 30 copias; las más viejas van a la papelera (recuperables 30 días).
 *
 * Para activarlo: en el editor, elige PL_instalarRespaldoDiario y dale "Ejecutar" UNA sola vez.
 */

const PL_CARPETA_RESPALDOS = 'Respaldos';
const PL_PREFIJO_RESPALDO = 'Respaldo ';
const PL_RESPALDOS_A_GUARDAR = 30;
const PL_HORA_RESPALDO = 3;   // 3 a. m.
const PL_ZONA = 'America/Bogota';

// Ejecuta esta función UNA sola vez desde el editor: programa la copia diaria y hace la primera.
function PL_instalarRespaldoDiario() {
  // Solo borra el activador de respaldos (si ya existía); los demás activadores quedan intactos.
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'PL_crearRespaldo')
    .forEach(t => ScriptApp.deleteTrigger(t));

  ScriptApp.newTrigger('PL_crearRespaldo')
    .timeBased()
    .everyDays(1)
    .atHour(PL_HORA_RESPALDO)
    .inTimezone(PL_ZONA)
    .create();

  const nombre = PL_crearRespaldo();
  Logger.log('Listo: copia diaria programada a las ' + PL_HORA_RESPALDO + ' a. m. Primera copia: ' + nombre);
}

// La llama el activador cada día. También se puede ejecutar a mano para hacer una copia ya.
function PL_crearRespaldo() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  const archivo = DriveApp.getFileById(libro.getId());

  const padres = archivo.getParents();
  if (!padres.hasNext()) throw new Error('No encontré la carpeta donde está el Sheet.');
  const carpetaSistema = padres.next();

  const existentes = carpetaSistema.getFoldersByName(PL_CARPETA_RESPALDOS);
  const carpeta = existentes.hasNext() ? existentes.next() : carpetaSistema.createFolder(PL_CARPETA_RESPALDOS);

  const fecha = Utilities.formatDate(new Date(), PL_ZONA, 'yyyy-MM-dd HH.mm');
  const nombre = PL_PREFIJO_RESPALDO + libro.getName() + ' ' + fecha;
  archivo.makeCopy(nombre, carpeta);

  pl_limpiarRespaldos_(carpeta);
  return nombre;
}

// Deja solo las últimas PL_RESPALDOS_A_GUARDAR copias; las demás van a la papelera.
function pl_limpiarRespaldos_(carpeta) {
  const copias = [];
  const it = carpeta.getFiles();
  while (it.hasNext()) {
    const f = it.next();
    if (f.getName().indexOf(PL_PREFIJO_RESPALDO) === 0) copias.push(f);
  }
  copias.sort((a, b) => b.getDateCreated() - a.getDateCreated());
  copias.slice(PL_RESPALDOS_A_GUARDAR).forEach(f => f.setTrashed(true));
}

// EJECÚTALA UNA VEZ: borra el activador del correo de los sábados (ese correo se eliminó el 2 de diciembre de 2026).
// No toca el activador de la copia diaria.
function PL_quitarCorreoSabado() {
  const viejos = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'enviarResumenSemanal');
  viejos.forEach(t => ScriptApp.deleteTrigger(t));
  const quedan = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction());
  Logger.log(viejos.length ? '✅ Activador del correo del sábado borrado (' + viejos.length + ').' : 'ℹ️ No había activador del correo del sábado.');
  Logger.log('Activadores que quedan: ' + (quedan.length ? quedan.join(', ') : 'ninguno') + (quedan.indexOf('PL_crearRespaldo') >= 0 ? ' — la copia diaria sigue activa ✔' : ' — ⚠️ falta la copia diaria: ejecuta PL_instalarRespaldoDiario'));
  if (viejos.length) pl_registrar_('Dueño (editor)', 'S', 'Eliminó el correo automático de los sábados', '', '');
}
