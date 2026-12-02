/**
 * POWER PEAK - Mensajes semanales para padres (hoja "plan deportivo")
 * Cada sábado a las 12:00 te llega un correo con:
 *  1) Un resumen interno (paquetes completados y saldos pendientes)
 *  2) Un mensaje listo para copiar y pegar en el grupo de WhatsApp de cada deportista ACTIVO
 */

const CONFIG = {
  EMAIL: 'powerpeakproject@gmail.com', // <-- CAMBIA ESTO
  HOJA: 'plan deportivo',   // nombre de la pestaña con los deportistas
  FILA_INICIO: 3,           // primera fila con un deportista
  COL_ESTADO: 2,            // B
  COL_NOMBRE: 3,            // C
  COL_PLAN: 4,              // D
  COL_NOTA_PAGO: 6,         // F
  COL_PRIMERA_SESION: 8,    // H (primera fecha de SEM 1)
  COL_ULTIMA_SESION: 19,    // S (última fecha de SEM 4)
  SEMANAS_PAQUETE: 4,
  ZONA_HORARIA: 'America/Bogota',
  FIRMA: 'Equipo Power Peak 💪'
};

// Ejecuta esta función UNA sola vez para programar el envío del sábado 12:00
function crearTrigger() {
  // Solo borra el activador del correo; el de respaldos diarios queda intacto.
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'enviarResumenSemanal')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('enviarResumenSemanal')
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.SATURDAY)
    .atHour(12)
    .inTimezone(CONFIG.ZONA_HORARIA)
    .create();
}

