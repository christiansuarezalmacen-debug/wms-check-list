try{if(window.location.hash.indexOf('access_token=')>-1)sessionStorage.setItem('wms_hash_google',window.location.hash)}catch(e){}
// ===== WMS - LOGICA =====
var SMS_ACTIVO = false;
var navStack=['p1'];
function actualizarBadgePlan(){
  var b=document.getElementById('badgePlan'); if(!b) return;
  var plan=(typeof empresaActual!=='undefined'&&empresaActual&&empresaActual.plan)||localStorage.getItem('plan_elegido')||'';
  var nombres={basico_5:'⭐ PLAN BÁSICO · 5',crecimiento_10:'⭐ PLAN CRECIMIENTO · 10',empresa_20:'⭐ PLAN EMPRESA · 20',flotilla_40:'⭐ PLAN FLOTILLA · 40',empresarial_ilimitado:'⭐ PLAN EMPRESARIAL · ILIMITADO'};
  if(nombres[plan]) b.textContent=nombres[plan];
}
setInterval(actualizarBadgePlan,800);
var descTipo='montacargas',descDias=30;
function abrirDescargas(t){
  descTipo=t; descDias=30;
  var titulos={montacargas:'Historial de Montacargas',vehiculos:'Historial de Vehículos',bitacora:'Historial de Bitácora de Ruta'};
  document.getElementById('descTitulo').textContent=titulos[t];
  var sel=document.getElementById('descUnidad');
  sel.innerHTML='<option value="">Todas las unidades</option>';
  var lista=t==='montacargas'?(window.listaMontacargas||[]):t==='vehiculos'?(window.listaVehiculos||[]):[];
  lista.forEach(function(u){var o=document.createElement('option');o.value=u.num;o.textContent='Unidad '+u.num;sel.appendChild(o);});
  document.getElementById('descFechas').style.display='none';
  document.querySelectorAll('.desc-chip').forEach(function(c){var es30=c.textContent.trim()==='30 días';c.style.background=es30?'#FEF3C7':'#fff';c.style.borderColor=es30?'#F59E0B':'#E2E8F0';c.style.fontWeight=es30?'800':'700';});
  show('p-descargas');
  actualizarConteoDescargas();
}
function selPeriodo(el,d){
  descDias=d;
  document.querySelectorAll('.desc-chip').forEach(function(c){c.style.background='#fff';c.style.borderColor='#E2E8F0';c.style.fontWeight='700';});
  el.style.background='#FEF3C7'; el.style.borderColor='#F59E0B'; el.style.fontWeight='800';
  var f=document.getElementById('descFechas');
  if(d==='custom'){
    f.style.display='flex';
    var hoy=new Date(),ini=new Date(); ini.setDate(hoy.getDate()-60);
    document.getElementById('descDesde').value=ini.toISOString().slice(0,10);
    document.getElementById('descHasta').value=hoy.toISOString().slice(0,10);
  }else f.style.display='none';
  actualizarConteoDescargas();
}
function rangoDescargas(){
  var hoy=new Date(),hasta=hoy.toISOString().slice(0,10),desde;
  if(descDias==='custom'){desde=document.getElementById('descDesde').value;hasta=document.getElementById('descHasta').value;}
  else{var ini=new Date();ini.setDate(hoy.getDate()-descDias);desde=ini.toISOString().slice(0,10);}
  return{desde:desde,hasta:hasta};
}
async function obtenerRegistrosDescarga(){
  var tablas={montacargas:'checklist_montacargas',vehiculos:'checklist_camiones',bitacora:'bitacora_rutas'};
  var r=rangoDescargas(),unidad=document.getElementById('descUnidad').value;
  var q=supabaseClient.from(tablas[descTipo]).select('*').eq('empresa_correo',empresaActual.correo).gte('fecha',r.desde).lte('fecha',r.hasta).order('fecha',{ascending:false}).order('id',{ascending:false});
    if(unidad)q=q.eq(descTipo==='vehiculos'?'num_economico':'unidad',unidad);
  var res=await q;
  if(res.error){alert('Error: '+res.error.message);return[];}
  return res.data||[];
}
async function actualizarConteoDescargas(){
  var c=document.getElementById('descConteo');c.textContent='Buscando registros…';
  var datos=await obtenerRegistrosDescarga();
  c.textContent=datos.length?('✅ '+datos.length+' registro(s) en este periodo'):'Sin registros en este periodo';
}
async function descargarHistorial(formato){
  var datos=await obtenerRegistrosDescarga();
  if(!datos.length){alert('No hay registros en ese periodo campeón');return;}
  var r=rangoDescargas(),nombre='historial_'+descTipo+'_'+r.desde+'_a_'+r.hasta;
  if(formato==='excel'){
    var cols=Object.keys(datos[0]).filter(function(k){return k!=='id'&&k!=='empresa_correo';});
    var csv='\ufeff'+cols.join(';')+'\n';
    datos.forEach(function(d){csv+=cols.map(function(k){var v=d[k];if(v&&typeof v==='object')v=JSON.stringify(v);return '"'+String(v==null?'':v).replace(/"/g,'""')+'"';}).join(';')+'\n';});
    var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=nombre+'.csv';a.click();
  }else{
    var filas=datos.map(function(d){return '<tr><td>'+(d.fecha||'')+'</td><td>'+(d.operador||d.chofer||'')+'</td><td>'+(d.unidad||'')+'</td><td>'+(d.turno||'')+'</td><td>'+(d.comentario||d.observaciones||'')+'</td></tr>';}).join('');
    var w=window.open('','_blank');
    w.document.write('<html><head><title>'+nombre+'</title><style>body{font-family:Arial}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:8px;font-size:12px}th{background:#0A1E3C;color:#fff}</style></head><body><h2>'+document.getElementById('descTitulo').textContent+'</h2><p>'+r.desde+' a '+r.hasta+' · '+datos.length+' registro(s)</p><table><tr><th>Fecha</th><th>Operador</th><th>Unidad</th><th>Turno</th><th>Comentario</th></tr>'+filas+'</table></body></html>');
    w.document.close();setTimeout(function(){w.print();},400);
  }
}
setTimeout(function(){
  var u=document.getElementById('descUnidad'),d1=document.getElementById('descDesde'),d2=document.getElementById('descHasta');
  if(u)u.addEventListener('change',actualizarConteoDescargas);
  if(d1)d1.addEventListener('change',actualizarConteoDescargas);
  if(d2)d2.addEventListener('change',actualizarConteoDescargas);
},500);
function show(id, push){
  try{
    if(push===undefined) push=true;
    var protegidas=['p-admin-menu','p-alta-empleado','p-consulta-usuarios','p-consulta-camiones','p-consulta-montacargas','p-consulta-bitacora','p-descargas','p-reportes','p4','p-checklist','p-nueva-pass','p-cambiar-pin','p-alta-montacargas','p-alta-vehiculo'];
    if(protegidas.indexOf(id)>=0 && !window.sesionActiva && id!=='p-nueva-pass' && id!=='p-cambiar-pin'){alert('Por favor, inicia sesión primero');id='p1';}
    var todos=['p1','p2-admin','p2-admin-registro','p-verificacion','p-felicidades','p-olvido','p-suscripcion','p2-operador','p4','p-admin-menu','p-alta-empleado','p-consulta-usuarios','p-consulta-camiones','p-consulta-montacargas','p-consulta-bitacora','p-descargas','p-reportes','p-checklist','p-nueva-pass','p-cambiar-pin','p-alta-montacargas','p-alta-vehiculo'];
    for(var i=0;i<todos.length;i++){var el=document.getElementById(todos[i]);if(el)el.classList.add('hidden');}
    var dest=document.getElementById(id);if(dest)dest.classList.remove('hidden');
    window.scrollTo(0,0);
    if(push && navStack[navStack.length-1]!==id){navStack.push(id);try{history.pushState({pantalla:id},'', '#'+id);}catch(e){}}
    if(id==='p2-operador'){cargarDatosGuardados();}
    if((id==='p-admin-menu' || id==='p-consulta-montacargas' || id==='p-consulta-camiones') && typeof actualizarContadoresEquipos==='function') actualizarContadoresEquipos();
  }catch(e){var d=document.getElementById(id);if(d){d.classList.remove('hidden');}}
}
function abrirMenuAdmin(){document.getElementById('menuOverlayAdmin').style.display='block';document.getElementById('menuPanelAdmin').style.display='flex';}
function cerrarMenuAdmin(){document.getElementById('menuOverlayAdmin').style.display='none';document.getElementById('menuPanelAdmin').style.display='none';}
function irMenuAdmin(id){cerrarMenuAdmin();show(id);}
window.addEventListener('popstate', function(e){
  var cam=document.getElementById('camaraModal');
  if(cam && cam.style.display==='flex'){ cerrarCamaraHD(); try{history.pushState({pantalla:'p-checklist'},'', '#p-checklist');}catch(err){} return; }
  if(navStack.length>1){navStack.pop();var anterior=navStack[navStack.length-1]||'p1';show(anterior, false);}
  else {try{history.pushState({pantalla:'p1'},'', '#p1');}catch(err){}}
});
try{history.replaceState({pantalla:'p1'},'', '#p1');}catch(e){}
var SUPABASE_URL='https://jcubuvoilbqbtpeuajrp.supabase.co';
var SUPABASE_ANON_KEY='sb_publishable_MVCEb9ZZxJRPunTz5uJExg_vMn3xduY';
var CORREO_SOPORTE='teamsupporthelp@gmail.com';
var supabaseClient=null;
try{if(window.supabase)supabaseClient=supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);}catch(e){supabaseClient=null;}
window.sesionActiva=false;
var usuarios=[],empresaActual=null,operadorActual=null,tipoChecklistActual='montacargas';
var logoEmpresaURL='';try{logoEmpresaURL=localStorage.getItem('wms_logo')||'./icon-512.png';}catch(e){logoEmpresaURL='./icon-512.png';}
var fotosFinalesArr=[];var streamHD=null;
var fotosCamaraAceptadas=[];
var fotoCamaraTemporal=null;
var flashEncendido=false;
function actualizarBotonFlash(){
  var b=document.getElementById('btnFlashCamara');
  if(b){ b.textContent = flashEncendido ? '⚡ On' : '⚡ Off'; b.style.background = flashEncendido ? '#FBBF24' : '#1E293B'; b.style.color = flashEncendido ? '#000' : '#fff'; }
}
async function toggleFlashCamara(){
  try{
    if(!streamHD){ alert('Primero abre la cámara'); return; }
    var track=streamHD.getVideoTracks()[0];
    var caps=track.getCapabilities ? track.getCapabilities() : {};
    if(!caps.torch){ alert('Este teléfono no tiene flash para la cámara trasera.'); return; }
    flashEncendido=!flashEncendido;
    await track.applyConstraints({advanced:[{torch:flashEncendido}]});
    actualizarBotonFlash();
  }catch(e){ alert('No se pudo prender el flash: '+e.message); }
}
function regresarCamaraHD(){ cerrarCamaraHD(); }
function actualizarContadorCamara(){var el=document.getElementById('contadorFotosCamara');if(el)el.textContent=fotosCamaraAceptadas.length+' / 10';}
function pintarHistorialCamara(){var box=document.getElementById('historialFotosCamara');if(!box)return;box.innerHTML='';fotosCamaraAceptadas.forEach(function(src,i){var img=document.createElement('img');img.src=src;img.style.cssText='width:56px;height:56px;object-fit:cover;border-radius:10px;border:2px solid #fff;flex-shrink:0';img.onclick=function(){if(confirm('¿Deseas quitar esta foto?')){fotosCamaraAceptadas.splice(i,1);pintarHistorialCamara();}};box.appendChild(img);});actualizarContadorCamara();}
function aceptarFotoCamara(){if(!fotoCamaraTemporal)return;if(fotosCamaraAceptadas.length>=10){alert('Ya cuentas con 10 fotos');return;}fotosCamaraAceptadas.push(fotoCamaraTemporal);fotoCamaraTemporal=null;var p=document.getElementById('previewCamaraNueva');if(p)p.style.display='none';pintarHistorialCamara();}
function rechazarFotoCamara(){fotoCamaraTemporal=null;var p=document.getElementById('previewCamaraNueva');if(p)p.style.display='none';}
var usuarioCambiandoPin=null;
function generarSalt(){var a=new Uint8Array(16);crypto.getRandomValues(a);return Array.from(a).map(function(b){return b.toString(16).padStart(2,'0')}).join('');}
async function hashConSalt(texto, salt){var enc=new TextEncoder();var data=enc.encode(salt+'::'+texto);var buf=await crypto.subtle.digest('SHA-256', data);return Array.from(new Uint8Array(buf)).map(function(b){return b.toString(16).padStart(2,'0')}).join('');}

// ===== AUTO-GUARDADO / BORRADOR - CORREGIDO: YA SI RESTAURA =====
function guardarBorrador(){
  try{
    var chk=document.getElementById('p-checklist');
    if(!chk || chk.classList.contains('hidden')) return;
    var radios={};
    var inputs=document.querySelectorAll('#itemsChecklist input[type="radio"]:checked');
    inputs.forEach(function(r){ radios[r.name]=r.value; });
    var b={
      tipo:tipoChecklistActual,
      fecha: new Date().toISOString(),
      dFecha: document.getElementById('dFecha') ? document.getElementById('dFecha').value : '',
      dOperador: document.getElementById('dOperador') ? document.getElementById('dOperador').value : '',
      dTurno: document.getElementById('dTurno') ? document.getElementById('dTurno').value : '',
      dUnidad: document.getElementById('dUnidad') ? document.getElementById('dUnidad').value : '',
      dTipo: document.getElementById('dTipo') ? document.getElementById('dTipo').value : '',
      dHorometro: document.getElementById('dHorometro') ? document.getElementById('dHorometro').value : '',
      dCombustible: document.getElementById('dCombustible') ? document.getElementById('dCombustible').value : '',
      dBateria: document.getElementById('dBateria') ? document.getElementById('dBateria').value : '',
      vFecha: document.getElementById('vFecha') ? document.getElementById('vFecha').value : '',
      vOperador: document.getElementById('vOperador') ? document.getElementById('vOperador').value : '',
      vTurno: document.getElementById('vTurno') ? document.getElementById('vTurno').value : '',
      vNum: document.getElementById('vNumEconomico') ? document.getElementById('vNumEconomico').value : '',
      vKm: document.getElementById('vKilometraje') ? document.getElementById('vKilometraje').value : '',
      vTipo: document.getElementById('vTipoVehiculo') ? document.getElementById('vTipoVehiculo').value : '',
      vComb: document.getElementById('vTipoCombustible') ? document.getElementById('vTipoCombustible').value : '',
      vNivelComb: document.getElementById('vNivelCombustible') ? document.getElementById('vNivelCombustible').value : '',
      vNivelBat: document.getElementById('vNivelBateria') ? document.getElementById('vNivelBateria').value : '',
      comentario: document.getElementById('comentarioFinal') ? document.getElementById('comentarioFinal').value : '',
      radios: radios,
      tablero: fotoTableroData ? 'SI' : 'NO'
    };
    localStorage.setItem('wms_borrador', JSON.stringify(b));
  }catch(e){}
}
function cargarBorrador(){
  try{
    var b=JSON.parse(localStorage.getItem('wms_borrador')||'null');
    if(!b) return false;
    if(b.tipo!==tipoChecklistActual) return false;
    // 1. Primero poner los valores de los selects que cambian los puntos, SIN re-renderizar todavia
    function set(id,val){ var el=document.getElementById(id); if(el && val!==undefined && val!=='') el.value=val; }
    set('dFecha',b.dFecha); set('dOperador',b.dOperador); set('dTurno',b.dTurno); set('dUnidad',b.dUnidad); set('dTipo',b.dTipo); set('dHorometro',b.dHorometro); set('dCombustible',b.dCombustible); set('dBateria',b.dBateria);
    set('vFecha',b.vFecha); set('vOperador',b.vOperador); set('vTurno',b.vTurno); set('vNumEconomico',b.vNum); set('vKilometraje',b.vKm); set('vTipoVehiculo',b.vTipo); set('vTipoCombustible',b.vComb); set('vNivelCombustible',b.vNivelComb); set('vNivelBateria',b.vNivelBat);
    set('comentarioFinal',b.comentario);
    // 2. Mostrar / ocultar combustible / bateria SIN re-renderizar el checklist
    var boxComb=document.getElementById('boxNivelCombustibleVehiculo');
    var boxBat=document.getElementById('boxNivelBateriaVehiculo');
    if(boxComb && boxBat){
      if(b.vComb==='Eléctrico'){ boxComb.classList.add('hidden'); boxBat.classList.remove('hidden'); }
      else if(b.vComb==='Híbrido'){ boxComb.classList.remove('hidden'); boxBat.classList.remove('hidden'); }
      else { boxComb.classList.remove('hidden'); boxBat.classList.add('hidden'); }
    }
    var boxC=document.getElementById('boxCombustible');
    var boxB=document.getElementById('boxBateria');
    if(boxC && boxB){
      var esGas = b.dTipo!=='Electrico';
      boxC.classList.toggle('hidden',!esGas); boxB.classList.toggle('hidden',esGas);
      var cl=document.getElementById('dClase'); if(cl) cl.value = esGas ? 'Montacargas Gas' : 'Montacargas Eléctrico';
    }
    // 3. AHORA SI re-renderizar UNA sola vez con los valores ya puestos
    renderItemsChecklist();
    // 4. Y DESPUES poner las palomitas, sin volver a re-renderizar. Aqui estaba el error antes.
    if(b.radios){ Object.keys(b.radios).forEach(function(name){ var r=document.querySelector('input[name="'+name+'"][value="'+b.radios[name]+'"]'); if(r) r.checked=true; }); }
    // 5. Pintar cuadrito verde / rojo sin re-renderizar
    if(b.tipo==='camiones' && b.vNum){
      var listaV=window.listaVehiculos||[];
      var encV=listaV.find(function(v){ return String(v.num||'').trim()===String(b.vNum).trim(); });
      pintarCuadritoNumero(document.getElementById('vNumEconomico'), encV ? 'ok' : 'mal');
      var mOk=document.getElementById('msgVehiculoEncontrado'); var mNo=document.getElementById('msgVehiculoNoEncontrado');
      if(mOk) mOk.style.display = encV ? 'block' : 'none';
      if(mNo) mNo.style.display = encV ? 'none' : 'block';
    }
    if(b.tipo==='montacargas' && b.dUnidad){
      var listaM=window.listaMontacargas||[];
      var encM=listaM.find(function(m){ return String(m.num||'').trim()===String(b.dUnidad).trim(); });
      pintarCuadritoNumero(document.getElementById('dUnidad'), encM ? 'ok' : 'mal');
      var mOk2=document.getElementById('msgMontacargasEncontrado'); var mNo2=document.getElementById('msgMontacargasNoEncontrado');
      if(mOk2) mOk2.style.display = encM ? 'block' : 'none';
      if(mNo2) mNo2.style.display = encM ? 'none' : 'block';
    }
    return true;
  }catch(e){ return false; }
}
function limpiarBorrador(){ try{localStorage.removeItem('wms_borrador');}catch(e){} }
function limpiarChecklist(){
  if(!confirm('¿Deseas limpiar todo y empezarlo de nuevo?')) return;
  limpiarBorrador();
  fotoTableroData=null; fotoTableroTemporal=null; fotosFinalesArr=[];
  try{document.getElementById('previewFotos').innerHTML='';}catch(e){}
  try{document.getElementById('comentarioFinal').value='';}catch(e){}
  var t=tipoChecklistActual;
  // Abrir limpio sin preguntar por borrador
  abrirChecklist(t, true);
  // Limpiar campos que abrirChecklist no limpia en modo borrador
  try{document.getElementById('dUnidad').value=''; pintarCuadritoNumero(document.getElementById('dUnidad'),'');}catch(e){}
  try{document.getElementById('vNumEconomico').value=''; pintarCuadritoNumero(document.getElementById('vNumEconomico'),'');}catch(e){}
  limpiarBorrador();
  alert('¡Listo! Ya quedó limpio, puedes empezarlo de nuevo.');
}
setInterval(function(){ guardarBorrador(); }, 2000);
document.addEventListener('change', function(){ guardarBorrador(); });
document.addEventListener('input', function(){ guardarBorrador(); });

var PUNTOS_MONTACARGAS=["Horquillas en Buen estado (No quebradas, dobladas o fisuradas)","Carro porta horquillas","Mastil o torre de elevacion (Sube y Baja sin dificultad)","Desplazador del mastil","Inclinacion del mastil","Mangueras en buen estado","Cadenas en buen estado","Llanta delantera izquierda","Llanta delantera derecha","Llanta trasera izquierda","Llanta trasera derecha","Direccion del volante","Nivel del aceite Hidraulico","Mangeras del mastil sin fugas","Cadenas del Mastil bien sujetas y ajustadas","Asiento en buen estado","Cinturon de seguridad","Palancas de control hidraulico (Todas hacen su funcion)","Freno de mano","Espejo retrovisor","Direccionales","Alarma de reversa","Luces de navegacion","Luces de trabajo o reflectores delanteros","Guarda o parrilla protectora de cabina","Torreta","Boton de emergencia","Extinguidor (Vigente y Cargado)","Cilindro de Gas LP","Mangueras de Gas LP","Explica Golpes y Daños en Carroceria (Comenta)"];
function puntosVehiculoPorTipo(tipo){
  if(tipo==='Carro' || tipo==='Pick Up'){
    return ["Tarjeta de Circulación Vigente","Holograma de Verificación","Póliza de Seguro Vigente","Foto del Tablero Visible Tacómetro, Nivel de Combustible","Faro delantero izquierdo (Alta y Baja)","Faro delantero derecho (Alta y Baja)","Direccional Izquierda (delantera y trasera)","Direccional Derecha (delantera y trasera)","Intermitentes (delanteros y traseros)","Lámparas de Reversa","Llanta delantera Izquierda","Llanta delantera Derecha","Llanta trasera Izquierda","Llanta trasera derecha","Llanta de Refacción (si cuenta con ella que este funcional y presión adecuada)","Espejo retrovisor derecho","Espejo retrovisor izquierdo","Parabrisas (Roto, estrellado o fisurado)","Anticongelante","Aceite de Motor","Líquido de Frenos","Líquido de Clutch","Extinguidor (Vigente y Cargado)"];
  }
  if(tipo==='1.5 Toneladas' || tipo==='3.5 Toneladas' || tipo==='5 Toneladas' || tipo==='Rabón' || tipo==='Torton'){
    return ["Tarjeta de Circulación Vigente","Holograma de Verificación","Póliza de Seguro Vigente","Foto del Tablero Visible Tacómetro, Nivel de Combustible","Faro delantero izquierdo (Alta y Baja)","Faro delantero derecho (Alta y Baja)","Direccional Izquierda (delantera y trasera)","Direccional Derecha (delantera y trasera)","Intermitentes (delanteros y traseros)","Lámparas de Reversa","Luces de navegación caja","Luces de navegación cabina","Llanta delantera Izquierda","Llanta delantera Derecha","Llanta trasera Izquierda","Llanta trasera derecha","Llantas traseras dual lado izquierdo","Llantas traseras dual lado derecho","Llanta de Refacción (si cuenta con ella que este funcional y presión adecuada)","Espejo retrovisor y Cóncavo derecho","Espejo retrovisor y Cóncavo izquierdo","Parabrisas (Roto, estrellado o fisurado)","Anticongelante","Aceite de Motor","Líquido de Frenos","Líquido de Clutch","Fugas de Aire en Mangueras y o Tanque caso de ser Neumático","Válvula de Estacionamiento o Bendix sin fugas y no Roto ni quebrado","Extinguidor (Vigente y Cargado)","Usa Urea O Adblue"];
  }
  if(tipo==='Tráiler'){
    return ["Tarjeta de Circulación Vigente","Holograma de Verificación","Póliza de Seguro Vigente","Foto del Tablero Visible Tacómetro, Nivel de Combustible","Faro delantero izquierdo (Alta y Baja)","Faro delantero derecho (Alta y Baja)","Direccional Izquierda (delantera y trasera)","Direccional Derecha (delantera y trasera)","Intermitentes (delanteros y traseros)","Lámparas de Reversa","Luces de navegación caja","Luces de navegación cabina","Luces de navegación del remolque","Direccionales Reversa e Intermitentes del Remolque","Llanta delantera Izquierda","Llanta delantera Derecha","Llanta trasera Izquierda","Llanta trasera derecha","Llantas traseras dual lado izquierdo","Llantas traseras dual lado derecho","Llantas dual del Remolque Lado Izquierdo","Llantas dual del Remolque Lado Derecho","Llanta de Refacción (si cuenta con ella que este funcional y presión adecuada)","Espejo retrovisor y Cóncavo derecho","Espejo retrovisor y Cóncavo izquierdo","Parabrisas (Roto, estrellado o fisurado)","Anticongelante","Aceite de Motor","Líquido de Frenos","Líquido de Clutch","Fugas de Aire en Mangueras y o Tanque caso de ser Neumático","Válvula de Estacionamiento o Bendix sin fugas y no Roto ni quebrado","Extinguidor (Vigente y Cargado)","Usa Urea O Adblue"];
  }
  return ["Tarjeta de Circulación Vigente","Holograma de Verificación","Póliza de Seguro Vigente","Foto del Tablero Visible Tacómetro, Nivel de Combustible","Faro delantero izquierdo (Alta y Baja)","Faro delantero derecho (Alta y Baja)","Direccional Izquierda (delantera y trasera)","Direccional Derecha (delantera y trasera)","Intermitentes (delanteros y traseros)","Lámparas de Reversa","Llanta delantera Izquierda","Llanta delantera Derecha","Llanta trasera Izquierda","Llanta trasera derecha","Llanta de Refacción (si cuenta con ella que este funcional y presión adecuada)","Espejo retrovisor derecho","Espejo retrovisor izquierdo","Parabrisas (Roto, estrellado o fisurado)","Anticongelante","Aceite de Motor","Líquido de Frenos","Líquido de Clutch","Extinguidor (Vigente y Cargado)"];
}
var PUNTOS_CAMIONES=puntosVehiculoPorTipo('Carro');
var PUNTOS_BITACORA=["Kilometraje inicial","Nivel de combustible","Destino de ruta","Hora de salida","Documentos de carga"];
function puntosDe(t){
  if(t==='montacargas') return PUNTOS_MONTACARGAS;
  if(t==='camiones'){
    var tv='Carro'; try{ tv=document.getElementById('vTipoVehiculo').value||'Carro'; }catch(e){}
    return puntosVehiculoPorTipo(tv);
  }
  return PUNTOS_BITACORA;
}
function esPuntoGasLP(texto){var t=(texto||'').toLowerCase();return t.indexOf('gas lp')>=0;}
function puntosVisibles(){var base=puntosDe(tipoChecklistActual);if(tipoChecklistActual!=='montacargas') return base;var tipo='';try{tipo=document.getElementById('dTipo').value;}catch(e){tipo='Gas';}if(tipo==='Electrico'){return base.filter(function(p){return !esPuntoGasLP(p);});}return base;}
var fotoTableroData=null;
var fotoTableroTemporal=null;
function abrirFotoTablero(){var i=document.getElementById('inputFotoTablero'); if(i) i.click();}
function onFotoTableroChange(e){
  var f=e.target.files[0]; if(!f) return;
  var r=new FileReader();
  r.onload=function(){
    fotoTableroData=r.result;
    fotoTableroTemporal=null;
    if(window.fotosFinalesArr && fotosFinalesArr.length<10){
      fotosFinalesArr.unshift(fotoTableroData);
      if(typeof renderFotos==='function') renderFotos();
    }
    renderItemsChecklist();
    guardarBorrador();
  };
  r.readAsDataURL(f); e.target.value='';
}
function aceptarFotoTablero(){ if(fotoTableroTemporal){ fotoTableroData=fotoTableroTemporal; fotoTableroTemporal=null; renderItemsChecklist(); } }
function rechazarFotoTablero(){ fotoTableroTemporal=null; renderItemsChecklist(); }
function eliminarFotoTablero(){
  if(!fotoTableroData) return;
  if(!confirm('¿Deseas quitar esta foto del tablero y tomar otra?')) return;
  fotoTableroData=null; fotoTableroTemporal=null;
  if(window.fotosFinalesArr && fotosFinalesArr.length){
    fotosFinalesArr.shift();
    if(typeof renderFotos==='function') renderFotos();
  }
  renderItemsChecklist();
  guardarBorrador();
}
function renderItemsChecklist(){
  var c=document.getElementById('itemsChecklist'); if(!c) return; c.innerHTML='';
  puntosVisibles().forEach(function(item,i){
    if(item.indexOf('Foto del Tablero')>=0){
      var btnTablero = fotoTableroData
        ? '<span style="width:38px;height:38px;border-radius:10px;background:#DCFCE7;color:#166534;border:2px solid #22C55E;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900">✅</span>'
        : '<button type="button" onclick="abrirFotoTablero()" style="width:38px;height:38px;border-radius:10px;background:#2563EB;color:#fff;border:none;font-size:18px;cursor:pointer;line-height:1">📷</button>';
      c.innerHTML+='<div class="fila-check"><b>'+(i+1)+'. '+item+'</b>'
      +'<label class="check-mini" style="display:flex;align-items:center;justify-content:center">'+btnTablero+'</label>'
      +'<label class="check-mini mal" style="display:flex;align-items:center;justify-content:center"><button type="button" onclick="eliminarFotoTablero()" style="display:'+(fotoTableroData?'flex':'none')+';width:38px;height:38px;border-radius:50%;background:#EF4444;color:#fff;border:none;font-size:18px;cursor:pointer;align-items:center;justify-content:center;line-height:1">❌</button></label></div>'
      +'<input type="file" id="inputFotoTablero" accept="image/*" capture="environment" style="display:none" onchange="onFotoTableroChange(event)">';
      return;
    }
    c.innerHTML+='<div class="fila-check"><b>'+(i+1)+'. '+item+'</b><label class="check-mini"><input type="radio" name="chk'+i+'" value="BUEN ESTADO"></label><label class="check-mini mal"><input type="radio" name="chk'+i+'" value="MAL ESTADO"></label></div>';
  });
  try{var n=puntosVisibles().length; if(tipoChecklistActual==='montacargas') document.getElementById('tituloChecklist').innerText='🏗️ Checklist Montacargas - '+n+' puntos'; if(tipoChecklistActual==='camiones') document.getElementById('tituloChecklist').innerText='🚚 Checklist Vehículo - '+n+' puntos';}catch(e){}
}
function hoyISO(){return new Date().toISOString().slice(0,10)}
function verContrasena(){try{var t=document.getElementById('verPass').checked?'text':'password';document.getElementById('pass1').type=t;document.getElementById('pass2').type=t;}catch(e){}}
function abrirLegal(tipo){document.getElementById(tipo==='terminos'?'modalTerminos':'modalPrivacidad').style.display='flex';}
function cerrarLegal(){document.getElementById('modalTerminos').style.display='none';document.getElementById('modalPrivacidad').style.display='none';}
function marcarReq(id, ok, texto){var el=document.getElementById(id); if(!el) return;el.classList.toggle('ok', ok);el.textContent = texto;}
function validarPass(){var p1=document.getElementById('pass1').value||'';var p2=document.getElementById('pass2').value||'';marcarReq('req8', p1.length>=8, '8 caracteres');marcarReq('reqMay', /[A-Z]/.test(p1), '1 Mayúscula');marcarReq('reqMin', /[a-z]/.test(p1), '1 Minúscula');marcarReq('reqEsp', /[@$#%&]/.test(p1), '1 Caracter especial @$#%&');var inp1=document.getElementById('pass1'), inp2=document.getElementById('pass2');var passValida = p1.length>=8 && /[A-Z]/.test(p1) && /[a-z]/.test(p1) && /[@$#%&]/.test(p1);inp1.classList.toggle('input-ok', passValida);inp1.classList.toggle('input-mal', p1.length>0 && !passValida);if(p2.length>0){var coincide = p1===p2 && passValida;inp2.classList.toggle('input-ok', coincide);inp2.classList.toggle('input-mal', !coincide);inp1.classList.toggle('input-ok', coincide);} else {inp2.classList.remove('input-ok','input-mal');}return passValida;}
function passEsValida(){var p=document.getElementById('pass1').value||'';return p.length>=8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /[@$#%&]/.test(p);}
var datosPendientes=null;
function generarToken(){var a=new Uint8Array(32);crypto.getRandomValues(a);return Array.from(a).map(function(b){return b.toString(16).padStart(2,'0')}).join('');}
async function enviarCorreoVerificacion(correo,nombre,token){var res=await fetch('/api/send-email',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({to:correo,nombre:nombre,token:token})});var data=await res.json().catch(function(){return{}});if(!res.ok)throw new Error((data.error||'No se pudo enviar el correo')+' | '+(data.details||'sin detalle'));return data;}
async function reenviarCorreoVerificacion(){
  if(!datosPendientes){try{datosPendientes=JSON.parse(localStorage.getItem('wms_pendiente')||'null');}catch(e){}}
  if(!datosPendientes||!datosPendientes.correo){alert('Por favor, vuelve a Activar Suscripción');return;}
  if(!supabaseClient){alert('Sin internet');return;}
  var token=generarToken();var expira=new Date(Date.now()+30*60*1000).toISOString();
  var up=await supabaseClient.from('empresas').update({verificacion_token:token,verificacion_expira:expira}).eq('correo',datosPendientes.correo).eq('estado','pendiente');
  if(up.error){alert('No se pudo reenviar: '+up.error.message);return;}
  try{await enviarCorreoVerificacion(datosPendientes.correo,datosPendientes.nombre,token);}catch(e){alert('No se pudo reenviar el correo: '+e.message);return;}
  var m=document.getElementById('msgVerif');m.classList.remove('hidden');m.innerHTML='✅ Te reenviamos la liga a <b>'+datosPendientes.correo+'</b>. La liga anterior ya no sirve.';
}
async function crearEmpresaEnSupabase(datos){
  var fila={nombre_empresa:datos.empresa,correo:datos.correo,telefono:datos.telefono,pass:datos.pass_hash,pass_salt:datos.pass_salt,estado:'pendiente',fin_prueba:null,correo_verificado:false,verificacion_token:datos.token,verificacion_expira:datos.expira,nombre_admin:datos.nombre||'',plan:datos.plan||localStorage.getItem('plan_elegido')||'basico_5'};
  return await supabaseClient.from('empresas').insert([fila]).select().single();
}
async function verificarLigaCorreo(){
  var token=new URLSearchParams(window.location.search).get('verificar');
  if(!token)return;
  if(!supabaseClient){alert('Sin internet');return;}
  var res=await supabaseClient.from('empresas').select('*').eq('verificacion_token',token).single();
  if(res.error||!res.data){alert('Esta liga ya no sirve. Por favor, solicita otra con REENVIAR CORREO.');show('p-verificacion');return;}
  if(new Date(res.data.verificacion_expira)<new Date()){alert('Esta liga venció. Por favor, solicita otra con REENVIAR CORREO.');try{localStorage.setItem('wms_pendiente',JSON.stringify({correo:res.data.correo,nombre:res.data.nombre_admin||''}));}catch(e){}datosPendientes={correo:res.data.correo,nombre:res.data.nombre_admin||''};show('p-verificacion');return;}
  var fin=new Date(Date.now()+7*24*60*60*1000).toISOString();
  var up=await supabaseClient.from('empresas').update({estado:'prueba',fin_prueba:fin,correo_verificado:true,verificacion_token:null,verificacion_expira:null}).eq('correo',res.data.correo).select().single();
  if(up.error){alert('No se pudo confirmar: '+up.error.message);return;}
  try{localStorage.removeItem('wms_pendiente');}catch(e){}
  empresaActual=up.data;window.sesionActiva=true;
  ponerNombreAdmin(up.data.nombre_admin,up.data.nombre_empresa);
  mostrarPrueba();aplicarLogo();
  try{history.replaceState({pantalla:'p-felicidades'},'','#p-felicidades');}catch(e){}
  show('p-felicidades');
}
setTimeout(verificarLigaCorreo,600);
function ponerNombreAdmin(nombre, empresa){
  try{var el=document.getElementById('nombreEmpresa2'); if(el) el.innerText=nombre||'Administrador';}catch(e){}
  try{var topE=document.getElementById('nombreEmpresaTop'); if(topE) topE.innerText=empresa||'';}catch(e){}
  try{localStorage.setItem('wms_admin_nombre', nombre||'');}catch(e){}
  try{localStorage.setItem('wms_empresa_nombre', empresa||'');}catch(e){}
}
async function confirmarCodigoVerificacion(){
  var codigo=document.getElementById('codigoVerif').value.trim();
  if(!datosPendientes){ try{datosPendientes=JSON.parse(localStorage.getItem('wms_pendiente')||'null');}catch(e){} }
  if(!datosPendientes){alert('No hay registro pendiente. Por favor, vuelve a Activar Suscripción.'); return;}
  if(SMS_ACTIVO){
    if(codigo!==datosPendientes.codigo){alert('Código incorrecto. Por favor, revisa tu SMS.'); return;}
    if(Date.now()>datosPendientes.expira){alert('Código vencido. Por favor, selecciona REENVIAR CÓDIGO.'); return;}
  }
  if(!supabaseClient){alert('Sin internet'); return;}
  var res=await crearEmpresaEnSupabase(datosPendientes);
  if(res.error){alert('No se pudo crear: '+res.error.message); return;}
  clearInterval(timerInterval);
  try{localStorage.removeItem('wms_pendiente');}catch(e){}
  empresaActual=res.data; window.sesionActiva=true;
  ponerNombreAdmin(datosPendientes.nombre, datosPendientes.empresa);
  mostrarPrueba(); aplicarLogo();
  show('p-felicidades');
}
function irAlPanelDespuesRegistro(){ if(empresaActual){ show('p-admin-menu'); } else { show('p2-admin'); } }
function cerrarSesion(){window.sesionActiva=false;empresaActual=null;operadorActual=null;usuarioCambiandoPin=null;navStack=['p1'];try{localStorage.removeItem('wms_sesion_operador');}catch(e){}try{localStorage.removeItem('wms_borrador');}catch(e){}try{document.getElementById('opPass').value='';}catch(e){}try{cerrarMenuAdmin();}catch(e){}show('p1');}
function aplicarLogo(){
  try{
    var la=document.getElementById('logoAdmin'); if(la) la.src=logoEmpresaURL;
    var lo=document.getElementById('logoOperador'); if(lo) lo.src=logoEmpresaURL;
    var pv=document.getElementById('prevLogo');
    var tieneLogo = logoEmpresaURL && logoEmpresaURL.indexOf('icon-512')===-1;
    if(pv){
      if(tieneLogo){ pv.src=logoEmpresaURL; pv.style.display='block'; }
      else { pv.src=''; pv.style.display='none'; }
    }
    var sin=document.getElementById('sinLogoTxt'); if(sin) sin.style.display = tieneLogo ? 'none' : 'block';
    var btn=document.getElementById('btnEliminarLogo'); if(btn) btn.style.display = tieneLogo ? 'inline-block' : 'none';
  }catch(e){}
}
function subirLogo(e){
  var f=e.target.files[0]; if(!f) return;
  if(f.size > 5*1024*1024){ alert('Ese logo pesa mucho. Por favor, elige uno de menos de 5MB.'); e.target.value=''; return; }
  if(f.type.indexOf('image/')!==0){ alert('Por favor, elige una imagen PNG o JPG.'); e.target.value=''; return; }
  var r=new FileReader();
  r.onload=function(){
    var img=new Image();
    img.onload=function(){
      try{
        var maxW=600, maxH=600, w=img.width, h=img.height;
        var scale=Math.min(1, maxW/w, maxH/h);
        var cw=Math.round(w*scale), ch=Math.round(h*scale);
        var c=document.createElement('canvas'); c.width=cw; c.height=cw; c.height=ch;
        var ctx=c.getContext('2d'); ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,cw,ch);
        ctx.drawImage(img,0,0,cw,ch);
        var out = f.type==='image/png' ? c.toDataURL('image/png') : c.toDataURL('image/jpeg',0.9);
        logoEmpresaURL=out;
        try{localStorage.setItem('wms_logo',logoEmpresaURL)}catch(err){ alert('Logo guardado, pero es muy pesado para este dispositivo. Por favor, intenta con uno más pequeño.'); }
        aplicarLogo();
        alert('¡Listo! Ya quedó tu logo.');
      }catch(err){ logoEmpresaURL=r.result; try{localStorage.setItem('wms_logo',logoEmpresaURL)}catch(e2){} aplicarLogo(); }
    };
    img.onerror=function(){ logoEmpresaURL=r.result; try{localStorage.setItem('wms_logo',logoEmpresaURL)}catch(e){} aplicarLogo(); };
    img.src=r.result;
  };
  r.readAsDataURL(f);
  e.target.value='';
}
function eliminarLogo(){
  if(!confirm('¿Deseas eliminar tu logo?')) return;
  logoEmpresaURL='./icon-512.png';
  try{localStorage.removeItem('wms_logo');}catch(e){}
  aplicarLogo();
  alert('Logo eliminado. Ya puedes subir otro.');
}
async function abrirCamaraHD(){
  var m=document.getElementById('camaraModal');m.style.display='flex';
  fotosCamaraAceptadas=[];fotoCamaraTemporal=null;flashEncendido=false;actualizarBotonFlash();
  var pp=document.getElementById('previewCamaraNueva');if(pp)pp.style.display='none';pintarHistorialCamara();
  try{
    if(streamHD){streamHD.getTracks().forEach(function(t){t.stop()});}
    streamHD=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});
    var v=document.getElementById('videoHD');v.srcObject=streamHD;await v.play();
    try{history.pushState({pantalla:'camara'},'', '#camara');}catch(e){}
  }catch(e){alert('No se pudo abrir la cámara HD. Por favor, revisa el permiso de cámara.\n'+e.message);document.getElementById('fotosFinales').click();}
}
function cerrarCamaraHD(){
  try{if(streamHD)streamHD.getTracks().forEach(function(t){t.stop()});}catch(e){}
  flashEncendido=false;actualizarBotonFlash();
  var p=document.getElementById('previewCamaraNueva');if(p)p.style.display='none';fotoCamaraTemporal=null;
  fotosCamaraAceptadas.forEach(function(src){if(fotosFinalesArr.length<10)fotosFinalesArr.push(src);});
  fotosCamaraAceptadas=[];pintarHistorialCamara();renderFotos();document.getElementById('camaraModal').style.display='none';
  guardarBorrador();
}
function renderFotos(){var pv=document.getElementById('previewFotos');pv.innerHTML='';fotosFinalesArr.forEach(function(data,idx){var wrap=document.createElement('div');wrap.className='foto-item';var img=document.createElement('img');img.src=data;img.className='preview-foto';var btn=document.createElement('button');btn.className='btn-borrar-foto';btn.innerHTML='×';btn.type='button';btn.onclick=function(){fotosFinalesArr.splice(idx,1);renderFotos();};wrap.appendChild(img);wrap.appendChild(btn);pv.appendChild(wrap);});}
function tomarFotoHD(){
  try{
    var v=document.getElementById('videoHD');if(!v.videoWidth){alert('Por favor, espera a que cargue la cámara.');return;}
    if(fotosCamaraAceptadas.length>=10){alert('Ya cuentas con 10 fotos.');return;}
    if(fotosFinalesArr.length>=10){alert('Ya cuentas con 10 fotos.');return;}
    var c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;var ctx=c.getContext('2d');ctx.drawImage(v,0,0,c.width,c.height);
    var data=c.toDataURL('image/jpeg',0.82);
    fotoCamaraTemporal=data;var imgEl=document.getElementById('imgPreviewCamara');if(imgEl)imgEl.src=data;var prev=document.getElementById('previewCamaraNueva');if(prev)prev.style.display='flex';
  }catch(e){alert('No se pudo tomar la foto: '+e.message);}
}
function cargarDatosGuardados(){try{var op=JSON.parse(localStorage.getItem('wms_op_login')||'null');if(op){document.getElementById('opEmpresa').value=op.empresa||'';document.getElementById('opUsuario').value=op.usuario||'';}}catch(e){}try{var ad=JSON.parse(localStorage.getItem('wms_admin_login')||'null');if(ad){document.getElementById('loginCorreo').value=ad.correo||'';}}catch(e){}}
function mostrarPrueba(){if(!empresaActual)return;try{var card=document.getElementById('cardSuscripcion');if(card)card.style.display=empresaActual.estado==='activo'?'none':'block';var ee=document.getElementById('estadoEmpresa');var est=empresaActual.estado||'prueba';ee.innerText=est==='bloqueado'?'Sin suscripción':'Prueba';ee.style.color=est==='bloqueado'?'#EF4444':'#FBBF24';;var fin=new Date(empresaActual.fin_prueba);var dias=Math.ceil((fin-new Date())/(1000*60*60*24));document.getElementById('diasPrueba').innerText=empresaActual.estado==='activo'?'Suscripción activa - $'+precioPlan()+' / mes':dias>0?'Te quedan '+dias+' días gratis, después $'+precioPlan()+' / mes':'Tu prueba terminó';}catch(e){}}
function soloDigitos(t){return (t||'').replace(/\D/g,'');}
function enmascararTelefono(tel){var d=soloDigitos(tel);if(d.length>=10) d=d.slice(-10);if(d.length<2) return '+52 *******--';return '+52 *******' + d.slice(-2);}
function esPinValido(pin){if(!/^\d{4}$/.test(pin)) return false;if(['0000','1111','1234','4321','9999','0001'].indexOf(pin)>=0) return false;return true;}
async function registrar(){
  var googlePend=null;
  try{googlePend=JSON.parse(localStorage.getItem('wms_google_pendiente')||'null')}catch(e){}
  var correoPre=(document.getElementById('regCorreo').value||'').trim().toLowerCase();
  var esGoogle=!!(googlePend&&googlePend.correo===correoPre);
  var p1=document.getElementById('pass1').value,p2=document.getElementById('pass2').value;
  if(!esGoogle){
    if(!passEsValida()){alert('Tu contraseña debe tener 8 caracteres, 1 mayúscula, 1 minúscula y 1 caracter especial @$#%&');return}
    if(p1!==p2){alert('Las contraseñas no coinciden');return}
  }
  if(!document.getElementById('aceptoTerminos').checked || !document.getElementById('aceptoPrivacidad').checked){alert('Por favor, acepta Términos y Aviso de Privacidad para continuar.');return}
  var emp=document.getElementById('empresa').value||'', nombre=document.getElementById('regNombre').value||'', correo=correoPre, telefono=soloDigitos(document.getElementById('regTelefono').value);
  if(!emp||!nombre){alert('Por favor, ingresa nombre de empresa y tu nombre');return}
  if(!correo){alert('Por favor, ingresa tu correo');return}
  if(telefono.length<10){alert('Por favor, ingresa tu teléfono de 10 dígitos');return}
  if(!supabaseClient){alert('Sin internet');return}
  var planElegido=localStorage.getItem('plan_elegido')||'basico_5';
  if(esGoogle){
    var yaG=await supabaseClient.from('empresas').select('*').eq('correo',correo).maybeSingle();
    if(yaG.data && yaG.data.estado!=='pendiente'){alert('Ese correo ya tiene cuenta. Por favor, inicia sesión con Google.');show('p2-admin');return;}
    var saltG=generarSalt(); var hashG=await hashConSalt(generarToken(),saltG);
    var finG=new Date(Date.now()+7*24*60*60*1000).toISOString();
    var datosG={nombre_empresa:emp,nombre_admin:nombre,correo:correo,telefono:telefono.slice(-10),pass:hashG,pass_salt:saltG,plan:planElegido,estado:'prueba',fin_prueba:finG};
    var resG=yaG.data?await supabaseClient.from('empresas').update(datosG).eq('correo',correo).select().single():await supabaseClient.from('empresas').insert(datosG).select().single();
    if(resG.error){alert('No se pudo activar: '+resG.error.message);return;}
    try{localStorage.removeItem('wms_google_pendiente')}catch(e){}
    empresaActual=resG.data;window.sesionActiva=true;
    ponerNombreAdmin(nombre,emp);mostrarPrueba();aplicarLogo();await cargarUsuarios();
    alert('¡Listo '+nombre+'! Tu prueba de 7 días quedó activada.');
    show('p-admin-menu');return;
  }
  var salt=generarSalt(); var pass_hash=await hashConSalt(p1, salt);
  var token=generarToken(); var expira=new Date(Date.now()+30*60*1000).toISOString();
  datosPendientes={empresa:emp,nombre:nombre,correo:correo,telefono:telefono.slice(-10),pass_hash:pass_hash,pass_salt:salt,token:token,expira:expira,plan:planElegido};
  var ya=await supabaseClient.from('empresas').select('correo,estado').eq('correo',correo).maybeSingle();
  if(ya.data && ya.data.estado!=='pendiente'){alert('Ese correo ya tiene cuenta. Por favor, inicia sesión.');show('p2-admin');return;}
  var res;
  if(ya.data){
    res=await supabaseClient.from('empresas').update({nombre_empresa:emp,nombre_admin:nombre,telefono:telefono.slice(-10),pass:pass_hash,pass_salt:salt,verificacion_token:token,verificacion_expira:expira,plan:datosPendientes.plan}).eq('correo',correo);
  }else{
    res=await crearEmpresaEnSupabase(datosPendientes);
  }
  if(res.error){alert('No se pudo registrar: '+res.error.message);return;}
  try{localStorage.setItem('wms_pendiente',JSON.stringify({correo:correo,nombre:nombre}));}catch(e){}
  try{await enviarCorreoVerificacion(correo,nombre,token);}catch(e){alert('Tu cuenta quedó pendiente, pero no se pudo enviar el correo: '+e.message);return;}
  document.getElementById('textoVerificacion').innerText='Te enviamos una liga a '+correo;
  var m=document.getElementById('msgVerif');m.classList.remove('hidden');m.innerHTML='✅ Revisa tu correo <b>'+correo+'</b> y presiona CONFIRMAR MI CUENTA';
  show('p-verificacion');
}
async function iniciarSesion(){
  var correo=document.getElementById('loginCorreo').value,pass=document.getElementById('loginPass').value;
  if(!correo||!pass){alert('Por favor, ingresa tu correo y tu contraseña');return}
  if(!supabaseClient){alert('Sin internet. Por favor, revisa tu conexión.');return}
  var res=await supabaseClient.from('empresas').select('*').eq('correo',correo).single();
  if(res.error||!res.data){alert('Correo o contraseña incorrectos.');return}
  var hashIntento=await hashConSalt(pass, res.data.pass_salt||'');
  if(hashIntento!==res.data.pass){alert('Correo o contraseña incorrectos.');return}
    if(res.data.estado==='pendiente'){datosPendientes={correo:res.data.correo,nombre:res.data.nombre_admin||''};try{localStorage.setItem('wms_pendiente',JSON.stringify(datosPendientes));}catch(e){}document.getElementById('textoVerificacion').innerText='Tu cuenta sigue pendiente. Te enviamos una liga a '+res.data.correo;show('p-verificacion');return;}
  var fin=new Date(res.data.fin_prueba);
  if(res.data.estado==='bloqueado'||(res.data.estado==='prueba'&&fin<new Date())){empresaActual=res.data;alert('Se acabaron tus 7 días gratis. Por favor, activa tu suscripción de $'+((PLANES[empresaActual.plan]||PLANES.crecimiento_10).precio)+' / mes.');show('p-suscripcion');return}
  try{localStorage.setItem('wms_admin_login',JSON.stringify({correo:correo}))}catch(e){}
  empresaActual=res.data;window.sesionActiva=true;
  var nomAdmin = res.data.nombre_admin || '';
  if(!nomAdmin){ try{nomAdmin=localStorage.getItem('wms_admin_nombre')||'';}catch(e){} }
  if(nomAdmin && !res.data.nombre_admin && supabaseClient){
    try{await supabaseClient.from('empresas').update({nombre_admin:nomAdmin}).eq('correo',correo);}catch(e){}
  }
  ponerNombreAdmin(nomAdmin, res.data.nombre_empresa);
  mostrarPrueba();aplicarLogo();await cargarUsuarios();show('p-admin-menu')
}
function activarSuscripcionGoogle(){alert('Aquí Google Play va a abrir su ventana de pago. Suscripción: $'+((PLANES[(typeof empresaActual!=='undefined'&&empresaActual&&empresaActual.plan)]||PLANES.crecimiento_10).precio)+' / mes. Escríbenos a '+CORREO_SOPORTE)}
async function enviarRecuperacion(){
  var telefono=soloDigitos(document.getElementById('telefonoOlvido').value);
  if(telefono.length<10){alert('Por favor, ingresa tu número de 10 dígitos');return}
  if(!supabaseClient){alert('Sin internet');return}
  var telefonoCompleto='+52'+telefono.slice(-10);
  var res=await supabaseClient.from('empresas').select('*').eq('telefono',telefono).single();
  var m=document.getElementById('msgOlvido');m.classList.remove('hidden');
  m.innerHTML='⏳ Enviando tu código por SMS...';
  if(res.data){
    document.getElementById('nuevoPassCorreo').value=res.data.correo||'';
    var codigo=Math.floor(100000+Math.random()*900000).toString();
    try{localStorage.setItem('wms_codigo_recuperacion', JSON.stringify({codigo:codigo, correo:res.data.correo, expira:Date.now()+10*60*1000}));}catch(e){}
    if(!SMS_ACTIVO){ m.innerHTML='✅ Verificación pausada. Ya puedes ingresar tu contraseña nueva.'; setTimeout(function(){show('p-nueva-pass')}, 800); return; }
    try{ await enviarSMS(telefonoCompleto, 'Tu codigo WMS Check List es: '+codigo+'. Tienes 10 minutos para usarlo.'); m.innerHTML='✅ ¡Listo! Te enviamos tu código por SMS a <b>'+enmascararTelefono(telefono)+'</b>.<br>1. Por favor, ingresa tu código de 6 dígitos<br>2. Crear contraseña nueva y Actualizar'; }catch(e){ m.innerHTML='❌ No se pudo enviar el SMS: '+e.message; return; }
    setTimeout(function(){show('p-nueva-pass')}, 1200);
  } else { m.innerHTML='✅ ¡Listo! Si ese número está registrado, te enviamos tu código por SMS a <b>'+enmascararTelefono(telefono)+'</b>.'; }
}
async function actualizarPass(){
  var correo=document.getElementById('nuevoPassCorreo').value, codigoIngresado=document.getElementById('codigoRecuperacion').value, n1=document.getElementById('nuevoPass1').value, n2=document.getElementById('nuevoPass2').value;
  if(n1!==n2){alert('Las contraseñas no coinciden');return}
  if(n1.length<8){alert('Mínimo 8 caracteres, con mayúscula, minúscula y @$#%&');return}
  var guardado=null; try{guardado=JSON.parse(localStorage.getItem('wms_codigo_recuperacion')||'null');}catch(e){}
  if(SMS_ACTIVO){ if(!guardado || guardado.codigo!==codigoIngresado || Date.now()>guardado.expira || guardado.correo!==correo){alert('Código incorrecto o vencido. Por favor, solicita otro código.');return} }
  if(!supabaseClient){alert('Sin internet');return}
  var salt2=generarSalt(); var hash2=await hashConSalt(n1, salt2);
  var res=await supabaseClient.from('empresas').update({pass:hash2, pass_salt:salt2}).eq('correo',correo);
  if(res.error){alert('No se pudo: '+res.error.message);return}
  try{localStorage.removeItem('wms_codigo_recuperacion');}catch(e){}
  alert('¡Listo! Tu contraseña nueva ya quedó.');show('p2-admin')
}
async function cargarUsuarios(){if(!empresaActual||!supabaseClient)return;var res=await supabaseClient.from('usuarios').select('id,nombre,usuario,rol,telefono,empresa_correo,debe_cambiar_pin,reset_permitido').eq('empresa_correo',empresaActual.correo);usuarios=res.data||[];renderUsuarios()}
async function loginOperador(){
  var emp=document.getElementById('opEmpresa').value,usu=document.getElementById('opUsuario').value,pass=document.getElementById('opPass').value;
  if(!emp||!usu||!pass){alert('Por favor, completa empresa, usuario y PIN');return}
  if(!/^\d{4}$/.test(pass)){alert('Tu PIN debe ser de 4 dígitos.');return}
  if(!supabaseClient){alert('Sin internet. Por favor, revisa tu conexión.');return}
  var res=await supabaseClient.from('usuarios').select('*').eq('usuario',usu).single();
  if(res.error||!res.data){alert('Usuario o PIN incorrectos. Por favor, informa a tu administrador para que te apoye.');return}
  var hashPin=await hashConSalt(pass, res.data.pass_salt||'');
  if(hashPin!==res.data.pass){alert('Usuario o PIN incorrectos.');return}
  if(res.data.debe_cambiar_pin===true || res.data.reset_permitido===true){
    usuarioCambiandoPin=res.data;
    try{document.getElementById('nuevoPin1').value='';document.getElementById('nuevoPin2').value='';}catch(e){}
    try{document.getElementById('tituloCambiarPin').innerText = res.data.reset_permitido===true ? 'Crea tu PIN nuevo' : 'Crea tu PIN nuevo';}catch(e){}
    try{document.getElementById('textoCambiarPin').innerText='Hola '+res.data.nombre+', por favor, actualiza el PIN temporal por uno propio de 4 dígitos.';}catch(e){}
    window.sesionActiva=true;
    show('p-cambiar-pin');
    return;
  }
  try{localStorage.setItem('wms_op_login',JSON.stringify({empresa:emp,usuario:usu}))}catch(e){}
  operadorActual=res.data;document.getElementById('nombreEmpresa').innerText=res.data.nombre||usu;window.sesionActiva=true;
  try{localStorage.setItem('wms_sesion_operador', JSON.stringify({nombre:res.data.nombre||usu, usuario:usu, empresa:emp}));}catch(e){}
  await cargarMontacargasNube(res.data.empresa_correo);
  await cargarVehiculosNube(res.data.empresa_correo);
  aplicarLogo();show('p4');
}
async function olvidoPinOperador(){
  var usu=document.getElementById('opUsuario').value;
  if(!usu){alert('Por favor, ingresa primero tu usuario');return}
  if(!supabaseClient){alert('Sin internet');return}
  var res=await supabaseClient.from('usuarios').select('*').eq('usuario',usu).single();
  if(res.error||!res.data){alert('No encontramos ese usuario. Por favor, informa a tu administrador para que lo revise.');return}
  if(res.data.reset_permitido!==true){
    alert('🔒 Candado activado.\nPor favor, informa a tu administrador para que te habilite el Restablecer PIN y puedas crear uno nuevo.');
    return;
  }
  usuarioCambiandoPin=res.data;
  try{document.getElementById('nuevoPin1').value='';document.getElementById('nuevoPin2').value='';}catch(e){}
  try{document.getElementById('textoCambiarPin').innerText='Tu administrador te habilitó el cambio, '+res.data.nombre+'. Por favor, crea tu PIN nuevo de 4 dígitos.';}catch(e){}
  window.sesionActiva=true;
  show('p-cambiar-pin');
}
async function guardarNuevoPin(){
  if(!usuarioCambiandoPin){alert('Por favor, vuelve a entrar con tu PIN temporal');show('p1');return}
  var p1=document.getElementById('nuevoPin1').value||'';
  var p2=document.getElementById('nuevoPin2').value||'';
  if(!esPinValido(p1)){alert('PIN de 4 dígitos. Por favor, evita usar 1234 ni 0000.');return}
  if(p1!==p2){alert('Los PIN no coinciden. Por favor, ingrésalos iguales.');return}
  var hashViejo=await hashConSalt(p1, usuarioCambiandoPin.pass_salt||'');
  if(hashViejo===usuarioCambiandoPin.pass){alert('Ese es el mismo PIN temporal. Por favor, elige uno diferente, que solo tú conozcas.');return}
  if(!supabaseClient){alert('Sin internet');return}
  var saltNuevo=generarSalt(); var hashNuevo=await hashConSalt(p1, saltNuevo);
  var res=await supabaseClient.from('usuarios').update({pass:hashNuevo, pass_salt:saltNuevo, debe_cambiar_pin:false, reset_permitido:false}).eq('id', usuarioCambiandoPin.id);
  if(res.error){alert('No se pudo guardar: '+res.error.message);return}
  var empresaGuardada=''; var usuarioGuardado=usuarioCambiandoPin.usuario||'';
  try{empresaGuardada=document.getElementById('opEmpresa').value||'';}catch(e){}
  usuarioCambiandoPin=null;
  window.sesionActiva=false; operadorActual=null;
  try{document.getElementById('opPass').value='';}catch(e){}
  try{document.getElementById('opEmpresa').value=empresaGuardada;}catch(e){}
  try{document.getElementById('opUsuario').value=usuarioGuardado;}catch(e){}
  alert('¡Listo! Ya quedó tu PIN nuevo.\nAhora por favor, ingresa empresa, usuario y tu PIN nuevo para entrar a trabajar.');
  show('p1');
  setTimeout(function(){show('p2-operador');},100);
}
async function guardarEmpleado(){
  var nombre=document.getElementById('empNombre').value,usuario=document.getElementById('empUsuario').value,pass=document.getElementById('empPass').value,rol=document.getElementById('empRol').value,tel=document.getElementById('empTel').value;
  if(!nombre||!usuario||!pass){alert('Por favor, completa nombre, usuario y PIN');return}
  if(!esPinValido(pass)){alert('PIN de 4 dígitos. Por favor, evita usar 1234 ni 0000.');return}
  if(!supabaseClient){alert('Sin internet');return}
  var saltPin=generarSalt(); var hashPin=await hashConSalt(pass, saltPin);
  var res=await supabaseClient.from('usuarios').insert([{empresa_correo:empresaActual.correo,nombre:nombre,usuario:usuario,pass:hashPin,pass_salt:saltPin,rol:rol,telefono:tel,debe_cambiar_pin:true,reset_permitido:false}]);
  if(res.error){alert('No se pudo: '+res.error.message);return}
  alert('¡Listo! '+nombre+' creado con PIN temporal '+pass+'\nPor favor, coméntale: "Este es tu PIN temporal, por favor entra y cámbialo por el tuyo"');
  ['empNombre','empUsuario','empPass','empRol','empTel'].forEach(function(i){document.getElementById(i).value=''});await cargarUsuarios();show('p-consulta-usuarios')
}
function renderUsuarios(){var l=document.getElementById('listaUsuarios');document.getElementById('totalUsuarios').innerText=usuarios.length;document.getElementById('sinUsuarios').style.display=usuarios.length?'none':'block';l.innerHTML='';usuarios.forEach(function(u){var esTemporal = u.debe_cambiar_pin===true; var desbloqueado = u.reset_permitido===true; l.innerHTML+='<div class="usuario-card"><div><b>'+u.nombre+'</b><span>Usuario: '+u.usuario+'</span><span>PIN: **** '+(esTemporal?'• PIN temporal - pendiente de cambio':desbloqueado?'• Habilitado para cambiar PIN':'• PIN propio')+'</span><span>Rol: '+(u.rol||'Sin rol')+' '+(u.telefono?'• Tel: '+u.telefono:'')+'</span></div><div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end"><button class="btn-trash" onclick="eliminarUsuario(\''+u.id+'\',\''+u.nombre+'\')">🗑️</button><button onclick="restablecerPIN(\''+u.id+'\',\''+u.nombre+'\')" style="background:none;border:none;color:#2563eb;text-decoration:underline;font-size:11px;cursor:pointer">Restablecer PIN</button></div></div>'});}
async function restablecerPIN(id,nombre){
  if(!confirm('¿Deseas habilitar a '+nombre+' para que cree su PIN nuevo?'))return;
  if(!supabaseClient){alert('Sin internet');return}
  var res=await supabaseClient.from('usuarios').update({reset_permitido:true}).eq('id',id);
  if(res.error){alert('No se pudo: '+res.error.message);return}
  alert('¡Listo! Ya se habilitó el cambio para '+nombre+'.\nPor favor, coméntale que seleccione ¿Olvidaste tu PIN? y cree su PIN nuevo.');
  await cargarUsuarios();
}
async function eliminarUsuario(id,nombre){if(!confirm('¿Deseas eliminar a '+nombre+'?'))return;if(supabaseClient)await supabaseClient.from('usuarios').delete().eq('id',id);await cargarUsuarios();}
function actualizarTipo(){var t=document.getElementById('dTipo').value,esGas=t==='Gas';document.getElementById('boxCombustible').classList.toggle('hidden',!esGas);document.getElementById('boxBateria').classList.toggle('hidden',esGas);document.getElementById('dClase').value=esGas?'Montacargas Gas':'Montacargas Eléctrico'; renderItemsChecklist();}
function actualizarTipoCombustibleVehiculo(){
  var tipo='';
  try{tipo=document.getElementById('vTipoCombustible').value||'';}catch(e){}
  var boxComb=document.getElementById('boxNivelCombustibleVehiculo');
  var boxBat=document.getElementById('boxNivelBateriaVehiculo');
  if(!boxComb||!boxBat) return;
  if(tipo==='Eléctrico'){ boxComb.classList.add('hidden'); boxBat.classList.remove('hidden'); }
  else if(tipo==='Híbrido'){ boxComb.classList.remove('hidden'); boxBat.classList.remove('hidden'); }
  else { boxComb.classList.remove('hidden'); boxBat.classList.add('hidden'); }
}
function pintarCuadritoNumero(el, estado){
  if(!el) return;
  if(estado==='ok'){ el.style.border='2px solid #22C55E'; el.style.background='#F0FDF4'; el.style.boxShadow='0 0 0 2px rgba(34,197,94,.15)'; }
  else if(estado==='mal'){ el.style.border='2px solid #EF4444'; el.style.background='#FEF2F2'; el.style.boxShadow='0 0 0 2px rgba(239,68,68,.15)'; }
  else { el.style.border=''; el.style.background=''; el.style.boxShadow=''; }
}
function buscarVehiculoPorNumero(){
  var numEl=document.getElementById('vNumEconomico');
  if(!numEl) return null;
  var num=(numEl.value||'').trim();
  var msgOk=document.getElementById('msgVehiculoEncontrado');
  var msgNo=document.getElementById('msgVehiculoNoEncontrado');
  if(msgOk) msgOk.style.display='none';
  if(msgNo) msgNo.style.display='none';
  if(!num){ pintarCuadritoNumero(numEl,''); return null; }
  var lista=window.listaVehiculos||[];
  var encontrado=lista.find(function(v){ return String(v.num||'').trim()===num; });
  if(encontrado){
    try{ if(encontrado.tipo) document.getElementById('vTipoVehiculo').value=encontrado.tipo; }catch(e){}
    try{ if(encontrado.combustible) document.getElementById('vTipoCombustible').value=encontrado.combustible; }catch(e){}
    actualizarTipoCombustibleVehiculo();
    if(tipoChecklistActual==='camiones') renderItemsChecklist();
    pintarCuadritoNumero(numEl,'ok');
    if(msgOk) msgOk.style.display='block';
    return encontrado;
  } else {
    pintarCuadritoNumero(numEl,'mal');
    if(msgNo) msgNo.style.display='block';
    return null;
  }
}
function buscarMontacargasPorNumero(){
  var numEl=document.getElementById('dUnidad');
  if(!numEl) return null;
  var num=(numEl.value||'').trim();
  var msgOk=document.getElementById('msgMontacargasEncontrado');
  var msgNo=document.getElementById('msgMontacargasNoEncontrado');
  if(msgOk) msgOk.style.display='none';
  if(msgNo) msgNo.style.display='none';
  if(!num){ pintarCuadritoNumero(numEl,''); return null; }
  var lista=window.listaMontacargas||[];
  var encontrado=lista.find(function(m){ return String(m.num||'').trim()===num; });
  if(encontrado){
    var comb=(encontrado.combustible||'').toLowerCase();
    var tipoCheck = comb.indexOf('elect')>=0 ? 'Electrico' : 'Gas';
    try{ document.getElementById('dTipo').value=tipoCheck; }catch(e){}
    try{ if(encontrado.clase) document.getElementById('dClase').value=encontrado.clase; }catch(e){}
    if(typeof actualizarTipo==='function') actualizarTipo();
    pintarCuadritoNumero(numEl,'ok');
    if(msgOk) msgOk.style.display='block';
    return encontrado;
  } else {
    pintarCuadritoNumero(numEl,'mal');
    if(msgNo) msgNo.style.display='block';
    return null;
  }
}
function abrirChecklist(tipo, desdeBorrador){
  tipoChecklistActual=tipo;
  var tit={camiones:'🚚 Checklist Camión',montacargas:'🏗️ Checklist Montacargas - 31 puntos',bitacora:'🗺️ Bitácora de Ruta'};
  document.getElementById('tituloChecklist').innerText=tit[tipo];
  var boxM=document.getElementById('boxDatosMontacargas');
  var boxV=document.getElementById('boxDatosVehiculo');
  var esVehiculo=(tipo==='camiones');
  if(boxM) boxM.classList.toggle('hidden', esVehiculo);
  if(boxV) boxV.classList.toggle('hidden', !esVehiculo);
  if(!desdeBorrador){ fotoTableroData=null; fotoTableroTemporal=null; }try{limpiarFirma();}catch(e){}
  if(esVehiculo){
    try{document.getElementById('vFecha').value=hoyISO();}catch(e){}
    try{document.getElementById('vOperador').value=operadorActual?operadorActual.nombre:'';}catch(e){}
    if(!desdeBorrador){ try{document.getElementById('vNumEconomico').value=''; pintarCuadritoNumero(document.getElementById('vNumEconomico'),'');}catch(e){} }
    try{document.getElementById('vKilometraje').value='';}catch(e){}
    try{document.getElementById('vTurno').value='Matutino';}catch(e){}
    try{document.getElementById('vTipoVehiculo').value='Carro';}catch(e){}
    try{document.getElementById('vTipoCombustible').value='Gasolina';}catch(e){}
    try{document.getElementById('vNivelCombustible').value='';}catch(e){}
    try{document.getElementById('vNivelBateria').value='';}catch(e){}
    try{var m1=document.getElementById('msgVehiculoEncontrado'); if(m1) m1.style.display='none';}catch(e){}
    try{var m2=document.getElementById('msgVehiculoNoEncontrado'); if(m2) m2.style.display='none';}catch(e){}
    actualizarTipoCombustibleVehiculo();
  } else {
    document.getElementById('dFecha').value=hoyISO();
    document.getElementById('dOperador').value=operadorActual?operadorActual.nombre:'';
    if(!desdeBorrador){ document.getElementById('dUnidad').value=''; try{pintarCuadritoNumero(document.getElementById('dUnidad'),'');}catch(e){} }
    document.getElementById('dHorometro').value='';
    document.getElementById('dTipo').value='Gas';
    actualizarTipo();
    document.getElementById('dCombustible').value='';
    document.getElementById('dBateria').value='';
    try{var m3=document.getElementById('msgMontacargasEncontrado'); if(m3) m3.style.display='none';}catch(e){}
    try{var m4=document.getElementById('msgMontacargasNoEncontrado'); if(m4) m4.style.display='none';}catch(e){}
  }
  if(!desdeBorrador){
    document.getElementById('comentarioFinal').value='';
    document.getElementById('previewFotos').innerHTML='';
    document.getElementById('fotosFinales').value='';
    fotosFinalesArr=[];
  }
  renderItemsChecklist();
  show('p-checklist');
  if(!desdeBorrador){
    try{
      var b=JSON.parse(localStorage.getItem('wms_borrador')||'null');
      if(b && b.tipo===tipo){
        setTimeout(function(){
          if(confirm('¿Quieres seguir donde te quedaste? Tienes un checklist sin guardar.')){
            // Solo restaurar, sin volver a abrir, para no borrar lo restaurado
            cargarBorrador();
          } else {
            limpiarBorrador();
          }
        }, 300);
      }
    }catch(e){}
  }
}
try{document.getElementById('fotosFinales').addEventListener('change',function(e){var files=Array.from(e.target.files||[]);files.slice(0,10).forEach(function(f){var r=new FileReader();r.onload=function(){if(fotosFinalesArr.length<10){fotosFinalesArr.push(r.result);renderFotos();}};r.readAsDataURL(f)});document.getElementById('fotosFinales').value='';});}catch(e){}
function getLibro(){try{return JSON.parse(localStorage.getItem('wms_libro')||'{}')}catch(e){return{}}}
function setLibro(d){try{localStorage.setItem('wms_libro',JSON.stringify(d))}catch(e){}}
async function guardarChecklist(){
  var faltan=[];puntosVisibles().forEach(function(item,i){if(item.indexOf('Foto del Tablero')>=0){if(!fotoTableroData)faltan.push(i+1);return;}if(!document.querySelector('input[name="chk'+i+'"]:checked'))faltan.push(i+1);});if(faltan.length){alert('Te faltan puntos por marcar: '+faltan.join(', '));var fila=document.querySelectorAll('.fila-check')[faltan[0]-1];if(fila)fila.scrollIntoView({behavior:'smooth',block:'center'});return;}
  if(tipoChecklistActual==='camiones'){
    var numEco=document.getElementById('vNumEconomico').value.trim();
    if(!numEco){alert('Por favor, ingresa el Número económico. Ej. 05');document.getElementById('vNumEconomico').focus();return}
    var vehEncontrado=buscarVehiculoPorNumero();
    var fechaV=document.getElementById('vFecha').value||hoyISO();
    var mesV=fechaV.slice(0,7);
    var tipoCombV=document.getElementById('vTipoCombustible').value;
    var nivelCombV=document.getElementById('vNivelCombustible').value||'';
    var nivelBatV=document.getElementById('vNivelBateria').value||'';
    var nivelMostrarV='';
    if(tipoCombV==='Eléctrico') nivelMostrarV=nivelBatV;
    else if(tipoCombV==='Híbrido') nivelMostrarV='Comb: '+nivelCombV+' | Bat: '+nivelBatV;
    else nivelMostrarV=nivelCombV;
    var datosV={fecha:fechaV,operador:document.getElementById('vOperador').value,turno:document.getElementById('vTurno').value,unidad:numEco,numero_economico:numEco,clase:'Vehículo',tipoUnidad:document.getElementById('vTipoVehiculo').value,tipoVehiculo:document.getElementById('vTipoVehiculo').value,tipoCombustible:tipoCombV,combustible:nivelCombV,bateria:nivelBatV,kilometraje:document.getElementById('vKilometraje').value,horometro:document.getElementById('vKilometraje').value,tipo:tipoChecklistActual,guardado:new Date().toISOString(),vehiculo_id:vehEncontrado? (vehEncontrado.num||numEco) : numEco, fotoTablero: fotoTableroData ? 'SI' : 'NO'};
    datosV.filas=puntosVisibles().map(function(item,i){
      if(item.indexOf('Foto del Tablero')>=0) return {punto:item,estado: fotoTableroData ? 'FOTO GUARDADA' : 'SIN FOTO',comentario:'',tieneFoto: fotoTableroData ? 'SI' : 'NO',ligaFoto:''};
      var s=document.querySelector('input[name="chk'+i+'"]:checked'); return {punto:item,estado:s?s.value:'',comentario:'',tieneFoto:'NO',ligaFoto:''};
    });
    datosV.firma=firmaData;datosV.comentarioFinal=document.getElementById('comentarioFinal').value||'';datosV.fotosFinales=fotosFinalesArr.length+' fotos';datosV.ligasFotos=fotosFinalesArr.map(function(_,idx){return 'foto_'+numEco+'_'+fechaV+'_'+(idx+1)});
    var libroV=getLibro();if(!libroV[mesV])libroV[mesV]={};if(!libroV[mesV][tipoChecklistActual])libroV[mesV][tipoChecklistActual]={};if(!libroV[mesV][tipoChecklistActual][numEco])libroV[mesV][tipoChecklistActual][numEco]=[];
    var idxV=libroV[mesV][tipoChecklistActual][numEco].findIndex(function(d){return d.fecha===fechaV});if(idxV>=0)libroV[mesV][tipoChecklistActual][numEco][idxV]=datosV;else libroV[mesV][tipoChecklistActual][numEco].push(datosV);
    libroV[mesV][tipoChecklistActual][numEco].sort(function(a,b){return a.fecha.localeCompare(b.fecha)});setLibro(libroV);
try{if(supabaseClient){var rV=await supabaseClient.from('checklist_camiones').insert([{empresa_correo:(operadorActual&&operadorActual.empresa_correo)||(empresaActual&&empresaActual.correo)||null,fecha:fechaV,operador:datosV.operador,turno:datosV.turno,num_economico:numEco,kilometraje:datosV.kilometraje,tipo_vehiculo:datosV.tipoVehiculo,tipo_combustible:tipoCombV,nivel_combustible:nivelCombV,nivel_bateria:nivelBatV,items:datosV.filas,comentario:datosV.comentarioFinal,fotos:fotosFinalesArr}]);if(rV.error)alert('No se guardó en Supabase: '+rV.error.message);}}catch(e){alert('No se guardó en Supabase: '+e.message)}
    limpiarBorrador();
    alert('¡Guardado! ✅\nVehículo '+numEco+' ('+datosV.tipoVehiculo+' - '+tipoCombV+')\nFecha: '+fechaV+'\nNivel: '+nivelMostrarV);show('p4');
    return;
  }
  var unidad=document.getElementById('dUnidad').value.trim();if(!unidad){alert('Por favor, ingresa el Número de equipo. Ej. 03');document.getElementById('dUnidad').focus();return}
  var fecha=document.getElementById('dFecha').value||hoyISO(),mes=fecha.slice(0,7),tipoUnidad=document.getElementById('dTipo').value,esGas=tipoUnidad==='Gas';
  var nivel=esGas?document.getElementById('dCombustible').value:document.getElementById('dBateria').value;
  var datos={fecha:fecha,operador:document.getElementById('dOperador').value,turno:document.getElementById('dTurno').value,unidad:unidad,clase:document.getElementById('dClase').value,tipoUnidad:tipoUnidad,horometro:document.getElementById('dHorometro').value,combustible:esGas?nivel:'',bateria:!esGas?nivel:'',tipo:tipoChecklistActual,guardado:new Date().toISOString()};
  datos.filas=puntosVisibles().map(function(item,i){var s=document.querySelector('input[name="chk'+i+'"]:checked');return{punto:item,estado:s?s.value:'',comentario:'',tieneFoto:'NO',ligaFoto:''}});
  datos.firma=firmaData;datos.comentarioFinal=document.getElementById('comentarioFinal').value||'';datos.fotosFinales=fotosFinalesArr.length+' fotos';datos.ligasFotos=fotosFinalesArr.map(function(_,idx){return 'foto_'+unidad+'_'+fecha+'_'+(idx+1)});
  var libro=getLibro();if(!libro[mes])libro[mes]={};if(!libro[mes][tipoChecklistActual])libro[mes][tipoChecklistActual]={};if(!libro[mes][tipoChecklistActual][unidad])libro[mes][tipoChecklistActual][unidad]=[];
  var idx=libro[mes][tipoChecklistActual][unidad].findIndex(function(d){return d.fecha===fecha});if(idx>=0)libro[mes][tipoChecklistActual][unidad][idx]=datos;else libro[mes][tipoChecklistActual][unidad].push(datos);
  libro[mes][tipoChecklistActual][unidad].sort(function(a,b){return a.fecha.localeCompare(b.fecha)});setLibro(libro);
try{if(supabaseClient){var rM=await supabaseClient.from('checklist_montacargas').insert([{empresa_correo:(operadorActual&&operadorActual.empresa_correo)||(empresaActual&&empresaActual.correo)||null,fecha:fecha,operador:datos.operador,turno:datos.turno,unidad:unidad,tipo_unidad:tipoUnidad,horometro:datos.horometro,combustible:datos.combustible,bateria:datos.bateria,items:datos.filas,comentario:datos.comentarioFinal,fotos:fotosFinalesArr}]);if(rM.error)alert('No se guardó en Supabase: '+rM.error.message);}}catch(e){alert('No se guardó en Supabase: '+e.message)}
  limpiarBorrador();
  alert('¡Guardado! ✅\nUnidad '+unidad+' ('+tipoUnidad+')\nFecha: '+fecha+'\nNivel: '+nivel);show('p4');
}
function renderLibro(tipo){try{var mesEl=document.getElementById(tipo==='montacargas'?'mesMontacargas':'mesReporte');if(!mesEl) return;var mes=mesEl.value||'2026-11',sel=document.getElementById('selUnidadMontacargas'),libro=getLibro(),hojas=(libro[mes]&&libro[mes][tipo])||{},unidades=Object.keys(hojas);if(sel&&sel.options.length<=1){sel.innerHTML='<option value="">Todas las unidades</option>'+unidades.map(function(u){return '<option value="'+u+'">Unidad '+u+'</option>'}).join('')}var filtro=sel?sel.value:'',cont=document.getElementById('libroMontacargas');if(!cont) return;if(!unidades.length){cont.innerHTML='<div class="card"><p>No hay registros en '+mes+' todavía.</p></div>';return}var html='';unidades.filter(function(u){return !filtro||u===filtro}).forEach(function(unidad){var dias=hojas[unidad];html+='<div class="card"><b>📄 Hoja Unidad '+unidad+'</b> <span class="badge">'+dias.length+' día(s) en '+mes+'</span></div>';html+='<div class="libro-wrap"><table><tr><th>A - Datos / B - Punto</th>'+dias.map(function(d){return '<th>'+d.fecha+'<br>'+d.operador+'<br>'+(d.tipoUnidad||'')+' - Turno '+d.turno+'<br>Horom '+d.horometro+'<br>'+(d.tipoUnidad==='Electrico'?'Bat '+d.bateria:'Comb '+d.combustible)+'<br><small>'+(d.comentarioFinal||'')+'<br>Fotos: '+(d.fotosFinales||'0 fotos')+'</small></th>'}).join('')+'</tr>';puntosDe(tipo).forEach(function(punto,pi){html+='<tr><td>'+(pi+1)+'. '+punto+'</td>'+dias.map(function(d){var f=(d.filas||[]).find(function(x){return x.punto===punto})||{};return '<td>'+(f.estado==='MAL ESTADO'?'❌ MAL':f.estado==='BUEN ESTADO'?'✅ BUEN':'—')+'</td>'}).join('')+'</tr>'});html+='</table></div>'});cont.innerHTML=html;}catch(e){}}
function verReporteMes(){var mes=document.getElementById('mesReporte').value,libro=getLibro(),hojas=(libro[mes]&&libro[mes]['montacargas'])||{},cont=document.getElementById('contenidoReporte'),unidades=Object.keys(hojas);if(!unidades.length){cont.innerHTML='<div class="card"><p>No hay registros en '+mes+' todavía.</p></div>';return}cont.innerHTML=unidades.map(function(u){return '<div class="card"><b>Unidad '+u+'</b> - '+hojas[u].length+' día(s)<br><span style="font-size:12px">'+hojas[u].map(function(d){return d.fecha+' ('+d.operador+')'}).join(' • ')+'</span></div>'}).join('')}
function descargarMes(tipo){var el=document.getElementById('mesMontacargas');var mes=el?el.value:'2026-11';exportarCSVPorMes(mes||'2026-11',tipo)}
function exportarCSVPorMes(mes,tipo){var libro=getLibro(),hojas=(libro[mes]&&libro[mes][tipo])||{},unidades=Object.keys(hojas);if(!unidades.length){alert('Aún no hay datos en '+mes);return}var csv='Libro '+mes+' - '+tipo+'\n';unidades.forEach(function(u){var dias=hojas[u];csv+='\nHoja Unidad '+u+'\nA - Datos / B - Punto,'+dias.map(function(d){return d.fecha+' - '+d.operador+' - Tipo '+(d.tipoUnidad||'')+' - Turno '+d.turno+' - Horometro '+d.horometro+' - Combustible '+d.combustible+' - Bateria '+d.bateria+' - GOLPES: '+(d.comentarioFinal||'')+' - FOTOS: '+(d.fotosFinales||'')}).join(',')+'\n';puntosDe(tipo).forEach(function(punto,pi){csv+='"'+(pi+1)+'. '+punto.replace(/"/g,'')+'",'+dias.map(function(d){var f=(d.filas||[]).find(function(x){return x.punto===punto})||{};return '"'+(f.estado||'')+'"'}).join(',')+'\n'})});var blob=new Blob([csv],{type:'text/csv'});var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='wms_libro_'+mes+'_'+tipo+'_por_unidad.csv';a.click();alert('¡Listo! Se descargó todo el mes '+mes+'.')}
function exportarCSV(){var mes=document.getElementById('mesReporte').value||'2026-11';exportarCSVPorMes(mes,'montacargas')}
window.listaMontacargas = JSON.parse(localStorage.getItem('wms_montacargas')||'[]');
window.listaVehiculos = JSON.parse(localStorage.getItem('wms_vehiculos')||'[]');
function limiteEquipos(){var p=((typeof empresaActual!=='undefined'&&empresaActual&&empresaActual.plan)||localStorage.getItem('plan_elegido')||'basico_5');var m={basico_5:5,crecimiento_10:10,empresa_20:20,flotilla_40:40,empresarial_ilimitado:Infinity};return m[p]||5;}
function precioPlan(){var p=((typeof empresaActual!=='undefined'&&empresaActual&&empresaActual.plan)||localStorage.getItem('plan_elegido')||'basico_5');var m={basico_5:99,crecimiento_10:169,empresa_20:229,flotilla_40:349,empresarial_ilimitado:999};return m[p]||99;} function limiteTxt(){var l=limiteEquipos();return l===Infinity?'Ilimitado':l;}
function avisoLimite(t){alert('Llegaste al límite de tu plan ('+limiteTxt()+' '+t+'). Te sugerimos ampliar tu plan.');location.href='planes.html';}
function actualizarContadoresEquipos(){
  var totalM = window.listaMontacargas.length;
  var totalV = window.listaVehiculos.length;
  var lim = limiteEquipos();
  var ids = {'contadorMontacargas':totalM+' / '+limiteTxt(),'contadorVehiculos':totalV+' / '+limiteTxt(),'totalMontacargas':totalM,'totalVehiculos':totalV,'totalAltaMontacargas':totalM,'totalAltaVehiculos':totalV};
  for(var id in ids){ var el=document.getElementById(id); if(el) el.innerText=ids[id]; }
  document.querySelectorAll('#p-consulta-montacargas p,#p-consulta-camiones p,#p-alta-montacargas p,#p-alta-vehiculo p').forEach(function(p){p.innerHTML=p.innerHTML.replace(/\/ (5|10|20|40|Ilimitado)/g,'/ '+limiteTxt());});
  var bM=document.getElementById('btnAgregarMontacargas');
  var bV=document.getElementById('btnAgregarVehiculo');
  if(bM){ bM.disabled = totalM>=lim; bM.style.opacity = totalM>=lim?'0.5':'1'; bM.innerText = totalM>=lim?'LÍMITE ALCANZADO ('+limiteTxt()+' / '+limiteTxt()+')':'+ AGREGAR MONTACARGAS'; }
  if(bV){ bV.disabled = totalV>=lim; bV.style.opacity = totalV>=lim?'0.5':'1'; bV.innerText = totalV>=lim?'LÍMITE ALCANZADO ('+limiteTxt()+' / '+limiteTxt()+')':'+ AGREGAR VEHÍCULO'; }
  var mM=document.getElementById('msgLimiteMontacargas'); if(mM){ mM.style.display = totalM>=lim?'block':'none'; mM.innerText='Llegaste al límite de tu plan ('+limiteTxt()+' montacargas). Te sugerimos ampliar tu plan.'; }
  var mV=document.getElementById('msgLimiteVehiculos'); if(mV){ mV.style.display = totalV>=lim?'block':'none'; mV.innerText='Llegaste al límite de tu plan ('+limiteTxt()+' vehículos). Te sugerimos ampliar tu plan.'; }
  renderListaMontacargas(); renderListaVehiculos();
}
function agregarMontacargas(){
  if(window.listaMontacargas.length>=limiteEquipos()){ avisoLimite('montacargas'); return; }
  actualizarContadoresEquipos();
  try{ document.getElementById('montFecha').value = new Date().toISOString().slice(0,10); }catch(e){}
  show('p-alta-montacargas');
}
function agregarVehiculo(){
  if(window.listaVehiculos.length>=limiteEquipos()){ avisoLimite('vehículos'); return; }
  actualizarContadoresEquipos();
  try{ document.getElementById('vehFecha').value = new Date().toISOString().slice(0,10); }catch(e){}
  show('p-alta-vehiculo');
}
async function guardarMontacargas(){
  if(window.listaMontacargas.length>=limiteEquipos()){ avisoLimite('montacargas'); return; }
  var num=document.getElementById('montNum').value.trim();
  if(!num){ alert('Por favor, ingresa el número de unidad'); return; }
  var nuevo={
    num:num,
    fecha:document.getElementById('montFecha').value || new Date().toISOString().slice(0,10),
    marca:document.getElementById('montMarca').value,
    modelo:document.getElementById('montModelo').value,
    clase:document.getElementById('montClase').value,
    horometro:document.getElementById('montHorometro').value || null,
    capacidad:document.getElementById('montCapacidad').value,
    combustible:document.getElementById('montCombustible').value
  };
  if(supabaseClient && empresaActual){
    var r=await supabaseClient.from('montacargas').insert([Object.assign({empresa_correo:empresaActual.correo}, nuevo)]);
    if(r.error){ alert('No se pudo guardar en la nube: '+r.error.message); return; }
  }
  window.listaMontacargas.push(nuevo);
  localStorage.setItem('wms_montacargas', JSON.stringify(window.listaMontacargas));
  document.getElementById('montNum').value=''; document.getElementById('montMarca').value=''; document.getElementById('montModelo').value=''; document.getElementById('montClase').value=''; document.getElementById('montHorometro').value=''; document.getElementById('montCapacidad').value='';
  actualizarContadoresEquipos(); show('p-consulta-montacargas');
}
async function cargarMontacargasNube(correo){
  if(!supabaseClient || !correo) return;
  var r=await supabaseClient.from('montacargas').select('*').eq('empresa_correo',correo);
  if(r.error){ console.log(r.error.message); return; }
  window.listaMontacargas=r.data||[];
  localStorage.setItem('wms_montacargas', JSON.stringify(window.listaMontacargas));
  try{actualizarContadoresEquipos();}catch(e){}
}
async function guardarVehiculo(){
  if(window.listaVehiculos.length>=limiteEquipos()){ avisoLimite('vehículos'); return; }
  var num=document.getElementById('vehNum').value.trim();
  var placas=document.getElementById('vehPlacas').value.trim();
  if(!num){ alert('Por favor, ingresa el número económico'); return; }
  if(!placas){ alert('Por favor, ingresa las placas'); return; }
  var nuevo={
    num:num,
    placas:placas,
    fecha:document.getElementById('vehFecha').value || new Date().toISOString().slice(0,10),
    marca:document.getElementById('vehMarca').value,
    modelo:document.getElementById('vehModelo').value,
    tipo:document.getElementById('vehTipo').value,
    km:document.getElementById('vehKm').value || null,
    combustible:document.getElementById('vehCombustible').value
  };
  if(supabaseClient && empresaActual){
    var r=await supabaseClient.from('vehiculos').insert([Object.assign({empresa_correo:empresaActual.correo}, nuevo)]);
    if(r.error){ alert('No se pudo guardar en la nube: '+r.error.message); return; }
  }
  window.listaVehiculos.push(nuevo);
  localStorage.setItem('wms_vehiculos', JSON.stringify(window.listaVehiculos));
  document.getElementById('vehNum').value=''; document.getElementById('vehPlacas').value=''; document.getElementById('vehMarca').value=''; document.getElementById('vehModelo').value=''; document.getElementById('vehKm').value='';
  actualizarContadoresEquipos(); show('p-consulta-camiones');
}
async function cargarVehiculosNube(correo){
  if(!supabaseClient || !correo) return;
  var r=await supabaseClient.from('vehiculos').select('*').eq('empresa_correo',correo);
  if(r.error){ console.log(r.error.message); return; }
  window.listaVehiculos=r.data||[];
  localStorage.setItem('wms_vehiculos', JSON.stringify(window.listaVehiculos));
  try{actualizarContadoresEquipos();}catch(e){}
}
function renderListaMontacargas(){
  var c=document.getElementById('listaMontacargas'); if(!c) return;
  c.innerHTML = window.listaMontacargas.map(function(e,i){
    return '<div class="card" style="display:flex;justify-content:space-between;align-items:center"><div><b>🏗️ Unidad '+(e.num||'')+'</b><br><span style="font-size:12px;opacity:.8">Fecha: '+(e.fecha||'')+' • '+(e.marca||'')+' '+(e.modelo||'')+'<br>Clase: '+(e.clase||'')+' • Horómetro: '+(e.horometro||'')+' • Capacidad: '+(e.capacidad||'')+'<br>Combustible: '+(e.combustible||'')+'</span></div><span onclick="eliminarMontacargas('+i+')" style="color:#EF4444;font-size:20px;cursor:pointer">❌</span></div>'
  }).join('');
}
function renderListaVehiculos(){
  var c=document.getElementById('listaVehiculos'); if(!c) return;
  c.innerHTML = window.listaVehiculos.map(function(e,i){
    return '<div class="card" style="display:flex;justify-content:space-between;align-items:center"><div><b>🚚 Unidad '+(e.num||'')+' - '+(e.placas||'')+'</b><br><span style="font-size:12px;opacity:.8">Fecha: '+(e.fecha||'')+' • '+(e.marca||'')+' '+(e.modelo||'')+'<br>Tipo: '+(e.tipo||'')+' • Km: '+(e.km||'')+'<br>Combustible: '+(e.combustible||'')+'</span></div><span onclick="eliminarVehiculo('+i+')" style="color:#EF4444;font-size:20px;cursor:pointer">❌</span></div>'
  }).join('');
}
function eliminarMontacargas(i){
  if(!confirm('¿Deseas eliminar este montacargas?')) return;
  window.listaMontacargas.splice(i,1); localStorage.setItem('wms_montacargas', JSON.stringify(window.listaMontacargas)); actualizarContadoresEquipos();
}
function eliminarVehiculo(i){
  if(!confirm('¿Deseas eliminar este vehículo?')) return;
  window.listaVehiculos.splice(i,1); localStorage.setItem('wms_vehiculos', JSON.stringify(window.listaVehiculos)); actualizarContadoresEquipos();
}
try{if(window.location.hash==='#nueva-pass'){show('p-nueva-pass')}}catch(e){}
try{cargarDatosGuardados();aplicarLogo();actualizarContadoresEquipos();}catch(e){}
try{
  var sesOp=JSON.parse(localStorage.getItem('wms_sesion_operador')||'null');
    try{localStorage.removeItem('wms_sesion_operador');}catch(e){}
}catch(e){}
try{document.getElementById('btnAdmin').addEventListener('click',function(){show('p2-admin')});}catch(e){}
try{document.getElementById('pass1').addEventListener('input', validarPass);document.getElementById('pass2').addEventListener('input', validarPass);}catch(e){}
// ============================================================
// ===== BITACORA DE RUTA - AGREGADO AL FINAL, NO BORRA NADA =====
// ============================================================
var fotosBitacora = { salida: [], descarga: [], remisiones: [], final: [] };
var destinoCamaraBitacora = null; // 'salida' | 'descarga' | 'remisiones' | 'final' | null
var _aceptarFotoCamaraOriginal = null;

function hoyBitacora(){
  try{
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  }catch(e){ return ''; }
}
function horaAhoraBitacora(){
  try{
    var d = new Date();
    return String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0');
  }catch(e){ return ''; }
}

// --- Abrir Bitacora (lo usa el boton verde en p4) ---
function abrirBitacora(){
  try{
    var f = document.getElementById('rFecha'); if(f && !f.value) f.value = hoyBitacora();
    var op = document.getElementById('rOperador');
    if(op){
      var nombreOp = '';
      try{ nombreOp = (operadorActual && operadorActual.nombre) || (window.operadorActual && window.operadorActual.nombre) || ''; }catch(e){}
      if(!nombreOp){ try{ nombreOp = document.getElementById('dOperador') ? document.getElementById('dOperador').value : ''; }catch(e){} }
      if(!nombreOp){ try{ nombreOp = localStorage.getItem('wms_operador_nombre') || ''; }catch(e){} }
      op.value = nombreOp || '';
    }
  }catch(e){}
  try{ show('p-bitacora'); }catch(e){ var p=document.getElementById('p-bitacora'); if(p) p.classList.remove('hidden'); }
}

// Compatibilidad: si algo llama abrirChecklist('bitacora'), que abra la Bitacora nueva
try{
  var _abrirChecklistOriginal = (typeof abrirChecklist === 'function') ? abrirChecklist : null;
  if(_abrirChecklistOriginal){
    abrirChecklist = function(tipo, desdeBorrador){
      if(tipo === 'bitacora'){ abrirBitacora(); return; }
      return _abrirChecklistOriginal(tipo, desdeBorrador);
    };
  }
}catch(e){}

// --- Marcar hora ---
function marcarHoraBitacora(id){
  var el = document.getElementById(id); if(!el) return;
  el.value = horaAhoraBitacora();
  try{ guardarBorradorBitacora(); }catch(e){}
}

// --- Buscar vehiculo por numero economico (Bitacora) ---
function buscarVehiculoBitacoraPorNumero(){
  var numEl = document.getElementById('rNumEconomico'); if(!numEl) return null;
  var num = (numEl.value || '').trim();
  var msgOk = document.getElementById('msgVehiculoBitacoraEncontrado');
  var msgNo = document.getElementById('msgVehiculoBitacoraNoEncontrado');
  if(msgOk) msgOk.style.display = 'none';
  if(msgNo) msgNo.style.display = 'none';
  if(!num){ try{ pintarCuadritoNumero(numEl,''); }catch(e){} return null; }
  var lista = window.listaVehiculos || [];
  var encontrado = lista.find(function(v){ return String(v.num || v.numero || '').trim() === num; });
  if(encontrado){
    try{
      var placas = encontrado.placas || encontrado.placa || '';
      var pEl = document.getElementById('rPlacas'); if(pEl && placas) pEl.value = placas;
      var comb = encontrado.combustible || '';
      var cEl = document.getElementById('rTipoCombustible');
      if(cEl && comb){ try{ cEl.value = comb; }catch(e){} }
      var km = encontrado.km || encontrado.kilometraje || '';
      var kEl = document.getElementById('rKmSalida'); if(kEl && km && !kEl.value) kEl.value = km;
    }catch(e){}
    try{ pintarCuadritoNumero(numEl,'ok'); }catch(e){}
    if(msgOk) msgOk.style.display = 'block';
    return encontrado;
  } else {
    try{ pintarCuadritoNumero(numEl,'mal'); }catch(e){}
    if(msgNo) msgNo.style.display = 'block';
    return null;
  }
}

// --- Fotos Bitacora: pintar miniaturas con X ---
function pintarFotosBitacora(seccion){
  var mapa = { salida:'rPreviewSalida', descarga:'rPreviewDescarga', remisiones:'rPreviewRemisiones', final:'rPreviewFinal' };
  var box = document.getElementById(mapa[seccion]); if(!box) return;
  box.innerHTML = '';
  (fotosBitacora[seccion] || []).forEach(function(src, i){
    var wrap = document.createElement('div');
    wrap.style.cssText = 'position:relative;width:70px;height:70px;flex-shrink:0';
    var img = document.createElement('img');
    img.src = src;
    img.style.cssText = 'width:70px;height:70px;object-fit:cover;border-radius:10px;border:1px solid #CBD5E1';
    var btn = document.createElement('button');
    btn.type = 'button'; btn.textContent = '❌';
    btn.style.cssText = 'position:absolute;top:-8px;right:-8px;width:24px;height:24px;border-radius:50%;border:none;background:#EF4444;color:#fff;font-size:12px;cursor:pointer';
    btn.onclick = function(){ if(confirm('¿Deseas quitar esta foto?')){ fotosBitacora[seccion].splice(i,1); pintarFotosBitacora(seccion); guardarBorradorBitacora(); } };
    wrap.appendChild(img); wrap.appendChild(btn); box.appendChild(wrap);
  });
}
function agregarFotosBitacora(event, seccion){
  try{
    var files = Array.from((event.target && event.target.files) || []);
    files.slice(0,10).forEach(function(f){
      var r = new FileReader();
      r.onload = function(){
        if(fotosBitacora[seccion].length < 10){ fotosBitacora[seccion].push(r.result); pintarFotosBitacora(seccion); guardarBorradorBitacora(); }
      };
      r.readAsDataURL(f);
    });
    if(event.target) event.target.value = '';
  }catch(e){}
}

// --- Camara Bitacora: reutiliza tu camara HD que ya tienes ---
function abrirCamaraBitacora(seccion){
  destinoCamaraBitacora = seccion;
  try{
    // Guardamos la funcion original la primera vez
    if(!_aceptarFotoCamaraOriginal && typeof aceptarFotoCamara === 'function'){
      _aceptarFotoCamaraOriginal = aceptarFotoCamara;
    }
    if(typeof abrirCamaraHD === 'function'){ abrirCamaraHD(); return; }
  }catch(e){}
  alert('No se pudo abrir la cámara, usa Galería por favor.');
}
// Interceptar: cuando acepta foto en camara, si viene de Bitacora, va a Bitacora
document.addEventListener('click', function(e){
  // No hacemos nada aqui, el puente se hace en cerrarCamaraHD abajo
});
// Puente al cerrar camara: mueve fotosCamaraAceptadas a la seccion de Bitacora
try{
  var _cerrarCamaraOriginal = (typeof cerrarCamaraHD === 'function') ? cerrarCamaraHD : null;
  if(_cerrarCamaraOriginal){
    cerrarCamaraHD = function(){
      try{
        if(destinoCamaraBitacora && typeof fotosCamaraAceptadas !== 'undefined' && fotosCamaraAceptadas.length){
          var dest = destinoCamaraBitacora;
          fotosCamaraAceptadas.forEach(function(src){
            if(fotosBitacora[dest].length < 10) fotosBitacora[dest].push(src);
          });
          try{ fotosCamaraAceptadas = []; }catch(e){}
          pintarFotosBitacora(dest);
          guardarBorradorBitacora();
        }
      }catch(e){}
      destinoCamaraBitacora = null;
      return _cerrarCamaraOriginal();
    };
  }
}catch(e){}

// --- Borrador Bitacora (para que no se pierda si se cierra) ---
function datosBitacoraActual(){
  function val(id){ var el=document.getElementById(id); return el ? el.value : ''; }
  return {
    fecha: val('rFecha'), operador: val('rOperador'), turno: val('rTurno'),
    numEconomico: val('rNumEconomico'), placas: val('rPlacas'),
    kmSalida: val('rKmSalida'), tipoCombustible: val('rTipoCombustible'),
    nivelSalida: val('rNivelCombustible'), cliente: val('rCliente'),
    remisiones: val('rRemisiones'),
    horaSalidaAlmacen: val('rHoraSalidaAlmacen'),
    horaLlegadaCliente: val('rHoraLlegadaCliente'),
    horaSalidaCliente: val('rHoraSalidaCliente'),
    horaLlegadaAlmacen: val('rHoraLlegadaAlmacen'),
    kmFinal: val('rKmFinal'), nivelFinal: val('rNivelFinal'),
    comentarios: val('rComentarios'),
    fotos: JSON.parse(JSON.stringify(fotosBitacora)),
    guardadoEn: new Date().toISOString()
  };
}
function guardarBorradorBitacora(){
  try{ localStorage.setItem('wms_borrador_bitacora', JSON.stringify(datosBitacoraActual())); }catch(e){}
}
function cargarBorradorBitacora(){
  try{
    var b = JSON.parse(localStorage.getItem('wms_borrador_bitacora') || 'null'); if(!b) return;
    function set(id,v){ var el=document.getElementById(id); if(el && v!==undefined) el.value=v; }
    set('rFecha',b.fecha); set('rOperador',b.operador); set('rTurno',b.turno);
    set('rNumEconomico',b.numEconomico); set('rPlacas',b.placas);
    set('rKmSalida',b.kmSalida); set('rTipoCombustible',b.tipoCombustible);
    set('rNivelCombustible',b.nivelSalida); set('rCliente',b.cliente);
    set('rRemisiones',b.remisiones); set('rHoraSalidaAlmacen',b.horaSalidaAlmacen);
    set('rHoraLlegadaCliente',b.horaLlegadaCliente); set('rHoraSalidaCliente',b.horaSalidaCliente);
    set('rHoraLlegadaAlmacen',b.horaLlegadaAlmacen); set('rKmFinal',b.kmFinal);
    set('rNivelFinal',b.nivelFinal); set('rComentarios',b.comentarios);
    if(b.fotos){ fotosBitacora = b.fotos; }
    ['salida','descarga','remisiones','final'].forEach(pintarFotosBitacora);
  }catch(e){}
}
try{ cargarBorradorBitacora(); }catch(e){}

// --- Guardar Ruta ---
async function guardarBitacora(){
  var d = datosBitacoraActual();
  if(!d.numEconomico){ alert('Por favor, ingresa el Número económico. Ej. 05'); try{ document.getElementById('rNumEconomico').focus(); }catch(e){} return; }
  if(!d.cliente){ alert('Por favor, escribe el Cliente que visitas.'); try{ document.getElementById('rCliente').focus(); }catch(e){} return; }
  if(!d.fecha) d.fecha = hoyBitacora();
  try{
    var libro = getLibro();
    if(!libro.bitacora) libro.bitacora = [];
    libro.bitacora.push(d);
    setLibro(libro);
  }catch(e){}
  try{
    if(supabaseClient){
      var res = await supabaseClient.from('bitacora_rutas').insert([{
        fecha: d.fecha, operador: d.operador, turno: d.turno,
        num_economico: d.numEconomico, placas: d.placas,
        km_salida: d.kmSalida, tipo_combustible: d.tipoCombustible,
        nivel_salida: d.nivelSalida, cliente: d.cliente, remisiones: d.remisiones,
        hora_salida_almacen: d.horaSalidaAlmacen, hora_llegada_cliente: d.horaLlegadaCliente,
        hora_salida_cliente: d.horaSalidaCliente, hora_llegada_almacen: d.horaLlegadaAlmacen,
        km_final: d.kmFinal, nivel_final: d.nivelFinal, comentarios: d.comentarios,
        empresa_correo: (operadorActual && operadorActual.empresa_correo) || (empresaActual && empresaActual.correo) || null,
        fotos: d.fotos,
        fotos_count: (d.fotos.salida.length + d.fotos.descarga.length + d.fotos.remisiones.length + d.fotos.final.length)
      }]);
      if(res && res.error){
        console.log('Bitacora Supabase no guardada (tabla no existe aun):', res.error.message);
      }
    }
  }catch(e){ console.log('Bitacora Supabase error:', e); }
  try{ localStorage.removeItem('wms_borrador_bitacora'); }catch(e){}
  try{ renderLibroBitacora(); }catch(e){}
  alert('¡Listo! Ruta guardada, campeón. ✅');
  limpiarBitacora(true);
}

// --- Limpiar ---
function limpiarBitacora(sinPreguntar){
  if(!sinPreguntar && !confirm('¿Deseas limpiar todo y empezarlo de nuevo?')) return;
  fotosBitacora = { salida: [], descarga: [], remisiones: [], final: [] };
  ['salida','descarga','remisiones','final'].forEach(pintarFotosBitacora);
  try{ localStorage.removeItem('wms_borrador_bitacora'); }catch(e){}
  var nombreOp = '';
  try{ nombreOp = document.getElementById('rOperador').value || ''; }catch(e){}
  ['rNumEconomico','rPlacas','rKmSalida','rCliente','rRemisiones','rHoraSalidaAlmacen','rHoraLlegadaCliente','rHoraSalidaCliente','rHoraLlegadaAlmacen','rKmFinal','rComentarios'].forEach(function(id){
    var el=document.getElementById(id); if(el) el.value='';
  });
  try{ document.getElementById('rFecha').value = hoyBitacora(); }catch(e){}
  try{ document.getElementById('rOperador').value = nombreOp; }catch(e){}
  try{ document.getElementById('rTurno').value = 'Matutino'; }catch(e){}
  try{ document.getElementById('rNivelCombustible').value = ''; }catch(e){}
  try{ document.getElementById('rNivelFinal').value = ''; }catch(e){}
  var m1=document.getElementById('msgVehiculoBitacoraEncontrado'); if(m1) m1.style.display='none';
  var m2=document.getElementById('msgVehiculoBitacoraNoEncontrado'); if(m2) m2.style.display='none';
  if(!sinPreguntar) alert('¡Listo! Ya quedó limpio, puedes empezarlo de nuevo.');
}

// --- Libro para el Admin (p-consulta-bitacora) ---
function renderLibroBitacora(){
  var box = document.getElementById('libroBitacora'); if(!box) return;
  var libro = {}; try{ libro = getLibro(); }catch(e){}
  var lista = libro.bitacora || [];
  if(!lista.length){
    box.innerHTML = '<div class="card" style="text-align:center"><p>Aún no hay rutas guardadas.</p></div>';
    return;
  }
  box.innerHTML = lista.slice().reverse().map(function(r){
    var totalFotos = (r.fotos ? (r.fotos.salida.length + r.fotos.descarga.length + r.fotos.remisiones.length + r.fotos.final.length) : 0);
    return '<div class="card" style="background:#fff;color:#000;text-align:left">'
      + '<b>🗺️ ' + (r.fecha||'') + ' - ' + (r.cliente||'') + '</b><br>'
      + '<span style="font-size:13px">Operador: ' + (r.operador||'') + ' | Turno: ' + (r.turno||'') + ' | Eco: ' + (r.numEconomico||'') + ' | Placas: ' + (r.placas||'') + '</span><br>'
      + '<span style="font-size:13px">Salida Almacén: ' + (r.horaSalidaAlmacen||'--:--') + ' | Llegada Cliente: ' + (r.horaLlegadaCliente||'--:--') + ' | Salida Cliente: ' + (r.horaSalidaCliente||'--:--') + ' | Regreso: ' + (r.horaLlegadaAlmacen||'--:--') + '</span><br>'
      + '<span style="font-size:13px">Km: ' + (r.kmSalida||'') + ' → ' + (r.kmFinal||'') + ' | Combustible: ' + (r.nivelSalida||'') + ' → ' + (r.nivelFinal||'') + '</span><br>'
      + '<span style="font-size:13px">Remisiones: ' + (r.remisiones||'') + ' | Fotos: ' + totalFotos + '</span><br>'
      + '<span style="font-size:13px">Comentarios: ' + (r.comentarios||'') + '</span>'
      + '</div>';
  }).join('');
}
// Si el admin abre Consultar Bitacora, pintar libro
document.addEventListener('click', function(e){
  try{
    var t = e.target;
    if(t && t.textContent && t.textContent.indexOf('Bitácora de Ruta') >= 0){
      setTimeout(renderLibroBitacora, 200);
    }
  }catch(err){}
});
// Guardar borrador de bitacora cada que escribe
document.addEventListener('input', function(e){
  try{ if(e.target && e.target.id && e.target.id.indexOf('r') === 0) guardarBorradorBitacora(); }catch(err){}
});
// ============================================================
// ===== PASO 2 JS - DISPONIBILIDAD + BITACORA POR BLOQUES =====
// Pégalo hasta abajo de todo, no borres nada de lo de arriba
// ============================================================
function ocultarMsgEmpresa(){
  var a=document.getElementById('msgEmpresaDisponible'); if(a) a.style.display='none';
  var b=document.getElementById('msgEmpresaOcupada'); if(b) b.style.display='none';
  var c=document.getElementById('sugerenciasEmpresa'); if(c) c.style.display='none';
}
function ocultarMsgUsuario(){
  var a=document.getElementById('msgUsuarioDisponible'); if(a) a.style.display='none';
  var b=document.getElementById('msgUsuarioOcupado'); if(b) b.style.display='none';
}
function pintarSugerenciasEmpresa(lista, nombreBase){
  var box=document.getElementById('sugerenciasEmpresa'); if(!box) return;
  if(!lista || !lista.length){ box.style.display='none'; box.innerHTML=''; return; }
  box.style.display='flex';
  box.innerHTML='<span style="font-size:12px;width:100%;color:#fff">Sugerencias disponibles:</span>';
  lista.forEach(function(s){
    var btn=document.createElement('button');
    btn.type='button'; btn.textContent=s;
    btn.style.cssText='background:#FBBF24;color:#000;border:none;padding:8px 12px;border-radius:999px;font-weight:800;font-size:12px;cursor:pointer';
    btn.onclick=function(){
      var inp=document.getElementById('empresa'); if(inp) inp.value=s;
      box.style.display='none'; verificarEmpresaDisponible();
    };
    box.appendChild(btn);
  });
}

// --- 1. EMPRESA: ¿ya existe? Sí con sugerencias, porque es pública ---
async function verificarEmpresaDisponible(){
  var el=document.getElementById('empresa'); if(!el) return true;
  var nombre=(el.value||'').trim();
  ocultarMsgEmpresa();
  if(!nombre || nombre.length<3) return true;
  if(!supabaseClient) return true;
  // Tu columna es nombre_empresa, no empresa
  var res=await supabaseClient.from('empresas').select('id').ilike('nombre_empresa', nombre).maybeSingle();
  if(res && res.error){ console.log('verificarEmpresa:', res.error.message); return true; }
  if(res && res.data){
    var no=document.getElementById('msgEmpresaOcupada'); if(no) no.style.display='block';
    pintarSugerenciasEmpresa([nombre+' 1', nombre+' GDL', nombre+' 02'], nombre);
    return false;
  } else {
    var ok=document.getElementById('msgEmpresaDisponible'); if(ok) ok.style.display='block';
    return true;
  }
}

// --- 2. USUARIO: SIN sugerencias, SIN guion bajo, solo el mensaje ---
async function verificarUsuarioDisponible(){
  var el=document.getElementById('empUsuario'); if(!el) return true;
  var usuario=(el.value||'').trim();
  ocultarMsgUsuario();
  if(!usuario || usuario.length<3) return true;
  if(!supabaseClient || !empresaActual || !empresaActual.correo) return true;
  // Busca igual sin importar mayúsculas, solo dentro de SU empresa
  var res=await supabaseClient.from('usuarios').select('id').ilike('usuario', usuario).eq('empresa_correo', empresaActual.correo).maybeSingle();
  if(res && res.error){ console.log('verificarUsuario:', res.error.message); return true; }
  if(res && res.data){
    var no=document.getElementById('msgUsuarioOcupado'); if(no) no.style.display='block';
    return false;
  } else {
    var ok=document.getElementById('msgUsuarioDisponible'); if(ok) ok.style.display='block';
    return true;
  }
}

// --- 3. Bloquear registrar() si la empresa ya existe ---
try{
  var _registrarOriginal = registrar;
  registrar = async function(){
    var libre = await verificarEmpresaDisponible();
    if(!libre){ alert('Esa empresa ya existe, selecciona otro nombre por favor.'); return; }
    return _registrarOriginal();
  };
}catch(e){}

// --- 4. Bloquear guardarEmpleado() si ya existe ese usuario en SU empresa ---
try{
  var _guardarEmpleadoOriginal = guardarEmpleado;
  guardarEmpleado = async function(){
    var libre = await verificarUsuarioDisponible();
    if(!libre){ alert('No puedes tener dos usuarios con el mismo nombre.\nNo puedes tener dos usuarios escritos igual.'); return; }
    // Limpia espacios y deja el usuario como lo escribió el admin, sin inventar luis1 ni guiones
    try{ var u=document.getElementById('empUsuario'); if(u) u.value=(u.value||'').trim(); }catch(e){}
    return _guardarEmpleadoOriginal();
  };
}catch(e){}

// --- 5. BITACORA POR BLOQUES: Guardar 1 bloque = se pone fantasmita y se bloquea ---
var _fasesBitacora = {
  'salida': { id:'fase-salida', hora:'rHoraSalidaAlmacen', nombre:'Salida' },
  'llegada': { id:'fase-llegada', hora:'rHoraLlegadaCliente', nombre:'Llegada' },
  'salida-cliente': { id:'fase-salida-cliente', hora:'rHoraSalidaCliente', nombre:'Salida Cliente' },
  'descarga': { id:'fase-descarga', hora:null, nombre:'Descarga' },
  'regreso': { id:'fase-regreso', hora:'rHoraLlegadaAlmacen', nombre:'Regreso' }
};
function guardarFaseBitacora(fase){
  var conf=_fasesBitacora[fase]; if(!conf) return;
  var box=document.getElementById(conf.id); if(!box) return;
  if(box.classList.contains('bloqueada')){ alert('Este bloque ya está guardado, campeón.'); return; }
  // Si el bloque lleva hora, que primero la fije
  if(conf.hora){
    var h=document.getElementById(conf.hora);
    if(!h || !h.value){ alert('Por favor, primero selecciona para fijar la hora de '+conf.nombre); return; }
  }
  if(fase==='salida'){
    var n=document.getElementById('rNumEconomico'); if(!n || !n.value){ alert('Por favor, ingresa el Número económico. Ej. 05'); return; }
  }
  // Guardar borrador para que no se pierda si se sale
  try{ guardarBorradorBitacora(); }catch(e){}
  // Fantasmita + bloqueado, ya no se puede mover
  box.classList.add('bloqueada');
  alert('✅ ¡Listo! '+conf.nombre+' guardada.');
}

// --- 6. Al limpiar, desbloquea todos los bloques de nuevo ---
try{
  var _limpiarBitacoraOriginal = limpiarBitacora;
  limpiarBitacora = function(sinPreguntar){
    var r=_limpiarBitacoraOriginal(sinPreguntar);
    ['fase-salida','fase-llegada','fase-salida-cliente','fase-descarga','fase-regreso'].forEach(function(id){
      var b=document.getElementById(id); if(b) b.classList.remove('bloqueada');
    });
    return r;
  };
}catch(e){}
function verOjito(id, btn){
  var inp = document.getElementById(id); if(!inp) return;
  if(inp.type === 'password'){ inp.type = 'text'; if(btn) btn.textContent = 'Ocultar'; }
  else { inp.type = 'password'; if(btn) btn.textContent = 'Ver'; }
}
// ===== EMPRESA FLEXIBLE, USUARIO Y PIN TAL CUAL =====
// Empresa: INTELCRIS = Intelcris = intelcris -> SI entra
// Usuario: AXEL != axel, Lsuarez != lsuarez -> NO entra si lo escribe diferente
// PIN: tal cual
try{
  var _loginOperadorOriginal = loginOperador;
  loginOperador = async function(){
    var empEl = document.getElementById('opEmpresa');
    var usuEl = document.getElementById('opUsuario');
    var pinEl = document.getElementById('opPass');
    if(!empEl || !usuEl || !pinEl) return _loginOperadorOriginal();
    var empresaEscrita = (empEl.value || '').trim();
    var usuarioEscrito = (usuEl.value || '').trim(); // NO lo pasamos a minúsculas, tal cual
    var pinEscrito = (pinEl.value || '').trim();
    if(!empresaEscrita || !usuarioEscrito || !pinEscrito) return _loginOperadorOriginal();

    // 1. Busca la empresa SIN importar mayúsculas, con ilike
    var resEmp = await supabaseClient.from('empresas').select('*').ilike('nombre_empresa', empresaEscrita).maybeSingle();
    if(!resEmp || !resEmp.data){
      alert('Empresa no encontrada, por favor revisa como la escribiste.\nEjemplo: INTELCRIS, Intelcris, intelcris, es lo mismo.');
      return;
    }
    // 2. Corrige el campo con el nombre real que está en Supabase, para que no falle después
    empEl.value = resEmp.data.nombre_empresa;
    var correoEmpresa = resEmp.data.correo;

    // 3. Busca el usuario EXACTO, con eq, NO con ilike. AXEL != axel
    var resUsu = await supabaseClient.from('usuarios').select('*').eq('usuario', usuarioEscrito).eq('empresa_correo', correoEmpresa).maybeSingle();
    if(!resUsu || !resUsu.data){
      alert('Usuario no encontrado en esta empresa.\nRevisa que lo escribas tal cual te lo asignó tu administrador.\nEjemplo: AXEL no es lo mismo que axel.');
      return;
    }
    // 4. Ya que pasó empresa flexible + usuario exacto, deja que tu login original verifique el PIN tal cual
    return _loginOperadorOriginal();
  };
}catch(e){ console.log('flex empresa:', e); }
function agregarCajoncitoRemision(){
  var lista = document.getElementById('lista-remisiones');
  if(!lista) return;
  var fila = document.createElement('div');
  fila.style.cssText = 'display:flex;gap:8px;align-items:center;margin-bottom:8px';
  fila.innerHTML = '<input type="text" inputmode="numeric" pattern="[0-9]*" placeholder="Ej. 4558" style="background:#fff;color:#000;border:1px solid #CBD5E1;margin:0;flex:1" oninput="actualizarRemisiones()" onkeydown="if(event.key===\'Enter\'){event.preventDefault();this.blur();}"><button type="button" onclick="this.parentElement.remove();actualizarRemisiones()" style="background:#EF4444;color:#fff;border:none;border-radius:10px;width:44px;height:44px;font-size:18px;font-weight:900;cursor:pointer;flex-shrink:0">✕</button>';
  lista.appendChild(fila);
  var inp = fila.querySelector('input');
  if(inp) inp.focus();
}
function actualizarRemisiones(){
  var inputs = document.querySelectorAll('#lista-remisiones input');
  var vals = [];
  inputs.forEach(function(i){ if(i.value.trim()) vals.push(i.value.trim()); });
  var hidden = document.getElementById('rRemisiones');
  if(hidden) hidden.value = vals.join(', ');
}
function actualizarRemisiones(){
  var inputs = document.querySelectorAll('#lista-remisiones input');
  var vals = [];
  inputs.forEach(function(i){ if(i.value.trim()) vals.push(i.value.trim()); });
  var hidden = document.getElementById('rRemisiones');
  if(hidden) hidden.value = vals.join(', ');
}
function actualizarRemisiones(){
  var inputs = document.querySelectorAll('#lista-remisiones input');
  var vals = [];
  inputs.forEach(function(i){ if(i.value.trim()) vals.push(i.value.trim()); });
  var hidden = document.getElementById('rRemisiones');
  if(hidden) hidden.value = vals.join(', ');
}
var firmaData=null,firmando=false;
function actualizarBotonFirma(){var b=document.getElementById('btnGuardarChecklist'),m=document.getElementById('msgFirma');if(b){b.disabled=!firmaData;b.style.opacity=firmaData?'1':'0.45';}if(m){m.textContent=firmaData?'✅ Firmado':'⚠️ Falta firmar';m.style.color=firmaData?'#16A34A':'#DC2626';}}
function limpiarFirma(){var c=document.getElementById('firmaCanvas');if(c)c.getContext('2d').clearRect(0,0,c.width,c.height);firmaData=null;actualizarBotonFirma();}
(function(){var c=document.getElementById('firmaCanvas');if(!c)return;var ctx=c.getContext('2d');ctx.lineWidth=3;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#000';function pos(e){var r=c.getBoundingClientRect();return{x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height};}c.addEventListener('pointerdown',function(e){e.preventDefault();firmando=true;var p=pos(e);ctx.beginPath();ctx.moveTo(p.x,p.y);try{c.setPointerCapture(e.pointerId);}catch(err){}});c.addEventListener('pointermove',function(e){if(!firmando)return;e.preventDefault();var p=pos(e);ctx.lineTo(p.x,p.y);ctx.stroke();firmaData=c.toDataURL('image/png');actualizarBotonFirma();});c.addEventListener('pointerup',function(){firmando=false;});c.addEventListener('pointercancel',function(){firmando=false;});actualizarBotonFirma();})();
// ===== PARCHE 1: FOTO NO BORRA + MENU SE CIERRA =====
try{
  var _renderItemsOriginal = renderItemsChecklist;
  renderItemsChecklist = function(){
    var marcados = {};
    document.querySelectorAll('#itemsChecklist input[type="radio"]:checked').forEach(function(r){ marcados[r.name] = r.value; });
    _renderItemsOriginal();
    Object.keys(marcados).forEach(function(nombre){
      var r = document.querySelector('input[name="'+nombre+'"][value="'+marcados[nombre]+'"]');
      if(r) r.checked = true;
    });
  };
}catch(e){}

try{
  var _showOriginal = show;
  show = function(id, push){
    try{ cerrarMenuAdmin(); }catch(e){}
    return _showOriginal(id, push);
  };
}catch(e){}
// ===== PARCHE 2: TICKETS DE MANTENIMIENTO =====
var ticketsNuevosAntes=-1;
function pitarTickets(){
  try{var ctx=new (window.AudioContext||window.webkitAudioContext)();
  [0,350,700].forEach(function(d){var o=ctx.createOscillator(),g=ctx.createGain();o.connect(g);g.connect(ctx.destination);o.frequency.value=880;g.gain.value=.15;o.start(ctx.currentTime+d/1000);o.stop(ctx.currentTime+d/1000+.25);});}catch(e){}
}
async function contarTickets(pitar){
  try{
    if(!supabaseClient||!empresaActual||!empresaActual.correo)return;
    var r=await supabaseClient.from('tickets_mantenimiento').select('id').eq('empresa_correo',empresaActual.correo).eq('estado','Nuevo');
    if(r.error)return;
    var n=(r.data||[]).length;
    var b=document.getElementById('badgeTickets');
    if(b){b.textContent=n;b.style.display=n?'inline-block':'none';}
    if(pitar&&ticketsNuevosAntes>=0&&n>ticketsNuevosAntes)pitarTickets();
    ticketsNuevosAntes=n;
  }catch(e){}
}
setInterval(function(){contarTickets(true);},15000);

function inyectarBotonTickets(){
  if(document.getElementById('btnTickets'))return;
  var btns=document.querySelectorAll('button');
  for(var i=0;i<btns.length;i++){
    if(btns[i].textContent.indexOf('Ver Usuarios')>=0){
      var b=document.createElement('button');
      b.id='btnTickets';b.className=btns[i].className;
      b.innerHTML='🔔 Tickets de Mantenimiento <span id="badgeTickets" style="display:none;background:#EF4444;color:#fff;border-radius:999px;padding:2px 9px;font-size:13px;font-weight:900">0</span><br><small style="font-weight:400;opacity:.75">Fallas reportadas en checklist</small>';
      b.onclick=abrirTickets;
      btns[i].parentNode.insertBefore(b,btns[i].nextSibling);
      contarTickets(false);
      break;
    }
  }
}
setInterval(inyectarBotonTickets,1000);

async function abrirTickets(){
  try{cerrarMenuAdmin();}catch(e){}
  var old=document.getElementById('pantallaTickets');if(old)old.remove();
  var d=document.createElement('div');d.id='pantallaTickets';
  d.style.cssText='position:fixed;inset:0;background:#0A1E3C;color:#fff;z-index:9999;overflow-y:auto;padding:20px 16px 40px';
  d.innerHTML='<div style="max-width:480px;margin:0 auto"><button onclick="document.getElementById(\'pantallaTickets\').remove()" style="background:none;border:none;color:#fff;font-size:16px;font-weight:800">← Volver</button><h2 style="margin:14px 0 4px">🔔 Tickets de Mantenimiento</h2><p style="opacity:.85;margin-bottom:16px">Fallas reportadas en checklist</p><div id="listaTickets">Cargando…</div></div>';
  document.body.appendChild(d);
  var r=await supabaseClient.from('tickets_mantenimiento').select('*').eq('empresa_correo',empresaActual.correo).order('creado_en',{ascending:false}).limit(100);
  var cont=document.getElementById('listaTickets');
  if(r.error){cont.textContent='Error: '+r.error.message;return;}
  if(!r.data.length){cont.innerHTML='<div style="background:#132A4D;border-radius:16px;padding:18px">✅ Sin tickets. Todo en buen estado.</div>';return;}
  cont.innerHTML=r.data.map(function(t){
    var fallas=(t.fallas||[]).map(function(f){return '<li>❌ '+(f.punto||f)+'</li>';}).join('');
    var fotos=(t.fotos||[]).map(function(f){return '<img src="'+f+'" style="width:100%;border-radius:12px;margin-top:10px">';}).join('');
    var color=t.estado==='Nuevo'?'#EF4444':t.estado==='En proceso'?'#F59E0B':'#10B981';
    return '<div style="background:#132A4D;border:1px solid #1E3A5F;border-radius:16px;padding:16px;margin-bottom:12px"><b>'+(t.tipo||'')+' · Unidad '+(t.unidad||'')+'</b> <span style="background:'+color+';border-radius:999px;padding:2px 10px;font-size:12px;font-weight:800">'+t.estado+'</span><div style="opacity:.85;font-size:14px;margin-top:6px">'+(t.fecha||'')+' · '+(t.operador||'')+' · Turno '+(t.turno||'')+'</div><ul style="margin:10px 0 0 18px">'+fallas+'</ul>'+(t.comentario?'<p style="margin-top:10px">💬 '+t.comentario+'</p>':'')+fotos+'<div style="display:flex;gap:8px;margin-top:14px"><button onclick="cambiarEstadoTicket('+t.id+',\'En proceso\')" style="flex:1;padding:12px;border:none;border-radius:999px;background:#FBBF24;font-weight:800">En proceso</button><button onclick="cambiarEstadoTicket('+t.id+',\'Resuelto\')" style="flex:1;padding:12px;border:none;border-radius:999px;background:#10B981;color:#fff;font-weight:800">Resuelto ✅</button></div></div>';
  }).join('');
}
async function cambiarEstadoTicket(id,estado){
  var r=await supabaseClient.from('tickets_mantenimiento').update({estado:estado}).eq('id',id);
  if(r.error){alert('Error: '+r.error.message);return;}
  contarTickets(false);abrirTickets();
}

// Al guardar checklist con MAL ESTADO, crear ticket solo
try{
  var _guardarOriginal=guardarChecklist;
  guardarChecklist=async function(){
    var fallas=[];
    try{puntosVisibles().forEach(function(item,i){var s=document.querySelector('input[name="chk'+i+'"]:checked');if(s&&s.value==='MAL ESTADO')fallas.push({punto:item,estado:s.value});});}catch(e){}
    var esCamion=(typeof tipoChecklistActual!=='undefined'&&tipoChecklistActual==='camiones');
    var datos={
      empresa_correo:(typeof operadorActual!=='undefined'&&operadorActual&&operadorActual.empresa_correo)||(empresaActual&&empresaActual.correo)||null,
      fecha:esCamion?document.getElementById('vFecha').value:document.getElementById('dFecha').value,
      operador:esCamion?document.getElementById('vOperador').value:document.getElementById('dOperador').value,
      turno:esCamion?document.getElementById('vTurno').value:document.getElementById('dTurno').value,
      tipo:esCamion?'Vehículo':'Montacargas',
      unidad:esCamion?document.getElementById('vNumEconomico').value:document.getElementById('dUnidad').value,
      fallas:fallas,
      comentario:document.getElementById('comentarioFinal').value||'',
      fotos:(typeof fotosFinalesArr!=='undefined'?fotosFinalesArr.slice():[]),
      estado:'Nuevo'
    };
    await _guardarOriginal();
    if(fallas.length&&supabaseClient){
      var r=await supabaseClient.from('tickets_mantenimiento').insert([datos]);
      if(r.error)alert('Checklist guardado, pero no se creó el ticket: '+r.error.message);
      else alert('🔔 Se creó ticket de mantenimiento con '+fallas.length+' falla(s)');
    }
  };
}catch(e){}
// ===== PARCHE 2.2: TICKETS ABARCA LAS 2 COLUMNAS =====
setInterval(function(){
  var b=document.getElementById('btnTickets');
  if(b){
    b.style.gridColumn='1 / -1';
    b.style.width='100%';
    b.style.boxSizing='border-box';
  }
},500);
// ===== PARCHE 2.3: LETRA MAS GRANDE EN TICKETS =====
setInterval(function(){
  var b=document.getElementById('btnTickets');
  if(b){
    b.style.fontSize='20px';
    b.style.fontWeight='900';
    b.style.padding='18px 12px';
    b.style.lineHeight='1.25';
    var s=b.querySelector('small');
    if(s)s.style.fontSize='14px';
  }
},500);
// ===== PARCHE 3: UNA SOLA PANTALLA A LA VEZ =====
try{
  var _showAnterior=show;
  show=function(id,push){
    var r=_showAnterior(id,push);
    document.querySelectorAll('[id^="p-"],[id^="p2-"],#p1,#p4').forEach(function(el){
      if(el.id!==id)el.classList.add('hidden');
    });
    var destino=document.getElementById(id);
    if(destino)destino.classList.remove('hidden');
    window.scrollTo(0,0);
    return r;
  };
}catch(e){}
// ===== PARCHE 4+5 LIMPIO: HISTORIAL + VER EN LINEA UNO POR UNO =====
function htmlRegistroBonito(d){
  var unidad=d.unidad||d.num_economico||'';
  var items=(d.items||[]).map(function(f){
    var e=f.estado==='MAL ESTADO'?'❌ MAL ESTADO':f.estado==='BUEN ESTADO'?'✅ BUEN ESTADO':(f.estado||'—');
    return '<tr><td style="border:1px solid #ccc;padding:6px;font-size:13px">'+(f.punto||'')+'</td><td style="border:1px solid #ccc;padding:6px;font-size:12px;font-weight:700;white-space:nowrap;width:128px">'+e+'</td></tr>';
  }).join('');
  var fotos=(d.fotos||[]).map(function(f){return '<img src="'+f+'" style="width:100%;max-width:420px;border-radius:12px;margin:8px 0">';}).join('');
  var firma=d.firma?'<p><b>Firma:</b></p><img src="'+d.firma+'" style="width:220px;background:#fff;border-radius:8px">':'';
  return '<div style="page-break-after:always;margin-bottom:28px"><h3 style="font-size:17px">'+(d.fecha||'')+' · Unidad '+unidad+'</h3><p style="font-size:14px"><b>Operador:</b> '+(d.operador||d.chofer||'')+' &nbsp; <b>Turno:</b> '+(d.turno||'')+'</p>'+(items?'<table style="width:100%;border-collapse:collapse"><tr><th style="border:1px solid #ccc;padding:6px;background:#0A1E3C;color:#fff;text-align:left;font-size:13px">Punto</th><th style="border:1px solid #ccc;padding:6px;background:#0A1E3C;color:#fff;text-align:left;font-size:13px;white-space:nowrap">Estado</th></tr>'+items+'</table>':'')+(d.comentario||d.observaciones?'<p style="font-size:14px"><b>Comentario:</b> '+(d.comentario||d.observaciones)+'</p>':'')+fotos+firma+'</div>';
}
try{
  var _descargarAnterior=descargarHistorial;
  descargarHistorial=async function(formato){
    if(formato==='excel')return _descargarAnterior(formato);
    var datos=await obtenerRegistrosDescarga();
    if(!datos.length){alert('No hay registros en ese periodo campeón');return;}
    var r=rangoDescargas();
    var w=window.open('','_blank');
    w.document.write('<html><head><title>Historial</title><style>body{font-family:Arial;padding:20px}</style></head><body><h2>'+document.getElementById('descTitulo').textContent+'</h2><p>'+r.desde+' a '+r.hasta+' · '+datos.length+' registro(s)</p>'+datos.map(htmlRegistroBonito).join('')+'</body></html>');
    w.document.close();setTimeout(function(){w.print();},600);
  };
}catch(e){}

var _datosVerLinea=[];
async function verHistorialEnLinea(){
  _datosVerLinea=await obtenerRegistrosDescarga();
  if(!_datosVerLinea.length){alert('No hay registros en ese periodo campeón');return;}
  pintarListaVerLinea();
}
function pintarListaVerLinea(){
  var old=document.getElementById('pantallaVerLinea');if(old)old.remove();
  var d=document.createElement('div');d.id='pantallaVerLinea';
  d.style.cssText='position:fixed;inset:0;background:#0A1E3C;color:#fff;z-index:9999;overflow-y:auto;padding:20px 16px 40px';
  var lista=_datosVerLinea.map(function(r,i){
    var unidad=r.unidad||r.num_economico||'';
    var fallas=(r.items||[]).filter(function(f){return f.estado==='MAL ESTADO';}).length;
    return '<button onclick="abrirRegistroLinea('+i+')" style="width:100%;text-align:left;background:#132A4D;color:#fff;border:1px solid #1E3A5F;border-radius:16px;padding:16px;margin-bottom:10px;font-size:15px"><b>'+(r.fecha||'')+' · Unidad '+unidad+'</b><br><span style="opacity:.85">'+(r.operador||r.chofer||'')+' · Turno '+(r.turno||'')+'</span>'+(fallas?'<br><span style="color:#FCA5A5;font-weight:800">❌ '+fallas+' falla(s)</span>':'<br><span style="color:#6EE7B7;font-weight:800">✅ Sin fallas</span>')+'</button>';
  }).join('');
  d.innerHTML='<div style="max-width:520px;margin:0 auto"><button onclick="document.getElementById(\'pantallaVerLinea\').remove()" style="background:none;border:none;color:#fff;font-size:16px;font-weight:800">← Volver</button><h2 style="margin:12px 0 4px">👁 Ver en línea</h2><p style="opacity:.85;margin-bottom:16px">Elige un registro pa verlo</p>'+lista+'</div>';
  document.body.appendChild(d);
}
function abrirRegistroLinea(i){
  var d=document.getElementById('pantallaVerLinea');
  d.style.background='#fff';d.style.color='#0A1E3C';
  d.innerHTML='<div style="max-width:560px;margin:0 auto"><button onclick="pintarListaVerLinea()" style="background:none;border:none;font-size:16px;font-weight:800;color:#0A1E3C">← Volver a la lista</button><div style="margin-top:14px">'+htmlRegistroBonito(_datosVerLinea[i])+'</div></div>';
  d.scrollTop=0;
}
// El boton SOLO adentro del historial, nunca en el menu
setInterval(function(){
  var pantalla=document.getElementById('p-descargas');
  var b=document.getElementById('btnVerLinea');
  var adentro=pantalla&&!pantalla.classList.contains('hidden')&&pantalla.offsetParent!==null;
  if(!adentro){if(b)b.remove();return;}
  var btns=pantalla.querySelectorAll('button'),pdf=null;
  btns.forEach(function(x){if(x.textContent.indexOf('DESCARGAR PDF')>=0)pdf=x;});
  if(!pdf)return;
  if(!b){
    b=document.createElement('button');
    b.id='btnVerLinea';b.textContent='👁 Ver en línea';
    b.onclick=verHistorialEnLinea;
  }
  b.style.cssText='width:100%;margin-top:10px;display:block;background:#2563EB;color:#fff;border:none;padding:16px;border-radius:14px;font-weight:900;font-size:16px;box-sizing:border-box';
  if(b.previousSibling!==pdf)pdf.parentNode.insertBefore(b,pdf.nextSibling);
},700);
// ===== PARCHE 6+7: FIRMA Y HORA A SUPABASE + HORA EN ENCABEZADO =====
var _htmlRegistroAnterior=htmlRegistroBonito;
htmlRegistroBonito=function(d){
  var html=_htmlRegistroAnterior(d);
  if(d.hora)html=html.replace('</h3>',' · 🕐 '+d.hora+'</h3>');
  return html;
};
try{
  var _guardarAnterior2=guardarChecklist;
  guardarChecklist=async function(){
    var esCamion=(typeof tipoChecklistActual!=='undefined'&&tipoChecklistActual==='camiones');
    var firma=(typeof firmaData!=='undefined'?firmaData:null);
    var correo=(typeof operadorActual!=='undefined'&&operadorActual&&operadorActual.empresa_correo)||(empresaActual&&empresaActual.correo)||null;
    var fecha=esCamion?document.getElementById('vFecha').value:document.getElementById('dFecha').value;
    var unidad=esCamion?document.getElementById('vNumEconomico').value:document.getElementById('dUnidad').value;
    var operador=esCamion?document.getElementById('vOperador').value:document.getElementById('dOperador').value;
    var hora=new Date().toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'});
    await _guardarAnterior2();
    if(supabaseClient){
      var tabla=esCamion?'checklist_camiones':'checklist_montacargas';
      var campoUnidad=esCamion?'num_economico':'unidad';
      var r=await supabaseClient.from(tabla).update({firma:firma,hora:hora}).eq('empresa_correo',correo).eq('fecha',fecha).eq(campoUnidad,unidad).eq('operador',operador);
      if(r.error)alert('Guardado, pero firma/hora no se subieron: '+r.error.message);
    }
  };
}catch(e){}
// ===== PARCHE 8: TICKETS MINIMIZADOS, UNO POR UNO =====
var _ticketsLista=[];
async function abrirTickets(){
  try{cerrarMenuAdmin();}catch(e){}
  var r=await supabaseClient.from('tickets_mantenimiento').select('*').eq('empresa_correo',empresaActual.correo).order('creado_en',{ascending:false}).limit(100);
  if(r.error){alert('Error: '+r.error.message);return;}
  _ticketsLista=r.data||[];
  pintarListaTickets();
}
function colorEstadoTicket(e){return e==='Nuevo'?'#EF4444':e==='En proceso'?'#F59E0B':'#10B981';}
function pintarListaTickets(){
  var old=document.getElementById('pantallaTickets');if(old)old.remove();
  var d=document.createElement('div');d.id='pantallaTickets';
  d.style.cssText='position:fixed;inset:0;background:#0A1E3C;color:#fff;z-index:9999;overflow-y:auto;padding:20px 16px 40px';
  var lista=_ticketsLista.length?_ticketsLista.map(function(t,i){
    return '<button onclick="abrirTicket('+i+')" style="width:100%;text-align:left;background:#132A4D;color:#fff;border:1px solid #1E3A5F;border-radius:16px;padding:16px;margin-bottom:10px;font-size:15px"><b>'+(t.tipo||'')+' · Unidad '+(t.unidad||'')+'</b> <span style="background:'+colorEstadoTicket(t.estado)+';border-radius:999px;padding:2px 10px;font-size:12px;font-weight:800">'+t.estado+'</span><br><span style="opacity:.85">'+(t.fecha||'')+' · '+(t.operador||'')+' · Turno '+(t.turno||'')+'</span><br><span style="color:#FCA5A5;font-weight:800">❌ '+(t.fallas||[]).length+' falla(s)</span></button>';
  }).join(''):'<div style="background:#132A4D;border-radius:16px;padding:18px">✅ Sin tickets. Todo en buen estado.</div>';
  d.innerHTML='<div style="max-width:520px;margin:0 auto"><button onclick="document.getElementById(\'pantallaTickets\').remove()" style="background:none;border:none;color:#fff;font-size:16px;font-weight:800">← Volver</button><h2 style="margin:12px 0 4px">🔔 Tickets de Mantenimiento</h2><p style="opacity:.85;margin-bottom:16px">Elige un ticket pa verlo</p>'+lista+'</div>';
  document.body.appendChild(d);
}
function abrirTicket(i){
  var t=_ticketsLista[i];
  var d=document.getElementById('pantallaTickets');
  var fallas=(t.fallas||[]).map(function(f){return '<li>❌ '+(f.punto||f)+'</li>';}).join('');
  var fotos=(t.fotos||[]).map(function(f){return '<img src="'+f+'" style="width:100%;border-radius:12px;margin-top:10px">';}).join('');
  d.innerHTML='<div style="max-width:520px;margin:0 auto"><button onclick="pintarListaTickets()" style="background:none;border:none;color:#fff;font-size:16px;font-weight:800">← Volver a la lista</button><div style="background:#132A4D;border:1px solid #1E3A5F;border-radius:16px;padding:16px;margin-top:14px"><b>'+(t.tipo||'')+' · Unidad '+(t.unidad||'')+'</b> <span style="background:'+colorEstadoTicket(t.estado)+';border-radius:999px;padding:2px 10px;font-size:12px;font-weight:800">'+t.estado+'</span><div style="opacity:.85;font-size:14px;margin-top:6px">'+(t.fecha||'')+' · '+(t.operador||'')+' · Turno '+(t.turno||'')+'</div><ul style="margin:10px 0 0 18px">'+fallas+'</ul>'+(t.comentario?'<p style="margin-top:10px">💬 '+t.comentario+'</p>':'')+fotos+'<div style="display:flex;gap:8px;margin-top:14px"><button onclick="cambiarEstadoTicket('+t.id+',\'En proceso\')" style="flex:1;padding:12px;border:none;border-radius:999px;background:#FBBF24;font-weight:800">En proceso</button><button onclick="cambiarEstadoTicket('+t.id+',\'Resuelto\')" style="flex:1;padding:12px;border:none;border-radius:999px;background:#10B981;color:#fff;font-weight:800">Resuelto ✅</button></div></div></div>';
  d.scrollTop=0;
}
// ===== PARCHE 9 FINAL: NOMBRES + IMPRIMIR DE UNO EN UNO =====
setInterval(function(){
  var p=document.getElementById('p-descargas');
  if(p)p.querySelectorAll('button').forEach(function(b){
    if(b.textContent.indexOf('DESCARGAR EXCEL')>=0||b.textContent.indexOf('DESCARGAR PDF')>=0)b.style.display='none';
  });
  var nombres={montacargas:'👁 Ver Checklist de Montacargas',vehiculos:'👁 Ver Checklist de Vehículos',bitacora:'👁 Ver Bitácoras'};
  var nombre=nombres[typeof descTipo!=='undefined'?descTipo:'montacargas'];
  var b=document.getElementById('btnVerLinea');
  if(b&&b.textContent!==nombre)b.textContent=nombre;
},500);

function imprimirHTML(titulo,html){
  var w=window.open('','_blank');
  w.document.write('<html><head><title>'+titulo+'</title><style>body{font-family:Arial;padding:20px}</style></head><body>'+html+'</body></html>');
  w.document.close();setTimeout(function(){w.print();},600);
}
function imprimirRegistro(i){imprimirHTML('Checklist',htmlRegistroBonito(_datosVerLinea[i]));}
function htmlTicketBonito(t){
  var fallas=(t.fallas||[]).map(function(f){return '<li>❌ '+(f.punto||f)+'</li>';}).join('');
  var fotos=(t.fotos||[]).map(function(f){return '<img src="'+f+'" style="width:100%;max-width:420px;border-radius:12px;margin:8px 0">';}).join('');
  return '<h2>🔔 Ticket de Mantenimiento</h2><h3>'+(t.tipo||'')+' · Unidad '+(t.unidad||'')+' · '+t.estado+'</h3><p>'+(t.fecha||'')+' · '+(t.operador||'')+' · Turno '+(t.turno||'')+'</p><ul>'+fallas+'</ul>'+(t.comentario?'<p><b>Comentario:</b> '+t.comentario+'</p>':'')+fotos;
}
function imprimirTicket(i){imprimirHTML('Ticket',htmlTicketBonito(_ticketsLista[i]));}

// Lista de registros con 🖨 en cada cuadrito
pintarListaVerLinea=function(){
  var old=document.getElementById('pantallaVerLinea');if(old)old.remove();
  var nombres={montacargas:'👁 Ver Checklist de Montacargas',vehiculos:'👁 Ver Checklist de Vehículos',bitacora:'👁 Ver Bitácoras'};
  var d=document.createElement('div');d.id='pantallaVerLinea';
  d.style.cssText='position:fixed;inset:0;background:#fff;color:#0A1E3C;z-index:9999;overflow-y:auto;padding:20px 16px 40px';
  var lista=_datosVerLinea.length?_datosVerLinea.map(function(r,i){
    var malos=(r.respuestas||[]).filter(function(x){return x.estado==='Malo';}).length;
    return '<div onclick="abrirRegistroLinea('+i+')" style="display:flex;justify-content:space-between;align-items:center;background:#F1F5F9;border:1px solid #E2E8F0;border-radius:16px;padding:16px;margin-bottom:10px;cursor:pointer"><div><b>'+(r.tipo||'')+' · Unidad '+(r.unidad||'')+'</b><br><span style="opacity:.8">'+(r.fecha||'')+' '+(r.hora||'')+' · '+(r.operador||'')+'</span>'+(malos?'<br><span style="color:#DC2626;font-weight:800">❌ '+malos+' malo(s)</span>':'')+'</div><button onclick="event.stopPropagation();imprimirRegistro('+i+')" style="background:#0A1E3C;border:none;border-radius:12px;padding:12px 14px;font-size:20px">🖨</button></div>';
  }).join(''):'<div style="background:#F1F5F9;border-radius:16px;padding:18px">Sin registros en ese rango.</div>';
  d.innerHTML='<div style="max-width:520px;margin:0 auto"><button onclick="document.getElementById(\'pantallaVerLinea\').remove()" style="background:none;border:none;font-size:16px;font-weight:800">← Volver</button><h2 style="margin:12px 0 16px">'+nombres[descTipo]+'</h2>'+lista+'</div>';
  document.body.appendChild(d);
};
var _abrirRegistroAnt=abrirRegistroLinea;
abrirRegistroLinea=function(i){
  _abrirRegistroAnt(i);
  var b=document.createElement('button');
  b.textContent='🖨 Imprimir / Guardar PDF';
  b.style.cssText='width:100%;margin:14px 0;padding:15px;border:none;border-radius:14px;background:#0A1E3C;color:#fff;font-weight:900;font-size:16px';
  b.onclick=function(){imprimirRegistro(i);};
  document.querySelector('#pantallaVerLinea div').appendChild(b);
};

// Lista de tickets con 🖨 en cada cuadrito
pintarListaTickets=function(){
  var old=document.getElementById('pantallaTickets');if(old)old.remove();
  var d=document.createElement('div');d.id='pantallaTickets';
  d.style.cssText='position:fixed;inset:0;background:#0A1E3C;color:#fff;z-index:9999;overflow-y:auto;padding:20px 16px 40px';
  var lista=_ticketsLista.length?_ticketsLista.map(function(t,i){
    return '<div onclick="abrirTicket('+i+')" style="display:flex;justify-content:space-between;align-items:center;background:#132A4D;border:1px solid #1E3A5F;border-radius:16px;padding:16px;margin-bottom:10px;cursor:pointer"><div><b>'+(t.tipo||'')+' · Unidad '+(t.unidad||'')+'</b> <span style="background:'+colorEstadoTicket(t.estado)+';border-radius:999px;padding:2px 10px;font-size:12px;font-weight:800">'+t.estado+'</span><br><span style="opacity:.85">'+(t.fecha||'')+' · '+(t.operador||'')+'</span><br><span style="color:#FCA5A5;font-weight:800">❌ '+(t.fallas||[]).length+' falla(s)</span></div><button onclick="event.stopPropagation();imprimirTicket('+i+')" style="background:#fff;border:none;border-radius:12px;padding:12px 14px;font-size:20px">🖨</button></div>';
  }).join(''):'<div style="background:#132A4D;border-radius:16px;padding:18px">✅ Sin tickets.</div>';
  d.innerHTML='<div style="max-width:520px;margin:0 auto"><button onclick="document.getElementById(\'pantallaTickets\').remove()" style="background:none;border:none;color:#fff;font-size:16px;font-weight:800">← Volver</button><h2 style="margin:12px 0 16px">🔔 Tickets de Mantenimiento</h2>'+lista+'</div>';
  document.body.appendChild(d);
};
var _abrirTicketAnt=abrirTicket;
abrirTicket=function(i){
  _abrirTicketAnt(i);
  var b=document.createElement('button');
  b.textContent='🖨 Imprimir / Guardar PDF';
  b.style.cssText='width:100%;margin-top:12px;padding:15px;border:none;border-radius:14px;background:#fff;color:#0A1E3C;font-weight:900;font-size:16px';
  b.onclick=function(){imprimirTicket(i);};
  document.querySelector('#pantallaTickets div').appendChild(b);
};
// ===== PARCHE 11: FOTOS IMPRESAS DE 2 x 1.5 PULGADAS =====
imprimirHTML=function(titulo,html){
  var w=window.open('','_blank');
  w.document.write('<html><head><title>'+titulo+'</title><style>body{font-family:Arial;padding:20px}img{width:2in;height:1.5in;object-fit:cover;border-radius:8px;margin:6px 6px 6px 0}</style></head><body>'+html+'</body></html>');
  w.document.close();setTimeout(function(){w.print();},600);
};
// ===== PARCHE 12: FLECHA ATRAS DEL TELEFONO + VOLVER GRANDE =====
var _pantallasAbiertas={};
setInterval(function(){
  ['pantallaVerLinea','pantallaTickets'].forEach(function(id){
    var el=document.getElementById(id);
    if(el&&!_pantallasAbiertas[id]){
      _pantallasAbiertas[id]=true;
      history.pushState({pantalla:id},'');
    }
    if(!el)_pantallasAbiertas[id]=false;
    if(el)el.querySelectorAll('button').forEach(function(b){
      if(b.textContent.indexOf('Volver')>=0){
        b.style.cssText='position:sticky;top:0;z-index:5;background:#F97316;color:#fff;border:none;border-radius:999px;padding:8px 16px;font-size:15px;font-weight:900;box-shadow:0 4px 14px rgba(0,0,0,.25);margin-bottom:8px';
      }
    });
  });
},400);
window.addEventListener('popstate',function(){
  var t=document.getElementById('pantallaTickets');
  var v=document.getElementById('pantallaVerLinea');
  // Si estás adentro de un ticket/registro, atrás te regresa a la lista
  if(t&&t.innerHTML.indexOf('Volver a la lista')>=0){pintarListaTickets();history.pushState({pantalla:'pantallaTickets'},'');return;}
  if(v&&v.innerHTML.indexOf('Volver a la lista')>=0){pintarListaVerLinea();history.pushState({pantalla:'pantallaVerLinea'},'');return;}
  if(t){t.remove();return;}
  if(v){v.remove();return;}
});
// ===== PARCHE 14: BLOQUE CERRADO GRIS + PENDIENTE + REINICIAR =====
setInterval(function(){
  var raiz=(typeof camposBitacora==='function')?camposBitacora():null;
  if(!raiz||raiz.offsetParent===null)return;
  var botones=botonesBloque(raiz);
  botones.forEach(function(b,i){
    var cerrado=b.dataset.cerrado==='1';
    elementosBloque(raiz,botones,i).forEach(function(e){
      e.style.opacity=cerrado?'0.4':'';
      e.style.filter=cerrado?'grayscale(1)':'';
    });
  });
  var borrador=null;
  try{borrador=JSON.parse(localStorage.getItem('borradorBitacora')||'null');}catch(e){}
  if(borrador&&(borrador.cerrados>0||borrador.valores.some(function(v){return v;}))&&!document.getElementById('avisoPendiente')){
    var aviso=document.createElement('div');
    aviso.id='avisoPendiente';
    aviso.textContent='⚠️ Tienes una bitácora pendiente, sigue donde ibas';
    aviso.style.cssText='background:#FEF3C7;color:#92400E;border-radius:14px;padding:14px;font-weight:800;margin:12px 0;text-align:center';
    raiz.insertBefore(aviso,raiz.firstChild);
  }
  [...raiz.querySelectorAll('button')].forEach(function(b){
    if(b.textContent.indexOf('REINICIAR BITÁCORA')>=0&&!b.dataset.listo){
      b.dataset.listo='1';
      b.addEventListener('click',function(){
        if(confirm('¿Reiniciar la bitácora? Se borra la pendiente y empiezas de cero.')){
          localStorage.removeItem('borradorBitacora');
          location.reload();
        }
      });
    }
  });
},600);
// ===== PARCHE 15: DATOS BLOQUEADO + FIN DE RUTA + LIMPIAR TODO =====
botonesBloque=function(raiz){
  return [...raiz.querySelectorAll('button')].filter(function(b){
    return ['GUARDAR SALIDA','GUARDAR LLEGADA','GUARDAR SALIDA CLIENTE','GUARDAR DESCARGA','GUARDAR REGRESO','GUARDAR FIN DE RUTA','🔒 CERRADO'].some(function(t){return b.textContent.indexOf(t)>=0;});
  });
};
setInterval(function(){
  document.querySelectorAll('*').forEach(function(e){
    if(e.children.length===0&&e.textContent.trim()==='Regreso al Almacén')e.textContent='Fin de Ruta';
    if(e.children.length===0&&e.textContent.trim()==='GUARDAR REGRESO')e.textContent='GUARDAR FIN DE RUTA';
  });
  var raiz=(typeof camposBitacora==='function')?camposBitacora():null;
  if(!raiz||raiz.offsetParent===null)return;
  var botones=botonesBloque(raiz);
  var datos=[...raiz.querySelectorAll('div')].find(function(d){return d.textContent.indexOf('DATOS DE LA RUTA')>=0&&d.querySelector('input,select');});
  if(datos&&botones[0]){
    var cerrado=botones[0].dataset.cerrado==='1';
    datos.style.opacity=cerrado?'0.45':'';
    datos.style.filter=cerrado?'grayscale(1)':'';
    datos.querySelectorAll('input,select,textarea,button').forEach(function(e){if(cerrado)e.disabled=true;});
  }
},500);
document.addEventListener('click',function(ev){
  var b=ev.target.closest('button');
  if(!b||b.textContent.indexOf('REINICIAR BITÁCORA')<0)return;
  ev.stopPropagation();ev.preventDefault();
  if(!confirm('¿Limpiar todo? Se borran datos, remisiones y operador.'))return;
  localStorage.removeItem('borradorBitacora');
  Object.keys(localStorage).forEach(function(k){if(/bitacora|remision/i.test(k))localStorage.removeItem(k);});
  document.querySelectorAll('input,select,textarea').forEach(function(e){e.value='';});
  location.reload();
},true);
// ===== PARCHE 15.1: RENOMBRAR Y BLOQUEAR DATOS (CORREGIDO) =====
setInterval(function(){
  var walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  var nodos=[];
  while(walker.nextNode())nodos.push(walker.currentNode);
  nodos.forEach(function(n){
    if(n.nodeValue.indexOf('Regreso al Almacén')>=0)n.nodeValue=n.nodeValue.replace('Regreso al Almacén','Fin de Ruta');
    if(n.nodeValue.indexOf('GUARDAR REGRESO')>=0)n.nodeValue=n.nodeValue.replace('GUARDAR REGRESO','GUARDAR FIN DE RUTA');
  });
  var raiz=(typeof camposBitacora==='function')?camposBitacora():null;
  if(!raiz||raiz.offsetParent===null)return;
  var botones=botonesBloque(raiz);
  if(!botones[0]||botones[0].dataset.cerrado!=='1')return;
  var titulo=nodos.find(function(n){return n.nodeValue.indexOf('DATOS DE LA RUTA')>=0;});
  if(!titulo)return;
  var tarjeta=titulo.parentElement;
  for(var i=0;i<4&&tarjeta.parentElement;i++){
    if(tarjeta.querySelectorAll('input,select').length>=3)break;
    tarjeta=tarjeta.parentElement;
  }
  tarjeta.style.opacity='0.45';
  tarjeta.style.filter='grayscale(1)';
  tarjeta.querySelectorAll('input,select,textarea,button').forEach(function(e){e.disabled=true;});
},500);
// ===== PARCHE 16: DATOS Y REMISIONES GRIS AL GUARDAR SALIDA =====
setInterval(function(){
  var raiz=(typeof camposBitacora==='function')?camposBitacora():null;
  if(!raiz||raiz.offsetParent===null)return;
  if(raiz.textContent.indexOf('Salida guardada')<0)return;
  var btnSalida=[...raiz.querySelectorAll('button')].find(function(b){return b.textContent.indexOf('GUARDAR SALIDA')>=0;});
  if(!btnSalida)return;
  var todos=[...raiz.querySelectorAll('input,select,textarea,button')];
  todos.slice(0,todos.indexOf(btnSalida)).forEach(function(e){
    e.disabled=true;
    e.style.opacity='0.45';
    e.style.filter='grayscale(1)';
  });
  var agregar=[...raiz.querySelectorAll('button')].find(function(b){return b.textContent.indexOf('Agregar Remisión')>=0;});
  if(agregar){
    var tarjeta=agregar;
    for(var i=0;i<4&&tarjeta.parentElement;i++)tarjeta=tarjeta.parentElement;
    tarjeta.style.opacity='0.55';
    tarjeta.style.filter='grayscale(1)';
  }
},500);
// ===== PARCHE 16.1: DATOS GRIS (CORREGIDO) =====
setInterval(function(){
  var raiz=(typeof camposBitacora==='function')?camposBitacora():null;
  if(!raiz||raiz.offsetParent===null)return;
  var botones=botonesBloque(raiz);
  if(!botones[0])return;
  var salidaCerrada=botones[0].dataset.cerrado==='1'||raiz.textContent.indexOf('Salida guardada')>=0;
  if(!salidaCerrada)return;
  var todos=[...raiz.querySelectorAll('input,select,textarea,button')];
  todos.slice(0,todos.indexOf(botones[0])).forEach(function(e){
    e.disabled=true;
    e.style.opacity='0.45';
    e.style.filter='grayscale(1)';
  });
},500);
// ===== PARCHE 18: BITACORA COMPLETA AL CONSULTARLA =====
var _htmlBonitoAnterior=htmlRegistroBonito;
htmlRegistroBonito=function(r){
  if(typeof descTipo==='undefined'||descTipo!=='bitacora')return _htmlBonitoAnterior(r);
  function bonito(clave,valor){
    if(valor===null||valor===undefined||valor===''||clave==='id'||clave==='empresa_correo')return '';
    var etiqueta=clave.replace(/_/g,' ').replace(/\b\w/g,function(c){return c.toUpperCase();});
    if(typeof valor==='string'&&(valor.indexOf('data:image')===0||/\.(jpg|jpeg|png|webp)/i.test(valor)))
      return '<div style="margin:10px 0"><b>'+etiqueta+'</b><br><img src="'+valor+'" style="width:100%;border-radius:12px;margin-top:6px"></div>';
    if(Array.isArray(valor)){
      if(!valor.length)return '';
      var items=valor.map(function(v){
        if(typeof v==='string'&&(v.indexOf('data:image')===0||/\.(jpg|jpeg|png|webp)/i.test(v)))
          return '<img src="'+v+'" style="width:100%;border-radius:12px;margin:6px 0">';
        if(typeof v==='object')return '<li>'+Object.keys(v).map(function(k){return bonito(k,v[k]);}).join('')+'</li>';
        return '<li>'+v+'</li>';
      }).join('');
      return '<div style="margin:10px 0"><b>'+etiqueta+'</b><ul style="margin:6px 0 0 18px">'+items+'</ul></div>';
    }
    if(typeof valor==='object')
      return '<div style="margin:10px 0"><b>'+etiqueta+'</b>'+Object.keys(valor).map(function(k){return bonito(k,valor[k]);}).join('')+'</div>';
    return '<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #E2E8F0"><span style="opacity:.75">'+etiqueta+'</span><b style="text-align:right">'+valor+'</b></div>';
  }
  return '<h2 style="margin-bottom:6px">📋 Bitácora de Ruta</h2><p style="opacity:.8;margin-bottom:14px">Unidad '+(r.unidad||'')+' · '+(r.operador||'')+' · '+(r.fecha||'')+' '+(r.hora||'')+'</p>'+
    Object.keys(r).map(function(k){return bonito(k,r[k]);}).join('');
};
// ===== PARCHE 18: BITACORA COMPLETA AL CONSULTARLA =====
var _htmlBonitoAnterior=htmlRegistroBonito;
htmlRegistroBonito=function(r){
  if(typeof descTipo==='undefined'||descTipo!=='bitacora')return _htmlBonitoAnterior(r);
  function bonito(clave,valor){
    if(valor===null||valor===undefined||valor===''||clave==='id'||clave==='empresa_correo')return '';
    var etiqueta=clave.replace(/_/g,' ').replace(/\b\w/g,function(c){return c.toUpperCase();});
    if(typeof valor==='string'&&(valor.indexOf('data:image')===0||/\.(jpg|jpeg|png|webp)/i.test(valor)))
      return '<div style="margin:10px 0"><b>'+etiqueta+'</b><br><img src="'+valor+'" style="width:100%;border-radius:12px;margin-top:6px"></div>';
    if(Array.isArray(valor)){
      if(!valor.length)return '';
      var items=valor.map(function(v){
        if(typeof v==='string'&&(v.indexOf('data:image')===0||/\.(jpg|jpeg|png|webp)/i.test(v)))
          return '<img src="'+v+'" style="width:100%;border-radius:12px;margin:6px 0">';
        if(typeof v==='object')return '<li>'+Object.keys(v).map(function(k){return bonito(k,v[k]);}).join('')+'</li>';
        return '<li>'+v+'</li>';
      }).join('');
      return '<div style="margin:10px 0"><b>'+etiqueta+'</b><ul style="margin:6px 0 0 18px">'+items+'</ul></div>';
    }
    if(typeof valor==='object')
      return '<div style="margin:10px 0"><b>'+etiqueta+'</b>'+Object.keys(valor).map(function(k){return bonito(k,valor[k]);}).join('')+'</div>';
    return '<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #E2E8F0"><span style="opacity:.75">'+etiqueta+'</span><b style="text-align:right">'+valor+'</b></div>';
  }
  return '<h2 style="margin-bottom:6px">📋 Bitácora de Ruta</h2><p style="opacity:.8;margin-bottom:14px">Unidad '+(r.unidad||'')+' · '+(r.operador||'')+' · '+(r.fecha||'')+' '+(r.hora||'')+'</p>'+
    Object.keys(r).map(function(k){return bonito(k,r[k]);}).join('');
};
// ===== PARCHE 20.1: HORA BONITA + FOTOS MINIATURA =====
function ampliarFoto(src){
  var d=document.createElement('div');
  d.id='fotoCompleta';
  d.style.cssText='position:fixed;inset:0;background:#000;z-index:10000;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px';
  d.innerHTML='<button onclick="document.getElementById(\'fotoCompleta\').remove()" style="align-self:flex-start;background:#F97316;color:#fff;border:none;border-radius:999px;padding:8px 16px;font-size:15px;font-weight:900;margin-bottom:12px">← Volver</button><img src="'+src+'" style="max-width:100%;max-height:85%;border-radius:12px">';
  document.body.appendChild(d);
}
function esFotoBitacora(v){
  return typeof v==='string'&&v.length>500&&v.indexOf('base64')>0;
}
var _htmlBonito201=htmlRegistroBonito;
htmlRegistroBonito=function(r){
  if(typeof descTipo==='undefined'||descTipo!=='bitacora')return _htmlBonito201(r);
  function bonito(clave,valor){
    if(valor===null||valor===undefined||valor===''||clave==='id'||clave==='empresa_correo')return '';
    if(clave==='creado_en'){
      var hora=new Date(valor).toLocaleTimeString('es-MX',{hour:'numeric',minute:'2-digit',hour12:true});
      return '<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #E2E8F0"><span style="opacity:.75">Hora</span><b>'+hora+'</b></div>';
    }
    var etiqueta=clave.replace(/_/g,' ').replace(/\b\w/g,function(c){return c.toUpperCase();});
    if(esFotoBitacora(valor))
      return '<div style="margin:8px 0"><b>'+etiqueta+'</b><br><img src="'+valor+'" onclick="ampliarFoto(this.src)" style="width:64px;height:64px;object-fit:cover;border-radius:10px;margin-top:6px;cursor:pointer"></div>';
    if(Array.isArray(valor)){
      if(!valor.length)return '';
      return '<div style="margin:10px 0"><b>'+etiqueta+'</b><ul style="margin:6px 0 0 18px">'+valor.map(function(v){
        if(esFotoBitacora(v))return '<img src="'+v+'" onclick="ampliarFoto(this.src)" style="width:64px;height:64px;object-fit:cover;border-radius:10px;margin:4px;cursor:pointer">';
        if(typeof v==='object')return '<li>'+Object.keys(v).map(function(k){return bonito(k,v[k]);}).join('')+'</li>';
        return '<li>'+v+'</li>';
      }).join('')+'</ul></div>';
    }
    if(typeof valor==='object')
      return '<div style="margin:12px 0;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:14px;padding:12px"><b style="font-size:17px">'+etiqueta+'</b>'+Object.keys(valor).map(function(k){return bonito(k,valor[k]);}).join('')+'</div>';
    return '<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #E2E8F0"><span style="opacity:.75">'+etiqueta+'</span><b style="text-align:right">'+valor+'</b></div>';
  }
  return '<h2 style="margin-bottom:6px">📋 Bitácora de Ruta</h2><p style="opacity:.8;margin-bottom:14px">Unidad '+(r.unidad||'')+' · '+(r.operador||'')+' · '+(r.fecha||'')+'</p>'+Object.keys(r).map(function(k){return bonito(k,r[k]);}).join('');
};
// ===== PARCHE 21: LO MAS NUEVO ARRIBA =====
var _fetchOriginal21=window.fetch;
window.fetch=function(url,opciones){
  if(typeof url==='string'&&url.indexOf('order=')>0){
    url=url.replace('creado_en.asc','creado_en.desc')
           .replace('fecha.asc','fecha.desc')
           .replace('id.asc','id.desc');
  }
  return _fetchOriginal21(url,opciones);
};
// ===== PARCHE 22: FOTOS EN ORDEN =====
var _htmlBonito22=htmlRegistroBonito;
htmlRegistroBonito=function(r){
  if(r&&r.fotos&&typeof r.fotos==='object'){
    var copia=Object.assign({},r);
    delete copia.fotos_count;
    copia.fotos={
      salida:r.fotos.salida||[],
      descarga:r.fotos.descarga||[],
      remisiones:r.fotos.remisiones||[],
      final:r.fotos.final||[]
    };
    return _htmlBonito22(copia);
  }
  return _htmlBonito22(r);
};
// ===== PARCHE 23: LISTA CON FOLIO Y DATOS =====
var _pintarLista23=pintarListaVerLinea;
pintarListaVerLinea=function(){
  _datosVerLinea.sort(function(a,b){return (b.id||0)-(a.id||0);});
  _pintarLista23();
  var tarjetas=document.querySelectorAll('#pantallaVerLinea div[onclick]');
  tarjetas.forEach(function(t,i){
    var r=_datosVerLinea[i];if(!r)return;
    var hora=r.hora||(r.creado_en?new Date(r.creado_en).toLocaleTimeString('es-MX',{hour:'numeric',minute:'2-digit',hour12:true}):'');
    var titulo=descTipo==='bitacora'
      ? 'Folio #'+r.id+' · '+(r.cliente||'Sin cliente')
      : 'Folio #'+r.id+' · Unidad '+(r.unidad||r.num_economico||'');
    var detalle=(r.operador||r.chofer||'')+'<br>'+(r.fecha||'')+(hora?' · 🕐 '+hora:'')+(descTipo==='bitacora'?' · Eco '+(r.num_economico||''):'');
    var caja=t.querySelector('div');
    if(caja)caja.innerHTML='<b>'+titulo+'</b><br><span style="opacity:.8">'+detalle+'</span>';
  });
};
// ===== PARCHE 24: SI NO HAY EN EL PERIODO, BUSCAR SIN FECHA =====
var _obtenerRegistros24=obtenerRegistrosDescarga;
obtenerRegistrosDescarga=async function(){
  var datos=await _obtenerRegistros24();
  if(datos.length)return datos;
  var tablas={montacargas:'checklist_montacargas',vehiculos:'checklist_camiones',bitacora:'bitacora_rutas'};
  var r=await supabaseClient.from(tablas[descTipo]).select('*')
    .eq('empresa_correo',empresaActual.correo)
    .order('id',{ascending:false}).limit(100);
  if(r.error){alert('Error: '+r.error.message);return[];}
  return r.data||[];
};
// ===== PARCHE 25: FOLIO CORTO + AVISO DE ERROR AL ABRIR =====
var _pintarLista25=pintarListaVerLinea;
pintarListaVerLinea=function(){
  _pintarLista25();
  var tarjetas=document.querySelectorAll('#pantallaVerLinea div[onclick]');
  tarjetas.forEach(function(t,i){
    var b=t.querySelector('b');if(!b)return;
    var folio='F-'+String(_datosVerLinea.length-i).padStart(3,'0');
    b.textContent=b.textContent.replace(/Folio #\S+/,folio);
  });
};
var _abrirRegistro25=abrirRegistroLinea;
abrirRegistroLinea=function(i){
  try{_abrirRegistro25(i);}
  catch(e){alert('Error al abrir: '+e.message);}
};
// ===== PARCHE 26: FOTOS DIRECTAS EN BITACORA =====
var _htmlBonito26=htmlRegistroBonito;
htmlRegistroBonito=function(r){
  var html=_htmlBonito26(r);
  if(descTipo==='bitacora'&&r&&r.fotos&&html.indexOf('<img')<0){
    var orden=['salida','descarga','remisiones','final'];
    var nombres={salida:'Salida',descarga:'Descarga',remisiones:'Remisiones',final:'Final'};
    orden.forEach(function(g){
      var arr=r.fotos[g]||[];
      if(arr.length){
        html+='<div style="margin:12px 0"><b>'+nombres[g]+'</b><br>';
        arr.forEach(function(f){
          html+='<img src="'+f+'" onclick="ampliarFoto(this.src)" style="width:64px;height:64px;object-fit:cover;border-radius:10px;margin:4px;cursor:pointer">';
        });
        html+='</div>';
      }
    });
  }
  return html;
};
// ===== PARCHE 27: DETALLE LIMPIO, SIN CADENA =====
htmlRegistroBonito=function(r){
  function horaDe(v){return v?new Date(v).toLocaleTimeString('es-MX',{hour:'numeric',minute:'2-digit',hour12:true}):'';}
  function fila(etiqueta,valor){
    if(valor===null||valor===undefined||valor==='')return '';
    return '<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #E2E8F0"><span style="opacity:.75">'+etiqueta+'</span><b style="text-align:right">'+valor+'</b></div>';
  }
  function mini(f){return '<img src="'+f+'" onclick="ampliarFoto(this.src)" style="width:64px;height:64px;object-fit:cover;border-radius:10px;margin:4px;cursor:pointer">';}
  var html='';
  if(descTipo==='bitacora'){
    html+='<h2 style="margin-bottom:6px">📋 Bitácora de Ruta</h2>';
    html+=fila('Fecha',r.fecha)+fila('Hora',horaDe(r.creado_en))+fila('Operador',r.operador)+fila('Turno',r.turno)
      +fila('Num Economico',r.num_economico)+fila('Placas',r.placas)+fila('Cliente',r.cliente)+fila('Remisiones',r.remisiones)
      +fila('Km Salida',r.km_salida)+fila('Tipo Combustible',r.tipo_combustible)+fila('Nivel Salida',r.nivel_salida)
      +fila('Hora Salida Almacen',r.hora_salida_almacen)+fila('Hora Llegada Cliente',r.hora_llegada_cliente)
      +fila('Hora Salida Cliente',r.hora_salida_cliente)+fila('Hora Llegada Almacen',r.hora_llegada_almacen)
      +fila('Km Final',r.km_final)+fila('Nivel Final',r.nivel_final)+fila('Comentarios',r.comentarios);
    if(r.fotos){
      var nombres={salida:'Salida',descarga:'Descarga',remisiones:'Remisiones',final:'Final'};
      ['salida','descarga','remisiones','final'].forEach(function(g){
        var arr=r.fotos[g]||[];
        if(arr.length)html+='<div style="margin:12px 0"><b>'+nombres[g]+'</b><br>'+arr.map(mini).join('')+'</div>';
      });
    }
    return html;
  }
  var unidad=r.unidad||r.num_economico||'';
  html+='<h2 style="margin-bottom:6px">'+(descTipo==='vehiculos'?'🚚 Checklist de Vehículos':'🏗️ Checklist de Montacargas')+'</h2>';
  html+=fila('Fecha',r.fecha)+fila('Hora',r.hora||horaDe(r.creado_en))+fila('Unidad',unidad)+fila('Operador',r.operador||r.chofer)+fila('Turno',r.turno);
  var items=r.items||r.respuestas||[];
  if(items.length){
    html+='<table style="width:100%;border-collapse:collapse;margin-top:12px">'+items.map(function(f){
      var e=f.estado==='MAL ESTADO'||f.estado==='Malo'?'❌ MAL ESTADO':f.estado==='BUEN ESTADO'||f.estado==='Bueno'?'✅ BUEN ESTADO':(f.estado||'—');
      return '<tr><td style="border:1px solid #ccc;padding:6px;font-size:13px">'+(f.punto||f.nombre||'')+'</td><td style="border:1px solid #ccc;padding:6px;font-size:12px;font-weight:700;white-space:nowrap">'+e+'</td></tr>';
    }).join('')+'</table>';
  }
  html+=fila('Comentario',r.comentario||r.observaciones);
  if(Array.isArray(r.fotos)&&r.fotos.length)html+='<div style="margin:12px 0"><b>Fotos</b><br>'+r.fotos.map(mini).join('')+'</div>';
  if(r.firma)html+='<p style="margin-top:12px"><b>Firma:</b></p><img src="'+r.firma+'" style="width:220px;background:#fff;border-radius:8px">';
  return html;
};
// ===== PARCHE 29: RECUPERAR CONTRASEÑA POR CORREO =====
setInterval(function(){
  var inp=document.getElementById('telefonoOlvido');
  if(inp&&inp.type!=='email'){inp.type='email';inp.placeholder='tucorreo@ejemplo.com';inp.removeAttribute('maxlength');}
  document.querySelectorAll('button').forEach(function(b){
    var oc=b.getAttribute('onclick')||'';
    if(oc.indexOf('enviarRecuperacion')>=0)b.textContent='ENVIAR LIGA A MI CORREO';
  });
  document.querySelectorAll('p,span,div,label,h1,h2,h3').forEach(function(el){
    if(el.children.length)return;
    var t=el.textContent.trim();
    if(t==='Te enviaremos un código por SMS')el.textContent='Te enviaremos una liga a tu correo';
    if(t.indexOf('ingresa el número de teléfono')>=0)el.textContent='Ingresa el correo con el que te registraste';
    if(t==='¿Ya te llegó el código?'){var c=el.closest('div');if(c&&c.parentElement)c.parentElement.style.display='none';}
  });
  var cod=document.getElementById('codigoRecuperacion');
  if(cod){var cc=cod.closest('div');if(cc)cc.style.display='none';}
},600);

enviarRecuperacion=async function(){
  var correo=(document.getElementById('telefonoOlvido').value||'').trim().toLowerCase();
  if(!correo||correo.indexOf('@')<0){alert('Por favor, ingresa tu correo');return;}
  if(!supabaseClient){alert('Sin internet');return;}
  var m=document.getElementById('msgOlvido');
  try{
    var res=await supabaseClient.from('empresas').select('correo,nombre_admin').eq('correo',correo).maybeSingle();
    if(res.data){
      var token=generarToken();
      var expira=new Date(Date.now()+30*60*1000).toISOString();
      await supabaseClient.from('empresas').update({reset_token:token,reset_expira:expira}).eq('correo',correo);
      await fetch('/api/send-email',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({to:correo,nombre:res.data.nombre_admin||'',token:token,tipo:'reset'})});
    }
  }catch(e){}
  if(m){m.classList.remove('hidden');m.innerHTML='✅ Si ese correo está registrado, te enviamos una liga pa restablecer tu contraseña. Revisa tu correo 📩';}
};

var _actualizarPassAnterior=actualizarPass;
actualizarPass=async function(){
  if(!window._resetToken)return _actualizarPassAnterior();
  var n1=document.getElementById('nuevoPass1').value;
  var n2=document.getElementById('nuevoPass2').value;
  if(n1!==n2){alert('Las contraseñas no coinciden');return;}
  if(!(n1.length>=8&&/[A-Z]/.test(n1)&&/[a-z]/.test(n1)&&/[@$#%&]/.test(n1))){
    alert('Mínimo 8 caracteres, con mayúscula, minúscula y @$#%&');return;}
  var salt=generarSalt();
  var hash=await hashConSalt(n1,salt);
  var res=await supabaseClient.from('empresas')
    .update({pass:hash,pass_salt:salt,reset_token:null,reset_expira:null})
    .eq('reset_token',window._resetToken).select();
  if(res.error||!res.data||!res.data.length){alert('Esta liga ya no sirve. Pide otra en Recuperarla.');return;}
  window._resetToken=null;
  try{history.replaceState({},'',window.location.pathname);}catch(e){}
  alert('¡Listo! Tu contraseña nueva ya quedó ✅');
  show('p2-admin');
};

setTimeout(async function(){
  var token=new URLSearchParams(window.location.search).get('reset');
  if(!token)return;
  if(!supabaseClient){alert('Sin internet');return;}
  var res=await supabaseClient.from('empresas').select('correo,reset_expira').eq('reset_token',token).maybeSingle();
  if(!res.data){alert('Esta liga ya no sirve. Pide otra en Recuperarla.');return;}
  if(new Date(res.data.reset_expira)<new Date()){alert('Esta liga venció. Pide otra en Recuperarla.');return;}
  window._resetToken=token;
  var c=document.getElementById('nuevoPassCorreo');
  if(c)c.value=res.data.correo;
  show('p-nueva-pass');
},700);
// ===== PARCHE 30: arregla pantalla azul de reset + quita textos SMS =====
(function(){
  function limpiarSMS(){
    var cambios = [
      ['ENVIAR CÓDIGO POR SMS','ENVIAR LIGA A MI CORREO'],
      ['ENVIAR CODIGO POR SMS','ENVIAR LIGA A MI CORREO'],
      ['¿Ya te llegó el código?','¿Ya te llegó la liga?'],
      ['Te llega por SMS a tu número registrado.','Te llega a tu correo registrado, revisa también spam.'],
      ['1. Por favor, ingrrsa tu código de 6 dígitos','1. Presiona el botón verde del correo'],
      ['1. Por favor, ingresa tu código de 6 dígitos','1. Presiona el botón verde del correo'],
      ['2. Crear contraseña nueva y Actualizar','2. Crea tu contraseña nueva y guarda']
    ];
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var n;
    while(n = walker.nextNode()){
      cambios.forEach(function(c){
        if(n.nodeValue && n.nodeValue.indexOf(c[0]) !== -1){
          n.nodeValue = n.nodeValue.split(c[0]).join(c[1]);
        }
      });
    }
  }
  setInterval(limpiarSMS, 800);

  var params = new URLSearchParams(location.search);
  if(!params.get('reset')) return;

  function mostrarFormulario(){
    if(document.getElementById('p30-reset')) return;
    var d = document.createElement('div');
    d.id = 'p30-reset';
    d.style.cssText = 'position:fixed;inset:0;z-index:999999;background:#0A1E3C;color:#fff;padding:28px 22px;overflow:auto;font-family:Arial,sans-serif';
    d.innerHTML =
      '<h2 style="text-align:center;margin:30px 0 8px">Nueva contraseña</h2>'
      + '<p style="text-align:center;opacity:.85;margin:0 0 26px">Ingresa tu contraseña nueva para tucuenta</p>'
      + '<label style="font-weight:bold">Ingresa tu contraseña</label>'
      + '<input id="p30-pass1" type="password" placeholder="Mínimo 6 caracteres" style="width:100%;box-sizing:border-box;padding:15px;border-radius:12px;border:0;margin:8px 0 18px;font-size:16px">'
      + '<label style="font-weight:bold">Confirma tu contraseña</label>'
      + '<input id="p30-pass2" type="password" placeholder="Repítela igualita" style="width:100%;box-sizing:border-box;padding:15px;border-radius:12px;border:0;margin:8px 0 8px;font-size:16px">'
      + '<p id="p30-msg" style="min-height:22px;color:#FBBF24;font-weight:bold"></p>'
      + '<button id="p30-btn" style="width:100%;padding:16px;border:0;border-radius:14px;background:#22C55E;color:#fff;font-size:17px;font-weight:bold">RESTABLECER CONTRASEÑA</button>';
    document.body.appendChild(d);

    document.getElementById('p30-btn').onclick = function(){
      var p1 = document.getElementById('p30-pass1').value;
      var p2 = document.getElementById('p30-pass2').value;
      var msg = document.getElementById('p30-msg');
      if(p1.length < 6){ msg.textContent = 'La contraseña debe tener mínimo 6 caracteres.'; return; }
      if(p1 !== p2){ msg.textContent = 'Las contraseñas no coinciden, revísalas.'; return; }
      msg.style.color = '#fff';
      msg.textContent = 'Guardando...';

      // Busca el formulario original del parche 29 y lo usa por detrás
      var inputs = Array.prototype.slice.call(document.querySelectorAll('input[type="password"]'))
        .filter(function(i){ return !d.contains(i); });
      inputs.slice(0,2).forEach(function(i){
        i.value = p1;
        i.dispatchEvent(new Event('input',{bubbles:true}));
        i.dispatchEvent(new Event('change',{bubbles:true}));
      });
      var botones = Array.prototype.slice.call(document.querySelectorAll('button'))
        .filter(function(b){ return !d.contains(b) && /restablecer|actualizar|guardar|cambiar/i.test(b.textContent); });
      if(botones.length){
        botones[0].click();
        setTimeout(function(){
          if(document.getElementById('p30-reset')){
            msg.textContent = 'Si no avanzó, la liga pudo haber vencido. Pide una nueva.';
          }
        }, 4000);
      } else {
        msg.textContent = 'No se encontró el formulario original, avísame y lo conectamos directo.';
      }
    };
  }
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', function(){ setTimeout(mostrarFormulario, 600); });
  } else {
    setTimeout(mostrarFormulario, 600);
  }
})();
// ===== PARCHE 35: tickets sin fotos en la lista + pitido que sí suena =====
(function(){
  // Lista ligera: sin la columna fotos
  abrirTickets = async function(){
    try{ cerrarMenuAdmin(); }catch(e){}
    var old = document.getElementById('pantallaTickets'); if(old) old.remove();
    var d = document.createElement('div'); d.id = 'pantallaTickets';
    d.style.cssText = 'position:fixed;inset:0;background:#0A1E3C;color:#fff;z-index:9999;overflow-y:auto;padding:20px 16px 40px';
    d.innerHTML = '<div style="max-width:520px;margin:0 auto"><p style="font-weight:800">Cargando tickets…</p></div>';
    document.body.appendChild(d);
    var r = await supabaseClient.from('tickets_mantenimiento')
      .select('id,empresa_correo,fecha,operador,turno,tipo,unidad,fallas,comentario,estado,creado_en')
      .eq('empresa_correo', empresaActual.correo)
      .order('creado_en', { ascending:false }).limit(50);
    if(r.error){ alert('Error: ' + r.error.message); d.remove(); return; }
    _ticketsLista = r.data || [];
    pintarListaTickets();
  };

  // Fotos nomás del ticket que abras
  var _abrirTicket35 = abrirTicket;
  abrirTicket = async function(i){
    var t = _ticketsLista[i];
    if(t && !t.fotos){
      var d = document.getElementById('pantallaTickets');
      if(d) d.innerHTML = '<div style="max-width:520px;margin:0 auto"><p style="font-weight:800">Cargando ticket…</p></div>';
      var r = await supabaseClient.from('tickets_mantenimiento')
        .select('fotos').eq('id', t.id).maybeSingle();
      t.fotos = (r.data && r.data.fotos) || [];
    }
    _abrirTicket35(i);
  };

  // Pitido: se desbloquea con el primer clic, tanda de 3, silencio de 5 min
  var ctxAudio = null, ultimoPitido = 0;
  document.addEventListener('click', function(){
    try{
      if(!ctxAudio) ctxAudio = new (window.AudioContext || window.webkitAudioContext)();
      if(ctxAudio.state === 'suspended') ctxAudio.resume();
    }catch(e){}
  }, true);
  pitarTickets = function(){
    var ahora = Date.now();
    if(ahora - ultimoPitido < 300000) return;
    ultimoPitido = ahora;
    try{
      if(!ctxAudio) ctxAudio = new (window.AudioContext || window.webkitAudioContext)();
      if(ctxAudio.state === 'suspended') ctxAudio.resume();
      [0, 350, 700].forEach(function(espera){
        var o = ctxAudio.createOscillator(), g = ctxAudio.createGain();
        o.connect(g); g.connect(ctxAudio.destination);
        o.frequency.value = 880; g.gain.value = 0.2;
        o.start(ctxAudio.currentTime + espera / 1000);
        o.stop(ctxAudio.currentTime + espera / 1000 + 0.25);
      });
    }catch(e){}
    if(navigator.vibrate) navigator.vibrate([250,120,250,120,250]);
  };
})();
// ===== PARCHE 36: comprimir fotos antes de guardar =====
(function(){
  function comprimirFoto(dataUrl){
    return new Promise(function(resolve){
      if(!dataUrl || dataUrl.indexOf('data:image') !== 0) return resolve(dataUrl);
      var img = new Image();
      img.onload = function(){
        var max = 1280;
        var escala = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * escala);
        c.height = Math.round(img.height * escala);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.7));
      };
      img.onerror = function(){ resolve(dataUrl); };
      img.src = dataUrl;
    });
  }
  var _guardar36 = guardarChecklist;
  guardarChecklist = async function(){
    try{
      if(typeof fotosFinalesArr !== 'undefined' && fotosFinalesArr.length){
        for(var i = 0; i < fotosFinalesArr.length; i++){
          fotosFinalesArr[i] = await comprimirFoto(fotosFinalesArr[i]);
        }
      }
      if(typeof fotoTableroData !== 'undefined' && fotoTableroData){
        fotoTableroData = await comprimirFoto(fotoTableroData);
      }
    }catch(e){}
    return _guardar36.apply(this, arguments);
  };
})();
// ===== PARCHE 37: fuera 60 días + conteo ligero en descargas =====
(function(){
  setInterval(function(){
    document.querySelectorAll('.desc-chip').forEach(function(c){
      if(c.textContent.trim() === '60 días') c.style.display = 'none';
    });
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var n;
    while(n = walker.nextNode()){
      if(n.nodeValue && /60 días/.test(n.nodeValue) && /borr|historial|guard/i.test(n.nodeValue)){
        n.nodeValue = n.nodeValue.replace(/60 días/g, '30 días');
      }
    }
  }, 1000);

  // Conteo sin traerse las fotos
  actualizarConteoDescargas = async function(){
    var c = document.getElementById('descConteo');
    if(!c) return;
    c.textContent = 'Buscando registros…';
    var tablas = { montacargas:'checklist_montacargas', vehiculos:'checklist_camiones', bitacora:'bitacora_rutas' };
    var r = rangoDescargas();
    var unidad = document.getElementById('descUnidad').value;
    var q = supabaseClient.from(tablas[descTipo]).select('id')
      .eq('empresa_correo', empresaActual.correo)
      .gte('fecha', r.desde).lte('fecha', r.hasta);
    if(unidad) q = q.eq(descTipo === 'vehiculos' ? 'num_economico' : 'unidad', unidad);
    var res = await q;
    if(res.error){ c.textContent = 'Error: ' + res.error.message; return; }
    c.textContent = res.data.length
      ? '✅ ' + res.data.length + ' registro(s) en este periodo'
      : 'Sin registros en este periodo';
  };
})();
// ===== PARCHE 38+39 CORREGIDO =====
window.addEventListener('load', function(){
  try{
    if(typeof guardarBorrador === 'function'){
      var _gb = guardarBorrador;
      guardarBorrador = function(){
        if(window._noBorradorHasta && Date.now() < window._noBorradorHasta) return;
        return _gb.apply(this, arguments);
      };
    }
    function limpiarTodo(){
      window._noBorradorHasta = Date.now() + 4000;
      try{ localStorage.removeItem('wms_borrador'); }catch(e){}
      document.querySelectorAll('#itemsChecklist input[type="radio"]').forEach(function(r){ r.checked = false; });
      try{ fotosFinalesArr = []; }catch(e){}
      try{ fotoTableroData = null; fotoTableroTemporal = null; }catch(e){}
      try{ document.getElementById('previewFotos').innerHTML = ''; }catch(e){}
      try{ document.getElementById('comentarioFinal').value = ''; }catch(e){}
      ['dUnidad','vNumEconomico','dHorometro','vKilometraje'].forEach(function(id){
        var el = document.getElementById(id); if(el) el.value = '';
      });
      document.querySelectorAll('canvas').forEach(function(c){
        var ctx = c.getContext('2d'); if(ctx) ctx.clearRect(0,0,c.width,c.height);
      });
      try{ firmaData = null; }catch(e){}
    }
    window.limpiarChecklist = function(){
      if(!confirm('¿Deseas limpiar todo y empezarlo de nuevo?')) return;
      limpiarTodo();
      alert('¡Listo! Ya quedó limpio, puedes empezarlo de nuevo.');
    };
    document.addEventListener('click', function(e){
      if(/cerrar sesi/i.test(e.target.textContent || '')) limpiarTodo();
    }, true);

    setInterval(function(){
      document.querySelectorAll('#pantallaTickets button[onclick^="abrirTicket"]').forEach(function(card){
        if(card.querySelector('.btn-borrar-ticket')) return;
        var m = card.getAttribute('onclick').match(/\d+/); if(!m) return;
        var i = parseInt(m[0], 10);
        var b = document.createElement('span');
        b.className = 'btn-borrar-ticket';
        b.textContent = '🗑 Borrar';
        b.style.cssText = 'float:right;background:#7F1D1D;color:#FCA5A5;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:800';
        b.onclick = async function(ev){
          ev.stopPropagation(); ev.preventDefault();
          var t = (typeof _ticketsLista !== 'undefined') ? _ticketsLista[i] : null;
          if(!t || !confirm('¿Borrar este ticket? Se libera el espacio de sus fotos.')) return;
          var r = await supabaseClient.from('tickets_mantenimiento').delete().eq('id', t.id);
          if(r.error){ alert('No se pudo borrar: ' + r.error.message); return; }
          card.remove();
          try{ contarTickets(false); }catch(e){}
        };
        card.insertBefore(b, card.firstChild);
      });
    }, 800);

    setInterval(function(){
      document.querySelectorAll('.desc-chip').forEach(function(c, idx){
        if(idx === 0){ c.textContent = 'Hoy'; c.style.display = ''; c.onclick = function(){ selPeriodo(c, 0); }; }
        else if(idx === 1){ c.textContent = '7 días'; c.style.display = ''; c.onclick = function(){ selPeriodo(c, 7); }; }
        else c.style.display = 'none';
      });
      var pantalla = document.getElementById('p-descargas');
      if(pantalla && !document.getElementById('btnsDescarga38')){
        var div = document.createElement('div');
        div.id = 'btnsDescarga38';
        div.style.cssText = 'display:flex;gap:10px;margin:16px 0';
        div.innerHTML = '<button style="flex:1;padding:15px;border:none;border-radius:14px;background:#DC2626;color:#fff;font-weight:900;font-size:15px" onclick="descargarHistorial(\'pdf\')">📄 Descargar PDF</button>'
          + '<button style="flex:1;padding:15px;border:none;border-radius:14px;background:#15803D;color:#fff;font-weight:900;font-size:15px" onclick="descargarHistorial(\'excel\')">📊 Descargar Excel</button>';
        pantalla.appendChild(div);
      }
    }, 1000);

    var avisoDado = false;
    setInterval(function(){
      try{
        if(typeof fotosFinalesArr !== 'undefined' && fotosFinalesArr.length > 3){
          fotosFinalesArr.length = 3;
          if(typeof renderFotos === 'function') renderFotos();
          if(!avisoDado){ avisoDado = true; alert('Máximo 3 fotos por checklist, campeón.'); }
        }
      }catch(e){}
    }, 700);

    document.addEventListener('click', function(e){
      var img = e.target.closest ? e.target.closest('img') : null;
      if(!img || !img.src || img.src.indexOf('data:image') !== 0) return;
      if(img.closest('#visorFoto39')) return;
      e.preventDefault(); e.stopPropagation();
      var d = document.createElement('div');
      d.id = 'visorFoto39';
      d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.94);z-index:999999;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px';
      d.innerHTML = '<img src="' + img.src + '" style="max-width:100%;max-height:74vh;border-radius:14px">'
        + '<div style="display:flex;gap:10px;margin-top:18px;width:100%;max-width:420px">'
        + '<a href="' + img.src + '" download="foto-wms.jpg" style="flex:1;text-align:center;padding:15px;border-radius:14px;background:#22C55E;color:#fff;font-weight:900;text-decoration:none;font-family:Arial">⬇ Descargar</a>'
        + '<button id="cerrarVisor39" style="flex:1;padding:15px;border:none;border-radius:14px;background:#334155;color:#fff;font-weight:900;font-size:15px">Cerrar</button>'
        + '</div>';
      document.body.appendChild(d);
      document.getElementById('cerrarVisor39').onclick = function(){ d.remove(); };
      d.onclick = function(ev){ if(ev.target === d) d.remove(); };
    }, true);
  }catch(e){ console.log('Parche 38/39:', e); }
});
// ===== PARCHE 42: limpiar TODO y que no se restaure el borrador =====
(function(){
  var setOriginal = localStorage.setItem.bind(localStorage);
  localStorage.setItem = function(k, v){
    if(window._noBorradorHasta && Date.now() < window._noBorradorHasta && /borrador|draft/i.test(k)) return;
    return setOriginal(k, v);
  };
  function limpiarTodo42(){
    window._noBorradorHasta = Date.now() + 8000;
    Object.keys(localStorage).forEach(function(k){
      if(/borrador|draft/i.test(k)) localStorage.removeItem(k);
    });
    document.querySelectorAll('input, textarea, select').forEach(function(el){
      if(el.type === 'password' || el.type === 'file') return;
      if(el.closest('#pantallaLogin, .login, #login')) return;
      if(el.type === 'radio' || el.type === 'checkbox') el.checked = false;
      else el.value = '';
      el.dispatchEvent(new Event('input', {bubbles:true}));
      el.dispatchEvent(new Event('change', {bubbles:true}));
    });
    try{ fotosFinalesArr = []; }catch(e){}
    try{ fotosCamaraAceptadas = []; }catch(e){}
    try{ fotoTableroData = null; fotoTableroTemporal = null; firmaData = null; }catch(e){}
    ['previewFotos','previewFoto','fotosPreview','historialCamara'].forEach(function(id){
      var el = document.getElementById(id); if(el) el.innerHTML = '';
    });
    document.querySelectorAll('canvas').forEach(function(c){
      var ctx = c.getContext('2d'); if(ctx) ctx.clearRect(0,0,c.width,c.height);
    });
    try{ if(typeof renderFotos === 'function') renderFotos(); }catch(e){}
  }
  window.addEventListener('load', function(){
    window.limpiarChecklist = function(){
      if(!confirm('¿Deseas limpiar todo y empezarlo de nuevo?')) return;
      limpiarTodo42();
      alert('¡Listo! Ya quedó limpio, puedes empezarlo de nuevo.');
    };
  });
  window._limpiarTodo42 = limpiarTodo42;
})();
// ===== PARCHE 43: descargas sin timeout + Excel .xlsx =====
(function(){
  function tablaActual(){
    return {montacargas:'checklist_montacargas',vehiculos:'checklist_camiones',bitacora:'bitacora_rutas'}[descTipo];
  }
  function limpiarValor(v){
    if(typeof v === 'string' && (v.indexOf('data:image') === 0 || v.length > 600)) return 'Foto en la app';
    if(v && typeof v === 'object'){
      var s = JSON.stringify(v);
      if(s.indexOf('data:image') > -1) return 'Foto en la app';
      return s.length > 600 ? s.slice(0,600) : s;
    }
    return v == null ? '' : v;
  }
  window.addEventListener('load', function(){
    window.actualizarConteoDescargas = async function(){
      var c = document.getElementById('descConteo');
      c.textContent = 'Buscando registros…';
      var r = rangoDescargas(), unidad = document.getElementById('descUnidad').value;
      var q = supabaseClient.from(tablaActual()).select('id', {count:'exact', head:true})
        .eq('empresa_correo', empresaActual.correo).gte('fecha', r.desde).lte('fecha', r.hasta);
      if(unidad) q = q.eq(descTipo === 'vehiculos' ? 'num_economico' : 'unidad', unidad);
      var res = await q;
      if(res.error){ c.textContent = 'Error: ' + res.error.message; return; }
      c.textContent = res.count ? ('✅ ' + res.count + ' registro(s) en este periodo') : 'Sin registros en este periodo';
    };

    window.obtenerRegistrosDescarga = async function(){
      var r = rangoDescargas(), unidad = document.getElementById('descUnidad').value;
      var todos = [], desde = 0, lote = 10;
      while(true){
        var q = supabaseClient.from(tablaActual()).select('*')
          .eq('empresa_correo', empresaActual.correo).gte('fecha', r.desde).lte('fecha', r.hasta)
          .order('fecha', {ascending:false}).order('id', {ascending:false})
          .range(desde, desde + lote - 1);
        if(unidad) q = q.eq(descTipo === 'vehiculos' ? 'num_economico' : 'unidad', unidad);
        var res = await q;
        if(res.error){ alert('Error: ' + res.error.message); return todos; }
        todos = todos.concat(res.data || []);
        if(!res.data || res.data.length < lote) break;
        desde += lote;
      }
      return todos;
    };

    var _descargar43 = descargarHistorial;
    window.descargarHistorial = async function(formato){
      if(formato !== 'excel') return _descargar43(formato);
      var datos = await obtenerRegistrosDescarga();
      if(!datos.length){ alert('No hay registros en ese periodo campeón'); return; }
      var r = rangoDescargas(), nombre = 'historial_' + descTipo + '_' + r.desde + '_a_' + r.hasta;
      var cols = Object.keys(datos[0]).filter(function(k){ return k !== 'id' && k !== 'empresa_correo'; });
      var filas = [cols].concat(datos.map(function(d){
        return cols.map(function(k){ return limpiarValor(d[k]); });
      }));
      function bajar(){
        var hoja = XLSX.utils.aoa_to_sheet(filas);
        var libro = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(libro, hoja, 'Historial');
        XLSX.writeFile(libro, nombre + '.xlsx');
      }
      if(typeof XLSX !== 'undefined'){ bajar(); return; }
      var s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
      s.onload = bajar;
      s.onerror = function(){ alert('No se pudo cargar el Excel, revisa tu internet'); };
      document.head.appendChild(s);
    };
  });
})();
// ===== PARCHE 45: BOTE ROJO + LIMPIEZA 7 DIAS =====
var _tablasBuzon={montacargas:['checklist_montacargas'],vehiculos:['checklist_camiones','checklist_vehiculos'],bitacora:['bitacora_ruta','bitacoras_ruta','bitacora']};

async function borrarEnServidor(tipo,id){
  if(!id||typeof supabaseClient==='undefined')return;
  var tablas=_tablasBuzon[tipo]||[];
  for(var k=0;k<tablas.length;k++){
    var r=await supabaseClient.from(tablas[k]).delete().eq('id',id);
    if(!r.error)return true;
  }
  return false;
}

async function eliminarRegistroBuzon(i){
  var esBit=(typeof descTipo!=='undefined'&&descTipo==='bitacora');
  if(!confirm(esBit?'¿Deseas eliminar esta bitácora?':'¿Deseas eliminar este checklist?'))return;
  var r=_datosVerLinea[i];
  await borrarEnServidor(descTipo,r&&r.id);
  _datosVerLinea.splice(i,1);
  pintarListaVerLinea();
}

// Tarjetas con 🗑 rojo a un lado del 🖨
pintarListaVerLinea=function(){
  var old=document.getElementById('pantallaVerLinea');if(old)old.remove();
  var nombres={montacargas:'👁 Ver Checklist de Montacargas',vehiculos:'👁 Ver Checklist de Vehículos',bitacora:'👁 Ver Bitácoras'};
  var d=document.createElement('div');d.id='pantallaVerLinea';
  d.style.cssText='position:fixed;inset:0;background:#fff;color:#0A1E3C;z-index:9999;overflow-y:auto;padding:20px 16px 40px';
  var lista=_datosVerLinea.length?_datosVerLinea.map(function(r,i){
    var malos=(r.respuestas||[]).filter(function(x){return x.estado==='Malo';}).length;
    return '<div onclick="abrirRegistroLinea('+i+')" style="display:flex;justify-content:space-between;align-items:center;background:#F1F5F9;border:1px solid #E2E8F0;border-radius:16px;padding:16px;margin-bottom:10px;cursor:pointer"><div><b>'+(r.tipo||'')+' · Unidad '+(r.unidad||'')+'</b><br><span style="opacity:.8">'+(r.fecha||'')+' '+(r.hora||'')+' · '+(r.operador||'')+'</span>'+(malos?'<br><span style="color:#DC2626;font-weight:800">❌ '+malos+' malo(s)</span>':'')+'</div><div style="display:flex;gap:8px"><button onclick="event.stopPropagation();eliminarRegistroBuzon('+i+')" style="background:#DC2626;border:none;border-radius:12px;padding:12px 14px;font-size:20px">🗑</button><button onclick="event.stopPropagation();imprimirRegistro('+i+')" style="background:#0A1E3C;border:none;border-radius:12px;padding:12px 14px;font-size:20px">🖨</button></div></div>';
  }).join(''):'<div style="background:#F1F5F9;border-radius:16px;padding:18px">Sin registros en ese rango.</div>';
  d.innerHTML='<div style="max-width:520px;margin:0 auto"><button onclick="document.getElementById(\'pantallaVerLinea\').remove()" style="background:none;border:none;font-size:16px;font-weight:800">← Volver</button><h2 style="margin:12px 0 16px">'+nombres[descTipo]+'</h2>'+lista+'</div>';
  document.body.appendChild(d);
};

// Limpieza automática: lo de más de 7 días se va del servidor
async function limpieza7Dias(){
  if(typeof supabaseClient==='undefined'||typeof empresaActual==='undefined'||!empresaActual)return;
  var corte=new Date(Date.now()-7*24*60*60*1000).toISOString();
  var tipos=Object.keys(_tablasBuzon);
  for(var t=0;t<tipos.length;t++){
    var tablas=_tablasBuzon[tipos[t]];
    for(var k=0;k<tablas.length;k++){
      await supabaseClient.from(tablas[k]).delete().eq('empresa_correo',empresaActual.correo).lt('created_at',corte);
    }
  }
}
setTimeout(limpieza7Dias,4000);
// ===== PARCHE 46: BOTE ROJO EN TICKETS =====
_tablasBuzon.tickets=['tickets_mantenimiento','tickets'];

async function eliminarTicketBuzon(i){
  if(!confirm('¿Deseas eliminar este ticket?'))return;
  var t=_ticketsLista[i];
  await borrarEnServidor('tickets',t&&t.id);
  _ticketsLista.splice(i,1);
  pintarListaTickets();
}

pintarListaTickets=function(){
  var old=document.getElementById('pantallaTickets');if(old)old.remove();
  var d=document.createElement('div');d.id='pantallaTickets';
  d.style.cssText='position:fixed;inset:0;background:#0A1E3C;color:#fff;z-index:9999;overflow-y:auto;padding:20px 16px 40px';
  var lista=_ticketsLista.length?_ticketsLista.map(function(t,i){
    return '<div onclick="abrirTicket('+i+')" style="display:flex;justify-content:space-between;align-items:center;background:#132A4D;border:1px solid #1E3A5F;border-radius:16px;padding:16px;margin-bottom:10px;cursor:pointer"><div><b>'+(t.tipo||'')+' · Unidad '+(t.unidad||'')+'</b> <span style="background:'+colorEstadoTicket(t.estado)+';border-radius:999px;padding:2px 10px;font-size:12px;font-weight:800">'+t.estado+'</span><br><span style="opacity:.85">'+(t.fecha||'')+' · '+(t.operador||'')+'</span><br><span style="color:#FCA5A5;font-weight:800">❌ '+(t.fallas||[]).length+' falla(s)</span></div><div style="display:flex;gap:8px"><button onclick="event.stopPropagation();eliminarTicketBuzon('+i+')" style="background:#DC2626;border:none;border-radius:12px;padding:12px 14px;font-size:20px">🗑</button><button onclick="event.stopPropagation();imprimirTicket('+i+')" style="background:#fff;border:none;border-radius:12px;padding:12px 14px;font-size:20px">🖨</button></div></div>';
  }).join(''):'<div style="background:#132A4D;border-radius:16px;padding:18px">✅ Sin tickets.</div>';
  d.innerHTML='<div style="max-width:520px;margin:0 auto"><button onclick="document.getElementById(\'pantallaTickets\').remove()" style="background:none;border:none;color:#fff;font-size:16px;font-weight:800">← Volver</button><h2 style="margin:12px 0 16px">🔔 Tickets de Mantenimiento</h2>'+lista+'</div>';
  document.body.appendChild(d);
};
// ===== PARCHE 47: ICONOS CHICOS + SELECCIONAR Y BORRAR =====
var _modoSelT=false,_selT={},_modoSelR=false,_selR={};
function btnChico(bg,fn,icono){return '<button onclick="event.stopPropagation();'+fn+'" style="background:'+bg+';border:none;border-radius:10px;padding:9px 10px;font-size:16px;flex-shrink:0">'+icono+'</button>';}
function barraSel(modo,total,fnModo,fnTodos,fnBorrar){
  if(!modo)return '<button onclick="'+fnModo+'" style="background:#F59E0B;border:none;border-radius:10px;padding:9px 12px;font-weight:900;font-size:13px;margin-bottom:12px">☑ Seleccionar</button>';
  return '<div style="display:flex;gap:8px;margin-bottom:12px"><button onclick="'+fnTodos+'" style="background:#fff;border:none;border-radius:10px;padding:9px 12px;font-weight:900;font-size:13px">Seleccionar todos</button><button onclick="'+fnBorrar+'" style="background:#DC2626;color:#fff;border:none;border-radius:10px;padding:9px 12px;font-weight:900;font-size:13px">🗑 Eliminar ('+total+')</button><button onclick="'+fnModo+'" style="background:none;border:none;font-weight:900;font-size:13px;color:inherit">Cancelar</button></div>';
}

// --- TICKETS ---
pintarListaTickets=function(){
  var old=document.getElementById('pantallaTickets');if(old)old.remove();
  var d=document.createElement('div');d.id='pantallaTickets';
  d.style.cssText='position:fixed;inset:0;background:#0A1E3C;color:#fff;z-index:9999;overflow-y:auto;padding:20px 16px 40px';
  var nSel=Object.keys(_selT).length;
  var lista=_ticketsLista.length?_ticketsLista.map(function(t,i){
    var check=_modoSelT?'<input type="checkbox" '+(_selT[i]?'checked':'')+' onclick="event.stopPropagation();_selT['+i+']?delete _selT['+i+']:_selT['+i+']=1;pintarListaTickets()" style="width:22px;height:22px;flex-shrink:0">':'';
    return '<div onclick="abrirTicket('+i+')" style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:#132A4D;border:1px solid #1E3A5F;border-radius:16px;padding:14px;margin-bottom:10px;cursor:pointer">'+check+'<div style="min-width:0;flex:1"><b>'+(t.tipo||'')+' · Unidad '+(t.unidad||'')+'</b> <span style="background:'+colorEstadoTicket(t.estado)+';border-radius:999px;padding:2px 8px;font-size:11px;font-weight:800;white-space:nowrap">'+t.estado+'</span><br><span style="opacity:.85">'+(t.fecha||'')+' · '+(t.operador||'')+'</span><br><span style="color:#FCA5A5;font-weight:800">❌ '+(t.fallas||[]).length+' falla(s)</span></div><div style="display:flex;gap:6px">'+btnChico('#DC2626','eliminarTicketBuzon('+i+')','🗑')+btnChico('#fff','imprimirTicket('+i+')','🖨')+'</div></div>';
  }).join(''):'<div style="background:#132A4D;border-radius:16px;padding:18px">✅ Sin tickets.</div>';
  d.innerHTML='<div style="max-width:520px;margin:0 auto"><button onclick="document.getElementById(\'pantallaTickets\').remove()" style="background:none;border:none;color:#fff;font-size:16px;font-weight:800">← Volver</button><h2 style="margin:12px 0 12px">🔔 Tickets de Mantenimiento</h2>'+barraSel(_modoSelT,nSel,'_modoSelT=!_modoSelT;_selT={};pintarListaTickets()','_ticketsLista.forEach(function(_,i){_selT[i]=1});pintarListaTickets()','borrarSelTickets()')+lista+'</div>';
  document.body.appendChild(d);
};
async function borrarSelTickets(){
  var idx=Object.keys(_selT).map(Number);
  if(!idx.length)return;
  if(!confirm('¿Deseas eliminar '+idx.length+' ticket(s)?'))return;
  for(var k=0;k<idx.length;k++)await borrarEnServidor('tickets',_ticketsLista[idx[k]]&&_ticketsLista[idx[k]].id);
  _ticketsLista=_ticketsLista.filter(function(_,i){return !_selT[i];});
  _selT={};_modoSelT=false;pintarListaTickets();
}

// --- CHECKLIST / BITACORA ---
pintarListaVerLinea=function(){
  var old=document.getElementById('pantallaVerLinea');if(old)old.remove();
  var nombres={montacargas:'👁 Ver Checklist de Montacargas',vehiculos:'👁 Ver Checklist de Vehículos',bitacora:'👁 Ver Bitácoras'};
  var d=document.createElement('div');d.id='pantallaVerLinea';
  d.style.cssText='position:fixed;inset:0;background:#fff;color:#0A1E3C;z-index:9999;overflow-y:auto;padding:20px 16px 40px';
  var nSel=Object.keys(_selR).length;
  var lista=_datosVerLinea.length?_datosVerLinea.map(function(r,i){
    var malos=(r.respuestas||[]).filter(function(x){return x.estado==='Malo';}).length;
    var check=_modoSelR?'<input type="checkbox" '+(_selR[i]?'checked':'')+' onclick="event.stopPropagation();_selR['+i+']?delete _selR['+i+']:_selR['+i+']=1;pintarListaVerLinea()" style="width:22px;height:22px;flex-shrink:0">':'';
    return '<div onclick="abrirRegistroLinea('+i+')" style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:#F1F5F9;border:1px solid #E2E8F0;border-radius:16px;padding:14px;margin-bottom:10px;cursor:pointer">'+check+'<div style="min-width:0;flex:1"><b>'+(r.tipo||'')+' · Unidad '+(r.unidad||'')+'</b><br><span style="opacity:.8">'+(r.fecha||'')+' '+(r.hora||'')+' · '+(r.operador||'')+'</span>'+(malos?'<br><span style="color:#DC2626;font-weight:800">❌ '+malos+' malo(s)</span>':'')+'</div><div style="display:flex;gap:6px">'+btnChico('#DC2626','eliminarRegistroBuzon('+i+')','🗑')+btnChico('#0A1E3C','imprimirRegistro('+i+')','🖨')+'</div></div>';
  }).join(''):'<div style="background:#F1F5F9;border-radius:16px;padding:18px">Sin registros en ese rango.</div>';
  d.innerHTML='<div style="max-width:520px;margin:0 auto"><button onclick="document.getElementById(\'pantallaVerLinea\').remove()" style="background:none;border:none;font-size:16px;font-weight:800">← Volver</button><h2 style="margin:12px 0 12px">'+nombres[descTipo]+'</h2>'+barraSel(_modoSelR,nSel,'_modoSelR=!_modoSelR;_selR={};pintarListaVerLinea()','_datosVerLinea.forEach(function(_,i){_selR[i]=1});pintarListaVerLinea()','borrarSelRegistros()')+lista+'</div>';
  document.body.appendChild(d);
};
async function borrarSelRegistros(){
  var idx=Object.keys(_selR).map(Number);
  if(!idx.length)return;
  var esBit=(typeof descTipo!=='undefined'&&descTipo==='bitacora');
  if(!confirm('¿Deseas eliminar '+idx.length+(esBit?' bitácora(s)?':' checklist(s)?')))return;
  for(var k=0;k<idx.length;k++)await borrarEnServidor(descTipo,_datosVerLinea[idx[k]]&&_datosVerLinea[idx[k]].id);
  _datosVerLinea=_datosVerLinea.filter(function(_,i){return !_selR[i];});
  _selR={};_modoSelR=false;pintarListaVerLinea();
}
// ===== PARCHE 48: LISTA LIGERA SIN FOTOS (BUZON) =====
_tablasBuzon={montacargas:['checklist_montacargas'],vehiculos:['checklist_camiones'],bitacora:['bitacora_rutas'],tickets:['tickets_mantenimiento','tickets']};
var _tablaDe={montacargas:'checklist_montacargas',vehiculos:'checklist_camiones',bitacora:'bitacora_rutas'};
var _colsLigeras={
  montacargas:'id,created_at,empresa_correo,fecha,operador,turno,unidad,tipo_unidad,horometro,combustible,bateria,items,comentario,hora',
  vehiculos:'id,created_at,empresa_correo,fecha,operador,turno,num_economico,kilometraje,tipo_vehiculo,tipo_combustible,nivel_combustible,items,comentario,hora',
  bitacora:'id,created_at,empresa_correo,fecha,operador,unidad,items,comentario,hora'
};

verHistorialEnLinea=async function(){
  var r=rangoDescargas(),unidad=document.getElementById('descUnidad').value;
  var q=supabaseClient.from(_tablaDe[descTipo]).select(_colsLigeras[descTipo])
    .eq('empresa_correo',empresaActual.correo).gte('fecha',r.desde).lte('fecha',r.hasta)
    .order('fecha',{ascending:false}).order('created_at',{ascending:false});
  if(unidad)q=q.eq(descTipo==='vehiculos'?'num_economico':'unidad',unidad);
  var res=await q;
  if(res.error){ // si una columna no existe en bitacora, cae a lo seguro
    var q2=supabaseClient.from(_tablaDe[descTipo]).select('id,created_at,empresa_correo,fecha,operador')
      .eq('empresa_correo',empresaActual.correo).gte('fecha',r.desde).lte('fecha',r.hasta)
      .order('fecha',{ascending:false});
    res=await q2;
    if(res.error){alert('Error: '+res.error.message);return;}
  }
  _datosVerLinea=(res.data||[]).map(function(x){
    x.unidad=x.unidad||x.num_economico||'';
    x.tipo=x.tipo_unidad||x.tipo_vehiculo||'';
    x.respuestas=x.items||[];
    x._ligero=true;
    return x;
  });
  if(!_datosVerLinea.length){alert('No hay registros en ese periodo campeón');return;}
  pintarListaVerLinea();
};

// Al abrir o imprimir uno, baja SOLO ese completo con fotos
async function completarRegistro(i){
  var r=_datosVerLinea[i];
  if(!r||!r._ligero)return r;
  var res=await supabaseClient.from(_tablaDe[descTipo]).select('*').eq('id',r.id).single();
  if(res.error){alert('Error: '+res.error.message);return r;}
  var full=res.data;
  full.unidad=full.unidad||full.num_economico||'';
  full.tipo=full.tipo_unidad||full.tipo_vehiculo||'';
  full.respuestas=full.items||[];
  _datosVerLinea[i]=full;
  return full;
}
var _abrirAnt48=abrirRegistroLinea;
abrirRegistroLinea=async function(i){await completarRegistro(i);_abrirAnt48(i);};
imprimirRegistro=async function(i){await completarRegistro(i);imprimirHTML('Checklist',htmlRegistroBonito(_datosVerLinea[i]));};
// ===== PARCHE 49: MOTOR BUZON TEMPORAL =====
(function(){
  var TABLAS={montacargas:'checklist_montacargas',vehiculos:'checklist_camiones',bitacora:'bitacora_rutas'};
  var sincronizando=false;

  function abrirDB(){
    return new Promise(function(ok,mal){
      var p=indexedDB.open('wms_buzon',1);
      p.onupgradeneeded=function(){p.result.createObjectStore('registros',{keyPath:'key'});};
      p.onsuccess=function(){ok(p.result);};
      p.onerror=function(){mal(p.error);};
    });
  }
  function tx(modo,fn){
    return abrirDB().then(function(db){
      return new Promise(function(ok,mal){
        var t=db.transaction('registros',modo),st=t.objectStore('registros');
        var req=fn(st);
        t.oncomplete=function(){ok(req?req.result:undefined);};
        t.onerror=function(){mal(t.error);};
      });
    });
  }
  function guardarLocal(tipo,r){
    return tx('readwrite',function(st){
      st.put({key:tipo+'_'+r.id,tipo:tipo,empresa:r.empresa_correo,fecha:r.fecha||'',
        unidad:String(r.unidad||r.num_economico||''),guardado:Date.now(),datos:r});
    });
  }
  function todosLocal(){
    return tx('readonly',function(st){return st.getAll();}).then(function(x){return x||[];});
  }
  function borrarLocal(tipo,id){
    return tx('readwrite',function(st){st.delete(tipo+'_'+id);});
  }
  async function limpiarLocalViejo(){
    var corte=Date.now()-7*24*60*60*1000,lista=await todosLocal();
    for(var i=0;i<lista.length;i++)
      if(lista[i].guardado<corte)await borrarLocal(lista[i].tipo,lista[i].datos.id);
  }

  async function sincronizarTipo(tipo){
    var lote=(tipo==='vehiculos'?2:5);
    while(true){
      var res=await supabaseClient.from(TABLAS[tipo]).select('*')
        .eq('empresa_correo',empresaActual.correo)
        .order('created_at',{ascending:true}).limit(lote);
      if(res.error||!res.data||!res.data.length)break;
      for(var i=0;i<res.data.length;i++){
        await guardarLocal(tipo,res.data[i]); // primero al telefono
        await supabaseClient.from(TABLAS[tipo]).delete().eq('id',res.data[i].id); // luego fuera del servidor
      }
      if(res.data.length<lote)break;
    }
  }
  async function sincronizarBuzon(){
    if(sincronizando)return;
    if(typeof empresaActual==='undefined'||!empresaActual||!window.sesionActiva)return;
    if(typeof operadorActual!=='undefined'&&operadorActual)return; // operador NO baja nada
    if(typeof supabaseClient==='undefined'||!supabaseClient)return;
    sincronizando=true;
    try{
      await limpiarLocalViejo();
      await sincronizarTipo('montacargas');
      await sincronizarTipo('vehiculos');
      await sincronizarTipo('bitacora');
    }catch(e){console.log('Buzon:',e);}
    sincronizando=false;
  }
  window.sincronizarBuzon=sincronizarBuzon;
  setInterval(sincronizarBuzon,60000);
  setTimeout(sincronizarBuzon,5000);

  async function registrosLocales(){
    await sincronizarBuzon();
    var r=rangoDescargas(),unidad=document.getElementById('descUnidad').value;
    var lista=await todosLocal();
    return lista.filter(function(x){
      return x.tipo===descTipo&&x.empresa===empresaActual.correo
        &&x.fecha>=r.desde&&x.fecha<=r.hasta
        &&(!unidad||x.unidad===String(unidad));
    }).sort(function(a,b){return b.fecha<a.fecha?-1:1;})
      .map(function(x){
        var d=x.datos;
        d.unidad=d.unidad||d.num_economico||'';
        d.tipo=d.tipo_unidad||d.tipo_vehiculo||'';
        d.respuestas=d.items||[];
        d._ligero=false;
        return d;
      });
  }

  // Se registra despues del parche 43, por eso va en load
  window.addEventListener('load',function(){
    window.obtenerRegistrosDescarga=registrosLocales;
    window.actualizarConteoDescargas=async function(){
      var c=document.getElementById('descConteo');
      c.textContent='Sincronizando…';
      var datos=await registrosLocales();
      c.textContent=datos.length?('✅ '+datos.length+' registro(s) en este periodo'):'Sin registros en este periodo';
    };
    window.verHistorialEnLinea=async function(){
      _datosVerLinea=await registrosLocales();
      if(!_datosVerLinea.length){alert('No hay registros en ese periodo campeón');return;}
      pintarListaVerLinea();
    };
  });

  // El bote rojo tambien borra de la memoria local
  var _borrarAnt49=borrarEnServidor;
  borrarEnServidor=async function(tipo,id){
    if(TABLAS[tipo])await borrarLocal(tipo,id);
    return _borrarAnt49(tipo,id);
  };
})();
// ===== PARCHE 50: LIGA DE RESTABLECER DIRECTA =====
(function(){
  var token=new URLSearchParams(location.search).get('reset');
  if(!token)return;
  function mostrar(){
    var viejo=document.getElementById('p30-reset');if(viejo)viejo.remove();
    if(document.getElementById('p50-reset'))return;
    var d=document.createElement('div');d.id='p50-reset';
    d.style.cssText='position:fixed;inset:0;z-index:9999999;background:#0A1E3C;color:#fff;padding:28px 22px;overflow:auto;font-family:Arial,sans-serif';
    function campo(id,label){
      return '<label style="font-weight:bold">'+label+'</label>'
        +'<div style="position:relative;margin:8px 0 14px">'
        +'<input id="'+id+'" type="password" style="width:100%;box-sizing:border-box;padding:15px 52px 15px 15px;border-radius:12px;border:3px solid transparent;font-size:16px">'
        +'<button type="button" onclick="var i=document.getElementById(\''+id+'\');i.type=i.type===\'password\'?\'text\':\'password\';this.textContent=i.type===\'password\'?\'👁\':\'🙈\'" style="position:absolute;right:6px;top:50%;transform:translateY(-50%);background:none;border:none;font-size:22px;padding:8px">👁</button>'
        +'</div>';
    }
    d.innerHTML='<h2 style="text-align:center;margin:30px 0 8px">Nueva contraseña</h2>'
      +'<p style="text-align:center;opacity:.85;margin:0 0 22px">Crea tu contraseña nueva para tucuenta</p>'
      +campo('p50-pass1','Ingresa tu contraseña')
      +'<div id="p50-reqs" style="margin:0 0 16px;font-size:15px;line-height:1.9">'
      +'<div id="req-largo">⬜ Mínimo 8 caracteres</div>'
      +'<div id="req-mayus">⬜ Una mayúscula</div>'
      +'<div id="req-minus">⬜ Una minúscula</div>'
      +'<div id="req-simbolo">⬜ Un símbolo: @$#%&</div>'
      +'</div>'
      +campo('p50-pass2','Confirma tu contraseña')
      +'<div id="req-coinciden" style="margin:0 0 14px;font-size:15px">⬜ Las contraseñas coinciden</div>'
      +'<p id="p50-msg" style="min-height:22px;color:#FBBF24;font-weight:bold"></p>'
      +'<button id="p50-btn" style="width:100%;padding:16px;border:0;border-radius:14px;background:#22C55E;color:#fff;font-size:17px;font-weight:bold">RESTABLECER CONTRASEÑA</button>';
    document.body.appendChild(d);

    var i1=document.getElementById('p50-pass1'),i2=document.getElementById('p50-pass2');
    function pintar(id,ok,texto){
      var el=document.getElementById(id);
      el.textContent=(ok?'✅ ':'⬜ ')+texto;
      el.style.color=ok?'#4ADE80':'#fff';
      el.style.fontWeight=ok?'bold':'normal';
      return ok;
    }
    function validar(){
      var p1=i1.value,p2=i2.value;
      var ok=true;
      ok=pintar('req-largo',p1.length>=8,'Mínimo 8 caracteres')&&ok;
      ok=pintar('req-mayus',/[A-Z]/.test(p1),'Una mayúscula')&&ok;
      ok=pintar('req-minus',/[a-z]/.test(p1),'Una minúscula')&&ok;
      ok=pintar('req-simbolo',/[@$#%&]/.test(p1),'Un símbolo: @$#%&')&&ok;
      var coinciden=p1.length>0&&p1===p2;
      pintar('req-coinciden',coinciden,'Las contraseñas coinciden');
      i1.style.borderColor=ok?'#22C55E':'transparent';
      i2.style.borderColor=coinciden?'#22C55E':(p2.length?'#DC2626':'transparent');
      return ok&&coinciden;
    }
    i1.addEventListener('input',validar);
    i2.addEventListener('input',validar);

    document.getElementById('p50-btn').onclick=async function(){
      var msg=document.getElementById('p50-msg');
      if(!validar()){msg.textContent='Revisa los requisitos de arriba, te falta alguno.';return;}
      msg.style.color='#fff';msg.textContent='Actualizando...';
      var chk=await supabaseClient.from('empresas').select('correo,reset_expira').eq('reset_token',token).maybeSingle();
      if(!chk.data){msg.textContent='Esta liga ya no sirve. Pide otra en Recuperarla.';return;}
      if(new Date(chk.data.reset_expira)<new Date()){msg.textContent='Esta liga venció. Pide otra en Recuperarla.';return;}
      var salt=generarSalt(),hash=await hashConSalt(i1.value,salt);
      var res=await supabaseClient.from('empresas')
        .update({pass:hash,pass_salt:salt,reset_token:null,reset_expira:null})
        .eq('reset_token',token).select();
      if(res.error||!res.data||!res.data.length){msg.textContent='No se pudo actualizar, intenta otra vez.';return;}
      try{history.replaceState({},'',location.pathname);}catch(e){}
      d.remove();
      alert('Contraseña actualizada ✅');
      show('p2-admin');
    };
  }
  setTimeout(mostrar,900);
})();
// ===== PARCHE 52: RESTABLECER IGUAL AL REGISTRO =====
(function(){
  var intentos=0;
  var t=setInterval(function(){
    intentos++;
    var d=document.getElementById('p50-reset');
    if(!d){ if(intentos>40)clearInterval(t); return; }
    clearInterval(t);
    if(document.getElementById('p52-ver'))return;

    d.style.cssText='position:fixed;inset:0;z-index:9999999;background:#0A1E3C;color:#fff;padding:28px 22px;overflow:auto;font-family:Arial,sans-serif';

    var i1=document.getElementById('p50-pass1');
    var i2=document.getElementById('p50-pass2');

    // Etiquetas igual al registro
    var labels=d.querySelectorAll('label');
    if(labels[0])labels[0].textContent='Contraseña';
    if(labels[1])labels[1].textContent='Confirma tu contraseña';
    labels.forEach(function(l){l.style.cssText='font-weight:bold;font-size:16px;display:block;margin-top:6px'});

    // Cuadros azul claro, letra blanca, sin ojito
    [i1,i2].forEach(function(i){
      if(!i)return;
      i.style.cssText='width:100%;box-sizing:border-box;padding:16px;border-radius:14px;border:2px solid #1E3A5F;font-size:17px;background:#122E52;color:#fff;outline:none';
      var ojo=i.parentElement.querySelector('button');
      if(ojo)ojo.remove();
    });

    // Requisitos sin cuadritos, gris a verde
    var reqs=document.getElementById('p50-reqs');
    if(reqs)reqs.style.cssText='margin:2px 0 18px;font-size:15px;line-height:1.75';
    var coinciden=document.getElementById('req-coinciden');
    if(coinciden)coinciden.style.display='none';

    // Casilla Ver contraseña, igual al registro
    var ver=document.createElement('label');
    ver.id='p52-ver';
    ver.style.cssText='display:flex;align-items:center;gap:12px;font-weight:bold;font-size:16px;margin:4px 0 20px;cursor:pointer';
    ver.innerHTML='<input type="checkbox" id="p52-check" style="width:26px;height:26px;accent-color:#22C55E"> Ver contraseña';
    var msg=document.getElementById('p50-msg');
    d.insertBefore(ver,msg);
    document.getElementById('p52-check').onchange=function(){
      var tipo=this.checked?'text':'password';
      i1.type=tipo;i2.type=tipo;
    };

    var TEXTOS={'req-largo':'8 caracteres','req-mayus':'1 Mayúscula','req-minus':'1 Minúscula','req-simbolo':'1 Caracter especial @$#%&'};
    function repintar(){
      var p1=i1.value,p2=i2.value;
      var checks={
        'req-largo':p1.length>=8,
        'req-mayus':/[A-Z]/.test(p1),
        'req-minus':/[a-z]/.test(p1),
        'req-simbolo':/[@$#%&]/.test(p1)
      };
      var todoOk=true;
      for(var id in checks){
        var el=document.getElementById(id);
        if(el){
          el.textContent=TEXTOS[id];
          el.style.color=checks[id]?'#22C55E':'#94A3B8';
          el.style.fontWeight=checks[id]?'bold':'normal';
        }
        if(!checks[id])todoOk=false;
      }
      i1.style.borderColor=!p1.length?'#1E3A5F':(todoOk?'#22C55E':'#DC2626');
      i2.style.borderColor=!p2.length?'#1E3A5F':(p1===p2?'#22C55E':'#DC2626');
    }
    // Corre después del validar del parche 50 y lo deja como el registro
    i1.addEventListener('input',function(){setTimeout(repintar,0)});
    i2.addEventListener('input',function(){setTimeout(repintar,0)});
    repintar();
  },200);
})();
// ===== PARCHE 55: VENTANA DE REGRESO A LA APP =====
(function(){
  var alertOriginal=window.alert;
  window.alert=function(msg){
    if(msg&&String(msg).indexOf('Contraseña actualizada')!==-1){
      var d=document.createElement('div');
      d.style.cssText='position:fixed;inset:0;z-index:99999999;background:#0A1E3C;color:#fff;padding:40px 28px;text-align:center;font-family:Arial,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center';
      d.innerHTML='<div style="font-size:72px">✅</div>'
        +'<h2 style="margin:18px 0 12px;font-size:28px">¡Contraseña actualizada!</h2>'
        +'<p style="font-size:20px;line-height:1.6;opacity:.95;max-width:340px;font-weight:bold">Cierra esta ventana y entra directo en la app</p>'
        +'<p style="font-size:15px;line-height:1.6;opacity:.7;max-width:340px;margin-top:14px">Inicia sesión con tu contraseña nueva.</p>';
      document.body.appendChild(d);
      return;
    }
    return alertOriginal(msg);
  };
})();
// ===== PARCHE 57: PRECIO DINÁMICO SEGÚN PLAN =====
(function(){
  var VALIDOS=['basico_5','crecimiento_10','empresa_20','flotilla_40','empresarial_ilimitado'];

  // 1) Si viene el plan en la liga (?plan=empresa_20), guardarlo
  var planLiga=new URLSearchParams(location.search).get('plan');
  if(planLiga&&VALIDOS.indexOf(planLiga)!==-1){
    try{localStorage.setItem('plan_elegido',planLiga);}catch(e){}
  }

  // 2) En Felicidades, poner el precio del plan real de la cuenta
  setInterval(function(){
    var p=document.getElementById('p-felicidades');
    if(!p||p.classList.contains('hidden'))return;
    if(typeof empresaActual!=='undefined'&&empresaActual&&empresaActual.plan){
      try{localStorage.setItem('plan_elegido',empresaActual.plan);}catch(e){}
    }
    var precio=(typeof precioPlan==='function')?precioPlan():null;
    if(!precio)return;
    var walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);
    var nodo;
    while(nodo=walker.nextNode()){
      if(/\$\d+/.test(nodo.nodeValue)){
        nodo.nodeValue=nodo.nodeValue.replace(/\$\d+/g,'$'+precio);
      }
    }
  },500);
})();
// ===== PARCHE 56: FELICIDADES POR LIGA DE CORREO =====
(function(){
  setInterval(function(){
    var p=document.getElementById('p-felicidades');
    if(!p||p.classList.contains('hidden'))return;
    if(p.dataset.ligaCorreo)return;
    var btn=p.querySelector('button');
    if(!btn)return;
    p.dataset.ligaCorreo='1';
    btn.textContent='Entrar a la app';
btn.onclick=function(){location.href='index.html';};
  },500);
})();
// ===== PARCHE: LIMPIAR EQUIPOS AL CAMBIAR DE EMPRESA =====
(function(){
  var ultimoCorreo = null;
  setInterval(function(){
    var correo = (typeof empresaActual!=='undefined' && empresaActual && empresaActual.correo)
      || (typeof operadorActual!=='undefined' && operadorActual && operadorActual.empresa_correo)
      || null;
    if(!correo || correo === ultimoCorreo) return;
    ultimoCorreo = correo;
    window.listaMontacargas = [];
    window.listaVehiculos = [];
    try{
      localStorage.setItem('wms_montacargas','[]');
      localStorage.setItem('wms_vehiculos','[]');
      actualizarContadoresEquipos();
      renderListaMontacargas();
      renderListaVehiculos();
    }catch(e){}
    try{ cargarMontacargasNube(correo); }catch(e){}
    try{ cargarVehiculosNube(correo); }catch(e){}
  }, 800);
})();
// ===== PARCHE: PLANES NUEVOS 5/10/15/25 =====
(function(){
  var limites = {basico_5:5, crecimiento_10:10, empresa_15:15, flotilla_25:25,
                 basico_5:5, crecimiento_10:10, empresa_20:20, flotilla_40:40,
                 empresarial_ilimitado:Infinity};
  var nombres = {basico_5:'⭐ PLAN BÁSICO · 5', crecimiento_10:'⭐ PLAN CRECIMIENTO · 10',
                 empresa_15:'⭐ PLAN EMPRESA · 20', flotilla_25:'⭐ PLAN FLOTILLA · 40',
                 basico_5:'⭐ PLAN BÁSICO · 5', crecimiento_10:'⭐ PLAN CRECIMIENTO · 10',
                 empresa_20:'⭐ PLAN EMPRESA · 20', flotilla_40:'⭐ PLAN FLOTILLA · 40',
                 empresarial_ilimitado:'⭐ PLAN EMPRESARIAL · ILIMITADO'};
  function planActual(){
    return (typeof empresaActual!=='undefined' && empresaActual && empresaActual.plan)
      || localStorage.getItem('plan_elegido') || 'basico_5';
  }
  window.limiteEquipos = function(){ return limites[planActual()] || 5; };
  setInterval(function(){
    var b = document.getElementById('badgePlan');
    if(b && nombres[planActual()]) b.textContent = nombres[planActual()];
  }, 800);
})();
async function entrarConGoogle(){
  if(!supabaseClient){alert('Sin internet');return}
  var res=await supabaseClient.auth.signInWithOAuth({provider:'google',options:{redirectTo:window.location.origin+window.location.pathname}});
  if(res.error)alert('No se pudo con Google: '+res.error.message);
}
async function revisarSesionGoogle(){
  return;
  if(!supabaseClient)return;
  var s=await supabaseClient.auth.getSession();
  var user=s.data&&s.data.session?s.data.session.user:null;
  if(!user)return;
  var correo=(user.email||'').toLowerCase();
  var nombre=(user.user_metadata&&(user.user_metadata.full_name||user.user_metadata.name))||'';
  var res=await supabaseClient.from('empresas').select('*').eq('correo',correo).maybeSingle();
  if(res.data&&res.data.estado!=='pendiente'){
    var fin=new Date(res.data.fin_prueba);
    if(res.data.estado==='bloqueado'||(res.data.estado==='prueba'&&fin<new Date())){empresaActual=res.data;show('p-suscripcion');return}
    empresaActual=res.data;window.sesionActiva=true;
    ponerNombreAdmin(res.data.nombre_admin||nombre,res.data.nombre_empresa);
    mostrarPrueba();aplicarLogo();await cargarUsuarios();show('p-admin-menu');
    return;
  }
  try{localStorage.setItem('wms_google_pendiente',JSON.stringify({correo:correo,nombre:nombre}))}catch(e){}
  show('p2-admin-registro');
  document.getElementById('regCorreo').value=correo;
  document.getElementById('regNombre').value=nombre;
  document.getElementById('pass1').required=false;
document.getElementById('pass2').required=false;
  alert('Hola '+nombre+', ya casi. Elige tu plan y completa empresa y celular pa activar tus 7 días gratis.');
}
var intentosGoogle=0;
var relojGoogle=setInterval(function(){intentosGoogle++;revisarSesionGoogle();if(intentosGoogle>=6)clearInterval(relojGoogle)},1000);
if(supabaseClient)supabaseClient.auth.onAuthStateChange(function(ev,sesion){if(sesion)revisarSesionGoogle()});
/* PARCHE GOOGLE */
var parcheGoogleHecho=false;
async function parcheGoogle(){
  if(parcheGoogleHecho||!supabaseClient)return;
  var hash=sessionStorage.getItem('wms_hash_google')||window.location.hash||'';
  if(hash.indexOf('access_token=')===-1)return;
  parcheGoogleHecho=true;
  var params=new URLSearchParams(hash.substring(1));
  var at=params.get('access_token'), rt=params.get('refresh_token');
  if(!at)return;
  var s=await supabaseClient.auth.setSession({access_token:at,refresh_token:rt});
  var user=s.data&&s.data.user?s.data.user:null;
  if(!user){var g=await supabaseClient.auth.getUser();user=g.data?g.data.user:null}
  if(!user){alert('Google regresó pero no se pudo leer tu sesión');return}
  history.replaceState(null,'',window.location.pathname);
  var correo=(user.email||'').toLowerCase();
  var nombre=(user.user_metadata&&(user.user_metadata.full_name||user.user_metadata.name))||'';
  var res=await supabaseClient.from('empresas').select('*').eq('correo',correo).maybeSingle();
  if(res.data&&res.data.estado!=='pendiente'){
    var fin=new Date(res.data.fin_prueba);
    if(res.data.estado==='bloqueado'||(res.data.estado==='prueba'&&fin<new Date())){empresaActual=res.data;show('p-suscripcion');return}
    empresaActual=res.data;window.sesionActiva=true;
    ponerNombreAdmin(res.data.nombre_admin||nombre,res.data.nombre_empresa);
    mostrarPrueba();aplicarLogo();await cargarUsuarios();show('p-admin-menu');
    return;
  }
try{localStorage.setItem('wms_google_pendiente',JSON.stringify({correo:correo,nombre:nombre}))}catch(e){}
    if(sessionStorage.getItem('wms_ya_eligio_plan')==='1'){
    sessionStorage.removeItem('wms_ya_eligio_plan');
    document.getElementById('saludoGoogle').innerText='¡Hola '+(nombre.split(' ')[0]||'')+'!';
    show('p-google-completar');
  }else{
    location.href='planes.html';
  }
}
setTimeout(parcheGoogle,300);
setTimeout(parcheGoogle,1200);
async function activarGoogle(){
  var pend=null;try{pend=JSON.parse(localStorage.getItem('wms_google_pendiente')||'null')}catch(e){}
  if(!pend){alert('Se perdió tu sesión de Google, vuelve a tocar Continuar con Google');show('p2-admin');return}
  var emp=document.getElementById('gEmpresa').value.trim();
  var telefono=soloDigitos(document.getElementById('gTelefono').value);
  if(!emp){alert('Por favor, ingresa el nombre de tu empresa');return}
  if(telefono.length<10){alert('Por favor, ingresa tu celular de 10 dígitos');return}
  if(!document.getElementById('gAceptoTerminos').checked||!document.getElementById('gAceptoPrivacidad').checked){alert('Por favor, acepta Términos y Aviso de Privacidad para continuar.');return}
  var ya=await supabaseClient.from('empresas').select('*').eq('correo',pend.correo).maybeSingle();
  if(ya.data&&ya.data.estado!=='pendiente'){alert('Ese correo ya tiene cuenta, entra con Google');show('p2-admin');return}
  var salt=generarSalt();var hash=await hashConSalt(generarToken(),salt);
  var datos={nombre_empresa:emp,nombre_admin:pend.nombre,correo:pend.correo,telefono:telefono.slice(-10),pass:hash,pass_salt:salt,plan:localStorage.getItem('plan_elegido')||'basico_5',estado:'prueba',fin_prueba:new Date(Date.now()+7*24*60*60*1000).toISOString()};
  var res=ya.data?await supabaseClient.from('empresas').update(datos).eq('correo',pend.correo).select().single():await supabaseClient.from('empresas').insert(datos).select().single();
  if(res.error){alert('No se pudo activar: '+res.error.message);return}
  try{localStorage.removeItem('wms_google_pendiente');sessionStorage.removeItem('wms_hash_google')}catch(e){}
  empresaActual=res.data;window.sesionActiva=true;
  ponerNombreAdmin(pend.nombre,emp);mostrarPrueba();aplicarLogo();await cargarUsuarios();
  alert('¡Listo! Tu prueba de 7 días quedó activada.');
  show('p-admin-menu');
}
/* VOLVER DE PLANES */
(function(){
  if(localStorage.getItem('volver_registro')!=='1')return;
  localStorage.removeItem('volver_registro');
  var pend=null;try{pend=JSON.parse(localStorage.getItem('wms_google_pendiente')||'null')}catch(e){}
  setTimeout(function(){
    if(pend){
      document.getElementById('saludoGoogle').innerText='¡Hola '+(pend.nombre.split(' ')[0]||'')+'!';
      show('p-google-completar');
    }else{
      show('p2-admin-registro');
    }
  },400);
})();
