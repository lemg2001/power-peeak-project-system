// Pruebas de rapidez (memoria de BASE DE DATOS y del portero) con hojas simuladas. Uso: node prueba_rapidez.js <ruta al kit>
const fs=require('fs'),crypto=require('crypto');const R=process.argv[2];
let src='';fs.readdirSync(R+'/src').filter(f=>f.endsWith('.gs')).forEach(f=>src+=fs.readFileSync(R+'/src/'+f,'utf8')+'\n');
function hojaDe(nombre,data){const F={};const H={_d:data,_F:F,getName:()=>nombre,getLastColumn:()=>Math.max(0,...data.map(f=>f.length)),getLastRow:()=>{let n=data.length;while(n>0&&!(data[n-1]||[]).some(x=>x!==''&&x!=null))n--;for(const k in F){const r=+k.split(',')[0];if(r>n)n=r}return n},getMaxColumns:()=>60,getMaxRows:()=>1000,
 getDataRange:()=>({getValues:()=>{LECT[nombre]=(LECT[nombre]||0)+1;const n=H.getLastRow(),w=H.getLastColumn(),out=[];for(let i=0;i<n;i++){const r=(data[i]||[]).slice();while(r.length<w)r.push('');out.push(r.map(x=>x===undefined?'':x))}return out}}),appendRow:f=>data.push(f.slice()),insertColumnsAfter(){},insertRowsAfter(){H._ins=(H._ins||0)+1},setFrozenRows(){},
 deleteRow:r=>{data.splice(r-1,1)},getProtections:()=>H._prot?[H._prot]:[],protect:()=>{const p={ed:["otro@x.com","dueno@x.com"],dom:true,d:"",w:true,setDescription(d){p.d=d;return p},setWarningOnly(v){p.w=v;return p},addEditor(u){if(p.ed.indexOf(u.getEmail())<0)p.ed.push(u.getEmail());return p},getEditors:()=>p.ed.map(e=>({getEmail:()=>e})),removeEditors(l){const q=l.map(x=>x.getEmail());p.ed=p.ed.filter(e=>q.indexOf(e)<0);return p},canDomainEdit:()=>p.dom,setDomainEdit(v){p.dom=v;return p},remove(){H._prot=null}};H._prot=p;return p},
 getRange:(r,c,nr,nc)=>{nr=nr||1;nc=nc||1;if(r===2&&nr>1)LECT[nombre]=(LECT[nombre]||0)+1;const cells=fn=>{const out=[];for(let i=0;i<nr;i++){const row=[];for(let j=0;j<nc;j++)row.push(fn(r+i,c+j));out.push(row)}return out};
  const o={getValues:()=>cells((a,b)=>{const f=data[a-1]||[];return f[b-1]===undefined?'':f[b-1]}),
  getValue:()=>o.getValues()[0][0],setValue:v=>o.setValues([[v]]),
  getFormulasR1C1:()=>cells((a,b)=>F[a+','+b]||''),getFormulas:()=>cells((a,b)=>F[a+','+b]?'=A1':''),
  setFormulasR1C1(v){v.forEach((f,i)=>f.forEach((x,j)=>{F[(r+i)+','+(c+j)]=x;while(data.length<r+i)data.push([]);data[r-1+i][c-1+j]='(calculado)'}));return o},
  copyTo(){H._copias=(H._copias||0)+1},
  clearContent(){for(let i=0;i<nr;i++)for(let j=0;j<nc;j++){if(data[r-1+i])data[r-1+i][c-1+j]=""}return o},setValues(v){if(v.length!==nr||v.some(f=>f.length!==nc))throw new Error('setValues: tamaño distinto al rango');v.forEach((f,i)=>{while(data.length<r+i)data.push([]);f.forEach((x,j)=>{data[r-1+i][c-1+j]=x;delete F[(r+i)+','+(c+j)]})});return o},setNumberFormat(){return o},setFontWeight(){return o},setBackground(){return o},setFontColor(){return o}};return o}};return H}
const cacheM={},props={};let triggers=[];
// Caché como la de Google: getAll/putAll/removeAll y máximo 100 KB por clave
const LECT={};
global.CacheService={getScriptCache:()=>({get:k=>cacheM[k]||null,put:(k,v)=>{if(String(v).length>100000)throw new Error('muy grande');cacheM[k]=v},remove:k=>delete cacheM[k],
 getAll:ks=>{const o={};ks.forEach(k=>{if(cacheM[k]!=null)o[k]=cacheM[k]});return o},putAll:o=>{for(const k in o){if(String(o[k]).length>100000)throw new Error('muy grande');cacheM[k]=o[k]}},removeAll:ks=>ks.forEach(k=>delete cacheM[k])})};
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
 newBlob:(bytes,type,name)=>{const b=typeof bytes==='string'?[...Buffer.from(bytes,'utf8')]:bytes;return{bytes:b,type,name,getBytes:()=>b,getDataAsString:()=>Buffer.from(b.map(x=>x&255)).toString('utf8')}},
 gzip:bl=>{const z=[...require('zlib').gzipSync(Buffer.from(bl.getBytes().map(x=>x&255)))];return{getBytes:()=>z}},ungzip:bl=>{const u=[...require('zlib').gunzipSync(Buffer.from(bl.getBytes().map(x=>x&255)))];return{getDataAsString:()=>Buffer.from(u).toString('utf8')}},base64Decode:s=>[...Buffer.from(s,'base64')],base64Encode:b=>Buffer.from(b.map(x=>x&255)).toString('base64')};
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


