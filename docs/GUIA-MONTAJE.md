# Guía de montaje paso a paso (sin experiencia previa)

Meta: tener la versión 4 funcionando como **piloto** sobre una copia del Sheet, sin tocar lo que hoy usan las familias.
Tiempo: unas 2 horas la primera vez (partes 1 a 4). Luego, cada fase toma 1 o 2 sesiones de trabajo.
Necesitas: un computador (Windows o Mac), la cuenta de Google de la empresa (dueña del Sheet) y un plan de pago de Claude.

---

## PARTE 1 · Google (20 minutos)

**Paso 1. Crea una carpeta privada en Drive.**
1. Abre drive.google.com con la cuenta de la empresa.
2. Clic en **+ Nuevo → Nueva carpeta** → nómbrala `Power Peak Sistema (privado)` → Crear.
3. No la compartas con nadie por ahora.

**Paso 2. Haz la copia del Sheet.**
1. Abre el Sheet **DEPORTISTAS POWERPEAK** (el original).
2. Menú **Archivo → Hacer una copia**.
3. Nombre: `DEPORTISTAS POWERPEAK · PILOTO v4`.
4. Carpeta: elige `Power Peak Sistema (privado)`.
5. **No** marques "Compartir con las mismas personas".
6. Clic en **Crear una copia**. Se abre la copia en una pestaña nueva. Desde ahora trabajas **solo en la copia** (fíjate en el nombre arriba a la izquierda).

**Paso 3. Saca el ID del proyecto de Apps Script de la copia.**
1. En la copia: menú **Extensiones → Apps Script**. Se abre el editor con tu código v3.
2. A la izquierda, clic en el engranaje **⚙️ Configuración del proyecto**.
3. Busca **ID de secuencia de comandos** → clic en **Copiar**.
4. Pégalo en una nota (lo usarás en el paso 11).
5. En esa misma pantalla, revisa que la **zona horaria** sea `(GMT-05:00) Bogotá`. Si no, cámbiala.

**Paso 4. Activa el permiso para que Claude Code pueda subir archivos.**
1. Abre script.google.com/home/usersettings
2. Donde dice **API de Google Apps Script**, cámbialo a **Activado**.

---

## PARTE 2 · Tu computador (30 minutos)

**Paso 5. Instala Node.js** (lo necesita la herramienta que sube el código a Google).
1. Entra a nodejs.org → botón **LTS** → descarga.
2. Ábrelo y dale **Siguiente** a todo, con las opciones que vienen marcadas.

**Paso 6. Instala Git** (guarda cada versión para poder volver atrás).
- Windows: git-scm.com → Download for Windows → instala con todas las opciones por defecto.
- Mac: no hagas nada; si hace falta, el Mac te ofrecerá instalarlo solo la primera vez. Acepta.

**Paso 7. Instala la app de escritorio de Claude.**
1. Descárgala desde code.claude.com/docs/en/overview, pestaña **Desktop app** (Windows o Mac).
2. Instálala, ábrela e inicia sesión con tu cuenta de Claude.
3. Arriba verás la pestaña **Code**: ahí está Claude Code.

**Paso 8. Prepara la carpeta del proyecto.**
1. En **Documentos**, crea una carpeta llamada `PowerPeakSystem`.
2. Descarga el archivo `PowerPeakSystem_kit_v4.3.zip` del chat.
3. Descomprímelo dentro de `PowerPeakSystem` (Windows: clic derecho → Extraer todo; Mac: doble clic).
4. Revisa: al abrir `PowerPeakSystem` debes ver **directamente** `CLAUDE.md`, `LEEME.md` y las carpetas `docs`, `prototipo` y `src_v3`. Si están dentro de otra subcarpeta, muévelos un nivel arriba.

---

## PARTE 3 · Conectar Claude Code con Apps Script (Fase 0, unos 40 minutos)

**Paso 9. Abre el proyecto en Claude Code.**
1. En la app de Claude → pestaña **Code** → elige la carpeta `PowerPeakSystem`.
2. Deja el modo en el que **te pide permiso** antes de ejecutar cosas.

