// Pruebas de la Fase 7 (permisos editables, cupos por hora, foto de perfil, archivo anual y protección de pestañas) con hojas simuladas. Uso: node prueba_fase7.js <ruta al kit>
const fs=require('fs'),crypto=require('crypto');const R=process.argv[2];
let src='';fs.readdirSync(R+'/src').filter(f=>f.endsWith('.gs')).forEach(f=>src+=fs.readFileSync(R+'/src/'+f,'utf8')+'\n');
function hojaDe(nombre,data){const F={};const H={_d:data,_F:F,getName:()=>nombre,getLastColumn:()=>Math.max(0,...data.map(f=>f.length)),getLastRow:()=>{let n=data.length;while(n>0&&!(data[n-1]||[]).some(x=>x!==''&&x!=null))n--;for(const k in F){const r=+k.split(',')[0];if(r>n)n=r}return n},getMaxColumns:()=>60,getMaxRows:()=>1000,
 getDataRange:()=>({getValues:()=>{const n=H.getLastRow(),w=H.getLastColumn(),out=[];for(let i=0;i<n;i++){const r=(data[i]||[]).slice();while(r.length<w)r.push('');out.push(r.map(x=>x===undefined?'':x))}return out}}),appendRow:f=>data.push(f.slice()),insertColumnsAfter(){},insertRowsAfter(){H._ins=(H._ins||0)+1},setFrozenRows(){},
 deleteRow:r=>{data.splice(r-1,1)},getProtections:()=>H._prot?[H._prot]:[],protect:()=>{const p={ed:["otro@x.com","dueno@x.com"],dom:true,d:"",w:true,setDescription(d){p.d=d;return p},setWarningOnly(v){p.w=v;return p},addEditor(u){if(p.ed.indexOf(u.getEmail())<0)p.ed.push(u.getEmail());return p},getEditors:()=>p.ed.map(e=>({getEmail:()=>e})),removeEditors(l){const q=l.map(x=>x.getEmail());p.ed=p.ed.filter(e=>q.indexOf(e)<0);return p},canDomainEdit:()=>p.dom,setDomainEdit(v){p.dom=v;return p},remove(){H._prot=null}};H._prot=p;return p},
 getRange:(r,c,nr,nc)=>{nr=nr||1;nc=nc||1;const cells=fn=>{const out=[];for(let i=0;i<nr;i++){const row=[];for(let j=0;j<nc;j++)row.push(fn(r+i,c+j));out.push(row)}return out};
  const o={getValues:()=>cells((a,b)=>{const f=data[a-1]||[];return f[b-1]===undefined?'':f[b-1]}),
  getValue:()=>o.getValues()[0][0],setValue:v=>o.setValues([[v]]),
  getFormulasR1C1:()=>cells((a,b)=>F[a+','+b]||''),getFormulas:()=>cells((a,b)=>F[a+','+b]?'=A1':''),
  setFormulasR1C1(v){v.forEach((f,i)=>f.forEach((x,j)=>{F[(r+i)+','+(c+j)]=x;while(data.length<r+i)data.push([]);data[r-1+i][c-1+j]='(calculado)'}));return o},
  copyTo(){H._copias=(H._copias||0)+1},
  clearContent(){for(let i=0;i<nr;i++)for(let j=0;j<nc;j++){if(data[r-1+i])data[r-1+i][c-1+j]=""}return o},setValues(v){if(v.length!==nr||v.some(f=>f.length!==nc))throw new Error('setValues: tamaño distinto al rango');v.forEach((f,i)=>{while(data.length<r+i)data.push([]);f.forEach((x,j)=>{data[r-1+i][c-1+j]=x;delete F[(r+i)+','+(c+j)]})});return o},setNumberFormat(){return o},setFontWeight(){return o},setBackground(){return o},setFontColor(){return o}};return o}};return H}
const cacheM={},props={};let triggers=[];
global.CacheService={getScriptCache:()=>({get:k=>cacheM[k]||null,put:(k,v)=>cacheM[k]=v,remove:k=>delete cacheM[k]})};
global.PropertiesService={getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>props[k]=v})};
global.LockService={getScriptLock:()=>({waitLock(){},tryLock:()=>true,releaseLock(){}})};
global.CORREOS=[];global.MailApp={sendEmail(o){CORREOS.push(o)}};
global.CAL={falla:false,cals:[],seq:0};
const calDe=(n)=>{const c={n,id:'cal'+(CAL.cals.length+1),ev:{},getId:()=>c.id,getName:()=>n,
 createEvent(t,i,f,o){const id='ev'+(++CAL.seq);c.ev[id]={t,i,f,o,id,borrado:false};return{getId:()=>id}},
 getEventById(id){const e=c.ev[id];return e&&!e.borrado?{deleteEvent(){e.borrado=true}}:null}};CAL.cals.push(c);return c};
