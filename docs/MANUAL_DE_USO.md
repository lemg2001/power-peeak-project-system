# Power Peak Project System · Manual de uso

Versión 4 · Performance Lab · diciembre de 2026

Este manual explica cómo usar la plataforma con cada perfil y trae, al final, la **lista de pruebas** para comprobar que todo funciona antes de compartirla con los atletas.

---

## 1. Lo básico

### Los enlaces
- **Enlace general**: abre la **portada** con los módulos (Performance Lab, Functional Lab, PT Lab y PPP Store). Hoy solo Performance Lab está activo; los demás dicen "PRÓXIMAMENTE".
- **Enlace para atletas**: el mismo enlace con `?modulo=performance` al final. Entra directo al ingreso de Performance Lab.
- **/dev** = versión de prueba (solo la ves tú). **/exec** = versión publicada (la que usan todos). Todo se prueba primero en /dev.

### Los 4 perfiles
| Perfil | Cómo ingresa | Para qué |
|---|---|---|
| Administrador | Correo electrónico + contraseña | Maneja todo: planes, pagos, perfiles, permisos, agenda |
| Analista de rendimiento | Correo electrónico + contraseña | Evaluaciones, informes, filtros y baremos |
| Preparador físico | Su código (ej. `PF-001-X7K2`) y, si la puso, su clave | Su agenda, asistencia, disponibilidad, evaluaciones |
| Atleta | Su código (ej. `PP-001-K7X4`) y, si la puso, su clave | Su plan, agendar sesiones, su informe |

Lo que cada perfil puede ver y hacer lo decide el administrador en **Permisos** (ver 3.7).

### Cómo ingresar (todos)
1. En la portada, toca **Performance Lab**.
2. En **Ingresar como**, elige tu perfil.
3. Escribe tu **correo electrónico o código** y pulsa **Siguiente**.
4. Si hace falta, aparece el segundo paso: la **contraseña** (administrador y analista) o la **clave** (atleta o preparador físico que la pusieron).
5. ¿Olvidaste la contraseña? (administrador y analista) → **¿Olvidaste tu contraseña o tienes un código?** → te llega un código de 6 números al correo (vale 15 minutos) → escribes el código y tu contraseña nueva.

### El menú de la izquierda
- Está organizado en grupos que se abren y cierran (Rendimiento, Agenda, Administración, Mi cuenta…).
- En el celular se abre con el botón **☰** de arriba a la izquierda.
- Arriba del menú ves tu **foto y tu nombre**: tócalos para ir a **Mi perfil**.
- Abajo está **Salir**.
- La sesión se cierra sola después de **20 minutos sin uso**.

### Buscar un atleta
En todos los lugares donde se elige un atleta, el campo es un **desplegable con búsqueda**: escribe parte del nombre, el código o el documento (sin importar tildes) y elige de la lista con el mouse o con las flechas y Enter.

### Mi perfil (todos los perfiles)
Menú → **Mi cuenta → Mi perfil** (el atleta: **Mi espacio → Mi perfil**).
- **Foto**: toca el círculo → elige una imagen → arrástrala para encuadrarla y usa la barra para acercar → **Guardar foto**.
- **Administrador y analista**: cambian su nombre y su contraseña (escribiendo la actual). El correo lo cambia un administrador en Perfiles y accesos.
- **Preparador físico**: cambia su nombre, nombre corto, correo (para el calendario) y su clave de 4 a 8 números.
- **Atleta**: ve su nombre, código y preparador habitual; pone, cambia o quita su clave de 4 a 8 números.
- 5 intentos con la contraseña o clave actual equivocada → hay que esperar 10 minutos.

---

## 2. Reglas que la plataforma hace cumplir sola

