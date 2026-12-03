# Power Peak Performance System v4 — Especificación

Versión de la demo aprobada: **4.3** (`prototipo/demo-v4.3.html`). Fecha: 1 de diciembre de 2026.
Base técnica: Google Apps Script como aplicación web, ligada a una copia del Sheet **DEPORTISTAS POWERPEAK**.

---

## 1. Perfiles y permisos

| Función | Deportista | Preparador | Analista | Administrador |
|---|---|---|---|---|
| Ingreso | Código (+ clave opcional) | Código (+ clave opcional) | Correo + contraseña | Correo + contraseña |
| Estado de su plan y foto de perfil | ✔ (solo el suyo) | — | — | — |
| Agendar / cancelar sus sesiones | ✔ | — | — | — |
| Informe de rendimiento | Solo el suyo, **todas sus evaluaciones** (decisión Fase 6), con filtro de fechas; líneas fijas sin botones (tendencia, promedio, inicial, actual); sin PDF, sin tabla; manual sin fórmulas | Completo, todos los deportistas | Completo, todos | Completo, todos |
| Ver pagos y valores | — | Solo si el administrador le da el permiso "Ver pagos" (estado del pago y saldo) | — | ✔ |
| Su agenda y su disponibilidad | — | ✔ (solo lo suyo) | — | ve y controla todo |
| Marcar asistió / no asistió / cancelada | — | ✔ (solo sus sesiones, una vez) | — | ✔ (puede corregir) |
| Devolver una sesión descontada | — | — | — | ✔ (con motivo) |
| Registrar / editar evaluaciones | — | ✔ | ✔ | ✔ |
| Filtrar deportistas y baremos | — | — | ✔ | — |
| Modalidades y posiciones (catálogo) | — | — | ✔ | — |
| Planes, pagos, tarifas, cuentas | — | — | — | ✔ |
| Perfiles y accesos (crear, editar, activar, códigos y claves) | — | — | — | ✔ |
| Registro de cambios | — | — | — | ✔ |

Administradores y analistas (decisión del 2 de diciembre de 2026): ingresan con **correo + contraseña**. Las cuentas viven en la pestaña ADMINISTRADORES y el administrador las crea, edita y desactiva en Perfiles y accesos (sección "Administradores y analistas"). Puede haber varios administradores; el REGISTRO DE CAMBIOS anota el nombre de quién hizo cada cambio. La contraseña (mínimo 8 caracteres, con letras y números) se guarda solo como hash con sal. Para ponerla o recuperarla se envía un código de 6 números al correo (vale 15 minutos; 6 horas si es una cuenta nueva). La primera cuenta se crea desde el editor con `PL_crearAdministrador()`. Mientras no exista ninguna cuenta con contraseña para ese rol, siguen sirviendo las contraseñas antiguas (`PL_configurarClave()` / `PL_configurarClaveAnalista()`). Bloqueo de 10 minutos tras 5 intentos fallidos por correo. No se puede desactivar al último administrador activo ni a uno mismo. Códigos de deportista y preparador: formato real `PP-001-K7X4` / `PF-001-X7K2` (los códigos cortos `d1`, `p1` son solo de la demo). Clave opcional de 4–8 números, guardada como hash.

---

## 2. Hojas del Sheet (copia)

Existentes (se conservan):
- **BASE DE DATOS** (encabezados en la fila 4). Se agregan columnas al final: `ID EVALUACIÓN`, `FECHA FIN EVALUACIÓN`, `NOTAS EVALUACIÓN`, `LATERALIDAD`, `10 METROS`, `15 METROS`, `20 METROS`, `30 METROS`, `REGISTRADO POR`, `EDITADO POR`, `SEXO` (Fase 6, D5). El encoder usa los bloques ya existentes `C-1…C-6` / `V-1…V-6` (bloque 1 = sentadilla, bloque 2 = press banco). La columna `FOTO` guarda el enlace de Drive de la foto de perfil.
- **ACCESOS**: `NOMBRE`, `CÓDIGO`, `ESTADO DEL CÓDIGO`, `DOCUMENTO` + se agregan `ID DEPORTISTA`, `PREPARADOR HABITUAL`, `CLAVE HASH`, `SAL`.
- **PLAN DEPORTIVO**: queda como histórico. Ver decisión pendiente D4.

