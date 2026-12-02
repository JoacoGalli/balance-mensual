/* =========================================================
   cotizaciones.js — dólar blue y UVA desde APIs públicas
   Expone: window.BM.cotizaciones
   - Blue hoy: dolarapi.com
   - Históricos de blue y UVA: api.argentinadatos.com
   - UVA de los próximos días: API del BCRA (variable 31). El BCRA publica el UVA
     hasta el día 15 del mes siguiente (sale del CER, que se conoce de antemano),
     así que la cuota del mes casi siempre se calcula con el valor real.
   Todo queda en una cache local (son datos públicos, no se suben a la nube) y se
   refresca si tiene más de una hora. Si una API falla, se sigue con lo que había.
   ========================================================= */
(function (global) {
  "use strict";

  var BM = global.BM;
  var KEY = "balance-mensual:cotizaciones";
  var VIGENCIA_MS = 60 * 60 * 1000;
  var DESDE = "2016-03-31";        /* primer UVA publicado */

  var URL_BLUE_HOY = "https://dolarapi.com/v1/dolares/blue";
  var URL_BLUE_HIST = "https://api.argentinadatos.com/v1/cotizaciones/dolares/blue";
  var URL_UVA_HIST = "https://api.argentinadatos.com/v1/finanzas/indices/uva";
  var URL_UVA_BCRA = "https://api.bcra.gob.ar/estadisticas/v4.0/monetarias/31";

  /* datos = { blueHoy: {compra, venta, fecha}, blue: [[fecha, venta]], uva: [[fecha, valor]],
               hoyUva: fecha del último dato "de hoy o antes", actualizado: ms } */
  var datos = leerCache() || { blueHoy: null, blue: [], uva: [], actualizado: 0 };
  var cargando = null;
  var listeners = [];

  function leerCache() {
    try {
      var raw = global.localStorage.getItem(KEY);
      var d = raw ? JSON.parse(raw) : null;
      return d && Array.isArray(d.uva) ? d : null;
    } catch (e) { return null; }
  }
  function guardarCache() {
    try { global.localStorage.setItem(KEY, JSON.stringify(datos)); } catch (e) { /* sin espacio: se vuelve a bajar */ }
  }

  /* fecha local YYYY-MM-DD (no UTC: a las 22 h de Argentina ya sería mañana) */
  function hoy() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function diasEntre(a, b) {
    return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
  }

  function json(url) {
    return fetch(url, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }

  function cargar(forzar) {
    if (cargando) return cargando;
    if (!forzar && datos.actualizado && Date.now() - datos.actualizado < VIGENCIA_MS) return Promise.resolve(datos);

    var desdeBcra = hoy();
    var hasta = new Date(); hasta.setDate(hasta.getDate() + 60);
    var hastaBcra = hasta.toISOString().slice(0, 10);

    var pedidos = [
      json(URL_BLUE_HOY).catch(function () { return null; }),
      json(URL_BLUE_HIST).catch(function () { return null; }),
      json(URL_UVA_HIST).catch(function () { return null; }),
      json(URL_UVA_BCRA + "?desde=" + desdeBcra + "&hasta=" + hastaBcra + "&limit=200").catch(function () { return null; })
    ];

    cargando = Promise.all(pedidos).then(function (res) {
      var blueHoy = res[0], blueHist = res[1], uvaHist = res[2], bcra = res[3];
      var algo = false;

      if (blueHoy && blueHoy.venta) {
        datos.blueHoy = { compra: blueHoy.compra, venta: blueHoy.venta, fecha: blueHoy.fechaActualizacion };
        algo = true;
      }
      if (Array.isArray(blueHist) && blueHist.length) {
        datos.blue = blueHist
          .filter(function (d) { return d.fecha >= DESDE && d.venta; })
          .map(function (d) { return [d.fecha, d.venta]; });
        algo = true;
      }

      /* UVA: histórico + los días que el BCRA ya publicó por adelantado (pisan a los otros) */
      var porFecha = {};
      if (Array.isArray(uvaHist) && uvaHist.length) {
        uvaHist.forEach(function (d) { if (d.valor) porFecha[d.fecha] = d.valor; });
      } else {
        datos.uva.forEach(function (d) { porFecha[d[0]] = d[1]; });
      }
      var detalle = bcra && bcra.results && bcra.results[0] && bcra.results[0].detalle;
      (detalle || []).forEach(function (d) { if (d.valor) porFecha[d.fecha] = Number(d.valor); });
      var fechas = Object.keys(porFecha).sort();
      if (fechas.length) {
        datos.uva = fechas.map(function (f) { return [f, Math.round(porFecha[f] * 100) / 100]; });
        algo = true;
      }

      if (!algo) throw new Error("No se pudieron traer las cotizaciones");
      datos.actualizado = Date.now();
      guardarCache();
      listeners.forEach(function (fn) { fn(datos); });
      return datos;
    }).finally(function () { cargando = null; });
    return cargando;
  }

  /* ---------------- consultas ---------------- */

  /* índice del último dato con fecha <= f (búsqueda binaria), -1 si no hay */
  function indiceHasta(serie, f) {
    var lo = 0, hi = serie.length - 1, r = -1;
    while (lo <= hi) {
      var m = (lo + hi) >> 1;
      if (serie[m][0] <= f) { r = m; lo = m + 1; } else hi = m - 1;
    }
    return r;
  }

  /* Cuánto sube el UVA por día, mirando los últimos 30 días publicados */
  function tasaDiaria() {
    var s = datos.uva;
    if (s.length < 2) return 0;
    var ult = s[s.length - 1];
    var i = indiceHasta(s, sumarDias(ult[0], -30));
    if (i < 0) i = 0;
    var dias = diasEntre(s[i][0], ult[0]);
    if (dias <= 0) return 0;
    return Math.pow(ult[1] / s[i][1], 1 / dias) - 1;
  }

  function sumarDias(f, n) {
    var d = new Date(f + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }

  /* UVA de una fecha: el publicado si ya existe; si no, proyectado con el ritmo
     de los últimos 30 días. { valor, estimado, fecha } o null si no hay datos. */
  function uvaEn(f) {
    var s = datos.uva;
    if (!s.length || !f) return null;
    var ult = s[s.length - 1];
    if (f <= ult[0]) {
      var i = indiceHasta(s, f);
      if (i < 0) return null;
      return { valor: s[i][1], estimado: false, fecha: s[i][0] };
    }
    var dias = diasEntre(ult[0], f);
    return { valor: ult[1] * Math.pow(1 + tasaDiaria(), dias), estimado: true, fecha: f };
  }

  /* El UVA de hoy (o el último publicado antes de hoy) */
  function uvaHoy() { return uvaEn(hoy()); }

  BM.cotizaciones = {
    cargar: cargar,
    datos: function () { return datos; },
    uvaEn: uvaEn,
    uvaHoy: uvaHoy,
    /* inflación mensual implícita en el UVA (ritmo de los últimos 30 días) */
    ritmoMensual: function () { return Math.pow(1 + tasaDiaria(), 30) - 1; },
    hoy: hoy,
    indiceHasta: indiceHasta,
    alActualizar: function (fn) { listeners.push(fn); }
  };
})(window);
