// ===== WMS - LOGICA =====
var SMS_ACTIVO = false;
var navStack = ['p1'];

function show(id, push){
  try{
    if(push===undefined) push=true;
    var protegidas=['p-admin-menu','p-alta-empleado','p-consulta-usuarios','p-consulta-camiones','p-consulta-montacargas','p-consulta-bitacora','p-reportes','p4','p-checklist','p-bitacora','p-nueva-pass','p-cambiar-pin','p-alta-montacargas','p-alta-vehiculo'];
    if(protegidas.indexOf(id)>=0 && !window.sesionActiva && id!=='p-nueva-pass' && id!=='p-cambiar-pin'){alert('Por favor, inicia sesión primero');id='p1';}
    var todos=['p1','p2-admin','p2-admin-registro','p-verificacion','p-felicidades','p-olvido','p-suscripcion','p2-operador','p4','p-admin-menu','p-alta-empleado','p-consulta-usuarios','p-consulta-camiones','p-consulta-montacargas','p-consulta-bitacora','p-reportes','p-checklist','p-bitacora','p-nueva-pass','p-cambiar-pin','p-alta-montacargas','p-alta-vehiculo'];
    for(var i=0;i<todos.length;i++){var el=document.getElementById(todos[i]);if(el)el.classList.add('hidden');}
    var dest=document.getElementById(id);if(dest)dest.classList.remove('hidden');
    window.scrollTo(0,0);
    if(push && navStack[navStack.length-1]!==id){navStack.push(id);try{history.pushState({pantalla:id},'', '#'+id);}catch(e){}}
    if(id==='p2-operador'){cargarDatosGuardados();}
    if(id==='p-consulta-bitacora'){renderLibroBitacora();}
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
// ===== DESTINO DE LA CAMARA - PARA QUE NO SE MEZCLEN LAS FOTOS =====
// null = checklist, 'salida' / 'descarga' / 'firmadas' / 'evidencia' = bitacora
var destinoCamara=null;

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

// ===== LEGAL / REGISTRO / LOGIN ADMIN =====
function abrirLegal(t){document.getElementById(t==='terminos'?'modalTerminos':'modalPrivacidad').style.display='flex';}
function cerrarLegal(){try{document.getElementById('modalTerminos').style.display='none';document.getElementById('modalPrivacidad').style.display='none';}catch(e){}}
function verContrasena(){var c=document.getElementById('verPass').checked;document.getElementById('pass1').type=c?'text':'password';document.getElementById('pass2').type=c?'text':'password';}
function validarPass(){
  var p1=document.getElementById('pass1').value||'';
  function marca(id,ok){var el=document.getElementById(id);if(el)el.style.color=ok?'#22C55E':'#fff';}
  marca('req8',p1.length>=8);marca('reqMay',/[A-Z]/.test(p1));marca('reqMin',/[a-z]/.test(p1));marca('reqEsp',/[@$#%&]/.test(p1));
}
var datosPendientes=null, timerInterval=null;
function enmascararTelefono(t){if(!t||t.length<4)return '****';return '****'+t.slice(-4);}
function iniciarTimer(){
  var seg=120;clearInterval(timerInterval);
  timerInterval=setInterval(function(){
    seg--;var m=Math.floor(seg/60), s=seg%60;
    var el=document.getElementById('timerVerif');if(el)el.innerText=m+':'+(s<10?'0':'')+s;
    if(seg<=0){clearInterval(timerInterval);alert('Código vencido. Por favor, selecciona REENVIAR CÓDIGO.');}
  },1000);
}
async function enviarSMS(telefono, mensaje){ if(!SMS_ACTIVO) return true; try{ await fetch('https://api.ejemplo.com/sms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({telefono:telefono,mensaje:mensaje})}); return true; }catch(e){ return true; } }
async function registrar(){
  var empresa=document.getElementById('empresa').value.trim();
  var nombre=document.getElementById('regNombre').value.trim();
  var telefono=document.getElementById('regTelefono').value.trim();
  var correo=document.getElementById('regCorreo').value.trim();
  var p1=document.getElementById('pass1').value, p2=document.getElementById('pass2').value;
  if(!empresa||!nombre||!telefono||!correo||!p1||!p2){alert('Por favor, llena todos los campos.');return;}
  if(p1!==p2){alert('Las contraseñas no coinciden.');return;}
  if(p1.length<8||!/[A-Z]/.test(p1)||!/[a-z]/.test(p1)||!/[@$#%&]/.test(p1)){alert('Tu contraseña debe tener 8 caracteres, 1 Mayúscula, 1 Minúscula y 1 Caracter especial @$#%&');return;}
  if(!document.getElementById('aceptoTerminos').checked||!document.getElementById('aceptoPrivacidad').checked){alert('Por favor, acepta términos y aviso de privacidad.');return;}
  var salt=generarSalt();var pass_hash=await hashConSalt(p1,salt);
  var codigo=String(Math.floor(100000+Math.random()*900000));
  datosPendientes={empresa:empresa,nombre:nombre,telefono:telefono,telefonoCompleto:'+52'+telefono,correo:correo,pass_hash:pass_hash,pass_salt:salt,codigo:codigo,expira:Date.now()+120000};
  try{localStorage.setItem('wms_pendiente', JSON.stringify(datosPendientes));}catch(e){}
  try{await enviarSMS(datosPendientes.telefonoCompleto, 'Tu codigo WMS Check List es: '+codigo+'. Tienes 2 minutos para usarlo.');}catch(e){}
  document.getElementById('textoVerificacion').innerText='Te enviamos un código por SMS a '+enmascararTelefono(telefono);
  iniciarTimer();show('p-verificacion');
}
async function reenviarCodigoVerificacion(){
  if(!datosPendientes){try{datosPendientes=JSON.parse(localStorage.getItem('wms_pendiente')||'null');}catch(e){}}
  if(!datosPendientes){alert('No hay registro pendiente. Por favor, vuelve a Activar Suscripción.');return;}
  var codigo=String(Math.floor(100000+Math.random()*900000));datosPendientes.codigo=codigo;datosPendientes.expira=Date.now()+120000;
  try{localStorage.setItem('wms_pendiente', JSON.stringify(datosPendientes));}catch(e){}
  try{await enviarSMS(datosPendientes.telefonoCompleto, 'Tu codigo WMS Check List es: '+codigo+'. Tienes 2 minutos para usarlo.');}catch(e){alert('No se pudo reenviar SMS: '+e.message); return;}
  iniciarTimer();var m=document.getElementById('msgVerif'); m.classList.remove('hidden'); m.innerHTML='✅ Te reenviamos el código por SMS a <b>'+enmascararTelefono(datosPendientes.telefono)+'</b>';
}
async function crearEmpresaEnSupabase(datos){
  var conNombre={nombre_empresa:datos.empresa,correo:datos.correo,telefono:datos.telefono,pass:datos.pass_hash,pass_salt:datos.pass_salt,estado:'prueba',nombre_admin:datos.nombre||''};
  var res=await supabaseClient.from('empresas').insert([conNombre]).select().single();
  if(res.error && (res.error.message||'').indexOf('nombre_admin')>=0){
    var sinNombre={nombre_empresa:datos.empresa,correo:datos.correo,telefono:datos.telefono,pass:datos.pass_hash,pass_salt:datos.pass_salt,estado:'prueba'};
    res=await supabaseClient.from('empresas').insert([sinNombre]).select().single();
  }
  return res;
}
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
async function iniciarSesion(){
  var correo=document.getElementById('loginCorreo').value.trim();
  var pass=document.getElementById('loginPass').value;
  if(!correo||!pass){alert('Por favor, ingresa correo y contraseña.');return;}
  if(!supabaseClient){alert('Sin internet');return;}
  var res=await supabaseClient.from('empresas').select('*').eq('correo',correo).single();
  if(res.error||!res.data){alert('Correo o contraseña incorrectos.');return;}
  var h=await hashConSalt(pass,res.data.pass_salt||'');
  if(h!==res.data.pass){alert('Correo o contraseña incorrectos.');return;}
  empresaActual=res.data;window.sesionActiva=true;
  try{localStorage.setItem('wms_admin_login',JSON.stringify({correo:correo}));}catch(e){}
  ponerNombreAdmin(res.data.nombre_admin,res.data.nombre_empresa);mostrarPrueba();aplicarLogo();cargarUsuarios();cargarEquipos();
  show('p-admin-menu');
}
function mostrarPrueba(){
  if(!empresaActual)return;
  try{
    document.getElementById('estadoEmpresa').innerText=empresaActual.estado||'prueba';
    var fin=new Date(empresaActual.fin_prueba);
    var dias=Math.ceil((fin-new Date())/(1000*60*60*24));
    document.getElementById('diasPrueba').innerText=empresaActual.estado==='activo'?'Suscripción activa - $99 / mes':dias>0?'Te quedan '+dias+' días gratis':'Se acabaron tus días gratis';
  }catch(e){}
}
function activarSuscripcionGoogle(){alert('Aquí se conecta tu pago de $99 / mes con Google Play.');}
async function enviarRecuperacion(){
  var tel=document.getElementById('telefonoOlvido').value.trim();
  if(!tel){alert('Por favor, ingresa tu teléfono.');return;}
  var codigo=String(Math.floor(100000+Math.random()*900000));
  try{localStorage.setItem('wms_recuperacion',JSON.stringify({telefono:tel,codigo:codigo,expira:Date.now()+600000}));}catch(e){}
  document.getElementById('msgOlvido').classList.remove('hidden');document.getElementById('msgOlvido').innerHTML='✅ Te enviamos el código por SMS. Código de prueba: <b>'+codigo+'</b>';
  show('p-nueva-pass');
}
async function actualizarPass(){
  var codigo=document.getElementById('codigoRecuperacion').value.trim();
  var correo=document.getElementById('nuevoPassCorreo').value.trim();
  var p1=document.getElementById('nuevoPass1').value,p2=document.getElementById('nuevoPass2').value;
  if(p1!==p2){alert('Las contraseñas no coinciden.');return;}
  var rec=null;try{rec=JSON.parse(localStorage.getItem('wms_recuperacion')||'null');}catch(e){}
  if(!rec||rec.codigo!==codigo){alert('Código incorrecto.');return;}
  if(!supabaseClient){alert('Sin internet');return;}
  var salt=generarSalt();var h=await hashConSalt(p1,salt);
  var res=await supabaseClient.from('empresas').update({pass:h,pass_salt:salt}).eq('correo',correo);
  if(res.error){alert('No se pudo actualizar: '+res.error.message);return;}
  alert('¡Listo! Ya quedó tu contraseña nueva.');show('p2-admin');
}

// ===== OPERADOR / PIN =====
function cargarDatosGuardados(){try{var op=JSON.parse(localStorage.getItem('wms_op_login')||'null');if(op){document.getElementById('opEmpresa').value=op.empresa||'';document.getElementById('opUsuario').value=op.usuario||'';}}catch(e){}try{var ad=JSON.parse(localStorage.getItem('wms_admin_login')||'null');if(ad){document.getElementById('loginCorreo').value=ad.correo||'';}}catch(e){}}
async function loginOperador(){
  var empresa=document.getElementById('opEmpresa').value.trim();
  var usuario=document.getElementById('opUsuario').value.trim();
  var pin=document.getElementById('opPass').value.trim();
  if(!empresa||!usuario||!pin){alert('Por favor, llena todos los campos.');return;}
  try{localStorage.setItem('wms_op_login',JSON.stringify({empresa:empresa,usuario:usuario}));}catch(e){}
  var lista=[];try{lista=JSON.parse(localStorage.getItem('wms_usuarios')||'[]');}catch(e){}
  var encontrado=lista.find(function(u){return (u.usuario||'').toLowerCase()===usuario.toLowerCase();});
  if(!encontrado){alert('Usuario no encontrado. Por favor, pide a tu administrador que te dé de alta.');return;}
  var h=await hashConSalt(pin,encontrado.pass_salt||'');
  if(h!==encontrado.pass){alert('PIN incorrecto.');return;}
  operadorActual={nombre:encontrado.nombre||usuario,usuario:usuario};
  window.sesionActiva=true;
  try{localStorage.setItem('wms_sesion_operador',JSON.stringify({nombre:operadorActual.nombre,usuario:usuario}));}catch(e){}
  try{document.getElementById('nombreEmpresa').innerText=operadorActual.nombre;}catch(e){}
  if(encontrado.cambiarPin){usuarioCambiandoPin=encontrado;show('p-cambiar-pin');return;}
  show('p4');
}
function olvidoPinOperador(){alert('Pídele a tu administrador que te restablezca el PIN en Ver Usuarios.');}
async function guardarNuevoPin(){
  var p1=document.getElementById('nuevoPin1').value.trim(),p2=document.getElementById('nuevoPin2').value.trim();
  if(p1.length!==4||p1!==p2){alert('Tu PIN debe ser de 4 dígitos y coincidir.');return;}
  if(p1==='1234'||p1==='0000'){alert('Por favor, evita usar 1234 ni 0000.');return;}
  var lista=[];try{lista=JSON.parse(localStorage.getItem('wms_usuarios')||'[]');}catch(e){}
  var idx=lista.findIndex(function(u){return u.usuario===usuarioCambiandoPin.usuario;});
  if(idx>=0){var salt=generarSalt();lista[idx].pass=await hashConSalt(p1,salt);lista[idx].pass_salt=salt;lista[idx].cambiarPin=false;try{localStorage.setItem('wms_usuarios',JSON.stringify(lista));}catch(e){}}
  usuarioCambiandoPin=null;alert('¡Listo! Ya quedó tu PIN nuevo.');show('p4');
}
function cerrarSesion(){
  window.sesionActiva=false;empresaActual=null;operadorActual=null;usuarioCambiandoPin=null;navStack=['p1'];
  try{localStorage.removeItem('wms_sesion_operador');}catch(e){}
  // OJO: NO borramos wms_borrador ni wms_borrador_bitacora, para que si se cierra la sesión, todo siga guardado
  cerrarMenuAdmin();show('p1');
}

// ===== LOGO =====
function aplicarLogo(){
  try{
    var la=document.getElementById('logoAdmin'); if(la) la.src=logoEmpresaURL;
    var lo=document.getElementById('logoOperador'); if(lo) lo.src=logoEmpresaURL;
    var pv=document.getElementById('prevLogo');
    var tieneLogo = logoEmpresaURL && logoEmpresaURL.indexOf('icon-512')===-1;
    if(pv){ if(tieneLogo){ pv.src=logoEmpresaURL; pv.style.display='block'; } else { pv.src=''; pv.style.display='none'; } }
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
        var c=document.createElement('canvas'); c.width=cw; c.height=ch;
        var ctx=c.getContext('2d'); ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,cw,ch);
        ctx.drawImage(img,0,0,cw,ch);
        var out = f.type==='image/png' ? c.toDataURL('image/png') : c.toDataURL('image/jpeg',0.9);
        logoEmpresaURL=out;
        try{localStorage.setItem('wms_logo',logoEmpresaURL)}catch(err){ alert('Logo guardado, pero es muy pesado para este dispositivo. Por favor, intenta con uno más pequeño.'); }
        aplicarLogo(); alert('¡Listo! Ya quedó tu logo.');
      }catch(err){ logoEmpresaURL=r.result; try{localStorage.setItem('wms_logo',logoEmpresaURL)}catch(e2){} aplicarLogo(); }
    };
    img.onerror=function(){ logoEmpresaURL=r.result; try{localStorage.setItem('wms_logo',logoEmpresaURL)}catch(e){} aplicarLogo(); };
    img.src=r.result;
  };
  r.readAsDataURL(f); e.target.value='';
}
function eliminarLogo(){
  if(!confirm('¿Deseas eliminar tu logo?')) return;
  logoEmpresaURL='./icon-512.png';
  try{localStorage.removeItem('wms_logo');}catch(e){}
  aplicarLogo(); alert('Logo eliminado. Ya puedes subir otro.');
}

// ===== USUARIOS =====
async function guardarEmpleado(){
  var nombre=document.getElementById('empNombre').value.trim();
  var usuario=document.getElementById('empUsuario').value.trim();
  var pin=document.getElementById('empPass').value.trim();
  var rol=document.getElementById('empRol').value.trim();
  var tel=document.getElementById('empTel').value.trim();
  if(!nombre||!usuario||pin.length!==4){alert('Por favor, llena nombre, usuario y PIN de 4 dígitos.');return;}
  if(pin==='1234'||pin==='0000'){alert('Por favor, evita usar 1234 ni 0000.');return;}
  var lista=[];try{lista=JSON.parse(localStorage.getItem('wms_usuarios')||'[]');}catch(e){}
  if(lista.find(function(u){return (u.usuario||'').toLowerCase()===usuario.toLowerCase();})){alert('Ese usuario ya existe.');return;}
  var salt=generarSalt();var h=await hashConSalt(pin,salt);
  lista.push({nombre:nombre,usuario:usuario,pass:h,pass_salt:salt,rol:rol,telefono:tel,cambiarPin:true});
  try{localStorage.setItem('wms_usuarios',JSON.stringify(lista));}catch(e){}
  alert('¡Listo! Usuario guardado. Su PIN temporal es '+pin+', lo cambia la primera vez que entra.');
  ['empNombre','empUsuario','empPass','empRol','empTel'].forEach(function(id){document.getElementById(id).value='';});
  cargarUsuarios();show('p-consulta-usuarios');
}
function cargarUsuarios(){
  var lista=[];try{lista=JSON.parse(localStorage.getItem('wms_usuarios')||'[]');}catch(e){}
  usuarios=lista;
  var tot=document.getElementById('totalUsuarios');if(tot)tot.innerText=lista.length;
  var box=document.getElementById('listaUsuarios');if(!box)return;box.innerHTML='';
  var sin=document.getElementById('sinUsuarios');if(sin)sin.style.display=lista.length?'none':'block';
  lista.forEach(function(u,i){
    var d=document.createElement('div');d.className='card';
    d.innerHTML='<b>'+(u.nombre||'')+'</b><br><span style="font-size:13px;opacity:.8">Usuario: '+u.usuario+' • Rol: '+(u.rol||'')+'</span><br><button class="btn btn-outline" style="margin-top:10px;padding:8px" onclick="restablecerPin('+i+')">Restablecer PIN</button> <button class="btn btn-outline" style="margin-top:10px;padding:8px;border-color:#EF4444;color:#EF4444" onclick="eliminarUsuario('+i+')">Eliminar</button>';
    box.appendChild(d);
  });
}
async function restablecerPin(i){
  var nuevo=prompt('Escribe el PIN temporal nuevo de 4 dígitos:');if(!nuevo||nuevo.length!==4){alert('Debe ser de 4 dígitos.');return;}
  var lista=[];try{lista=JSON.parse(localStorage.getItem('wms_usuarios')||'[]');}catch(e){}
  var salt=generarSalt();lista[i].pass=await hashConSalt(nuevo,salt);lista[i].pass_salt=salt;lista[i].cambiarPin=true;
  try{localStorage.setItem('wms_usuarios',JSON.stringify(lista));}catch(e){}
  alert('PIN restablecido. PIN temporal: '+nuevo);cargarUsuarios();
}
function eliminarUsuario(i){
  if(!confirm('¿Eliminar este usuario?'))return;
  var lista=[];try{lista=JSON.parse(localStorage.getItem('wms_usuarios')||'[]');}catch(e){}
  lista.splice(i,1);try{localStorage.setItem('wms_usuarios',JSON.stringify(lista));}catch(e){}
  cargarUsuarios();
}

// ===== EQUIPOS / VEHICULOS =====
function getListaMontacargas(){try{return JSON.parse(localStorage.getItem('wms_montacargas')||'[]');}catch(e){return[];}}
function setListaMontacargas(l){try{localStorage.setItem('wms_montacargas',JSON.stringify(l));window.listaMontacargas=l;}catch(e){}}
function getListaVehiculos(){try{return JSON.parse(localStorage.getItem('wms_vehiculos')||'[]');}catch(e){return[];}}
function setListaVehiculos(l){try{localStorage.setItem('wms_vehiculos',JSON.stringify(l));window.listaVehiculos=l;}catch(e){}}
function actualizarContadoresEquipos(){
  var m=getListaMontacargas();var v=getListaVehiculos();window.listaMontacargas=m;window.listaVehiculos=v;
  var cm=document.getElementById('contadorMontacargas');if(cm)cm.innerText=m.length+' / 20';
  var cv=document.getElementById('contadorVehiculos');if(cv)cv.innerText=v.length+' / 20';
  var tm=document.getElementById('totalMontacargas');if(tm)tm.innerText=m.length;
  var tv=document.getElementById('totalVehiculos');if(tv)tv.innerText=v.length;
  var tam=document.getElementById('totalAltaMontacargas');if(tam)tam.innerText=m.length;
  var tav=document.getElementById('totalAltaVehiculos');if(tav)tav.innerText=v.length;
  renderListaMontacargas();renderListaVehiculos();
}
function renderListaMontacargas(){
  var box=document.getElementById('listaMontacargas');if(!box)return;var l=getListaMontacargas();box.innerHTML='';
  l.forEach(function(m,i){var d=document.createElement('div');d.className='card';d.innerHTML='<b>Equipo '+m.num+'</b> • '+(m.marca||'')+' '+(m.modelo||'')+'<br><span style="font-size:13px;opacity:.8">Clase: '+(m.clase||'')+' • Horómetro: '+(m.horometro||'')+'</span><br><button class="btn btn-outline" style="margin-top:10px;padding:8px;border-color:#EF4444;color:#EF4444" onclick="eliminarMontacargas('+i+')">Eliminar</button>';box.appendChild(d);});
}
function renderListaVehiculos(){
  var box=document.getElementById('listaVehiculos');if(!box)return;var l=getListaVehiculos();box.innerHTML='';
  l.forEach(function(v,i){var d=document.createElement('div');d.className='card';d.innerHTML='<b>Económico '+v.num+'</b> • Placas '+(v.placas||'')+'<br><span style="font-size:13px;opacity:.8">'+(v.marca||'')+' '+(v.modelo||'')+' • '+(v.tipo||'')+'</span><br><button class="btn btn-outline" style="margin-top:10px;padding:8px;border-color:#EF4444;color:#EF4444" onclick="eliminarVehiculo('+i+')">Eliminar</button>';box.appendChild(d);});
}
function agregarMontacargas(){var l=getListaMontacargas();if(l.length>=20){alert('Se alcanzó el número máximo de montacargas registrados (20)');return;}document.getElementById('montFecha').value=new Date().toISOString().slice(0,10);show('p-alta-montacargas');}
function agregarVehiculo(){var l=getListaVehiculos();if(l.length>=20){alert('Se alcanzó el número máximo de vehículos registrados (20)');return;}document.getElementById('vehFecha').value=new Date().toISOString().slice(0,10);show('p-alta-vehiculo');}
function guardarMontacargas(){
  var num=document.getElementById('montNum').value.trim();if(!num){alert('Por favor, ingresa el Numero de equipo.');return;}
  var l=getListaMontacargas();l.push({fecha:document.getElementById('montFecha').value,num:num,marca:document.getElementById('montMarca').value,modelo:document.getElementById('montModelo').value,clase:document.getElementById('montClase').value,horometro:document.getElementById('montHorometro').value,capacidad:document.getElementById('montCapacidad').value,combustible:document.getElementById('montCombustible').value});
  setListaMontacargas(l);actualizarContadoresEquipos();alert('¡Listo! Montacargas guardado.');show('p-consulta-montacargas');
}
function guardarVehiculo(){
  var num=document.getElementById('vehNum').value.trim(),placas=document.getElementById('vehPlacas').value.trim();
  if(!num||!placas){alert('Por favor, ingresa Número económico y Placas.');return;}
  var l=getListaVehiculos();l.push({fecha:document.getElementById('vehFecha').value,num:num,placas:placas,marca:document.getElementById('vehMarca').value,modelo:document.getElementById('vehModelo').value,tipo:document.getElementById('vehTipo').value,km:document.getElementById('vehKm').value,combustible:document.getElementById('vehCombustible').value});
  setListaVehiculos(l);actualizarContadoresEquipos();alert('¡Listo! Vehículo guardado.');show('p-consulta-camiones');
}
function eliminarMontacargas(i){if(!confirm('¿Eliminar este montacargas?'))return;var l=getListaMontacargas();l.splice(i,1);setListaMontacargas(l);actualizarContadoresEquipos();}
function eliminarVehiculo(i){if(!confirm('¿Eliminar este vehículo?'))return;var l=getListaVehiculos();l.splice(i,1);setListaVehiculos(l);actualizarContadoresEquipos();}
function cargarEquipos(){actualizarContadoresEquipos();}

// ===== CAMARA - CON DESTINO, PARA QUE NO SE MEZCLEN LAS FOTOS =====
async function abrirCamaraHD(destino){
  destinoCamara = destino || null; // null = checklist, 'salida','descarga','firmadas','evidencia' = bitacora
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
  // ===== AQUI ESTA EL ARREGLO: SEGUN EL DESTINO, SE VA A SU LUGAR =====
  if(destinoCamara==='salida'){ fotosBitacoraSalida=fotosBitacoraSalida.concat(fotosCamaraAceptadas); renderFotosBitacora('salida'); }
  else if(destinoCamara==='descarga'){ fotosBitacoraDescarga=fotosBitacoraDescarga.concat(fotosCamaraAceptadas); renderFotosBitacora('descarga'); }
  else if(destinoCamara==='firmadas'){ fotosBitacoraFirmadas=fotosBitacoraFirmadas.concat(fotosCamaraAceptadas); renderFotosBitacora('firmadas'); }
  else if(destinoCamara==='evidencia'){ fotosBitacoraEvidencia=fotosBitacoraEvidencia.concat(fotosCamaraAceptadas); renderFotosBitacora('evidencia'); }
  else { fotosFinalesArr.forEach(function(src){}); fotosCamaraAceptadas.forEach(function(src){if(fotosFinalesArr.length<10)fotosFinalesArr.push(src);}); renderFotos(); }
  fotosCamaraAceptadas=[];pintarHistorialCamara();
  document.getElementById('camaraModal').style.display='none';
  destinoCamara=null;
  guardarBorrador(); guardarBorradorBitacora();
}
function renderFotos(){
  var pv=document.getElementById('previewFotos');if(!pv)return;pv.innerHTML='';
  fotosFinalesArr.forEach(function(data,idx){var wrap=document.createElement('div');wrap.className='foto-item';var img=document.createElement('img');img.src=data;img.className='preview-foto';var btn=document.createElement('button');btn.className='btn-borrar-foto';btn.innerHTML='×';btn.type='button';btn.onclick=function(){fotosFinalesArr.splice(idx,1);renderFotos();};wrap.appendChild(img);wrap.appendChild(btn);pv.appendChild(wrap);});
}
function tomarFotoHD(){
  try{
    var v=document.getElementById('videoHD');if(!v.videoWidth){alert('Por favor, espera a que cargue la cámara.');return;}
    if(fotosCamaraAceptadas.length>=10){alert('Ya cuentas con 10 fotos.');return;}
    if(!destinoCamara && fotosFinalesArr.length>=10){alert('Ya cuentas con 10 fotos.');return;}
    var c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;var ctx=c.getContext('2d');ctx.drawImage(v,0,0,c.width,c.height);
    var data=c.toDataURL('image/jpeg',0.82);
    fotoCamaraTemporal=data;var imgEl=document.getElementById('imgPreviewCamara');if(imgEl)imgEl.src=data;var prev=document.getElementById('previewCamaraNueva');if(prev)prev.style.display='flex';
  }catch(e){alert('No se pudo tomar la foto: '+e.message);}
}

// ===== CHECKLIST =====
var fotoTableroData=null, fotoTableroTemporal=null;
function pintarCuadritoNumero(el,estado){
  if(!el)return;
  if(estado==='ok'){el.style.border='2px solid #22C55E';el.style.background='#DCFCE7';}
  else if(estado==='mal'){el.style.border='2px solid #EF4444';el.style.background='#FEE2E2';}
  else {el.style.border='';el.style.background='';}
}
function actualizarTipo(){
  var tipo=document.getElementById('dTipo')?document.getElementById('dTipo').value:'Gas';
  var boxC=document.getElementById('boxCombustible'),boxB=document.getElementById('boxBateria');
  if(boxC)boxC.classList.toggle('hidden',tipo==='Electrico');
  if(boxB)boxB.classList.toggle('hidden',tipo!=='Electrico');
}
function actualizarTipoCombustibleVehiculo(){
  var tipo=document.getElementById('vTipoCombustible')?document.getElementById('vTipoCombustible').value:'';
  var boxComb=document.getElementById('boxNivelCombustibleVehiculo'),boxBat=document.getElementById('boxNivelBateriaVehiculo');
  if(!boxComb||!boxBat)return;
  if(tipo==='Eléctrico'){boxComb.classList.add('hidden');boxBat.classList.remove('hidden');}
  else if(tipo==='Híbrido'){boxComb.classList.remove('hidden');boxBat.classList.remove('hidden');}
  else {boxComb.classList.remove('hidden');boxBat.classList.add('hidden');}
}
function getItemsChecklist(tipo, tipoVehiculo){
  if(tipo==='montacargas'){
    return ['Llantas','Frenos','Claxon','Luces','Espejos','Cinturón','Horómetro','Nivel de aceite','Nivel de agua','Batería','Mástil','Cadenas','Horquillas','Dirección','Fugas','Extintor','Alarma de reversa','Asiento','Tablero','Palanca','Freno de mano','Radiador','Ventilador','Filtro','Banda','Bujías','Mangueras','Tanque de gas','Válvula','Documentos','Limpieza general'];
  }
  var base=['Llantas delanteras','Llantas traseras','Frenos','Claxon','Luces delanteras','Luces traseras','Espejos','Cinturón','Tablero','Nivel de aceite','Nivel de agua','Batería','Dirección','Fugas','Extintor','Documentos','Limpieza general','Carrocería','Puertas','Vidrios','Limpiaparabrisas','Aire acondicionado','Radio','Gato / Refacción','Triángulos'];
  if(tipoVehiculo==='Tráiler'||tipoVehiculo==='Torton'||tipoVehiculo==='Rabón') base.push('Quinta rueda','Frenos de aire','Suspensión neumática');
  return base;
}
function renderItemsChecklist(){
  var box=document.getElementById('itemsChecklist');if(!box)return;box.innerHTML='';
  var tipo=tipoChecklistActual==='camiones'?'camiones':'montacargas';
  var tv=document.getElementById('vTipoVehiculo')?document.getElementById('vTipoVehiculo').value:'';
  var items=getItemsChecklist(tipo,tv);
  items.forEach(function(nombre,idx){
    var fila=document.createElement('div');fila.className='fila-check';
    fila.innerHTML='<span style="text-align:left;font-size:13px">'+nombre+'</span><label><input type="radio" name="chk_'+idx+'" value="BUEN" checked> ✅</label><label><input type="radio" name="chk_'+idx+'" value="MAL"> ❌</label>';
    box.appendChild(fila);
  });
}
function buscarVehiculoPorNumero(){
  var numEl=document.getElementById('vNumEconomico');if(!numEl)return null;
  var num=(numEl.value||'').trim();
  var msgOk=document.getElementById('msgVehiculoEncontrado'),msgNo=document.getElementById('msgVehiculoNoEncontrado');
  if(msgOk)msgOk.style.display='none';if(msgNo)msgNo.style.display='none';
  if(!num){pintarCuadritoNumero(numEl,'');return null;}
  var lista=window.listaVehiculos||[];
  var encontrado=lista.find(function(v){return String(v.num||'').trim()===num;});
  if(encontrado){
    try{document.getElementById('vTipoVehiculo').value=encontrado.tipo||'Carro';}catch(e){}
    try{document.getElementById('vTipoCombustible').value=encontrado.combustible||'Gasolina';}catch(e){}
    if(typeof actualizarTipoCombustibleVehiculo==='function') actualizarTipoCombustibleVehiculo();
    if(tipoChecklistActual==='camiones') renderItemsChecklist();
    pintarCuadritoNumero(numEl,'ok');if(msgOk)msgOk.style.display='block';return encontrado;
  } else { pintarCuadritoNumero(numEl,'mal');if(msgNo)msgNo.style.display='block';return null; }
}
function buscarMontacargasPorNumero(){
  var numEl=document.getElementById('dUnidad');if(!numEl)return null;
  var num=(numEl.value||'').trim();
  var msgOk=document.getElementById('msgMontacargasEncontrado'),msgNo=document.getElementById('msgMontacargasNoEncontrado');
  if(msgOk)msgOk.style.display='none';if(msgNo)msgNo.style.display='none';
  if(!num){pintarCuadritoNumero(numEl,'');return null;}
  var lista=window.listaMontacargas||[];
  var encontrado=lista.find(function(m){return String(m.num||'').trim()===num;});
  if(encontrado){
    var comb=(encontrado.combustible||'').toLowerCase();
    var tipoCheck = comb.indexOf('elect')>=0 ? 'Electrico' : 'Gas';
    try{ document.getElementById('dTipo').value=tipoCheck; }catch(e){}
    try{ if(encontrado.clase) document.getElementById('dClase').value=encontrado.clase; }catch(e){}
    if(typeof actualizarTipo==='function') actualizarTipo();
    pintarCuadritoNumero(numEl,'ok');if(msgOk)msgOk.style.display='block';return encontrado;
  } else { pintarCuadritoNumero(numEl,'mal');if(msgNo)msgNo.style.display='block';return null; }
}

// ===== ABRIR CHECKLIST / BITACORA - AQUI ESTA EL ARREGLO #1 =====
function abrirChecklist(tipo, desdeBorrador){
  // Si es bitacora, NO va a p-checklist, va a su propia pantalla
  if(tipo==='bitacora'){ abrirBitacora(desdeBorrador); return; }
  tipoChecklistActual=tipo;
  var tit={camiones:'🚚 Checklist Camión',montacargas:'🏗️ Checklist Montacargas - 31 puntos',bitacora:'🗺️ Bitácora de Ruta'};
  document.getElementById('tituloChecklist').innerText=tit[tipo];
  var boxM=document.getElementById('boxDatosMontacargas');
  var boxV=document.getElementById('boxDatosVehiculo');
  var esVehiculo=(tipo==='camiones');
  if(boxM) boxM.classList.toggle('hidden', esVehiculo);
  if(boxV) boxV.classList.toggle('hidden', !esVehiculo);
  if(!desdeBorrador){
    var hoy=new Date().toISOString().slice(0,10);
    if(!esVehiculo){ document.getElementById('dFecha').value=hoy; document.getElementById('dOperador').value=operadorActual?operadorActual.nombre:''; actualizarTipo(); document.getElementById('dCombustible').value=''; document.getElementById('dBateria').value=''; try{var m3=document.getElementById('msgMontacargasEncontrado'); if(m3) m3.style.display='none';}catch(e){} try{var m4=document.getElementById('msgMontacargasNoEncontrado'); if(m4) m4.style.display='none';}catch(e){} }
    else { document.getElementById('vFecha').value=hoy; document.getElementById('vOperador').value=operadorActual?operadorActual.nombre:''; actualizarTipoCombustibleVehiculo(); }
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
          if(confirm('¿Quieres seguir donde te quedaste? Tienes un checklist sin guardar.')){ cargarBorrador(); } else { limpiarBorrador(); }
        }, 300);
      }
    }catch(e){}
  }
}
try{document.getElementById('fotosFinales').addEventListener('change',function(e){var files=Array.from(e.target.files||[]);files.slice(0,10).forEach(function(f){var r=new FileReader();r.onload=function(){if(fotosFinalesArr.length<10){fotosFinalesArr.push(r.result);renderFotos();}};r.readAsDataURL(f)});document.getElementById('fotosFinales').value='';});}catch(e){}

function getLibro(){try{return JSON.parse(localStorage.getItem('wms_libro')||'{}')}catch(e){return{}}}
function setLibro(d){try{localStorage.setItem('wms_libro',JSON.stringify(d))}catch(e){}}
async function guardarChecklist(){
  if(tipoChecklistActual==='camiones'){
    var numEco=document.getElementById('vNumEconomico').value.trim();
    if(!numEco){alert('Por favor, ingresa el Número económico. Ej. 05');document.getElementById('vNumEconomico').focus();return;}
    var radios=[];document.querySelectorAll('#itemsChecklist input[type=radio]:checked').forEach(function(r){radios.push(r.value);});
    var datos={tipo:'camiones',fecha:document.getElementById('vFecha').value,operador:document.getElementById('vOperador').value,turno:document.getElementById('vTurno').value,num:numEco,km:document.getElementById('vKilometraje').value,tipoVehiculo:document.getElementById('vTipoVehiculo').value,combustible:document.getElementById('vTipoCombustible').value,nivelComb:document.getElementById('vNivelCombustible').value,nivelBat:document.getElementById('vNivelBateria')?document.getElementById('vNivelBateria').value:'',comentario:document.getElementById('comentarioFinal').value,radios:radios,fotos:fotosFinalesArr.length,guardado:new Date().toISOString()};
  } else {
    var numEq=document.getElementById('dUnidad').value.trim();
    if(!numEq){alert('Por favor, ingresa el Numero de equipo.');document.getElementById('dUnidad').focus();return;}
    var radios2=[];document.querySelectorAll('#itemsChecklist input[type=radio]:checked').forEach(function(r){radios2.push(r.value);});
    var datos={tipo:'montacargas',fecha:document.getElementById('dFecha').value,operador:document.getElementById('dOperador').value,turno:document.getElementById('dTurno').value,num:numEq,tipo:document.getElementById('dTipo').value,horometro:document.getElementById('dHorometro').value,combustible:document.getElementById('dCombustible').value,bateria:document.getElementById('dBateria').value,comentario:document.getElementById('comentarioFinal').value,radios:radios2,fotos:fotosFinalesArr.length,guardado:new Date().toISOString()};
  }
  var libro=getLibro();var key=datos.fecha||new Date().toISOString().slice(0,10);
  if(!libro[key])libro[key]=[];libro[key].push(datos);setLibro(libro);
  limpiarBorrador();alert('¡Listo! Checklist guardado.');show('p4');
}
function guardarBorrador(){
  try{
    // Solo si está en p-checklist, para no mezclar con bitácora
    var enCheck=document.getElementById('p-checklist') && !document.getElementById('p-checklist').classList.contains('hidden');
    if(!enCheck) return;
    var radios=[];document.querySelectorAll('#itemsChecklist input[type=radio]:checked').forEach(function(r){radios.push(r.value);});
    var b={tipo:tipoChecklistActual,
      dFecha:document.getElementById('dFecha')?document.getElementById('dFecha').value:'',dOperador:document.getElementById('dOperador')?document.getElementById('dOperador').value:'',dTurno:document.getElementById('dTurno')?document.getElementById('dTurno').value:'',dUnidad:document.getElementById('dUnidad')?document.getElementById('dUnidad').value:'',dTipo:document.getElementById('dTipo')?document.getElementById('dTipo').value:'',dHorometro:document.getElementById('dHorometro')?document.getElementById('dHorometro').value:'',dCombustible:document.getElementById('dCombustible')?document.getElementById('dCombustible').value:'',dBateria:document.getElementById('dBateria')?document.getElementById('dBateria').value:'',
      vFecha:document.getElementById('vFecha')?document.getElementById('vFecha').value:'',vOperador:document.getElementById('vOperador')?document.getElementById('vOperador').value:'',vTurno:document.getElementById('vTurno')?document.getElementById('vTurno').value:'',vNum:document.getElementById('vNumEconomico')?document.getElementById('vNumEconomico').value:'',vKm:document.getElementById('vKilometraje')?document.getElementById('vKilometraje').value:'',vTipo:document.getElementById('vTipoVehiculo')?document.getElementById('vTipoVehiculo').value:'',vComb:document.getElementById('vTipoCombustible')?document.getElementById('vTipoCombustible').value:'',vNivelComb:document.getElementById('vNivelCombustible')?document.getElementById('vNivelCombustible').value:'',vNivelBat:document.getElementById('vNivelBateria')?document.getElementById('vNivelBateria').value:'',
      comentario:document.getElementById('comentarioFinal')?document.getElementById('comentarioFinal').value:'',radios:radios,tablero:fotoTableroData?'SI':'NO',fotos:fotosFinalesArr
    };
    localStorage.setItem('wms_borrador', JSON.stringify(b));
  }catch(e){}
}
function cargarBorrador(){
  try{
    var b=JSON.parse(localStorage.getItem('wms_borrador')||'null');if(!b)return false;if(b.tipo!==tipoChecklistActual)return false;
    function set(id,val){ var el=document.getElementById(id); if(el && val!==undefined && val!=='') el.value=val; }
    set('dFecha',b.dFecha); set('dOperador',b.dOperador); set('dTurno',b.dTurno); set('dUnidad',b.dUnidad); set('dTipo',b.dTipo); set('dHorometro',b.dHorometro); set('dCombustible',b.dCombustible); set('dBateria',b.dBateria);
    set('vFecha',b.vFecha); set('vOperador',b.vOperador); set('vTurno',b.vTurno); set('vNumEconomico',b.vNum); set('vKilometraje',b.vKm); set('vTipoVehiculo',b.vTipo); set('vTipoCombustible',b.vComb); set('vNivelCombustible',b.vNivelComb); set('vNivelBateria',b.vNivelBat);
    set('comentarioFinal',b.comentario);
    actualizarTipo();actualizarTipoCombustibleVehiculo();renderItemsChecklist();
    if(b.radios){document.querySelectorAll('#itemsChecklist input[type=radio]').forEach(function(r,i){var idx=Math.floor(i/2);if(b.radios[idx]){if(r.value===b.radios[idx])r.checked=true;}});}
    if(b.fotos){fotosFinalesArr=b.fotos||[];renderFotos();}
    if(b.tipo==='camiones' && b.vNum) buscarVehiculoPorNumero();
    if(b.tipo==='montacargas' && b.dUnidad) buscarMontacargasPorNumero();
    return true;
  }catch(e){ return false; }
}
function limpiarBorrador(){ try{localStorage.removeItem('wms_borrador');}catch(e){} }
function limpiarChecklist(){
  if(!confirm('¿Deseas limpiar todo y empezarlo de nuevo?')) return;
  limpiarBorrador();fotoTableroData=null;fotoTableroTemporal=null;fotosFinalesArr=[];
  try{document.getElementById('previewFotos').innerHTML='';}catch(e){}
  try{document.getElementById('comentarioFinal').value='';}catch(e){}
  var t=tipoChecklistActual;abrirChecklist(t, true);
  try{document.getElementById('dUnidad').value=''; pintarCuadritoNumero(document.getElementById('dUnidad'),'');}catch(e){}
  try{document.getElementById('vNumEconomico').value=''; pintarCuadritoNumero(document.getElementById('vNumEconomico'),'');}catch(e){}
  limpiarBorrador();alert('¡Listo! Ya quedó limpio, puedes empezarlo de nuevo.');
}
setInterval(function(){ guardarBorrador(); guardarBorradorBitacora(); }, 2000);
document.addEventListener('change', function(){ guardarBorrador(); guardarBorradorBitacora(); });
document.addEventListener('input', function(){ guardarBorrador(); guardarBorradorBitacora(); });

// ===== REPORTES / LIBRO =====
function verReporteMes(){
  var mes=document.getElementById('mesReporte').value;var libro=getLibro();var box=document.getElementById('contenidoReporte');box.innerHTML='';
  var total=0;Object.keys(libro).forEach(function(fecha){if(fecha.indexOf(mes)===0){libro[fecha].forEach(function(r){total++;var d=document.createElement('div');d.className='card';d.innerHTML='<b>'+fecha+'</b> • '+(r.tipo||'')+' • Equipo '+r.num+'<br><span style="font-size:13px">Operador: '+(r.operador||'')+' • Turno: '+(r.turno||'')+'</span><br><span style="font-size:12px;opacity:.8">'+(r.comentario||'')+'</span>';box.appendChild(d);});}});
  if(!total)box.innerHTML='<div class="card"><p>No hay registros este mes.</p></div>';
}
function exportarCSV(){
  var libro=getLibro();var csv='Fecha,Tipo,Equipo,Operador,Turno,Comentario\n';
  Object.keys(libro).forEach(function(fecha){libro[fecha].forEach(function(r){csv+=fecha+','+(r.tipo||'')+','+(r.num||'')+','+(r.operador||'')+','+(r.turno||'')+','+String(r.comentario||'').replace(/,/g,' ')+'\n';});});
  var blob=new Blob([csv],{type:'text/csv'});var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='libro_'+document.getElementById('mesReporte').value+'.csv';a.click();
}

// ===== BITACORA DE RUTA - MISMA DOSIS, GUARDADO POR FASES =====
var fotosBitacoraSalida=[], fotosBitacoraDescarga=[], fotosBitacoraFirmadas=[], fotosBitacoraEvidencia=[];

function abrirBitacora(desdeBorrador){
  tipoChecklistActual='bitacora';
  if(!desdeBorrador){
    var hoy=new Date().toISOString().slice(0,10);
    var f=document.getElementById('bFecha');if(f && !f.value) f.value=hoy;
    var op=document.getElementById('bOperador');if(op && !op.value && operadorActual) op.value=operadorActual.nombre;
  }
  show('p-bitacora');
  // Restaurar lo que ya había guardado, aunque se haya cerrado la sesión
  cargarBorradorBitacora();
  if(!desdeBorrador){
    try{
      var b=JSON.parse(localStorage.getItem('wms_borrador_bitacora')||'null');
      if(b && b.ultimaFase && b.ultimaFase!=='ruta'){
        setTimeout(function(){
          if(!confirm('¿Quieres seguir donde te quedaste? Tienes una ruta en curso, fase: '+b.ultimaFase+'.')){ /* no borramos, el usuario decide con LIMPIAR */ }
        }, 300);
      }
    }catch(e){}
  }
}
function marcarHoraBitacora(inputId){
  var el=document.getElementById(inputId);if(!el)return;
  var ahora=new Date();
  var hora=ahora.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'});
  el.value=hora;
  guardarBorradorBitacora();
}
function getDatosBitacoraPantalla(){
  function v(id){var e=document.getElementById(id);return e?e.value:'';}
  return {fecha:v('bFecha'),operador:v('bOperador'),placas:v('bPlacas'),kmSalida:v('bKmSalida'),combSalida:v('bCombSalida'),cliente:v('bCliente'),remisiones:v('bRemisiones'),horaSalida:v('bHoraSalida'),horaLlegada:v('bHoraLlegada'),horaSalidaCliente:v('bHoraSalidaCliente'),horaAlmacen:v('bHoraAlmacen'),kmFinal:v('bKmFinal'),combFinal:v('bCombFinal'),comentarios:v('bComentarios')};
}
function guardarBorradorBitacora(){
  try{
    var enBit=document.getElementById('p-bitacora') && !document.getElementById('p-bitacora').classList.contains('hidden');
    // También guardamos aunque no esté visible, porque marcarHora y guardarFase lo llaman
    var d=getDatosBitacoraPantalla();
    var anterior={};try{anterior=JSON.parse(localStorage.getItem('wms_borrador_bitacora')||'{}');}catch(e){}
    d.fotosSalida=fotosBitacoraSalida; d.fotosDescarga=fotosBitacoraDescarga; d.fotosFirmadas=fotosBitacoraFirmadas; d.fotosEvidencia=fotosBitacoraEvidencia;
    d.ultimaFase=anterior.ultimaFase||d.ultimaFase||'';
    d.actualizado=new Date().toISOString();
    // Si no hay nada escrito, no sobreescribimos con vacío
    if(!d.fecha && !d.operador && !d.placas && !d.horaSalida && !anterior.fecha) return;
    localStorage.setItem('wms_borrador_bitacora', JSON.stringify(d));
  }catch(e){}
}
function cargarBorradorBitacora(){
  try{
    var b=JSON.parse(localStorage.getItem('wms_borrador_bitacora')||'null');if(!b)return false;
    function set(id,val){var el=document.getElementById(id);if(el && val!==undefined && val!==null) el.value=val;}
    set('bFecha',b.fecha);set('bOperador',b.operador);set('bPlacas',b.placas);set('bKmSalida',b.kmSalida);set('bCombSalida',b.combSalida);set('bCliente',b.cliente);set('bRemisiones',b.remisiones);set('bHoraSalida',b.horaSalida);set('bHoraLlegada',b.horaLlegada);set('bHoraSalidaCliente',b.horaSalidaCliente);set('bHoraAlmacen',b.horaAlmacen);set('bKmFinal',b.kmFinal);set('bCombFinal',b.combFinal);set('bComentarios',b.comentarios);
    fotosBitacoraSalida=b.fotosSalida||[];fotosBitacoraDescarga=b.fotosDescarga||[];fotosBitacoraFirmadas=b.fotosFirmadas||[];fotosBitacoraEvidencia=b.fotosEvidencia||[];
    renderFotosBitacora('salida');renderFotosBitacora('descarga');renderFotosBitacora('firmadas');renderFotosBitacora('evidencia');
    return true;
  }catch(e){return false;}
}
function limpiarBorradorBitacora(){try{localStorage.removeItem('wms_borrador_bitacora');}catch(e){}}
function renderFotosBitacora(tipo){
  var mapa={salida:{arr:'fotosBitacoraSalida',box:'previewBSalida'},descarga:{arr:'fotosBitacoraDescarga',box:'previewBDescarga'},firmadas:{arr:'fotosBitacoraFirmadas',box:'previewBFirmadas'},evidencia:{arr:'fotosBitacoraEvidencia',box:'previewBEvidencia'}};
  var cfg=mapa[tipo];if(!cfg)return;
  var pv=document.getElementById(cfg.box);if(!pv)return;pv.innerHTML='';
  var arr = tipo==='salida'?fotosBitacoraSalida:tipo==='descarga'?fotosBitacoraDescarga:tipo==='firmadas'?fotosBitacoraFirmadas:fotosBitacoraEvidencia;
  arr.forEach(function(data,idx){
    var wrap=document.createElement('div');wrap.className='foto-item';
    var img=document.createElement('img');img.src=data;img.className='preview-foto';
    var btn=document.createElement('button');btn.className='btn-borrar-foto';btn.innerHTML='×';btn.type='button';
    btn.onclick=function(){
      if(tipo==='salida')fotosBitacoraSalida.splice(idx,1);
      if(tipo==='descarga')fotosBitacoraDescarga.splice(idx,1);
      if(tipo==='firmadas')fotosBitacoraFirmadas.splice(idx,1);
      if(tipo==='evidencia')fotosBitacoraEvidencia.splice(idx,1);
      renderFotosBitacora(tipo);guardarBorradorBitacora();
    };
    wrap.appendChild(img);wrap.appendChild(btn);pv.appendChild(wrap);
  });
}
function guardarFaseBitacora(fase){
  var d=getDatosBitacoraPantalla();
  d.fotosSalida=fotosBitacoraSalida; d.fotosDescarga=fotosBitacoraDescarga; d.fotosFirmadas=fotosBitacoraFirmadas; d.fotosEvidencia=fotosBitacoraEvidencia;
  d.ultimaFase=fase; d.actualizado=new Date().toISOString();
  try{localStorage.setItem('wms_borrador_bitacora', JSON.stringify(d));}catch(e){}
  if(fase==='salida'){
    if(!d.operador||!d.placas){alert('Por favor, llena Operador y Placas antes de Guardar Salida.');return;}
    if(!d.horaSalida){alert('Por favor, primero pica MARCAR HORA de salida.');return;}
  }
  if(fase==='llegada' && !d.horaLlegada){alert('Por favor, primero pica MARCAR HORA de llegada.');return;}
  if(fase==='regreso' && !d.horaAlmacen){alert('Por favor, primero pica MARCAR HORA de llegada al almacén.');return;}
  if(fase==='ruta'){
    // Guardado final en el libro de bitácora
    var libro=[];try{libro=JSON.parse(localStorage.getItem('wms_libro_bitacora')||'[]');}catch(e){libro=[];}
    d.guardadoFinal=new Date().toISOString();
    libro.push(d);
    try{localStorage.setItem('wms_libro_bitacora', JSON.stringify(libro));}catch(e){alert('Ruta guardada, pero las fotos pesan mucho para este dispositivo.');}
    alert('✅ ¡Listo! Ruta guardada completa.');
    // No borramos el borrador hasta que el operador le dé LIMPIAR, así si se cierra, sigue ahí
    show('p4');return;
  }
  var nombre={salida:'SALIDA',llegada:'LLEGADA',salidaCliente:'SALIDA CON CLIENTE',regreso:'REGRESO',ruta:'RUTA'}[fase]||fase;
  alert('✅ '+nombre+' guardada. Si se cierra la app, sigue ahí.');
}
function limpiarBitacora(){
  if(!confirm('¿Deseas limpiar todo y empezarlo de nuevo? Esto borra la ruta en curso.')) return;
  limpiarBorradorBitacora();
  fotosBitacoraSalida=[];fotosBitacoraDescarga=[];fotosBitacoraFirmadas=[];fotosBitacoraEvidencia=[];
  document.querySelectorAll('#p-bitacora input, #p-bitacora textarea, #p-bitacora select').forEach(function(e){e.value='';});
  ['previewBSalida','previewBDescarga','previewBFirmadas','previewBEvidencia'].forEach(function(id){var el=document.getElementById(id);if(el)el.innerHTML='';});
  alert('¡Listo! Ya quedó limpia, puedes empezarla de nuevo.');
}
function renderLibroBitacora(){
  var box=document.getElementById('libroBitacora');if(!box)return;box.innerHTML='';
  var libro=[];try{libro=JSON.parse(localStorage.getItem('wms_libro_bitacora')||'[]');}catch(e){libro=[];}
  if(!libro.length){box.innerHTML='<div class="card"><p>Aún no hay bitácoras guardadas.</p></div>';return;}
  libro.slice().reverse().forEach(function(r){
    var d=document.createElement('div');d.className='card';
    d.innerHTML='<b>'+(r.fecha||'')+'</b> • '+(r.operador||'')+' • Placas '+(r.placas||'')+'<br><span style="font-size:13px">Cliente: '+(r.cliente||'')+'</span><br><span style="font-size:13px">Salida: '+(r.horaSalida||'-')+' • Llegada cliente: '+(r.horaLlegada||'-')+' • Salida cliente: '+(r.horaSalidaCliente||'-')+' • Almacén: '+(r.horaAlmacen||'-')+'</span><br><span style="font-size:13px">Km: '+(r.kmSalida||'')+' → '+(r.kmFinal||'')+' • Comb: '+(r.combSalida||'')+' → '+(r.combFinal||'')+'</span><br><span style="font-size:12px;opacity:.8">'+(r.comentarios||'')+'</span><br><span style="font-size:12px">Fotos: Salida '+(r.fotosSalida?r.fotosSalida.length:0)+' • Descarga '+(r.fotosDescarga?r.fotosDescarga.length:0)+' • Firmadas '+(r.fotosFirmadas?r.fotosFirmadas.length:0)+' • Evidencia '+(r.fotosEvidencia?r.fotosEvidencia.length:0)+'</span>';
    box.appendChild(d);
  });
}
// Galería de bitácora - igual que fotosFinales, pero a su lugar
try{document.getElementById('bFotoSalida').addEventListener('change',function(e){var files=Array.from(e.target.files||[]);files.slice(0,5).forEach(function(f){var r=new FileReader();r.onload=function(){fotosBitacoraSalida.push(r.result);renderFotosBitacora('salida');guardarBorradorBitacora();};r.readAsDataURL(f)});document.getElementById('bFotoSalida').value='';});}catch(e){}
try{document.getElementById('bFotoDescarga').addEventListener('change',function(e){var files=Array.from(e.target.files||[]);files.slice(0,10).forEach(function(f){var r=new FileReader();r.onload=function(){fotosBitacoraDescarga.push(r.result);renderFotosBitacora('descarga');guardarBorradorBitacora();};r.readAsDataURL(f)});document.getElementById('bFotoDescarga').value='';});}catch(e){}
try{document.getElementById('bFotoFirmadas').addEventListener('change',function(e){var files=Array.from(e.target.files||[]);files.slice(0,10).forEach(function(f){var r=new FileReader();r.onload=function(){fotosBitacoraFirmadas.push(r.result);renderFotosBitacora('firmadas');guardarBorradorBitacora();};r.readAsDataURL(f)});document.getElementById('bFotoFirmadas').value='';});}catch(e){}
try{document.getElementById('bFotoEvidencia').addEventListener('change',function(e){var files=Array.from(e.target.files||[]);files.slice(0,10).forEach(function(f){var r=new FileReader();r.onload=function(){fotosBitacoraEvidencia.push(r.result);renderFotosBitacora('evidencia');guardarBorradorBitacora();};r.readAsDataURL(f)});document.getElementById('bFotoEvidencia').value='';});}catch(e){}

// ===== INICIO =====
try{
  var sesOp=JSON.parse(localStorage.getItem('wms_sesion_operador')||'null');
  if(sesOp && sesOp.nombre){ window.sesionActiva=true; operadorActual={nombre:sesOp.nombre, usuario:sesOp.usuario||''}; try{document.getElementById('nombreEmpresa').innerText=sesOp.nombre;}catch(e){} setTimeout(function(){ show('p4'); }, 200); }
}catch(e){}
try{document.getElementById('btnAdmin').addEventListener('click',function(){show('p2-admin')});}catch(e){}
try{document.getElementById('pass1').addEventListener('input', validarPass);document.getElementById('pass2').addEventListener('input', validarPass);}catch(e){}
try{cargarDatosGuardados();cargarUsuarios();actualizarContadoresEquipos();aplicarLogo();}catch(e){}
