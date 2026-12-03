# Power Peak Performance System — instrucciones para Claude Code

## Quién trabaja aquí
- El dueño del proyecto es nuevo en programación. Responde **siempre en español**, explica paso a paso y en lenguaje sencillo.
- Antes de cambiar algo grande, resume el plan en 3–5 líneas y espera su "sí".
- Al terminar cada cambio, di exactamente cómo probarlo (qué perfil, qué código, qué pantalla).

## Qué es
Aplicación web en **Google Apps Script** ligada al Google Sheet **DEPORTISTAS POWERPEAK** (trabajamos sobre una **COPIA**, nunca sobre el original en uso).
- `src/PL_Codigo.gs`: servidor. Toda regla y todo permiso se valida aquí.
- `src/PL_Index.html`: la página (HTML + CSS + JS en un solo archivo).
- `src_v3/`: versión 3 que hoy funciona en producción. Es la referencia: **no se pierde nada de lo que ya hace** (contraseña de administrador con `PL_configurarClave`, códigos PP-001-K7X4 en ACCESOS, pantallas de plan inactivo / sin plan / pago pendiente, informe completo con todos sus gráficos, récords, consistencia, PDF y marca de agua).
- `prototipo/demo-v4.3.html`: demo aprobada por el dueño. Es la referencia de **aspecto y comportamiento** de la v4. Ábrela en el navegador para ver cómo debe quedar cada pantalla.
- `docs/ESPECIFICACION.md`: reglas, roles, hojas y fases. **Léela antes de cada fase.**

## Reglas de trabajo
1. Trabaja por fases (ver la especificación). Una fase a la vez; al final de cada una, el dueño prueba en la copia del Sheet.
2. Nunca confíes en la página: cada función que la página llama (`google.script.run`) revisa la sesión (token), el rol y los datos.
3. Cada perfil recibe del servidor **solo** lo que le corresponde (el deportista: solo lo suyo — todas sus evaluaciones, sin pagos, con líneas de análisis fijas y sin botones —; el analista: nada de pagos; el preparador: pagos solo si el administrador le da el permiso "Ver pagos", y nunca método ni cuenta).
   - Desde la Fase 7, en pantalla se dice **Atleta** y **Preparador físico** (los encabezados del Sheet no cambian). Lo que cada perfil puede hacer lo edita el administrador (pestaña PERMISOS, `src/PL_Permisos.gs`): toda función nueva que llama la página va así: `pl_permiso_(pl_exigir_(token, [roles]), 'clave')`.
4. Escrituras en hojas con `LockService` (evita dos reservas del mismo cupo).
5. Todo cambio importante queda en la hoja **REGISTRO DE CAMBIOS** (fecha, quién, rol, acción, deportista, motivo).
6. Lee las columnas por **nombre de encabezado**, nunca por número fijo (la hoja puede cambiar de orden).
7. Fechas en zona horaria `America/Bogota`.
8. Textos que vienen de la hoja se muestran escapados (nunca como HTML).
9. Después de cada cambio: `clasp push`, y el dueño prueba con **Implementar → Implementaciones de prueba** (no toca la versión publicada).
10. Haz commit de git al terminar cada paso que funcione, con un mensaje claro en español.

## Comandos
- Subir cambios a Apps Script: `clasp push`
- Traer cambios hechos en el editor web: `clasp pull`
- Abrir el proyecto en el navegador: `clasp open-script` (en versiones antiguas de clasp: `clasp open`)