- **Plan**: dura 30 días (4 semanas) desde que se activa. Tiene un número de sesiones por semana (1, 2 o 3). Las sesiones no usadas en ese tiempo se vencen.
- **Agendar**: solo con plan activo, dentro de la vigencia y si quedan sesiones. Sesiones de 1 hora entre 6:00 a. m. y 9:00 p. m., según la disponibilidad de cada preparador físico.
- **Sesión extra**: si el atleta ya completó sus sesiones de la semana, puede agendar otra confirmando que se descuenta de su paquete como si fuera de otra semana.
- **Cupos por hora**: hasta **3 atletas** por hora con cada preparador físico, en Personalizado y en Semipersonalizado (el administrador lo cambia en Ajustes).
- **Horarios compartidos**: si ya hay alguien agendado, la casilla se ve **dorada con +1, +2…**; antes de confirmar se ve la **edad y la disciplina** de quienes ya están, nunca su nombre.
- **Cancelar**: hasta **12 horas antes**, sin descuento y el cupo queda libre. Con menos de 12 horas ya no se puede cancelar desde la app; si no asiste se descuenta. Con causa justificada, el atleta escribe por WhatsApp (+57 312 785 9293) y el administrador puede devolver la sesión.
- **Choques**: si dos atletas reservan el mismo último cupo al mismo tiempo, el segundo recibe "Otro atleta acaba de reservar este cupo".
- **Todo cambio importante** queda en la pestaña **REGISTRO DE CAMBIOS** del Sheet (fecha, quién, rol, acción, atleta, motivo).

---

## 3. Administrador

Menú: **Rendimiento** (Informe, Evaluaciones) · **Agenda** (Sesiones, Disponibilidad) · **Administración** (Planes y pagos, Perfiles y accesos, Permisos, Ajustes) · **Mi cuenta** (Mi perfil).

### 3.1 Informe de rendimiento
1. Rendimiento → **Informe**.
2. Elige el atleta en el desplegable de arriba (escribe para buscar).
3. Usa las subsecciones del menú: Informe completo, Resumen, Récords y consistencia, Estado del plan, Antropometría, Saltos, Índice peso–salto, Fuerza y asimetrías, Velocidad, Fuerza–velocidad, Tabla, Manual de interpretación.
4. Filtro de fechas: Todas / Primera + última / Última / Rango.
5. En los gráficos puedes activar líneas de análisis (tendencia, promedio, banda ±1 DE, mejor marca…).
6. **Exportar PDF** para enviarle el informe al atleta.

### 3.2 Evaluaciones
1. Rendimiento → **Evaluaciones** → elige el atleta.
2. Crea una evaluación nueva o edita una existente. Se llena **por secciones** (perfil deportivo con modalidad, posición, lateralidad y sexo; antropometría; saltos; fuerza; velocidad 5–30 m; encoder).
3. Cada sección se guarda sola en BASE DE DATOS. Si un valor es raro, la app avisa antes de guardar.
4. La evaluación aparece de inmediato en el informe.

### 3.3 Agenda
- **Sesiones**: la semana de todos los preparadores físicos (o filtra por uno). Toca una sesión para marcar **Asistió / No asistió / Cancelada**. El administrador puede corregir una marca ya hecha y **devolver una sesión** descontada (con motivo).
- **Disponibilidad**: elige el preparador físico y marca sus horas fijas de cada semana.

### 3.4 Planes y pagos
1. Administración → **Planes y pagos**.
2. **+ Registrar pago**: atleta, tipo (Personalizado / Semipersonalizado), sesiones por semana, valor (se propone con la tarifa), estado del pago (Pagado / Abono / Pendiente), método (Efectivo / Transferencia y cuenta), fecha. Puedes activarlo de una vez o dejarlo "por activar".
3. En cada plan:
   - **Activar plan** (si quedó por activar; eliges la fecha de inicio).
   - **Extender +1 / +2 semanas** (con motivo).
   - **Registrar pago del saldo** (abonos o pendientes).
   - **Anular** (con motivo).
   - **Devolver sesión (cortesía)**.