Nuevas:
| Hoja | Columnas |
|---|---|
| PREPARADORES | ID · NOMBRE · NOMBRE CORTO · CÓDIGO · ESTADO · CLAVE HASH · SAL · CORREO · VER PLAN (SÍ por defecto) · VER PAGOS (NO por defecto) |
| DISPONIBILIDAD | PREPARADOR ID · DÍA (1=lun…7=dom) · HORA (6…20) |
| AGENDA | ID · DEPORTISTA ID · PREPARADOR ID · PLAN ID · INICIO (fecha y hora) · ESTADO (reservada / asistio / noasistio / cancelada / cancelada_a_tiempo) · NOTA · EXTRA (sí/no) · DEVUELTA (sí/no) · MOTIVO DEVOLUCIÓN · CREADA · ACTUALIZADA POR |
| PLANES | ID · DEPORTISTA ID · TIPO (PERSO/SEMI) · SESIONES POR SEMANA · TOTAL SESIONES · VALOR · ESTADO PAGO (PAGADO/ABONO/PENDIENTE) · ABONO · MÉTODO (Efectivo/Transferencia) · CUENTA · FECHA PAGO · ESTADO PLAN (POR_ACTIVAR/ACTIVO/FINALIZADO/VENCIDO/ANULADO) · INICIO · VENCE · SEMANAS EXTENDIDAS · NOTA · SESIONES TOMADAS ANTES (las ya usadas antes de la v4; la llena la migración) · SOLICITUD · SOLICITUD ESTADO (PENDIENTE/ACEPTADA/RECHAZADA) · SOLICITUD FECHA · SOLICITUD RESPUESTA |
| TARIFAS | TIPO · 1 POR SEMANA · 2 POR SEMANA · 3 POR SEMANA |
| CUENTAS | TITULAR · ACTIVA |
| CATÁLOGO | MODALIDAD · POSICIÓN |
| REGISTRO DE CAMBIOS | FECHA · QUIÉN · ROL · ACCIÓN · DEPORTISTA · MOTIVO |
| ADMINISTRADORES | ID · CORREO · NOMBRE · ROL (ADMINISTRADOR/ANALISTA) · ESTADO · CLAVE HASH · SAL · CREADA |

Fotos de perfil: carpeta de Drive "Power Peak · Fotos deportistas". El servidor recibe la imagen ya recortada (320×320 JPG), la guarda y escribe el enlace en `FOTO`.

---

## 3. Reglas de negocio (todas validadas en el servidor)

### Planes y pagos
- Paquete = 4 semanas × sesiones por semana (1, 2 o 3). Tipos: Personalizado (PERSO) y Semipersonalizado (SEMI).
- Al registrar un pago, el valor se propone desde TARIFAS y se puede editar.
- Método: Efectivo o Transferencia; si es transferencia, se elige la cuenta (Anderson, Wilson, Leonardo, Juan José; la lista se edita en Ajustes).
- Todo pago nuevo queda **POR ACTIVAR** (se acumulan). Si el deportista no tiene plan activo, se puede activar de una vez.
- Activar: se elige la fecha de inicio (entre hace 7 días y dentro de 30) y **vence a los 30 días**. Solo un plan activo a la vez.
- No se activa un plan con pago PENDIENTE sin abono. Con ABONO sí, y el deportista ve un aviso amable de pago pendiente (sin montos).
- Extender vigencia: +1 o +2 semanas, con motivo obligatorio; queda en el plan y en el registro.
- Un plan pasa a **FINALIZADO** cuando se descuentan todas sus sesiones y a **VENCIDO** cuando pasa la fecha de vencimiento (las sesiones no usadas se pierden; las reservas futuras se cancelan).
- Estado del deportista: activo (tiene plan ACTIVO) · por activar (solo planes por activar) · inactivo (tuvo planes) · sin plan.
- Detalles de la Fase 2 (2 de diciembre de 2026): tarifas vacías permitidas (el valor se escribe a mano); quitar una cuenta la deja `ACTIVA = NO` (los pagos anteriores la conservan; agregarla de nuevo la reactiva); el saldo se registra con método y cuenta y el plan queda PAGADO; solo se anula un plan POR ACTIVAR; el activador diario `PL_revisarPlanes` (se instala con `PL_instalarRevisionPlanes`) pasa a VENCIDO los planes vencidos y a FINALIZADO los que usaron todas sus sesiones. D2: el plan acumulado se activa a mano. Hasta la Fase 3 las sesiones tomadas = `SESIONES TOMADAS ANTES`.
- Migración (`PL_migrarPlanesRevisar` → `PL_migrarPlanesEscribir`): de cada deportista se copia solo su paquete actual de PLAN DEPORTIVO; se salta a quien no está en ACCESOS, a quien ya tiene planes en la app y a quien ya fue migrado.

