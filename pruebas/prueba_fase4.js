// Pruebas de la Fase 4 (asistencia y devoluciones) con hojas simuladas. Uso: node prueba_fase4.js <ruta al kit>
const fs=require('fs'),crypto=require('crypto');const R=process.argv[2];
let src='';fs.readdirSync(R+'/src').filter(f=>f.endsWith('.gs')).forEach(f=>src+=fs.readFileSync(R+'/src/'+f,'utf8')+'\n');
function hojaDe(nombre,data){const H={_d:data,getName:()=>nombre,getLastColumn:()=>Math.max(0,...data.map(f=>f.length)),getLastRow:()=>{let n=data.length;while(n>0&&!(data[n-1]||[]).some(x=>x!==''&&x!=null))n--;return n},getMaxColumns:()=>40,getMaxRows:()=>1000,
 getDataRange:()=>({getValues:()=>data.map(f=>{const r=f.slice();while(r.length<H.getLastColumn())r.push('');return r})}),appendRow:f=>data.push(f.slice()),insertColumnsAfter(){},setFrozenRows(){},
 getRange:(r,c,nr,nc)=>{nr=nr||1;nc=nc||1;const o={getValues:()=>{const out=[];for(let i=0;i<nr;i++){const f=data[r-1+i]||[];const row=[];for(let j=0;j<nc;j++)row.push(f[c-1+j]===undefined?'':f[c-1+j]);out.push(row)}return out},
  getValue:()=>o.getValues()[0][0],setValue:v=>o.setValues([[v]]),
  setValues(v){v.forEach((f,i)=>{while(data.length<r+i)data.push([]);f.forEach((x,j)=>data[r-1+i][c-1+j]=x)});return o},setNumberFormat(){return o},setFontWeight(){return o},setBackground(){return o},setFontColor(){return o}};return o}};return H}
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
const LOGS=[];global.Logger={log:m=>{LOGS.push(m);if(process.env.V)console.log('   [log] '+m)}};
const acc=[['NOMBRE','CÓDIGO','ESTADO DEL CÓDIGO','DOCUMENTO','ID DEPORTISTA','PREPARADOR HABITUAL','CLAVE HASH','SAL'],
 ['ANA PEREZ GOMEZ','PP-001-AAAA','ACTIVO','','DEP-001','','',''],['Luis Torres','PP-002-BBBB','ACTIVO','','DEP-002','','',''],
 ['Marta Ruiz','PP-003-CCCC','ACTIVO','','DEP-003','','',''],['Pedro Gil','PP-004-DDDD','DESACTIVADO','','DEP-004','','',''],['Sara Lopez Diaz','PP-005-EEEE','ACTIVO','','DEP-005','','','']];
const bd=[[],[],[],['NOMBRE','FECHA DE EVALUACIÓN','PESO','CMJ'],['Ana Perez Gomez',new Date('2026-10-01T12:00:00Z'),60,30],['Luis Torres',new Date('2026-09-01T12:00:00Z'),70,35]];
const S=(n)=>{const a=[];for(let i=0;i<12;i++)a.push(i<n?'X':'');return a};
const pd=[['PLAN DEPORTIVO'],['ESTADO','NOMBRE','PLAN','VALOR','FECHA DE PAGO','VENCE','SEM 1','','','','','','','','','','',''],
 ['ACTIVO','Ana Pérez',' PERSO 2 SEM',180000,new Date('2026-11-20T12:00:00Z'),'20/12','25/11','27/11','2/12','','','','','','','','',''],
 ['ACTIVO','Luis Torres','SEMI 3 sem',150000,'DEBE 50.000','',...S(12)],
 ['INACTIVO','Marta Ruiz','PERSO 1 SEM',90000,'','15/10','1/10','','','','','','','','','','',''],
 ['ACTIVO','Fantasma Nadie','PERSO 2 SEM',1,'','',...S(0)],
 ['ACTIVO','Sara Lopez','MENSUAL',1,'','',...S(0)]];
