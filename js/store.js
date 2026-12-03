/* =========================================================
   store.js — estado, persistencia y cálculos derivados
   Expone: window.BM.store
   Guarda siempre en localStorage (abre al instante y anda sin conexión).
   Con sesión iniciada, además sincroniza con Firestore vía BM.nube:
   cada usuario tiene su propia cache local, y los cambios hechos sin
   conexión quedan marcados como pendientes hasta que se suben.
   ========================================================= */
(function (global) {
  "use strict";

  var BM = global.BM;
  var U = BM.utils;
  var KEY = "balance-mensual:v1";
  /* Versión del modelo de datos. 2: las tarjetas se suman siempre al total de gastos
     (antes dependían de filas "auto" en las listas de gastos). 3: config.hipoteca.
     4: gastos fijos con casilla "pagado" (los pendientes no suman hasta pagarlos). */
  var VERSION = 4;
  var LISTAS_AUTO = { tarjetaPesos: "tarjeta en pesos", tarjetaDolares: "tarjeta en dólares", tarjetasTerceros: "tarjetas de otros" };

  /* Crédito hipotecario UVA. capitalUva manda si está cargado; si no, sale de
     montoPesos / UVA del día de otorgamiento. cuotaUvaBanco (opcional) pisa la
     cuota calculada, para usar el número exacto que informa el banco. */
  var HIPOTECA_VACIA = {
    montoPesos: 0, fechaOtorgamiento: "", capitalUva: 0,
    tna: 0, plazoMeses: 0, primeraCuota: "", sistema: "frances",
    cuotaUvaBanco: 0, seguros: 0, pct: 100,
    primeraCuotaPesos: 0      /* la primera suele ser distinta (días de interés extra): el monto exacto del banco */
  };

  var state = null;
  var listeners = [];
  var saveTimer = null;

  /* ---------------- persistencia ---------------- */

  /* v1 -> v2: se sacan las filas "auto" de gastos (ahora las tarjetas cuentan siempre).
     Si en un mes había consumos que NO se estaban sumando (no tenía su fila auto) o que
     se sumaban dos veces (fila auto repetida), el total de ese mes cambia: queda un aviso
     en mes.avisoTarjetas para revisarlo (por ej. filas de ajuste que ya los incluían). */
  function migrarTarjetasAGastos(mes, tuId) {
    var veces = {};
    ["gastosFijos", "gastosVariables"].forEach(function (lista) {
      mes[lista] = mes[lista].filter(function (row) {
        if (!row.auto) return true;
        veces[row.auto] = (veces[row.auto] || 0) + 1;
        return false;
      });
    });
    var avisos = [];
    Object.keys(LISTAS_AUTO).forEach(function (lista) {
      var campo = lista === "tarjetasTerceros" ? "monto" : tuId;
      var monto = U.sum(mes[lista], campo);
      if (!monto) return;
      if (!veces[lista]) avisos.push("La " + LISTAS_AUTO[lista] + " no se estaba sumando a los gastos de este mes; ahora sí.");
      else if (veces[lista] > 1) avisos.push("La " + LISTAS_AUTO[lista] + " se estaba sumando " + veces[lista] + " veces; ahora se suma una.");
    });
    if (avisos.length) mes.avisoTarjetas = avisos;
  }

  /* Completa lo que les falta a datos guardados con versiones anteriores de la app */
  function normalizar(st) {
    var versionPrevia = Number(st.version) || 1;
    st.config = st.config || {};
    st.meses = st.meses || {};
    /* personas: antes era {p1,p2}; ahora es una lista, así se puede agregar más de dos.
       Los ids "p1"/"p2" se mantienen para que las filas de tarjeta guardadas sigan sirviendo. */
    if (!Array.isArray(st.config.personas)) {
      var p = st.config.personas || { p1: "Persona 1", p2: "Persona 2" };
      st.config.personas = [{ id: "p1", nombre: p.p1 || "Persona 1" }];
      if (p.p2) st.config.personas.push({ id: "p2", nombre: p.p2 });
    }
    if (!st.config.personas.length) st.config.personas = [{ id: "p1", nombre: "Vos" }];
    if (st.config.viviendaTipo !== "hipotecario") st.config.viviendaTipo = "alquiler";
    st.config.hipoteca = Object.assign({}, HIPOTECA_VACIA, st.config.hipoteca || {});
    if (!Array.isArray(st.config.presupuesto)) {
      st.config.presupuesto = JSON.parse(JSON.stringify(BM.seed.config.presupuesto));
    }
    /* v4: "fijo/variable" pasó a "necesario/gusto"; solo se renombran los nombres de fábrica */
    var NOMBRES_NUEVOS = { "Gastos fijos": "Necesidades", "Gastos variables": "Gustos" };
    st.config.presupuesto.forEach(function (parte) {
      if (NOMBRES_NUEVOS[parte.nombre]) parte.nombre = NOMBRES_NUEVOS[parte.nombre];
    });
    if (!Array.isArray(st.config.tarjetas) || !st.config.tarjetas.length) {
      st.config.tarjetas = [{ id: "visa", nombre: "Visa" }];
    }
    var primeraTarjeta = st.config.tarjetas[0].id;
    var tuId = st.config.personas[0].id;
    Object.keys(st.meses).forEach(function (id) {
      var mes = st.meses[id];
      mes.id = id;
      ["ingresos", "ahorros", "inversiones", "proyectos", "gastosFijos", "gastosVariables",
       "tarjetaPesos", "tarjetaDolares", "tarjetasTerceros", "alquiler"].forEach(function (lista) {
        if (!Array.isArray(mes[lista])) mes[lista] = [];
      });
      if (versionPrevia < 2) migrarTarjetasAGastos(mes, tuId);
      if (typeof mes.balanceAnterior !== "number") mes.balanceAnterior = Number(mes.balanceAnterior) || 0;
      mes.tarjetaPesos.concat(mes.tarjetaDolares).forEach(function (row) {
        if (!row.tarjeta) row.tarjeta = primeraTarjeta;
      });
      mes.ahorros.concat(mes.inversiones).forEach(function (row) {
        if (!row.moneda) row.moneda = "ARS";
      });
      /* categoría de presupuesto (fijo/disfrute) por fila, en toda tabla de gastos.
         Migración: lo que ya vivía en "gastos fijos" arranca como fijo; el resto
         (variables, tarjetas, terceros) arranca como disfrute, que es como contaba
         antes de que existiera esta marca. */
      mes.gastosFijos.forEach(function (row) {
        if (row.disfrute === undefined) row.disfrute = false;
        /* lo cargado antes de que existiera la casilla ya estaba pagado (y sumaba) */
        if (row.pagado === undefined) row.pagado = true;
      });
      mes.gastosVariables.concat(mes.tarjetaPesos, mes.tarjetaDolares, mes.tarjetasTerceros).forEach(function (row) {
        if (row.disfrute === undefined) row.disfrute = true;
      });
      if (typeof mes.ahorroAnterior !== "number") mes.ahorroAnterior = 0;
      if (typeof mes.inversionAnterior !== "number") mes.inversionAnterior = 0;
      if (mes.ahorroAnteriorMoneda !== "USD") mes.ahorroAnteriorMoneda = "ARS";
      if (mes.inversionAnteriorMoneda !== "USD") mes.inversionAnteriorMoneda = "ARS";
    });
    if (!st.meses[st.mesActivo]) st.mesActivo = Object.keys(st.meses).sort().pop();
    st.version = VERSION;
    return st;
  }

  var uid = null;              /* con sesión: la cache y la nube son de este usuario */
  var syncTimer = null;
  var cambiosSinSubir = 0;      /* cuántas ediciones hubo desde la última subida exitosa */
  var estadoSync = "local";     /* local | guardando | guardado | sin-conexion | error */
  var errorSync = "";

  function clave(sufijo) { return KEY + (uid ? ":" + uid : "") + (sufijo || ""); }
  function leer(k) { try { return global.localStorage.getItem(k); } catch (e) { return null; } }
  function escribir(k, v) {
    try { if (v === null) global.localStorage.removeItem(k); else global.localStorage.setItem(k, v); } catch (e) { /* modo privado, sin espacio */ }
  }

  function desdeCache() {
    var raw = leer(clave());
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.meses) return normalizar(parsed);
      } catch (e) { /* datos corruptos */ }
    }
    return null;
  }

  /* Sin login: datos de este dispositivo, o los de ejemplo la primera vez */
  function load() {
    uid = null;
    state = desdeCache() || normalizar(JSON.parse(JSON.stringify(BM.seed)));
    return state;
  }

  /* Con login: la cache de ese usuario, o un estado vacío si es la primera vez en este dispositivo */
  function abrirUsuario(nuevoUid) {
    uid = nuevoUid;
    escribir(KEY + ":ultimo-uid", uid);
    state = desdeCache() || normalizar(BM.estadoVacio());
    cambiosSinSubir = leer(clave(":pendiente")) ? 1 : 0;
    setSync(cambiosSinSubir ? "sin-conexion" : "guardando");
    return state;
  }

  function cerrarUsuario() {
    uid = null;
    clearTimeout(syncTimer);
    setSync("local");
  }

  function setSync(nuevo, detalle) {
    estadoSync = nuevo;
    errorSync = detalle || "";
    if (BM.alCambiarSync) BM.alCambiarSync(estadoSync, errorSync);
  }
  function getSync() { return { estado: estadoSync, error: errorSync, pendiente: cambiosSinSubir > 0 }; }

  /* Una subida a la vez: si llega otra mientras hay una en vuelo, se encola una sola
     más (que sube el estado más nuevo). Así una subida vieja nunca pisa a una nueva. */
  var subidaEnCurso = null;
  var otraSubida = false;
  function subir() {
    if (!uid || !BM.nube || !BM.nube.usuario) return Promise.resolve();
    if (global.navigator && global.navigator.onLine === false) { setSync("sin-conexion"); return Promise.resolve(); }
    if (subidaEnCurso) { otraSubida = true; return subidaEnCurso; }
    var hasta = cambiosSinSubir;
    setSync("guardando");
    subidaEnCurso = BM.nube.subir(state).then(function () {
      cambiosSinSubir -= hasta;
      if (cambiosSinSubir <= 0) { cambiosSinSubir = 0; escribir(clave(":pendiente"), null); }
      setSync(cambiosSinSubir ? "guardando" : "guardado");
    }, function (err) {
      otraSubida = false;
      var offline = global.navigator && global.navigator.onLine === false;
      setSync(offline ? "sin-conexion" : "error", err && err.message);
    }).then(function () {
      subidaEnCurso = null;
      if (otraSubida) { otraSubida = false; return subir(); }
    });
    return subidaEnCurso;
  }

  /* Al abrir la app o volver a ella. Si hay cambios locales sin subir, ganan ellos;
     si no, manda lo que está en la nube. Devuelve true si cambiaron los datos en pantalla. */
  /* Un texto por documento (config y cada mes), para ver qué cambió entre dos momentos */
  function fotoDocs(st) {
    var docs = { "@config": JSON.stringify(st.config) };
    Object.keys(st.meses).forEach(function (id) { docs[id] = JSON.stringify(st.meses[id]); });
    return docs;
  }

  function sincronizar() {
    if (!uid || !BM.nube || !BM.nube.usuario) return Promise.resolve(false);
    if (cambiosSinSubir > 0) return subir().then(function () { return false; });
    setSync("guardando");
    var edicionesAlBajar = ediciones;
    var fotoAlBajar = fotoDocs(state);
    return BM.nube.bajar().then(function (remoto) {
      if (!remoto) {
        /* primera vez de esta cuenta: lo que haya en este dispositivo pasa a la nube */
        cambiosSinSubir = 1;
        return subir().then(function () { return false; });
      }
      var migrado = (Number(remoto.version) || 1) < VERSION;
      remoto.mesActivo = state.mesActivo;
      remoto = normalizar(remoto);
      var aSubir = migrado;
      /* Se editó algo mientras se bajaba: se toma la nube, pero los documentos que se
         tocaron acá (config o meses, incluidos los creados o borrados) quedan como acá.
         Así no se pisan ni los cambios locales ni los de otros dispositivos. */
      if (ediciones !== edicionesAlBajar) {
        var ahora = fotoDocs(state);
        Object.keys(Object.assign({}, fotoAlBajar, ahora)).forEach(function (k) {
          if (fotoAlBajar[k] === ahora[k]) return;
          if (k === "@config") remoto.config = state.config;
          else if (k in ahora) remoto.meses[k] = state.meses[k];
          else delete remoto.meses[k];
        });
        if (!remoto.meses[remoto.mesActivo]) remoto.mesActivo = state.mesActivo;
        aSubir = true;
      }
      BM.nube.aceptarBajada();
      var antes = JSON.stringify({ c: state.config, m: state.meses });
      var despues = JSON.stringify({ c: remoto.config, m: remoto.meses });
      setSync("guardado");
      if (antes === despues && !aSubir) return false;
      state = remoto;
      escribir(clave(), JSON.stringify(state));
      /* datos migrados o mezclados: se sube lo que difiere de la nube */
      if (aSubir) { cambiosSinSubir++; escribir(clave(":pendiente"), "1"); subir(); }
      return antes !== despues;
    }, function (err) {
      var offline = global.navigator && global.navigator.onLine === false;
      setSync(offline ? "sin-conexion" : "error", err && err.message);
      return false;
    });
  }

  var ediciones = 0;            /* cuenta toda edición, se haya subido o no (para sincronizar) */
  function persist() {
    ediciones++;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { escribir(clave(), JSON.stringify(state)); }, 250);
    if (uid) {
      cambiosSinSubir++;
      escribir(clave(":pendiente"), "1");
      clearTimeout(syncTimer);
      syncTimer = setTimeout(subir, 1200);
    }
  }

  function emit() {
    persist();
    listeners.forEach(function (fn) { fn(state); });
  }

  function subscribe(fn) { listeners.push(fn); }

  /* ---------------- accesos ---------------- */

  function getState() { return state; }
  function mesActual() { return state.meses[state.mesActivo]; }
  function personas() { return state.config.personas; }

  function mesesOrdenados() {
    return Object.keys(state.meses).sort();
  }

  function setMesActivo(id) {
    if (state.meses[id]) { state.mesActivo = id; emit(); }
  }

  function setDolar(valor) {
    mesActual().dolar = valor || 0;
    emit();
  }

  /* El balance anterior se carga a mano solo en un mes "de arranque" (el primero, o uno
     donde se cortó la cadena); en los demás se calcula solo desde el mes anterior. */
  function setBalanceAnterior(valor) {
    mesActual().balanceAnterior = valor || 0;
    emit();
  }

  function esArranque(mes) {
    mes = mes || mesActual();
    return !!mes.balanceArranque || mesesOrdenados()[0] === mes.id;
  }

  /* Corta (o vuelve a unir) la cadena del balance en el mes actual. Al cortarla, el
     número a mano arranca en lo que venía calculado, así no salta nada en pantalla. */
  function setBalanceArranque(valor) {
    var mes = mesActual();
    if (valor) mes.balanceAnterior = calc(mes).balanceAnterior;
    mes.balanceArranque = !!valor;
    emit();
  }

  function descartarAvisoTarjetas() {
    delete mesActual().avisoTarjetas;
    emit();
  }

  function setAhorroAnterior(valor) {
    mesActual().ahorroAnterior = valor || 0;
    emit();
  }

  function setInversionAnterior(valor) {
    mesActual().inversionAnterior = valor || 0;
    emit();
  }

  function setAhorroAnteriorMoneda(moneda) {
    mesActual().ahorroAnteriorMoneda = moneda === "USD" ? "USD" : "ARS";
    emit();
  }

  function setInversionAnteriorMoneda(moneda) {
    mesActual().inversionAnteriorMoneda = moneda === "USD" ? "USD" : "ARS";
    emit();
  }

  function setViviendaTipo(tipo) {
    state.config.viviendaTipo = tipo === "hipotecario" ? "hipotecario" : "alquiler";
    emit();
  }

  /* ---------------- hipoteca UVA ---------------- */

  function setHipoteca(campo, valor) {
    if (!(campo in HIPOTECA_VACIA)) return;
    state.config.hipoteca[campo] = valor;
    emit();
  }

  /* fecha "YYYY-MM-DD" + n meses, con el día recortado al largo del mes (31/1 + 1 = 28/2) */
  function sumarMeses(fecha, n) {
    var p = fecha.split("-").map(Number);
    var y = p[0], m = p[1] - 1 + n;
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    var ultimo = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return y + "-" + String(m + 1).padStart(2, "0") + "-" + String(Math.min(p[2], ultimo)).padStart(2, "0");
  }

  /* Cronograma completo del crédito. uvaEn(fecha) -> {valor, estimado} | null
     (lo da BM.cotizaciones). Devuelve { faltan: [...] } si faltan datos para calcular. */
  function cronogramaHipoteca(uvaEn) {
    var hp = state.config.hipoteca;
    var faltan = [];
    var capital = Number(hp.capitalUva) || 0;
    var uvaOtorg = null;
    if (!capital && hp.montoPesos && hp.fechaOtorgamiento) {
      uvaOtorg = uvaEn(hp.fechaOtorgamiento);
      if (uvaOtorg) capital = hp.montoPesos / uvaOtorg.valor;
    }
    if (!capital) faltan.push("el capital (en UVAs, o el monto en pesos y la fecha en que se otorgó)");
    if (!(hp.plazoMeses > 0)) faltan.push("el plazo en meses");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(hp.primeraCuota || "")) faltan.push("la fecha de la primera cuota");
    if (!(hp.tna > 0) && !(hp.cuotaUvaBanco > 0)) faltan.push("la tasa (TNA)");
    if (faltan.length) return { faltan: faltan };

    var n = Math.round(hp.plazoMeses);
    var i = (Number(hp.tna) || 0) / 100 / 12;
    var aleman = hp.sistema === "aleman";
    var cuotaFrancesa = i ? capital * i / (1 - Math.pow(1 + i, -n)) : capital / n;
    if (!aleman && hp.cuotaUvaBanco > 0) cuotaFrancesa = Number(hp.cuotaUvaBanco);
    var pct = (hp.pct === undefined || hp.pct === null ? 100 : Number(hp.pct)) / 100;
    var seguros = Number(hp.seguros) || 0;

    var saldo = capital, cuotas = [];
    for (var k = 1; k <= n && saldo > 1e-6; k++) {
      var interes = saldo * i;
      var amort = aleman ? capital / n : cuotaFrancesa - interes;
      if (k === n || amort > saldo) amort = saldo;
      var cuotaUva = amort + interes;
      saldo -= amort;
      var fecha = sumarMeses(hp.primeraCuota, k - 1);
      var uva = uvaEn(fecha);
      var pesos = uva ? cuotaUva * uva.valor + seguros : null;
      var informada = k === 1 && hp.primeraCuotaPesos > 0;
      if (informada) pesos = Number(hp.primeraCuotaPesos);
      cuotas.push({
        n: k, fecha: fecha, mesId: fecha.slice(0, 7),
        cuotaUva: cuotaUva, interesUva: interes, amortUva: amort, saldoUva: Math.max(saldo, 0),
        uva: uva ? uva.valor : null, estimado: informada ? false : (uva ? uva.estimado : true), informada: informada,
        pesos: pesos, tuParte: pesos === null ? null : pesos * pct
      });
    }
    return { capitalUva: capital, uvaOtorgamiento: uvaOtorg, plazo: n, cuotas: cuotas, pct: pct * 100 };
  }

  /* Pone (o actualiza) la cuota en los gastos fijos del mes activo. La fila queda
     marcada con hipoteca:true para encontrarla de nuevo (y se copia al mes siguiente). */
  function cargarCuotaHipoteca(monto, desc) {
    var lista = mesActual().gastosFijos;
    var fila = lista.find(function (r) { return r.hipoteca; });
    if (fila) {
      fila.monto = Math.round(monto);
      fila.desc = desc;
      delete fila.montoFormula;
    } else {
      lista.unshift({ id: U.uid(), desc: desc, monto: Math.round(monto), disfrute: false, pagado: false, hipoteca: true });
    }
    emit();
  }

  /* ---------------- cuentas del mes (gastos fijos) ---------------- */

  /* Marca una cuenta como pagada, con lo que se pagó y cuándo. formula: la cuenta
     tipo "=20+23" si se pagó escribiendo una (como en las celdas de la tabla). */
  function pagarCuenta(rowId, monto, fecha, formula) {
    var row = mesActual().gastosFijos.find(function (r) { return r.id === rowId; });
    if (!row) return;
    row.monto = monto;
    if (formula) row.montoFormula = formula; else delete row.montoFormula;
    row.pagado = true;
    row.fechaPago = fecha;
    emit();
  }

  /* Vuelve a "por pagar" (el monto queda de referencia) */
  function despagarCuenta(rowId) {
    var row = mesActual().gastosFijos.find(function (r) { return r.id === rowId; });
    if (!row) return;
    row.pagado = false;
    delete row.fechaPago;
    emit();
  }

  function filaHipoteca() {
    return mesActual().gastosFijos.find(function (r) { return r.hipoteca; }) || null;
  }

  /* ---------------- CRUD de filas ----------------
     listName: "ingresos" | "ahorros" | "inversiones" | "gastosFijos" | "gastosVariables"
               | "tarjetaPesos" | "tarjetaDolares" | "tarjetasTerceros" | "alquiler"
     Para proyectos: proyectoId + "ingresos" | "gastos"
     "presupuesto", "tarjetas" y "personas" no dependen del mes: viven en config y valen para todos.
  ------------------------------------------------- */

  function getList(listName, proyectoId) {
    if (listName === "presupuesto" || listName === "tarjetas" || listName === "personas") return state.config[listName];
    var mes = mesActual();
    if (proyectoId) {
      var p = (mes.proyectos || []).find(function (x) { return x.id === proyectoId; });
      return p ? p[listName] : [];
    }
    return mes[listName] || [];
  }

  function updateRow(listName, rowId, key, value, proyectoId) {
    var list = getList(listName, proyectoId);
    var row = list.find(function (x) { return x.id === rowId; });
    if (!row) return;
    row[key] = value;
    emit();
  }

  function addRow(listName, template, proyectoId) {
    var list = getList(listName, proyectoId);
    var row = Object.assign({ id: U.uid() }, template || {});
    list.push(row);
    emit();
    return row;
  }

  function deleteRow(listName, rowId, proyectoId) {
    var list = getList(listName, proyectoId);
    if (listName === "personas" && list.length <= 1) return; /* siempre tiene que quedar al menos vos */
    var i = list.findIndex(function (x) { return x.id === rowId; });
    if (i !== -1) { list.splice(i, 1); emit(); }
  }

  /* ---------------- proyectos ---------------- */

  function addProyecto(nombre) {
    var mes = mesActual();
    if (!mes.proyectos) mes.proyectos = [];
    var p = { id: U.uid(), nombre: nombre || "Proyecto nuevo", pct: 100, ingresos: [], gastos: [] };
    mes.proyectos.push(p);
    emit();
    return p;
  }

  /* campo: "nombre" | "pct" (tu parte del neto, en %; 100 = todo tuyo) */
  function updateProyecto(proyectoId, campo, valor) {
    var p = (mesActual().proyectos || []).find(function (x) { return x.id === proyectoId; });
    if (p) { p[campo] = valor; emit(); }
  }

  function deleteProyecto(proyectoId) {
    var mes = mesActual();
    var i = (mes.proyectos || []).findIndex(function (x) { return x.id === proyectoId; });
    if (i !== -1) { mes.proyectos.splice(i, 1); emit(); }
  }

  /* ---------------- meses ---------------- */

  function crearMes(id, opciones) {
    if (state.meses[id]) { state.mesActivo = id; emit(); return state.meses[id]; }
    opciones = opciones || {};
    var base = mesActual();
    var nuevo = {
      id: id,
      dolar: base ? base.dolar : 1000,
      /* con "arrastrar", el balance anterior se calcula solo (y sigue los cambios del mes
         anterior); sin arrastrar, este mes arranca la cuenta de cero */
      balanceAnterior: 0,
      balanceArranque: !(opciones.arrastrarBalance && base),
      /* el ahorro y la inversión acumulados siempre siguen del mes anterior: a diferencia
         del balance, no tiene sentido "cortar" la cuenta al crear un mes nuevo */
      ahorroAnterior: base ? calc(base).ahorroFinal : 0,
      inversionAnterior: base ? calc(base).inversionFinal : 0,
      ahorroAnteriorMoneda: "ARS", inversionAnteriorMoneda: "ARS",
      ingresos: [], ahorros: [], inversiones: [], proyectos: [],
      gastosFijos: [], gastosVariables: [],
      tarjetaPesos: [], tarjetaDolares: [], tarjetasTerceros: [], alquiler: []
    };

    /* "3/6" -> "4/6"; null si la cuota ya era la última (o no es una cuota) */
    function siguienteCuota(cuota) {
      var m = String(cuota || "").match(/^\s*(\d+)\s*\/\s*(\d+)\s*$/);
      if (!m) return null;
      var n = parseInt(m[1], 10), total = parseInt(m[2], 10);
      return n < total ? (n + 1) + "/" + total : null;
    }

    /* De la tarjeta pasan al mes siguiente los consumos fijos (con su monto)
       y las cuotas que no terminaron (con la cuota avanzada) */
    function copiarTarjeta(lista) {
      return (lista || []).reduce(function (acc, row) {
        var tieneCuota = String(row.cuota || "").trim() !== "";
        var sig = tieneCuota ? siguienteCuota(row.cuota) : null;
        if (tieneCuota && sig) acc.push(Object.assign({}, row, { id: U.uid(), cuota: sig }));
        else if (!tieneCuota && row.fijo) acc.push(Object.assign({}, row, { id: U.uid() }));
        return acc;
      }, []);
    }

    function copiar(lista, limpiarMontos) {
      var personaIds = state.config.personas.map(function (p) { return p.id; });
      return (lista || []).map(function (row) {
        var copia = Object.assign({}, row, { id: U.uid() });
        if (limpiarMontos) {
          ["monto"].concat(personaIds).forEach(function (k) {
            if (k in copia) { copia[k] = 0; delete copia[k + "Formula"]; }
          });
        }
        return copia;
      });
    }

    if (opciones.copiarFijos && base) {
      /* los fijos arrancan el mes sin pagar, con el monto del mes anterior de referencia */
      nuevo.gastosFijos = copiar(base.gastosFijos, false).map(function (row) {
        row.pagado = false;
        delete row.fechaPago;
        return row;
      });
      nuevo.alquiler = copiar(base.alquiler, false);
    }
    if (opciones.copiarTarjetas && base) {
      nuevo.tarjetaPesos = copiarTarjeta(base.tarjetaPesos);
      nuevo.tarjetaDolares = copiarTarjeta(base.tarjetaDolares);
      nuevo.tarjetasTerceros = copiarTarjeta(base.tarjetasTerceros);
    }
    if (opciones.copiarIngresos && base) {
      nuevo.ingresos = copiar(base.ingresos, false);
    }
    if (opciones.copiarEstructura && base) {
      nuevo.gastosVariables = copiar(base.gastosVariables, true);
      nuevo.proyectos = (base.proyectos || []).map(function (p) {
        return { id: U.uid(), nombre: p.nombre, pct: p.pct === undefined ? 100 : p.pct,
                 ingresos: copiar(p.ingresos, true), gastos: copiar(p.gastos, true) };
      });
    }

    /* si el mes nuevo queda primero, el que era primero conserva su balance cargado a mano */
    var primero = mesesOrdenados()[0];
    if (primero && id < primero) state.meses[primero].balanceArranque = true;
    /* si queda en el medio y arranca de cero, los meses de después no tienen por qué
       cambiar: el siguiente se queda con el balance que traía */
    var siguienteId = mesesOrdenados().filter(function (x) { return x > id; })[0];
    if (siguienteId && nuevo.balanceArranque) {
      var sig = state.meses[siguienteId];
      if (!sig.balanceArranque) { sig.balanceAnterior = calc(sig).balanceAnterior; sig.balanceArranque = true; }
    }

    state.meses[id] = nuevo;
    state.mesActivo = id;
    emit();
    return nuevo;
  }

  function borrarMes(id) {
    if (Object.keys(state.meses).length <= 1) return false;
    /* si se borra el primero, el que pasa a ser primero se queda con el balance que traía */
    var ids = mesesOrdenados();
    if (ids[0] === id) {
      var segundo = state.meses[ids[1]];
      if (!segundo.balanceArranque) {
        segundo.balanceAnterior = calc(segundo).balanceAnterior;
        segundo.balanceArranque = true;
      }
    }
    delete state.meses[id];
    if (state.mesActivo === id) state.mesActivo = mesesOrdenados().pop();
    emit();
    return true;
  }

  /* Recorre los meses en orden y hace que el ahorro y la inversión "de antes de este mes"
     de cada uno sea el acumulado final del mes anterior. Sirve para arreglar la cadena
     cuando quedó cortada (ej. meses importados de un Excel que no tenía este dato) o
     cuando se editó "antes de este mes" a mano en algún mes intermedio. El primero de
     todos no se toca: ahí vive el punto de partida. */
  function recalcularAcumulados() {
    var ids = mesesOrdenados();
    for (var i = 1; i < ids.length; i++) {
      var anterior = calc(state.meses[ids[i - 1]]);
      var actual = state.meses[ids[i]];
      actual.ahorroAnterior = anterior.ahorroFinal;
      actual.inversionAnterior = anterior.inversionFinal;
      actual.ahorroAnteriorMoneda = "ARS";
      actual.inversionAnteriorMoneda = "ARS";
    }
    emit();
  }

  /* ---------------- cálculos ---------------- */

  /* Todos los totales del mes, incluido el balance que viene encadenado de los anteriores */
  function calc(mes) {
    mes = mes || mesActual();
    var c = calcMes(mes);
    c.balanceAnterior = balanceAnteriorDe(mes);
    c.balanceFinal = c.balanceAnterior + c.balanceDelMes;
    /* con qué cerraría el mes si se paga todo lo pendiente (al monto de referencia) */
    c.balanceSiPagasTodo = c.balanceDelMes - c.pendienteFijos;
    c.balanceArranque = esArranque(mes);
    return c;
  }

  /* Balance con el que arranca el mes: el cargado a mano en el último mes "de arranque"
     (el primero, o uno donde se cortó la cadena) más el balance de cada mes desde ahí. */
  function balanceAnteriorDe(mes) {
    var ids = mesesOrdenados();
    var idx = ids.indexOf(mes.id);
    if (idx === -1 || esArranque(mes)) return Number(mes.balanceAnterior) || 0;
    var inicio = idx - 1;
    while (inicio > 0 && !state.meses[ids[inicio]].balanceArranque) inicio--;
    var bal = Number(state.meses[ids[inicio]].balanceAnterior) || 0;
    for (var i = inicio; i < idx; i++) bal += calcMes(state.meses[ids[i]]).balanceDelMes;
    return bal;
  }

  /* Totales de un mes, sin mirar los otros meses */
  function calcMes(mes) {
    var dolar = Number(mes.dolar) || 0;

    function enPesos(row) {
      var monto = Number(row.monto) || 0;
      return row.moneda === "USD" ? monto * dolar : monto;
    }
    function sumaEnPesos(lista) {
      return (lista || []).reduce(function (a, row) { return a + enPesos(row); }, 0);
    }

    var totalIngresos = sumaEnPesos(mes.ingresos);

    /* Personas: cada una tiene una columna en las tablas de tarjeta, con su id como
       nombre de campo (row[persona.id]). La primera de la lista sos vos. */
    var personasConfig = (state && state.config.personas) || [];
    function sumaPersona(lista, personaId) { return U.sum(lista, personaId); }
    function sumaFila(row) {
      return personasConfig.reduce(function (a, p) { return a + (Number(row[p.id]) || 0); }, 0);
    }
    var porPersona = personasConfig.map(function (p) {
      return { id: p.id, nombre: p.nombre, pesos: sumaPersona(mes.tarjetaPesos, p.id), usd: sumaPersona(mes.tarjetaDolares, p.id) };
    });
    var tuId = personasConfig[0] && personasConfig[0].id;
    var tuTarjetaPesos = tuId ? sumaPersona(mes.tarjetaPesos, tuId) : 0;
    var tuTarjetaUsd = tuId ? sumaPersona(mes.tarjetaDolares, tuId) : 0;
    var totalTarjetaPesos = (mes.tarjetaPesos || []).reduce(function (a, r) { return a + sumaFila(r); }, 0);
    var totalTarjetaDolares = (mes.tarjetaDolares || []).reduce(function (a, r) { return a + sumaFila(r); }, 0);
    var totalTerceros = U.sum(mes.tarjetasTerceros, "monto");

    var tarjetasConfig = (state && state.config.tarjetas) || [];
    var porTarjeta = tarjetasConfig.map(function (t, i) {
      function deEsta(row) { return (row.tarjeta || (tarjetasConfig[0] && tarjetasConfig[0].id)) === t.id; }
      var pesos = (mes.tarjetaPesos || []).filter(deEsta);
      var usd = (mes.tarjetaDolares || []).filter(deEsta);
      return {
        id: t.id, nombre: t.nombre || ("Tarjeta " + (i + 1)),
        pesos: pesos.reduce(function (a, r) { return a + sumaFila(r); }, 0),
        usd: usd.reduce(function (a, r) { return a + sumaFila(r); }, 0)
      };
    });

    /* Gastos = lo cargado en Gastos + tu parte de tus tarjetas (los dólares, al dólar
       del mes) + lo que le pagás a otros por sus tarjetas. La parte de las otras
       personas en tus tarjetas no es gasto tuyo. */
    /* De los fijos cuenta solo lo pagado; lo pendiente se muestra aparte (falta pagar) */
    var fijosPagados = (mes.gastosFijos || []).filter(function (r) { return r.pagado !== false; });
    var fijosPendientes = (mes.gastosFijos || []).filter(function (r) { return r.pagado === false; });
    var totalFijos = U.sum(fijosPagados, "monto");
    var pendienteFijos = U.sum(fijosPendientes, "monto");
    var totalVariables = U.sum(mes.gastosVariables, "monto");
    var tuTarjetaUsdEnPesos = tuTarjetaUsd * dolar;
    var totalTarjetas = tuTarjetaPesos + tuTarjetaUsdEnPesos + totalTerceros;
    var totalGastos = totalFijos + totalVariables + totalTarjetas;

    /* Presupuesto mide "fijo" vs "disfrute" por la marca de cada fila, no por en qué lista
       vive: un gasto de la lista "fijos" puede marcarse disfrute, y viceversa. De las
       tarjetas cuenta solo tu parte, igual que en el total de gastos. */
    function categorizar(lista, campo) {
      return (lista || []).reduce(function (acc, r) {
        var m = Number(r[campo || "monto"]) || 0;
        if (r.disfrute) acc.disfrute += m; else acc.fijo += m;
        return acc;
      }, { fijo: 0, disfrute: 0 });
    }
    var catFijos = categorizar(fijosPagados);
    var catVariables = categorizar(mes.gastosVariables);
    var catTarjPesos = tuId ? categorizar(mes.tarjetaPesos, tuId) : { fijo: 0, disfrute: 0 };
    var catTarjUsd = tuId ? categorizar(mes.tarjetaDolares, tuId) : { fijo: 0, disfrute: 0 };
    var catTerceros = categorizar(mes.tarjetasTerceros);
    var realFijo = catFijos.fijo + catVariables.fijo + catTarjPesos.fijo + catTarjUsd.fijo * dolar + catTerceros.fijo;
    var realDisfrute = catFijos.disfrute + catVariables.disfrute + catTarjPesos.disfrute + catTarjUsd.disfrute * dolar + catTerceros.disfrute;

    var proyectos = (mes.proyectos || []).map(function (p) {
      var ing = U.sum(p.ingresos, "monto");
      var gas = U.sum(p.gastos, "monto");
      var netoTotal = ing - gas;
      var pct = (p.pct === undefined || p.pct === null || p.pct === "" || isNaN(Number(p.pct))) ? 100 : Number(p.pct);
      /* el gasto se resta primero del total del proyecto; recién sobre eso se aplica tu parte
         (para proyectos que se reparten con otra persona, ej. un socio) */
      return { id: p.id, nombre: p.nombre, pct: pct, ingresos: ing, gastos: gas, netoTotal: netoTotal, neto: netoTotal * pct / 100 };
    });
    var gananciaProyectos = proyectos.reduce(function (a, p) { return a + p.neto; }, 0);

    var totalAhorros = sumaEnPesos(mes.ahorros);
    var totalInversiones = sumaEnPesos(mes.inversiones);
    var ahorroAnteriorPesos = enPesos({ monto: mes.ahorroAnterior, moneda: mes.ahorroAnteriorMoneda });
    var inversionAnteriorPesos = enPesos({ monto: mes.inversionAnterior, moneda: mes.inversionAnteriorMoneda });
    var ahorroFinal = ahorroAnteriorPesos + totalAhorros;
    var inversionFinal = inversionAnteriorPesos + totalInversiones;
    /* Lo que se separa para ahorrar o invertir en el mes sale de la plata líquida: se resta
       del balance (y si se sacó de ahí, el movimiento es negativo y suma). */
    var totalAhorroInversion = totalAhorros + totalInversiones;
    var balanceDelMes = totalIngresos + gananciaProyectos - totalGastos - totalAhorroInversion;

    /* Presupuesto: cada parte es un % de lo que entró en el mes (ingresos + proyectos).
       Las partes de gastos son un tope (pasarse es malo); ahorro e inversión son una meta. */
    var baseReparto = totalIngresos + gananciaProyectos;
    var realPorFuente = {
      gastosFijos: realFijo, gastosVariables: realDisfrute,
      ahorros: totalAhorros, inversiones: totalInversiones
    };
    var presupuesto = ((state && state.config.presupuesto) || []).map(function (parte) {
      var pct = Number(parte.pct) || 0;
      var objetivo = baseReparto * pct / 100;
      var real = realPorFuente[parte.fuente] || 0;
      var tipo = parte.fuente === "ahorros" || parte.fuente === "inversiones" ? "meta" : "tope";
      return {
        id: parte.id, nombre: parte.nombre, fuente: parte.fuente, tipo: tipo,
        pct: pct, objetivo: objetivo, real: real, diferencia: objetivo - real,
        pctReal: baseReparto ? (real / baseReparto) * 100 : 0,
        avance: objetivo ? real / objetivo : 0
      };
    });
    var pctPresupuesto = presupuesto.reduce(function (a, p) { return a + p.pct; }, 0);

    return {
      dolar: dolar,
      totalIngresos: totalIngresos,
      totalFijos: totalFijos,
      pendienteFijos: pendienteFijos,
      cantPendientes: fijosPendientes.length,
      totalVariables: totalVariables,
      totalTarjetas: totalTarjetas,
      tuTarjetaUsdEnPesos: tuTarjetaUsdEnPesos,
      totalGastos: totalGastos,
      pctFijos: totalGastos ? Math.round((totalFijos / totalGastos) * 100) : 0,
      pctVariables: totalGastos ? Math.round((totalVariables / totalGastos) * 100) : 0,
      totalAhorroInversion: totalAhorroInversion,
      proyectos: proyectos,
      gananciaProyectos: gananciaProyectos,
      totalAhorros: totalAhorros,
      totalInversiones: totalInversiones,
      ahorroFinal: ahorroFinal,
      inversionFinal: inversionFinal,
      baseReparto: baseReparto,
      presupuesto: presupuesto,
      pctPresupuesto: pctPresupuesto,
      balanceDelMes: balanceDelMes,
      totalTarjetaPesos: totalTarjetaPesos, totalTarjetaDolares: totalTarjetaDolares,
      totalTerceros: totalTerceros,
      porPersona: porPersona, tuTarjetaPesos: tuTarjetaPesos, tuTarjetaUsd: tuTarjetaUsd,
      porTarjeta: porTarjeta,
      enPesos: enPesos
    };
  }

  function historico(cantidad) {
    var ids = mesesOrdenados().slice(-(cantidad || 6));
    return ids.map(function (id) {
      return { id: id, label: U.monthShort(id), valor: calc(state.meses[id]).balanceDelMes };
    });
  }

  /* ---------------- export / import ---------------- */

  function exportJSON() {
    return JSON.stringify(state, null, 2);
  }

  function importJSON(texto) {
    var parsed = JSON.parse(texto);
    if (!parsed || !parsed.meses) throw new Error("El archivo no tiene el formato esperado");
    state = normalizar(parsed);
    if (!state.meses[state.mesActivo]) state.mesActivo = mesesOrdenados().pop();
    emit();
  }

  function resetear() {
    var activo = state && state.mesActivo;
    state = normalizar(JSON.parse(JSON.stringify(BM.seed)));
    if (activo && state.meses[activo]) state.mesActivo = activo;
    emit();
  }

  BM.store = {
    load: load, subscribe: subscribe, emit: emit, getState: getState,
    abrirUsuario: abrirUsuario, cerrarUsuario: cerrarUsuario, sincronizar: sincronizar, subir: subir, getSync: getSync,
    mesActual: mesActual, mesesOrdenados: mesesOrdenados, setMesActivo: setMesActivo,
    personas: personas,
    setDolar: setDolar, setBalanceAnterior: setBalanceAnterior,
    esArranque: esArranque, setBalanceArranque: setBalanceArranque, descartarAvisoTarjetas: descartarAvisoTarjetas,
    setAhorroAnterior: setAhorroAnterior, setInversionAnterior: setInversionAnterior,
    setAhorroAnteriorMoneda: setAhorroAnteriorMoneda, setInversionAnteriorMoneda: setInversionAnteriorMoneda,
    setViviendaTipo: setViviendaTipo,
    setHipoteca: setHipoteca, cronogramaHipoteca: cronogramaHipoteca,
    cargarCuotaHipoteca: cargarCuotaHipoteca, filaHipoteca: filaHipoteca,
    pagarCuenta: pagarCuenta, despagarCuenta: despagarCuenta,
    getList: getList, updateRow: updateRow, addRow: addRow, deleteRow: deleteRow,
    addProyecto: addProyecto, updateProyecto: updateProyecto, deleteProyecto: deleteProyecto,
    crearMes: crearMes, borrarMes: borrarMes,
    calc: calc, historico: historico, recalcularAcumulados: recalcularAcumulados,
    exportJSON: exportJSON, importJSON: importJSON, resetear: resetear
  };
})(window);
