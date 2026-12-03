// Pruebas de la Fase 5 (evaluaciones y catálogo) con hojas simuladas. Uso: node prueba_fase5.js <ruta al kit>
const fs=require('fs'),crypto=require('crypto');const R=process.argv[2];
let src='';fs.readdirSync(R+'/src').filter(f=>f.endsWith('.gs')).forEach(f=>src+=fs.readFileSync(R+'/src/'+f,'utf8')+'\n');
function hojaDe(nombre,data){const F={};const H={_d:data,_F:F,getName:()=>nombre,getLastColumn:()=>Math.max(0,...data.map(f=>f.length)),getLastRow:()=>{let n=data.length;while(n>0&&!(data[n-1]||[]).some(x=>x!==''&&x!=null))n--;for(const k in F){const r=+k.split(',')[0];if(r>n)n=r}return n},getMaxColumns:()=>60,getMaxRows:()=>1000,
 getDataRange:()=>({getValues:()=>{const n=H.getLastRow(),w=H.getLastColumn(),out=[];for(let i=0;i<n;i++){const r=(data[i]||[]).slice();while(r.length<w)r.push('');out.push(r.map(x=>x===undefined?'':x))}return out}}),appendRow:f=>data.push(f.slice()),insertColumnsAfter(){},insertRowsAfter(){H._ins=(H._ins||0)+1},setFrozenRows(){},
 deleteRow:r=>{data.splice(r-1,1)},
 getRange:(r,c,nr,nc)=>{nr=nr||1;nc=nc||1;const cells=fn=>{const out=[];for(let i=0;i<nr;i++){const row=[];for(let j=0;j<nc;j++)row.push(fn(r+i,c+j));out.push(row)}return out};
  const o={getValues:()=>cells((a,b)=>{const f=data[a-1]||[];return f[b-1]===undefined?'':f[b-1]}),
  getValue:()=>o.getValues()[0][0],setValue:v=>o.setValues([[v]]),
  getFormulasR1C1:()=>cells((a,b)=>F[a+','+b]||''),getFormulas:()=>cells((a,b)=>F[a+','+b]?'=A1':''),
  setFormulasR1C1(v){v.forEach((f,i)=>f.forEach((x,j)=>{F[(r+i)+','+(c+j)]=x;while(data.length<r+i)data.push([]);data[r-1+i][c-1+j]='(calculado)'}));return o},
  copyTo(){H._copias=(H._copias||0)+1},
  setValues(v){if(v.length!==nr||v.some(f=>f.length!==nc))throw new Error('setValues: tamaño distinto al rango');v.forEach((f,i)=>{while(data.length<r+i)data.push([]);f.forEach((x,j)=>{data[r-1+i][c-1+j]=x;delete F[(r+i)+','+(c+j)]})});return o},setNumberFormat(){return o},setFontWeight(){return o},setBackground(){return o},setFontColor(){return o}};return o}};return H}
const cacheM={},props={},triggers=[];
global.CacheService={getScriptCache:()=>({get:k=>cacheM[k]||null,put:(k,v)=>cacheM[k]=v,remove:k=>delete cacheM[k]})};
global.PropertiesService={getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>props[k]=v})};
global.LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};
global.CORREOS=[];global.MailApp={sendEmail(o){CORREOS.push(o)}};
// Google Calendar simulado: CAL.falla=true hace que falle
global.CAL={falla:false,cals:[],seq:0};
const calDe=(n)=>{const c={n,id:'cal'+(CAL.cals.length+1),ev:{},getId:()=>c.id,getName:()=>n,
 createEvent(t,i,f,o){if(CAL.falla)throw new Error('Calendar no responde');const id='ev'+(++CAL.seq);c.ev[id]={t,i,f,o,id,borrado:false};return{getId:()=>id}},
 getEventById(id){if(CAL.falla)throw new Error('Calendar no responde');const e=c.ev[id];return e&&!e.borrado?{deleteEvent(){e.borrado=true}}:null}};CAL.cals.push(c);return c};