const reg=[['FECHA','QUIÉN','ROL','ACCIÓN','DEPORTISTA','MOTIVO']];
const prepD=[['ID','NOMBRE','NOMBRE CORTO','CÓDIGO','ESTADO','CLAVE HASH','SAL'],['PF-001','Wilson Palacios','Wilson','PF-001-AAAA','ACTIVO','',''],['PF-002','Andrea Gómez','Andrea','PF-002-BBBB','ACTIVO','',''],['PF-003','Luis Inactivo','Luis','PF-003-CCCC','INACTIVO','','']];
const hojas={ACCESOS:hojaDe('ACCESOS',acc),'BASE DE DATOS':hojaDe('BASE DE DATOS',bd),'PLAN DEPORTIVO':hojaDe('PLAN DEPORTIVO',pd),'REGISTRO DE CAMBIOS':hojaDe('REGISTRO DE CAMBIOS',reg),PREPARADORES:hojaDe('PREPARADORES',prepD)};
global.SpreadsheetApp={getActiveSpreadsheet:()=>({getSpreadsheetTimeZone:()=>'America/Bogota',getSheetByName:k=>hojas[k]||null,insertSheet:k=>{hojas[k]=hojaDe(k,[]);return hojas[k]}})};
global.HOY='2026-12-02';global.NOW=Date.UTC(2026,11,2,17,0);   // miércoles 2 dic 2026, 12:00 m. en Bogotá
eval(src+`
pl_hoy_=()=>HOY;pl_ahoraMs_=()=>NOW;
let fallas=0;const ok=(t,c)=>{if(!c)fallas++;console.log((c?'✔':'✘ FALLA')+' '+t)};
const tok=(r,extra)=>pl_crearSesion_(Object.assign({r:r,legado:true},extra||{}),100);
const tA=tok('A'),tN=tok('N'),tP1=tok('P',{id:'PF-001'}),tP2=tok('P',{id:'PF-002'});
const tD1=tok('D',{id:'DEP-001',k:'ana perez gomez'}),tD2=tok('D',{id:'DEP-002',k:'luis torres'}),tD3=tok('D',{id:'DEP-003',k:'marta ruiz'}),tD5=tok('D',{id:'DEP-005',k:'sara lopez diaz'});
const err=f=>{try{f();return ''}catch(e){return e.message}};
const AG=()=>hojas.AGENDA._d, col=k=>AG()[0].indexOf(k), fila=id=>AG().find(f=>f[0]===id);
PL_prepararHojasV4();
ok('PREPARADORES tiene VER PLAN y VER PAGOS; PLANES tiene las columnas de SOLICITUD',hojas.PREPARADORES._d[0].includes('VER PLAN')&&hojas.PREPARADORES._d[0].includes('VER PAGOS')&&hojas.PLANES._d[0].includes('SOLICITUD ESTADO'));
const cal=()=>CAL.cals[0];
// ---- preparación: disponibilidad, correos, planes y reservas ----
PL_dispGuardar(tA,'PF-001',['1-7','4-7','4-12','5-7']);PL_dispGuardar(tA,'PF-002',['4-7','1-7']);
PL_perfilGuardar(tA,'P','PF-001',{n:'Wilson Palacios',corto:'Wilson',correo:'wilson@gmail.com'});
const PP=()=>pl_leerPreparadores_().find(p=>p.id==='PF-001');
ok('Permisos por defecto del preparador: ve el estado del plan, no ve pagos',PP().verPlan===true&&PP().verPagos===false);
PL_planRegistrar(tA,{dep:'DEP-001',tipo:'PERSO',freq:1,valor:'120000',pago:'PAGADO',fPago:'2026-12-01',metodo:'Efectivo',activar:true,ini:'2026-12-02'});
PL_planRegistrar(tA,{dep:'DEP-002',tipo:'SEMI',freq:2,valor:'150000',pago:'ABONO',abono:'50000',fPago:'2026-12-01',metodo:'Efectivo',activar:true,ini:'2026-11-30'});
PL_planRegistrar(tA,{dep:'DEP-003',tipo:'PERSO',freq:3,valor:'240000',pago:'PAGADO',fPago:'2026-12-01',metodo:'Efectivo',activar:true,ini:'2026-12-01'});
const R1=PL_reservar(tD1,'PF-001','2026-12-03 07:00','').id, R2=PL_reservar(tD1,'PF-001','2026-12-07 07:00','').id,
 R3=PL_reservar(tD1,'PF-001','2026-12-14 07:00','').id, R4=PL_reservar(tD1,'PF-001','2026-12-21 07:00','').id,
 R5=PL_reservar(tD2,'PF-001','2026-12-03 12:00','').id, R6=PL_reservar(tD2,'PF-002','2026-12-03 07:00','').id;
ok('Seis reservas listas',[R1,R2,R3,R4,R5,R6].every(Boolean));
// PRUEBA DE CIERRE: los conteos se recalculan a mano desde la AGENDA y se comparan con lo que muestra la app
const cuadra=(etq)=>{const rows=AG().slice(1),mal=[];
 pl_leerPlanes_().forEach(p=>{const m=rows.filter(f=>f[col('PLAN ID')]===p.id),e=s=>m.filter(f=>f[col('ESTADO')]===s),dv=f=>f[col('DEVUELTA')]==='SÍ';
  const asis=e('asistio').length,noA=e('noasistio').filter(f=>!dv(f)).length,dev=e('noasistio').filter(dv).length,res=e('reservada').length,canT=e('cancelada_a_tiempo').length;
  const desc=Math.min(p.antes+asis+noA,p.total),rest=Math.max(0,p.total-desc-res);
  const st=pl_conteosPlan_(p),lp=PL_planesListar(tA).planes.find(x=>x.id===p.id).cnt;
  [st,lp].forEach(x=>{if(x.asis!==asis||x.desc!==desc||x.res!==res||x.canT!==canT||x.dev!==dev||x.rest!==rest)mal.push(p.id+' '+JSON.stringify(x))})});
 ok('CIERRE ('+etq+'): los conteos de todos los planes cuadran con la AGENDA',!mal.length);if(mal.length)console.log(mal)};
cuadra('al reservar');
// ---- permisos ----
ok('Marcar: deportista y analista → SIN_PERMISO',err(()=>PL_marcarSesion(tD1,R1,'asistio'))==='SIN_PERMISO'&&err(()=>PL_marcarSesion(tN,R1,'asistio'))==='SIN_PERMISO');
ok('Devolver: preparador, analista y deportista → SIN_PERMISO',[tP1,tN,tD1].every(t=>err(()=>PL_devolverSesion(t,R1,'motivo largo'))==='SIN_PERMISO'));
ok('Marca no válida rechazada',/Elige/.test(PL_marcarSesion(tP1,R1,'<b>x</b>').msg));
ok('Asistió antes de que empiece la sesión: rechazado',/ya empezó/.test(PL_marcarSesion(tP1,R1,'asistio').msg));
ok('Otro preparador no puede marcar una sesión ajena',/propias sesiones/.test(PL_marcarSesion(tP2,R1,'asistio').msg));
NOW=Date.UTC(2026,11,3,12,30);    // jueves 3 dic, 7:30 a. m.
let r=PL_marcarSesion(tP1,R1,'asistio');
ok('El preparador marca ASISTIÓ cuando la sesión ya empezó',r.ok&&fila(R1)[col('ESTADO')]==='asistio'&&fila(R1)[col('ACTUALIZADA POR')]==='Wilson Palacios');
ok('Registro: "Marcó ASISTIÓ" con el deportista',/Marcó ASISTIÓ la sesión AG-000001 del jue 3 dic 2026, 7 a. m./.test(reg[reg.length-1][3])&&reg[reg.length-1][4]==='Ana Perez Gomez'&&reg[reg.length-1][2]==='Preparador físico');
ok('El preparador no puede cambiar una sesión ya marcada',/ya fue marcada/.test(PL_marcarSesion(tP1,R1,'noasistio').msg)&&fila(R1)[col('ESTADO')]==='asistio');
ok('Otro preparador marca NO ASISTIÓ en su sesión (Luis)',PL_marcarSesion(tP2,R6,'noasistio').ok&&fila(R6)[col('ESTADO')]==='noasistio');
const ev2=fila(R2)[col('EVENTO')],c0=CORREOS.length;
r=PL_marcarSesion(tP1,R2,'cancelada');
ok('Cancelada se puede marcar antes de la sesión; se borra el evento de Calendar',r.ok&&fila(R2)[col('ESTADO')]==='cancelada'&&ev2&&cal().ev[ev2].borrado&&fila(R2)[col('EVENTO')]==='');
ok('Al cancelar se avisa al preparador por correo (sin montos)',CORREOS.slice(c0).some(m=>m.to==='wilson@gmail.com'&&/cancelada/.test(m.subject)&&!/[$]/.test(m.body)));
let st=PL_getResumen(tD1).cnt;
ok('Ana: 1 asistida, 1 descontada, 2 reservadas, 0 devueltas, 1 restante',st.asis===1&&st.desc===1&&st.res===2&&st.dev===0&&st.rest===1);
cuadra('después de marcar');
// ---- correcciones del administrador ----
r=PL_marcarSesion(tA,R1,'noasistio','');
ok('Corregir una sesión ya marcada sin motivo: pide motivo',!r.ok&&r.pedirMotivo&&fila(R1)[col('ESTADO')]==='asistio');
ok('Motivo de 4 letras: rechazado (mínimo 5)',!PL_marcarSesion(tA,R1,'noasistio','abcd').ok);
const largo='El preparador se equivocó de deportista. '.repeat(6);
r=PL_marcarSesion(tA,R1,'noasistio',largo);
ok('Motivo largo (más de 200 letras) sí se acepta: corrección guardada',r.ok&&fila(R1)[col('ESTADO')]==='noasistio'&&reg[reg.length-1][5].length>200);
ok('Registro: "Corrigió a NO ASISTIÓ … (antes: asistió)" con el nombre del administrador',/Corrigió a NO ASISTIÓ .*\\(antes: asistió\\)/.test(reg[reg.length-1][3])&&reg[reg.length-1][2]==='Administrador');
ok('Misma marca otra vez: "ya está marcada así"',/ya está marcada así/.test(PL_marcarSesion(tA,R1,'noasistio','motivo cualquiera').msg));
ok('Devolver sin motivo: rechazado',!PL_devolverSesion(tA,R1,'').ok&&fila(R1)[col('DEVUELTA')]!=='SÍ');
r=PL_devolverSesion(tA,R1,'Incapacidad médica');
ok('Devolver con motivo: DEVUELTA = SÍ y se guarda el motivo',r.ok&&fila(R1)[col('DEVUELTA')]==='SÍ'&&fila(R1)[col('MOTIVO DEVOLUCIÓN')]==='Incapacidad médica');
ok('Registro: "Devolvió la sesión" con motivo',/Devolvió la sesión AG-000001/.test(reg[reg.length-1][3])&&reg[reg.length-1][5]==='Incapacidad médica');
ok('Devolver otra vez la misma: rechazado',!PL_devolverSesion(tA,R1,'otra vez sí').ok);
ok('Devolver una sesión que no es inasistencia: rechazado',!PL_devolverSesion(tA,R3,'motivo válido').ok);
st=PL_getResumen(tD1).cnt;
ok('Ana tras la devolución: 0 descontadas, 1 devuelta, 2 reservadas, 2 restantes',st.desc===0&&st.dev===1&&st.res===2&&st.rest===2);
cuadra('después de devolver');
let ag=PL_agendaSemana(tA,'2026-11-30','');
ok('La agenda trae la devolución con su motivo',ag.sesiones.find(x=>x.id===R1).dev===true&&ag.sesiones.find(x=>x.id===R1).devM==='Incapacidad médica');
r=PL_marcarSesion(tA,R1,'noasistio','Se revisó y no aplica la devolución');
ok('El administrador puede quitar la devolución (corrige a NO ASISTIÓ)',r.ok&&fila(R1)[col('DEVUELTA')]==='NO'&&fila(R1)[col('MOTIVO DEVOLUCIÓN')]===''&&PL_getResumen(tD1).cnt.desc===1);
PL_devolverSesion(tA,R1,'Incapacidad médica (confirmada)');
ok('Primera marca del administrador (sesión reservada) no pide motivo',PL_marcarSesion(tA,R5,'cancelada','').ok);
const RM=PL_reservar(tD3,'PF-001','2026-12-03 12:00','');
ok('El cupo de la sesión cancelada queda libre (Marta lo toma)',RM.ok);
NOW=Date.UTC(2026,11,3,18,0);
ok('Corregir cancelada → asistió si el cupo ya lo tomó otra reserva: rechazado',/ya lo tomó otra reserva/.test(PL_marcarSesion(tA,R5,'asistio','Sí vino, error del preparador').msg));
const RT=PL_reservar(tD3,'PF-001','2026-12-07 07:00','');PL_cancelarReserva(tD3,RT.id);
ok('Una sesión cancelada a tiempo por el deportista no se puede marcar',/canceló esta sesión a tiempo/.test(PL_marcarSesion(tA,RT.id,'asistio','motivo largo').msg));
ok('Sesión que no existe',/No encontré/.test(PL_marcarSesion(tA,'AG-999999','asistio').msg));
// ---- plan FINALIZADO y vuelve a ACTIVO con una devolución ----
const R2b=PL_reservar(tD1,'PF-001','2026-12-07 07:00','').id;
ok('Ana vuelve a reservar el cupo que se canceló',!!R2b);
NOW=Date.UTC(2026,11,22,13,0);HOY='2026-12-22';
PL_marcarSesion(tP1,R2b,'asistio');PL_marcarSesion(tP1,R3,'asistio');PL_marcarSesion(tP1,R1,'noasistio');
PL_marcarSesion(tA,R1,'noasistio','Quitar devolución para probar');
r=PL_marcarSesion(tP1,R4,'noasistio');
const planAna=()=>pl_leerPlanes_().find(p=>p.dep==='DEP-001'&&p.id==='PLA-0001');
ok('Al descontar la última sesión, el plan pasa a FINALIZADO',r.ok&&planAna().est==='FINALIZADO');
cuadra('plan finalizado');
r=PL_devolverSesion(tA,R4,'Viaje con la selección');
ok('Devolver una sesión de un plan FINALIZADO y vigente lo vuelve a ACTIVO',r.ok&&/volvió a ACTIVO/.test(r.msg)&&planAna().est==='ACTIVO');
ok('Registro: "volvió a ACTIVO"',reg.some(x=>/El plan PLA-0001 volvió a ACTIVO/.test(x[3])));
cuadra('plan reabierto');
// ---- permisos del preparador: estado del plan y pagos ----
let d=PL_getData(tP1).find(x=>x.id==='DEP-002');
ok('Preparador (por defecto) ve el estado del plan con los conteos, sin pagos',d.plan&&d.plan.cnt&&d.plan.cnt.total===8&&!/valor|abono|pago|cuenta|150000/i.test(JSON.stringify(PL_getData(tP1).map(x=>x.plan))));
ag=PL_agendaSemana(tP1,'2026-11-30','');
ok('Agenda del preparador: trae el estado del plan de cada sesión (sin pagos)',ag.planes&&ag.planes['PLA-0001']&&ag.planes['PLA-0001'].porUsar!=null&&!/pago|valor|abono/i.test(JSON.stringify(ag)));
ok('Analista: ve el estado del plan, nunca pagos',!/valor|abono|pago|150000/i.test(JSON.stringify(PL_getData(tN).map(x=>x.plan))));
r=PL_perfilGuardar(tA,'P','PF-001',{n:'Wilson Palacios',corto:'Wilson',correo:'wilson@gmail.com',verPlan:true,verPagos:true});
ok('El administrador le permite ver pagos (queda en el registro)',r.ok&&PP().verPagos===true&&/ahora ve los pagos/.test(reg[reg.length-1][3]));
d=PL_getData(tP1).find(x=>x.id==='DEP-002');
ok('Con permiso: el preparador ve el estado del pago (abono) en el informe y en la agenda',d.plan.pago==='ABONO'&&d.plan.pagoPend===true&&PL_agendaSemana(tP1,'2026-11-30','').planes['PLA-0002'].pagoEst==='ABONO'&&PL_agendaSemana(tP1,'2026-11-30','').planes['PLA-0001'].pagoEst==='PAGADO');
ok('Aun con permiso, el preparador no ve método ni cuenta',d.plan.metodo===undefined&&d.plan.cuenta===undefined);
ok('Otro preparador sin permiso sigue sin ver pagos',!/pago|valor/i.test(JSON.stringify(PL_getData(tP2).map(x=>x.plan))));
PL_perfilGuardar(tA,'P','PF-001',{n:'Wilson Palacios',corto:'Wilson',correo:'wilson@gmail.com',verPlan:false,verPagos:false});
d=PL_getData(tP1).find(x=>x.id==='DEP-002');
ok('Sin "ver estado del plan": el informe le dice que no tiene permiso y la agenda no trae planes',d.plan.oculto===true&&d.plan.cnt===undefined&&PL_agendaSemana(tP1,'2026-11-30','').planes===null);
ok('Editar al preparador sin enviar permisos los deja como estaban',PL_perfilGuardar(tA,'P','PF-001',{n:'Wilson Palacios',corto:'Wilson P'}).ok&&PP().verPlan===false&&PP().verPagos===false);
ok('Perfiles y accesos muestra los permisos',PL_perfilesListar(tA).prep.find(p=>p.id==='PF-001').verPlan===false);
PL_perfilGuardar(tA,'P','PF-001',{n:'Wilson Palacios',corto:'Wilson',verPlan:true});
// ---- plan vencido con sesiones sin usar ----
HOY='2027-01-02';NOW=Date.UTC(2027,0,2,15,0);
PL_revisarPlanes();
const planDe=id=>pl_leerPlanes_().find(p=>p.dep===id&&p.id!=='');
ok('Luis y Marta: sus planes pasan a VENCIDO',pl_leerPlanes_().find(p=>p.dep==='DEP-002').est==='VENCIDO'&&pl_leerPlanes_().find(p=>p.dep==='DEP-003').est==='VENCIDO');
let res=PL_getResumen(tD2);
ok('El deportista ve la alerta: plan vencido con 7 sesiones sin usar',res.estado==='inactivo'&&res.vencido&&res.vencido.sinUsar===7&&res.vencido.estado==='');
ok('El administrador ve la alerta en Planes y pagos',PL_planesListar(tA).planes.find(p=>p.dep==='DEP-002').alerta===true);
ok('Explicación muy corta: rechazada',!PL_solicitarExtension(tD2,'corto').ok);
ok('Solicitar: solo el deportista',err(()=>PL_solicitarExtension(tA,'una explicación larga'))==='SIN_PERMISO');
r=PL_solicitarExtension(tD2,'Estuve incapacitado dos semanas por una lesión de rodilla.');
const pl2=()=>pl_leerPlanes_().find(p=>p.dep==='DEP-002');
ok('El deportista envía su explicación: queda PENDIENTE en PLANES',r.ok&&pl2().solEst==='PENDIENTE'&&/lesión de rodilla/.test(pl2().solTxt));
ok('Registro: "Envió una solicitud de extensión"',/Envió una solicitud de extensión del plan vencido PLA-0002 \\(7 sesiones sin usar\\)/.test(reg[reg.length-1][3]));
ok('Mientras está pendiente la puede corregir',PL_solicitarExtension(tD2,'Lesión de rodilla con incapacidad médica.').ok&&/Corrigió su solicitud/.test(reg[reg.length-1][3]));
ok('El deportista ve su solicitud en revisión',PL_getResumen(tD2).vencido.estado==='PENDIENTE');
ok('Resolver: solo el administrador',err(()=>PL_planVencidoResolver(tP1,'PLA-0002','1','motivo válido'))==='SIN_PERMISO');
ok('Resolver sin motivo: rechazado',!PL_planVencidoResolver(tA,'PLA-0002','1','').ok);
ok('Resolver con opción inválida: rechazado',!PL_planVencidoResolver(tA,'PLA-0002','5','motivo válido').ok);
r=PL_planVencidoResolver(tA,'PLA-0002','2','Incapacidad médica comprobada');
ok('Extender +2 semanas: el plan vuelve a ACTIVO y vence el 16 ene 2027',r.ok&&pl2().est==='ACTIVO'&&pl2().vence==='2027-01-16'&&pl2().ext===2&&pl2().solEst==='ACEPTADA');
ok('Registro: "Reactivó el plan vencido"',/Reactivó el plan vencido PLA-0002 \\+2 semanas/.test(reg[reg.length-1][3]));
res=PL_getResumen(tD2);
ok('El deportista vuelve a tener plan activo y puede agendar',res.estado==='activo'&&PL_agendaDeportista(tD2).ok&&PL_planesListar(tA).planes.find(p=>p.id==='PLA-0002').alerta===false);
cuadra('plan reactivado');
// otro plan activo: no se puede reactivar el vencido
PL_planRegistrar(tA,{dep:'DEP-001',tipo:'PERSO',freq:1,valor:'120000',pago:'PAGADO',fPago:'2027-01-02',metodo:'Efectivo',activar:true,ini:'2027-01-02'});
ok('Ana tiene otro plan activo: no se reactiva el vencido',/otro plan activo/.test(PL_planVencidoResolver(tA,'PLA-0001','1','motivo válido').msg));
ok('Con otro plan activo, el deportista no ve la alerta',PL_getResumen(tD1).vencido==null);
r=PL_planVencidoResolver(tA,'PLA-0003','no','Las sesiones se perdieron por no asistir.');
ok('No extender: queda RECHAZADA y el plan sigue VENCIDO',r.ok&&planDe('DEP-003').solEst==='RECHAZADA'&&planDe('DEP-003').est==='VENCIDO');
res=PL_getResumen(tD3);
ok('El deportista ve la respuesta del administrador',res.vencido&&res.vencido.estado==='RECHAZADA'&&res.vencido.respuesta==='Las sesiones se perdieron por no asistir.');
ok('Después del rechazo ya no puede volver a pedir',/ya revisó/.test(PL_solicitarExtension(tD3,'Por favor, otra oportunidad.').msg));
ok('La alerta del administrador desaparece al responder',PL_planesListar(tA).planes.find(p=>p.id==='PLA-0003').alerta===false);
HOY='2027-03-10';NOW=Date.UTC(2027,2,10,15,0);
PL_revisarPlanes();
ok('Pasados 30 días del vencimiento sin solicitud, la alerta ya no aparece',PL_planesListar(tA).planes.every(p=>!p.alerta)&&PL_getResumen(tD3).vencido==null);
cuadra('final');
ok('El deportista nunca recibe montos en su resumen',!/150000|120000|valor|abono/i.test(JSON.stringify([PL_getResumen(tD1),PL_getResumen(tD2),PL_getResumen(tD3)])));
console.log(fallas?'\\n✘ '+fallas+' FALLA(S)':'\\n✔ TODO BIEN');
`);