// Lee una celda y devuelve una fecha, o null si no es una fecha (ej. "X" o vacía)
function aFecha(valor, hoy) {
  if (valor instanceof Date) return valor;
  if (typeof valor !== 'string') return null;
  const m = valor.match(/(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?/);
  if (!m) return null;
  let anio = m[3] ? Number(m[3]) : hoy.getFullYear();
  if (anio < 100) anio += 2000;
  let f = new Date(anio, Number(m[2]) - 1, Number(m[1]));
  if (!m[3] && f > new Date(hoy.getTime() + 45 * 86400000)) {
    f = new Date(anio - 1, Number(m[2]) - 1, Number(m[1]));
  }
  return f;
}

function nombreBonito(n) {
  return n.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
}

function fmt(f) {
  return Utilities.formatDate(f, CONFIG.ZONA_HORARIA, 'dd/MM');
}

// Mensaje amable para pegar en el grupo de los padres
function armarMensaje(d) {
  const nombre = nombreBonito(d.nombre);
  const completo = d.totalPaquete > 0 && d.hechas >= d.totalPaquete;
  let m = `Hola, ¿cómo están? 😊 Les compartimos cómo va el plan de *${nombre}*.\n\n`;

  if (d.estaSemana > 0) {
    m += `📅 Esta semana realizó ${d.estaSemana} sesión${d.estaSemana > 1 ? 'es' : ''}: ${d.fechasSemana.join(', ')}.\n`;
  } else {
    m += `📅 Esta semana no tenemos sesiones registradas. ¡Los esperamos con muchas ganas en la próxima! 💪\n`;
  }

  if (d.totalPaquete > 0) {
    const inicio = d.inicio ? ` (iniciado el ${fmt(d.inicio)})` : '';
    m += `📊 Paquete actual${inicio}: *${d.hechas} de ${d.totalPaquete} sesiones*.\n`;
    if (!completo) {
      const faltan = d.totalPaquete - d.hechas;
      m += `Quedan ${faltan} sesión${faltan > 1 ? 'es' : ''} por realizar. ¡Vamos muy bien! 🙌\n`;
    }
  } else {
    m += `📊 Sesiones registradas en el paquete actual: ${d.hechas}.\n`;
  }

  if (completo) {
    m += `\n🎉 ¡*${nombre}* completó su plan! Fue un gusto acompañar su proceso. ` +
         `Cuéntennos cómo se ha sentido, qué mejoras han notado y qué objetivos tiene para el siguiente paquete. ` +
         `Si desean continuar, con gusto le dejamos su cupo listo para renovar.\n`;
  }

  if (d.debe) {
    m += `\n💬 Les recordamos con cariño que tenemos un saldo pendiente del paquete. ` +
         `Cuando puedan, nos confirman la fecha en que se ponen al día. ¡Mil gracias por su confianza!\n`;
  }

  m += `\n${CONFIG.FIRMA}`;
  return m;
}

function enviarResumenSemanal() {
  const hoy = new Date();
  const finSemana = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 23, 59, 59);
  const inicioSemana = new Date(finSemana.getTime() - 6 * 86400000);
  inicioSemana.setHours(0, 0, 0, 0);

  // Usa la pestaña "plan deportivo" (no distingue mayúsculas); si no existe, busca la que tenga "NOMBRE" en la fila 2
  const hojas = SpreadsheetApp.getActiveSpreadsheet().getSheets();
  const hoja = hojas.find(h => h.getName().trim().toLowerCase() === CONFIG.HOJA.toLowerCase()) ||
    hojas.find(h => h.getRange(2, CONFIG.COL_NOMBRE).getDisplayValue().trim().toUpperCase() === 'NOMBRE') ||
    hojas[0];
  const datos = hoja.getDataRange().getValues();
  const bloques = [];
  const completados = [];
  const conSaldo = [];

  for (let i = CONFIG.FILA_INICIO - 1; i < datos.length; i++) {
    const fila = datos[i];
    const nombre = String(fila[CONFIG.COL_NOMBRE - 1] || '').trim();
    const estado = String(fila[CONFIG.COL_ESTADO - 1] || '').trim().toUpperCase();
    if (!nombre || estado !== 'ACTIVO') continue;

    // "SEMI 3 sem" / "PERSO 1sem" -> sesiones por semana
    const mPlan = String(fila[CONFIG.COL_PLAN - 1] || '').match(/(\d+)\s*sem/i);
    const porSemana = mPlan ? Number(mPlan[1]) : 0;
    const totalPaquete = porSemana * CONFIG.SEMANAS_PAQUETE;

    let hechas = 0, estaSemana = 0, inicio = null;
    const fechasSemana = [];
    for (let c = CONFIG.COL_PRIMERA_SESION - 1; c < CONFIG.COL_ULTIMA_SESION; c++) {
      const celda = fila[c];
      // Registros antiguos: una "X" cuenta como sesión hecha (sin fecha)
      if (typeof celda === 'string' && celda.trim().toUpperCase() === 'X') { hechas++; continue; }
      const f = aFecha(celda, hoy);
      if (!f) continue;
      hechas++;
      if (!inicio || f < inicio) inicio = f;
      if (f >= inicioSemana && f <= finSemana) {
        estaSemana++;
        fechasSemana.push(fmt(f));
      }
    }

    const nota = String(fila[CONFIG.COL_NOTA_PAGO - 1] || '').trim();
    const debe = /debe|falta|saldo|abono|pendiente/i.test(nota);
    const d = { nombre, hechas, estaSemana, fechasSemana, inicio, totalPaquete, debe };

    if (totalPaquete > 0 && hechas >= totalPaquete) completados.push(nombreBonito(nombre));
    if (debe) conSaldo.push(`${nombreBonito(nombre)} (${nota})`);

    bloques.push(
      `━━━━━━━━━━━━━━━\n👤 ${nombreBonito(nombre)}` +
      (nota ? `\n🔒 Nota interna (no pegar): ${nota}` : '') +
      `\n\n${armarMensaje(d)}`
    );
  }

  const rango = `${fmt(inicioSemana)} al ${fmt(finSemana)}`;
  let cuerpo;
  if (bloques.length) {
    cuerpo =
      `RESUMEN INTERNO\n` +
      `Paquetes completados: ${completados.length ? completados.join(', ') : 'ninguno'}\n` +
      `Con saldo pendiente: ${conSaldo.length ? conSaldo.join('; ') : 'ninguno'}\n\n` +
      `MENSAJES PARA COPIAR Y PEGAR EN LOS GRUPOS\n\n${bloques.join('\n\n')}`;
  } else {
    cuerpo = `No encontré deportistas ACTIVOS.\nPestaña leída: "${hoja.getName()}"\nFilas leídas: ${datos.length}\n` +
      `Texto en B3: "${datos.length > 2 ? datos[2][CONFIG.COL_ESTADO - 1] : ''}"\n` +
      `Texto en C3: "${datos.length > 2 ? datos[2][CONFIG.COL_NOMBRE - 1] : ''}"`;
  }

  MailApp.sendEmail(
    CONFIG.EMAIL,
    `Power Peak | Mensajes semanales para padres (${rango})`,
    `Semana del ${rango}\n\n${cuerpo}`
  );
}