global.CalendarApp={getCalendarById:id=>CAL.cals.find(c=>c.id===id)||null,getCalendarsByName:n=>CAL.cals.filter(c=>c.n===n),createCalendar:n=>calDe(n)};
global.Session={getScriptTimeZone:()=>'America/Bogota'};
const tb={newTrigger:h=>{const t={h};const b={timeBased:()=>b,everyDays:()=>b,atHour:()=>b,inTimezone:()=>b,create:()=>{triggers.push(t);return t}};return b}};
global.ScriptApp=Object.assign(tb,{getProjectTriggers:()=>triggers.map(t=>({getHandlerFunction:()=>t.h})),deleteTrigger(){}});
global.Utilities={getUuid:()=>crypto.randomUUID(),DigestAlgorithm:{},Charset:{},
 formatDate:(d,tz,f)=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).map(x=>[x.type,x.value]));return f.replace('yyyy',p.year).replace('MM',p.month).replace('dd',p.day).replace('HH',p.hour).replace('mm',p.minute)},
 computeDigest:(a,s)=>[...crypto.createHash('sha256').update(s,'utf8').digest()].map(b=>b>127?b-256:b)};
const LOGS=[];global.Logger={log:m=>{LOGS.push(m);if(process.env.V)console.log('   [log] '+m)}};const acc=[['NOMBRE','CÓDIGO','ESTADO DEL CÓDIGO','DOCUMENTO','ID DEPORTISTA','PREPARADOR HABITUAL','CLAVE HASH','SAL'],
 ['ANA PEREZ GOMEZ','PP-001-AAAA','ACTIVO','','DEP-001','','',''],['Luis Torres','PP-002-BBBB','ACTIVO','','DEP-002','','',''],
 ['Marta Ruiz','PP-003-CCCC','ACTIVO','','DEP-003','','','']];
// BASE DE DATOS: encabezados en la fila 4; nombre en "COLUMNA 1"; encoder con 3 cargas por bloque; columnas con fórmula
const ENC=['COLUMNA 1','FECHA DE EVALUACIÓN','EDAD','PESO','TALLA','SJ','CMJ','ABK','INDICE CONTRACTIL','SALTO HORIZONTAL "CM"','IZQUIERDO','DERECHO','CMJ IZQ.','CMJ DER.','5 METROS',
 'MODALIDAD DEPORTIVA','POSICIÓN EN CAMPO','EQUIPO ACTUAL','PF ENCARGADO','C-1','V-1','C-2','V-2','C-3','V-3','C-1','V-1','C-2','V-2','C-3','V-3','RESULT.','FOTO'];
const ci=k=>ENC.indexOf(k)+1;
const bd=[[],[],[],ENC,
 ['Ana Perez Gomez',new Date('2026-10-01T17:00:00Z'),20,60,1.65,25,30,34,20,180,30,32,15,16,1.1,'FUTBOL','delantero','CD Cali','WILSON',40,1.2,60,0.9,'','',30,0.8,'','','','','BUENO',''],
 ['Luis Torres',new Date('2026-09-01T17:00:00Z'),22,70,1.78,30,35,40,16.7,'','','','','','','Voleibol','Opuesto','','Andrea','','','','','','','','','','','','','REGULAR','']];
