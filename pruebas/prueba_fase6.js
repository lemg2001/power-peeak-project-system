// Pruebas de la Fase 6 (informe del deportista, filtros y baremos del analista, SEXO) con hojas simuladas. Uso: node prueba_fase6.js <ruta al kit>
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
 ['Marta Ruiz','PP-003-CCCC','ACTIVO','','DEP-003','','',''],['Pedro Gil','PP-004-DDDD','ACTIVO','','DEP-004','','','']];
// BASE DE DATOS con algunas columnas de la v4 ya puestas (LATERALIDAD, tiempos, SEXO)
const ENC=['COLUMNA 1','FECHA DE EVALUACIÓN','EDAD','PESO','TALLA','SJ','CMJ','ABK','SALTO HORIZONTAL "CM"','IZQUIERDO','DERECHO','CMJ IZQ.','CMJ DER.','5 METROS',
 'MODALIDAD DEPORTIVA','POSICIÓN EN CAMPO','EQUIPO ACTUAL','PF ENCARGADO','C-1','V-1','C-1','V-1','RESULT.','FOTO','LATERALIDAD','10 METROS','15 METROS','20 METROS','30 METROS','SEXO'];
const ci=k=>ENC.indexOf(k)+1;
const filaBD=o=>ENC.map(k=>o[k]===undefined?'':o[k]);
const D_=s=>new Date(s+'T17:00:00Z');
const bd=[[],[],[],ENC,
 filaBD({'COLUMNA 1':'Ana Perez Gomez','FECHA DE EVALUACIÓN':D_('2026-03-01'),EDAD:19,PESO:58,TALLA:1.64,SJ:24,CMJ:28,'5 METROS':1.2,'MODALIDAD DEPORTIVA':'FUTBOL','POSICIÓN EN CAMPO':'delantero',SEXO:'F','PF ENCARGADO':'WILSON'}),
 filaBD({'COLUMNA 1':'Luis Torres','FECHA DE EVALUACIÓN':D_('2026-09-01'),EDAD:22,PESO:70,TALLA:1.78,SJ:30,CMJ:35,'5 METROS':1.05,'10 METROS':1.8,'20 METROS':3.1,'MODALIDAD DEPORTIVA':'Voleibol','POSICIÓN EN CAMPO':'Opuesto',LATERALIDAD:'Zurdo',SEXO:'Masculino'}),
 filaBD({'COLUMNA 1':'Ana Perez Gomez','FECHA DE EVALUACIÓN':D_('2026-07-01'),EDAD:19,PESO:59,SJ:25,CMJ:30,'5 METROS':1.15,'10 METROS':2.0,'30 METROS':5.1}),
 filaBD({'COLUMNA 1':'Pedro Gil','FECHA DE EVALUACIÓN':D_('2026-05-01'),EDAD:16,PESO:62,TALLA:1.7,CMJ:33,IZQUIERDO:30,DERECHO:36,'CMJ IZQ.':15,'CMJ DER.':18}),
 filaBD({'COLUMNA 1':'Ana Perez Gomez','FECHA DE EVALUACIÓN':D_('2026-11-01'),EDAD:20,PESO:60,CMJ:32,'5 METROS':1.1,'MODALIDAD DEPORTIVA':'Fútbol','POSICIÓN EN CAMPO':'Delantero',LATERALIDAD:'diestro','EQUIPO ACTUAL':'<b>CD Cali</b>'}),
 filaBD({'COLUMNA 1':'Pedro Gil','FECHA DE EVALUACIÓN':D_('2026-10-01'),EDAD:16,PESO:63,CMJ:34,'MODALIDAD DEPORTIVA':'Fútbol','POSICIÓN EN CAMPO':'Defensa'})];
