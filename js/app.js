/* =========================================================
   app.js — shell, navegación y render de todas las vistas
   ========================================================= */
(function (global) {
  "use strict";

  var BM = global.BM;
  var U = BM.utils;
  var store = BM.store;

  var ICONS = {
    resumen: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="5" rx="1.5"/><rect x="13" y="10" width="8" height="11" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/></svg>',
    ingresos: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17 L10 11 L14 15 L20 7"/><path d="M14 7 H20 V13"/></svg>',
    gastos: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7 L10 13 L14 9 L20 17"/><path d="M20 11 V17 H14"/></svg>',
    freelance: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7 V5 a1.5 1.5 0 0 1 1.5 -1.5 h3 A1.5 1.5 0 0 1 15 5 V7"/><path d="M3 13 H21"/></svg>',
    presupuesto: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 A9 9 0 1 0 21 12 H12 Z"/><path d="M15 3.5 A9 9 0 0 1 20.5 9 H15 Z"/></svg>',
    tarjetas: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10 H21.5"/><path d="M6 15 H10"/></svg>',
    balance: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 V22"/><path d="M5 6 H19"/><path d="M5 6 L2.5 12 A2.5 3 0 0 0 7.5 12 Z"/><path d="M19 6 L16.5 12 A2.5 3 0 0 0 21.5 12 Z"/></svg>',
    hipoteca: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 L12 3.5 L21 11"/><path d="M5.5 9 V20 H18.5 V9"/><path d="M10 20 V14 H14 V20"/></svg>',
    cotizaciones: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3 V21 H21"/><path d="M7 15 L11 10 L14 13 L20 6"/></svg>',
    ajustes: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M21.5 12h-3M5.5 12h-3M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1M18.7 18.7l-2.1-2.1M7.4 7.4L5.3 5.3"/></svg>'
  };

  var VISTAS = [
    { id: "resumen",  label: "Resumen",  titulo: "Resumen",             sub: "La foto del mes: qué entró, qué salió y con cuánto cerrás." },
    { id: "ingresos", label: "Ingresos", titulo: "Ingresos",             sub: "Lo que cobrás en el mes, y lo que separás para ahorrar e invertir." },
    { id: "freelance", label: "Freelance", titulo: "Freelance",          sub: "Cada proyecto con sus ingresos y sus gastos. Lo que ganás neto se suma al mes." },
    { id: "gastos",   label: "Gastos",   titulo: "Gastos",               sub: "Las cuentas que pagás cada mes y lo que gastás en el día a día." },
    { id: "presupuesto", label: "Presupuesto", titulo: "Presupuesto",   sub: "Qué parte de lo que entra va a cada cosa, y cómo vas este mes." },
    { id: "tarjetas", label: "Tarjetas", titulo: "Tarjetas",             sub: "Tus tarjetas en pesos y en dólares, con el corte por persona, las cuotas y lo fijo." },
    { id: "balance",  label: "Balance",  titulo: "Alquiler y balance",   sub: "El reparto del alquiler y cómo cierra el mes." },
    { id: "hipoteca", label: "Hipoteca", titulo: "Hipoteca",             sub: "Tu crédito UVA: cuántas UVAs pagás cada mes y cuánto da en pesos." },
    { id: "cotizaciones", label: "Cotizaciones", titulo: "Cotizaciones", sub: "Dólar blue y UVA de hoy, y cómo vinieron." },
    { id: "ajustes",  label: "Ajustes",  titulo: "Ajustes",              sub: "Personas, meses y copia de seguridad de tus datos." }
  ];
  function vista(id) { return VISTAS.find(function (v) { return v.id === id; }); }

  var vistaActiva = "resumen";

  /* Necesario | Gusto: para Presupuesto, en toda tabla de gastos (guarda row.disfrute) */
  var COL_TIPO = { key: "disfrute", label: "Tipo", type: "etiqueta", labels: ["Necesario", "Gusto"],
    title: "Para Presupuesto: si es una necesidad o un gusto. Tocá para cambiar" };

  /* ---------------- helpers de DOM ---------------- */
  function h(tag, attrs, hijos) {
    var n = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      if (k === "class") n.className = attrs[k];
      else if (k === "html") n.innerHTML = attrs[k];
      else if (k === "text") n.textContent = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
      else if (k === "dataset") Object.assign(n.dataset, attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    (hijos || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function panel(titulo, extra) {
    var head = h("div", { class: "panel-head" }, [h("h3", { text: titulo })]);
    if (extra) head.appendChild(extra);
    return h("div", { class: "panel" }, [head]);
  }

  /* ---------------- toast con acción ---------------- */
  var toastTimer = null;
  function toast(msg, actionLabel, actionFn) {
    var t = document.getElementById("toast");
    t.innerHTML = "";
    t.appendChild(document.createTextNode(msg));
    if (actionLabel) {
      var b = h("button", {
        class: "btn small ghost", text: actionLabel,
        style: "margin-left:12px;background:transparent;color:inherit;border-color:currentColor",
        onclick: function () { t.classList.remove("show"); actionFn(); }
      });
      t.appendChild(b);
      t.style.pointerEvents = "auto";
    } else {
      t.style.pointerEvents = "none";
    }
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); t.style.pointerEvents = "none"; }, actionLabel ? 5000 : 2400);
  }
  BM.ui = { toast: toast };

  /* ---------------- shell ---------------- */
  function construirShell() {
    var app = document.getElementById("app");
    app.innerHTML = "";

    var sidebar = h("aside", { class: "sidebar" }, [
      h("div", { class: "brand" }, [
        h("span", { class: "brand-mark" }),
        h("div", {}, [h("h1", { text: "Balance" }), h("span", { text: "tu plata, mes a mes" })])
      ]),
      h("div", { class: "month-picker" }, [
        h("select", { id: "month-select", "aria-label": "Mes" }),
        h("div", { class: "dolar-row" }, [
          h("label", { for: "dolar-input", text: "Dólar del mes" }),
          h("input", { id: "dolar-input", type: "text", inputmode: "decimal" })
        ])
      ]),
      h("nav", { class: "primary-nav", id: "nav-desktop", "aria-label": "Secciones" }),
      h("div", { class: "sidebar-foot" }, [
        h("div", { class: "sync", id: "sync-desktop", "aria-live": "off" }),
        h("div", { id: "sidebar-foot" })
      ])
    ]);

    var main = h("main", { class: "content" }, [
      h("div", { class: "mobile-topbar" }, [
        h("div", { class: "brand" }, [h("span", { class: "brand-mark" }), h("h1", { text: "Balance", style: "font-size:1.1rem" })]),
        h("div", { class: "mobile-topbar-der" }, [
          h("span", { class: "sync sync-punto", id: "sync-mobile", "aria-live": "off" }),
          h("input", { id: "dolar-input-mobile", class: "dolar-mobile", type: "text", inputmode: "decimal", "aria-label": "Dólar del mes" }),
          h("select", { id: "month-select-mobile", "aria-label": "Mes" })
        ])
      ])
    ]);

    VISTAS.forEach(function (v) {
      main.appendChild(h("section", { class: "view", id: "view-" + v.id }));
    });

    app.appendChild(h("div", { class: "app" }, [sidebar, main, h("nav", { class: "bottom-nav", id: "nav-mobile", "aria-label": "Secciones" })]));
    app.appendChild(h("div", { class: "toast", id: "toast", role: "status", "aria-live": "polite" }));
    app.appendChild(construirDialogMes());

    ["nav-desktop", "nav-mobile"].forEach(function (id) {
      var cont = document.getElementById(id);
      VISTAS.forEach(function (v) {
        cont.appendChild(h("button", {
          class: "nav-item" + (v.id === vistaActiva ? " active" : ""),
          dataset: { view: v.id },
          html: ICONS[v.id] + "<span>" + v.label + "</span>",
          onclick: function () { irA(v.id, true); global.scrollTo(0, 0); }
        }));
      });
    });

    document.getElementById("month-select").addEventListener("change", function (e) {
      cambiarMes(e.target.value);
    });
    document.getElementById("month-select-mobile").addEventListener("change", function (e) {
      cambiarMes(e.target.value);
    });

    /* el dólar del mes se edita en el costado (compu) o en la barra de arriba (celular) */
    ["dolar-input", "dolar-input-mobile"].forEach(function (id) {
      var dolarInput = document.getElementById(id);
      dolarInput.addEventListener("focus", function () {
        var v = store.mesActual().dolar;
        dolarInput.value = v ? String(v).replace(".", ",") : ""; dolarInput.select();
      });
      dolarInput.addEventListener("input", function () { store.setDolar(U.parseNum(dolarInput.value)); BM.refreshDerived(); });
      dolarInput.addEventListener("blur", function () { pintarDolar(); });
    });
  }

  function pintarDolar() {
    ["dolar-input", "dolar-input-mobile"].forEach(function (id) {
      var d = document.getElementById(id);
      if (d && document.activeElement !== d) d.value = "$" + U.fmtNum(store.mesActual().dolar);
    });
  }

  function cambiarMes(valor) {
    if (valor === "__nuevo__") {
      abrirDialogMes();
      sincronizarSelects();
      return;
    }
    store.setMesActivo(valor);
    renderTodo();
  }

  function sincronizarSelects() {
    var ids = store.mesesOrdenados();
    ["month-select", "month-select-mobile"].forEach(function (selId) {
      var sel = document.getElementById(selId);
      if (!sel) return;
      sel.innerHTML = "";
      ids.forEach(function (id) {
        sel.appendChild(h("option", { value: id, text: U.monthLabel(id) }));
      });
      sel.appendChild(h("option", { value: "__nuevo__", text: "＋ Nuevo mes…" }));
      sel.value = store.getState().mesActivo;
    });
    pintarDolar();
  }

  /* desdeNav: lo pidió el usuario, queda una entrada en el historial (botón atrás);
     si no (redibujos, arranque), se reemplaza la actual */
  function irA(id, desdeNav) {
    if (!vista(id)) id = "resumen";
    vistaActiva = id;
    /* la vista queda en la URL: sirve para recargar, favoritos y el botón atrás */
    if (location.hash !== "#" + id) {
      try { history[desdeNav ? "pushState" : "replaceState"](null, "", "#" + id); } catch (e) { /* file:// en algunos navegadores */ }
    }
    document.querySelectorAll(".view").forEach(function (v) { v.classList.toggle("active", v.id === "view-" + id); });
    /* Resumen y Presupuesto se dibujan enteros: al entrar, con los datos de ahora */
    if (id === "resumen") renderResumen();
    if (id === "presupuesto") dibujarPresupuesto();
    if (id === "cotizaciones") dibujarCotizaciones();
    document.querySelectorAll(".nav-item").forEach(function (b) {
      var activo = b.dataset.view === id;
      b.classList.toggle("active", activo);
      if (activo) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    /* en el celu la barra de abajo scrollea: que la vista activa quede a la vista */
    var activoMobile = document.querySelector("#nav-mobile .nav-item.active");
    if (activoMobile && activoMobile.scrollIntoView) activoMobile.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  /* ---------------- encabezado de vista ---------------- */
  function encabezado(vista, accion) {
    var izq = h("div", {}, [h("h2", { text: vista.titulo }), h("p", { text: vista.sub })]);
    var head = h("div", { class: "content-header" }, [izq]);
    if (accion) head.appendChild(accion);
    return head;
  }

  /* =========================================================
     VISTA: RESUMEN
     ========================================================= */
  function renderResumen() {
    var cont = document.getElementById("view-resumen");
    cont.innerHTML = "";
    cont.appendChild(encabezado(vista("resumen")));

    var c = store.calc();
    var mes = store.mesActual();

    /* --- hero: cómo cierra el mes, y la cuenta que lo explica --- */
    var aFavor = c.balanceDelMes >= 0;
    var nombreMes = U.MESES[parseInt(mes.id.split("-")[1], 10) - 1];

    function termino(op, label, valor, cls) {
      return h("div", { class: "eq-term" + (cls ? " " + cls : "") }, [
        h("span", { class: "eq-op", text: op || "", "aria-hidden": "true" }),
        h("div", { class: "eq-body" }, [
          h("span", { class: "eq-label", text: label }),
          h("span", { class: "eq-valor num", text: valor })
        ])
      ]);
    }

    cont.appendChild(h("section", { class: "hero" + (aFavor ? "" : " rojo"), "aria-label": "Cierre del mes" }, [
      h("p", { class: "hero-estado", text: nombreMes + (aFavor ? " cierra a favor" : " cierra en rojo") }),
      h("p", { class: "hero-monto num", text: U.fmtARS(c.balanceDelMes) }),
      h("p", { class: "hero-acumulado", html: "Con lo que venías arrastrando, quedás en <strong>" + U.fmtARS(c.balanceFinal) + "</strong>." +
        (c.cantPendientes ? " Te falta pagar ≈ <strong>" + U.fmtARS(c.pendienteFijos) + "</strong> de cuentas del mes: si pagás todo, el mes cierra en <strong>" +
          U.fmtARS(c.balanceSiPagasTodo) + "</strong>." : "") }),
      h("div", { class: "ecuacion" }, [
        termino(null, "Ingresos", U.fmtARS(c.totalIngresos)),
        termino("+", "Freelance", U.fmtARS(c.gananciaProyectos)),
        termino("−", "Gastos", U.fmtARS(c.totalGastos)),
        c.totalAhorroInversion ? termino("−", "Ahorro e inversión", U.fmtARS(c.totalAhorroInversion)) : null,
        termino("=", "Balance del mes", U.fmtARS(c.balanceDelMes), "resultado")
      ])
    ]));

    /* --- gráfico de balance --- */
    var pChart = panel("Balance de los últimos meses");
    var chartBox = h("div", { id: "chart-balance" });
    pChart.appendChild(chartBox);
    pChart.appendChild(h("div", { class: "chart-caption" }, [
      h("span", { html: '<span class="dot" style="background:var(--positive)"></span>Mes a favor' }),
      h("span", { html: '<span class="dot" style="background:var(--negative)"></span>Mes en rojo' })
    ]));

    /* --- en qué se fueron los gastos: cuentas del mes, día a día y tarjetas --- */
    var pctTarjetas = c.totalGastos ? Math.max(0, 100 - c.pctFijos - c.pctVariables) : 0;
    var pSplit = panel("Cuentas, día a día y tarjetas", h("span", { class: "count", text: c.pctFijos + "% cuentas" }));
    pSplit.appendChild(h("div", { class: "split-bar" }, [
      h("div", { style: "width:" + c.pctFijos + "%;background:var(--ink)" }),
      h("div", { style: "width:" + c.pctVariables + "%;background:var(--brand)" }),
      h("div", { style: "width:" + pctTarjetas + "%;background:var(--ink-3)" })
    ]));
    pSplit.appendChild(h("div", { class: "split-legend" }, [
      h("span", { html: '<span class="dot" style="background:var(--ink)"></span>Cuentas ' + U.fmtARS(c.totalFijos) }),
      h("span", { html: '<span class="dot" style="background:var(--brand)"></span>Día a día ' + U.fmtARS(c.totalVariables) }),
      h("span", { html: '<span class="dot" style="background:var(--ink-3)"></span>Tarjetas ' + U.fmtARS(c.totalTarjetas) })
    ]));

    /* --- cuotas --- */
    var pCuotas = panel("Cuotas en curso");
    var personasResumen = store.getState().config.personas || [];
    function totalPersonas(row) {
      return personasResumen.reduce(function (a, p) { return a + (Number(row[p.id]) || 0); }, 0);
    }
    var conCuota = (mes.tarjetaPesos || []).filter(function (t) { return t.cuota; })
      .map(function (t) { return { desc: t.desc, cuota: t.cuota, monto: totalPersonas(t), moneda: "ARS" }; })
      .concat((mes.tarjetaDolares || []).filter(function (t) { return t.cuota; })
        .map(function (t) { return { desc: t.desc, cuota: t.cuota, monto: totalPersonas(t), moneda: "USD" }; }))
      .concat((mes.tarjetasTerceros || []).filter(function (t) { return t.cuota; })
        .map(function (t) { return { desc: t.desc, cuota: t.cuota, monto: Number(t.monto) || 0, moneda: "ARS" }; }));

    if (!conCuota.length) {
      pCuotas.appendChild(h("p", { class: "panel-note", text: "No tenés cuotas marcadas este mes." }));
    } else {
      conCuota.forEach(function (t) {
        pCuotas.appendChild(h("div", { class: "line-item" }, [
          h("span", { text: t.desc }),
          h("span", { html: '<span class="badge warning">cuota ' + t.cuota + '</span> <span class="num amt">' +
            (t.moneda === "USD" ? U.fmtUSD(t.monto) : U.fmtARS(t.monto)) + '</span>' })
        ]));
      });
    }

    /* --- proyectos --- */
    var pProy = panel("Freelance por proyecto");
    if (!c.proyectos.length) {
      pProy.appendChild(h("p", { class: "panel-note", text: "Sin proyectos freelance este mes." }));
    } else {
      c.proyectos.forEach(function (p) {
        pProy.appendChild(h("div", { class: "line-item" }, [
          h("span", { text: p.nombre }),
          h("span", { class: "num amt", text: U.fmtARS(p.neto), style: "color:" + (p.neto >= 0 ? "var(--positive)" : "var(--negative)") })
        ]));
      });
      pProy.appendChild(h("div", { class: "total-row" }, [
        h("span", { text: "Ganancia neta" }),
        h("span", { class: "num", text: U.fmtARS(c.gananciaProyectos) })
      ]));
    }

    /* --- ahorrado hasta ahora: ahorros + inversiones, en pesos y su equivalente en dólares --- */
    var pAhorro = panel("Ahorrado hasta ahora");
    function dual(pesos) {
      return U.fmtARS(pesos) + (c.dolar ? " · " + U.fmtUSD(pesos / c.dolar) : "");
    }
    pAhorro.appendChild(h("div", { class: "line-item" }, [h("span", { text: "Ahorros" }), h("span", { class: "num amt", text: dual(c.ahorroFinal) })]));
    pAhorro.appendChild(h("div", { class: "line-item" }, [h("span", { text: "Inversiones" }), h("span", { class: "num amt", text: dual(c.inversionFinal) })]));
    pAhorro.appendChild(h("div", { class: "total-row" }, [h("span", { text: "Total" }), h("span", { class: "num", text: dual(c.ahorroFinal + c.inversionFinal) })]));
    if (!c.dolar) {
      pAhorro.appendChild(h("p", { class: "panel-note", style: "margin-top:10px",
        text: "Cargá el dólar del mes (en el costado, o arriba en el celular) para ver también el equivalente en dólares." }));
    }

    cont.appendChild(h("div", { class: "panels" }, [
      h("div", {}, [pChart, pSplit]),
      h("div", {}, [pCuotas, pProy, pAhorro])
    ]));

    dibujarChart();
  }

  function dibujarChart() {
    var datos = store.historico(6);
    var box = document.getElementById("chart-balance");
    if (!box) return;

    var w = Math.max(280, Math.min(box.clientWidth || 480, 640)), hgt = 178, padL = 8, padR = 8, padT = 16, padB = 22;
    var valores = datos.map(function (d) { return d.valor; });
    /* El cero siempre está en el gráfico, pero la escala usa el rango real:
       si todos los meses cerraron a favor, no desperdiciamos media altura. */
    var maxV = Math.max.apply(null, valores.concat([0])) * 1.12;
    var minV = Math.min.apply(null, valores.concat([0])) * 1.12;
    var rango = (maxV - minV) || 1;
    var innerW = w - padL - padR;
    var alturaUtil = hgt - padT - padB;
    var bw = innerW / Math.max(datos.length, 1);
    var zeroY = padT + (maxV / rango) * alturaUtil;
    var escala = alturaUtil / rango;

    var svg = '<svg viewBox="0 0 ' + w + ' ' + hgt + '" style="width:100%;height:auto;max-height:190px" role="img" aria-label="Balance por mes">';
    svg += '<line x1="' + padL + '" y1="' + zeroY + '" x2="' + (w - padR) + '" y2="' + zeroY + '" stroke="var(--border-strong)" stroke-width="1"/>';

    datos.forEach(function (d, i) {
      var ancho = Math.min(bw * 0.4, 56);
      var x = padL + i * bw + (bw - ancho) / 2;
      var alto = Math.abs(d.valor) * escala;
      var y = d.valor >= 0 ? zeroY - alto : zeroY;
      var color = d.valor >= 0 ? "var(--positive)" : "var(--negative)";
      svg += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + ancho.toFixed(1) +
             '" height="' + Math.max(alto, 2).toFixed(1) + '" rx="5" fill="' + color + '"/>';
      var etiquetaY = d.valor >= 0 ? y - 5 : y + Math.max(alto, 2) + 11;
      var texto = Math.abs(d.valor) >= 1000 ? Math.round(d.valor / 1000) + "k" : Math.round(d.valor);
      svg += '<text x="' + (x + ancho / 2).toFixed(1) + '" y="' + etiquetaY.toFixed(1) +
             '" text-anchor="middle" font-size="10" font-weight="600" font-family="Archivo, sans-serif" fill="var(--ink-2)">' + texto + '</text>';
      svg += '<text x="' + (x + ancho / 2).toFixed(1) + '" y="' + (hgt - 5) +
             '" text-anchor="middle" font-size="10" font-family="Archivo, sans-serif" fill="var(--ink-3)">' + d.label + '</text>';
    });
    svg += "</svg>";
    box.innerHTML = svg;
  }

  /* =========================================================
     VISTA: INGRESOS Y PROYECTOS
     ========================================================= */
  function renderIngresos() {
    var cont = document.getElementById("view-ingresos");
    cont.innerHTML = "";
    cont.appendChild(encabezado(vista("ingresos")));

    /* ingresos */
    var pIng = panel("Ingresos del mes");
    pIng.appendChild(h("p", { class: "panel-note", text: "Poné el monto en la moneda en que cobrás; si es USD se convierte con el dólar del mes." }));
    var mountIng = h("div");
    pIng.appendChild(mountIng);
    BM.table.render(mountIng, {
      list: "ingresos",
      columns: [
        { key: "fuente", label: "Fuente", type: "text", align: "left", placeholder: "De dónde viene" },
        { key: "monto", label: "Monto", type: "money" },
        { key: "moneda", label: "Moneda", type: "moneda", width: "86px" },
        { key: "_ars", label: "En pesos", type: "calc", compute: function (row) {
            var m = Number(row.monto) || 0;
            return U.fmtNum(row.moneda === "USD" ? m * (store.mesActual().dolar || 0) : m, 0);
          } }
      ],
      template: { fuente: "", monto: 0, moneda: "ARS" },
      addLabel: "+ Agregar ingreso",
      emptyText: "Todavía no cargaste ingresos este mes.",
      totalId: "total-ingresos", totalLabel: "Total ingresos",
      totalFn: function () { return U.fmtARS(store.calc().totalIngresos); }
    });

    /* Campo de "antes de este mes" (con su moneda) + total acumulado, para ahorros e inversiones.
       La moneda es libre: si lo tenés en dólares, elegís USD y editás directamente ese número
       cada mes, sin pasarlo vos a pesos — la conversión la hace la app con el dólar del mes. */
    function campoAcumulado(panelDestino, id, label, campo, onInput, moneda, onMoneda) {
      function valor() { return store.mesActual()[campo]; }
      var inp = h("input", { type: "text", inputmode: "decimal", id: id, value: U.fmtNum(valor()) });
      inp.addEventListener("focus", function () { inp.value = valor() ? String(valor()).replace(".", ",") : ""; inp.select(); });
      inp.addEventListener("input", function () { onInput(U.parseNum(inp.value)); BM.refreshDerived(); });
      inp.addEventListener("blur", function () { inp.value = U.fmtNum(valor()); });

      var sel = h("select", { class: "moneda-select", "aria-label": label + ", moneda" });
      ["ARS", "USD"].forEach(function (m) { sel.appendChild(h("option", { value: m, text: m })); });
      sel.value = moneda;
      sel.addEventListener("change", function () { onMoneda(sel.value); renderIngresos(); BM.refreshDerived(); });

      panelDestino.appendChild(h("div", { class: "field-row" }, [
        h("label", { for: id, text: label }),
        h("div", { class: "field-con-moneda" }, [inp, sel])
      ]));
    }

    /* ahorros */
    var pAho = panel("Ahorros");
    pAho.appendChild(h("p", { class: "panel-note",
      text: "Tres números: cuánto tenías al empezar el mes, cuánto sumaste o sacaste en el mes (podés poner un número negativo; " +
        "lo que separás se resta del balance del mes, y lo que sacás le suma), " +
        "y cuánto te queda al cierre — que es, a su vez, el punto de partida del mes que viene. " +
        "Si tu ahorro lo pensás en dólares, elegí USD: podés ir ajustando ese número directamente mes a mes." }));
    campoAcumulado(pAho, "ahorro-anterior", "Al empezar este mes", "ahorroAnterior", store.setAhorroAnterior,
      store.mesActual().ahorroAnteriorMoneda, store.setAhorroAnteriorMoneda);
    var mountAho = h("div");
    pAho.appendChild(mountAho);
    BM.table.render(mountAho, {
      list: "ahorros",
      columns: [
        { key: "desc", label: "Descripción", type: "text", align: "left", placeholder: "A dónde va" },
        { key: "monto", label: "Monto", type: "money" },
        { key: "moneda", label: "Moneda", type: "moneda", width: "86px" }
      ],
      template: { desc: "", monto: 0, moneda: "ARS" },
      addLabel: "+ Agregar movimiento",
      emptyText: "Sin movimientos este mes.",
      totalId: "total-ahorros", totalLabel: "Movimiento de este mes",
      totalFn: function () { return U.fmtARS(store.calc().totalAhorros); }
    });
    BM.calcs["ahorro-final"] = function () { return U.fmtARS(store.calc().ahorroFinal); };
    pAho.appendChild(h("div", { class: "total-row" }, [h("span", { text: "Al cerrar este mes (→ pasa al mes que viene)" }),
      h("span", { class: "num", dataset: { calc: "ahorro-final" }, text: BM.calcs["ahorro-final"]() })]));

    /* inversiones */
    var pInv = panel("Inversiones");
    pInv.appendChild(h("p", { class: "panel-note", text: "Igual que Ahorros: al empezar el mes, el movimiento del mes, y al cerrarlo." }));
    campoAcumulado(pInv, "inversion-anterior", "Al empezar este mes", "inversionAnterior", store.setInversionAnterior,
      store.mesActual().inversionAnteriorMoneda, store.setInversionAnteriorMoneda);
    var mountInv = h("div");
    pInv.appendChild(mountInv);
    BM.table.render(mountInv, {
      list: "inversiones",
      columns: [
        { key: "desc", label: "Descripción", type: "text", align: "left", placeholder: "Plazo fijo, fondo, acciones…" },
        { key: "monto", label: "Monto", type: "money" },
        { key: "moneda", label: "Moneda", type: "moneda", width: "86px" }
      ],
      template: { desc: "", monto: 0, moneda: "ARS" },
      addLabel: "+ Agregar movimiento",
      emptyText: "Sin movimientos este mes.",
      totalId: "total-inversiones", totalLabel: "Movimiento de este mes",
      totalFn: function () { return U.fmtARS(store.calc().totalInversiones); }
    });
    BM.calcs["inversion-final"] = function () { return U.fmtARS(store.calc().inversionFinal); };
    pInv.appendChild(h("div", { class: "total-row" }, [h("span", { text: "Al cerrar este mes (→ pasa al mes que viene)" }),
      h("span", { class: "num", dataset: { calc: "inversion-final" }, text: BM.calcs["inversion-final"]() })]));

    pIng.appendChild(h("p", { class: "panel-note", style: "margin:14px 0 0",
      text: "Lo que cobrás por proyectos freelance se carga aparte, en Freelance." }));

    cont.appendChild(h("div", { class: "panels" }, [h("div", {}, [pIng]), h("div", {}, [pAho, pInv])]));
  }

  /* =========================================================
     VISTA: FREELANCE (proyectos, cada uno con ingresos y gastos)
     ========================================================= */
  function renderFreelance() {
    var cont = document.getElementById("view-freelance");
    cont.innerHTML = "";

    var btnNuevo = h("button", {
      class: "btn primary", text: "+ Nuevo proyecto",
      onclick: function () { store.addProyecto("Proyecto nuevo"); renderFreelance(); BM.refreshDerived(); }
    });
    cont.appendChild(encabezado(vista("freelance"), btnNuevo));

    var pProy = h("div");
    var proyectos = store.mesActual().proyectos || [];
    if (!proyectos.length) {
      var vacio = panel("Todavía no hay proyectos este mes");
      vacio.appendChild(h("p", { class: "panel-note", text: "Creá uno por cliente o por trabajo, y cargale lo que cobraste y lo que gastaste para hacerlo." }));
      pProy.appendChild(vacio);
    }

    proyectos.forEach(function (p) {
      var card = h("div", { class: "project-card panel" });

      var inputNombre = h("input", { type: "text", value: p.nombre, "aria-label": "Nombre del proyecto" });
      inputNombre.addEventListener("input", function () { store.updateProyecto(p.id, "nombre", inputNombre.value); BM.refreshDerived(); });

      var neto = h("span", { class: "project-neto num", dataset: { calc: "proy-" + p.id } });
      BM.calcs["proy-" + p.id] = function () {
        var found = store.calc().proyectos.find(function (x) { return x.id === p.id; });
        return found ? U.fmtARS(found.neto) : U.fmtARS(0);
      };
      neto.textContent = BM.calcs["proy-" + p.id]();

      var borrar = h("button", {
        class: "row-del tenue", text: "×", title: "Borrar proyecto", "aria-label": "Borrar proyecto " + (p.nombre || ""),
        onclick: function () {
          var copia = JSON.parse(JSON.stringify(p));
          store.deleteProyecto(p.id);
          renderFreelance(); BM.refreshDerived();
          toast("Proyecto borrado", "Deshacer", function () {
            store.mesActual().proyectos.push(copia); store.emit(); renderFreelance(); BM.refreshDerived();
          });
        }
      });

      card.appendChild(h("div", { class: "project-head" }, [inputNombre, neto, borrar]));

      /* si el proyecto se reparte con alguien más (ej. un socio), acá se define qué parte
         del neto (ingresos menos gastos) es la tuya; por defecto el 100% */
      var pctActual = p.pct === undefined || p.pct === null || p.pct === "" ? 100 : p.pct;
      var inputPct = h("input", { type: "text", inputmode: "decimal", value: String(pctActual),
        id: "pct-" + p.id, "aria-label": "Tu parte de " + p.nombre + ", en porcentaje" });
      inputPct.addEventListener("focus", function () { inputPct.select(); });
      inputPct.addEventListener("input", function () {
        store.updateProyecto(p.id, "pct", U.parseNum(inputPct.value));
        BM.refreshDerived();
      });
      inputPct.addEventListener("blur", function () {
        var f = store.calc().proyectos.find(function (x) { return x.id === p.id; });
        inputPct.value = String(f ? f.pct : 100);
      });

      var notaPct = h("span", { class: "project-split-nota num", dataset: { calc: "proy-nota-" + p.id } });
      BM.calcs["proy-nota-" + p.id] = function () {
        var f = store.calc().proyectos.find(function (x) { return x.id === p.id; });
        if (!f || f.pct === 100) return "";
        return "de " + U.fmtARS(f.netoTotal) + " netos del proyecto";
      };
      notaPct.textContent = BM.calcs["proy-nota-" + p.id]();

      card.appendChild(h("div", { class: "project-split" }, [
        h("label", { for: "pct-" + p.id, text: "Tu parte de este proyecto" }), inputPct,
        h("span", { text: "%" }), notaPct
      ]));

      var colIng = h("div", {}, [h("h4", { text: "Ingresos" })]);
      var mountPI = h("div"); colIng.appendChild(mountPI);
      BM.table.render(mountPI, {
        list: "ingresos", proyectoId: p.id,
        columns: [
          { key: "desc", label: "Concepto", type: "text", align: "left", placeholder: "Concepto" },
          { key: "monto", label: "Monto", type: "money" }
        ],
        template: { desc: "", monto: 0 },
        addLabel: "+ Ingreso", emptyText: "Sin ingresos.",
        totalId: "proy-ing-" + p.id, totalLabel: "Total",
        totalFn: function () {
          var f = store.calc().proyectos.find(function (x) { return x.id === p.id; });
          return U.fmtARS(f ? f.ingresos : 0);
        }
      });

      var colGas = h("div", {}, [h("h4", { text: "Gastos" })]);
      var mountPG = h("div"); colGas.appendChild(mountPG);
      BM.table.render(mountPG, {
        list: "gastos", proyectoId: p.id,
        columns: [
          { key: "desc", label: "Concepto", type: "text", align: "left", placeholder: "Concepto" },
          { key: "monto", label: "Monto", type: "money" }
        ],
        template: { desc: "", monto: 0 },
        addLabel: "+ Gasto", emptyText: "Sin gastos.",
        totalId: "proy-gas-" + p.id, totalLabel: "Total",
        totalFn: function () {
          var f = store.calc().proyectos.find(function (x) { return x.id === p.id; });
          return U.fmtARS(f ? f.gastos : 0);
        }
      });

      card.appendChild(h("div", { class: "project-grid" }, [colIng, colGas]));
      pProy.appendChild(card);
    });

    if (proyectos.length) {
      var totalProy = h("span", { class: "num", dataset: { calc: "total-proyectos" } });
      BM.calcs["total-proyectos"] = function () { return U.fmtARS(store.calc().gananciaProyectos); };
      totalProy.textContent = BM.calcs["total-proyectos"]();
      var pTotal = h("div", { class: "panel" }, [
        h("div", { class: "total-row freelance-total" }, [h("span", { text: "Ganancia neta de freelance" }), totalProy])
      ]);
      pProy.appendChild(pTotal);
    }

    cont.appendChild(pProy);
  }

  /* =========================================================
     VISTA: GASTOS
     ========================================================= */
  var tabGastos = "gastosFijos";

  function renderGastos() {
    var cont = document.getElementById("view-gastos");
    cont.innerHTML = "";
    cont.appendChild(encabezado(vista("gastos")));

    /* meses que venían de antes de que las tarjetas se sumaran solas: su total cambió */
    var avisos = store.mesActual().avisoTarjetas;
    if (avisos && avisos.length) {
      var pAviso = h("div", { class: "aviso", role: "status" }, [
        h("strong", { text: "Revisá este mes. " }),
        h("span", { text: avisos.join(" ") + " Si tenías una fila de ajuste que ya los incluía, corregila o borrala para no contarlos dos veces. " }),
        h("button", { class: "btn small", text: "Ya lo revisé", onclick: function () {
          store.descartarAvisoTarjetas(); renderGastos(); BM.refreshDerived();
        } })
      ]);
      cont.appendChild(pAviso);
    }

    var tabs = h("div", { class: "tabs" });
    [["gastosFijos", "Cuentas del mes"], ["gastosVariables", "Día a día"]].forEach(function (t) {
      tabs.appendChild(h("button", {
        class: "tab" + (tabGastos === t[0] ? " active" : ""), text: t[1], "aria-pressed": String(tabGastos === t[0]),
        onclick: function () { tabGastos = t[0]; renderGastos(); }
      }));
    });
    cont.appendChild(tabs);

    if (tabGastos === "gastosFijos") cont.appendChild(editandoCuentas ? panelEditarCuentas() : panelCuentas());
    else cont.appendChild(panelDiaADia());

    var resumen = panel("Total de gastos del mes");
    BM.calcs["g-fijos"] = function () { return U.fmtARS(store.calc().totalFijos); };
    BM.calcs["g-variables"] = function () { return U.fmtARS(store.calc().totalVariables); };
    BM.calcs["g-total"] = function () { return U.fmtARS(store.calc().totalGastos); };
    resumen.appendChild(h("div", { class: "line-item" }, [h("span", { text: "Cuentas pagadas" }),
      h("span", { class: "num amt", dataset: { calc: "g-fijos" } })]));
    resumen.appendChild(h("div", { class: "line-item" }, [h("span", { text: "Día a día" }),
      h("span", { class: "num amt", dataset: { calc: "g-variables" } })]));

    /* tarjetas: tu parte, desglosada, para poder seguir la cuenta a mano */
    var filasTarjeta = [
      ["g-tar-pesos", "Tarjetas en pesos (tu parte)", function (c) { return U.fmtARS(c.tuTarjetaPesos); }],
      ["g-tar-usd", "Tarjetas en dólares (tu parte)", function (c) {
        return c.tuTarjetaUsd ? U.fmtUSD(c.tuTarjetaUsd) + " × $" + U.fmtNum(c.dolar) + " = " + U.fmtARS(c.tuTarjetaUsdEnPesos) : U.fmtARS(0);
      }],
      ["g-tar-terceros", "Tarjetas de otros", function (c) { return U.fmtARS(c.totalTerceros); }]
    ];
    filasTarjeta.forEach(function (f) {
      BM.calcs[f[0]] = function () { return f[2](store.calc()); };
      resumen.appendChild(h("div", { class: "line-item" }, [h("span", { text: f[1] }),
        h("span", { class: "num amt", dataset: { calc: f[0] } })]));
    });
    resumen.appendChild(h("div", { class: "total-row" }, [h("span", { text: "Total" }),
      h("span", { class: "num", dataset: { calc: "g-total" } })]));
    BM.calcs["g-pendiente-total"] = function () {
      var c = store.calc();
      return c.cantPendientes ? "Además te faltan pagar cuentas por ≈ " + U.fmtARS(c.pendienteFijos) + ": suman cuando las marques como pagadas." : "";
    };
    resumen.appendChild(h("p", { class: "panel-note", style: "margin-top:12px", dataset: { calc: "g-pendiente-total" } }));
    resumen.appendChild(h("p", { class: "panel-note", style: "margin-top:12px",
      text: "Lo de las otras personas en tus tarjetas no cuenta como gasto tuyo. El alquiler compartido de la vista Balance tampoco se suma: cargá tu parte como una cuenta del mes." }));
    cont.appendChild(resumen);
    /* los totales (data-calc) nacen vacíos: se llenan ya, sin esperar al próximo cambio */
    cont.querySelectorAll("[data-calc]").forEach(function (nodo) {
      var fn = BM.calcs[nodo.dataset.calc];
      if (fn) nodo.textContent = fn();
    });
  }

  /* ---- Cuentas del mes: checklist de lo que hay que pagar ---- */
  var editandoCuentas = false;
  var pagandoId = null;

  function hoyISO() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function diaMes(f) { var p = f.split("-"); return parseInt(p[2], 10) + "/" + parseInt(p[1], 10); }

  function panelCuentas() {
    var mes = store.mesActual();
    var cuentas = mes.gastosFijos;
    var p = panel("Cuentas del mes", h("button", { class: "btn ghost small", text: "Editar cuentas",
      onclick: function () { editandoCuentas = true; pagandoId = null; renderGastos(); } }));
    p.appendChild(h("p", { class: "panel-note", text:
      "Lo que pagás todos los meses. Cada mes arranca todo por pagar, con el monto del mes anterior de referencia. Solo lo pagado suma a los gastos." }));

    if (!cuentas.length) {
      p.appendChild(h("p", { class: "empty-row", text: "Todavía no cargaste cuentas: alquiler o hipoteca, servicios, impuestos, suscripciones…" }));
      p.appendChild(h("button", { class: "add-row", text: "+ Agregar cuentas", onclick: function () { editandoCuentas = true; renderGastos(); } }));
      return p;
    }

    var porPagar = cuentas.filter(function (r) { return r.pagado === false; });
    var pagadas = cuentas.filter(function (r) { return r.pagado !== false; });
    var c = store.calc();

    function encabezadoSeccion(titulo, total, aprox) {
      return h("div", { class: "cuentas-head" }, [
        h("h4", { text: titulo }),
        h("span", { class: "num", text: (aprox ? "≈ " : "") + U.fmtARS(total) })
      ]);
    }

    /* vencimiento conocido: por ahora, el de la hipoteca */
    var hp = store.getState().config.hipoteca;
    function vence(row) {
      if (!row.hipoteca || !hp.primeraCuota) return "";
      return "vence el " + parseInt(hp.primeraCuota.slice(8), 10) + "/" + parseInt(mes.id.slice(5), 10);
    }
    function nombre(row) {
      return h("div", { class: "cuenta-nombre" }, [
        h("span", { text: row.desc || "Sin nombre" }),
        row.disfrute ? h("span", { class: "etiqueta on chica", text: "Gusto" }) : null
      ]);
    }

    /* --- por pagar --- */
    p.appendChild(encabezadoSeccion("Por pagar (" + porPagar.length + ")", c.pendienteFijos, true));
    if (!porPagar.length) p.appendChild(h("p", { class: "cuentas-vacio", text: "Todo pagado este mes." }));
    var lista = h("ul", { class: "cuentas" });
    porPagar.forEach(function (row) {
      var li = h("li", { class: "cuenta" });
      var info = h("div", { class: "cuenta-info" }, [nombre(row)]);
      var sub = vence(row);
      if (sub) info.appendChild(h("span", { class: "cuenta-sub", text: sub }));
      li.appendChild(info);

      if (pagandoId === row.id) {
        var inp = h("input", { type: "text", inputmode: "decimal", class: "cuenta-monto-input",
          "aria-label": "Cuánto pagaste de " + (row.desc || "esta cuenta"),
          value: row.montoFormula || (row.monto ? U.fmtNum(row.monto) : "") });
        var confirmar = function () {
          var texto = inp.value.trim(), monto, formula = null;
          if (texto.charAt(0) === "=") {
            try { monto = BM.table.evaluarFormula(texto.slice(1)); formula = texto; }
            catch (e) { toast("No entendí la cuenta: revisala"); inp.focus(); return; }
          } else {
            monto = U.numeroAR(texto);
            if (isNaN(monto)) { toast("Poné cuánto pagaste"); inp.focus(); return; }
          }
          pagandoId = null;
          store.pagarCuenta(row.id, monto, hoyISO(), formula);
          renderGastos(); BM.refreshDerived();
          toast((row.desc || "Cuenta") + " pagada: " + U.fmtARS(monto), "Deshacer", function () {
            store.despagarCuenta(row.id); renderGastos(); BM.refreshDerived();
          });
        };
        inp.addEventListener("keydown", function (e) {
          if (e.key === "Enter") { e.preventDefault(); confirmar(); }
          if (e.key === "Escape") { pagandoId = null; renderGastos(); }
        });
        li.appendChild(h("div", { class: "cuenta-pago" }, [
          inp,
          h("button", { class: "btn primary small", text: "Listo", onclick: confirmar }),
          h("button", { class: "btn ghost small", text: "Cancelar", onclick: function () { pagandoId = null; renderGastos(); } })
        ]));
      } else {
        li.appendChild(h("div", { class: "cuenta-der" }, [
          h("span", { class: "num cuenta-monto aprox", text: row.monto ? "≈ " + U.fmtARS(row.monto) : "" }),
          h("button", { class: "btn small", text: "Pagar", "aria-label": "Pagar " + (row.desc || "esta cuenta"),
            onclick: function () {
              pagandoId = row.id; renderGastos();
              var campo = document.querySelector("#view-gastos .cuenta-monto-input");
              if (campo) { campo.focus(); campo.select(); }
            } })
        ]));
      }
      lista.appendChild(li);
    });
    p.appendChild(lista);

    /* --- pagadas --- */
    if (pagadas.length) {
      p.appendChild(encabezadoSeccion("Pagado (" + pagadas.length + ")", c.totalFijos, false));
      var listaP = h("ul", { class: "cuentas pagadas" });
      pagadas.forEach(function (row) {
        var info = h("div", { class: "cuenta-info" }, [nombre(row)]);
        if (row.fechaPago) info.appendChild(h("span", { class: "cuenta-sub", text: "pagado el " + diaMes(row.fechaPago) }));
        listaP.appendChild(h("li", { class: "cuenta" }, [
          info,
          h("div", { class: "cuenta-der" }, [
            h("span", { class: "num cuenta-monto", text: U.fmtARS(row.monto) }),
            h("button", { class: "row-del deshacer", html: "↶", title: "Volver a por pagar",
              "aria-label": "Volver " + (row.desc || "esta cuenta") + " a por pagar",
              onclick: function () { store.despagarCuenta(row.id); renderGastos(); BM.refreshDerived(); } })
          ])
        ]));
      });
      p.appendChild(listaP);
    }
    return p;
  }

  /* Edición de la lista: la tabla de siempre (nombres, montos, tipo, pagado) */
  function panelEditarCuentas() {
    var p = panel("Editar cuentas", h("button", { class: "btn primary small", text: "Listo",
      onclick: function () { editandoCuentas = false; renderGastos(); } }));
    p.appendChild(h("p", { class: "panel-note", text:
      "Agregá, borrá o renombrá las cuentas que pagás todos los meses. El monto de las que están por pagar es solo de referencia." }));
    var mount = h("div");
    p.appendChild(mount);
    BM.table.render(mount, {
      list: "gastosFijos",
      columns: [
        { key: "desc", label: "Cuenta", type: "text", align: "left", placeholder: "Qué se paga" },
        { key: "monto", label: "Monto", type: "money" },
        { key: "pagado", label: "Pagado", type: "check", title: "Tildado: ya la pagaste y suma a los gastos del mes" },
        COL_TIPO
      ],
      template: { desc: "", monto: 0, pagado: false, disfrute: false },
      rowClass: function (row) { return row.pagado === false ? "pendiente" : ""; },
      addLabel: "+ Agregar cuenta",
      emptyText: "Sin cuentas cargadas.",
      totalId: "total-gastosFijos", totalLabel: "Pagado",
      totalFn: function () { return U.fmtARS(store.calc().totalFijos); }
    });
    return p;
  }

  function panelDiaADia() {
    var p = panel("Día a día");
    p.appendChild(h("p", { class: "panel-note", text:
      "Lo que cambia mes a mes: súper, salidas, nafta, regalos. Las tarjetas no se cargan acá: tu parte de cada consumo ya se suma sola desde Tarjetas." }));
    var mount = h("div");
    p.appendChild(mount);
    BM.table.render(mount, {
      list: "gastosVariables",
      columns: [
        { key: "desc", label: "Descripción", type: "text", align: "left", placeholder: "En qué se fue" },
        { key: "monto", label: "Monto", type: "money" },
        COL_TIPO
      ],
      template: { desc: "", monto: 0, disfrute: true },
      addLabel: "+ Agregar gasto",
      emptyText: "Sin gastos cargados.",
      totalId: "total-gastosVariables", totalLabel: "Total",
      totalFn: function () { return U.fmtARS(store.calc().totalVariables); }
    });
    return p;
  }

  /* =========================================================
     VISTA: PRESUPUESTO
     ========================================================= */
  var FUENTES = [
    ["gastosFijos", "Necesario"], ["gastosVariables", "Gusto"],
    ["inversiones", "Inversiones"], ["ahorros", "Ahorros"]
  ];

  function renderPresupuesto() {
    var cont = document.getElementById("view-presupuesto");
    cont.innerHTML = "";
    cont.appendChild(encabezado(vista("presupuesto")));

    var pComo = panel("Cómo vas este mes");
    pComo.appendChild(h("div", { id: "presupuesto-barras" }));

    var pPlan = panel("Tu reparto");
    pPlan.appendChild(h("p", { class: "panel-note",
      text: "Poné qué porcentaje de lo que entra va a cada parte y de dónde sale lo real. Vale para todos los meses. " +
        "“Necesario” y “Gusto” se miden por la etiqueta de cada gasto y cada consumo de tarjeta, no por en qué lista lo cargaste." }));
    var mount = h("div");
    pPlan.appendChild(mount);
    BM.table.render(mount, {
      list: "presupuesto",
      columns: [
        { key: "nombre", label: "Parte", type: "text", align: "left", placeholder: "Nombre" },
        { key: "pct", label: "%", type: "pct", width: "70px" },
        { key: "fuente", label: "Se mide con", type: "opciones", options: FUENTES }
      ],
      template: { nombre: "", pct: 0, fuente: "gastosVariables" },
      addLabel: "+ Agregar parte",
      emptyText: "Sin partes. Agregá la primera.",
      totalId: "total-presupuesto", totalLabel: "Total",
      totalFn: function () { return U.fmtNum(store.calc().pctPresupuesto, 0) + "%"; }
    });

    cont.appendChild(h("div", { class: "panels" }, [h("div", {}, [pComo]), h("div", {}, [pPlan])]));
    dibujarPresupuesto();
  }

  /* Se redibuja entero en cada cambio: no tiene inputs, así que no se pierde el foco */
  function dibujarPresupuesto() {
    var box = document.getElementById("presupuesto-barras");
    if (!box) return;
    var c = store.calc();
    box.innerHTML = "";

    box.appendChild(h("p", { class: "panel-note", html: "Sobre <strong class=\"num\">" + U.fmtARS(c.baseReparto) +
      "</strong> que entraron este mes, sumando ingresos y freelance." }));
    if (c.pctPresupuesto !== 100) {
      box.appendChild(h("p", { class: "aviso", text: "Tu reparto suma " + U.fmtNum(c.pctPresupuesto, 0) +
        "%. Ajustá los porcentajes para que den 100%." }));
    }

    c.presupuesto.forEach(function (p) {
      var pasado = p.tipo === "tope" && p.diferencia < 0;
      var cumplida = p.tipo === "meta" && p.diferencia <= 0;
      var estado;
      if (p.tipo === "tope") estado = pasado ? "Te pasaste " + U.fmtARS(-p.diferencia) : "Te quedan " + U.fmtARS(p.diferencia);
      else estado = cumplida ? "Meta cumplida" : "Te faltan " + U.fmtARS(p.diferencia);

      var ancho = Math.max(0, Math.min(p.avance, 1)) * 100;
      box.appendChild(h("div", { class: "parte" + (pasado ? " pasado" : "") + (cumplida ? " cumplida" : "") + " " + p.tipo }, [
        h("div", { class: "parte-head" }, [
          h("span", { class: "parte-nombre", text: p.nombre || "Sin nombre" }),
          h("span", { class: "parte-pct num", text: U.fmtNum(p.pctReal, 0) + "% de " + U.fmtNum(p.pct, 0) + "%" })
        ]),
        h("div", { class: "parte-barra", role: "img",
          "aria-label": p.nombre + ": " + U.fmtARS(p.real) + " de " + U.fmtARS(p.objetivo) }, [
          h("div", { class: "parte-fill", style: "width:" + ancho.toFixed(1) + "%" })
        ]),
        h("div", { class: "parte-foot" }, [
          h("span", { class: "num", text: U.fmtARS(p.real) + " de " + U.fmtARS(p.objetivo) }),
          h("span", { class: "parte-estado", text: estado })
        ])
      ]));
    });
  }

  /* =========================================================
     VISTA: TARJETAS
     ========================================================= */
  function renderTarjetas() {
    var cont = document.getElementById("view-tarjetas");
    cont.innerHTML = "";
    cont.appendChild(encabezado(vista("tarjetas")));

    var personas = store.getState().config.personas;
    var tarjetas = store.getState().config.tarjetas;

    /* una columna de monto por persona, con su nombre como rótulo */
    function columnasPersonas(esUsd) {
      return personas.map(function (per) { return { key: per.id, label: per.nombre || "Sin nombre", type: esUsd ? "usd" : "money" }; });
    }
    function templatePersonas() {
      var t = {};
      personas.forEach(function (per) { t[per.id] = 0; });
      return t;
    }
    var columnasFinales = [
      { key: "cuota", label: "Cuota", type: "cuota", placeholder: "—", width: "78px" },
      { key: "fijo", label: "Se repite", type: "check", title: "Se cobra todos los meses: pasa solo al mes siguiente" },
      COL_TIPO
    ];

    /* --- una sección por tarjeta propia, con sus consumos en pesos y en dólares --- */
    tarjetas.forEach(function (tarj) {
      var pTarj = panel(tarjetas.length > 1 ? tarj.nombre || "Sin nombre" : "Consumos de tarjeta");
      pTarj.appendChild(h("p", { class: "panel-note", text: "Cargá cada consumo con el monto de cada uno. En “Cuota” escribí por ejemplo 2/6. " +
        "Tildá “Se repite” en lo que se cobra todos los meses: al crear el mes siguiente se copia solo, igual que las cuotas. " +
        "Necesario / Gusto es para Presupuesto: tocá la etiqueta para cambiarla." }));

      function colMoneda(lista, titulo, esUsd) {
        var col = h("div", {}, [h("h4", { text: titulo })]);
        var mount = h("div"); col.appendChild(mount);
        BM.table.render(mount, {
          list: lista,
          columns: [{ key: "desc", label: "Descripción", type: "text", align: "left", placeholder: "Consumo" }]
            .concat(columnasPersonas(esUsd)).concat(columnasFinales),
          template: Object.assign({ desc: "", tarjeta: tarj.id, cuota: "", fijo: false, disfrute: true }, templatePersonas()),
          filtro: function (row) { return (row.tarjeta || tarjetas[0].id) === tarj.id; },
          addLabel: "+ Agregar consumo",
          emptyText: "Sin consumos.",
          totalId: "tar-" + tarj.id + (esUsd ? "-usd" : "-ars"), totalLabel: "Total",
          totalFn: function () {
            var f = store.calc().porTarjeta.find(function (x) { return x.id === tarj.id; });
            return esUsd ? U.fmtUSD(f ? f.usd : 0) : U.fmtARS(f ? f.pesos : 0);
          }
        });
        return col;
      }

      pTarj.appendChild(h("div", { class: "project-grid" }, [
        colMoneda("tarjetaPesos", "Pesos", false),
        colMoneda("tarjetaDolares", "Dólares", true)
      ]));
      cont.appendChild(pTarj);
    });

    /* --- tarjetas de otros: cuotas que le pagás a alguien por algo que compró con su tarjeta --- */
    var pTerceros = panel("Tarjetas de otros");
    pTerceros.appendChild(h("p", { class: "panel-note",
      text: "Algo que compraste con la tarjeta de otra persona y le pagás en cuotas, aparte de tus propias tarjetas." }));
    var mountTerceros = h("div");
    pTerceros.appendChild(mountTerceros);
    BM.table.render(mountTerceros, {
      list: "tarjetasTerceros",
      columns: [
        { key: "desc", label: "Descripción", type: "text", align: "left", placeholder: "Qué compraste" },
        { key: "monto", label: "Monto", type: "money" },
        { key: "cuota", label: "Cuota", type: "cuota", placeholder: "—", width: "78px" },
        { key: "fijo", label: "Se repite", type: "check", title: "Se cobra todos los meses: pasa solo al mes siguiente" },
        COL_TIPO
      ],
      template: { desc: "", monto: 0, cuota: "", fijo: false, disfrute: true },
      addLabel: "+ Agregar cuota",
      emptyText: "Sin cuotas de tarjetas de otros.",
      totalId: "total-terceros", totalLabel: "Total",
      totalFn: function () { return U.fmtARS(store.calc().totalTerceros); }
    });
    cont.appendChild(pTerceros);

    /* --- resumen: cómo se reparte entre las personas, y el total por tarjeta --- */
    var pTot = panel("Cómo se reparte");
    personas.forEach(function (per, i) {
      var calcId = "tar-persona-" + per.id;
      BM.calcs[calcId] = function () {
        var f = store.calc().porPersona.find(function (x) { return x.id === per.id; });
        if (!f) return U.fmtARS(0);
        return U.fmtARS(f.pesos) + (f.usd ? " + " + U.fmtUSD(f.usd) : "");
      };
      pTot.appendChild(h("div", { class: "line-item" }, [
        h("span", { text: (per.nombre || "Sin nombre") + (i === 0 ? " (cuenta como gasto tuyo)" : "") }),
        h("span", { class: "num amt", dataset: { calc: calcId } })
      ]));
    });
    BM.calcs["tar-total"] = function () {
      var c = store.calc();
      return U.fmtARS(c.totalTarjetaPesos) + (c.totalTarjetaDolares ? " + " + U.fmtUSD(c.totalTarjetaDolares) : "");
    };
    pTot.appendChild(h("div", { class: "total-row" }, [h("span", { text: "Total de tus tarjetas" }), h("span", { class: "num", dataset: { calc: "tar-total" } })]));
    pTot.appendChild(h("p", { class: "panel-note", style: "margin-top:12px",
      text: "Tu parte de las tarjetas y el total de Tarjetas de otros se suman solos a los gastos del mes." }));

    var pPorTarjeta = null;
    if (tarjetas.length > 1) {
      pPorTarjeta = panel("Total por tarjeta");
      tarjetas.forEach(function (t) {
        var calcId = "tar-total-" + t.id;
        BM.calcs[calcId] = function () {
          var f = store.calc().porTarjeta.find(function (x) { return x.id === t.id; });
          if (!f) return U.fmtARS(0);
          return U.fmtARS(f.pesos) + (f.usd ? " + " + U.fmtUSD(f.usd) : "");
        };
        pPorTarjeta.appendChild(h("div", { class: "line-item" }, [h("span", { text: t.nombre || "Sin nombre" }),
          h("span", { class: "num amt", dataset: { calc: calcId } })]));
      });
    }
    cont.appendChild(h("div", { class: "panels" }, [h("div", {}, [pTot]), h("div", {}, [pPorTarjeta])]));
  }

  /* =========================================================
     VISTA: ALQUILER Y BALANCE
     ========================================================= */
  function renderBalance() {
    var cont = document.getElementById("view-balance");
    cont.innerHTML = "";
    var esHipoteca = store.getState().config.viviendaTipo === "hipotecario";
    cont.appendChild(encabezado(Object.assign({}, vista("balance"), {
      titulo: esHipoteca ? "Hipoteca y balance" : "Alquiler y balance",
      sub: esHipoteca ? "La cuota de la hipoteca y cómo cierra el mes." : "El reparto del alquiler y cómo cierra el mes."
    })));

    var pAlq = panel(esHipoteca ? "Hipoteca compartida" : "Alquiler compartido");
    pAlq.appendChild(h("p", { class: "panel-note",
      text: (esHipoteca ? "Cómo se reparte la cuota de la hipoteca entre las personas." : "Cómo se reparte el alquiler entre las personas.") +
        " Es solo para llevar la cuenta: no se suma a los gastos. Tu parte va en Gastos → Cuentas del mes." }));
    var mount = h("div");
    pAlq.appendChild(mount);
    BM.table.render(mount, {
      list: "alquiler",
      columns: [
        { key: "persona", label: "Persona", type: "text", align: "left", placeholder: "Nombre" },
        { key: "monto", label: "Aporte", type: "money" },
        { key: "pct", label: "%", type: "pct", width: "70px" }
      ],
      template: { persona: "", monto: 0, pct: 50 },
      addLabel: "+ Agregar persona",
      emptyText: "Sin aportes cargados.",
      totalId: "total-alquiler", totalLabel: "Total",
      totalFn: function () { return U.fmtARS(U.sum(store.mesActual().alquiler, "monto")); }
    });

    var pCierre = panel("Cierre del mes");

    /* El balance anterior viene solo del mes anterior. Se carga a mano únicamente en el
       primer mes, o en uno donde se corta la cadena ("arranque"). */
    var mesAct = store.mesActual();
    var esPrimero = store.mesesOrdenados()[0] === mesAct.id;
    var arranque = store.esArranque();
    if (arranque) {
      var inputBalAnt = h("input", { type: "text", inputmode: "decimal", id: "balance-anterior",
        value: U.fmtNum(mesAct.balanceAnterior) });
      inputBalAnt.addEventListener("focus", function () {
        var v = store.mesActual().balanceAnterior;
        inputBalAnt.value = v ? String(v).replace(".", ",") : ""; inputBalAnt.select();
      });
      inputBalAnt.addEventListener("input", function () { store.setBalanceAnterior(U.parseNum(inputBalAnt.value)); BM.refreshDerived(); });
      inputBalAnt.addEventListener("blur", function () { inputBalAnt.value = U.fmtNum(store.mesActual().balanceAnterior); });
      pCierre.appendChild(h("div", { class: "field-row" }, [
        h("label", { for: "balance-anterior", text: esPrimero ? "Balance con el que arrancás" : "Balance anterior (a mano)" }), inputBalAnt
      ]));
    } else {
      BM.calcs["b-anterior"] = function () { return U.fmtARS(store.calc().balanceAnterior); };
      pCierre.appendChild(h("div", { class: "line-item" }, [h("span", { text: "Balance del mes anterior" }),
        h("span", { class: "num amt", dataset: { calc: "b-anterior" } })]));
    }
    if (!esPrimero) {
      var chkArranque = h("input", { type: "checkbox", id: "balance-arranque" });
      chkArranque.checked = arranque;
      chkArranque.addEventListener("change", function () {
        store.setBalanceArranque(chkArranque.checked); renderBalance(); BM.refreshDerived();
      });
      pCierre.appendChild(h("label", { class: "check-row" }, [chkArranque,
        h("span", { text: "Cargar a mano el balance anterior de este mes (corta la cuenta con los meses previos)" })]));
    }

    BM.calcs["b-ingresos"] = function () { var c = store.calc(); return U.fmtARS(c.totalIngresos + c.gananciaProyectos); };
    BM.calcs["b-gastos"] = function () { return "−" + U.fmtARS(store.calc().totalGastos).replace("−", ""); };
    BM.calcs["b-ahorro"] = function () { var v = store.calc().totalAhorroInversion; return (v > 0 ? "−" : v < 0 ? "+" : "") + U.fmtARS(Math.abs(v)); };
    BM.calcs["b-mes"] = function () { return U.fmtARS(store.calc().balanceDelMes); };
    BM.calcs["b-final"] = function () { return U.fmtARS(store.calc().balanceFinal); };

    pCierre.appendChild(h("div", { class: "line-item" }, [h("span", { text: "Ingresos + freelance" }),
      h("span", { class: "num amt", dataset: { calc: "b-ingresos" } })]));
    pCierre.appendChild(h("div", { class: "line-item" }, [h("span", { text: "Gastos totales" }),
      h("span", { class: "num amt", style: "color:var(--negative)", dataset: { calc: "b-gastos" } })]));
    pCierre.appendChild(h("div", { class: "line-item" }, [h("span", { text: "Ahorro e inversión del mes" }),
      h("span", { class: "num amt", dataset: { calc: "b-ahorro" } })]));
    pCierre.appendChild(h("div", { class: "line-item" }, [h("span", { text: "Balance del mes" }),
      h("span", { class: "num amt", dataset: { calc: "b-mes" } })]));
    pCierre.appendChild(h("div", { class: "total-row" }, [h("span", { text: "Balance final" }),
      h("span", { class: "num", dataset: { calc: "b-final" } })]));
    BM.calcs["b-pendiente"] = function () {
      var c = store.calc();
      return c.cantPendientes ? "Falta pagar ≈ " + U.fmtARS(c.pendienteFijos) + " de cuentas del mes (no suman hasta que las marques como pagadas). Si pagás todo, el mes cierra en " + U.fmtARS(c.balanceSiPagasTodo) + "." : "";
    };
    pCierre.appendChild(h("p", { class: "panel-note", style: "margin-top:12px", dataset: { calc: "b-pendiente" } }));

    cont.appendChild(h("div", { class: "panels" }, [h("div", {}, [pAlq]), h("div", {}, [pCierre])]));
  }

  /* =========================================================
     VISTA: HIPOTECA (crédito UVA)
     ========================================================= */
  function fmtFecha(f) {
    if (!f) return "";
    var p = f.split("-");
    return p[2] + "/" + p[1] + "/" + p[0];
  }
  function fmtUva(n, dec) { return U.fmtNum(n, dec === undefined ? 2 : dec) || "0"; }
  function fmtPesosUva(n) { return "$" + (U.fmtNum(n, 2) || "0"); }

  var verTodasLasCuotas = false;

  function renderHipoteca() {
    var cont = document.getElementById("view-hipoteca");
    if (!cont) return;
    cont.innerHTML = "";
    cont.appendChild(encabezado(vista("hipoteca")));
    var izq = h("div", { id: "hip-resultado" });
    cont.appendChild(h("div", { class: "panels" }, [izq, h("div", {}, [panelDatosCredito()])]));
    pintarHipoteca();
  }

  /* Lo calculado (cuota del mes, saldo, cronograma). Se redibuja solo, sin tocar el
     formulario de la derecha, así no se pierde el foco al tipear los datos. */
  function pintarHipoteca() {
    var box = document.getElementById("hip-resultado");
    if (!box) return;
    box.innerHTML = "";
    var cot = BM.cotizaciones;
    var mes = store.mesActual();
    var nombreMes = U.monthLabel(mes.id);
    var hayUva = cot && cot.datos().uva.length;

    if (!hayUva) {
      var pEsp = panel("Cuota de " + nombreMes);
      pEsp.appendChild(h("p", { class: "panel-note", text: "Trayendo el valor del UVA… Hace falta conexión la primera vez." }));
      box.appendChild(pEsp);
      return;
    }

    var cron = store.cronogramaHipoteca(cot.uvaEn);
    if (cron.faltan) {
      var pFalta = panel("Cuota de " + nombreMes);
      pFalta.appendChild(h("p", { class: "panel-note", text: "Para calcular la cuota faltan estos datos del crédito (en el panel de al lado):" }));
      pFalta.appendChild(h("ul", { class: "hip-faltan" }, cron.faltan.map(function (f) { return h("li", { text: f }); })));
      pFalta.appendChild(h("p", { class: "panel-note", text: "Están en el contrato del crédito (mutuo hipotecario) o en el detalle del préstamo en el home banking." }));
      box.appendChild(pFalta);
      return;
    }

    var cuotas = cron.cuotas;
    var cuota = cuotas.find(function (c) { return c.mesId === mes.id; });
    var pMes = panel("Cuota de " + nombreMes, cuota ? h("span", { class: "count", text: "cuota " + cuota.n + " de " + cron.plazo }) : null);

    if (!cuota) {
      var antes = mes.id < cuotas[0].mesId;
      pMes.appendChild(h("p", { class: "panel-note", text: antes
        ? "Este mes todavía no hay cuota: la primera vence el " + fmtFecha(cuotas[0].fecha) + "."
        : "El crédito ya está pagado: la última cuota fue el " + fmtFecha(cuotas[cuotas.length - 1].fecha) + "." }));
    } else {
      var hp = store.getState().config.hipoteca;
      pMes.appendChild(h("p", { class: "hip-monto num", text: U.fmtARS(cuota.pesos) }));
      pMes.appendChild(h("p", { class: "hip-cuenta num", text: cuota.informada
        ? "Monto informado por el banco (la primera cuota trae días de interés extra)"
        : fmtUva(cuota.cuotaUva) + " UVAs × " + fmtPesosUva(cuota.uva) + (hp.seguros ? " + seguros" : "") }));
      pMes.appendChild(h("div", { class: "line-item" }, [h("span", { text: "Vence" }), h("span", { class: "num amt", text: fmtFecha(cuota.fecha) })]));
      pMes.appendChild(h("div", { class: "line-item" }, [h("span", { text: "Cuota en UVAs" }),
        h("span", { class: "num amt", text: fmtUva(cuota.cuotaUva) + " (" + fmtUva(cuota.interesUva) + " de interés)" })]));
      pMes.appendChild(h("div", { class: "line-item" }, [h("span", { text: "UVA del " + fmtFecha(cuota.fecha) }),
        h("span", { html: '<span class="badge ' + (cuota.estimado ? "warning" : "ok") + '">' + (cuota.estimado ? "estimado" : "publicado") +
          '</span> <span class="num amt">' + fmtPesosUva(cuota.uva) + "</span>" })]));
      if (hp.seguros && !cuota.informada) {
        pMes.appendChild(h("div", { class: "line-item" }, [h("span", { text: "Seguros y gastos" }), h("span", { class: "num amt", text: U.fmtARS(hp.seguros) })]));
      }
      if (cron.pct !== 100) {
        pMes.appendChild(h("div", { class: "total-row" }, [h("span", { text: "Tu parte (" + U.fmtNum(cron.pct) + "%)" }),
          h("span", { class: "num", text: U.fmtARS(cuota.tuParte) })]));
      }
      if (cuota.estimado) {
        pMes.appendChild(h("p", { class: "panel-note", style: "margin-top:12px", text:
          "El UVA de ese día todavía no se publicó: se estima con el ritmo del último mes (" +
          U.fmtNum(cot.ritmoMensual() * 100, 1) + "% mensual). El BCRA lo publica alrededor del 7 del mes anterior." }));
      }

      /* llevarla a las cuentas del mes */
      var fila = store.filaHipoteca();
      var monto = Math.round(cuota.tuParte);
      var desc = "Cuota hipoteca " + cuota.n + "/" + cron.plazo + (cuota.estimado ? " (estimada)" : "");
      var acciones = h("div", { class: "btn-row" });
      if (fila && Math.abs((Number(fila.monto) || 0) - monto) < 1 && fila.desc === desc) {
        acciones.appendChild(h("span", { class: "badge ok", text: fila.pagado === false
          ? "En las cuentas de " + nombreMes + ", por pagar: marcala como pagada en Gastos cuando la pagues"
          : "Pagada: ya suma en los gastos de " + nombreMes }));
      } else {
        acciones.appendChild(h("button", { class: "btn primary small",
          text: fila ? "Actualizar en Cuentas del mes (" + U.fmtARS(fila.monto) + " → " + U.fmtARS(monto) + ")" : "Agregar a las cuentas de " + nombreMes,
          onclick: function () {
            store.cargarCuotaHipoteca(monto, desc);
            renderGastos(); pintarHipoteca(); BM.refreshDerived();
            toast("Cuota agregada a las cuentas de " + nombreMes);
          } }));
      }
      pMes.appendChild(acciones);
    }
    box.appendChild(pMes);

    /* --- cómo va el crédito --- */
    var uvaHoy = cot.uvaHoy();
    var pagadas = cuotas.filter(function (c) { return c.fecha <= cot.hoy(); });
    var saldo = pagadas.length ? pagadas[pagadas.length - 1].saldoUva : cron.capitalUva;
    var pEstado = panel("El crédito hoy");
    function enPesosHoy(uvas) { return uvaHoy ? " · " + U.fmtARS(uvas * uvaHoy.valor) : ""; }
    pEstado.appendChild(h("div", { class: "line-item" }, [h("span", { text: "Capital prestado" }),
      h("span", { class: "num amt", text: fmtUva(cron.capitalUva, 0) + " UVAs" + enPesosHoy(cron.capitalUva) })]));
    pEstado.appendChild(h("div", { class: "line-item" }, [h("span", { text: "Cuotas vencidas" }),
      h("span", { class: "num amt", text: pagadas.length + " de " + cron.plazo })]));
    pEstado.appendChild(h("div", { class: "total-row" }, [h("span", { text: "Lo que falta pagar de capital" }),
      h("span", { class: "num", text: fmtUva(saldo, 0) + " UVAs" + enPesosHoy(saldo) })]));
    pEstado.appendChild(h("p", { class: "panel-note", style: "margin-top:10px", text:
      "En pesos, a UVA de hoy (" + (uvaHoy ? fmtPesosUva(uvaHoy.valor) : "sin dato") + "). Es una estimación: el banco puede redondear distinto." }));
    box.appendChild(pEstado);

    /* --- cronograma --- */
    var desde = cuotas.findIndex(function (c) { return c.mesId >= mes.id; });
    if (desde < 0) desde = cuotas.length;
    var lista = verTodasLasCuotas ? cuotas : cuotas.slice(desde, desde + 12);
    var pCron = panel(verTodasLasCuotas ? "Todas las cuotas" : "Próximas cuotas", h("button", {
      class: "btn ghost small", text: verTodasLasCuotas ? "Ver solo las próximas" : "Ver las " + cuotas.length,
      onclick: function () { verTodasLasCuotas = !verTodasLasCuotas; pintarHipoteca(); }
    }));
    if (!lista.length) {
      pCron.appendChild(h("p", { class: "panel-note", text: "No quedan cuotas." }));
    } else {
      var tabla = h("table", { class: "cronograma" });
      tabla.appendChild(h("thead", {}, [h("tr", {}, ["N°", "Vence", "UVAs", "UVA", "En pesos"].map(function (t, i) {
        return h("th", { class: i < 2 ? "left" : "", text: t });
      }))]));
      var tb = h("tbody");
      lista.forEach(function (c) {
        tb.appendChild(h("tr", { class: c.mesId === mes.id ? "actual" : "" }, [
          h("td", { class: "left num", text: String(c.n) }),
          h("td", { class: "left num", text: fmtFecha(c.fecha) }),
          h("td", { class: "num", text: fmtUva(c.cuotaUva) }),
          h("td", { class: "num" + (c.estimado ? " estimado" : ""), text: fmtPesosUva(c.uva) }),
          h("td", { class: "num" + (c.estimado ? " estimado" : ""), text: U.fmtARS(c.tuParte) })
        ]));
      });
      tabla.appendChild(tb);
      pCron.appendChild(h("div", { class: "cronograma-scroll" }, [tabla]));
      pCron.appendChild(h("p", { class: "panel-note", style: "margin-top:10px", text:
        "En gris, los valores estimados: el UVA a futuro se proyecta con el ritmo del último mes, así que cuanto más lejos, menos preciso." +
        (cron.pct !== 100 ? " Los montos en pesos son tu parte (" + U.fmtNum(cron.pct) + "%)." : "") }));
    }
    box.appendChild(pCron);
  }

  /* Al crear un mes: la fila de la hipoteca (copiada del mes anterior, pendiente) pasa a
     la cuota que corresponde a este mes, con su monto estimado o publicado. */
  function actualizarCuotaHipotecaDelMes() {
    var fila = store.filaHipoteca();
    if (!fila || fila.pagado !== false || !BM.cotizaciones) return;
    var cron = store.cronogramaHipoteca(BM.cotizaciones.uvaEn);
    if (cron.faltan) return;
    var mesId = store.mesActual().id;
    var cuota = cron.cuotas.find(function (c) { return c.mesId === mesId; });
    if (!cuota || cuota.tuParte === null) return;
    store.cargarCuotaHipoteca(cuota.tuParte, "Cuota hipoteca " + cuota.n + "/" + cron.plazo + (cuota.estimado ? " (estimada)" : ""));
  }

  function panelDatosCredito() {
    var hp = store.getState().config.hipoteca;
    var p = panel("Datos del crédito");
    p.appendChild(h("p", { class: "panel-note", text:
      "Los sacás del contrato o del detalle del préstamo en el home banking. Se guardan con tu cuenta y valen para todos los meses." }));

    function campoNum(id, label, campo, dec, ayuda) {
      function val() { return store.getState().config.hipoteca[campo]; }
      var inp = h("input", { type: "text", inputmode: "decimal", id: id, value: val() ? U.fmtNum(val(), dec) : "" });
      inp.addEventListener("focus", function () { var v = val(); inp.value = v ? String(v).replace(".", ",") : ""; inp.select(); });
      inp.addEventListener("input", function () { store.setHipoteca(campo, U.parseNum(inp.value)); pintarHipoteca(); });
      inp.addEventListener("blur", function () { inp.value = val() ? U.fmtNum(val(), dec) : ""; });
      if (ayuda) inp.setAttribute("placeholder", ayuda);
      p.appendChild(h("div", { class: "field-row" }, [h("label", { for: id, text: label }), inp]));
    }
    function campoFecha(id, label, campo) {
      var inp = h("input", { type: "date", id: id, value: hp[campo] || "" });
      inp.addEventListener("change", function () { store.setHipoteca(campo, inp.value); pintarHipoteca(); });
      p.appendChild(h("div", { class: "field-row" }, [h("label", { for: id, text: label }), inp]));
    }

    campoNum("hip-montopesos", "Capital en pesos", "montoPesos", 2);
    campoFecha("hip-otorg", "Fecha de ese monto", "fechaOtorgamiento");
    campoNum("hip-capital", "Capital en UVAs", "capitalUva", undefined, "opcional");
    p.appendChild(h("p", { class: "hip-ayuda", text:
      "El monto prestado (con la fecha en que se otorgó) o el saldo que muestra el home banking (con la fecha de hoy, si todavía no pagaste ninguna cuota): se pasa a UVAs con el UVA de esa fecha. Si sabés el capital en UVAs, cargalo y manda ese." }));
    campoNum("hip-tna", "Tasa nominal anual (%)", "tna");
    campoNum("hip-plazo", "Plazo (meses)", "plazoMeses", 0);
    campoFecha("hip-primera", "Vence la primera cuota", "primeraCuota");

    var sel = h("select", { id: "hip-sistema", class: "moneda-select" });
    [["frances", "Francés (cuota fija en UVAs)"], ["aleman", "Alemán (cuota que baja)"]].forEach(function (o) {
      var opt = h("option", { value: o[0], text: o[1] });
      if (hp.sistema === o[0]) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener("change", function () { store.setHipoteca("sistema", sel.value); pintarHipoteca(); });
    p.appendChild(h("div", { class: "field-row" }, [h("label", { for: "hip-sistema", text: "Sistema" }), sel]));

    campoNum("hip-primerapesos", "Monto de la primera cuota ($)", "primeraCuotaPesos", 2, "opcional");
    campoNum("hip-cuotabanco", "Cuota en UVAs según el banco", "cuotaUvaBanco", undefined, "opcional");
    campoNum("hip-seguros", "Seguros y gastos por mes ($)", "seguros", 0, "opcional");
    campoNum("hip-pct", "Tu parte de la cuota (%)", "pct");
    p.appendChild(h("p", { class: "hip-ayuda", text:
      "La primera cuota suele ser distinta (cobra los días desde la firma): si el banco ya te la informó, cargala y se usa ese monto. Casi todos los créditos UVA son sistema francés. Si pagan la cuota entre dos, poné tu porcentaje: es lo que se lleva a tus gastos." }));
    return p;
  }

  /* =========================================================
     VISTA: COTIZACIONES (dólar blue y UVA)
     ========================================================= */
  var RANGOS = [["1m", "1 mes", 31], ["6m", "6 meses", 183], ["1a", "1 año", 366], ["5a", "5 años", 1827], ["todo", "Todo", 0]];
  var rangoCot = "6m";

  function renderCotizaciones() {
    var cont = document.getElementById("view-cotizaciones");
    if (!cont) return;
    cont.innerHTML = "";
    var cot = BM.cotizaciones;
    var d = cot.datos();

    var btnAct = h("button", { class: "btn ghost small", text: "Actualizar", onclick: function () {
      btnAct.disabled = true; btnAct.textContent = "Actualizando…";
      cot.cargar(true).then(function () { toast("Cotizaciones al día"); })
        .catch(function () { toast("No se pudieron traer las cotizaciones"); renderCotizaciones(); });
    } });
    cont.appendChild(encabezado(vista("cotizaciones"), btnAct));

    /* --- hoy --- */
    var tiles = h("div", { class: "cotiz-grid" });
    var blue = d.blueHoy;
    var tBlue = h("div", { class: "panel cotiz-tile" }, [
      h("span", { class: "cotiz-label", text: "Dólar blue · venta" }),
      h("span", { class: "cotiz-valor num", text: blue ? U.fmtARS(blue.venta) : "—" }),
      h("span", { class: "cotiz-sub num", text: blue ? "Compra " + U.fmtARS(blue.compra) + " · " + horaCot(blue.fecha) : "Sin datos todavía" })
    ]);
    if (blue) {
      var mes = store.mesActual();
      if (Number(mes.dolar) !== blue.venta) {
        tBlue.appendChild(h("button", { class: "btn small", text: "Usar como dólar de " + U.monthLabel(mes.id), onclick: function () {
          store.setDolar(blue.venta); pintarDolar(); renderCotizaciones(); dibujarCotizaciones(); BM.refreshDerived();
          toast("Dólar de " + U.monthLabel(mes.id) + ": " + U.fmtARS(blue.venta));
        } }));
      } else {
        tBlue.appendChild(h("span", { class: "badge ok", text: "Es el dólar de " + U.monthLabel(mes.id) }));
      }
    }
    tiles.appendChild(tBlue);

    var uvaHoy = cot.uvaHoy();
    var ultUva = d.uva.length ? d.uva[d.uva.length - 1] : null;
    tiles.appendChild(h("div", { class: "panel cotiz-tile" }, [
      h("span", { class: "cotiz-label", text: "UVA de hoy" }),
      h("span", { class: "cotiz-valor num", text: uvaHoy ? fmtPesosUva(uvaHoy.valor) : "—" }),
      h("span", { class: "cotiz-sub num", text: uvaHoy
        ? "Sube " + U.fmtNum(cot.ritmoMensual() * 100, 1) + "% por mes · publicado hasta el " + fmtFecha(ultUva[0])
        : "Sin datos todavía" })
    ]));
    cont.appendChild(tiles);

    /* --- rango, compartido por los dos gráficos --- */
    var tabs = h("div", { class: "tabs" });
    RANGOS.forEach(function (r) {
      tabs.appendChild(h("button", { class: "tab" + (rangoCot === r[0] ? " active" : ""), text: r[1],
        "aria-pressed": String(rangoCot === r[0]),
        onclick: function () { rangoCot = r[0]; renderCotizaciones(); dibujarCotizaciones(); } }));
    });
    cont.appendChild(tabs);

    var pUva = panel("UVA", h("span", { class: "count num", id: "var-uva" }));
    pUva.appendChild(h("div", { class: "lchart", id: "chart-uva" }));
    pUva.appendChild(h("div", { class: "chart-caption" }, [
      h("span", { text: "La línea punteada son los días que el BCRA ya publicó por adelantado." })
    ]));
    var pBlue = panel("Dólar blue (venta)", h("span", { class: "count num", id: "var-blue" }));
    pBlue.appendChild(h("div", { class: "lchart", id: "chart-blue" }));
    cont.appendChild(h("div", { class: "panels cotiz-charts" }, [h("div", {}, [pUva]), h("div", {}, [pBlue])]));

    cont.appendChild(h("p", { class: "panel-note", text:
      "Fuentes: dolarapi.com (blue de hoy), argentinadatos.com (históricos) y BCRA (UVA). " +
      (d.actualizado ? "Actualizado " + horaCot(d.actualizado) + "." : "") }));
  }

  function horaCot(f) {
    var d = new Date(f);
    if (isNaN(d)) return "";
    var hoyStr = new Date().toDateString() === d.toDateString();
    var hora = d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
    return hoyStr ? "hoy " + hora : d.toLocaleDateString("es-AR") + " " + hora;
  }

  function dibujarCotizaciones() {
    var d = BM.cotizaciones.datos();
    var hoy = BM.cotizaciones.hoy();
    dibujarLinea("chart-uva", "var-uva", d.uva, { fmt: fmtPesosUva, hoy: hoy, nombre: "UVA" });
    dibujarLinea("chart-blue", "var-blue", d.blue, { fmt: U.fmtARS, nombre: "Dólar blue" });
  }

  /* Gráfico de línea de una sola serie, con cursor y tooltip. serie = [[fecha, valor]] */
  function dibujarLinea(boxId, varId, serieCompleta, opts) {
    var box = document.getElementById(boxId);
    if (!box) return;
    var rango = RANGOS.find(function (r) { return r[0] === rangoCot; });
    var serie = serieCompleta;
    if (rango[2] && serie.length) {
      var ref = opts.hoy || serie[serie.length - 1][0];
      var desdeD = new Date(ref + "T00:00:00Z"); desdeD.setUTCDate(desdeD.getUTCDate() - rango[2]);
      var desde = desdeD.toISOString().slice(0, 10);
      serie = serie.filter(function (p) { return p[0] >= desde; });
    }
    if (serie.length < 2) { box.innerHTML = '<p class="panel-note">Sin datos todavía.</p>'; return; }

    /* variación en el período (hasta hoy, sin contar lo publicado por adelantado) */
    var ultIdx = opts.hoy ? BM.cotizaciones.indiceHasta(serie, opts.hoy) : serie.length - 1;
    if (ultIdx < 1) ultIdx = serie.length - 1;
    var variacion = serie[ultIdx][1] / serie[0][1] - 1;
    var nodoVar = document.getElementById(varId);
    if (nodoVar) nodoVar.textContent = (variacion >= 0 ? "+" : "−") + U.fmtNum(Math.abs(variacion) * 100, 1) + "% en el período";

    /* con muchos puntos se toma uno cada tanto (siempre el último) */
    var paso = Math.ceil(serie.length / 360);
    var pts = serie.filter(function (p, i) { return i % paso === 0 || i === serie.length - 1; });

    var w = Math.max(280, box.clientWidth || 560), hgt = 210, padL = 4, padR = 4, padT = 22, padB = 24;
    var vals = pts.map(function (p) { return p[1]; });
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    var margen = (max - min) * 0.08 || max * 0.05 || 1;
    min -= margen; max += margen;
    function X(i) { return padL + (i / (pts.length - 1)) * (w - padL - padR); }
    function Y(v) { return padT + (1 - (v - min) / (max - min)) * (hgt - padT - padB); }

    var corte = opts.hoy ? pts.findIndex(function (p) { return p[0] > opts.hoy; }) : -1;
    function camino(desde, hasta) {
      var s = "";
      for (var i = desde; i <= hasta; i++) s += (i === desde ? "M" : "L") + X(i).toFixed(1) + " " + Y(pts[i][1]).toFixed(1);
      return s;
    }

    var svg = '<svg viewBox="0 0 ' + w + " " + hgt + '" width="100%" height="' + hgt + '" role="img" aria-label="' + opts.nombre +
      ", de " + fmtFecha(pts[0][0]) + " a " + fmtFecha(pts[pts.length - 1][0]) + '">';
    /* grilla: 3 líneas con su valor arriba, a la izquierda */
    [max - margen, (max + min) / 2, min + margen].forEach(function (v) {
      var y = Y(v).toFixed(1);
      svg += '<line x1="' + padL + '" x2="' + (w - padR) + '" y1="' + y + '" y2="' + y + '" stroke="var(--border)" stroke-width="1"/>';
      svg += '<text x="' + padL + '" y="' + (y - 5) + '" font-size="10.5" fill="var(--ink-3)" stroke="var(--paper-raised)" stroke-width="4" paint-order="stroke" font-family="Archivo, sans-serif">' + opts.fmt(v) + "</text>";
    });
    if (corte > 0) {
      svg += '<path d="' + camino(0, corte - 1) + '" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
      svg += '<path d="' + camino(corte - 1, pts.length - 1) + '" fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="4 4" stroke-linecap="round"/>';
    } else {
      svg += '<path d="' + camino(0, pts.length - 1) + '" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
    }
    /* fechas: primera y última */
    svg += '<text x="' + padL + '" y="' + (hgt - 6) + '" font-size="10.5" fill="var(--ink-3)" font-family="Archivo, sans-serif">' + fmtFecha(pts[0][0]) + "</text>";
    svg += '<text x="' + (w - padR) + '" y="' + (hgt - 6) + '" text-anchor="end" font-size="10.5" fill="var(--ink-3)" font-family="Archivo, sans-serif">' + fmtFecha(pts[pts.length - 1][0]) + "</text>";
    /* cursor */
    svg += '<g class="lchart-cursor" style="display:none"><line y1="' + padT + '" y2="' + (hgt - padB) + '" stroke="var(--ink-3)" stroke-width="1"/>' +
      '<circle r="5" fill="var(--brand)" stroke="var(--paper-raised)" stroke-width="2"/></g>';
    svg += "</svg>";
    box.innerHTML = svg;
    var tip = h("div", { class: "lchart-tip", role: "status" });
    box.appendChild(tip);

    var nodoSvg = box.querySelector("svg");
    var cursor = box.querySelector(".lchart-cursor");
    function mover(ev) {
      var r = nodoSvg.getBoundingClientRect();
      var x = (ev.clientX - r.left) * (w / r.width);
      var i = Math.round((x - padL) / (w - padL - padR) * (pts.length - 1));
      i = Math.max(0, Math.min(pts.length - 1, i));
      var cx = X(i), cy = Y(pts[i][1]);
      cursor.style.display = "";
      cursor.querySelector("line").setAttribute("x1", cx);
      cursor.querySelector("line").setAttribute("x2", cx);
      cursor.querySelector("circle").setAttribute("cx", cx);
      cursor.querySelector("circle").setAttribute("cy", cy);
      tip.innerHTML = "";
      tip.appendChild(h("span", { class: "lchart-tip-fecha", text: fmtFecha(pts[i][0]) + (opts.hoy && pts[i][0] > opts.hoy ? " · publicado por adelantado" : "") }));
      tip.appendChild(h("strong", { class: "num", text: opts.fmt(pts[i][1]) }));
      tip.style.display = "flex";
      var px = cx * (r.width / w);
      var izquierda = px > r.width / 2;
      tip.style.left = izquierda ? "" : (px + 12) + "px";
      tip.style.right = izquierda ? (r.width - px + 12) + "px" : "";
    }
    nodoSvg.addEventListener("pointermove", mover);
    nodoSvg.addEventListener("pointerdown", mover);
    nodoSvg.addEventListener("pointerleave", function () { cursor.style.display = "none"; tip.style.display = "none"; });
  }

  /* =========================================================
     VISTA: AJUSTES
     ========================================================= */
  function renderAjustes() {
    var cont = document.getElementById("view-ajustes");
    cont.innerHTML = "";
    cont.appendChild(encabezado(vista("ajustes")));

    var pPersonas = panel("Personas");
    pPersonas.appendChild(h("p", { class: "panel-note",
      text: "Cada una tiene su columna en Tarjetas, para cargar cuánto puso cada quien. La primera de la lista sos vos: tu parte cuenta como gasto tuyo." }));
    var mountPer = h("div");
    pPersonas.appendChild(mountPer);
    BM.table.render(mountPer, {
      list: "personas",
      columns: [{ key: "nombre", label: "Nombre", type: "text", align: "left", placeholder: "Nombre" }],
      template: { nombre: "" },
      minRows: 1,
      addLabel: "+ Agregar persona",
      emptyText: "Agregá al menos una persona."
    });
    mountPer.addEventListener("focusout", function () { renderTarjetas(); });
    mountPer.addEventListener("click", function () { renderTarjetas(); });

    var pVivienda = panel("Vivienda");
    pVivienda.appendChild(h("p", { class: "panel-note",
      text: "Si vivís de alquiler o pagás una hipoteca, para que la vista Balance use el nombre correcto." }));
    var tabsVivienda = h("div", { class: "tabs" });
    [["alquiler", "Alquiler"], ["hipotecario", "Hipoteca"]].forEach(function (t) {
      tabsVivienda.appendChild(h("button", {
        class: "tab" + (store.getState().config.viviendaTipo === t[0] ? " active" : ""), text: t[1],
        "aria-pressed": String(store.getState().config.viviendaTipo === t[0]),
        onclick: function () { store.setViviendaTipo(t[0]); renderAjustes(); renderBalance(); }
      }));
    });
    pVivienda.appendChild(tabsVivienda);

    var pTarjetas = panel("Tarjetas");
    pTarjetas.appendChild(h("p", { class: "panel-note", text: "Cada una tiene su propia sección en Tarjetas, con sus consumos en pesos y en dólares." }));
    var mountTar = h("div");
    pTarjetas.appendChild(mountTar);
    BM.table.render(mountTar, {
      list: "tarjetas",
      columns: [{ key: "nombre", label: "Nombre", type: "text", align: "left", placeholder: "Visa, Mastercard…" }],
      template: { nombre: "" },
      minRows: 1,
      addLabel: "+ Agregar tarjeta",
      emptyText: "Agregá al menos una tarjeta."
    });
    mountTar.addEventListener("focusout", function () { renderTarjetas(); });
    mountTar.addEventListener("click", function () { renderTarjetas(); });

    var pMeses = panel("Meses");
    pMeses.appendChild(h("p", { class: "panel-note",
      text: "Al crear un mes nuevo podés copiar las cuentas del mes y seguir la cuenta del balance: cada mes arranca con el balance final del anterior, y se actualiza solo si corregís un mes viejo. " +
        "El ahorro y la inversión acumulados siempre se arrastran solos." }));
    pMeses.appendChild(h("div", { class: "btn-row" }, [
      h("button", { class: "btn primary", text: "+ Nuevo mes", onclick: abrirDialogMes }),
      h("button", { class: "btn", text: "Borrar el mes actual", onclick: function () {
        var id = store.getState().mesActivo;
        if (store.mesesOrdenados().length <= 1) { toast("Tiene que quedar al menos un mes"); return; }
        var copia = JSON.stringify(store.getState());
        store.borrarMes(id);
        renderTodo();
        toast("Borraste " + U.monthLabel(id), "Deshacer", function () {
          store.importJSON(copia); renderTodo();
        });
      } })
    ]));
    pMeses.appendChild(h("p", { class: "panel-note", style: "margin-top:14px",
      text: "¿El ahorro o la inversión acumulados quedaron cortados entre un mes y el siguiente (por ejemplo, en meses importados de un Excel)? Esto los arregla: deja \"antes de este mes\" de cada mes igual al total con que cerró el anterior. El primer mes no se toca — ahí va el punto de partida." }));
    pMeses.appendChild(h("div", { class: "btn-row" }, [
      h("button", { class: "btn", text: "Recalcular ahorro e inversión acumulados", onclick: function () {
        var copia = JSON.stringify(store.getState());
        store.recalcularAcumulados();
        renderTodo();
        toast("Recalculado", "Deshacer", function () { store.importJSON(copia); renderTodo(); });
      } })
    ]));

    var usuario = BM.nube && BM.nube.usuario;
    var pCuenta = null;
    if (usuario) {
      pCuenta = panel("Tu cuenta");
      pCuenta.appendChild(h("p", { class: "panel-note",
        text: "Entraste como " + (usuario.email || usuario.displayName) + ". Tus datos se guardan en la nube y los ves igual en la compu y en el celular." }));
      pCuenta.appendChild(h("div", { class: "btn-row" }, [
        h("button", { class: "btn", text: "Cerrar sesión", onclick: function () { BM.nube.salir(); } })
      ]));
    }

    var pDatos = panel("Tus datos");
    pDatos.appendChild(h("p", { class: "panel-note", text: usuario
      ? "Bajá una copia para tener respaldo, o importá un archivo: reemplaza todos tus datos por los del archivo."
      : "Todo se guarda en este dispositivo. Exportá el archivo para pasarlo a otro o para tener respaldo." }));

    var fileInput = h("input", { type: "file", accept: "application/json", style: "display:none", id: "import-file" });
    fileInput.addEventListener("change", function () {
      var f = fileInput.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var copia = JSON.stringify(store.getState());
          store.importJSON(reader.result); renderTodo();
          toast("Datos importados: " + store.mesesOrdenados().length + " meses", "Deshacer", function () { store.importJSON(copia); renderTodo(); });
        }
        catch (err) { toast("No pude leer ese archivo"); }
      };
      reader.readAsText(f);
      fileInput.value = "";
    });

    pDatos.appendChild(h("div", { class: "btn-row" }, [
      h("button", { class: "btn", text: "Descargar copia (JSON)", onclick: function () {
        try {
          var blob = new Blob([store.exportJSON()], { type: "application/json" });
          var a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "balance-mensual-" + new Date().toISOString().slice(0, 10) + ".json";
          document.body.appendChild(a); a.click(); document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        } catch (e) { toast("La descarga no está disponible acá; usá “Copiar”"); }
      } }),
      h("button", { class: "btn", text: "Copiar al portapapeles", onclick: function () {
        var texto = store.exportJSON();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(texto).then(function () { toast("JSON copiado"); },
            function () { toast("No pude copiar"); });
        } else { toast("No pude copiar"); }
      } }),
      h("button", { class: "btn", text: "Importar archivo", onclick: function () { fileInput.click(); } }),
      fileInput,
      usuario ? null : h("button", { class: "btn ghost", text: "Volver a los datos de ejemplo", onclick: function () {
        var copia = JSON.stringify(store.getState());
        store.resetear(); renderTodo();
        toast("Volviste al ejemplo", "Deshacer", function () { store.importJSON(copia); renderTodo(); });
      } })
    ]));

    cont.appendChild(h("div", { class: "panels" }, [h("div", {}, [pCuenta, pPersonas, pDatos]), h("div", {}, [pTarjetas, pVivienda, pMeses])]));
  }

  /* =========================================================
     DIALOG: nuevo mes
     ========================================================= */
  function construirDialogMes() {
    var dlg = h("dialog", { id: "dlg-mes", "aria-labelledby": "dlg-mes-titulo" });
    var selMes = h("select", { id: "nm-mes" });
    U.MESES.forEach(function (m, i) { selMes.appendChild(h("option", { value: String(i), text: m })); });
    var inpAnio = h("input", { type: "number", id: "nm-anio", min: "2020", max: "2100", style: "width:100px" });

    var inner = h("div", { class: "dialog-inner" }, [
      h("h3", { id: "dlg-mes-titulo", text: "Nuevo mes" }),
      h("p", { text: "Elegí el mes y qué querés traer del mes actual." }),
      h("div", { class: "field-row" }, [h("label", { for: "nm-mes", text: "Mes" }), selMes]),
      h("div", { class: "field-row" }, [h("label", { for: "nm-anio", text: "Año" }), inpAnio]),
      h("label", { class: "check-row" }, [h("input", { type: "checkbox", id: "nm-fijos", checked: "checked" }),
        h("span", { text: "Copiar las cuentas del mes (arrancan por pagar) y el alquiler" })]),
      h("label", { class: "check-row" }, [h("input", { type: "checkbox", id: "nm-tarjetas", checked: "checked" }),
        h("span", { text: "Copiar los consumos fijos de tarjeta (propia y de otros) y las cuotas que siguen (avanzando la cuota)" })]),
      h("label", { class: "check-row" }, [h("input", { type: "checkbox", id: "nm-ingresos", checked: "checked" }),
        h("span", { text: "Copiar los ingresos" })]),
      h("label", { class: "check-row" }, [h("input", { type: "checkbox", id: "nm-estructura", checked: "checked" }),
        h("span", { text: "Copiar la lista de gastos del día a día y proyectos, en cero" })]),
      h("label", { class: "check-row" }, [h("input", { type: "checkbox", id: "nm-balance", checked: "checked" }),
        h("span", { text: "Seguir la cuenta del balance (si no, el mes nuevo arranca de cero)" })]),
      h("div", { class: "dialog-actions" }, [
        h("button", { class: "btn ghost", text: "Cancelar", onclick: function () { dlg.close(); } }),
        h("button", { class: "btn primary", text: "Crear mes", onclick: function () {
          var id = U.monthId(parseInt(inpAnio.value, 10) || new Date().getFullYear(), parseInt(selMes.value, 10));
          var existia = !!store.getState().meses[id];
          store.crearMes(id, {
            copiarFijos: document.getElementById("nm-fijos").checked,
            copiarTarjetas: document.getElementById("nm-tarjetas").checked,
            copiarIngresos: document.getElementById("nm-ingresos").checked,
            copiarEstructura: document.getElementById("nm-estructura").checked,
            arrastrarBalance: document.getElementById("nm-balance").checked
          });
          if (!existia) actualizarCuotaHipotecaDelMes();
          dlg.close();
          renderTodo();
          toast(existia ? U.monthLabel(id) + " ya existía: te llevé a ese mes" : U.monthLabel(id) + " creado");
        } })
      ])
    ]);
    dlg.appendChild(inner);
    return dlg;
  }

  function abrirDialogMes() {
    var actual = store.getState().mesActivo.split("-");
    var mesIdx = parseInt(actual[1], 10);           /* siguiente mes por defecto */
    var anio = parseInt(actual[0], 10);
    if (mesIdx > 11) { mesIdx = 0; anio += 1; }
    document.getElementById("nm-mes").value = String(mesIdx);
    document.getElementById("nm-anio").value = String(anio);
    document.getElementById("dlg-mes").showModal();
  }

  /* =========================================================
     Recalculo de todo lo derivado, sin re-render de inputs
     ========================================================= */
  BM.refreshDerived = function () {
    document.querySelectorAll("[data-calc]").forEach(function (nodo) {
      var fn = BM.calcs[nodo.dataset.calc];
      if (fn) nodo.textContent = fn();
    });
    document.querySelectorAll("input[data-calc-cell]").forEach(function (inp) {
      if (inp._compute && inp._row) inp.value = inp._compute(inp._row);
    });
    if (vistaActiva === "resumen") renderResumen();
    if (vistaActiva === "presupuesto") dibujarPresupuesto();
  };

  function renderTodo() {
    sincronizarSelects();
    renderResumen();
    renderIngresos();
    renderFreelance();
    renderGastos();
    renderPresupuesto();
    renderTarjetas();
    renderBalance();
    renderHipoteca();
    renderCotizaciones();
    renderAjustes();
    var cantMeses = store.mesesOrdenados().length;
    var usuario = BM.nube && BM.nube.usuario;
    document.getElementById("sidebar-foot").textContent =
      cantMeses + (cantMeses === 1 ? " mes cargado" : " meses cargados") +
      (usuario ? ". " + (usuario.email || "") : ", guardados en este dispositivo.");
    pintarSync();
    irA(vistaActiva);
    /* los totales con data-calc nacen vacíos: se llenan acá y en cada cambio */
    BM.refreshDerived();
  }

  /* ---------------- estado de guardado ---------------- */
  var TEXTO_SYNC = {
    local: "",
    guardando: "Guardando…",
    guardado: "Guardado en la nube",
    "sin-conexion": "Sin conexión: se guarda cuando vuelva",
    error: "No se pudo guardar"
  };
  function pintarSync() {
    var sync = store.getSync();
    ["sync-desktop", "sync-mobile"].forEach(function (id) {
      var n = document.getElementById(id);
      if (!n) return;
      n.dataset.estado = sync.estado;
      n.textContent = id === "sync-desktop" ? TEXTO_SYNC[sync.estado] : "";
      n.title = TEXTO_SYNC[sync.estado] + (sync.error ? " (" + sync.error + ")" : "");
      n.setAttribute("aria-label", n.title);
    });
  }
  BM.alCambiarSync = pintarSync;

  /* ---------------- login ---------------- */
  function pantallaLogin(mensaje) {
    var app = document.getElementById("app");
    app.innerHTML = "";
    var error = h("p", { class: "login-error", role: "alert", text: mensaje || "" });
    var boton = h("button", { class: "btn primary login-btn", html:
      '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>' +
      "<span>Entrar con Google</span>",
      onclick: function () {
        boton.disabled = true;
        error.textContent = "";
        BM.nube.entrar().catch(function (err) {
          boton.disabled = false;
          if (err && err.code === "auth/popup-closed-by-user") return;
          error.textContent = "No se pudo entrar: " + ((err && err.message) || "probá de nuevo");
        });
      } });
    app.appendChild(h("main", { class: "login" }, [
      h("div", { class: "login-caja" }, [
        h("span", { class: "brand-mark login-mark" }),
        h("h1", { text: "Balance" }),
        h("p", { class: "login-bajada", text: "Tus ingresos, gastos, tarjetas y freelance, mes a mes. En la compu y en el celular." }),
        boton,
        error
      ])
    ]));
  }

  function pantallaCargando() {
    document.getElementById("app").innerHTML = '<main class="login" aria-busy="true"><div class="login-caja"><span class="brand-mark login-mark"></span></div></main>';
  }

  /* ---------------- arranque ---------------- */
  var escuchandoHash = false;
  function abrirApp() {
    var desdeUrl = location.hash.slice(1);
    if (vista(desdeUrl)) vistaActiva = desdeUrl;
    if (!escuchandoHash) {
      escuchandoHash = true;
      /* botón atrás del navegador / del celular: vuelve a la vista anterior */
      global.addEventListener("popstate", function () {
        var id = location.hash.slice(1);
        if (vista(id) && id !== vistaActiva && document.getElementById("view-" + id)) irA(id);
      });
    }
    construirShell();
    renderTodo();
    traerCotizaciones();
  }

  /* Cotizaciones (UVA y blue): al abrir, al volver a la app y con el botón Actualizar.
     Cuando llegan se redibujan Hipoteca y Cotizaciones; si se está escribiendo en el
     formulario del crédito, solo la parte calculada, para no perder el foco. */
  var cotizacionesEscuchando = false;
  function traerCotizaciones() {
    if (!BM.cotizaciones) return;
    if (!cotizacionesEscuchando) {
      cotizacionesEscuchando = true;
      BM.cotizaciones.alActualizar(function () {
        var activo = document.activeElement;
        var vistaHip = document.getElementById("view-hipoteca");
        if (vistaHip && activo && vistaHip.contains(activo) && /INPUT|SELECT/.test(activo.tagName)) pintarHipoteca();
        else renderHipoteca();
        renderCotizaciones();
        if (vistaActiva === "cotizaciones") dibujarCotizaciones();
      });
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "visible") BM.cotizaciones.cargar().catch(function () { /* sin conexión: queda la cache */ });
      });
      var resizeTimer = null;
      global.addEventListener("resize", function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () { if (vistaActiva === "cotizaciones") dibujarCotizaciones(); }, 150);
      });
    }
    BM.cotizaciones.cargar().catch(function () { /* sin conexión: queda la cache */ });
  }

  function sincronizarYPintar() {
    store.sincronizar().then(function (cambio) {
      /* no redibujar mientras se está escribiendo en un campo */
      if (!cambio) return;
      var activo = document.activeElement;
      var editando = activo && /INPUT|SELECT|TEXTAREA/.test(activo.tagName);
      if (!editando) { renderTodo(); return; }
      /* la pantalla quedó con datos viejos: se redibuja apenas termine de escribir */
      activo.addEventListener("blur", function () { setTimeout(renderTodo, 0); }, { once: true });
    });
  }

  function iniciar() {
    var nube = BM.nube;
    if (!nube || !nube.configurada) {
      /* sin Firebase (o abierto como archivo): todo local, como siempre */
      store.load();
      abrirApp();
      return;
    }
    if (!nube.disponible) {
      /* sin conexión y sin el SDK en cache: se abre la cache de la última cuenta y se sube después */
      var ultimo = null;
      try { ultimo = localStorage.getItem("balance-mensual:v1:ultimo-uid"); } catch (e) { /* nada */ }
      if (ultimo) { store.abrirUsuario(ultimo); abrirApp(); }
      else pantallaLogin("Hace falta conexión para entrar la primera vez.");
      return;
    }
    pantallaCargando();
    var uidAbierto = null;
    nube.iniciar(function (usuario) {
      if (!usuario) {
        uidAbierto = null;
        store.cerrarUsuario();
        pantallaLogin();
        return;
      }
      if (usuario.uid === uidAbierto) return;
      uidAbierto = usuario.uid;
      store.abrirUsuario(usuario.uid);
      abrirApp();
      sincronizarYPintar();
    });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible" && nube.usuario) sincronizarYPintar();
    });
    global.addEventListener("online", function () { if (nube.usuario) sincronizarYPintar(); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})(window);