4. **Planes vencidos con sesiones sin usar**: el atleta explica el motivo desde su app; tú decides **Reactivar +1 / +2 semanas** o **No extender**.

### 3.5 Perfiles y accesos
- **+ Atleta**, **+ Preparador físico**, **+ Administrador / analista**.
- En cada persona: **Editar**, **Código nuevo** (el anterior deja de servir), **Activar / Desactivar** (un código desactivado no entra), **Planes** (atleta).
- Preparador físico: permisos **Ver plan** (sí por defecto) y **Ver pagos** (no por defecto; nunca ve método ni cuenta).
- Administradores y analistas: se crea la cuenta y se **envía un código** al correo para que pongan su contraseña (vale 6 horas). No se puede desactivar al último administrador ni a uno mismo.

### 3.6 Ajustes
- **Tarifas por tipo de plan** (1, 2 o 3 por semana).
- **Cuentas de destino de transferencias**.
- **Cupos por hora** (Personalizado y Semipersonalizado, de 1 a 10).

### 3.7 Permisos
1. Administración → **Permisos**.
2. Arriba, por **perfil completo** (Analista, Preparador físico, Atleta): enciende o apaga cada permiso y guarda.
3. Abajo, **excepciones por persona**: elige a alguien y pon cada permiso en *Como el perfil*, *Sí* o *No*.
4. Se aplica en la siguiente acción de esa persona.

| Perfil | Permisos editables |
|---|---|
| Analista | Ver informe · Registrar y editar evaluaciones · Filtrar atletas y baremos · Editar modalidades y posiciones · Cambiar su foto |
| Preparador físico | Ver informe · Ver el informe de **todos** los atletas (si no, solo los suyos) · Evaluaciones · Su agenda y asistencia · Su disponibilidad · Cambiar su foto |
| Atleta | Ver su informe · Ver Récords y consistencia · Agendar · Cancelar · Cambiar su foto |

---

## 4. Analista de rendimiento

Menú: **Rendimiento** (Informe, Evaluaciones, Filtrar atletas, Modalidades y posiciones) · **Mi cuenta**. No ve pagos ni valores.

- **Informe** y **Evaluaciones**: igual que el administrador (3.1 y 3.2).
- **Filtrar atletas**: filtra por modalidad, posición, lateralidad, sexo, estado del plan y rangos de edad, peso y talla; elige variables. Ves los **baremos** del grupo (n, media, DE, mínimo, máximo, cortes "Sobresaliente" y "Por debajo"), la lista ordenable con colores y la comparación de un atleta contra el grupo (percentil y clasificación). Con menos de 20 atletas los baremos son orientativos.
- **Modalidades y posiciones**: agrega o quita modalidades y sus posiciones (las listas que se usan en Evaluaciones).

---

## 5. Preparador físico

Menú: **Rendimiento** (Informe, Evaluaciones) · **Agenda** (Mi agenda, Mi disponibilidad, Mi correo) · **Mi cuenta**.

- **Mi agenda**: tus sesiones de la semana. Después de cada sesión márcala **Asistió / No asistió / Cancelada** (una sola vez; si te equivocas, el administrador la corrige).
- **Mi disponibilidad**: marca las horas en que atiendes cada semana. Los atletas solo pueden agendar en esas horas.
- **Mi correo**: si pones tu correo, cada sesión que te agenden llega como invitación a tu Google Calendar.
- **Informe** y **Evaluaciones**: como el administrador. Si el administrador te quitó "ver todos", solo ves a tus atletas (los que te tienen como preparador habitual o han tenido sesiones contigo).
- Pagos: solo si el administrador te dio "Ver pagos" (estado y saldo, nunca método ni cuenta).

---

## 6. Atleta

Menú: **Mi espacio** (Inicio, Agendar sesión, Informe de rendimiento, Mi perfil).

