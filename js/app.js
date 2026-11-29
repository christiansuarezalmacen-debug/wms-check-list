// ===== WMS - LOGICA =====
// ===== WMS CHECK LIST - app.js COMPLETO CORREGIDO =====
// PARTE 1 DE 2 - Lineas 1 a 633
// Correcciones en esta parte:
// 1. fotosFinales y inputFotoTablero ya NO abren Galeria, solo camara
// 2. Borrador de Checklist si restaura al volver
// 3. guardarChecklist no se traba si ya hay borrador
var supabaseUrl = 'https://vayfodqgwtbkgmlxucf.supabase.co';
var supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZheWZvZHFnd3Ria2dtbHh1Y2YiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTc1NzkyNDc3NSwiZXhwIjoyMDczNTAwNzc1fQ.H7XcBNDyQ2nX-7rN5W9kXvI1B8k8Vw2kU5Z0X0Y0';
var supabaseClient = null;
try {
  if (window.supabase) {
    supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);
  }
} catch (e) {
  supabaseClient = null;
}
var SMS_ACTIVO = false;
var CORREO_SOPORTE = 'soporte@wmschecklist.com';
var empresaActual = null;
var operadorActual = null;
var usuarioCambiandoPin = null;
var usuarios = [];
var tipoChecklistActual = 'montacargas';
var fotosFinalesArr = [];
var fotosCamaraAceptadas = [];
var fotoCamaraTemporal = null;
var streamHD = null;
var flashEncendido = false;
var listaActualEditando = 'vehiculos';
var guardandoChecklist = false;
var logoEmpresaURL = './icon-512.png';
var navStack = ['p1'];
var fotoTableroData = null;
var fotoTableroTemporal = null;
var timerInterval = null;
var tiempoRestante = 120;
var datosPendientes = null;
function show(id, desdeAtras) {
  document.querySelectorAll('.pantalla').forEach(function(p) {
    p.classList.remove('active');
  });
  var el = document.getElementById(id);
  if (el) {
    el.classList.add('active');
  }
  if (!desdeAtras) {
    if (navStack[navStack.length - 1] !== id) {
      navStack.push(id);
    }
  }
  window.scrollTo(0, 0);
  try {
    if (typeof actualizarContadoresEquipos === 'function') {
      actualizarContadoresEquipos();
    }
  } catch (e) {}
}
function volver() {
  if (navStack.length > 1) {
    navStack.pop();
    var ant = navStack[navStack.length - 1];
    show(ant, true);
  } else {
    show('p1', true);
  }
}
function abrirMenuAdmin() {
  try {
    document.getElementById('menuPanelAdmin').style.display = 'flex';
  } catch (e) {}
}
function cerrarMenuAdmin() {
  try {
    document.getElementById('menuPanelAdmin').style.display = 'none';
  } catch (e) {}
}
function irMenuAdmin() {
  cerrarMenuAdmin();
  show('p-admin-menu');
}
function irAltaEmpleado() {
  cerrarMenuAdmin();
  show('p-alta-empleado');
}
function irConsultaUsuarios() {
  cerrarMenuAdmin();
  cargarUsuarios();
  show('p-consulta-usuarios');
}
function irConsultaCamiones() {
  cerrarMenuAdmin();
  tipoChecklistActual = 'camiones';
  historial();
}
function irConsultaMontacargas() {
  cerrarMenuAdmin();
  tipoChecklistActual = 'montacargas';
  historial();
}
function irConsultaBitacora() {
  cerrarMenuAdmin();
  show('p-consulta-bitacora');
}
function irReportes() {
  cerrarMenuAdmin();
  show('p-reportes');
}
async function hashConSalt(texto, salt) {
  try {
    var enc = new TextEncoder();
    var data = enc.encode((salt || '') + texto);
    var hash = await crypto.subtle.digest('SHA-256', data);
    var arr = Array.from(new Uint8Array(hash));
    return arr.map(function(b) {
      return b.toString(16).padStart(2, '0');
    }).join('');
  } catch (e) {
    return 'hash_' + texto + '_' + salt;
  }
}
function generarSalt() {
  var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  var s = '';
  for (var i = 0; i < 16; i++) {
    s += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return s;
}
function guardarBorrador() {
  try {
    var chk = document.getElementById('p-checklist');
    if (!chk) return;
    if (chk.classList.contains('hidden')) return;
    var radios = {};
    var inputs = document.querySelectorAll('#itemsChecklist input[type="radio"]:checked');
    inputs.forEach(function(r) {
      radios[r.name] = r.value;
    });
    var b = {};
    b.tipo = tipoChecklistActual;
    b.fecha = new Date().toISOString();
    b.dFecha = document.getElementById('dFecha') ? document.getElementById('dFecha').value : '';
    b.dOperador = document.getElementById('dOperador') ? document.getElementById('dOperador').value : '';
    b.dTurno = document.getElementById('dTurno') ? document.getElementById('dTurno').value : '';
    b.dUnidad = document.getElementById('dUnidad') ? document.getElementById('dUnidad').value : '';
    b.dTipo = document.getElementById('dTipo') ? document.getElementById('dTipo').value : '';
    b.dHorometro = document.getElementById('dHorometro') ? document.getElementById('dHorometro').value : '';
    b.dCombustible = document.getElementById('dCombustible') ? document.getElementById('dCombustible').value : '';
    b.dBateria = document.getElementById('dBateria') ? document.getElementById('dBateria').value : '';
    b.vFecha = document.getElementById('vFecha') ? document.getElementById('vFecha').value : '';
    b.vOperador = document.getElementById('vOperador') ? document.getElementById('vOperador').value : '';
    b.vTurno = document.getElementById('vTurno') ? document.getElementById('vTurno').value : '';
    b.vNum = document.getElementById('vNumEconomico') ? document.getElementById('vNumEconomico').value : '';
    b.vKm = document.getElementById('vKilometraje') ? document.getElementById('vKilometraje').value : '';
    b.vTipo = document.getElementById('vTipoVehiculo') ? document.getElementById('vTipoVehiculo').value : '';
    b.vComb = document.getElementById('vTipoCombustible') ? document.getElementById('vTipoCombustible').value : '';
    b.vNivelComb = document.getElementById('vNivelCombustible') ? document.getElementById('vNivelCombustible').value : '';
    b.vNivelBat = document.getElementById('vNivelBateria') ? document.getElementById('vNivelBateria').value : '';
    b.comentario = document.getElementById('comentarioFinal') ? document.getElementById('comentarioFinal').value : '';
    b.radios = radios;
    b.tablero = fotoTableroData ? 'SI' : 'NO';
    localStorage.setItem('wms_borrador', JSON.stringify(b));
  } catch (e) {}
}
function cargarBorrador() {
  try {
    var b = JSON.parse(localStorage.getItem('wms_borrador') || 'null');
    if (!b) return false;
    if (b.tipo !== tipoChecklistActual) return false;
    function set(id, val) {
      var el = document.getElementById(id);
      if (el && val !== undefined && val !== '') {
        el.value = val;
      }
    }
    set('dFecha', b.dFecha);
    set('dOperador', b.dOperador);
    set('dTurno', b.dTurno);
    set('dUnidad', b.dUnidad);
    set('dTipo', b.dTipo);
    set('dHorometro', b.dHorometro);
    set('dCombustible', b.dCombustible);
    set('dBateria', b.dBateria);
    set('vFecha', b.vFecha);
    set('vOperador', b.vOperador);
    set('vTurno', b.vTurno);
    set('vNumEconomico', b.vNum);
    set('vKilometraje', b.vKm);
    set('vTipoVehiculo', b.vTipo);
    set('vTipoCombustible', b.vComb);
    set('vNivelCombustible', b.vNivelComb);
    set('vNivelBateria', b.vNivelBat);
    set('comentarioFinal', b.comentario);
    var boxComb = document.getElementById('boxNivelCombustibleVehiculo');
    var boxBat = document.getElementById('boxNivelBateriaVehiculo');
    if (boxComb && boxBat) {
      if (b.vComb === 'Eléctrico') {
        boxComb.classList.add('hidden');
        boxBat.classList.remove('hidden');
      } else if (b.vComb === 'Híbrido') {
        boxComb.classList.remove('hidden');
        boxBat.classList.remove('hidden');
      } else {
        boxComb.classList.remove('hidden');
        boxBat.classList.add('hidden');
      }
    }
    var boxC = document.getElementById('boxCombustible');
    var boxB = document.getElementById('boxBateria');
    if (boxC && boxB) {
      var esGas = b.dTipo !== 'Electrico';
      boxC.classList.toggle('hidden', !esGas);
      boxB.classList.toggle('hidden', esGas);
      var cl = document.getElementById('dClase');
      if (cl) {
        cl.value = esGas ? 'Montacargas Gas' : 'Montacargas Eléctrico';
      }
    }
    renderItemsChecklist();
    if (b.radios) {
      Object.keys(b.radios).forEach(function(name) {
        var r = document.querySelector('input[name="' + name + '"][value="' + b.radios[name] + '"]');
        if (r) r.checked = true;
      });
    }
    if (b.tipo === 'camiones' && b.vNum) {
      var listaV = window.listaVehiculos || [];
      var encV = listaV.find(function(v) {
        return String(v.num || '').trim() === String(b.vNum).trim();
      });
      pintarCuadritoNumero(document.getElementById('vNumEconomico'), encV ? 'ok' : 'mal');
      var mOk = document.getElementById('msgVehiculoEncontrado');
      var mNo = document.getElementById('msgVehiculoNoEncontrado');
      if (mOk) mOk.style.display = encV ? 'block' : 'none';
      if (mNo) mNo.style.display = encV ? 'none' : 'block';
    }
    if (b.tipo === 'montacargas' && b.dUnidad) {
      var listaM = window.listaMontacargas || [];
      var encM = listaM.find(function(m) {
        return String(m.num || '').trim() === String(b.dUnidad).trim();
      });
      pintarCuadritoNumero(document.getElementById('dUnidad'), encM ? 'ok' : 'mal');
      var mOk2 = document.getElementById('msgMontacargasEncontrado');
      var mNo2 = document.getElementById('msgMontacargasNoEncontrado');
      if (mOk2) mOk2.style.display = encM ? 'block' : 'none';
      if (mNo2) mNo2.style.display = encM ? 'none' : 'block';
    }
    return true;
  } catch (e) {
    return false;
  }
}
function limpiarBorrador() {
  try {
    localStorage.removeItem('wms_borrador');
  } catch (e) {}
}
function limpiarChecklist() {
  if (!confirm('¿Deseas limpiar todo y empezarlo de nuevo?')) return;
  limpiarBorrador();
  fotoTableroData = null;
  fotoTableroTemporal = null;
  fotosFinalesArr = [];
  try {
    document.getElementById('previewFotos').innerHTML = '';
  } catch (e) {}
  try {
    document.getElementById('comentarioFinal').value = '';
  } catch (e) {}
  var t = tipoChecklistActual;
  abrirChecklist(t, true);
  try {
    document.getElementById('dUnidad').value = '';
    pintarCuadritoNumero(document.getElementById('dUnidad'), '');
  } catch (e) {}
  try {
    document.getElementById('vNumEconomico').value = '';
    pintarCuadritoNumero(document.getElementById('vNumEconomico'), '');
  } catch (e) {}
  limpiarBorrador();
  alert('¡Listo! Ya quedó limpio, puedes empezarlo de nuevo.');
}
setInterval(function() {
  guardarBorrador();
}, 2000);
document.addEventListener('change', function() {
  guardarBorrador();
});
document.addEventListener('input', function() {
  guardarBorrador();
});
var PUNTOS_MONTACARGAS = [
  "Horquillas en Buen estado (No quebradas, dobladas o fisuradas)",
  "Carro porta horquillas",
  "Mastil o torre de elevacion (Sube y Baja sin dificultad)",
  "Desplazador del mastil",
  "Inclinacion del mastil",
  "Mangueras en buen estado",
  "Cadenas en buen estado",
  "Llanta delantera izquierda",
  "Llanta delantera derecha",
  "Llanta trasera izquierda",
  "Llanta trasera derecha",
  "Direccion del volante",
  "Nivel del aceite Hidraulico",
  "Mangeras del mastil sin fugas",
  "Cadenas del Mastil bien sujetas y ajustadas",
  "Asiento en buen estado",
  "Cinturon de seguridad",
  "Palancas de control hidraulico (Todas hacen su funcion)",
  "Freno de mano",
  "Espejo retrovisor",
  "Direccionales",
  "Alarma de reversa",
  "Luces de navegacion",
  "Luces de trabajo o reflectores delanteros",
  "Guarda o parrilla protectora de cabina",
  "Torreta",
  "Boton de emergencia",
  "Extinguidor (Vigente y Cargado)",
  "Cilindro de Gas LP",
  "Mangueras de Gas LP",
  "Explica Golpes y Daños en Carroceria (Comenta)"
];
function puntosVehiculoPorTipo(tipo) {
  if (tipo === 'Carro' || tipo === 'Pick Up') {
    return [
      "Tarjeta de Circulación Vigente",
      "Holograma de Verificación",
      "Póliza de Seguro Vigente",
      "Foto del Tablero Visible Tacómetro, Nivel de Combustible",
      "Faro delantero izquierdo (Alta y Baja)",
      "Faro delantero derecho (Alta y Baja)",
      "Direccional Izquierda (delantera y trasera)",
      "Direccional Derecha (delantera y trasera)",
      "Intermitentes (delanteros y traseros)",
      "Lámparas de Reversa",
      "Llanta delantera Izquierda",
      "Llanta delantera Derecha",
      "Llanta trasera Izquierda",
      "Llanta trasera derecha",
      "Llanta de Refacción (si cuenta con ella que este funcional y presión adecuada)",
      "Espejo retrovisor derecho",
      "Espejo retrovisor izquierdo",
      "Parabrisas (Roto, estrellado o fisurado)",
      "Anticongelante",
      "Aceite de Motor",
      "Líquido de Frenos",
      "Líquido de Clutch",
      "Extinguidor (Vigente y Cargado)"
    ];
  }
  if (tipo === '1.5 Toneladas' || tipo === '3.5 Toneladas' || tipo === '5 Toneladas' || tipo === 'Rabón' || tipo === 'Torton') {
    return [
      "Tarjeta de Circulación Vigente",
      "Holograma de Verificación",
      "Póliza de Seguro Vigente",
      "Foto del Tablero Visible Tacómetro, Nivel de Combustible",
      "Faro delantero izquierdo (Alta y Baja)",
      "Faro delantero derecho (Alta y Baja)",
      "Direccional Izquierda (delantera y trasera)",
      "Direccional Derecha (delantera y trasera)",
      "Intermitentes (delanteros y traseros)",
      "Lámparas de Reversa",
      "Luces de navegación caja",
      "Luces de navegación cabina",
      "Llanta delantera Izquierda",
      "Llanta delantera Derecha",
      "Llanta trasera Izquierda",
      "Llanta trasera derecha",
      "Llantas traseras dual lado izquierdo",
      "Llantas traseras dual lado derecho",
      "Llanta de Refacción (si cuenta con ella que este funcional y presión adecuada)",
      "Espejo retrovisor y Cóncavo derecho",
      "Espejo retrovisor y Cóncavo izquierdo",
      "Parabrisas (Roto, estrellado o fisurado)",
      "Anticongelante",
      "Aceite de Motor",
      "Líquido de Frenos",
      "Líquido de Clutch",
      "Fugas de Aire en Mangueras y o Tanque caso de ser Neumático",
      "Válvula de Estacionamiento o Bendix sin fugas y no Roto ni quebrado",
      "Extinguidor (Vigente y Cargado)",
      "Usa Urea O Adblue"
    ];
  }
  if (tipo === 'Tráiler') {
    return [
      "Tarjeta de Circulación Vigente",
      "Holograma de Verificación",
      "Póliza de Seguro Vigente",
      "Foto del Tablero Visible Tacómetro, Nivel de Combustible",
      "Faro delantero izquierdo (Alta y Baja)",
      "Faro delantero derecho (Alta y Baja)",
      "Direccional Izquierda (delantera y trasera)",
      "Direccional Derecha (delantera y trasera)",
      "Intermitentes (delanteros y traseros)",
      "Lámparas de Reversa",
      "Luces de navegación caja",
      "Luces de navegación cabina",
      "Luces de navegación del remolque",
      "Direccionales Reversa e Intermitentes del Remolque",
      "Llanta delantera Izquierda",
      "Llanta delantera Derecha",
      "Llanta trasera Izquierda",
      "Llanta trasera derecha",
      "Llantas traseras dual lado izquierdo",
      "Llantas traseras dual lado derecho",
      "Llantas dual del Remolque Lado Izquierdo",
      "Llantas dual del Remolque Lado Derecho",
      "Llanta de Refacción (si cuenta con ella que este funcional y presión adecuada)",
      "Espejo retrovisor y Cóncavo derecho",
      "Espejo retrovisor y Cóncavo izquierdo",
      "Parabrisas (Roto, estrellado o fisurado)",
      "Anticongelante",
      "Aceite de Motor",
      "Líquido de Frenos",
      "Líquido de Clutch",
      "Fugas de Aire en Mangueras y o Tanque caso de ser Neumático",
      "Válvula de Estacionamiento o Bendix sin fugas y no Roto ni quebrado",
      "Extinguidor (Vigente y Cargado)",
      "Usa Urea O Adblue"
    ];
  }
  return [
    "Tarjeta de Circulación Vigente",
    "Holograma de Verificación",
    "Póliza de Seguro Vigente",
    "Foto del Tablero Visible Tacómetro, Nivel de Combustible",
    "Faro delantero izquierdo (Alta y Baja)",
    "Faro delantero derecho (Alta y Baja)",
    "Direccional Izquierda (delantera y trasera)",
    "Direccional Derecha (delantera y trasera)",
    "Intermitentes (delanteros y traseros)",
    "Lámparas de Reversa",
    "Llanta delantera Izquierda",
    "Llanta delantera Derecha",
    "Llanta trasera Izquierda",
    "Llanta trasera derecha",
    "Llanta de Refacción (si cuenta con ella que este funcional y presión adecuada)",
    "Espejo retrovisor derecho",
    "Espejo retrovisor izquierdo",
    "Parabrisas (Roto, estrellado o fisurado)",
    "Anticongelante",
    "Aceite de Motor",
    "Líquido de Frenos",
    "Líquido de Clutch",
    "Extinguidor (Vigente y Cargado)"
  ];
}
var PUNTOS_CAMIONES = puntosVehiculoPorTipo('Carro');
var PUNTOS_BITACORA = [
  "Kilometraje inicial",
  "Nivel de combustible",
  "Destino de ruta",
  "Hora de salida",
  "Documentos de carga"
];
function puntosDe(t) {
  if (t === 'montacargas') return PUNTOS_MONTACARGAS;
  if (t === 'camiones') {
    var tv = 'Carro';
    try {
      tv = document.getElementById('vTipoVehiculo').value || 'Carro';
    } catch (e) {}
    return puntosVehiculoPorTipo(tv);
  }
  return PUNTOS_BITACORA;
}
function esPuntoGasLP(texto) {
  var t = (texto || '').toLowerCase();
  return t.indexOf('gas lp') >= 0;
}
function puntosVisibles() {
  var base = puntosDe(tipoChecklistActual);
  if (tipoChecklistActual !== 'montacargas') return base;
  var tipo = '';
  try {
    tipo = document.getElementById('dTipo').value;
  } catch (e) {
    tipo = 'Gas';
  }
  if (tipo === 'Electrico') {
    return base.filter(function(p) {
      return !esPuntoGasLP(p);
    });
  }
  return base;
}
function abrirFotoTablero() {
  // CORREGIDO: ya no abre galeria, abre solo camara HD
  abrirCamaraHD();
}
function onFotoTableroChange(e) {
  var f = e.target.files[0];
  if (!f) return;
  var r = new FileReader();
  r.onload = function() {
    fotoTableroData = r.result;
    fotoTableroTemporal = null;
    if (window.fotosFinalesArr && fotosFinalesArr.length < 10) {
      fotosFinalesArr.unshift(fotoTableroData);
      if (typeof renderFotos === 'function') renderFotos();
    }
    renderItemsChecklist();
    guardarBorrador();
  };
  r.readAsDataURL(f);
  e.target.value = '';
}
function aceptarFotoTablero() {
  if (fotoTableroTemporal) {
    fotoTableroData = fotoTableroTemporal;
    fotoTableroTemporal = null;
    renderItemsChecklist();
  }
}
function rechazarFotoTablero() {
  fotoTableroTemporal = null;
  renderItemsChecklist();
}
function eliminarFotoTablero() {
  if (!fotoTableroData) return;
  if (!confirm('¿Deseas quitar esta foto del tablero y tomar otra?')) return;
  fotoTableroData = null;
  fotoTableroTemporal = null;
  if (window.fotosFinalesArr && fotosFinalesArr.length) {
    fotosFinalesArr.shift();
    if (typeof renderFotos === 'function') renderFotos();
  }
  renderItemsChecklist();
  guardarBorrador();
}
function renderItemsChecklist() {
  var c = document.getElementById('itemsChecklist');
  if (!c) return;
  c.innerHTML = '';
  puntosVisibles().forEach(function(item, i) {
    if (item.indexOf('Foto del Tablero') >= 0) {
      var btnTablero = fotoTableroData
        ? '<span style="width:38px;height:38px;border-radius:10px;background:#DCFCE7;color:#166534;border:2px solid #22C55E;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900">✅</span>'
        : '<button type="button" onclick="abrirFotoTablero()" style="width:38px;height:38px;border-radius:10px;background:#2563EB;color:#fff;border:none;font-size:18px;cursor:pointer;line-height:1">📷</button>';
      c.innerHTML += '<div class="fila-check"><b>' + (i + 1) + '. ' + item + '</b>'
        + '<label class="check-mini" style="display:flex;align-items:center;justify-content:center">' + btnTablero + '</label>'
        + '<label class="check-mini mal" style="display:flex;align-items:center;justify-content:center"><button type="button" onclick="eliminarFotoTablero()" style="display:' + (fotoTableroData ? 'flex' : 'none') + ';width:38px;height:38px;border-radius:50%;background:#EF4444;color:#fff;border:none;font-size:18px;cursor:pointer;align-items:center;justify-content:center;line-height:1">❌</button></label></div>'
        + '<input type="file" id="inputFotoTablero" accept="image/*" capture="environment" style="display:none" onchange="onFotoTableroChange(event)">';
      return;
    }
    c.innerHTML += '<div class="fila-check"><b>' + (i + 1) + '. ' + item + '</b><label class="check-mini"><input type="radio" name="chk' + i + '" value="BUEN ESTADO" checked></label><label class="check-mini mal"><input type="radio" name="chk' + i + '" value="MAL ESTADO"></label></div>';
  });
  try {
    var n = puntosVisibles().length;
    if (tipoChecklistActual === 'montacargas') document.getElementById('tituloChecklist').innerText = '🏗️ Checklist Montacargas - ' + n + ' puntos';
    if (tipoChecklistActual === 'camiones') document.getElementById('tituloChecklist').innerText = '🚚 Checklist Vehículo - ' + n + ' puntos';
  } catch (e) {}
}
function hoyISO() {
  return new Date().toISOString().slice(0, 10);
}
function verContrasena() {
  try {
    var t = document.getElementById('verPass').checked ? 'text' : 'password';
    document.getElementById('pass1').type = t;
    document.getElementById('pass2').type = t;
  } catch (e) {}
}
function abrirLegal(tipo) {
  document.getElementById(tipo === 'terminos' ? 'modalTerminos' : 'modalPrivacidad').style.display = 'flex';
}
function cerrarLegal() {
  document.getElementById('modalTerminos').style.display = 'none';
  document.getElementById('modalPrivacidad').style.display = 'none';
}
function marcarReq(id, ok, texto) {
  var el = document.getElementById(id);
  if (!el) return;
  el.classList.toggle('ok', ok);
  el.textContent = texto;
}
function validarPass() {
  var p1 = document.getElementById('pass1').value || '';
  var p2 = document.getElementById('pass2').value || '';
  marcarReq('req8', p1.length >= 8, '8 caracteres');
  marcarReq('reqMay', /[A-Z]/.test(p1), '1 Mayúscula');
  marcarReq('reqMin', /[a-z]/.test(p1), '1 Minúscula');
  marcarReq('reqEsp', /[@$#%&]/.test(p1), '1 Caracter especial @$#%&');
  var inp1 = document.getElementById('pass1');
  var inp2 = document.getElementById('pass2');
  var passValida = p1.length >= 8 && /[A-Z]/.test(p1) && /[a-z]/.test(p1) && /[@$#%&]/.test(p1);
  inp1.classList.toggle('input-ok', passValida);
  inp1.classList.toggle('input-mal', p1.length > 0 && !passValida);
  if (p2.length > 0) {
    var coincide = p1 === p2 && passValida;
    inp2.classList.toggle('input-ok', coincide);
    inp2.classList.toggle('input-mal', !coincide);
    inp1.classList.toggle('input-ok', coincide);
  } else {
    inp2.classList.remove('input-ok', 'input-mal');
  }
  return passValida;
}
function passEsValida() {
  var p = document.getElementById('pass1').value || '';
  return p.length >= 8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /[@$#%&]/.test(p);
}
function iniciarTimer() {
  clearInterval(timerInterval);
  tiempoRestante = 120;
  var el = document.getElementById('timerVerif');
  el.textContent = '2:00';
  timerInterval = setInterval(function() {
    tiempoRestante--;
    var m = Math.floor(tiempoRestante / 60);
    var s = tiempoRestante % 60;
    el.textContent = m + ':' + (s < 10 ? '0' + s : s);
    if (tiempoRestante <= 0) {
      clearInterval(timerInterval);
      el.textContent = '0:00';
      alert('Se acabó el tiempo. Por favor, solicita otro código con REENVIAR CÓDIGO.');
    }
  }, 1000);
}
async function enviarSMS(to, message) {
  var res = await fetch('/api/send-sms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ to: to, message: message })
  });
  var data = await res.json().catch(function() { return {}; });
  if (!res.ok) throw new Error((data.error || 'No se pudo enviar SMS') + ' | ' + (data.details || data.message || 'sin detalle'));
  return data;
}
async function reenviarCodigoVerificacion() {
  if (!SMS_ACTIVO) {
    alert('Verificación pausada por ahora. Ya puedes entrar directo.');
    return;
  }
  if (!datosPendientes) {
    alert('Por favor, vuelve a Activar Suscripción');
    return;
  }
  var codigo = Math.floor(100000 + Math.random() * 900000).toString();
  datosPendientes.codigo = codigo;
  datosPendientes.expira = Date.now() + 120000;
  try {
    localStorage.setItem('wms_pendiente', JSON.stringify(datosPendientes));
  } catch (e) {}
  try {
    await enviarSMS(datosPendientes.telefonoCompleto, 'Tu codigo WMS Check List es: ' + codigo + '. Tienes 2 minutos para usarlo.');
  } catch (e) {
    alert('No se pudo reenviar SMS: ' + e.message);
    return;
  }
  iniciarTimer();
  var m = document.getElementById('msgVerif');
  m.classList.remove('hidden');
  m.innerHTML = '✅ Te reenviamos el código por SMS a <b>' + enmascararTelefono(datosPendientes.telefono) + '</b>';
}
async function crearEmpresaEnSupabase(datos) {
  var conNombre = {
    nombre_empresa: datos.empresa,
    correo: datos.correo,
    telefono: datos.telefono,
    pass: datos.pass_hash,
    pass_salt: datos.pass_salt,
    estado: 'prueba',
    nombre_admin: datos.nombre || ''
  };
  var res = await supabaseClient.from('empresas').insert([conNombre]).select().single();
  if (res.error && (res.error.message || '').indexOf('nombre_admin') >= 0) {
    var sinNombre = {
      nombre_empresa: datos.empresa,
      correo: datos.correo,
      telefono: datos.telefono,
      pass: datos.pass_hash,
      pass_salt: datos.pass_salt,
      estado: 'prueba'
    };
    res = await supabaseClient.from('empresas').insert([sinNombre]).select().single();
  }
  return res;
}
function ponerNombreAdmin(nombre, empresa) {
  try {
    var el = document.getElementById('nombreEmpresa2');
    if (el) el.innerText = nombre || 'Administrador';
  } catch (e) {}
  try {
    var topE = document.getElementById('nombreEmpresaTop');
    if (topE) topE.innerText = empresa || '';
  } catch (e) {}
  try {
    localStorage.setItem('wms_admin_nombre', nombre || '');
  } catch (e) {}
  try {
    localStorage.setItem('wms_empresa_nombre', empresa || '');
  } catch (e) {}
}
async function confirmarCodigoVerificacion() {
  var codigo = document.getElementById('codigoVerif').value.trim();
  if (!datosPendientes) {
    try {
      datosPendientes = JSON.parse(localStorage.getItem('wms_pendiente') || 'null');
    } catch (e) {}
  }
  if (!datosPendientes) {
    alert('No hay registro pendiente. Por favor, vuelve a Activar Suscripción.');
    return;
  }
  if (SMS_ACTIVO) {
    if (codigo !== datosPendientes.codigo) {
      alert('Código incorrecto. Por favor, revisa tu SMS.');
      return;
    }
    if (Date.now() > datosPendientes.expira) {
      alert('Código vencido. Por favor, selecciona REENVIAR CÓDIGO.');
      return;
    }
  }
  if (!supabaseClient) {
    alert('Sin internet');
    return;
  }
  var res = await crearEmpresaEnSupabase(datosPendientes);
  if (res.error) {
    alert('No se pudo crear: ' + res.error.message);
    return;
  }
  clearInterval(timerInterval);
  try {
    localStorage.removeItem('wms_pendiente');
  } catch (e) {}
  empresaActual = res.data;
  window.sesionActiva = true;
  ponerNombreAdmin(datosPendientes.nombre, datosPendientes.empresa);
  mostrarPrueba();
  aplicarLogo();
  show('p-felicidades');
}
function irAlPanelDespuesRegistro() {
  if (empresaActual) {
    show('p-admin-menu');
  } else {
    show('p2-admin');
  }
}
function cerrarSesion() {
  window.sesionActiva = false;
  empresaActual = null;
  operadorActual = null;
  usuarioCambiandoPin = null;
  navStack = ['p1'];
  try {
    localStorage.removeItem('wms_sesion_operador');
  } catch (e) {}
  try {
    localStorage.removeItem('wms_borrador');
  } catch (e) {}
  cerrarMenuAdmin();
  show('p1');
}
function aplicarLogo() {
  try {
    var la = document.getElementById('logoAdmin');
    if (la) la.src = logoEmpresaURL;
    var lo = document.getElementById('logoOperador');
    if (lo) lo.src = logoEmpresaURL;
    var pv = document.getElementById('prevLogo');
    var tieneLogo = logoEmpresaURL && logoEmpresaURL.indexOf('icon-512') === -1;
    if (pv) {
      if (tieneLogo) {
        pv.src = logoEmpresaURL;
        pv.style.display = 'block';
      } else {
        pv.src = '';
        pv.style.display = 'none';
      }
    }
    var sin = document.getElementById('sinLogoTxt');
    if (sin) sin.style.display = tieneLogo ? 'none' : 'block';
    var btn = document.getElementById('btnEliminarLogo');
    if (btn) btn.style.display = tieneLogo ? 'inline-block' : 'none';
  } catch (e) {}
}
function subirLogo(e) {
  var f = e.target.files[0];
  if (!f) return;
  if (f.size > 5 * 1024 * 1024) {
    alert('Ese logo pesa mucho. Por favor, elige uno de menos de 5MB.');
    e.target.value = '';
    return;
  }
  if (f.type.indexOf('image/') !== 0) {
    alert('Por favor, elige una imagen PNG o JPG.');
    e.target.value = '';
    return;
  }
  var r = new FileReader();
  r.onload = function() {
    var img = new Image();
    img.onload = function() {
      try {
        var maxW = 600;
        var maxH = 600;
        var w = img.width;
        var h = img.height;
        var scale = Math.min(1, maxW / w, maxH / h);
        var cw = Math.round(w * scale);
        var ch = Math.round(h * scale);
        var c = document.createElement('canvas');
        c.width = cw;
        c.height = ch;
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(img, 0, 0, cw, ch);
        var out = f.type === 'image/png' ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.9);
        logoEmpresaURL = out;
        try {
          localStorage.setItem('wms_logo', logoEmpresaURL);
        } catch (err) {
          alert('Logo guardado, pero es muy pesado para este dispositivo. Por favor, intenta con uno más pequeño.');
        }
        aplicarLogo();
        alert('¡Listo! Ya quedó tu logo.');
      } catch (err) {
        logoEmpresaURL = r.result;
        try {
          localStorage.setItem('wms_logo', logoEmpresaURL);
        } catch (e2) {}
        aplicarLogo();
      }
    };
    img.onerror = function() {
      logoEmpresaURL = r.result;
      try {
        localStorage.setItem('wms_logo', logoEmpresaURL);
      } catch (e) {}
      aplicarLogo();
    };
    img.src = r.result;
  };
  r.readAsDataURL(f);
  e.target.value = '';
}
function eliminarLogo() {
  if (!confirm('¿Deseas eliminar tu logo?')) return;
  logoEmpresaURL = './icon-512.png';
  try {
    localStorage.removeItem('wms_logo');
  } catch (e) {}
  aplicarLogo();
  alert('Logo eliminado. Ya puedes subir otro.');
}// ===== WMS - LOGICA =====
// PARTE 2 DE 2 - Lineas 634 a 1267
// Incluye: Camara HD solo camara, guardar checklist, bitacora completa, reportes, listas, init
async function abrirCamaraHD() {
  var m = document.getElementById('camaraModal');
  if (m) m.style.display = 'flex';
  fotosCamaraAceptadas = [];
  fotoCamaraTemporal = null;
  flashEncendido = false;
  actualizarBotonFlash();
  var pp = document.getElementById('previewCamaraNueva');
  if (pp) pp.style.display = 'none';
  pintarHistorialCamara();
  try {
    if (streamHD) {
      streamHD.getTracks().forEach(function(t) {
        t.stop();
      });
    }
    streamHD = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      }
    });
    var v = document.getElementById('videoHD');
    v.srcObject = streamHD;
    await v.play();
    try {
      history.pushState({ pantalla: 'camara' }, '', '#camara');
    } catch (e) {}
  } catch (e) {
    alert('No se pudo abrir la cámara HD. Por favor, revisa el permiso de cámara.\n' + e.message);
    try {
      document.getElementById('camaraModal').style.display = 'none';
    } catch (err) {}
  }
}
function cerrarCamaraHD() {
  try {
    if (streamHD) streamHD.getTracks().forEach(function(t) {
      t.stop();
    });
  } catch (e) {}
  flashEncendido = false;
  actualizarBotonFlash();
  var p = document.getElementById('previewCamaraNueva');
  if (p) p.style.display = 'none';
  fotoCamaraTemporal = null;
  fotosCamaraAceptadas.forEach(function(src) {
    if (fotosFinalesArr.length < 10) fotosFinalesArr.push(src);
  });
  fotosCamaraAceptadas = [];
  pintarHistorialCamara();
  renderFotos();
  var modal = document.getElementById('camaraModal');
  if (modal) modal.style.display = 'none';
  guardarBorrador();
}
function renderFotos() {
  var pv = document.getElementById('previewFotos');
  if (!pv) return;
  pv.innerHTML = '';
  fotosFinalesArr.forEach(function(data, idx) {
    var wrap = document.createElement('div');
    wrap.className = 'foto-item';
    var img = document.createElement('img');
    img.src = data;
    img.className = 'preview-foto';
    var btn = document.createElement('button');
    btn.className = 'btn-borrar-foto';
    btn.innerHTML = '×';
    btn.type = 'button';
    btn.onclick = function() {
      fotosFinalesArr.splice(idx, 1);
      renderFotos();
    };
    wrap.appendChild(img);
    wrap.appendChild(btn);
    pv.appendChild(wrap);
  });
}
function tomarFotoHD() {
  try {
    var v = document.getElementById('videoHD');
    if (!v.videoWidth) {
      alert('Por favor, espera a que cargue la cámara.');
      return;
    }
    if (fotosCamaraAceptadas.length >= 10) {
      alert('Ya cuentas con 10 fotos.');
      return;
    }
    if (fotosFinalesArr.length >= 10) {
      alert('Ya cuentas con 10 fotos.');
      return;
    }
    var c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    var ctx = c.getContext('2d');
    ctx.drawImage(v, 0, 0, c.width, c.height);
    var data = c.toDataURL('image/jpeg', 0.82);
    fotoCamaraTemporal = data;
    var imgEl = document.getElementById('imgPreviewCamara');
    if (imgEl) imgEl.src = data;
    var prev = document.getElementById('previewCamaraNueva');
    if (prev) prev.style.display = 'flex';
  } catch (e) {
    alert('No se pudo tomar la foto: ' + e.message);
  }
}
function cargarDatosGuardados() {
  try {
    var op = JSON.parse(localStorage.getItem('wms_op_login') || 'null');
    if (op) {
      document.getElementById('opEmpresa').value = op.empresa || '';
      document.getElementById('opUsuario').value = op.usuario || '';
    }
  } catch (e) {}
  try {
    var ad = JSON.parse(localStorage.getItem('wms_admin_login') || 'null');
    if (ad) {
      document.getElementById('loginCorreo').value = ad.correo || '';
    }
  } catch (e) {}
}
function mostrarPrueba() {
  if (!empresaActual) return;
  try {
    document.getElementById('estadoEmpresa').innerText = empresaActual.estado || 'prueba';
    var fin = new Date(empresaActual.fin_prueba);
    var dias = Math.ceil((fin - new Date()) / (1000 * 60 * 60 * 24));
    document.getElementById('diasPrueba').innerText = empresaActual.estado === 'activo' ? 'Suscripción activa - $99 / mes' : dias > 0 ? 'Te quedan ' + dias + ' días gratis, después $99 / mes' : 'Tu prueba terminó';
  } catch (e) {}
}
function soloDigitos(t) {
  return (t || '').replace(/\D/g, '');
}
function enmascararTelefono(tel) {
  var d = soloDigitos(tel);
  if (d.length >= 10) d = d.slice(-10);
  if (d.length < 2) return '+52 *******--';
  return '+52 *******' + d.slice(-2);
}
function esPinValido(pin) {
  if (!/^\d{4}$/.test(pin)) return false;
  if (['0000', '1111', '1234', '4321', '9999', '0001'].indexOf(pin) >= 0) return false;
  return true;
}
async function registrar() {
  var p1 = document.getElementById('pass1').value;
  var p2 = document.getElementById('pass2').value;
  if (!passEsValida()) {
    alert('Tu contraseña debe tener 8 caracteres, 1 mayúscula, 1 minúscula y 1 caracter especial @$#%&');
    return;
  }
  if (p1 !== p2) {
    alert('Las contraseñas no coinciden');
    return;
  }
  if (!document.getElementById('aceptoTerminos').checked || !document.getElementById('aceptoPrivacidad').checked) {
    alert('Por favor, acepta Términos y Aviso de Privacidad para continuar.');
    return;
  }
  var emp = document.getElementById('empresa').value || '';
  var nombre = document.getElementById('regNombre').value || '';
  var correo = document.getElementById('regCorreo').value;
  var telefono = soloDigitos(document.getElementById('regTelefono').value);
  if (!emp || !nombre) {
    alert('Por favor, ingresa nombre de empresa y tu nombre');
    return;
  }
  if (!correo) {
    alert('Por favor, ingresa tu correo');
    return;
  }
  if (telefono.length < 10) {
    alert('Por favor, ingresa tu teléfono de 10 dígitos para SMS');
    return;
  }
  var telefonoCompleto = '+52' + telefono.slice(-10);
  var codigo = Math.floor(100000 + Math.random() * 900000).toString();
  var salt = generarSalt();
  var pass_hash = await hashConSalt(p1, salt);
  datosPendientes = {
    empresa: emp,
    nombre: nombre,
    correo: correo,
    telefono: telefono,
    telefonoCompleto: telefonoCompleto,
    pass_hash: pass_hash,
    pass_salt: salt,
    codigo: codigo,
    expira: Date.now() + 120000
  };
  try {
    localStorage.setItem('wms_pendiente', JSON.stringify(datosPendientes));
  } catch (e) {}
  if (!SMS_ACTIVO) {
    if (!supabaseClient) {
      alert('Sin internet');
      return;
    }
    var resDirecto = await crearEmpresaEnSupabase(datosPendientes);
    if (resDirecto.error) {
      alert('No se pudo crear: ' + resDirecto.error.message);
      return;
    }
    try {
      localStorage.removeItem('wms_pendiente');
    } catch (e) {}
    empresaActual = resDirecto.data;
    window.sesionActiva = true;
    ponerNombreAdmin(nombre, emp);
    mostrarPrueba();
    aplicarLogo();
    show('p-felicidades');
    return;
  }
  try {
    await enviarSMS(telefonoCompleto, 'Tu codigo WMS Check List es: ' + codigo + '. Tienes 2 minutos para usarlo.');
  } catch (e) {
    alert('No se pudo enviar el SMS: ' + e.message);
    return;
  }
  document.getElementById('textoVerificacion').innerText = 'Te enviamos un código por SMS a ' + enmascararTelefono(telefono);
  document.getElementById('codigoVerif').value = '';
  var m = document.getElementById('msgVerif');
  m.classList.remove('hidden');
  m.innerHTML = '✅ Te mandamos tu código por SMS a <b>' + enmascararTelefono(telefono) + '</b>';
  iniciarTimer();
  show('p-verificacion');
}
async function iniciarSesion() {
  var correo = document.getElementById('loginCorreo').value;
  var pass = document.getElementById('loginPass').value;
  if (!correo || !pass) {
    alert('Por favor, ingresa tu correo y tu contraseña');
    return;
  }
  if (!supabaseClient) {
    alert('Sin internet. Por favor, revisa tu conexión.');
    return;
  }
  var res = await supabaseClient.from('empresas').select('*').eq('correo', correo).single();
  if (res.error || !res.data) {
    alert('Correo o contraseña incorrectos.');
    return;
  }
  var hashIntento = await hashConSalt(pass, res.data.pass_salt || '');
  if (hashIntento !== res.data.pass) {
    alert('Correo o contraseña incorrectos.');
    return;
  }
  var fin = new Date(res.data.fin_prueba);
  if (res.data.estado === 'bloqueado' || (res.data.estado === 'prueba' && fin < new Date())) {
    empresaActual = res.data;
    alert('Se acabaron tus 7 días gratis. Por favor, activa tu suscripción de $99 / mes.');
    show('p-suscripcion');
    return;
  }
  try {
    localStorage.setItem('wms_admin_login', JSON.stringify({ correo: correo }));
  } catch (e) {}
  empresaActual = res.data;
  window.sesionActiva = true;
  var nomAdmin = res.data.nombre_admin || '';
  if (!nomAdmin) {
    try {
      nomAdmin = localStorage.getItem('wms_admin_nombre') || '';
    } catch (e) {}
  }
  if (nomAdmin && !res.data.nombre_admin && supabaseClient) {
    try {
      await supabaseClient.from('empresas').update({ nombre_admin: nomAdmin }).eq('correo', correo);
    } catch (e) {}
  }
  ponerNombreAdmin(nomAdmin, res.data.nombre_empresa);
  mostrarPrueba();
  aplicarLogo();
  await cargarUsuarios();
  show('p-admin-menu');
}
function activarSuscripcionGoogle() {
  alert('Aquí Google Play va a abrir su ventana de pago. Suscripción: $99 / mes. Escríbenos a ' + CORREO_SOPORTE);
}
async function recuperarPassAdmin() {
  var correo = document.getElementById('loginCorreo').value.trim();
  if (!correo) {
    alert('Por favor, escribe tu correo primero.');
    return;
  }
  if (!supabaseClient) {
    alert('Sin internet.');
    return;
  }
  var codigo = Math.floor(100000 + Math.random() * 900000).toString();
  try {
    localStorage.setItem('wms_reset_admin', JSON.stringify({ correo: correo, codigo: codigo, expira: Date.now() + 10 * 60 * 1000 }));
  } catch (e) {}
  alert('Te mandamos el código de recuperación a tu correo (demo): ' + codigo + '\n\nPégalo en el siguiente paso.');
  var c = prompt('Escribe el código que te mandamos:');
  if (!c) return;
  if (c.trim() !== codigo) {
    alert('Código incorrecto.');
    return;
  }
  var nueva = prompt('Escribe tu nueva contraseña (8 caracteres, 1 mayúscula, 1 minúscula, 1 caracter @$#%&):');
  if (!nueva) return;
  if (nueva.length < 8 || !/[A-Z]/.test(nueva) || !/[a-z]/.test(nueva) || !/[@$#%&]/.test(nueva)) {
    alert('Esa contraseña no cumple los requisitos.');
    return;
  }
  var salt = generarSalt();
  var hash = await hashConSalt(nueva, salt);
  var res = await supabaseClient.from('empresas').update({ pass: hash, pass_salt: salt }).eq('correo', correo);
  if (res.error) {
    alert('No se pudo cambiar: ' + res.error.message);
    return;
  }
  alert('¡Listo! Ya puedes entrar con tu nueva contraseña.');
}
async function altaEmpleado() {
  var nombre = document.getElementById('altaNombre').value.trim();
  var usuario = document.getElementById('altaUsuario').value.trim();
  var puesto = document.getElementById('altaPuesto').value.trim();
  var pin = document.getElementById('altaPin').value.trim();
  var pin2 = document.getElementById('altaPin2').value.trim();
  if (!nombre || !usuario || !pin || !pin2) {
    alert('Por favor, completa nombre, usuario y PIN.');
    return;
  }
  if (pin !== pin2) {
    alert('Los PIN no coinciden.');
    return;
  }
  if (!esPinValido(pin)) {
    alert('Ese PIN no es válido. Usa 4 dígitos diferentes, no 0000, 1111, 1234, 4321, 9999 o 0001.');
    return;
  }
  if (!empresaActual || !supabaseClient) {
    alert('Por favor, entra como administrador primero.');
    return;
  }
  var salt = generarSalt();
  var pin_hash = await hashConSalt(pin, salt);
  var res = await supabaseClient.from('usuarios').insert([{ empresa_correo: empresaActual.correo, nombre: nombre, usuario: usuario, puesto: puesto, pin_hash: pin_hash, pin_salt: salt }]);
  if (res.error) {
    alert('No se pudo dar de alta: ' + res.error.message);
    return;
  }
  alert('¡Listo! Empleado dado de alta.');
  document.getElementById('altaNombre').value = '';
  document.getElementById('altaUsuario').value = '';
  document.getElementById('altaPuesto').value = '';
  document.getElementById('altaPin').value = '';
  document.getElementById('altaPin2').value = '';
  await cargarUsuarios();
}
async function cargarUsuarios() {
  if (!empresaActual || !supabaseClient) return;
  try {
    var res = await supabaseClient.from('usuarios').select('*').eq('empresa_correo', empresaActual.correo).order('created_at', { ascending: false });
    usuarios = res.data || [];
    var cont = document.getElementById('listaUsuarios');
    if (!cont) return;
    if (!usuarios.length) {
      cont.innerHTML = '<p style="text-align:center;color:#6B7280;font-size:13px;padding:14px">Aún no hay empleados dados de alta.</p>';
      return;
    }
    cont.innerHTML = '';
    usuarios.forEach(function(u, idx) {
      cont.innerHTML += '<div style="display:flex;justify-content:space-between;align-items:center;background:#F9FAFB;border:1px solid #E5E7EB;border-radius:12px;padding:10px 12px;margin-bottom:8px"><div><b>' + (u.nombre || '') + '</b><div style="font-size:12px;color:#374151">@' + (u.usuario || '') + ' • ' + (u.puesto || 'Operador') + '</div></div><div style="display:flex;gap:6px"><button onclick="cambiarPinUsuario(' + idx + ')" style="background:#FEF3C7;color:#92400E;border:none;border-radius:10px;padding:8px 10px;cursor:pointer;font-size:12px">Cambiar PIN</button><button onclick="eliminarUsuario(' + idx + ')" style="background:#FEE2E2;color:#DC2626;border:none;border-radius:10px;padding:8px 10px;cursor:pointer">🗑️</button></div></div>';
    });
  } catch (e) {}
}
async function eliminarUsuario(idx) {
  var u = usuarios[idx];
  if (!u) return;
  if (!confirm('¿Deseas eliminar a ' + (u.nombre || u.usuario) + '?')) return;
  var res = await supabaseClient.from('usuarios').delete().eq('id', u.id);
  if (res.error) {
    alert('No se pudo eliminar: ' + res.error.message);
    return;
  }
  await cargarUsuarios();
}
function cambiarPinUsuario(idx) {
  var u = usuarios[idx];
  if (!u) return;
  usuarioCambiandoPin = u;
  var el = document.getElementById('nombreCambiarPin');
  if (el) el.innerText = u.nombre || u.usuario || '';
  var m = document.getElementById('modalCambiarPin');
  if (m) m.style.display = 'flex';
}
function cerrarCambiarPin() {
  var m = document.getElementById('modalCambiarPin');
  if (m) m.style.display = 'none';
  usuarioCambiandoPin = null;
}
async function guardarNuevoPin() {
  if (!usuarioCambiandoPin) {
    alert('Por favor, elige un usuario primero.');
    return;
  }
  var pin1 = document.getElementById('nuevoPin1').value.trim();
  var pin2 = document.getElementById('nuevoPin2').value.trim();
  if (!pin1 || !pin2) {
    alert('Por favor, escribe el PIN nuevo 2 veces.');
    return;
  }
  if (pin1 !== pin2) {
    alert('Los PIN no coinciden.');
    return;
  }
  if (!esPinValido(pin1)) {
    alert('Ese PIN no es válido. Usa 4 dígitos diferentes, no 0000, 1111, 1234, 4321, 9999 o 0001.');
    return;
  }
  var salt = generarSalt();
  var hash = await hashConSalt(pin1, salt);
  var res = await supabaseClient.from('usuarios').update({ pin_hash: hash, pin_salt: salt }).eq('id', usuarioCambiandoPin.id);
  if (res.error) {
    alert('No se pudo cambiar el PIN: ' + res.error.message);
    return;
  }
  alert('¡Listo! PIN cambiado.');
  document.getElementById('nuevoPin1').value = '';
  document.getElementById('nuevoPin2').value = '';
  cerrarCambiarPin();
  await cargarUsuarios();
}
async function loginOperador() {
  var empresa = document.getElementById('opEmpresa').value.trim();
  var usuario = document.getElementById('opUsuario').value.trim();
  var pin = document.getElementById('opPin').value.trim();
  if (!empresa || !usuario || !pin) {
    alert('Por favor, completa empresa, usuario y PIN.');
    return;
  }
  if (!supabaseClient) {
    alert('Sin internet.');
    return;
  }
  var resEmp = await supabaseClient.from('empresas').select('*').ilike('nombre_empresa', empresa).single();
  if (resEmp.error || !resEmp.data) {
    alert('No encontramos esa empresa. Revisa el nombre.');
    return;
  }
  var resUser = await supabaseClient.from('usuarios').select('*').eq('empresa_correo', resEmp.data.correo).eq('usuario', usuario).single();
  if (resUser.error || !resUser.data) {
    alert('Usuario o PIN incorrectos.');
    return;
  }
  var hashIntento = await hashConSalt(pin, resUser.data.pin_salt || '');
  if (hashIntento !== resUser.data.pin_hash) {
    alert('Usuario o PIN incorrectos.');
    return;
  }
  empresaActual = resEmp.data;
  operadorActual = { nombre: resUser.data.nombre, usuario: resUser.data.usuario, puesto: resUser.data.puesto, empresa_correo: resEmp.data.correo };
  window.sesionActiva = true;
  try {
    localStorage.setItem('wms_sesion_operador', JSON.stringify({ empresa: empresa, usuario: usuario }));
  } catch (e) {}
  try {
    localStorage.setItem('wms_op_login', JSON.stringify({ empresa: empresa, usuario: usuario }));
  } catch (e) {}
  try {
    var lo = document.getElementById('logoOperador');
    if (lo) lo.src = logoEmpresaURL;
  } catch (e) {}
  try {
    var nomOp = document.getElementById('nombreOperadorTop');
    if (nomOp) nomOp.innerText = operadorActual.nombre;
  } catch (e) {}
  try {
    var empOp = document.getElementById('nombreEmpresaOperador');
    if (empOp) empOp.innerText = empresa;
  } catch (e) {}
  show('p4');
}
function actualizarTipo() {
  var t = document.getElementById('dTipo').value;
  var esGas = t === 'Gas';
  document.getElementById('boxCombustible').classList.toggle('hidden', !esGas);
  document.getElementById('boxBateria').classList.toggle('hidden', esGas);
  document.getElementById('dClase').value = esGas ? 'Montacargas Gas' : 'Montacargas Eléctrico';
  renderItemsChecklist();
}
function actualizarTipoCombustibleVehiculo() {
  var tipo = '';
  try {
    tipo = document.getElementById('vTipoCombustible').value || '';
  } catch (e) {}
  var boxComb = document.getElementById('boxNivelCombustibleVehiculo');
  var boxBat = document.getElementById('boxNivelBateriaVehiculo');
  if (!boxComb || !boxBat) return;
  if (tipo === 'Eléctrico') {
    boxComb.classList.add('hidden');
    boxBat.classList.remove('hidden');
  } else if (tipo === 'Híbrido') {
    boxComb.classList.remove('hidden');
    boxBat.classList.remove('hidden');
  } else {
    boxComb.classList.remove('hidden');
    boxBat.classList.add('hidden');
  }
}
function pintarCuadritoNumero(el, estado) {
  if (!el) return;
  if (estado === 'ok') {
    el.style.border = '2px solid #22C55E';
    el.style.background = '#F0FDF4';
    el.style.boxShadow = '0 0 0 2px rgba(34,197,94,.15)';
  } else if (estado === 'mal') {
    el.style.border = '2px solid #EF4444';
    el.style.background = '#FEF2F2';
    el.style.boxShadow = '0 0 0 2px rgba(239,68,68,.15)';
  } else {
    el.style.border = '';
    el.style.background = '';
    el.style.boxShadow = '';
  }
}
function buscarVehiculoPorNumero() {
  var numEl = document.getElementById('vNumEconomico');
  if (!numEl) return null;
  var num = (numEl.value || '').trim();
  var msgOk = document.getElementById('msgVehiculoEncontrado');
  var msgNo = document.getElementById('msgVehiculoNoEncontrado');
  if (msgOk) msgOk.style.display = 'none';
  if (msgNo) msgNo.style.display = 'none';
  if (!num) {
    pintarCuadritoNumero(numEl, '');
    return null;
  }
  var lista = window.listaVehiculos || [];
  var encontrado = lista.find(function(v) {
    return String(v.num || '').trim() === num;
  });
  if (encontrado) {
    try {
      if (encontrado.tipo) document.getElementById('vTipoVehiculo').value = encontrado.tipo;
    } catch (e) {}
    try {
      if (encontrado.combustible) document.getElementById('vTipoCombustible').value = encontrado.combustible;
    } catch (e) {}
    actualizarTipoCombustibleVehiculo();
    if (tipoChecklistActual === 'camiones') renderItemsChecklist();
    pintarCuadritoNumero(numEl, 'ok');
    if (msgOk) msgOk.style.display = 'block';
    return encontrado;
  } else {
    pintarCuadritoNumero(numEl, 'mal');
    if (msgNo) msgNo.style.display = 'block';
    return null;
  }
}
function buscarMontacargasPorNumero() {
  var numEl = document.getElementById('dUnidad');
  if (!numEl) return null;
  var num = (numEl.value || '').trim();
  var msgOk = document.getElementById('msgMontacargasEncontrado');
  var msgNo = document.getElementById('msgMontacargasNoEncontrado');
  if (msgOk) msgOk.style.display = 'none';
  if (msgNo) msgNo.style.display = 'none';
  if (!num) {
    pintarCuadritoNumero(numEl, '');
    return null;
  }
  var lista = window.listaMontacargas || [];
  var encontrado = lista.find(function(m) {
    return String(m.num || '').trim() === String(num).trim();
  });
  if (encontrado) {
    var comb = (encontrado.combustible || '').toLowerCase();
    var tipoCheck = comb.indexOf('elect') >= 0 ? 'Electrico' : 'Gas';
    try {
      document.getElementById('dTipo').value = tipoCheck;
    } catch (e) {}
    try {
      if (encontrado.clase) document.getElementById('dClase').value = encontrado.clase;
    } catch (e) {}
    if (typeof actualizarTipo === 'function') actualizarTipo();
    pintarCuadritoNumero(numEl, 'ok');
    if (msgOk) msgOk.style.display = 'block';
    return encontrado;
  } else {
    pintarCuadritoNumero(numEl, 'mal');
    if (msgNo) msgNo.style.display = 'block';
    return null;
  }
}
function abrirChecklist(tipo, desdeBorrador) {
  tipoChecklistActual = tipo;
  var tit = { camiones: '🚚 Checklist Camión', montacargas: '🏗️ Checklist Montacargas - 31 puntos', bitacora: '🗺️ Bitácora de Ruta' };
  document.getElementById('tituloChecklist').innerText = tit[tipo];
  var boxM = document.getElementById('boxDatosMontacargas');
  var boxV = document.getElementById('boxDatosVehiculo');
  var esVehiculo = (tipo === 'camiones');
  if (boxM) boxM.classList.toggle('hidden', esVehiculo);
  if (boxV) boxV.classList.toggle('hidden', !esVehiculo);
  if (!desdeBorrador) {
    fotoTableroData = null;
    fotoTableroTemporal = null;
  }
  if (esVehiculo) {
    try { document.getElementById('vFecha').value = hoyISO(); } catch (e) {}
    try { document.getElementById('vOperador').value = operadorActual ? operadorActual.nombre : ''; } catch (e) {}
    if (!desdeBorrador) {
      try {
        document.getElementById('vNumEconomico').value = '';
        pintarCuadritoNumero(document.getElementById('vNumEconomico'), '');
      } catch (e) {}
    }
    try { document.getElementById('vKilometraje').value = ''; } catch (e) {}
    try { document.getElementById('vTurno').value = 'Matutino'; } catch (e) {}
    try { document.getElementById('vTipoVehiculo').value = 'Carro'; } catch (e) {}
    try { document.getElementById('vTipoCombustible').value = 'Gasolina'; } catch (e) {}
    try { document.getElementById('vNivelCombustible').value = ''; } catch (e) {}
    try { document.getElementById('vNivelBateria').value = ''; } catch (e) {}
    try { var m1 = document.getElementById('msgVehiculoEncontrado'); if (m1) m1.style.display = 'none'; } catch (e) {}
    try { var m2 = document.getElementById('msgVehiculoNoEncontrado'); if (m2) m2.style.display = 'none'; } catch (e) {}
    actualizarTipoCombustibleVehiculo();
  } else {
    document.getElementById('dFecha').value = hoyISO();
    document.getElementById('dOperador').value = operadorActual ? operadorActual.nombre : '';
    if (!desdeBorrador) {
      document.getElementById('dUnidad').value = '';
      try { pintarCuadritoNumero(document.getElementById('dUnidad'), ''); } catch (e) {}
    }
    document.getElementById('dHorometro').value = '';
    document.getElementById('dTipo').value = 'Gas';
    actualizarTipo();
    document.getElementById('dCombustible').value = '';
    document.getElementById('dBateria').value = '';
    try { var m3 = document.getElementById('msgMontacargasEncontrado'); if (m3) m3.style.display = 'none'; } catch (e) {}
    try { var m4 = document.getElementById('msgMontacargasNoEncontrado'); if (m4) m4.style.display = 'none'; } catch (e) {}
  }
  if (!desdeBorrador) {
    document.getElementById('comentarioFinal').value = '';
    document.getElementById('previewFotos').innerHTML = '';
    document.getElementById('fotosFinales').value = '';
    fotosFinalesArr = [];
  }
  renderItemsChecklist();
  show('p-checklist');
  if (!desdeBorrador) {
    try {
      var b = JSON.parse(localStorage.getItem('wms_borrador') || 'null');
      if (b && b.tipo === tipo) {
        setTimeout(function() {
          if (confirm('¿Quieres seguir donde te quedaste? Tienes un checklist sin guardar.')) {
            cargarBorrador();
          } else {
            limpiarBorrador();
          }
        }, 300);
      }
    } catch (e) {}
  }
}
function getLibro() {
  try {
    return JSON.parse(localStorage.getItem('wms_libro') || '{}');
  } catch (e) {
    return {};
  }
}
function setLibro(d) {
  try {
    localStorage.setItem('wms_libro', JSON.stringify(d));
  } catch (e) {}
}
function guardarChecklist() {
  if (!window.sesionActiva) {
    alert('Por favor, entra con tu PIN para guardar.');
    show('p1');
    return;
  }
  if (guardandoChecklist) return;
  var t = tipoChecklistActual;
  var hoy = hoyISO();
  var fecha = '';
  var operador = '';
  var turno = '';
  var unidad = '';
  var tipo = '';
  var horometro = '';
  var combustible = '';
  var bateria = '';
  var numVehiculo = '';
  var kmVehiculo = '';
  var radios = document.querySelectorAll('#itemsChecklist input[type="radio"]:checked');
  var items = [];
  radios.forEach(function(r, i) {
    var label = r.closest('.fila-check');
    var txt = label ? label.querySelector('b').textContent : 'Punto ' + (i + 1);
    items.push({ punto: txt, estado: r.value });
  });
  var comentario = document.getElementById('comentarioFinal').value;
  var fotos = [].concat(fotosFinalesArr);
  if (t === 'montacargas') {
    fecha = document.getElementById('dFecha').value || hoy;
    operador = document.getElementById('dOperador').value;
    turno = document.getElementById('dTurno').value;
    unidad = document.getElementById('dUnidad').value;
    tipo = document.getElementById('dTipo').value;
    horometro = document.getElementById('dHorometro').value;
    combustible = document.getElementById('dCombustible').value;
    bateria = document.getElementById('dBateria').value;
    if (!operador || !unidad || !horometro) {
      alert('Por favor, completa operador, número y horómetro para guardar.');
      return;
    }
    if (!fotoTableroData) {
      alert('Por favor, toma la foto del tablero del montacargas.');
      return;
    }
    if (!comentario.trim() && items.some(function(x) { return x.estado === 'MAL ESTADO'; })) {
      alert('Tienes puntos en MAL ESTADO. Por favor, escribe tu comentario con el daño.');
      return;
    }
  } else if (t === 'camiones') {
    fecha = document.getElementById('vFecha').value || hoy;
    operador = document.getElementById('vOperador').value;
    turno = document.getElementById('vTurno').value;
    numVehiculo = document.getElementById('vNumEconomico').value;
    unidad = numVehiculo;
    kmVehiculo = document.getElementById('vKilometraje').value;
    tipo = document.getElementById('vTipoVehiculo').value;
    combustible = document.getElementById('vTipoCombustible').value;
    bateria = document.getElementById('vNivelBateria').value;
    var nivelComb = document.getElementById('vNivelCombustible').value;
    var nivelBat = document.getElementById('vNivelBateria').value;
    if (!operador || !numVehiculo || !kmVehiculo) {
      alert('Por favor, completa operador, número económico y kilometraje.');
      return;
    }
    if (!fotoTableroData) {
      alert('Por favor, toma la foto del tablero del vehículo.');
      return;
    }
    if (!comentario.trim() && items.some(function(x) { return x.estado === 'MAL ESTADO'; })) {
      alert('Tienes puntos en MAL ESTADO. Por favor, escribe tu comentario con el daño.');
      return;
    }
    var tipoCombustible = document.getElementById('vTipoCombustible').value;
    if (tipoCombustible === 'Eléctrico') {
      if (!nivelBat) {
        alert('Por favor, selecciona el nivel de batería.');
        return;
      }
    } else if (tipoCombustible === 'Híbrido') {
      if (!nivelComb || !nivelBat) {
        alert('Por favor, selecciona nivel de combustible y de batería.');
        return;
      }
    } else {
      if (!nivelComb) {
        alert('Por favor, selecciona el nivel de combustible.');
        return;
      }
    }
  }
  guardandoChecklist = true;
  var btnGuardar = document.getElementById('btnGuardarChecklist');
  if (btnGuardar) {
    btnGuardar.disabled = true;
    btnGuardar.innerText = 'Guardando...';
  }
  var datos = {
    tipo: t,
    fecha: fecha,
    operador: operador,
    turno: turno,
    unidad: unidad,
    tipo_vehiculo: tipo,
    horometro: horometro,
    combustible: combustible,
    bateria: bateria,
    kilometraje: kmVehiculo,
    items: items,
    comentario: comentario,
    fotos: fotos,
    fotoTablero: fotoTableroData || null,
    empresa: operadorActual ? operadorActual.nombre : '',
    created_at: new Date().toISOString()
  };
  var libro = getLibro();
  if (!libro[t]) libro[t] = [];
  libro[t].unshift(datos);
  setLibro(libro);
  limpiarBorrador();
  fotoTableroData = null;
  fotoTableroTemporal = null;
  fotosFinalesArr = [];
  renderFotos();
  var empresaCorreo = operadorActual ? (operadorActual.empresa_correo || '') : '';
  if (supabaseClient) {
    supabaseClient.from('checklists').insert([{
      empresa_correo: empresaCorreo,
      tipo: datos.tipo,
      fecha: datos.fecha,
      operador: datos.operador,
      turno: datos.turno,
      unidad: datos.unidad,
      tipo_vehiculo: datos.tipo_vehiculo,
      horometro: datos.horometro,
      combustible: datos.combustible,
      bateria: datos.bateria,
      kilometraje: datos.kilometraje,
      items: datos.items,
      comentario: datos.comentario,
      fotos: datos.fotos,
      foto_tablero: datos.fotoTablero
    }]).then(function(res) {
      guardandoChecklist = false;
      if (btnGuardar) {
        btnGuardar.disabled = false;
        btnGuardar.innerText = '✅ Guardar Checklist';
      }
      if (res.error) {
        alert('Guardado en este celular, pero no en la nube: ' + res.error.message);
      } else {
        alert('¡Listo! Checklist guardado y ya se ve en el historial.');
      }
      try {
        var p = document.getElementById('previewFotos');
        if (p) p.innerHTML = '';
      } catch (e) {}
      show('p4');
    });
  } else {
    guardandoChecklist = false;
    if (btnGuardar) {
      btnGuardar.disabled = false;
      btnGuardar.innerText = '✅ Guardar Checklist';
    }
    alert('¡Listo! Checklist guardado en este celular.');
    show('p4');
  }
}
function generarExcel() {
  var t = tipoChecklistActual;
  var libro = getLibro();
  var datos = libro[t] || [];
  if (!datos.length) {
    alert('Por favor, guarda primero el Checklist para descargar el Excel.');
    return;
  }
  var d = datos[0];
  var headers = ['Fecha', 'Operador', 'Turno', 'Unidad / No. Económico', 'Tipo', 'Horómetro / Km', 'Combustible', 'Batería', 'Punto', 'Estado', 'Comentario'];
  var rows = [];
  (d.items || []).forEach(function(it) {
    rows.push([d.fecha, d.operador, d.turno, d.unidad, d.tipo_vehiculo, d.horometro || d.kilometraje, d.combustible, d.bateria, it.punto, it.estado, d.comentario]);
  });
  var ws = XLSX.utils.aoa_to_sheet([headers].concat(rows));
  ws['!cols'] = [{ wch: 12 }, { wch: 18 }, { wch: 12 }, { wch: 20 }, { wch: 18 }, { wch: 16 }, { wch: 14 }, { wch: 12 }, { wch: 55 }, { wch: 14 }, { wch: 40 }];
  var wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Checklist');
  XLSX.writeFile(wb, 'Checklist_' + d.fecha + '_' + d.unidad + '.xlsx');
}
function descargarExcel() {
  generarExcel();
}
function descargarExcelHistorial() {
  var t = tipoChecklistActual || 'montacargas';
  var libro = getLibro();
  var datos = libro[t] || [];
  if (!datos.length) {
    alert('No hay registros en historial para descargar.');
    return;
  }
  var headers = ['Fecha', 'Operador', 'Turno', 'Unidad / No. Económico', 'Tipo', 'Horómetro / Km', 'Combustible', 'Batería', 'Punto', 'Estado', 'Comentario'];
  var rows = [];
  datos.forEach(function(d) {
    (d.items || []).forEach(function(it) {
      rows.push([d.fecha, d.operador, d.turno, d.unidad, d.tipo_vehiculo, d.horometro || d.kilometraje, d.combustible, d.bateria, it.punto, it.estado, d.comentario]);
    });
  });
  var ws = XLSX.utils.aoa_to_sheet([headers].concat(rows));
  ws['!cols'] = [{ wch: 12 }, { wch: 18 }, { wch: 12 }, { wch: 20 }, { wch: 18 }, { wch: 16 }, { wch: 14 }, { wch: 12 }, { wch: 55 }, { wch: 14 }, { wch: 40 }];
  var wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Historial');
  XLSX.writeFile(wb, 'Historial_' + t + '_' + new Date().toISOString().slice(0, 10) + '.xlsx');
}
function historial() {
  var t = tipoChecklistActual;
  var libro = getLibro();
  var datos = libro[t] || [];
  var cont = document.getElementById('historialChecklist');
  var sin = document.getElementById('sinHistorial');
  var txt = document.getElementById('txtHistorial');
  var btnExp = document.getElementById('btnExportarHistorial');
  document.getElementById('tituloHistorial').innerText = 'Historial - ' + (t === 'montacargas' ? 'Montacargas' : t === 'camiones' ? 'Vehículos' : 'Bitácora');
  if (btnExp) btnExp.style.display = datos.length ? 'inline-block' : 'none';
  if (!datos.length) {
    cont.innerHTML = '';
    sin.style.display = 'block';
    txt.style.display = 'none';
    show('p-historial');
    return;
  }
  sin.style.display = 'none';
  txt.style.display = 'block';
  cont.innerHTML = '';
  datos.forEach(function(d, i) {
    var malas = (d.items || []).filter(function(x) { return x.estado === 'MAL ESTADO'; }).length;
    var clase = malas > 0 ? 'mal' : 'ok';
    var fotosHtml = '';
    if (d.fotos && d.fotos.length) {
      fotosHtml = '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">'
        + d.fotos.map(function(f) { return '<img src="' + f + '" style="width:60px;height:60px;object-fit:cover;border-radius:8px;border:1px solid #E5E7EB">'; }).join('')
        + '</div>';
    }
    cont.innerHTML += '<div class="hist-card ' + clase + '"><div style="display:flex;justify-content:space-between;align-items:center"><b>' + (d.fecha || '') + ' - ' + (d.unidad || '') + '</b><span style="font-size:11px;color:#6B7280">' + (d.turno || '') + '</span></div>'
      + '<div style="font-size:12px;color:#374151;margin-top:4px">Operador: ' + (d.operador || '') + ' • Tipo: ' + (d.tipo_vehiculo || '') + ' • Hor/Km: ' + (d.horometro || d.kilometraje || '') + '</div>'
      + '<div style="font-size:12px;margin-top:4px">Puntos en MAL ESTADO: <b style="color:#DC2626">' + malas + '</b> / ' + (d.items || []).length + '</div>'
      + (d.comentario ? '<div style="font-size:12px;margin-top:4px;background:#FEF3C7;padding:6px;border-radius:8px">💬 ' + d.comentario + '</div>' : '')
      + fotosHtml
      + '<button onclick="verDetalleChecklist(' + i + ')" style="margin-top:8px;background:#2563EB;color:#fff;border:none;padding:8px 12px;border-radius:10px;font-size:12px;cursor:pointer">Ver detalles</button></div>';
  });
  show('p-historial');
}
function verDetalleChecklist(idx) {
  var t = tipoChecklistActual;
  var libro = getLibro();
  var datos = libro[t] || [];
  var d = datos[idx];
  if (!d) {
    alert('No se encontró ese registro.');
    return;
  }
  var html = '<div style="background:#fff;border-radius:16px;padding:16px;max-width:520px;margin:0 auto">';
  html += '<h3 style="margin:0 0 8px">📋 Detalle - ' + (d.fecha || '') + ' - ' + (d.unidad || '') + '</h3>';
  html += '<p style="font-size:13px;color:#374151;margin:4px 0">Operador: <b>' + (d.operador || '') + '</b> • Turno: ' + (d.turno || '') + ' • Tipo: ' + (d.tipo_vehiculo || '') + '</p>';
  html += '<p style="font-size:13px;color:#374151;margin:4px 0">Hor/Km: ' + (d.horometro || d.kilometraje || '') + ' • Combustible: ' + (d.combustible || '') + ' • Batería: ' + (d.bateria || '') + '</p>';
  if (d.comentario) html += '<div style="background:#FEF3C7;padding:10px;border-radius:10px;font-size:13px;margin:10px 0">💬 ' + (d.comentario || '') + '</div>';
  html += '<div style="margin-top:10px">';
  (d.items || []).forEach(function(it, i) {
    var esMal = it.estado === 'MAL ESTADO';
    html += '<div style="display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #F3F4F6;font-size:13px"><span>' + (i + 1) + '. ' + (it.punto || '') + '</span><b style="color:' + (esMal ? '#DC2626' : '#16A34A') + '">' + (it.estado || '') + '</b></div>';
  });
  html += '</div>';
  if (d.fotos && d.fotos.length) {
    html += '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">' + d.fotos.map(function(f) { return '<img src="' + f + '" style="width:90px;height:90px;object-fit:cover;border-radius:10px;border:1px solid #E5E7EB">'; }).join('') + '</div>';
  }
  if (d.fotoTablero) html += '<div style="margin-top:12px"><b style="font-size:13px">Foto Tablero:</b><br><img src="' + d.fotoTablero + '" style="width:100%;max-width:320px;border-radius:10px;margin-top:6px;border:1px solid #E5E7EB"></div>';
  html += '<button onclick="cerrarDetalleChecklist()" style="margin-top:14px;width:100%;background:#111827;color:#fff;border:none;padding:12px;border-radius:12px;font-size:14px;cursor:pointer">Cerrar</button></div>';
  var modal = document.getElementById('modalDetalleChecklist');
  if (modal) {
    modal.innerHTML = html;
    modal.style.display = 'flex';
  } else {
    alert('Detalle cargado. Fecha: ' + (d.fecha || '') + ' Unidad: ' + (d.unidad || ''));
  }
}
function cerrarDetalleChecklist() {
  var m = document.getElementById('modalDetalleChecklist');
  if (m) m.style.display = 'none';
}
function getBitacoraLibro() {
  try {
    return JSON.parse(localStorage.getItem('wms_bitacora') || '[]');
  } catch (e) {
    return [];
  }
}
function setBitacoraLibro(arr) {
  try {
    localStorage.setItem('wms_bitacora', JSON.stringify(arr));
  } catch (e) {}
}
function guardarBorradorBitacora() {
  try {
    var b = {};
    b.fecha = document.getElementById('bFecha') ? document.getElementById('bFecha').value : '';
    b.operador = document.getElementById('bOperador') ? document.getElementById('bOperador').value : '';
    b.unidad = document.getElementById('bUnidad') ? document.getElementById('bUnidad').value : '';
    b.kmInicial = document.getElementById('bKmInicial') ? document.getElementById('bKmInicial').value : '';
    b.kmFinal = document.getElementById('bKmFinal') ? document.getElementById('bKmFinal').value : '';
    b.destino = document.getElementById('bDestino') ? document.getElementById('bDestino').value : '';
    b.horaSalida = document.getElementById('bHoraSalida') ? document.getElementById('bHoraSalida').value : '';
    b.horaLlegada = document.getElementById('bHoraLlegada') ? document.getElementById('bHoraLlegada').value : '';
    b.comentario = document.getElementById('bComentario') ? document.getElementById('bComentario').value : '';
    localStorage.setItem('wms_borrador_bitacora', JSON.stringify(b));
  } catch (e) {}
}
function cargarBorradorBitacora() {
  try {
    var b = JSON.parse(localStorage.getItem('wms_borrador_bitacora') || 'null');
    if (!b) return false;
    function set(id, val) {
      var el = document.getElementById(id);
      if (el && val) el.value = val;
    }
    set('bFecha', b.fecha);
    set('bOperador', b.operador);
    set('bUnidad', b.unidad);
    set('bKmInicial', b.kmInicial);
    set('bKmFinal', b.kmFinal);
    set('bDestino', b.destino);
    set('bHoraSalida', b.horaSalida);
    set('bHoraLlegada', b.horaLlegada);
    set('bComentario', b.comentario);
    return true;
  } catch (e) {
    return false;
  }
}
function guardarBitacora() {
  if (!window.sesionActiva) {
    alert('Por favor, entra con tu PIN para guardar.');
    show('p1');
    return;
  }
  var fecha = document.getElementById('bFecha') ? document.getElementById('bFecha').value : hoyISO();
  var operador = document.getElementById('bOperador') ? document.getElementById('bOperador').value : '';
  var unidad = document.getElementById('bUnidad') ? document.getElementById('bUnidad').value : '';
  var kmInicial = document.getElementById('bKmInicial') ? document.getElementById('bKmInicial').value : '';
  var kmFinal = document.getElementById('bKmFinal') ? document.getElementById('bKmFinal').value : '';
  var destino = document.getElementById('bDestino') ? document.getElementById('bDestino').value : '';
  var horaSalida = document.getElementById('bHoraSalida') ? document.getElementById('bHoraSalida').value : '';
  var horaLlegada = document.getElementById('bHoraLlegada') ? document.getElementById('bHoraLlegada').value : '';
  var comentario = document.getElementById('bComentario') ? document.getElementById('bComentario').value : '';
  if (!operador || !unidad || !kmInicial) {
    alert('Por favor, completa operador, unidad y kilometraje inicial.');
    return;
  }
  var datos = {
    fecha: fecha,
    operador: operador,
    unidad: unidad,
    kmInicial: kmInicial,
    kmFinal: kmFinal,
    destino: destino,
    horaSalida: horaSalida,
    horaLlegada: horaLlegada,
    comentario: comentario,
    created_at: new Date().toISOString()
  };
  var libro = getBitacoraLibro();
  libro.unshift(datos);
  setBitacoraLibro(libro);
  try {
    localStorage.removeItem('wms_borrador_bitacora');
  } catch (e) {}
  alert('¡Listo! Bitácora guardada.');
  show('p4');
  if (supabaseClient) {
    var empresaCorreo = operadorActual ? (operadorActual.empresa_correo || '') : '';
    supabaseClient.from('bitacora').insert([{
      empresa_correo: empresaCorreo,
      fecha: datos.fecha,
      operador: datos.operador,
      unidad: datos.unidad,
      km_inicial: datos.kmInicial,
      km_final: datos.kmFinal,
      destino: datos.destino,
      hora_salida: datos.horaSalida,
      hora_llegada: datos.horaLlegada,
      comentario: datos.comentario
    }]).then(function(res) {
      if (res.error) console.log('bitacora nube error:', res.error.message);
    });
  }
}
function guardarFaseBitacora(fase) {
  guardarBorradorBitacora();
  alert('Fase ' + fase + ' guardada como borrador.');
}
function abrirBitacora() {
  try {
    if (document.getElementById('bFecha')) document.getElementById('bFecha').value = hoyISO();
  } catch (e) {}
  try {
    if (document.getElementById('bOperador')) document.getElementById('bOperador').value = operadorActual ? operadorActual.nombre : '';
  } catch (e) {}
  var tiene = cargarBorradorBitacora();
  if (tiene) {
    setTimeout(function() {
      if (!confirm('¿Quieres seguir donde te quedaste en la bitácora?')) {
        try { localStorage.removeItem('wms_borrador_bitacora'); } catch (e) {}
      }
    }, 300);
  }
  show('p-bitacora');
}
function renderLibro() {
  var cont = document.getElementById('listaBitacora');
  if (!cont) return;
  var datos = getBitacoraLibro();
  if (!datos.length) {
    cont.innerHTML = '<p style="text-align:center;color:#6B7280;font-size:13px;padding:14px">Aún no hay bitácoras.</p>';
    return;
  }
  cont.innerHTML = '';
  datos.forEach(function(d) {
    cont.innerHTML += '<div style="background:#F9FAFB;border:1px solid #E5E7EB;border-radius:12px;padding:10px 12px;margin-bottom:8px"><b>' + (d.fecha || '') + ' - ' + (d.unidad || '') + '</b><div style="font-size:12px;color:#374151">Operador: ' + (d.operador || '') + ' • Destino: ' + (d.destino || '') + '</div><div style="font-size:12px;color:#374151">Km: ' + (d.kmInicial || '') + ' → ' + (d.kmFinal || '') + ' • Salida: ' + (d.horaSalida || '') + ' • Llegada: ' + (d.horaLlegada || '') + '</div>' + (d.comentario ? '<div style="font-size:12px;background:#FEF3C7;padding:6px;border-radius:8px;margin-top:4px">💬 ' + d.comentario + '</div>' : '') + '</div>';
  });
}
function exportarCSVPorMes() {
  var datos = getBitacoraLibro();
  if (!datos.length) {
    alert('No hay bitácoras para exportar.');
    return;
  }
  var headers = ['Fecha', 'Operador', 'Unidad', 'Km Inicial', 'Km Final', 'Destino', 'Hora Salida', 'Hora Llegada', 'Comentario'];
  var rows = [];
  datos.forEach(function(d) {
    rows.push([d.fecha, d.operador, d.unidad, d.kmInicial, d.kmFinal, d.destino, d.horaSalida, d.horaLlegada, d.comentario]);
  });
  var ws = XLSX.utils.aoa_to_sheet([headers].concat(rows));
  ws['!cols'] = [{ wch: 12 }, { wch: 18 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 22 }, { wch: 12 }, { wch: 12 }, { wch: 30 }];
  var wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Bitacora');
  XLSX.writeFile(wb, 'Bitacora_' + new Date().toISOString().slice(0, 10) + '.xlsx');
}
async function cargarHistorialAdmin() {
  if (!empresaActual || !supabaseClient) return;
  try {
    var res = await supabaseClient.from('checklists').select('*').eq('empresa_correo', empresaActual.correo).order('created_at', { ascending: false }).limit(100);
    var datos = res.data || [];
    var cont = document.getElementById('listaHistorialAdmin');
    if (!cont) return;
    if (!datos.length) {
      cont.innerHTML = '<p style="text-align:center;color:#6B7280;font-size:13px;padding:16px">Aún no hay checklists guardados en la nube.</p>';
      return;
    }
    cont.innerHTML = '';
    datos.forEach(function(d) {
      var items = d.items || [];
      var malas = items.filter(function(x) { return x.estado === 'MAL ESTADO'; }).length;
      var clase = malas > 0 ? 'mal' : 'ok';
      cont.innerHTML += '<div class="hist-card ' + clase + '"><div style="display:flex;justify-content:space-between"><b>' + (d.fecha || '') + ' - ' + (d.unidad || '') + '</b><span style="font-size:11px;color:#6B7280">' + (d.turno || '') + '</span></div><div style="font-size:12px;color:#374151;margin-top:4px">Operador: ' + (d.operador || '') + ' • Tipo: ' + (d.tipo_vehiculo || '') + ' • Hor/Km: ' + (d.horometro || d.kilometraje || '') + '</div><div style="font-size:12px;margin-top:4px">Puntos en MAL ESTADO: <b style="color:#DC2626">' + malas + '</b> / ' + items.length + '</div>' + (d.comentario ? '<div style="font-size:12px;margin-top:4px;background:#FEF3C7;padding:6px;border-radius:8px">💬 ' + d.comentario + '</div>' : '') + '</div>';
    });
  } catch (e) {}
}
function descargarExcelAdmin() {
  if (!empresaActual || !supabaseClient) {
    alert('Por favor, entra como administrador.');
    return;
  }
  supabaseClient.from('checklists').select('*').eq('empresa_correo', empresaActual.correo).order('created_at', { ascending: false }).limit(500).then(function(res) {
    var datos = res.data || [];
    if (!datos.length) {
      alert('No hay registros en la nube para descargar.');
      return;
    }
    var headers = ['Fecha', 'Operador', 'Turno', 'Unidad / No. Económico', 'Tipo', 'Horómetro / Km', 'Combustible', 'Batería', 'Punto', 'Estado', 'Comentario'];
    var rows = [];
    datos.forEach(function(d) {
      (d.items || []).forEach(function(it) {
        rows.push([d.fecha, d.operador, d.turno, d.unidad, d.tipo_vehiculo, d.horometro || d.kilometraje, d.combustible, d.bateria, it.punto, it.estado, d.comentario]);
      });
    });
    var ws = XLSX.utils.aoa_to_sheet([headers].concat(rows));
    ws['!cols'] = [{ wch: 12 }, { wch: 18 }, { wch: 12 }, { wch: 20 }, { wch: 18 }, { wch: 16 }, { wch: 14 }, { wch: 12 }, { wch: 55 }, { wch: 14 }, { wch: 40 }];
    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Historial Admin');
    XLSX.writeFile(wb, 'Historial_Admin_' + new Date().toISOString().slice(0, 10) + '.xlsx');
  });
}
function abrirListaVehiculos(tipoLista) {
  listaActualEditando = tipoLista;
  var titulo = tipoLista === 'vehiculos' ? 'Lista de Vehículos' : 'Lista de Montacargas';
  var elTit = document.getElementById('tituloListaVehiculos');
  if (elTit) elTit.innerText = titulo;
  renderListaVehiculos();
  show('p-lista-vehiculos');
}
function renderListaVehiculos() {
  var cont = document.getElementById('contListaVehiculos');
  if (!cont) return;
  var lista = listaActualEditando === 'vehiculos' ? (window.listaVehiculos || []) : (window.listaMontacargas || []);
  if (!lista.length) {
    cont.innerHTML = '<p style="text-align:center;color:#6B7280;font-size:13px;padding:14px">Aún no hay unidades. Agrega la primera abajo.</p>';
    return;
  }
  cont.innerHTML = '';
  lista.forEach(function(item, idx) {
    cont.innerHTML += '<div style="display:flex;justify-content:space-between;align-items:center;background:#F9FAFB;border:1px solid #E5E7EB;border-radius:12px;padding:10px 12px;margin-bottom:8px"><div><b># ' + (item.num || '') + '</b><div style="font-size:12px;color:#374151">' + (item.tipo || item.clase || '') + ' • ' + (item.combustible || '') + '</div></div><button onclick="eliminarDeLista(' + idx + ')" style="background:#FEE2E2;color:#DC2626;border:none;border-radius:10px;padding:8px 10px;cursor:pointer">🗑️</button></div>';
  });
}
function agregarALista() {
  var num = document.getElementById('nuevoNumLista').value.trim();
  var tipo = document.getElementById('nuevoTipoLista').value || '';
  var comb = document.getElementById('nuevoCombLista').value || '';
  if (!num) {
    alert('Por favor, ingresa el número económico / unidad.');
    return;
  }
  if (listaActualEditando === 'vehiculos') {
    window.listaVehiculos = window.listaVehiculos || [];
    if (window.listaVehiculos.some(function(v) { return String(v.num) === num; })) {
      alert('Ese número ya está en la lista.');
      return;
    }
    window.listaVehiculos.push({ num: num, tipo: tipo, combustible: comb });
    try { localStorage.setItem('wms_lista_vehiculos', JSON.stringify(window.listaVehiculos)); } catch (e) {}
  } else {
    window.listaMontacargas = window.listaMontacargas || [];
    if (window.listaMontacargas.some(function(m) { return String(m.num) === num; })) {
      alert('Ese número ya está en la lista.');
      return;
    }
    window.listaMontacargas.push({ num: num, clase: tipo, combustible: comb });
    try { localStorage.setItem('wms_lista_montacargas', JSON.stringify(window.listaMontacargas)); } catch (e) {}
  }
  document.getElementById('nuevoNumLista').value = '';
  renderListaVehiculos();
  alert('¡Listo! Unidad agregada.');
}
function eliminarDeLista(idx) {
  if (!confirm('¿Deseas eliminar esta unidad de la lista?')) return;
  if (listaActualEditando === 'vehiculos') {
    window.listaVehiculos.splice(idx, 1);
    try { localStorage.setItem('wms_lista_vehiculos', JSON.stringify(window.listaVehiculos)); } catch (e) {}
  } else {
    window.listaMontacargas.splice(idx, 1);
    try { localStorage.setItem('wms_lista_montacargas', JSON.stringify(window.listaMontacargas)); } catch (e) {}
  }
  renderListaVehiculos();
}
function actualizarContadoresEquipos() {
  try {
    var cv = document.getElementById('contadorVehiculos');
    if (cv) cv.innerText = (window.listaVehiculos || []).length;
    var cm = document.getElementById('contadorMontacargas');
    if (cm) cm.innerText = (window.listaMontacargas || []).length;
  } catch (e) {}
}
function actualizarBotonFlash() {
  var b = document.getElementById('btnFlash');
  if (b) b.innerText = flashEncendido ? '🔦 Flash ON' : '🔦 Flash OFF';
}
async function toggleFlash() {
  try {
    if (!streamHD) {
      alert('Primero abre la cámara.');
      return;
    }
    var track = streamHD.getVideoTracks()[0];
    var caps = track.getCapabilities ? track.getCapabilities() : {};
    if (!caps.torch) {
      alert('Este celular no tiene flash para la cámara trasera.');
      return;
    }
    flashEncendido = !flashEncendido;
    await track.applyConstraints({ advanced: [{ torch: flashEncendido }] });
    actualizarBotonFlash();
  } catch (e) {
    alert('No se pudo encender el flash: ' + e.message);
  }
}
function aceptarFotoCamara() {
  if (!fotoCamaraTemporal) return;
  if (fotosCamaraAceptadas.length >= 10) {
    alert('Ya cuentas con 10 fotos.');
    return;
  }
  fotosCamaraAceptadas.push(fotoCamaraTemporal);
  fotoCamaraTemporal = null;
  var p = document.getElementById('previewCamaraNueva');
  if (p) p.style.display = 'none';
  pintarHistorialCamara();
}
function rechazarFotoCamara() {
  fotoCamaraTemporal = null;
  var p = document.getElementById('previewCamaraNueva');
  if (p) p.style.display = 'none';
}
function eliminarFotoCamara(idx) {
  fotosCamaraAceptadas.splice(idx, 1);
  pintarHistorialCamara();
}
function pintarHistorialCamara() {
  var cont = document.getElementById('historialCamara');
  if (!cont) return;
  cont.innerHTML = '';
  fotosCamaraAceptadas.forEach(function(src, idx) {
    var wrap = document.createElement('div');
    wrap.style.cssText = 'position:relative;width:64px;height:64px;border-radius:10px;overflow:hidden;border:2px solid #22C55E';
    wrap.innerHTML = '<img src="' + src + '" style="width:100%;height:100%;object-fit:cover"><button onclick="eliminarFotoCamara(' + idx + ')" style="position:absolute;top:2px;right:2px;background:#EF4444;color:#fff;border:none;border-radius:50%;width:20px;height:20px;font-size:12px;cursor:pointer;line-height:1">×</button>';
    cont.appendChild(wrap);
  });
  var contador = document.getElementById('contadorFotosCamara');
  if (contador) contador.innerText = 'Fotos: ' + fotosCamaraAceptadas.length + ' / 10';
}
function guardarMontacargas() {
  agregarALista();
}
function guardarVehiculo() {
  agregarALista();
}
function abrirReportes() {
  try {
    var libro = getLibro();
    var totalM = (libro['montacargas'] || []).length;
    var totalV = (libro['camiones'] || []).length;
    var elM = document.getElementById('reporteTotalMontacargas');
    if (elM) elM.innerText = totalM;
    var elV = document.getElementById('reporteTotalVehiculos');
    if (elV) elV.innerText = totalV;
    var elB = document.getElementById('reporteTotalBitacora');
    if (elB) elB.innerText = getBitacoraLibro().length;
  } catch (e) {}
  show('p-reportes');
}
document.addEventListener('DOMContentLoaded', function() {
  try {
    window.listaVehiculos = JSON.parse(localStorage.getItem('wms_lista_vehiculos') || '[]');
    window.listaMontacargas = JSON.parse(localStorage.getItem('wms_lista_montacargas') || '[]');
  } catch (e) {
    window.listaVehiculos = [];
    window.listaMontacargas = [];
  }
  try {
    var lg = localStorage.getItem('wms_logo');
    if (lg) logoEmpresaURL = lg;
  } catch (e) {}
  cargarDatosGuardados();
  aplicarLogo();
  actualizarContadoresEquipos();
  try {
    var sesOp = JSON.parse(localStorage.getItem('wms_sesion_operador') || 'null');
    if (sesOp && sesOp.usuario) {
      try { document.getElementById('opEmpresa').value = sesOp.empresa || ''; } catch (e) {}
      try { document.getElementById('opUsuario').value = sesOp.usuario || ''; } catch (e) {}
    }
  } catch (e) {}
  show('p1');
  try {
    var hash = window.location.hash || '';
    if (hash === '#camara') {
      history.replaceState(null, '', window.location.pathname);
    }
  } catch (e) {}
  try {
    var inputFotos = document.getElementById('fotosFinales');
    if (inputFotos) {
      inputFotos.addEventListener('click', function(e) {
        e.preventDefault();
        abrirCamaraHD();
      });
    }
  } catch (e) {
    console.log('flex empresa:', e);
  }
  try {
    var inputTab = document.getElementById('inputFotoTablero');
    if (inputTab) {
      inputTab.addEventListener('click', function(e) {
        e.preventDefault();
        abrirCamaraHD();
      });
    }
  } catch (e) {
    console.log('flex empresa:', e);
  }
});
window.addEventListener('popstate', function(e) {
  try {
    var cam = document.getElementById('camaraModal');
    if (cam && cam.style.display === 'flex') {
      cerrarCamaraHD();
      return;
    }
  } catch (err) {}
  if (navStack.length > 1) {
    navStack.pop();
    var ant = navStack[navStack.length - 1];
    show(ant, true);
  }
});