global.CalendarApp={getCalendarById:id=>CAL.cals.find(c=>c.id===id)||null,getCalendarsByName:n=>CAL.cals.filter(c=>c.n===n),createCalendar:n=>calDe(n)};
global.Session={getScriptTimeZone:()=>'America/Bogota',getEffectiveUser:()=>({getEmail:()=>'dueno@x.com'})};
const tb={newTrigger:h=>{const t={h,cfg:[]};const b={timeBased:()=>b,everyDays:()=>b,onMonthDay:d=>{t.cfg.push('dia'+d);return b},atHour:x=>{t.cfg.push('h'+x);return b},inTimezone:()=>b,create:()=>{triggers.push(t);return t}};return b}};
global.ScriptApp=Object.assign(tb,{getProjectTriggers:()=>triggers.map(t=>({_t:t,getHandlerFunction:()=>t.h})),deleteTrigger(x){triggers=triggers.filter(t=>t!==x._t)}});
global.Utilities={getUuid:()=>crypto.randomUUID(),DigestAlgorithm:{},Charset:{},
 formatDate:(d,tz,f)=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).map(x=>[x.type,x.value]));return f.replace('yyyy',p.year).replace('MM',p.month).replace('dd',p.day).replace('HH',p.hour).replace('mm',p.minute)},
 computeDigest:(a,s)=>[...crypto.createHash('sha256').update(s,'utf8').digest()].map(b=>b>127?b-256:b),
 newBlob:(bytes,type,name)=>({bytes,type,name}),base64Decode:s=>[...Buffer.from(s,'base64')],base64Encode:b=>Buffer.from(b.map(x=>x&255)).toString('base64')};
// Google Drive simulado: el Sheet ('SS') está en la carpeta "Power Peak Sistema"
global.DRV={F:{},fold:{},n:0};
const it=x=>{let d=!x;return{hasNext:()=>!d,next:()=>{d=true;return x}}};
const mkF=(b,par)=>{const id='f'+(++DRV.n)+'aaaaaaaaaaaaaaaaaaaaaaaa';const f={b,par,t:false,getId:()=>id,getSize:()=>b.bytes.length,getBlob:()=>({getContentType:()=>b.type,getBytes:()=>b.bytes}),getThumbnail:()=>null,setTrashed(v){f.t=v},getParents:()=>it(par)};DRV.F[id]=f;return f};
const sis={getName:()=>'Power Peak Sistema',getFoldersByName:nm=>it(DRV.fold[nm]),createFolder:nm=>DRV.fold[nm]={getName:()=>nm,createFile:b=>mkF(b,DRV.fold[nm])}};
global.DriveApp={getFileById:id=>{if(id==='SS')return{getParents:()=>it(sis)};if(!DRV.F[id])throw new Error('no existe');return DRV.F[id]}};
const LOGS=[];global.Logger={log:m=>{LOGS.push(m);if(process.env.V)console.log('   [log] '+m)}};
// Luis tiene como preparador habitual a PF-001 (para D3)
const acc=[['NOMBRE','CÓDIGO','ESTADO DEL CÓDIGO','DOCUMENTO','ID DEPORTISTA','PREPARADOR HABITUAL','CLAVE HASH','SAL'],
 ['ANA PEREZ GOMEZ','PP-001-AAAA','ACTIVO','','DEP-001','','',''],['Luis Torres','PP-002-BBBB','ACTIVO','','DEP-002','PF-001','',''],
 ['Marta Ruiz','PP-003-CCCC','ACTIVO','','DEP-003','','',''],['Pedro Gil','PP-004-DDDD','ACTIVO','','DEP-004','','','']];
const ENC=['COLUMNA 1','FECHA DE EVALUACIÓN','EDAD','PESO','TALLA','SJ','CMJ','5 METROS','MODALIDAD DEPORTIVA','POSICIÓN EN CAMPO','PF ENCARGADO','FOTO','SEXO'];
const filaBD=o=>ENC.map(k=>o[k]===undefined?'':o[k]);
const D_=s=>new Date(s+'T17:00:00Z');
const bd=[[],[],[],ENC,
 filaBD({'COLUMNA 1':'Ana Perez Gomez','FECHA DE EVALUACIÓN':D_('2026-03-01'),EDAD:19,PESO:58,CMJ:28,'MODALIDAD DEPORTIVA':'Fútbol'}),
 filaBD({'COLUMNA 1':'Luis Torres','FECHA DE EVALUACIÓN':D_('2026-09-01'),EDAD:22,PESO:70,CMJ:35,'MODALIDAD DEPORTIVA':'Voleibol'}),
 filaBD({'COLUMNA 1':'Marta Ruiz','FECHA DE EVALUACIÓN':D_('2026-05-01'),EDAD:17,PESO:55,CMJ:26,'MODALIDAD DEPORTIVA':'Fútbol'}),
 filaBD({'COLUMNA 1':'Pedro Gil','FECHA DE EVALUACIÓN':D_('2026-05-01'),EDAD:16,PESO:62,CMJ:33,'MODALIDAD DEPORTIVA':'Fútbol',FOTO:'https://drive.google.com/file/d/viejaFotoV3aaaaaaaaaaaaaaaa/view'})];