### Agenda
- Sesiones de 1 hora, entre 6:00 a. m. y 9:00 p. m. Disponibilidad semanal repetitiva por preparador.
- Cupo por preparador y hora: **1** (ver decisión D1 para SEMI).
- Solo se reserva dentro de la vigencia del plan activo y si quedan sesiones.
- Máximo semanal = sesiones por semana del plan. Si se pasa, se permite como **sesión extra** (el deportista confirma) y se descuenta del paquete como de otra semana.
- Choques: dentro de un `LockService`, se relee la AGENDA antes de guardar; si el cupo ya se tomó, el segundo recibe "Otro deportista acaba de reservar este cupo".
- Cancelación del deportista: con **12 horas o más** se elimina, libera el cupo y no se descuenta. Con menos de 12 horas el botón está deshabilitado y se muestra la vía de WhatsApp para causas justificadas.
- Preparador: marca asistió / no asistió (solo cuando la sesión ya empezó) o cancelada; no puede modificar una sesión ya marcada. No asistió = se descuenta.
- Administrador: puede corregir cualquier marca y **devolver** una inasistencia (motivo obligatorio).
- Conteo del estado del plan: reservadas · asistidas · descontadas (asistidas + inasistencias no devueltas) · canceladas a tiempo · devueltas · restantes (total − descontadas − reservadas).
- Detalles de la Fase 4 (2 de diciembre de 2026):
  - Corregir una sesión ya marcada (solo el administrador) pide motivo; devolver también. Motivos: mínimo 5 letras, hasta 300.
  - Si una devolución o corrección deja un plan FINALIZADO con sesiones libres y sigue vigente, vuelve a ACTIVO (si el deportista no tiene otro plan activo).
  - Pasar una sesión a cancelada borra su evento de Google Calendar y avisa al preparador por correo.
  - Permisos del preparador (Perfiles y accesos): "Ver estado del plan" (por defecto sí: en la agenda ve "quedan N sesiones · vence el…" y un aviso "Avísale" si le quedan 2 o menos o vence en 7 días o menos) y "Ver pagos" (por defecto no: estado del pago y saldo; nunca método ni cuenta). El analista nunca ve pagos.
  - Plan VENCIDO con sesiones sin usar: el deportista ve una alerta durante 30 días y puede escribir por qué no las usó. El administrador ve la alerta en Planes y pagos y decide: reactivar +1 o +2 semanas (contadas desde hoy o desde el vencimiento, lo que sea más tarde; el plan vuelve a ACTIVO) o no extender (el deportista ve la respuesta). Las reservas canceladas al vencer no vuelven.
- Agenda del administrador y del preparador: lista o semana en columnas; navegación de 8 semanas atrás a 22 semanas adelante (~5 meses), botón Hoy e "ir a la semana del…".

### Evaluaciones
- Se registran por secciones: Antropometría · Saltabilidad · Fuerza prensil · Fuerza–velocidad (encoder, hasta 6 cargas por ejercicio) · Velocidad y aceleración (5, 10, 15, 20, 30 m) · Perfil deportivo (modalidad y posición del catálogo, lateralidad, club, PF).
- Fecha de inicio y de fin; los gráficos usan la de inicio. Más de 5 días entre ambas pide confirmación; más de 14 no se permite. Fechas futuras no.
- Editar: solo cambian las secciones marcadas; el resto queda igual.
- Rangos válidos (ejemplos): CMJ 3–100 cm, peso 15–200 kg, talla 1–2,3 m, 5 m 0,6–3 s; los tiempos deben aumentar con la distancia; encoder: carga 1–400 kg, velocidad 0,05–3 m/s.
- Las columnas con fórmulas de BASE DE DATOS (índices, % de contribución, RESULT.) se llenan copiando la fórmula de la fila anterior.
- Detalles de la Fase 5 (2 de diciembre de 2026):
  - Servidor en `src/PL_Evaluaciones.gs`. Una evaluación nueva = una fila nueva debajo de la última fila con nombre (si esa fila ya tiene fórmulas copiadas hacia abajo, se usa y se conservan). Se escribe por nombre de encabezado (fila 4); el nombre va en `COLUMNA 1` (o columna A) igual que en ACCESOS o como ya estaba en BASE DE DATOS.
  - Fórmulas: se copian en formato R1C1 de la fila con fórmulas más cercana por encima, junto con el formato. Un campo vacío nunca borra una fórmula.
  - `ID EVALUACIÓN` = `EV-00001`, `EV-00002`…; las filas viejas sin ID reciben uno cuando alguien las edita. `REGISTRADO POR` y `EDITADO POR` = "nombre · aaaa-mm-dd".
  - Al editar, el formulario marca las secciones que ya tienen datos; solo se escriben las marcadas. El REGISTRO DE CAMBIOS anota qué cambió (por ejemplo "CMJ (cm): 30 → 32").
  - Talla en metros (1–2,3). Encoder ordenado por carga; si la hoja no tiene columnas C-n/V-n suficientes, avisa.
  - PF encargado: se elige de los preparadores activos; una evaluación vieja conserva su texto (por ejemplo "WILSON"). Lateralidad: Diestro, Zurdo, Ambidiestro.
  - CATÁLOGO: una fila con MODALIDAD y POSICIÓN vacía es la modalidad; una fila con las dos es una posición. Quitar borra esas filas. La primera vez (pestaña vacía) `PL_prepararHojasV4` la llena con las modalidades y posiciones que ya hay en BASE DE DATOS. Se compara sin tildes ni mayúsculas y se guarda con la escritura del catálogo.
  - El analista ve el menú Informe · Evaluaciones · Modalidades y posiciones (sin pagos). Los tiempos de 10–30 m se ven en la lista de evaluaciones; el informe los usará en la Fase 6.