- **Inicio**: tu plan (tipo, frecuencia, inicio, vencimiento), tus sesiones (disponibles, reservadas, asistidas, descontadas, restantes) y **Mis sesiones reservadas** con el botón **Cancelar sesión** (hasta 12 horas antes).
- **Agendar sesión**:
  1. Muévete por semanas con ‹ ›. Filtra por preparador físico (★ = tu preparador habitual) o deja "Todos".
  2. Casillas: **azul con P** = libre · **dorada con +1, +2** = compartida (ya hay atletas) · **✓** = tu sesión · rayada = ocupada · oscura = fuera de tu plan.
  3. Toca una casilla, revisa los datos (en las compartidas ves edad y disciplina de quien ya está), escribe una nota si quieres y **CONFIRMAR**.
  4. Si tu plan es **personalizado**, lo normal es entrenar solo, pero puedes elegir un horario compartido si quieres entrenar con alguien.
- **Informe de rendimiento**: **todas** tus evaluaciones, con filtro de fechas y Récords y consistencia. En los gráficos ves fijas la tendencia, el promedio, tu primera medida y tu última medida.
- **Plan vencido o inactivo**: la app te lo dice. Si te quedaron sesiones sin usar, puedes explicar el motivo para que el administrador decida si amplía la vigencia.
- **Ayuda**: el botón de WhatsApp te escribe directo a Power Peak.

---

## 7. Lista de pruebas (hazla en /dev antes de publicar)

Marca cada casilla cuando el resultado sea el esperado. Si algo sale distinto, toma una captura.

### A. Preparación (una sola vez, en el editor)
- [ ] `clasp push` sin errores.
- [ ] Ejecutar **PL_prepararHojasV4** (archivo PL_Hojas) → existen las pestañas PERMISOS y AJUSTES, y la columna FOTO en ACCESOS, ADMINISTRADORES y PREPARADORES.
- [ ] Ejecutar **PL_protegerPestanas** (PL_Mantenimiento) → registro "✅ Pestañas protegidas".
- [ ] Ejecutar **PL_instalarArchivoAnual** (PL_Mantenimiento) → registro "✅ Archivo anual programado".
- [ ] Ejecutar **PL_configurarFavicon** (PL_Favicon) → registro "✅ Ícono listo".

### B. Portada e ingreso
- [ ] El enlace /dev abre la portada: logo con la P, "SYSTEM", 4 módulos; 3 con "PRÓXIMAMENTE" que no se pueden tocar.
- [ ] La pestaña del navegador muestra el ícono de la P y el título "Power Peak Project System · Performance Lab".
- [ ] /dev con `?modulo=performance` al final abre directo el ingreso.
- [ ] El fondo del ingreso muestra líneas azules que se mueven y cambian de lugar.
- [ ] Atleta sin clave: código → Siguiente → entra directo.
- [ ] Administrador: correo → Siguiente → pide contraseña → entra.
- [ ] Contraseña equivocada 5 veces → avisa que espere 10 minutos.
- [ ] Un código desactivado no entra.

### C. Administrador
- [ ] Menú con Rendimiento, Agenda, Administración y Mi cuenta; en el celular se abre con ☰.
- [ ] Informe: buscar un atleta escribiendo parte del nombre → se ve su informe; recorrer las subsecciones; exportar PDF.
- [ ] Evaluaciones: crear una evaluación de prueba → aparece en el informe y en BASE DE DATOS.
- [ ] Planes y pagos: registrar un pago con "activar" → el atleta ve su plan activo.
- [ ] Extender +1 semana → la fecha de vencimiento se corre 7 días.
- [ ] Registrar un abono y luego el saldo → el estado pasa a Pagado.
- [ ] Perfiles y accesos: crear un atleta de prueba → aparece con su código; desactivarlo → no puede entrar; activarlo de nuevo.
- [ ] Agenda → Disponibilidad: marcar horas a un preparador físico → el atleta las ve para agendar.
- [ ] Ajustes → Cupos por hora: muestra 3 y 3; cambiar y volver a dejarlos.
- [ ] Permisos: quitar "Agendar sesiones" al perfil Atleta → el atleta ya no ve Agendar; devolverlo.
- [ ] Permisos: excepción a una persona → solo cambia para ella.
- [ ] Mi perfil: subir foto → aparece arriba del menú; cambiar nombre; cambiar contraseña y volver a ingresar con la nueva.
- [ ] REGISTRO DE CAMBIOS (pestaña del Sheet): aparecen las acciones anteriores con tu nombre.