// 2 filas del REGISTRO del año pasado y 1 de este año
const reg=[['FECHA','QUIÉN','ROL','ACCIÓN','DEPORTISTA','MOTIVO'],[D_('2025-03-10'),'X','Administrador','viejo 1','',''],[D_('2025-12-30'),'X','Administrador','viejo 2','',''],[D_('2026-01-05'),'X','Administrador','nuevo','','']];
const prepD=[['ID','NOMBRE','NOMBRE CORTO','CÓDIGO','ESTADO','CLAVE HASH','SAL','CORREO'],['PF-001','Wilson Palacios','Wilson','PF-001-AAAA','ACTIVO','','','w@x.com'],['PF-002','Carla Mena','Carla','PF-002-BBBB','ACTIVO','','','c@x.com']];
const hojas={ACCESOS:hojaDe('ACCESOS',acc),'BASE DE DATOS':hojaDe('BASE DE DATOS',bd),'REGISTRO DE CAMBIOS':hojaDe('REGISTRO DE CAMBIOS',reg),PREPARADORES:hojaDe('PREPARADORES',prepD)};
global.SpreadsheetApp={CopyPasteType:{PASTE_FORMAT:'f'},ProtectionType:{SHEET:'SHEET'},getActiveSpreadsheet:()=>({getId:()=>'SS',getSpreadsheetTimeZone:()=>'America/Bogota',getSheetByName:k=>hojas[k]||null,insertSheet:k=>{hojas[k]=hojaDe(k,[]);return hojas[k]}})};
global.HOY='2026-12-02';global.NOW=Date.UTC(2026,11,2,17,0);
eval(src+`
pl_hoy_=()=>HOY;pl_ahoraMs_=()=>NOW;
let fallas=0;const ok=(t,c)=>{if(!c)fallas++;console.log((c?'✔':'✘ FALLA')+' '+t)};
const tok=(r,extra)=>pl_crearSesion_(Object.assign({r:r,legado:true},extra||{}),100);
const tA=tok('A',{n:'Leonardo'}),tN=tok('N',{n:'Ana Analista',id:'ADM-002'}),tP1=tok('P',{id:'PF-001'}),tP2=tok('P',{id:'PF-002'});
const tD=[null,tok('D',{id:'DEP-001',k:'ana perez gomez'}),tok('D',{id:'DEP-002',k:'luis torres'}),tok('D',{id:'DEP-003',k:'marta ruiz'}),tok('D',{id:'DEP-004',k:'pedro gil'})];
const err=f=>{try{f();return ''}catch(e){return e.message}};
const REG=()=>hojas['REGISTRO DE CAMBIOS']._d.filter(f=>f.some(x=>x!=='')),ultReg=()=>REG()[REG().length-1];
const encDe=n=>hojas[n]._d[0];
const filasDe=n=>hojas[n]._d.slice(1).filter(f=>f.some(x=>x!==''&&x!=null));

// ================= hojas nuevas =================
PL_prepararHojasV4();
ok('Se crean las pestañas PERMISOS y AJUSTES con sus encabezados',encDe('PERMISOS').join()==='PERFIL,PERMISO,VALOR'&&encDe('AJUSTES').join()==='CLAVE,VALOR');
ok('ACCESOS recibe la columna FOTO',encDe('ACCESOS').indexOf('FOTO')>=0);
ok('Nombres nuevos de los perfiles: Atleta y Preparador físico',PL_NOMBRES_ROL.D==='Atleta'&&PL_NOMBRES_ROL.P==='Preparador físico');

// ================= permisos =================
const mpD=PL_misPermisos(tD[1]);
ok('Por defecto el atleta puede todo lo suyo (informe, récords, agendar, cancelar, foto)',mpD.rol==='D'&&['inf','rec','agendar','cancelar','foto'].every(k=>mpD.p[k]===true));
ok('El administrador no tiene lista de permisos (siempre puede todo)',JSON.stringify(PL_misPermisos(tA).p)==='{}');
ok('Solo el administrador lee y guarda permisos (los demás → SIN_PERMISO)',[tN,tP1,tD[1]].every(t=>err(()=>PL_permisosLeer(t))==='SIN_PERMISO'&&err(()=>PL_permisosGuardar(t,'D',{rec:false}))==='SIN_PERMISO'));
let L=PL_permisosLeer(tA);
ok('La pantalla de permisos trae catálogo, perfiles y personas de cada perfil',L.ok&&L.cat.N.length===5&&L.cat.P.length===6&&L.cat.D.length===5&&L.personas.D.length===4&&L.personas.P.length===2&&L.personas.D[0].n==='Ana Perez Gomez');
ok('Perfil o persona que no existe → no guarda',!PL_permisosGuardar(tA,'X',{inf:false}).ok&&!PL_permisosGuardar(tA,{rol:'D',id:'DEP-999'},{rec:false}).ok);
let r=PL_permisosGuardar(tA,'D',{rec:false,agendar:true});
ok('Quitar Récords a todo el perfil Atleta: 1 cambio (agendar ya era SÍ, no se escribe)',r.ok&&/1 cambio/.test(r.msg)&&filasDe('PERMISOS').length===1&&filasDe('PERMISOS')[0].join()==='ATLETA,rec,NO');
ok('Queda en el REGISTRO: "Cambió permisos de todo el perfil Atleta"',/Cambió permisos de todo el perfil Atleta: Ver Récords y consistencia en su informe: NO/.test(ultReg()[3]));
ok('Guardar lo mismo otra vez → "No había cambios"',PL_permisosGuardar(tA,'D',{rec:false}).msg==='No había cambios.');
ok('El cambio se aplica de inmediato (se borra la caché)',PL_misPermisos(tD[1]).p.rec===false&&PL_misPermisos(tD[2]).p.rec===false);
r=PL_permisosGuardar(tA,{rol:'D',id:'dep-002'},{rec:true});
ok('Excepción por persona: Luis sí ve Récords aunque el perfil no',r.ok&&PL_misPermisos(tD[2]).p.rec===true&&PL_misPermisos(tD[1]).p.rec===false&&/Luis Torres/.test(ultReg()[4]));
ok('La pantalla muestra la excepción de Luis',PL_permisosLeer(tA).excep['DEP-002'].rec===true);
PL_permisosGuardar(tA,{rol:'D',id:'DEP-002'},{rec:null});
ok('Quitar la excepción (Como el perfil) → Luis vuelve a lo del perfil',PL_misPermisos(tD[2]).p.rec===false&&/según el perfil/.test(ultReg()[3]));
PL_permisosGuardar(tA,'D',{rec:true});
// atleta sin agendar / cancelar / informe / foto
PL_permisosGuardar(tA,{rol:'D',id:'DEP-004'},{agendar:false,cancelar:false,inf:false,foto:false});
ok('Atleta sin permiso de agendar: PL_reservar → SIN_PERMISO',err(()=>PL_reservar(tD[4],'PF-001','2026-12-03 07:00',''))==='SIN_PERMISO');
ok('Atleta sin permiso de cancelar: PL_cancelarReserva → SIN_PERMISO',err(()=>PL_cancelarReserva(tD[4],'AG-000001'))==='SIN_PERMISO');
ok('Atleta sin permiso de informe: PL_getData → SIN_PERMISO',err(()=>PL_getData(tD[4]))==='SIN_PERMISO');
ok('Atleta sin permiso de foto: PL_fotoGuardar → SIN_PERMISO',err(()=>PL_fotoGuardar(tD[4],'data:image/jpeg;base64,AAAA'))==='SIN_PERMISO');
PL_permisosGuardar(tA,{rol:'D',id:'DEP-004'},{agendar:null,cancelar:null,inf:null,foto:null});
ok('Al quitar las excepciones Pedro recupera todo',Object.values(PL_misPermisos(tD[4]).p).every(v=>v===true));
// analista
PL_permisosGuardar(tA,'N',{inf:false,eva:false,fil:false,cat:false});
ok('Analista sin permisos: informe, evaluaciones, filtro y catálogo → SIN_PERMISO',['PL_getData','PL_evalInicio','PL_filtroDatos'].every(fn=>err(()=>eval(fn)(tN))==='SIN_PERMISO')&&err(()=>PL_evalGuardar(tN,'x','CMJ','30'))==='SIN_PERMISO'&&err(()=>PL_catalogo(tN,'add','Tenis',''))==='SIN_PERMISO');
ok('Analista sin informe tampoco ve fotos',err(()=>PL_fotoVer(tN,'DEP-001'))==='SIN_PERMISO');
ok('El administrador nunca pierde permisos (informe y evaluaciones)',err(()=>PL_getData(tA))===''&&err(()=>PL_evalInicio(tA))==='');
PL_permisosGuardar(tA,'N',{inf:true,eva:true,fil:true,cat:true});
ok('Analista con permisos de nuevo: ve el informe',PL_getData(tN).length===4);
// preparador físico
PL_permisosGuardar(tA,'P',{agenda:false,disp:false});
ok('Preparador físico sin agenda ni disponibilidad → SIN_PERMISO',err(()=>PL_agendaSemana(tP1,''))==='SIN_PERMISO'&&err(()=>PL_dispGuardar(tP1,'',['4-7']))==='SIN_PERMISO');
PL_permisosGuardar(tA,'P',{agenda:true,disp:true});

// ================= cupos por hora (D1) =================
ok('Cupos por defecto: Personalizado 3, Semipersonalizado 3',JSON.stringify(pl_cupos_())==='{"PERSO":3,"SEMI":3}'&&pl_cabe_('PERSO',['PERSO','PERSO'],pl_cupos_())&&!pl_cabe_('PERSO',['PERSO','PERSO','PERSO'],pl_cupos_()));
const C={PERSO:1,SEMI:3};
ok('pl_cabe_: semipersonalizado cabe con 0, 1 o 2 semis; no con 3',pl_cabe_('SEMI',[],C)&&pl_cabe_('SEMI',['SEMI'],C)&&pl_cabe_('SEMI',['SEMI','SEMI'],C)&&!pl_cabe_('SEMI',['SEMI','SEMI','SEMI'],C));
ok('pl_cabe_: personalizado solo en hora vacía; un semi no entra donde hay un personalizado',pl_cabe_('PERSO',[],C)&&!pl_cabe_('PERSO',['SEMI'],C)&&!pl_cabe_('SEMI',['PERSO'],C));
ok('pl_cabe_: si el administrador sube Personalizado a 3, caben 3 personalizados',pl_cabe_('PERSO',['PERSO','PERSO'],{PERSO:3,SEMI:3})&&!pl_cabe_('PERSO',['PERSO','PERSO','PERSO'],{PERSO:3,SEMI:3}));
ok('Cupos: 0, 11 o texto → rechazado; los demás perfiles → SIN_PERMISO',!PL_cuposGuardar(tA,{PERSO:0,SEMI:3}).ok&&!PL_cuposGuardar(tA,{PERSO:1,SEMI:11}).ok&&!PL_cuposGuardar(tA,{PERSO:'x',SEMI:3}).ok&&[tN,tP1,tD[1]].every(t=>err(()=>PL_cuposGuardar(t,{PERSO:1,SEMI:3}))==='SIN_PERMISO'));
ok('PL_ajustesLeer entrega los cupos para la pantalla Ajustes',PL_ajustesLeer(tA).cupos.SEMI===3);
// 4 atletas semipersonalizados, una sola hora disponible (jueves 3 dic, 7 a. m.)
['DEP-001','DEP-002','DEP-003','DEP-004'].forEach(d=>PL_planRegistrar(tA,{dep:d,tipo:'SEMI',freq:2,valor:'90000',pago:'PAGADO',fPago:'2026-12-01',metodo:'Efectivo',activar:true,ini:'2026-12-01'}));
PL_dispGuardar(tA,'PF-001',['4-7']);
const H7='2026-12-03 07:00';
const rs=[1,2,3].map(i=>PL_reservar(tD[i],'PF-001',H7,''));
ok('3 atletas semipersonalizados reservan la misma hora con el mismo preparador físico',rs.every(x=>x.ok));
ok('Para el 4.º atleta la hora aparece llena',PL_agendaDeportista(tD[4]).ocupados.indexOf('PF-001|'+H7)>=0);
r=PL_reservar(tD[4],'PF-001',H7,'');
ok('El 4.º atleta no puede reservar: "Otro atleta acaba de reservar este cupo"',!r.ok&&r.ocupado&&/Otro atleta/.test(r.msg));
r=PL_cuposGuardar(tA,{PERSO:3,SEMI:4});
ok('El administrador sube Semipersonalizado a 4 y queda en el REGISTRO',r.ok&&pl_cupos_().SEMI===4&&/Semipersonalizado 3 → 4/.test(ultReg()[3])&&filasDe('AJUSTES').length===2);
const AG4=PL_agendaDeportista(tD[4]),cp=AG4.comp['PF-001|'+H7];
ok('Horario compartido: el 4.º atleta ve edad y disciplina de los 3 agendados',AG4.ocupados.indexOf('PF-001|'+H7)<0&&cp&&cp.map(x=>x.e+' '+x.m).join()==='17 Fútbol,19 Fútbol,22 Voleibol'&&AG4.plan.tipoK==='SEMI');
ok('Horario compartido: nunca llegan nombres ni IDs de los otros atletas',!/Ana|Luis|Marta|DEP-00[123]|PP-00/.test(JSON.stringify(AG4.comp)));
ok('Un horario sin nadie no aparece como compartido',Object.keys(AG4.comp).length===1);
ok('Ahora el 4.º atleta sí reserva',PL_reservar(tD[4],'PF-001',H7,'').ok);
PL_cuposGuardar(tA,{PERSO:3,SEMI:3});
ok('Guardar de nuevo no duplica filas en AJUSTES',filasDe('AJUSTES').length===2&&pl_cupos_().SEMI===3);

// ================= D3: preparador físico sin "ver todos" =================
ok('Con el permiso "todos" (por defecto) el preparador físico ve a los 4 atletas',PL_getData(tP1).length===4);
// Marta tiene una sesión con PF-002 (no con PF-001)
pl_escribirFila_(hojas.AGENDA,hojas.AGENDA.getLastRow()+1,{'ID':'AG-000090','DEPORTISTA ID':'DEP-003','PREPARADOR ID':'PF-002','PLAN ID':'','INICIO':'2026-11-20 09:00','ESTADO':'asistio'});pl_agOlvidar_();
PL_permisosGuardar(tA,'P',{infTodos:false});
const vP1=PL_getData(tP1).map(a=>a.n).sort().join(),vP2=PL_getData(tP2).map(a=>a.n).sort().join();
ok('Sin "todos": Wilson ve solo a sus atletas (Luis es habitual; Ana, Marta y Pedro tienen sesión con él)',vP1==='Ana Perez Gomez,Luis Torres,Marta Ruiz,Pedro Gil');
ok('Sin "todos": Carla ve solo a Marta (tuvo una sesión con ella)',vP2==='Marta Ruiz');
PL_permisosGuardar(tA,{rol:'P',id:'PF-002'},{infTodos:true});
ok('Excepción: Carla vuelve a ver a todos',PL_getData(tP2).length===4);
PL_permisosGuardar(tA,'P',{infTodos:true});PL_permisosGuardar(tA,{rol:'P',id:'PF-002'},{infTodos:null});

// ================= foto de perfil =================
const jpg=n=>'data:image/jpeg;base64,'+Buffer.alloc(n,7).toString('base64');
ok('El administrador con la contraseña anterior (sin cuenta) no puede poner foto: se le explica',(r=>!r.ok&&/cuenta/.test(r.msg))(PL_fotoGuardar(tA,jpg(100))));
ok('Foto que no es JPEG o mal formada → rechazada',!PL_fotoGuardar(tD[1],'data:image/png;base64,AAAA').ok&&!PL_fotoGuardar(tD[1],'hola').ok&&!PL_fotoGuardar(tD[1],'data:image/jpeg;base64,<b>').ok);
ok('Foto de más de 300 KB → rechazada',/pesa demasiado/.test(PL_fotoGuardar(tD[1],jpg(301*1024)).msg));
ok('Sin foto todavía: el informe de Ana dice foto=false',PL_getData(tD[1])[0].foto===false);
r=PL_fotoGuardar(tD[1],jpg(2000));
const cF=encDe('ACCESOS').indexOf('FOTO'),fA=()=>hojas.ACCESOS._d[1][cF];
ok('Ana guarda su foto: queda el enlace de Drive en ACCESOS → FOTO',r.ok&&/^https:\\/\\/drive\\.google\\.com\\/file\\/d\\/f\\d+a+\\/view$/.test(fA()));
const carpeta=DRV.fold['Power Peak · Fotos atletas'];
const idA1=pl_fotoIdDe_(fA());
ok('La foto queda en la carpeta "Power Peak · Fotos atletas" junto al Sheet, con nombre de archivo claro',!!carpeta&&DRV.F[idA1].par===carpeta&&DRV.F[idA1].b.name==='DEP-001 · Ana Perez Gomez.jpg');
ok('Queda en el REGISTRO: "Cambió su foto de perfil"',/Cambió su foto de perfil/.test(ultReg()[3])&&ultReg()[2]==='Atleta');
ok('Ahora el informe dice foto=true (y no manda el enlace de Drive)',PL_getData(tD[1])[0].foto===true&&!/drive\\.google/.test(JSON.stringify(PL_getData(tD[1]))));
const vA=PL_fotoVer(tN,'DEP-001');
ok('El analista ve la foto de Ana como imagen incrustada',vA.ok&&vA.data===jpg(2000));
ok('El atleta solo ve SU foto aunque pida la de otro',PL_fotoVer(tD[1],'DEP-002').data===jpg(2000)&&PL_fotoVer(tD[2],'DEP-001').data==='');
ok('PL_getResumen trae la foto y si puede cambiarla',(x=>x.fotoData===jpg(2000)&&x.puedeFoto===true)(PL_getResumen(tD[1])));
r=PL_fotoGuardar(tD[1],jpg(3000));
ok('Al cambiar la foto, la anterior va a la papelera y se ve la nueva',r.ok&&DRV.F[idA1].t===true&&PL_fotoVer(tA,'DEP-001').data===jpg(3000));
// foto vieja de la v3 (BASE DE DATOS → FOTO), fuera de la carpeta de fotos
DRV.F['viejaFotoV3aaaaaaaaaaaaaaaa']={par:sis,t:false,getSize:()=>5,getBlob:()=>({getContentType:()=>'image/png',getBytes:()=>[1,2,3,4,5]}),getParents:()=>it(sis),setTrashed(v){this.t=v}};
CacheService.getScriptCache().remove('pl_mapaFotos');
ok('Si no tiene foto en ACCESOS se usa la de BASE DE DATOS (v3)',PL_fotoVer(tA,'DEP-004').data==='data:image/png;base64,'+Buffer.from([1,2,3,4,5]).toString('base64'));
PL_fotoGuardar(tD[4],jpg(1000));
ok('Al cambiarla, la foto de la v3 NO se borra (no está en la carpeta de fotos)',DRV.F['viejaFotoV3aaaaaaaaaaaaaaaa'].t===false&&PL_fotoVer(tA,'DEP-004').data===jpg(1000));
ok('Foto que no se puede leer → vacío, sin error',pl_fotoData_('noexisteaaaaaaaaaaaaaaaaaaa')==='');

// ================= archivo anual =================
const ag=hojas.AGENDA,nAg0=filasDe('AGENDA').length;
const planA=pl_leerPlanes_().find(p=>p.dep==='DEP-001').id;
pl_escribirFila_(ag,ag.getLastRow()+1,{'ID':'AG-000091','DEPORTISTA ID':'DEP-002','PREPARADOR ID':'PF-001','PLAN ID':'PLA-0900','INICIO':'2025-11-10 07:00','ESTADO':'asistio'});
pl_escribirFila_(ag,ag.getLastRow()+1,{'ID':'AG-000092','DEPORTISTA ID':'DEP-003','PREPARADOR ID':'PF-001','PLAN ID':'','INICIO':'2025-12-15 08:00','ESTADO':'no_asistio'});
pl_escribirFila_(ag,ag.getLastRow()+1,{'ID':'AG-000093','DEPORTISTA ID':'DEP-001','PREPARADOR ID':'PF-001','PLAN ID':planA,'INICIO':'2025-12-30 07:00','ESTADO':'asistio'});
pl_agOlvidar_();
const res=PL_archivarAnio();
const idsAg=()=>filasDe('AGENDA').map(f=>f[0]).join();
ok('AGENDA: las 2 sesiones de 2025 de planes ya terminados pasan a "AGENDA 2025"',hojas['AGENDA 2025']&&filasDe('AGENDA 2025').map(f=>f[0]).join()==='AG-000091,AG-000092'&&encDe('AGENDA 2025').join()===encDe('AGENDA').join());
ok('AGENDA: la sesión de 2025 de un plan ACTIVO se queda (cuenta para ese plan), y las de 2026 también',idsAg().indexOf('AG-000093')>=0&&filasDe('AGENDA').length===nAg0+1&&idsAg().indexOf('AG-000091')<0);
ok('REGISTRO: las 2 filas de 2025 pasan a "REGISTRO 2025"; las de 2026 se quedan',filasDe('REGISTRO 2025').map(f=>f[3]).join()==='viejo 1,viejo 2'&&!REG().some(f=>/viejo/.test(f[3]))&&REG().some(f=>f[3]==='nuevo'));
ok('El archivo queda anotado en el REGISTRO',/Archivó filas de años anteriores: 2 sesiones → AGENDA 2025 · 2 filas → REGISTRO 2025/.test(ultReg()[3])&&res.length===2);
ok('Las reservas siguen funcionando después de archivar',PL_agendaDeportista(tD[1]).mias.length>=1&&pl_leerAgenda_().some(a=>a.id==='AG-000093'));
const nReg=REG().length;
ok('Ejecutarlo otra vez no mueve nada ni escribe en el REGISTRO',PL_archivarAnio().length===0&&REG().length===nReg&&filasDe('AGENDA 2025').length===2);
PL_instalarArchivoAnual();PL_instalarArchivoAnual();
const tr=triggers.filter(t=>t.h==='PL_archivarAnio');
ok('Activador del archivo: uno solo (aunque se instale 2 veces), el día 1 de cada mes a las 2 a. m.',tr.length===1&&tr[0].cfg.join()==='dia1,h2');

// ================= protección de pestañas =================
PL_protegerPestanas();
const prot=PL_HOJAS_PROTEGIDAS.filter(n=>hojas[n]);
ok('Las pestañas de la app quedan protegidas: solo el dueño las edita',prot.length>=10&&prot.every(n=>hojas[n]._prot&&hojas[n]._prot.ed.join()==='dueno@x.com'&&hojas[n]._prot.w===false&&hojas[n]._prot.dom===false));
ok('Incluye PERMISOS, AJUSTES, AGENDA, PLANES y ACCESOS; BASE DE DATOS no se toca',['PERMISOS','AJUSTES','AGENDA','PLANES','ACCESOS'].every(n=>hojas[n]._prot)&&!hojas['BASE DE DATOS']._prot);
ok('Avisa cuáles pestañas faltan y queda en el REGISTRO',/Protegió las pestañas de la app/.test(ultReg()[3])&&LOGS.some(l=>/Pestañas protegidas/.test(l)));
PL_protegerPestanas();
ok('Ejecutarlo otra vez no duplica protecciones',prot.every(n=>hojas[n].getProtections('SHEET').length===1));
ok('La app sigue escribiendo en pestañas protegidas (se ejecuta como el dueño)',PL_cuposGuardar(tA,{PERSO:3,SEMI:3}).ok);

// ================= textos =================
ok('Mensajes con los nombres nuevos (atleta / preparador físico)',/preparador físico/.test(PL_reservar(tD[1],'PF-001','2026-12-03 08:00','').msg)&&!/deportista/i.test(PL_cuposGuardar(tA,{PERSO:3,SEMI:3}).msg));
// ================= ícono de la pestaña (favicon) =================
const FAV={urls:[]};globalThis.HtmlService={createHtmlOutputFromFile:()=>{const o={setTitle:()=>o,addMetaTag:()=>o,setFaviconUrl:u=>{FAV.urls.push(u);return o}};return o},
 createHtmlOutput:()=>({setFaviconUrl:u=>{if(u.indexOf("https:")!==0)throw new Error('url');return {}}})};
doGet();
ok('Sin configurar, la app abre sin ícono (no falla)',FAV.urls.length===0);
DriveApp.Access={ANYONE_WITH_LINK:'A'};DriveApp.Permission={VIEW:'V'};
sis.createFile=b=>{const f=mkF(b,sis);f.isTrashed=()=>false;f.setSharing=(a,p)=>{f.compartido=a+p};return f};
const urlF=PL_configurarFavicon(),idF=PropertiesService.getScriptProperties().getProperty('PL_FAVICON_ID');
ok('PL_configurarFavicon crea el PNG junto al Sheet y lo comparte solo con enlace (ver)',!!idF&&DRV.F[idF].par===sis&&DRV.F[idF].compartido==='AV'&&DRV.F[idF].b.type==='image/png'&&DRV.F[idF].b.bytes.slice(1,4).map(c=>String.fromCharCode(c)).join()==='P,N,G');
const nF=Object.keys(DRV.F).length;PL_configurarFavicon();
ok('Ejecutarla otra vez reutiliza la misma imagen',Object.keys(DRV.F).length===nF&&PropertiesService.getScriptProperties().getProperty('PL_FAVICON_ID')===idF);
doGet();
ok('doGet pone el ícono en la página',FAV.urls.length===1&&FAV.urls[0]===urlF&&urlF.indexOf(idF)>0);
// ================= Mi perfil (todos los perfiles) =================
const salN='sal-n',hojAdm=hojaDe('ADMINISTRADORES',[['ID','CORREO','NOMBRE','ROL','ESTADO','CLAVE HASH','SAL','CREADA'],['ADM-002','ana@x.com','Ana Analista','ANALISTA','ACTIVO',pl_hash_('clave1234',salN),salN,'']]);hojas.ADMINISTRADORES=hojAdm;
let mp=PL_miPerfil(tN);
ok('Mi perfil (analista): nombre, correo y sin foto',mp.ok&&mp.nombre==='Ana Analista'&&mp.correo==='ana@x.com'&&mp.fotoData===''&&mp.puedeFoto===true&&!mp.legado);
ok('Mi perfil (administrador con contraseña anterior): aviso de cuenta, sin foto',(x=>x.legado&&!x.puedeFoto)(PL_miPerfil(tA)));
r=PL_fotoGuardar(tN,jpg(1500));
ok('La analista pone su foto: queda en ADMINISTRADORES → FOTO y la ve en Mi perfil y en el menú',r.ok&&String(hojAdm._d[1][hojAdm._d[0].indexOf('FOTO')]).indexOf('drive.google.com/file/d/')>0&&PL_miPerfil(tN).fotoData===jpg(1500)&&PL_fotoVer(tN,'').data===jpg(1500));
r=PL_fotoGuardar(tP1,jpg(1600));
ok('El preparador físico pone su foto: queda en PREPARADORES → FOTO',r.ok&&PL_miPerfil(tP1).fotoData===jpg(1600)&&PL_fotoVer(tP1,'').data===jpg(1600)&&/Cambió su foto de perfil/.test(ultReg()[3])&&ultReg()[2]==='Preparador físico');
PL_permisosGuardar(tA,{rol:'N',id:'ADM-002'},{foto:false});
ok('Sin permiso de foto la analista no puede cambiarla',err(()=>PL_fotoGuardar(tN,jpg(100)))==='SIN_PERMISO'&&PL_miPerfil(tN).puedeFoto===false);
PL_permisosGuardar(tA,{rol:'N',id:'ADM-002'},{foto:null});
r=PL_miPerfilGuardar(tN,{nombre:'  Ana   María Analista '});
ok('La analista cambia su nombre (queda limpio y en el REGISTRO)',r.ok&&hojAdm._d[1][2]==='Ana María Analista'&&/Editó su perfil: nombre: Ana Analista → Ana María Analista/.test(ultReg()[3]));
ok('Nombre muy corto o sin cambios → no guarda',!PL_miPerfilGuardar(tN,{nombre:'A'}).ok&&/No cambiaste/.test(PL_miPerfilGuardar(tN,{nombre:'Ana María Analista'}).msg));
r=PL_miPerfilGuardar(tP1,{nombre:'Wilson Palacios',corto:'Wil',correo:'wil@x.com'});
const pW=()=>pl_leerPreparadores_().find(x=>x.id==='PF-001');
ok('El preparador físico cambia su nombre corto y su correo',r.ok&&pW().corto==='Wil'&&pW().correo==='wil@x.com');
ok('Correo inválido → no guarda',!PL_miPerfilGuardar(tP1,{nombre:'Wilson Palacios',corto:'Wil',correo:'malo@'}).ok);
ok('El atleta no puede cambiar su nombre (une sus evaluaciones)',!PL_miPerfilGuardar(tD[3],{nombre:'Otra'}).ok);
const mD=PL_miPerfil(tD[2]);
ok('Mi perfil (atleta): nombre, código y preparador habitual; sin clave',mD.nombre==='Luis Torres'&&mD.codigo==='PP-002-BBBB'&&mD.prepHab==='Wilson Palacios'&&mD.tieneClave===false);
// contraseña y claves
ok('Analista: contraseña actual incorrecta → no cambia',/no es correcta/.test(PL_miClave(tN,'mala','nueva1234').msg));
ok('Analista: contraseña nueva débil → no cambia',/letras y números/.test(PL_miClave(tN,'clave1234','soloLetras').msg));
r=PL_miClave(tN,'clave1234','Nueva2026');
ok('Analista cambia su contraseña: la nueva sirve y la vieja no',r.ok&&pl_hash_('Nueva2026',hojAdm._d[1][6])===hojAdm._d[1][5]&&pl_hash_('clave1234',hojAdm._d[1][6])!==hojAdm._d[1][5]&&/Cambió su contraseña/.test(ultReg()[3]));
ok('Atleta: clave de letras o de 3 números → rechazada',/4 a 8 números/.test(PL_miClave(tD[3],'','abcd').msg)&&/4 a 8/.test(PL_miClave(tD[3],'','123').msg));
r=PL_miClave(tD[3],'','4321');
const accM=()=>pl_leerAccesos_().find(a=>a.id==='DEP-003');
ok('Atleta pone su clave (4321)',r.ok&&r.tieneClave&&pl_hash_('4321',accM().sal)===accM().hash&&/Puso clave/.test(ultReg()[3]));
ok('Cambiar la clave sin escribir la actual → no',/no es correcta/.test(PL_miClave(tD[3],'','5555').msg));
r=PL_miClave(tD[3],'4321','');
ok('Atleta quita su clave con la actual',r.ok&&!accM().hash&&/Quitó su clave/.test(ultReg()[3]));
r=PL_miClave(tP1,'','9999');
ok('Preparador físico sin clave la pone',r.ok&&!!pW().hash);
ok('Administrador con la contraseña anterior (sin cuenta) → se le explica',/cuenta/.test(PL_miClave(tA,'','x').msg));
for(let i=0;i<5;i++)PL_miClave(tP1,'0000','1111');
ok('5 intentos fallidos con la clave actual → espera 10 minutos',/Demasiados intentos/.test(PL_miClave(tP1,'9999','1111').msg));
console.log(fallas?'\\n✘ '+fallas+' FALLA(S)':'\\n✔ TODO BIEN');
`);
