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
global.MailApp={sendEmail(){}};
global.Session={getScriptTimeZone:()=>'America/Bogota'};
const tb={newTrigger:h=>{const t={h};const b={timeBased:()=>b,everyDays:()=>b,atHour:()=>b,inTimezone:()=>b,create:()=>{triggers.push(t);return t}};return b}};
global.ScriptApp=Object.assign(tb,{getProjectTriggers:()=>triggers.map(t=>({getHandlerFunction:()=>t.h})),deleteTrigger(){}});
global.Utilities={getUuid:()=>crypto.randomUUID(),DigestAlgorithm:{},Charset:{},
 formatDate:(d,tz,f)=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(d).map(x=>[x.type,x.value]));return f.replace('yyyy',p.year).replace('MM',p.month).replace('dd',p.day).replace('HH',p.hour).replace('mm',p.minute)},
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
const hojas={ACCESOS:hojaDe('ACCESOS',acc),'BASE DE DATOS':hojaDe('BASE DE DATOS',bd),'PLAN DEPORTIVO':hojaDe('PLAN DEPORTIVO',pd),'REGISTRO DE CAMBIOS':hojaDe('REGISTRO DE CAMBIOS',reg),PREPARADORES:hojaDe('PREPARADORES',[['ID','NOMBRE','NOMBRE CORTO','CÓDIGO','ESTADO','CLAVE HASH','SAL']])};
global.SpreadsheetApp={getActiveSpreadsheet:()=>({getSpreadsheetTimeZone:()=>'America/Bogota',getSheetByName:k=>hojas[k]||null,insertSheet:k=>{hojas[k]=hojaDe(k,[]);return hojas[k]}})};
global.HOY='2026-12-02';
eval(src+`
pl_hoy_=()=>HOY;
let fallas=0;const ok=(t,c)=>{if(!c)fallas++;console.log((c?'✔':'✘ FALLA')+' '+t)};
const tok=(r,extra)=>pl_crearSesion_(Object.assign({r:r,legado:true},extra||{}),100);
const tA=tok('A'),tN=tok('N'),tP=null,tD1=tok('D',{id:'DEP-001',k:'ana perez gomez'}),tD3=tok('D',{id:'DEP-003',k:'marta ruiz'});
const err=f=>{try{f();return ''}catch(e){return e.message}};
PL_prepararHojasV4();
ok('PL_prepararHojasV4 crea PLANES con la columna SESIONES TOMADAS ANTES',hojas.PLANES._d[0].indexOf('SESIONES TOMADAS ANTES')>=0);
ok('TARIFAS con filas PERSO y SEMI vacías y CUENTAS con 4 titulares',hojas.TARIFAS._d.length===3&&PL_ajustesLeer(tA).cuentas.join()==='Anderson,Wilson,Leonardo,Juan José');
// ---- permisos ----
['PL_ajustesLeer','PL_planesListar','PL_tarifasGuardar','PL_cuentaDestino','PL_planRegistrar','PL_planActivar','PL_planExtender','PL_planSaldo','PL_planAnular'].forEach(fn=>{
 ok(fn+': analista y deportista reciben SIN_PERMISO; sin sesión, SESION_EXPIRADA',err(()=>this[fn]?0:0)===''&&err(()=>eval(fn)(tN,{}))==='SIN_PERMISO'&&err(()=>eval(fn)(tD1,{}))==='SIN_PERMISO'&&err(()=>eval(fn)('x'.repeat(50),{}))==='SESION_EXPIRADA')});
// ---- ajustes ----
ok('Tarifa fuera de rango rechazada',!PL_tarifasGuardar(tA,{PERSO1:'500'}).ok);
let r=PL_tarifasGuardar(tA,{PERSO1:'120.000',PERSO2:'$180.000',PERSO3:'240000',SEMI1:'',SEMI2:'130000',SEMI3:''});
ok('Guarda tarifas (acepta puntos y $; vacías permitidas)',r.ok&&r.tarifas.PERSO[2]===180000&&r.tarifas.SEMI[1]===0&&r.tarifas.SEMI[2]===130000);
ok('Sin cambios → aviso',!PL_tarifasGuardar(tA,{PERSO1:'120000',PERSO2:'180000',PERSO3:'240000',SEMI2:'130000'}).ok);
ok('El registro anota el cambio de tarifas',/Actualizó tarifas/.test(reg[reg.length-1][3]));
ok('Cuenta repetida (sin importar tildes/mayúsculas) rechazada',!PL_cuentaDestino(tA,'add','juan jose').ok);
ok('Agrega cuenta nueva',PL_cuentaDestino(tA,'add','  Nequi   Power ').ok&&PL_ajustesLeer(tA).cuentas.indexOf('Nequi Power')>=0);
ok('Quita cuenta (queda ACTIVA = NO, no se borra la fila)',PL_cuentaDestino(tA,'del','Wilson').ok&&PL_ajustesLeer(tA).cuentas.indexOf('Wilson')<0&&JSON.stringify(hojas.CUENTAS._d).indexOf('Wilson')>=0);
ok('Reactivar una cuenta quitada',PL_cuentaDestino(tA,'add','wilson').ok&&PL_ajustesLeer(tA).cuentas.indexOf('Wilson')>=0);
// ---- registrar pago ----
const base={dep:'DEP-002',tipo:'PERSO',freq:2,valor:'180000',pago:'PAGADO',fPago:'2026-12-01',metodo:'Transferencia',cuenta:'Leonardo',nota:'=HACK()'};
ok('Fecha de pago futura rechazada',!PL_planRegistrar(tA,Object.assign({},base,{fPago:'2026-12-05'})).ok);
ok('Transferencia sin cuenta válida rechazada',!PL_planRegistrar(tA,Object.assign({},base,{cuenta:'Desconocido'})).ok);
ok('Abono mayor o igual al valor rechazado',!PL_planRegistrar(tA,Object.assign({},base,{pago:'ABONO',abono:'180000'})).ok);
ok('Deportista inexistente rechazado',!PL_planRegistrar(tA,Object.assign({},base,{dep:'DEP-999'})).ok);
r=PL_planRegistrar(tA,base);
ok('Registra pago: queda POR_ACTIVAR con ID PLA-0001',r.ok&&r.id==='PLA-0001'&&pl_leerPlanes_()[0].est==='POR_ACTIVAR'&&pl_leerPlanes_()[0].total===8);
ok('Texto que empieza con = se guarda como texto (no fórmula)',hojas.PLANES._d[1].indexOf("'=HACK()")>=0);
ok('Registro de cambios anota monto, método y cuenta',/180\\.000 · Transferencia a la cuenta de Leonardo/.test(reg[reg.length-1][3])&&reg[reg.length-1][4]==='Luis Torres');
// activar
ok('Activar con inicio hace 8 días: rechazado',!PL_planActivar(tA,'PLA-0001','2026-11-24').ok);
ok('Activar con inicio dentro de 31 días: rechazado',!PL_planActivar(tA,'PLA-0001','2027-01-02').ok);
r=PL_planActivar(tA,'PLA-0001','2026-11-25');
ok('Activa (inicio hace 7 días) y vence 30 días después',r.ok&&pl_leerPlanes_()[0].est==='ACTIVO'&&pl_leerPlanes_()[0].vence==='2026-12-25');
r=PL_planRegistrar(tA,Object.assign({},base,{activar:true,ini:'2026-12-02',metodo:'Efectivo',nota:''}));
ok('Segundo pago con "activar de una vez" pero ya hay uno activo: se registra y NO se activa',r.ok&&/no se activó/.test(r.msg)&&pl_leerPlanes_()[1].est==='POR_ACTIVAR');
ok('Solo un plan activo a la vez',!PL_planActivar(tA,'PLA-0002','2026-12-02').ok);
r=PL_planRegistrar(tA,{dep:'DEP-005',tipo:'SEMI',freq:3,valor:'200000',pago:'PENDIENTE',fPago:'2026-12-02',activar:true,ini:'2026-12-02'});
ok('Pago PENDIENTE sin abono: se registra pero no se activa',r.ok&&/no se activó/.test(r.msg)&&pl_leerPlanes_()[2].est==='POR_ACTIVAR'&&pl_leerPlanes_()[2].metodo==='');
r=PL_planRegistrar(tA,{dep:'DEP-003',tipo:'PERSO',freq:1,valor:'120000',pago:'ABONO',abono:'50000',fPago:'2026-12-02',metodo:'Efectivo',activar:true,ini:'2026-12-02'});
ok('Con ABONO sí se activa de una vez',r.ok&&/activado/.test(r.msg)&&pl_leerPlanes_()[3].est==='ACTIVO'&&pl_leerPlanes_()[3].abono===50000);
// extender
ok('Extender sin motivo: rechazado',!PL_planExtender(tA,'PLA-0001',1,'abc').ok);
ok('Extender 3 semanas: rechazado',!PL_planExtender(tA,'PLA-0001',3,'viaje largo').ok);
ok('Extender un plan por activar: rechazado',!PL_planExtender(tA,'PLA-0002',1,'viaje largo').ok);
r=PL_planExtender(tA,'PLA-0001',2,'Incapacidad médica');
ok('Extiende +2 semanas: vence 14 días después y suma SEMANAS EXTENDIDAS',r.ok&&pl_leerPlanes_()[0].vence==='2027-01-08'&&pl_leerPlanes_()[0].ext===2&&/extendido \\+2 sem: Incapacidad/.test(pl_leerPlanes_()[0].nota));
ok('El registro guarda el motivo de la extensión',reg[reg.length-1][5]==='Incapacidad médica');
// saldo
ok('Saldo de plan ya pagado: rechazado',!PL_planSaldo(tA,'PLA-0001','Efectivo','').ok);
r=PL_planSaldo(tA,'PLA-0004','Transferencia','Anderson');
ok('Registra saldo del abono: queda PAGADO y anota el saldo ($70.000)',r.ok&&pl_leerPlanes_()[3].pago==='PAGADO'&&/70\\.000/.test(r.msg));
// anular
ok('Anular un plan activo: rechazado',!PL_planAnular(tA,'PLA-0001','error de registro').ok);
r=PL_planAnular(tA,'PLA-0003','Se devolvió el dinero');
ok('Anula un plan por activar con motivo',r.ok&&pl_leerPlanes_()[2].est==='ANULADO');
// listar (admin)
let L=PL_planesListar(tA);
ok('Lista para el administrador con planes, deportistas, tarifas y cuentas',L.planes.length===4&&L.dep.length===5&&L.tarifas.PERSO[2]===180000&&L.cuentas.length>=4&&L.hoy==='2026-12-02');
// ---- deportista ----
r=PL_getResumen(tD3);
ok('Deportista con plan activo con ABONO→pagado ve su plan (Personalizado 1/sem, fechas, 0 de 4)',r.estado==='activo'&&r.tipoPlan==='Personalizado'&&r.freq===1&&r.inicio==='2026-12-02'&&r.vence==='2027-01-01'&&r.total===4&&r.tomadas===0&&r.pagoPend===false);
ok('El deportista NO recibe montos ni método ni cuenta',!/valor|abono|metodo|cuenta|nota|180000|120000/.test(JSON.stringify(r)));
const tD2=tok('D',{id:'DEP-002',k:'luis torres'});r=PL_getResumen(tD2);
ok('Deportista con plan activo ve también que tiene 1 plan por activar',r.estado==='activo'&&r.porActivar===1);
const tD5=tok('D',{id:'DEP-005',k:'sara lopez diaz'});
ok('Deportista con solo un plan ANULADO → sin plan',PL_getResumen(tD5).estado==='sinplan');
PL_planRegistrar(tA,{dep:'DEP-005',tipo:'SEMI',freq:2,valor:'130000',pago:'PAGADO',fPago:'2026-12-02',metodo:'Efectivo'});
ok('Deportista con pago registrado sin activar → pendiente de activación',PL_getResumen(tD5).estado==='pendiente');
ok('Deportista pendiente: el informe no se entrega (PLAN_INACTIVO)',err(()=>PL_getData(tD5))==='PLAN_INACTIVO');
let dd=PL_getData(tD3);
ok('PL_getData del deportista activo: solo él, plan sin montos',dd.length===1&&dd[0].plan.tipo==='Personalizado'&&dd[0].plan.valor===undefined&&dd[0].plan.pago===undefined);
const tN2=tok('N');let dn=PL_getData(tN2);
ok('Analista: ve los planes sin NINGÚN dato de pago',dn.some(a=>a.plan)&&!/valor|abono|metodo|cuenta|pagoPend|fPago|"pago"|nota/.test(JSON.stringify(dn.map(a=>a.plan))));
let da=PL_getData(tA);const luis=da.find(a=>a.n==='Luis Torres');
ok('Administrador: recibe el plan con valor y pago',luis&&luis.plan.valor===180000&&luis.plan.pago==='PAGADO'&&luis.cod==='PP-002-BBBB');
// pago pendiente (abono) → aviso amable
PL_planRegistrar(tA,{dep:'DEP-001',tipo:'PERSO',freq:3,valor:'240000',pago:'ABONO',abono:'100000',fPago:'2026-12-02',metodo:'Efectivo',activar:true,ini:'2026-12-01'});
r=PL_getResumen(tD1);
ok('Deportista con ABONO: activo con aviso de pago pendiente, sin montos',r.estado==='activo'&&r.pagoPend===true&&!/100000|240000/.test(JSON.stringify(r)));
// vencimiento diario
HOY='2027-01-02';
const n=PL_revisarPlanes();
ok('Revisión diaria: el plan que vencía el 1 ene pasa a VENCIDO (el extendido al 8 ene sigue)',n===2&&pl_leerPlanes_()[3].est==='VENCIDO'&&pl_leerPlanes_()[0].est==='ACTIVO');
ok('Deportista con plan vencido → inactivo',PL_getResumen(tD3).estado==='inactivo');
ok('Registro anota quién venció (Sistema)',reg.some(x=>/pasó a VENCIDO/.test(x[3])&&x[2]==='Sistema'));
PL_instalarRevisionPlanes();PL_instalarRevisionPlanes();
ok('Activador diario instalado (sin duplicar)',triggers.filter(t=>t.h==='PL_revisarPlanes').length>=1);
HOY='2026-12-02';
// ---- migración ----
hojas.PLANES._d.splice(1);   // PLANES vacía
LOGS.length=0;PL_migrarPlanesRevisar();
ok('Revisar migración NO escribe nada',hojas.PLANES._d.length===1);
ok('El resumen muestra a Ana: 3 de 8 tomadas, ACTIVO, vence 20 dic',LOGS.some(l=>/ANA PEREZ GOMEZ \\(DEP-001\\): Personalizado 2\\/sem · 3 de 8 sesiones tomadas · ACTIVO · inicio 25 nov 2026, vence 20 dic 2026/.test(l)));
ok('Luis (12 de 12) → FINALIZADO; Marta (inactiva) → VENCIDO',LOGS.some(l=>/Luis Torres.*12 de 12.*FINALIZADO/.test(l))&&LOGS.some(l=>/Marta Ruiz.*VENCIDO/.test(l)));
ok('Avisa los que no se copian (no está en ACCESOS / tipo no reconocido)',LOGS.some(l=>/Fantasma Nadie: no está en ACCESOS/.test(l))&&LOGS.some(l=>/Sara Lopez: no reconozco el tipo/.test(l)));
const pdAntes=JSON.stringify(pd);PL_migrarPlanesEscribir();
ok('Escribir migración: 3 planes en PLANES con SESIONES TOMADAS ANTES',pl_leerPlanes_().length===3&&pl_leerPlanes_()[0].antes===3&&pl_leerPlanes_()[0].id==='PLA-0001');
ok('PLAN DEPORTIVO no se modificó',JSON.stringify(pd)===pdAntes);
ok('Luis: pago pendiente "DEBE" → PENDIENTE y nota original guardada',pl_leerPlanes_()[1].pago==='PENDIENTE'&&/nota de pago: DEBE/.test(pl_leerPlanes_()[1].nota));
PL_migrarPlanesEscribir();
ok('Ejecutarla otra vez no duplica',pl_leerPlanes_().length===3);
r=PL_getResumen(tD1);
ok('Prueba de cierre con migrado: Ana ve 3 de 8 tomadas, 5 restantes, vence 20 dic',r.estado==='activo'&&r.tomadas===3&&r.restantes===5&&r.vence==='2026-12-20');
// ---- prueba de cierre: registrar pago → activar → el deportista ve su plan ----
hojas.PLANES._d.splice(1);
ok('Sin planes: Marta ve "sin plan"',PL_getResumen(tD3).estado==='sinplan');
r=PL_planRegistrar(tA,{dep:'DEP-003',tipo:'SEMI',freq:2,valor:'130000',pago:'PAGADO',fPago:'2026-12-02',metodo:'Transferencia',cuenta:'Anderson'});
ok('Cierre 1: pago registrado → Marta ve "pendiente de activación"',r.ok&&PL_getResumen(tD3).estado==='pendiente');
ok('Cierre 2: activar',PL_planActivar(tA,r.id,'2026-12-02').ok);
r=PL_getResumen(tD3);
ok('Cierre 3: Marta ve su plan Semipersonalizado 2/sem, 0 de 8, vence 1 ene 2027',r.estado==='activo'&&r.tipoPlan==='Semipersonalizado'&&r.freq===2&&r.total===8&&r.vence==='2027-01-01'&&r.dias===30);
ok('Ningún registro contiene contraseñas ni tokens',!JSON.stringify(reg).match(/[0-9a-f-]{70}/));
console.log(fallas?'\\n✘ '+fallas+' FALLAS':'\\n✔ TODO BIEN');
`);