### Informe
- Deportista (decisión del dueño, 2 de diciembre de 2026, Fase 6): recibe del servidor **todas** sus evaluaciones (solo las suyas, solo con plan activo y sin montos de pago). Ve el filtro de fechas (Todas / Primera + última / Última / Rango) y la pestaña Récords y consistencia. No tiene botones de líneas de análisis: en los gráficos de una sola prueba ve **fijas** la tendencia, el promedio, la línea **inicial** (su primera medida de la selección) y la línea **actual** (su última medida); no ve banda ±1 DE ni mejor marca. Los gráficos con varias series (saltos comparados, izquierda/derecha, tiempos, encoder, componentes) no llevan líneas. Sin pestañas Estado del plan y Tabla, sin exportar PDF. Manual en lenguaje sencillo, sin fórmulas (también el texto del índice peso–salto y de la consistencia).
- Preparador, analista y administrador: informe completo v3 (todas las funciones), con buscador de deportista.
- Desde la Fase 6 el informe muestra también lateralidad y sexo en las etiquetas, los tiempos de 10, 15, 20 y 30 m (gráfico "Tiempos de carrera" y uno por distancia cuando hay 2 o más registros) y los tiempos en la tabla.

### Analista: filtrar deportistas y baremos
- Filtros: modalidad, posición, lateralidad, estado del plan, rangos de edad, peso y talla; selección de variables.
- Usa la última medición de cada variable por deportista.
- Baremos del grupo filtrado: n, media, DE, mínimo, máximo, corte "sobresaliente" (media + 1 DE en la dirección buena) y "por debajo" (media − 1 DE). En tiempos y asimetrías, menos es mejor. Aviso: con menos de 20 deportistas por grupo los baremos son orientativos.
- Listado ordenable con celdas coloreadas; comparación de un deportista contra el grupo (valor, media, percentil, clasificación).
- Detalles de la Fase 6 (2 de diciembre de 2026):
  - Menú del analista: FILTRAR DEPORTISTAS (`src/PL_Filtro.gs`, `PL_filtroDatos`, solo rol analista). El servidor entrega por deportista con al menos una evaluación la última medición de cada variable (con su fecha), modalidad, posición, lateralidad, sexo y el estado del plan (activo, por activar, inactivo, sin plan). Nunca valores ni pagos. Los filtros y los baremos se calculan en la página (cambiar un filtro es instantáneo).
  - Filtros: modalidad, posición, lateralidad, **sexo**, estado del plan, rangos de edad, peso y talla.
  - Variables: edad, peso, talla, IMC, SJ, CMJ, ABK, salto horizontal, prensil izq./der., asimetría prensil, asimetría CMJ unipodal, 5, 10, 15, 20 y 30 m. Edad, peso, talla e IMC no se califican. IMC = último peso ÷ última talla².
  - DE muestral (n − 1). Los cortes y los colores necesitan 3 o más datos. Percentil = % del grupo que el deportista supera (empates cuentan la mitad; en "menos es mejor" se invierte).
  - Clasificación: Sobresaliente (≥ 1 DE mejor que la media), Por debajo del grupo (≥ 1 DE peor), En la media; "Grupo muy pequeño" con menos de 3 datos.