### D. Analista
- [ ] Entra con correo y contraseña; no ve Planes, pagos ni valores en ningún lugar.
- [ ] Informe y Evaluaciones funcionan.
- [ ] Filtrar atletas: aplicar filtros (ej. modalidad y sexo) → cambian la lista y los baremos.
- [ ] Modalidades y posiciones: agregar una de prueba → aparece en Evaluaciones; quitarla.
- [ ] Mi perfil: foto y contraseña.

### E. Preparador físico
- [ ] Entra con su código (y clave si la tiene).
- [ ] Mi disponibilidad: guardar horas.
- [ ] Mi agenda: ve las sesiones que le agendaron; marcar una pasada como Asistió → ya no puede cambiarla (el administrador sí).
- [ ] Mi correo: poner su correo → la siguiente sesión que le agenden le llega a Google Calendar.
- [ ] Mi perfil: foto, nombre corto y clave; salir y entrar → pide la clave.
- [ ] (Permiso) Quitarle "ver todos" → en Informe solo ve a sus atletas.

### F. Atleta
- [ ] Inicio: ve su plan y sus números; sin montos ni datos de pago.
- [ ] Agendar: reservar una hora libre → aparece en "Mis sesiones reservadas" y en la agenda del preparador físico.
- [ ] Agendar más sesiones que las de su semana → pide confirmar "sesión extra".
- [ ] Horario compartido: con otro atleta, ver la casilla dorada +1 con edad y disciplina (sin nombre).
- [ ] Cancelar una sesión con más de 12 horas → se libera y no se descuenta.
- [ ] Una sesión a menos de 12 horas → no deja cancelar y muestra el botón de WhatsApp.
- [ ] Informe: ve solo lo suyo, todas sus evaluaciones, sin botones de análisis, sin PDF ni tabla.
- [ ] Mi perfil: subir foto; poner clave → al volver a entrar la pide; quitarla.
- [ ] Atleta sin plan activo → la app se lo explica y no lo deja agendar.

### G. Choques y seguridad
- [ ] Dos personas (dos celulares) reservan el último cupo al mismo tiempo → solo una lo logra; la otra ve "Otro atleta acaba de reservar este cupo".
- [ ] Dejar la app 20 minutos sin tocar → se cierra la sesión.
- [ ] Intentar editar a mano una pestaña protegida con otra cuenta de Google → no deja (solo tú puedes).

### H. Para publicar (cuando todo lo anterior esté ✔)
- [ ] Implementar → Gestionar implementaciones → editar la publicada → **Versión nueva** → Implementar.
- [ ] Abrir el enlace /exec y repetir rápido B y F con un atleta real.
- [ ] Compartir con los atletas el enlace /exec con `?modulo=performance` al final.

---

## 8. Si algo falla
- **"Sesión expirada"**: vuelve a ingresar.
- **"La app está ocupada"**: espera unos segundos y repite (alguien estaba guardando al mismo tiempo).
- **No ves un menú**: revisa en Permisos si ese perfil o esa persona lo tiene apagado.
- **Cambios que no aparecen en /dev**: recarga con F5. Si subiste con `clasp push`, recarga también la pestaña del editor antes de guardar ahí (si guardas en una pestaña vieja del editor, se borra lo subido).
- **Algo raro**: toma una captura de pantalla y mira la pestaña REGISTRO DE CAMBIOS; envíale ambas a Claude.