const reg=[['FECHA','QUIÉN','ROL','ACCIÓN','DEPORTISTA','MOTIVO']];
const prepD=[['ID','NOMBRE','NOMBRE CORTO','CÓDIGO','ESTADO','CLAVE HASH','SAL'],['PF-001','Wilson Palacios','Wilson','PF-001-AAAA','ACTIVO','','']];
const hojas={ACCESOS:hojaDe('ACCESOS',acc),'BASE DE DATOS':hojaDe('BASE DE DATOS',bd),'REGISTRO DE CAMBIOS':hojaDe('REGISTRO DE CAMBIOS',reg),PREPARADORES:hojaDe('PREPARADORES',prepD)};
global.SpreadsheetApp={CopyPasteType:{PASTE_FORMAT:'f'},getActiveSpreadsheet:()=>({getSpreadsheetTimeZone:()=>'America/Bogota',getSheetByName:k=>hojas[k]||null,insertSheet:k=>{hojas[k]=hojaDe(k,[]);return hojas[k]}})};
global.HOY='2026-12-02';global.NOW=Date.UTC(2026,11,2,17,0);
eval(src+`
pl_hoy_=()=>HOY;pl_ahoraMs_=()=>NOW;
let fallas=0;const ok=(t,c)=>{if(!c)fallas++;console.log((c?'✔':'✘ FALLA')+' '+t)};
const tok=(r,extra)=>pl_crearSesion_(Object.assign({r:r,legado:true},extra||{}),100);
const tA=tok('A',{n:'Leonardo'}),tN=tok('N',{n:'Ana Analista'}),tP1=tok('P',{id:'PF-001'}),tD1=tok('D',{id:'DEP-001',k:'ana perez gomez'}),tD2=tok('D',{id:'DEP-002',k:'luis torres'});
const err=f=>{try{f();return ''}catch(e){return e.message}};
const BD=hojas['BASE DE DATOS'],H4=()=>BD._d[3].map(pl_norm_),col=k=>H4().indexOf(pl_norm_(k))+1;
const REG=()=>hojas['REGISTRO DE CAMBIOS']._d,ultReg=()=>REG()[REG().length-1];
PL_prepararHojasV4();
ok('BASE DE DATOS: SEXO ya existía, no se repite; se agregan las demás columnas de la v4',H4().filter(k=>k==='SEXO').length===1&&col('ID EVALUACIÓN')>0&&col('EDITADO POR')>0);
// planes: Ana activo, Luis por activar, Pedro sin plan
PL_planRegistrar(tA,{dep:'DEP-001',tipo:'PERSO',freq:2,valor:'180000',pago:'PAGADO',fPago:'2026-12-01',metodo:'Efectivo',activar:true,ini:'2026-12-01'});
PL_planRegistrar(tA,{dep:'DEP-002',tipo:'SEMI',freq:1,valor:'90000',pago:'PAGADO',fPago:'2026-12-01',metodo:'Efectivo',activar:false});
// ---------- informe del deportista ----------
const dA=PL_getData(tD1);
ok('Deportista: recibe solo a sí mismo',dA.length===1&&dA[0].n==='Ana Perez Gomez');
ok('CIERRE: el deportista recibe TODAS sus evaluaciones (3), en orden de fecha',dA[0].ev.length===3&&dA[0].ev.map(e=>e.f).join()==='2026-03-01,2026-07-01,2026-11-01');
ok('Deportista: sin montos ni datos de pago',!/valor|abono|metodo|cuenta|fPago|180000/i.test(JSON.stringify(dA)));
ok('Deportista sin plan activo (Luis, por activar): no recibe el informe',err(()=>PL_getData(tD2))==='PLAN_INACTIVO');
const e3=dA[0].ev[2],e2=dA[0].ev[1];
ok('El informe lee lateralidad y los tiempos de 10–30 m',e3.lat==='diestro'&&e2.t10===2&&e2.t30===5.1&&e2.t15===null&&e3.t5===1.1&&dA[0].ev[0].sexo==='F');
const lA=PL_getData(tN).find(a=>a.n==='Luis Torres').ev[0];
ok('Luis: 10 m y 20 m en el informe del analista',lA.t10===1.8&&lA.t20===3.1&&lA.lat==='Zurdo'&&lA.sexo==='Masculino');
// ---------- permisos del filtro ----------
ok('Filtro: administrador, preparador y deportista no pueden',[tA,tP1,tD1].every(t=>err(()=>PL_filtroDatos(t))==='SIN_PERMISO'));
ok('Filtro: sin sesión → SESION_EXPIRADA',err(()=>PL_filtroDatos('x'.repeat(50)))==='SESION_EXPIRADA');
const F=PL_filtroDatos(tN);
ok('Filtro: el analista lo recibe',F.ok&&Array.isArray(F.deps)&&F.cat.length>=1);
ok('Filtro: el analista nunca recibe pagos',!/valor|abono|metodo|cuenta|fPago|pago|180000|90000/i.test(JSON.stringify(F)));
ok('Filtro: solo deportistas con evaluaciones (Marta no está)',F.deps.length===3&&!F.deps.some(d=>d.n==='Marta Ruiz'));
const fa=F.deps.find(d=>d.id==='DEP-001'),fl=F.deps.find(d=>d.id==='DEP-002'),fp=F.deps.find(d=>d.id==='DEP-004');
ok('Última medición: CMJ 32 y peso 60 de la evaluación más reciente',fa.cmj===32&&fa.peso===60&&fa.ult==='2026-11-01');
ok('Última medición por variable: 10 m y 30 m vienen de la evaluación de julio; talla y SJ, de la que las tenga',fa.t10===2&&fa.fe.t10==='2026-07-01'&&fa.t30===5.1&&fa.talla===1.64&&fa.fe.talla==='2026-03-01'&&fa.sj===25);
ok('IMC con la última talla y el último peso',Math.abs(fa.imc-22.3)<0.05);
ok('Perfil: modalidad y posición con la escritura del catálogo; lateralidad normalizada; sexo "F" → Femenino',fa.mod==='Fútbol'&&fa.pos==='Delantero'&&fa.lat==='Diestro'&&fa.sexo==='Femenino');
ok('Estado del plan: Ana activo, Luis por activar (pendiente), Pedro sin plan',fa.plan==='activo'&&fl.plan==='pendiente'&&fp.plan==='sinplan');
ok('Asimetrías: prensil 18,2 % y CMJ unipodal 18,2 % (Pedro)',fp.asp===18.2&&fp.asc===18.2&&fp.mod==='Fútbol'&&fp.pos==='Defensa');
const V=k=>F.vars.find(v=>v[0]===k);
ok('Variables: incluye 10, 15, 20 y 30 m; en tiempos y asimetrías menos es mejor',['t10','t15','t20','t30','t5','asp','asc'].every(k=>V(k)&&V(k)[4]===-1)&&V('cmj')[4]===1&&V('peso')[4]===0);
ok('Filtro trae listas de lateralidad y sexo',F.lat.join()==='Diestro,Zurdo,Ambidiestro'&&F.sexos.join()==='Masculino,Femenino');
// ---------- SEXO en el formulario (D5) ----------
const ini=PL_evalInicio(tN);
ok('Evaluaciones: el formulario recibe las opciones de sexo',ini.sexos.join()==='Masculino,Femenino');
let r=PL_evalGuardar(tN,'DEP-003','',{ini:'2026-12-01',mod:'Fútbol',sexo:'Otro',pf:'Wilson Palacios'},['per']);
ok('Sexo inventado: no',r.ok===false&&/sexo/i.test(r.msg));
r=PL_evalGuardar(tN,'DEP-003','',{ini:'2026-12-01',peso:'55',mod:'Fútbol',sexo:'Femenino',lat:'Zurdo',pf:'Wilson Palacios'},['ant','per']);
const fM=BD._d.find(f=>f[0]==='Marta Ruiz');
ok('Sexo y lateralidad se guardan en sus columnas',r.ok&&fM[col('SEXO')-1]==='Femenino'&&fM[col('LATERALIDAD')-1]==='Zurdo');
const L=PL_evalListar(tN,'DEP-001');const k1=L.ev.find(e=>e.ini==='2026-11-01').key;
r=PL_evalGuardar(tN,'DEP-001',k1,{ini:'2026-11-01',mod:'Fútbol',pos:'Delantero',lat:'Diestro',sexo:'Femenino',pf:'Wilson Palacios'},['per']);
ok('Editar: el registro dice "Sexo: — → Femenino"',r.ok&&/Sexo: — → Femenino/.test(ultReg()[3]));
const F2=PL_filtroDatos(tN);
ok('Marta aparece en el filtro con su sexo después de evaluarla',F2.deps.some(d=>d.id==='DEP-003'&&d.sexo==='Femenino'&&d.peso===55&&d.lat==='Zurdo'));
console.log(fallas?'\\n✘ '+fallas+' FALLA(S)':'\\n✔ TODO BIEN');
`);