### Búsqueda (en todo el sistema)
Coincide por inicio de nombre o apellido, por texto contenido, por código o documento, sin importar tildes ni mayúsculas, y tolera un error de tipeo (una letra de más, de menos, cambiada o dos letras invertidas).

---

## 4. Datos, seguridad y crecimiento
- **El Sheet es la base de datos y se actualiza solo**: toda reserva, cancelación, asistencia, pago, plan, evaluación, foto o persona creada en la app se escribe en su pestaña. Nadie edita esas pestañas a mano.
- **Carpeta privada**: el Sheet vive en la carpeta de Drive `Power Peak Sistema (privado)`, compartida solo con el dueño y quien él decida. La app se implementa como "Ejecutar como: Yo", así nadie más necesita acceso al Sheet.
- **Protección**: las pestañas que maneja la app (ACCESOS, PREPARADORES, DISPONIBILIDAD, AGENDA, PLANES, TARIFAS, CUENTAS, CATÁLOGO, REGISTRO DE CAMBIOS) quedan protegidas para que solo el dueño pueda editarlas.
- **Copias de seguridad**: un activador diario (madrugada) copia el Sheet a `Power Peak Sistema (privado)/Respaldos` y conserva los últimos 30. Opcional: exportación semanal a Excel (.xlsx) en la misma carpeta.
- **Archivo anual**: cada 1 de enero, un activador mueve las filas de AGENDA y REGISTRO DE CAMBIOS de años anteriores a pestañas `AGENDA 2026`, `REGISTRO 2026`, etc. Las consultas del deportista leen solo la agenda vigente.
- **Rendimiento**: cada función lee solo las filas que necesita y usa `CacheService` para tarifas, catálogo, preparadores y disponibilidad. Objetivo: cada pantalla responde en menos de 3 segundos.
- **Capacidad**: pensado para ~100 deportistas durante 2 o más años (≈30.000 filas de agenda en 2 años, ~5 % del límite de un Sheet). Si se superan varios cientos de deportistas activos o se vende a otros clubes, migrar a una base de datos (Firebase o Supabase); el diseño por hojas con ID facilita esa migración.

## 5. Fases de construcción

| Fase | Contenido | Prueba de cierre |
|---|---|---|
| 0 | Copia del Sheet en carpeta privada, proyecto Apps Script, clasp, git; activador de copia diaria | `clasp push` funciona, la v3 abre igual y aparece la primera copia en Respaldos |
| 1 | Hojas nuevas, 4 perfiles, ingreso con código + clave, PREPARADORES, Perfiles y accesos, buscador | Entran los 4 perfiles; un código desactivado no entra |
| 2 | Planes y pagos, tarifas, cuentas, activación, extensión, migración inicial desde PLAN DEPORTIVO | Registrar pago → activar → el deportista ve su plan |
| 3 | Disponibilidad, calendario del deportista, reservas, extra, choques, cancelación 12 h | Dos reservas simultáneas: la segunda se bloquea |
| 4 | Asistencia, devoluciones, estado del plan, registro de cambios | Los conteos cuadran con la AGENDA |
| 5 | Evaluaciones por secciones escritas en BASE DE DATOS, catálogo de modalidades | Una evaluación nueva aparece en el informe |
| 6 | Informe del deportista (todas sus evaluaciones, líneas fijas); filtros y baremos del analista; SEXO | El deportista solo recibe lo suyo (todas sus evaluaciones, sin pagos) y no tiene botones de análisis |
| 7 | Foto de perfil en Drive, protección de pestañas, archivo anual, pulido, pruebas completas, publicación | Lista de pruebas de la demo, en la copia |

---

## 6. Decisiones pendientes
- **D1** Cupos por hora en planes SEMI (hoy 1).
- **D2** ¿El plan acumulado se activa solo al terminar el actual, o a mano (hoy a mano)?
- **D3** ¿El preparador ve el informe de todos los deportistas o solo de los suyos? (hoy: todos).
- ~~**D4**~~ **Decidida (2 de diciembre de 2026):** el correo de los sábados se eliminó por completo. PLAN DEPORTIVO queda solo como histórico y fuente de la migración inicial a PLANES (Fase 2).
- ~~**D5**~~ **Decidida (2 de diciembre de 2026):** se agrega SEXO (Masculino / Femenino) a la evaluación, en Perfil deportivo; columna `SEXO` al final de BASE DE DATOS (la agrega `PL_prepararHojasV4`). Es opcional; las evaluaciones viejas quedan sin dato hasta que alguien las edite. El analista filtra por sexo.
- **D6** Número de WhatsApp de Power Peak (`PL_WHATSAPP`).