**Paso 10. Antes de empezar, ten a mano** el ID del paso 3.

**Paso 11. Pega este mensaje** (cambia el ID):

> Hola. Lee CLAUDE.md y docs/ESPECIFICACION.md. Vamos con la Fase 0. Instala clasp, ayúdame a iniciar sesión con mi cuenta de Google y conecta esta carpeta al proyecto de Apps Script con ID `PEGA_AQUÍ_EL_ID`, dejando los archivos en `src/`. Inicia git y haz el primer commit. Confirma que `src/` tiene el mismo código que `src_v3/`. Explícame cada paso antes de hacerlo.

**Paso 12. Qué va a pasar (no te asustes):**
1. Te pedirá permiso para ejecutar comandos como `npm install -g @google/clasp`. Léelos y dale **Permitir**.
2. Al iniciar sesión se abre el navegador: elige la cuenta de la empresa → **Permitir**. Vuelve a la app.
3. Trae el código a la carpeta `src/` y guarda el primer punto de control (commit).
4. Si aparece "User has not enabled the Apps Script API", vuelve al paso 4, espera 5 minutos y dile "inténtalo de nuevo".

**Paso 13. Prueba que todo sigue igual.**
1. En el editor de Apps Script de la **copia** → botón azul **Implementar → Implementaciones de prueba**.
2. Copia la URL que termina en `/dev` y ábrela.
3. La primera vez Google pide autorización: **Revisar permisos** → tu cuenta → si sale "Google no verificó esta app", clic en **Configuración avanzada → Ir a (nombre del proyecto)** → **Permitir**. Es normal: es tu propio código.
4. Debe verse igual que tu v3. ¡Fase 0 lista!

---

## PARTE 4 · Construir por fases (Fases 1 a 7)

**Paso 14. Decide los pendientes** (al final de `docs/ESPECIFICACION.md`, sección 6). Escríbeselos a Claude Code así: "Anota en la especificación estas decisiones: …".

**Paso 15. Para cada fase, abre una conversación nueva** en la pestaña Code (misma carpeta) y escribe:

> Lee CLAUDE.md y docs/ESPECIFICACION.md. Vamos con la Fase N. Muéstrame el plan antes de empezar.

**Paso 16. Ciclo de cada fase:**
1. Lee su plan → responde "sí" o pide cambios.
2. Él escribe el código y lo sube (`clasp push`).
3. Recarga tu URL `/dev` y haz las pruebas que te indique.
4. ¿Falla algo? Cuéntale qué hiciste, qué esperabas y qué viste (una captura ayuda).
5. ¿Funciona? Escribe: "Haz commit de esta fase".

**Paso 17. Contraseñas de administrador y analista** (cuando llegue la Fase 1):
1. Pídele: "Guíame para poner la contraseña de administrador y la de analista".
2. Te dirá qué función ejecutar en el editor de Apps Script y cómo dejarla luego en `BORRADA`.
3. Al terminar, dile: "haz clasp pull", para que tu carpeta quede igual al editor.
4. Nunca escribas contraseñas en el chat.

---

## PARTE 5 · Publicar el piloto

**Paso 18.** Cuando todas las fases estén probadas: Apps Script → **Implementar → Nueva implementación** → tipo **Aplicación web** →
- Ejecutar como: **Yo**
- Quién tiene acceso: **Cualquier persona** (así los deportistas entran solo con su código, sin cuenta de Google)
- **Implementar** → copia la URL que termina en `/exec`. Esa es la del piloto para el equipo.

**Paso 19.** Para cambios futuros: se hacen y prueban en `/dev`. Cuando estén listos, Implementar → Gestionar implementaciones → editar → **Nueva versión**. La URL `/exec` no cambia.

---

## Reglas de oro
- Trabaja siempre en la **copia**. Revisa el nombre del Sheet antes de copiar un ID.
- No edites el código en el navegador mientras trabajas con Claude Code. Si lo haces, dile después "haz clasp pull".
- Si algo se daña: "vuelve a como estaba en el último commit".
- Una fase por conversación. Si una conversación se hace muy larga, abre otra y di "seguimos con la Fase N, lee CLAUDE.md".