const reg=[['FECHA','QUIÉN','ROL','ACCIÓN','DEPORTISTA','MOTIVO']];
const prepD=[['ID','NOMBRE','NOMBRE CORTO','CÓDIGO','ESTADO','CLAVE HASH','SAL'],['PF-001','Wilson Palacios','Wilson','PF-001-AAAA','ACTIVO','',''],['PF-002','Andrea Gómez','Andrea','PF-002-BBBB','ACTIVO','','']];
const hojas={ACCESOS:hojaDe('ACCESOS',acc),'BASE DE DATOS':hojaDe('BASE DE DATOS',bd),'REGISTRO DE CAMBIOS':hojaDe('REGISTRO DE CAMBIOS',reg),PREPARADORES:hojaDe('PREPARADORES',prepD)};
// fórmulas en las filas 5 y 6 (índice contráctil y resultado)
['5','6'].forEach(r=>{hojas['BASE DE DATOS']._F[r+','+ci('INDICE CONTRACTIL')]='=(R[0]C[-2]-R[0]C[-3])/R[0]C[-3]*100';hojas['BASE DE DATOS']._F[r+','+ci('RESULT.')]='=IF(R[0]C[-25]>32,"BUENO","REGULAR")'});
global.SpreadsheetApp={CopyPasteType:{PASTE_FORMAT:'f'},getActiveSpreadsheet:()=>({getSpreadsheetTimeZone:()=>'America/Bogota',getSheetByName:k=>hojas[k]||null,insertSheet:k=>{hojas[k]=hojaDe(k,[]);return hojas[k]}})};
global.HOY='2026-12-02';global.NOW=Date.UTC(2026,11,2,17,0);
let lockOcupado=false;global.LockService={getScriptLock:()=>({waitLock(){if(lockOcupado)throw new Error('ocupado')},releaseLock(){}})};
eval(src+`
pl_hoy_=()=>HOY;pl_ahoraMs_=()=>NOW;
let fallas=0;const ok=(t,c)=>{if(!c)fallas++;console.log((c?'✔':'✘ FALLA')+' '+t)};
const tok=(r,extra)=>pl_crearSesion_(Object.assign({r:r,legado:true},extra||{}),100);
const tA=tok('A',{n:'Leonardo'}),tN=tok('N',{n:'Ana Analista'}),tP1=tok('P',{id:'PF-001'}),tD1=tok('D',{id:'DEP-001',k:'ana perez gomez'});
const err=f=>{try{f();return ''}catch(e){return e.message}};
const BD=hojas['BASE DE DATOS'],F=BD._F,fila=n=>BD._d[n-1],H4=()=>BD._d[3].map(pl_norm_),col=k=>H4().indexOf(pl_norm_(k))+1;
const REG=()=>hojas['REGISTRO DE CAMBIOS']._d,ultReg=()=>REG()[REG().length-1];
// ---------- hojas ----------
PL_prepararHojasV4();
ok('BASE DE DATOS: las 11 columnas nuevas (con SEXO, Fase 6) quedan al final de la fila 4',PL_ENC_BD_V4.every(k=>col(k)>33)&&BD._d[3].length===44);
PL_prepararHojasV4();
ok('Ejecutar PL_prepararHojasV4 otra vez no repite columnas',BD._d[3].length===44);
let cat=pl_leerCatalogo_();
ok('CATÁLOGO inicial copiado de BASE DE DATOS (Fútbol: Delantero; Voleibol: Opuesto)',cat.length===2&&cat[0].m==='Fútbol'&&cat[0].pos[0]==='Delantero'&&cat[1].m==='Voleibol'&&cat[1].pos[0]==='Opuesto');
// ---------- permisos ----------
ok('Deportista: no puede abrir evaluaciones ni guardar',[()=>PL_evalInicio(tD1),()=>PL_evalListar(tD1,'DEP-001'),()=>PL_evalGuardar(tD1,'DEP-001','',{},[])].every(f=>err(f)==='SIN_PERMISO'));
ok('Sin sesión: SESION_EXPIRADA',err(()=>PL_evalInicio('x'.repeat(50)))==='SESION_EXPIRADA');
ok('Catálogo: administrador, preparador y deportista no pueden cambiarlo',[tA,tP1,tD1].every(t=>err(()=>PL_catalogo(t,'addmod','Natación'))==='SIN_PERMISO'));
const ini=PL_evalInicio(tP1);
ok('Inicio: lista de deportistas (Marta sin evaluaciones también aparece), catálogo y PF',ini.ok&&ini.deps.length===3&&ini.deps.find(d=>d.k==='DEP-003').nEv===0&&ini.deps.find(d=>d.k==='DEP-001').nEv===1&&ini.pfs.length===2&&ini.yo==='Wilson Palacios');
ok('Inicio: nada de pagos ni planes',!/valor|abono|pago|PERSO|SEMI/i.test(JSON.stringify(PL_evalInicio(tN))));
let L=PL_evalListar(tN,'DEP-001');
ok('Lista de Ana: 1 evaluación vieja sin ID (clave por fila), con encoder de los dos bloques',L.ok&&L.ev.length===1&&L.ev[0].key==='F5|2026-10-01'&&L.ev[0].cmj===30&&JSON.stringify(L.ev[0].sq)==='[[40,1.2],[60,0.9]]'&&JSON.stringify(L.ev[0].pb)==='[[30,0.8]]');
ok('Deportista que no existe: mensaje',PL_evalListar(tA,'DEP-999').ok===false);
// ---------- validaciones ----------
const G=(t,k,key,raw,secs,f)=>PL_evalGuardar(t,k,key,Object.assign({ini:'2026-12-01'},raw),secs,f);
const msg=(raw,secs,f,key,k)=>G(tA,k||'DEP-003',key||'',raw,secs,f).msg||'';
ok('Fecha futura: no',/fecha de inicio/.test(msg({ini:'2026-12-03',fin:'2026-12-03'},['ant'])));
ok('Fin antes del inicio: no',/finalización/.test(msg({ini:'2026-11-20',fin:'2026-11-19'},['ant'])));
ok('Fin futuro: no',/finalización/.test(msg({ini:'2026-11-20',fin:'2026-12-05'},['ant'])));
ok('Más de 14 días: no',/14 días/.test(msg({ini:'2026-11-10',fin:'2026-11-25',peso:'60'},['ant'])));
let r=G(tA,'DEP-003','',{ini:'2026-11-20',fin:'2026-11-27',peso:'60'},['ant']);
ok('Entre 6 y 14 días: pide confirmación',r.ok===false&&r.span===true);
ok('Sin secciones: no',/al menos una sección/.test(msg({peso:'60'},[])));
ok('Sin ninguna medición: no',/al menos una medición/.test(msg({edad:'20'},['ant'])));
ok('CMJ fuera de rango (150): no',/CMJ \\(cm\\)/.test(msg({cmj:'150'},['sal'])));
ok('Talla escrita en cm (175): explica que va en metros',/metros/.test(msg({talla:'175',peso:'60'},['ant'])));
ok('Texto en lugar de número: no',/fuera de rango en Peso/.test(msg({peso:'sesenta'},['ant'])));
ok('Tiempos que no aumentan con la distancia: no',/aumentar/.test(msg({t5:'1,5',t10:'1,4'},['vel'])));
ok('5 m fuera de rango (0,4 s): no',/5 m/.test(msg({t5:'0,4'},['vel'])));
ok('Encoder: fila con carga y sin velocidad: no',/carga y velocidad/.test(msg({sq:[['50','']]},['enc'])));
ok('Encoder: carga de 500 kg: no',/entre 1 y 400/.test(msg({sq:[['500','1']]},['enc'])));
ok('Encoder: velocidad 4 m/s: no',/0,05 y 3/.test(msg({pb:[['50','4']]},['enc'])));
ok('Encoder: más de 6 cargas: no',/máximo 6/.test(msg({sq:[1,2,3,4,5,6,7].map(i=>[String(i*10),'1'])},['enc'])));
ok('Encoder: 4 cargas pero la hoja solo tiene C-1…C-3: avisa',/C-4/.test(msg({sq:[1,2,3,4].map(i=>[String(i*10),'1'])},['enc'])));
ok('Perfil: modalidad fuera del catálogo: no',/modalidad de la lista/.test(msg({mod:'Natación',pf:'Wilson Palacios'},['per'])));
ok('Perfil: posición de otra modalidad: no',/posición de Fútbol/.test(msg({mod:'Fútbol',pos:'Opuesto',pf:'Wilson Palacios'},['per'])));
ok('Perfil: lateralidad inventada: no',/lateralidad/.test(msg({mod:'Fútbol',lat:'Ambos',pf:'Wilson Palacios'},['per'])));
ok('Perfil: sin PF encargado: no',/PF encargado/.test(msg({mod:'Fútbol'},['per'])));
ok('Nada se escribió con los errores',BD.getLastRow()===6&&REG().every(f=>!/evaluaci/.test(f[3])));
lockOcupado=true;ok('Hoja ocupada (LockService): mensaje amable',/en unos segundos/.test(msg({peso:'60'},['ant'])));lockOcupado=false;
// ---------- registrar (deportista sin filas: Marta) ----------
const raw={ini:'2026-11-27',fin:'2026-12-01',edad:'19',peso:'58,5',talla:'1,62',sj:'24',cmj:'28,5',abk:'31',t5:'1,15',t10:'1,95',t20:'3,4',
 sq:[['60','0,9'],['40','1,2'],['','']],pb:[['30','0,8']],mod:'futbol',pos:'DELANTERO',lat:'Diestro',club:'=HYPERLINK("x")',pf:'Wilson Palacios',nota:'El SJ se hizo el martes'};
const SECS=['ant','sal','enc','vel','per'];
r=PL_evalGuardar(tP1,'DEP-003','',raw,SECS,false);
ok('Registrar: devuelve el ID EV-00001',r.ok&&r.id==='EV-00001');
const f7=fila(7);
ok('La evaluación nueva es una fila nueva (fila 7) con el nombre de ACCESOS',BD.getLastRow()===7&&f7[ci('COLUMNA 1')-1]==='Marta Ruiz');
ok('Valores escritos por encabezado (peso 58,5, CMJ 28,5, 5 m, 10 m, 20 m; 15 m vacío)',f7[ci('PESO')-1]===58.5&&f7[ci('CMJ')-1]===28.5&&f7[ci('5 METROS')-1]===1.15&&f7[col('10 METROS')-1]===1.95&&f7[col('20 METROS')-1]===3.4&&!f7[col('15 METROS')-1]);
ok('Fechas: inicio en FECHA DE EVALUACIÓN y fin en FECHA FIN (Date, sin cambiar de día)',pl_iso_(f7[ci('FECHA DE EVALUACIÓN')-1])==='2026-11-27'&&pl_iso_(f7[col('FECHA FIN EVALUACIÓN')-1])==='2026-12-01');
ok('Encoder: sentadilla ordenada por carga en el bloque 1, press banco en el bloque 2',f7[19]===40&&f7[20]===1.2&&f7[21]===60&&f7[22]===0.9&&f7[25]===30&&f7[26]===0.8&&f7[23]===''&&f7[27]==='');
ok('Fórmulas copiadas de la fila anterior (R1C1) en INDICE CONTRACTIL y RESULT.',F['7,'+ci('INDICE CONTRACTIL')]===F['6,'+ci('INDICE CONTRACTIL')]&&F['7,'+ci('RESULT.')]===F['6,'+ci('RESULT.')]&&BD._copias===1);
ok('Catálogo: se guarda con la ortografía del catálogo (Fútbol / Delantero) y la lateralidad',f7[ci('MODALIDAD DEPORTIVA')-1]==='Fútbol'&&f7[ci('POSICIÓN EN CAMPO')-1]==='Delantero'&&f7[col('LATERALIDAD')-1]==='Diestro');
ok('Texto que parece fórmula se guarda como texto',f7[ci('EQUIPO ACTUAL')-1]==="'=HYPERLINK(\\"x\\")");
ok('REGISTRADO POR = preparador y fecha; notas guardadas',f7[col('REGISTRADO POR')-1]==='Wilson Palacios · 2026-12-02'&&f7[col('NOTAS EVALUACIÓN')-1]==='El SJ se hizo el martes'&&!f7[col('EDITADO POR')-1]);
ok('REGISTRO DE CAMBIOS: quién, rol, acción, deportista',ultReg()[1]==='Wilson Palacios'&&ultReg()[2]==='Preparador físico'&&/Registró la evaluación EV-00001 del 27 nov 2026 al 1 dic 2026/.test(ultReg()[3])&&ultReg()[4]==='Marta Ruiz');
r=G(tA,'DEP-003','',{ini:'2026-11-20',fin:'2026-11-27',peso:'61'},['ant'],true);
ok('Entre 6 y 14 días confirmando: se guarda (fila 8, EV-00002)',r.ok&&r.id==='EV-00002'&&fila(8)[ci('PESO')-1]===61);
// ---------- PRUEBA DE CIERRE: aparece en el informe ----------
const marta=PL_getData(tA).find(a=>a.n==='Marta Ruiz');
const e1=marta&&marta.ev.find(e=>e.f==='2026-11-27');
ok('CIERRE: la evaluación nueva aparece en el informe (PL_getData) con su fecha de inicio, saltos y encoder',!!e1&&e1.cmj===28.5&&e1.peso===58.5&&JSON.stringify(e1.sq)==='[[40,1.2],[60,0.9]]'&&JSON.stringify(e1.pb)==='[[30,0.8]]'&&e1.mod==='Fútbol');
ok('CIERRE: también la ve el analista y el preparador',[tN,tP1].every(t=>PL_getData(t).some(a=>a.n==='Marta Ruiz'&&a.ev.length===2)));
// ---------- editar ----------
r=G(tN,'DEP-001','F5|2026-10-01',{ini:'2026-10-01',fin:'2026-10-01',sj:'25',cmj:'32',abk:'34',sh:'180',cmji:'15',cmjd:'16',peso:'99'},['sal']);
const f5=fila(5);
ok('Editar fila vieja: solo cambia la sección marcada (CMJ 32; el peso sigue 60)',r.ok&&f5[ci('CMJ')-1]===32&&f5[ci('PESO')-1]===60&&f5[ci('EDAD')-1]===20);
ok('Editar: la fila vieja recibe ID (EV-00003) y EDITADO POR',f5[col('ID EVALUACIÓN')-1]==='EV-00003'&&f5[col('EDITADO POR')-1]==='Ana Analista · 2026-12-02'&&!f5[col('REGISTRADO POR')-1]);
ok('Editar: las fórmulas de la fila siguen ahí',!!F['5,'+ci('INDICE CONTRACTIL')]&&!!F['5,'+ci('RESULT.')]);
ok('Editar: el registro dice qué cambió (CMJ: 30 → 32)',/Editó la evaluación EV-00003/.test(ultReg()[3])&&/CMJ \\(cm\\): 30 → 32/.test(ultReg()[3])&&ultReg()[2]==='Analista');
ok('Editar con la clave vieja (ya tiene ID): la busca y no la encuentra',/No encontré esa evaluación/.test(msg({cmj:'33'},['sal'],false,'F5|2026-10-01','DEP-001')));
ok('Editar con una clave de otro deportista: no',/No encontré esa evaluación/.test(msg({peso:'60'},['ant'],false,'EV-00001','DEP-001')));
r=G(tA,'DEP-001','EV-00003',{ini:'2026-10-01',sq:[['50','1,1']],pb:[]},['enc']);
const f5b=fila(5);
ok('Editar encoder: reemplaza las cargas y borra las que sobran',r.ok&&f5b[19]===50&&f5b[20]===1.1&&f5b[21]===''&&f5b[25]===''&&f5b[26]===''&&f5b[ci('CMJ')-1]===32);
r=G(tA,'DEP-002','F6|2026-09-01',{ini:'2026-09-01',mod:'Voleibol',pos:'Opuesto',pf:'Andrea'},['per']);
ok('Editar perfil viejo: conserva el PF antiguo ("Andrea") aunque no sea el nombre completo',r.ok&&fila(6)[ci('PF ENCARGADO')-1]==='Andrea');
// ---------- catálogo ----------
ok('Analista: crea una modalidad',PL_catalogo(tN,'addmod','Natación').ok&&pl_leerCatalogo_().some(x=>x.m==='Natación'));
ok('Modalidad repetida (sin importar tildes): no',/ya existe/.test(PL_catalogo(tN,'addmod','natacion').msg));
ok('Modalidad muy corta: no',/mínimo 3/.test(PL_catalogo(tN,'addmod','x').msg));
ok('Agrega posiciones',PL_catalogo(tN,'addpos','Natación','Mariposa').ok&&PL_catalogo(tN,'addpos','Natación','Libre').ok&&pl_leerCatalogo_().find(x=>x.m==='Natación').pos.join()==='Mariposa,Libre');
ok('Posición repetida: no',/ya existe/.test(PL_catalogo(tN,'addpos','Natación','LIBRE').msg));
ok('Quita una posición',PL_catalogo(tN,'delpos','Natación','Mariposa').ok&&pl_leerCatalogo_().find(x=>x.m==='Natación').pos.join()==='Libre');
ok('Registro: el analista creó y quitó',REG().some(f=>/Creó la modalidad Natación/.test(f[3])&&f[2]==='Analista')&&/Quitó la posición Mariposa/.test(ultReg()[3]));
ok('Quita una modalidad con sus posiciones',PL_catalogo(tN,'delmod','Voleibol').ok&&!pl_leerCatalogo_().some(x=>x.m==='Voleibol')&&hojas['CATÁLOGO']._d.every(f=>f[0]!=='Voleibol'));
r=G(tA,'DEP-002','EV-00004',{},['ant']);
const L2=PL_evalListar(tA,'DEP-002');
r=G(tA,'DEP-002',L2.ev[0].key,{ini:'2026-09-01',mod:'Voleibol',pos:'Opuesto',pf:'Andrea',club:'Nuevo club'},['per']);
ok('Evaluación vieja conserva su modalidad aunque ya no esté en el catálogo',r.ok&&fila(6)[ci('MODALIDAD DEPORTIVA')-1]==='Voleibol'&&fila(6)[ci('EQUIPO ACTUAL')-1]==='Nuevo club');
ok('…pero no se puede elegir para una evaluación nueva',/modalidad de la lista/.test(msg({mod:'Voleibol',pf:'Wilson Palacios'},['per'])));
// ---------- fila con fórmulas ya copiadas hacia abajo ----------
F['9,'+ci('INDICE CONTRACTIL')]='=PRE';BD._d[8]=BD._d[8]||[];BD._d[8][ci('INDICE CONTRACTIL')-1]=0;
r=G(tA,'DEP-001','',{ini:'2026-12-02',peso:'61'},['ant']);
ok('Si la fila siguiente solo tiene fórmulas ya puestas, se usa y se conservan',r.ok&&fila(9)[ci('COLUMNA 1')-1]==='Ana Perez Gomez'&&F['9,'+ci('INDICE CONTRACTIL')]==='=PRE'&&!!F['9,'+ci('RESULT.')]);
L=PL_evalListar(tA,'DEP-001');
ok('Lista de Ana: 2 evaluaciones, la más reciente primero',L.ev.length===2&&L.ev[0].ini==='2026-12-02'&&L.ev[1].id==='EV-00003');
ok('El informe de Ana tiene 2 evaluaciones',PL_getData(tA).find(a=>a.n==='Ana Perez Gomez').ev.length===2);
console.log(fallas?'\\n✘ '+fallas+' FALLA(S)':'\\n✔ TODO BIEN');
`);
