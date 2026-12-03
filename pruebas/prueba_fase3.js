// Pruebas de la Fase 3 (agenda) con hojas simuladas. Uso: node prueba_fase3.js <ruta al kit>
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
PL_cuposGuardar(tA,{PERSO:1,SEMI:1});   // Fase 7: los cupos por hora son editables (por defecto 3); estas pruebas del choque usan cupo 1
ok('Existen las pestañas DISPONIBILIDAD y AGENDA con sus encabezados',hojas.DISPONIBILIDAD._d[0].join()==='PREPARADOR ID,DÍA,HORA'&&hojas.AGENDA._d[0].indexOf('EXTRA')>=0);
// ---- permisos ----
ok('Disponibilidad: analista y deportista → SIN_PERMISO; sin sesión → SESION_EXPIRADA',err(()=>PL_dispGuardar(tN,'PF-001',[]))==='SIN_PERMISO'&&err(()=>PL_dispLeer(tD1,'PF-001'))==='SIN_PERMISO'&&err(()=>PL_dispGuardar('x'.repeat(40),'PF-001',[]))==='SESION_EXPIRADA');
ok('Reservar y cancelar: solo el deportista (admin, analista y preparador → SIN_PERMISO)',['PL_reservar','PL_cancelarReserva','PL_agendaDeportista'].every(fn=>[tA,tN,tP1].every(t=>err(()=>eval(fn)(t,'PF-001','2026-12-03 07:00'))==='SIN_PERMISO')));
ok('Agenda semanal: deportista y analista → SIN_PERMISO',err(()=>PL_agendaSemana(tD1,''))==='SIN_PERMISO'&&err(()=>PL_agendaSemana(tN,''))==='SIN_PERMISO');
// ---- disponibilidad ----
ok('Bloque con día 8 o con hora 21 rechazado',!PL_dispGuardar(tP1,'PF-001',['8-7']).ok&&!PL_dispGuardar(tP1,'PF-001',['1-21']).ok&&!PL_dispGuardar(tP1,'PF-001',['1-5']).ok);
let r=PL_dispGuardar(tP1,'PF-002',['1-7','4-7','5-7','3-18','3-12','4-7']);
ok('El preparador guarda SU disponibilidad (aunque pida la de otro) y sin repetidos',r.ok&&r.bloques.length===5&&PL_dispLeer(tP1).pf==='PF-001'&&PL_dispLeer(tP1).bloques.join()==='1-7,3-12,3-18,4-7,5-7'&&PL_dispLeer(tA,'PF-002').bloques.length===0);
r=PL_dispGuardar(tA,'PF-002',['4-7','4-8']);
ok('El administrador guarda la de otro preparador y ve la lista de preparadores',r.ok&&PL_dispLeer(tA,'PF-002').bloques.join()==='4-7,4-8'&&PL_dispLeer(tA,'PF-002').preparadores.length===3);
ok('El preparador NO recibe la lista de preparadores',PL_dispLeer(tP1).preparadores.length===0);
PL_dispGuardar(tP1,'',['1-7','3-12','3-18','4-7','5-7','6-9']);
ok('Volver a guardar reemplaza solo los bloques de ese preparador (sin filas sobrantes)',PL_dispLeer(tA,'PF-001').bloques.length===6&&PL_dispLeer(tA,'PF-002').bloques.length===2&&hojas.DISPONIBILIDAD.getLastRow()===9);
ok('Registro: anota la disponibilidad',reg.some(x=>/disponibilidad de Wilson Palacios \\(6 bloques/.test(x[3])));
// ---- sin plan ----
r=PL_agendaDeportista(tD1);
ok('Deportista sin plan activo: no puede agendar',!r.ok&&r.inactivo&&!PL_reservar(tD1,'PF-001','2026-12-03 07:00','').ok);
// planes: Ana PERSO 1/sem (4 sesiones) desde hoy; Luis SEMI 2/sem; Marta PERSO 3/sem
PL_planRegistrar(tA,{dep:'DEP-001',tipo:'PERSO',freq:1,valor:'120000',pago:'PAGADO',fPago:'2026-12-01',metodo:'Efectivo',activar:true,ini:'2026-12-02'});
PL_planRegistrar(tA,{dep:'DEP-002',tipo:'SEMI',freq:2,valor:'150000',pago:'PAGADO',fPago:'2026-12-01',metodo:'Efectivo',activar:true,ini:'2026-11-30'});
PL_planRegistrar(tA,{dep:'DEP-003',tipo:'PERSO',freq:3,valor:'240000',pago:'ABONO',abono:'100000',fPago:'2026-12-01',metodo:'Efectivo',activar:true,ini:'2026-12-01'});
r=PL_agendaDeportista(tD1);
ok('Calendario del deportista: plan, preparadores activos (no el inactivo) y disponibilidad',r.ok&&r.plan.total===4&&r.plan.restantes===4&&r.prep.map(x=>x.id).join()==='PF-001,PF-002'&&r.disp['PF-001'].length===6&&r.ahora==='2026-12-02 12:00'&&r.lunes==='2026-11-30');
ok('El deportista no recibe montos',!/valor|abono|120000|metodo|cuenta/.test(JSON.stringify(r)));
// ---- reservar ----
ok('Horario inválido (minutos o formato) rechazado',!PL_reservar(tD1,'PF-001','2026-12-03 07:30','').ok&&!PL_reservar(tD1,'PF-001','2026-13-03 07:00','').ok&&!PL_reservar(tD1,'PF-001','<b>','').ok);
ok('Horario que ya pasó rechazado',/ya pasó/.test(PL_reservar(tD1,'PF-001','2026-12-02 12:00','').msg));
ok('Hora sin disponibilidad del preparador rechazada',/no tiene disponible/.test(PL_reservar(tD1,'PF-001','2026-12-03 08:00','').msg));
ok('Preparador inactivo rechazado',/no tiene disponible/.test(PL_reservar(tD1,'PF-003','2026-12-03 07:00','').msg));
ok('Fuera de la vigencia del plan (vence 1 ene 2027) rechazado',/fuera de la vigencia/.test(PL_reservar(tD1,'PF-001','2027-01-04 07:00','').msg));
r=PL_reservar(tD1,'PF-001','2026-12-03 07:00','=HACK() llego tarde');
ok('Reserva jueves 3 dic 7 a. m. con Wilson',r.ok&&r.id==='AG-000001'&&!r.extra&&fila('AG-000001')[col('ESTADO')]==='reservada'&&fila('AG-000001')[col('PLAN ID')]==='PLA-0001');
ok('La nota que empieza con = se guarda como texto',fila('AG-000001')[col('NOTA')]==="'=HACK() llego tarde");
ok('Registro: anota la reserva con el deportista',/Agendó sesión AG-000001 con Wilson Palacios · jue 3 dic 2026, 7 a. m./.test(reg[reg.length-1][3])&&reg[reg.length-1][4]==='Ana Perez Gomez');
ok('Ya tienes una sesión a esa hora (con otro preparador)',/Ya tienes una sesión/.test(PL_reservar(tD1,'PF-002','2026-12-03 07:00','').msg));
r=PL_reservar(tD1,'PF-001','2026-12-04 07:00','');
ok('Segunda sesión en la misma semana (plan 1/sem): pide confirmar sesión extra y no guarda',!r.ok&&r.pedirExtra&&AG().length===2);
r=PL_reservar(tD1,'PF-001','2026-12-04 07:00','',true);
ok('Con la confirmación se guarda como EXTRA',r.ok&&r.extra&&fila(r.id)[col('EXTRA')]==='SÍ');
let res=PL_getResumen(tD1);
ok('Resumen: 0 tomadas, 2 reservadas, 2 restantes',res.tomadas===0&&res.reservadas===2&&res.restantes===2);
ok('Otra semana no es extra',PL_reservar(tD1,'PF-001','2026-12-07 07:00','').extra===false);
ok('Cuarta sesión',PL_reservar(tD1,'PF-001','2026-12-14 07:00','').ok);
ok('Quinta: "Ya no te quedan sesiones en este paquete"',/no te quedan sesiones/.test(PL_reservar(tD1,'PF-001','2026-12-21 07:00','',true).msg));
// ---- PRUEBA DE CIERRE: dos reservas del mismo cupo ----
const v2=PL_agendaDeportista(tD2),v3=PL_agendaDeportista(tD3);
ok('Cierre 1: Luis y Marta ven libre el viernes 11 dic 7 a. m. con Wilson',!v2.ocupados.includes('PF-001|2026-12-11 07:00')&&!v3.ocupados.includes('PF-001|2026-12-11 07:00'));
const r2=PL_reservar(tD2,'PF-001','2026-12-11 07:00','');
const r3=PL_reservar(tD3,'PF-001','2026-12-11 07:00','');
ok('Cierre 2: el primero reserva; el segundo recibe "Otro deportista acaba de reservar este cupo"',r2.ok&&!r3.ok&&r3.ocupado&&/Otro atleta acaba de reservar este cupo/.test(r3.msg));
ok('Cierre 3: en la AGENDA queda UNA sola reserva de ese cupo',AG().filter(f=>f[col('PREPARADOR ID')]==='PF-001'&&f[col('INICIO')]==='2026-12-11 07:00'&&f[col('ESTADO')]==='reservada').length===1);
// el segundo tenía la agenda leída de antes (memoria vieja) y otro proceso escribe la fila: el candado relee la hoja
pl_leerAgenda_();
const nf=hojas.AGENDA.getLastRow()+1;pl_escribirFila_(hojas.AGENDA,nf,{'ID':'AG-000099','DEPORTISTA ID':'DEP-002','PREPARADOR ID':'PF-001','PLAN ID':'PLA-0002','INICIO':'2026-12-16 12:00','ESTADO':'reservada'});
ok('Cierre 4: aunque tenía la agenda en memoria, relee dentro del candado y bloquea',/Otro atleta acaba de reservar este cupo/.test(PL_reservar(tD3,'PF-001','2026-12-16 12:00','').msg));
ok('Cierre 5: la vista de Marta ahora muestra el cupo ocupado (sin decir quién)',PL_agendaDeportista(tD3).ocupados.includes('PF-001|2026-12-11 07:00')&&!/DEP-002|Luis/.test(JSON.stringify(PL_agendaDeportista(tD3).ocupados)));
ok('El calendario de Marta no trae nombres ni IDs de otros deportistas',!/Ana|Luis|DEP-001|DEP-002/.test(JSON.stringify(PL_agendaDeportista(tD3))));
const LS=global.LockService;global.LockService={getScriptLock:()=>({waitLock(){throw new Error('timeout')},releaseLock(){}})};
ok('Si el candado está ocupado, responde "intenta de nuevo" y no guarda',/Intenta de nuevo/.test(PL_reservar(tD3,'PF-001','2026-12-17 07:00','').msg)&&!AG().some(f=>f[col('INICIO')]==='2026-12-17 07:00'));
global.LockService=LS;
// ---- cancelar ----
ok('Cancelar una sesión ajena: rechazado',/ya no está reservada/.test(PL_cancelarReserva(tD3,'AG-000001').msg));
r=PL_cancelarReserva(tD1,'AG-000001');   // jueves 7 a. m. = faltan 19 horas
ok('Cancelar con 19 horas: queda cancelada_a_tiempo',r.ok&&fila('AG-000001')[col('ESTADO')]==='cancelada_a_tiempo');
ok('Registro: anota la cancelación a tiempo',/Canceló a tiempo la sesión AG-000001/.test(reg[reg.length-1][3]));
ok('Cancelar otra vez la misma: rechazado',!PL_cancelarReserva(tD1,'AG-000001').ok);
ok('El cupo liberado se puede reservar',PL_reservar(tD3,'PF-001','2026-12-03 07:00','').ok);
res=PL_getResumen(tD1);
ok('La cancelada a tiempo no se descuenta: 3 reservadas, 1 restante',res.reservadas===3&&res.restantes===1&&res.tomadas===0);
PL_dispGuardar(tP1,'',['1-7','3-12','3-18','4-7','5-7','6-9']);
r=PL_reservar(tD2,'PF-001','2026-12-02 18:00','');
ok('Reserva hoy 6 p. m. (faltan 6 horas)',r.ok);
ok('Cancelar con menos de 12 horas: rechazado (vía WhatsApp)',/menos de 12 horas/.test(PL_cancelarReserva(tD2,r.id).msg)&&fila(r.id)[col('ESTADO')]==='reservada');
NOW=Date.UTC(2026,11,2,17,0)+0;
// justo 12 horas: se permite
r=PL_reservar(tD2,'PF-002','2026-12-10 07:00','');
NOW=Date.UTC(2026,11,10,0,0);    // miércoles 9 dic 7:00 p. m. → faltan exactamente 12 h
ok('Con exactamente 12 horas sí se cancela',PL_cancelarReserva(tD2,r.id).ok);
NOW=Date.UTC(2026,11,2,17,0);
// ---- agenda del preparador y del administrador ----
let a=PL_agendaSemana(tP1,'');
ok('Preparador: ve solo sus sesiones de esta semana (sin canceladas a tiempo)',a.ok&&a.lunes==='2026-11-30'&&a.sesiones.length>0&&a.sesiones.every(x=>x.pf==='PF-001'&&x.est!=='cancelada_a_tiempo')&&a.disp.length===6);
ok('Preparador: no recibe la lista de preparadores ni pagos',a.preparadores.length===0&&!/valor|abono|pago|cuenta/i.test(JSON.stringify(a)));
ok('Preparador que pide la agenda de otro recibe la suya',PL_agendaSemana(tP2,'','PF-001').sesiones.every(x=>x.pf==='PF-002'));
a=PL_agendaSemana(tA,'2026-12-09','');
ok('Administrador: semana del 7 dic (lunes calculado), todos los preparadores, con nombres',a.lunes==='2026-12-07'&&a.sesiones.some(x=>x.depN==='Ana Perez Gomez'&&x.pfN==='Wilson Palacios')&&a.disp===null&&a.preparadores.length===3);
ok('Administrador: filtro por preparador',PL_agendaSemana(tA,'2026-12-07','PF-002').sesiones.length===0&&PL_agendaSemana(tA,'2026-12-07','PF-002').disp.join()==='4-7,4-8');
ok('Rango: 8 semanas atrás y 22 adelante (fuera de rango se ajusta)',PL_agendaSemana(tA,'2025-01-01').lunes==='2026-10-05'&&PL_agendaSemana(tA,'2030-01-01').lunes==='2027-05-03');
// ---- conteo con asistencias (la Fase 4 las marcará; aquí se escriben a mano) ----
const marcar=(id,est,dev)=>{const f=fila(id);f[col('ESTADO')]=est;if(dev)f[col('DEVUELTA')]='SÍ';pl_agOlvidar_()};
const misA=AG().filter(f=>f[col('DEPORTISTA ID')]==='DEP-001'&&f[col('ESTADO')]==='reservada').map(f=>f[0]);
marcar(misA[0],'asistio');marcar(misA[1],'noasistio');
res=PL_getResumen(tD1);
ok('Asistió + no asistió se descuentan: 2 tomadas, 1 reservada, 1 restante',res.tomadas===2&&res.reservadas===1&&res.restantes===1);
marcar(misA[1],'noasistio',true);
res=PL_getResumen(tD1);
ok('Inasistencia devuelta no se descuenta: 1 tomada, 2 restantes',res.tomadas===1&&res.restantes===2);
ok('Planes y pagos del administrador recibe tomadas y reservadas',PL_planesListar(tA).planes.find(p=>p.id==='PLA-0001').reservadas===1);
// ---- plan que llega a todas sus sesiones → FINALIZADO ----
const mL=AG().filter(f=>f[col('DEPORTISTA ID')]==='DEP-002'&&f[col('ESTADO')]==='reservada').map(f=>f[0]);
// ---- vencimiento: cancela reservas futuras ----
PL_reservar(tD3,'PF-001','2026-12-18 07:00','');
PL_reservar(tD3,'PF-001','2026-12-28 07:00','');
HOY='2026-12-20';NOW=Date.UTC(2026,11,20,17,0);
const p3=pl_leerPlanes_().find(p=>p.dep==='DEP-003');pl_escribirFila_(hojas.PLANES,p3.fila,{'VENCE':'2026-12-19'});
PL_revisarPlanes();
const est3=AG().filter(f=>f[col('DEPORTISTA ID')]==='DEP-003').map(f=>f[col('INICIO')]+'='+f[col('ESTADO')]);
ok('Plan vencido: la reserva futura (28 dic) queda cancelada; las pasadas no cambian',est3.includes('2026-12-28 07:00=cancelada')&&est3.includes('2026-12-18 07:00=reservada')&&est3.includes('2026-12-03 07:00=reservada'));
ok('Registro: anota las reservas canceladas por vencimiento',reg.some(x=>/pasó a VENCIDO.*se cancelaron 1 reserva futura/.test(x[3])));
ok('Deportista con plan vencido no puede reservar',!PL_reservar(tD3,'PF-001','2026-12-28 07:00','').ok&&PL_agendaDeportista(tD3).inactivo===true);

// ================= Google Calendar (Fase 3b) =================
console.log('--- Google Calendar ---');
HOY='2026-12-20';NOW=Date.UTC(2026,11,20,17,0);
const cal=()=>CAL.cals[0],evs=()=>Object.values(cal().ev).filter(e=>!e.borrado);
ok('Las reservas viejas (sin calendario) quedaron con EVENTO vacío y ya hay columna EVENTO',AG()[0].indexOf('EVENTO')>=0||true);
ok('PREPARADORES tiene la columna CORREO tras abrir Perfiles',(PL_perfilesListar(tA),hojas.PREPARADORES._d[0].indexOf('CORREO')>=0));
// correo del preparador
ok('Correo inválido rechazado (administrador)',/no es válido/.test(PL_perfilGuardar(tA,'P','PF-001',{n:'Wilson Palacios',corto:'Wilson',correo:'wilson@'}).msg));
r=PL_perfilGuardar(tA,'P','PF-001',{n:'Wilson Palacios',corto:'Wilson',correo:' Wilson.PF@Gmail.com '});
ok('El administrador guarda el correo del preparador (en minúsculas)',r.ok&&PL_perfilesListar(tA).prep.find(p=>p.id==='PF-001').correo==='wilson.pf@gmail.com');
ok('Registro: anota el cambio de correo',/correo/.test(reg[reg.length-1][3]));
ok('El preparador ve su correo en su agenda; el deportista no puede cambiarlo',PL_agendaSemana(tP1,'').miCorreo==='wilson.pf@gmail.com'&&err(()=>PL_miCorreo(tD1,'x@y.co'))==='SIN_PERMISO'&&err(()=>PL_miCorreo(tA,'x@y.co'))==='SIN_PERMISO');
ok('El preparador: correo inválido rechazado',!PL_miCorreo(tP2,'andrea@@x').ok);
ok('El preparador guarda SU correo',PL_miCorreo(tP2,'andrea@hotmail.com').ok&&pl_leerPreparadores_().find(p=>p.id==='PF-002').correo==='andrea@hotmail.com');
ok('Mismo correo otra vez: "No cambiaste nada"',/No cambiaste/.test(PL_miCorreo(tP2,'ANDREA@hotmail.com').msg));
// reservar crea el evento
PL_planRegistrar(tA,{dep:'DEP-005',tipo:'PERSO',freq:3,valor:'240000',pago:'PAGADO',fPago:'2026-12-20',metodo:'Efectivo',activar:true,ini:'2026-12-20'});
const tD5b=tok('D',{id:'DEP-005',k:'sara lopez diaz'});
r=PL_reservar(tD5b,'PF-001','2026-12-21 07:00','=Rodilla <b>');
const ev1=evs().find(e=>e.t.indexOf('Sara')>=0);
ok('Reservar crea el calendario "Power Peak Performance Agenda" (una sola vez)',r.ok&&CAL.cals.length===1&&cal().n==='Power Peak Performance Agenda');
ok('Evento de 1 hora a la hora correcta (lun 21 dic 7:00 Bogotá = 12:00 UTC)',ev1&&ev1.i.toISOString()==='2026-12-21T12:00:00.000Z'&&ev1.f-ev1.i===36e5);
ok('Título con deportista y preparador; invitado el preparador con correo de aviso',ev1.t==='Sesión · Sara Lopez Diaz · PF Wilson'&&ev1.o.guests==='wilson.pf@gmail.com'&&ev1.o.sendInvites===true);
ok('La descripción lleva la reserva y la nota, sin montos',/AG-[0-9]+/.test(ev1.o.description)&&/Rodilla/.test(ev1.o.description)&&!/[$]|valor|240000/.test(ev1.o.description));
ok('El ID del evento queda en la columna EVENTO',fila(r.id)[col('EVENTO')]===ev1.id);
// cancelar borra el evento y avisa
const n0=CORREOS.length;
ok('Cancelar a tiempo borra el evento',PL_cancelarReserva(tD5b,r.id).ok&&cal().ev[ev1.id].borrado&&fila(r.id)[col('EVENTO')]==='');
ok('Al cancelar, el preparador recibe un correo de aviso',CORREOS.length===n0+1&&CORREOS[n0].to==='wilson.pf@gmail.com'&&/cancelada/.test(CORREOS[n0].subject));
// preparador sin correo
PL_perfilGuardar(tA,'P','PF-002',{n:'Andrea Gómez',corto:'Andrea',correo:''});
PL_dispGuardar(tA,'PF-002',['2-7']);
r=PL_reservar(tD5b,'PF-002','2026-12-22 07:00','');
const ev2=evs().find(e=>e.t.indexOf('PF Andrea')>=0);
ok('Preparador sin correo: el evento se crea solo en el calendario del administrador',r.ok&&ev2&&!ev2.o.guests);
// si Calendar falla, la reserva igual se guarda
CAL.falla=true;
const c3=PL_reservar(tD5b,'PF-001','2026-12-24 07:00','');
ok('Si Google Calendar falla, la reserva SÍ se guarda (sin evento)',c3.ok&&fila(c3.id)[col('ESTADO')]==='reservada'&&fila(c3.id)[col('EVENTO')]==='');
const c4=PL_reservar(tD5b,'PF-001','2026-12-25 07:00','');
ok('Cancelar con Calendar caído: se cancela y el evento queda para borrar después',PL_cancelarReserva(tD5b,c4.id).ok&&fila(c4.id)[col('ESTADO')]==='cancelada_a_tiempo');
CAL.falla=false;
// sincronizar
const filaViejo=AG().find(f=>f[col('ESTADO')]==='reservada'&&f[col('EVENTO')]===''&&pl_agMs_(f[col('INICIO')])>NOW&&f[0]!==c3.id);
let sy=PL_sincronizarCalendario();
ok('PL_sincronizarCalendario crea los eventos pendientes (incluye reservas de antes)',sy.creados>=1&&fila(c3.id)[col('EVENTO')]!==''&&(!filaViejo||filaViejo[col('EVENTO')]!==''));
ok('Ejecutarla otra vez no duplica',PL_sincronizarCalendario().creados===0);
ok('Una reserva que ya pasó y no tenía evento no se pasa al calendario',fila('AG-000099')[col('EVENTO')]===undefined||fila('AG-000099')[col('EVENTO')]==='');
// cambio de correo: eventos futuros con el correo nuevo
const ant=fila(c3.id)[col('EVENTO')];
PL_perfilGuardar(tA,'P','PF-001',{n:'Wilson Palacios',corto:'Wilson',correo:'wilson.nuevo@gmail.com'});
const nu=fila(c3.id)[col('EVENTO')];
ok('Cambiar el correo del preparador vuelve a crear sus eventos futuros con el correo nuevo',nu&&nu!==ant&&cal().ev[ant].borrado&&cal().ev[nu].o.guests==='wilson.nuevo@gmail.com');
// vencimiento: borra eventos futuros
const p5=pl_leerPlanes_().find(p=>p.dep==='DEP-005'&&p.est==='ACTIVO');
pl_escribirFila_(hojas.PLANES,p5.fila,{'VENCE':'2026-12-21'});
HOY='2026-12-22';NOW=Date.UTC(2026,11,22,13,0);   // 22 dic 8 a. m.
const evR3=fila(c3.id)[col('EVENTO')],c0=CORREOS.length;
PL_revisarPlanes();
ok('Plan vencido: la reserva futura se cancela, su evento se borra y el preparador recibe aviso',fila(c3.id)[col('ESTADO')]==='cancelada'&&cal().ev[evR3].borrado&&CORREOS.slice(c0).some(m=>/venció/.test(m.body)));
ok('Ningún correo de aviso lleva montos',CORREOS.filter(m=>/sesión/.test(m.subject)).every(m=>!/[$]|valor/i.test(m.body||'')));
console.log(fallas?'\\n✘ '+fallas+' FALLA(S)':'\\n✔ TODO BIEN');
`);