// Una "ejecución" nueva de Apps Script: se pierde lo que estaba en memoria del programa (no la caché)
const nueva=()=>{PL_EV_MEMO_=null;PL_PORTERO_MEMO_=null;pl_agOlvidar_&&pl_agOlvidar_()};
const leeBD=()=>LECT['BASE DE DATOS']||0;
PL_prepararHojasV4();
// ================= BASE DE DATOS en memoria =================
nueva();let n0=leeBD();const d1=PL_getData(tA);
ok('La primera vez se lee la hoja BASE DE DATOS',leeBD()===n0+1&&d1.length===4);
nueva();n0=leeBD();const d2=PL_getData(tA);PL_getResumen(tD[2]);nueva();PL_getResumen(tD[1]);
ok('Las siguientes veces (otras personas, otras ejecuciones) NO se vuelve a leer',leeBD()===n0&&JSON.stringify(d1)===JSON.stringify(d2));
ok('Los datos guardados en memoria están comprimidos y en trozos de menos de 100 KB',Object.keys(cacheM).some(k=>/^pl_bd#0$/.test(k))&&Object.keys(cacheM).filter(k=>/^pl_bd#\d+$/.test(k)).every(k=>cacheM[k].length<=90000));
// cada uso recibe su propia copia (armarV4 le pone id y plan a los objetos)
nueva();const e1=pl_leerEvaluaciones_({saltadas:[]});e1['ana perez gomez'].n='CAMBIADO';const e2=pl_leerEvaluaciones_({saltadas:[]});
ok('Cada lectura recibe su propia copia (cambiar una no daña la memoria)',e2['ana perez gomez'].n==='Ana Perez Gomez');
// guardar una evaluación desde la app → se olvida al instante
hojas['BASE DE DATOS']._d.push(filaBD({'COLUMNA 1':'Luis Torres','FECHA DE EVALUACIÓN':D_('2026-11-20'),EDAD:22,PESO:71,CMJ:38,'MODALIDAD DEPORTIVA':'Voleibol'}));
nueva();const sinOlvidar=PL_getData(tA).find(a=>a.id==='DEP-002').ev.length;
ok('Una fila escrita a mano SIN avisar no se ve todavía (por eso existe onEdit)',sinOlvidar===1);
onEdit({range:{getSheet:()=>({getName:()=>'BASE DE DATOS'})}});
nueva();n0=leeBD();const conOlvidar=PL_getData(tA).find(a=>a.id==='DEP-002').ev.length;
ok('Al editar BASE DE DATOS a mano (onEdit) se olvida la memoria y se ve la evaluación nueva',conOlvidar===2&&leeBD()===n0+1);
nueva();pl_evEscribir_({h:hojas['BASE DE DATOS'],uno:()=>0},6,{4:72},null);
nueva();const peso=PL_getData(tA).find(a=>a.id==='DEP-002').ev[0].peso;
ok('Al guardar una evaluación desde la app (pl_evEscribir_) se olvida la memoria y se ve el cambio',peso===72);
ok('Editar otra pestaña a mano no borra la memoria de BASE DE DATOS',(()=>{nueva();PL_getData(tA);onEdit({range:{getSheet:()=>({getName:()=>'AGENDA'})}});nueva();const a=leeBD();PL_getData(tA);return leeBD()===a})());
// lectura vieja que termina después de un cambio: no se usa
nueva();const ver=pl_cacheVersion_('pl_bd');pl_olvidarBase_();pl_cachePoner_('pl_bd',ver,{a:{},s:[]},600);
nueva();ok('Una lectura vieja guardada después de un cambio no se usa (versión distinta)',Object.keys(pl_leerEvaluaciones_({saltadas:[]})).length===4);
// datos grandes (que no se comprimen bien): se parten en varios trozos y se recuperan iguales
const grande={x:Array.from({length:3000},()=>require('crypto').randomBytes(40).toString('hex'))};
pl_cachePoner_('pl_prueba','v1',grande,600);
ok('Datos grandes: se guardan en varios trozos y se recuperan iguales',+cacheM['pl_prueba#n'].split('|')[1]>1&&JSON.stringify(pl_cacheSacar_('pl_prueba','v1'))===JSON.stringify(grande)&&pl_cacheSacar_('pl_prueba','v2')===null);
delete cacheM['pl_prueba#1'];ok('Si falta un trozo, se vuelve a leer la hoja (no se usa a medias)',pl_cacheSacar_('pl_prueba','v1')===null);
// ================= portero =================
nueva();PL_misPermisos(tP1);const lp=LECT['PREPARADORES']||0;nueva();PL_misPermisos(tP1);nueva();PL_misPermisos(tP2);
ok('El portero no vuelve a leer PREPARADORES en cada clic',(LECT['PREPARADORES']||0)===lp);
nueva();const rr=PL_perfilAccion(tA,'P','PF-001','toggle');
nueva();ok('Desactivar al preparador físico desde la app → su sesión se cierra en el siguiente clic',rr&&rr.ok&&err(()=>PL_misPermisos(tP1))==='SESION_EXPIRADA');
nueva();PL_perfilAccion(tA,'P','PF-001','toggle');const tP1b=tok('P',{id:'PF-001'});
nueva();ok('Activarlo de nuevo → vuelve a entrar',err(()=>PL_misPermisos(tP1b))==='');
hojas['PREPARADORES']._d[2][4]='INACTIVO';onEdit({range:{getSheet:()=>({getName:()=>'PREPARADORES'})}});
nueva();ok('Desactivarlo a mano en el Sheet (onEdit) también cierra su sesión',err(()=>PL_misPermisos(tP2))==='SESION_EXPIRADA');
console.log(fallas?'\\n✘ '+fallas+' FALLA(S)':'\\n✔ TODO BIEN');
`);
