/*
  COTIZADOR PASO A PASO (solo productos.html)
  1 Modelo → 2 Medidas → 3 Extras → 4 Revisar y enviar.
  - Cada pared es una línea del pedido. Al salir del paso 2 la pared actual se guarda
    (o se actualiza, si se volvió a editarla).
  - La flecha "atrás" del navegador vuelve al paso anterior (history.pushState).
  - El progreso se guarda en localStorage para retomar donde se dejó.
*/
(function () {
  "use strict";
  var C = window.PLACAS_RIZO;
  var $ = function (s, ctx) { return (ctx || document).querySelector(s); };
  var $$ = function (s, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(s)); };
  var porId = {};
  C.modelos.forEach(function (m) { porId[m.id] = m; });
  // v3: cada línea es una pared con sus medidas; también se guardan paso y extras.
  var CLAVE = "placasrizo-pedido-v4";
  // Puertas y ventanas comunes no se descuentan (esas placas van a cortes).
  // Solo se descuenta un ventanal que ocupe al menos esta parte de la pared.
  var VENTANAL_MIN = 0.5;
  var TOTAL_PASOS = 4;

  /* ---------------- Utilidades ---------------- */
  var img = function (m) { return "/img/productos/" + m.id + ".webp"; };
  var cm = function (v) { return fmt.num(v, v % 1 ? 1 : 0); };
  var medida = function (m) { return cm(Math.min(m.ancho, m.alto)) + " × " + cm(Math.max(m.ancho, m.alto)) + " cm"; };
  var metros = function (v) { return fmt.num(v, v % 1 ? (Math.round(v * 100) % 10 ? 2 : 1) : 0); };
  var areaPlaca = function (m) { return (m.ancho / 100) * (m.alto / 100); };
  var conPrecio = function (m) { return typeof m.precioM2 === "number"; };
  var precioTxt = function (m) { return conPrecio(m) ? fmt.plata(m.precioM2) + " el m²" : "Consultar precio"; };
  var m2Placas = function (m, placas) { return placas * areaPlaca(m); };
  // Se cobra por m² de placa comprada, con un mínimo de venta por modelo.
  var costoPlacas = function (m, placas) { return Math.max(m2Placas(m, placas), C.minimoM2) * m.precioM2; };
  var placasMinimas = function (m) { return Math.ceil(C.minimoM2 / areaPlaca(m) - 1e-9); };
  var esc = function (t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); };
  var movil = window.matchMedia("(max-width: 899px)");
  var sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------------- Elementos ---------------- */
  var form = $("#form-pedido");
  var selector = $("#selector");
  var f = {
    ancho: $("#ancho"), alto: $("#alto"), vAncho: $("#ventanal-ancho"), vAlto: $("#ventanal-alto"), cantidad: $("#cantidad"),
    bloqueVentanal: $("#bloque-ventanal"), notaVentanal: $("#ventanal-nota"),
    bloqueMedidas: $("#bloque-medidas"), bloqueCantidad: $("#bloque-cantidad")
  };
  var hueco = $("#hueco"), pared = $("#pared"), lienzo = $("#lienzo"), persona = $("#persona"), escena = $("#escena");
  var out = {
    num: $("#res-num"), nombre: $("#res-modelo"), desc: $("#res-desc"), ficha: $("#res-ficha"), vistaImg: $("#vista-img"),
    vacia: $("#escena-vacia"), cotaA: $("#cota-ancho"), cotaH: $("#cota-alto"), resumen: $("#resumen"), mini: $("#mini"),
    error: $("#error-medidas"), t2modelo: $("#t2-modelo"), lineas: $("#lineas"), msg: $("#form-msg")
  };
  var btn = { volver: $("#volver"), siguiente: $("#siguiente"), wa: $("#btn-wa"), form: $("#btn-form"), sumar: $("#sumar-pared") };
  var pasos = $$(".coti__paso");
  var botonesBarra = $$(".coti__barra [data-ir]");

  /* ---------------- Estado ---------------- */
  var est = {
    paso: 1, maxPaso: 1, modelo: C.modelos[0].id, modo: "medidas",
    ventanal: false,
    pedido: [],      // [{id, placas, m2, modo, ancho, alto, ventanal: {ancho, alto, resta} | null, cantidad}]
    actual: null     // índice de la pared que se está editando (null = pared nueva)
  };

  /* ---------------- 1. Selector de modelo ---------------- */
  selector.innerHTML = C.modelos.map(function (m, i) {
    return '<div class="opcion">' +
      '<input type="radio" name="modelo" id="m-' + m.id + '" value="' + m.id + '">' +
      '<label for="m-' + m.id + '">' +
      '<img src="' + img(m) + '" alt="Placa antihumedad modelo ' + m.nombre + '" width="300" height="300" loading="' + (i < 6 ? "eager" : "lazy") + '">' +
      "<b>" + m.nombre + "</b><small>" + medida(m) + '</small><small class="opcion__precio">' + precioTxt(m) + "</small>" +
      "</label></div>";
  }).join("");

  selector.addEventListener("change", function (e) {
    if (e.target.name !== "modelo") return;
    est.modelo = e.target.value;
    actualizar();
  });
  // Doble toque sobre una tarjeta: elegir y avanzar.
  selector.addEventListener("dblclick", function (e) { if (e.target.closest(".opcion")) irA(2); });

  /* ---------------- 2. Medidas ---------------- */
  $$("[data-modo]").forEach(function (b) {
    b.addEventListener("click", function () { ponerModo(b.getAttribute("data-modo")); out.error.textContent = ""; actualizar(); });
  });
  function ponerModo(modo) {
    est.modo = modo;
    $$("[data-modo]").forEach(function (o) { o.setAttribute("aria-pressed", o.getAttribute("data-modo") === modo ? "true" : "false"); });
    f.bloqueMedidas.classList.toggle("oculto", modo !== "medidas");
    f.bloqueCantidad.classList.toggle("oculto", modo !== "cantidad");
  }
  function ponerVentanal(si) {
    est.ventanal = !!si;
    $$("[data-ventanal]").forEach(function (o) { o.setAttribute("aria-pressed", (o.getAttribute("data-ventanal") === "si") === est.ventanal ? "true" : "false"); });
    f.bloqueVentanal.classList.toggle("oculto", !est.ventanal);
  }
  $$("[data-ventanal]").forEach(function (b) {
    b.addEventListener("click", function () {
      ponerVentanal(b.getAttribute("data-ventanal") === "si");
      out.error.textContent = "";
      actualizar();
      if (est.ventanal) f.vAncho.focus();
    });
  });
  [f.ancho, f.alto, f.vAncho, f.vAlto, f.cantidad].forEach(function (el) {
    el.addEventListener("input", function () { out.error.textContent = ""; actualizar(); });
  });

  function calcularBase() {
    var m = porId[est.modelo];
    var ap = areaPlaca(m);
    if (est.modo === "cantidad") {
      var n = Math.round(leerNumero(f.cantidad));
      if (!n) return { m: m, placas: 0 };
      var cols = Math.max(1, Math.round(Math.sqrt(n * 1.6)));
      var filas = Math.ceil(n / cols);
      return { m: m, placas: n, m2: n * ap, anchoM: cols * m.ancho / 100, altoM: filas * m.alto / 100 };
    }
    var a = leerNumero(f.ancho), h = leerNumero(f.alto);
    if (!a || !h) return { m: m, placas: 0 };
    var v = ventanal(a, h);
    var neto = a * h - (v && v.resta ? v.ancho * v.alto : 0);
    if (neto <= 0.001) return { m: m, placas: 0, sinSuperficie: true, ventanal: v };
    var placas = Math.ceil((neto / ap) * (1 + C.desperdicio));
    return { m: m, placas: placas, m2: neto, anchoM: a, altoM: h, ventanal: v };
  }
  // El ventanal se descuenta solo si entra en la pared y ocupa al menos la mitad.
  function ventanal(a, h) {
    if (!est.ventanal) return null;
    var va = leerNumero(f.vAncho), vh = leerNumero(f.vAlto);
    if (!va || !vh) return null;
    var entra = va <= a && vh <= h;
    return { ancho: va, alto: vh, entra: entra, resta: entra && va * vh >= a * h * VENTANAL_MIN };
  }
  // Si no llega a la venta mínima, se sube a las placas que entran en el mínimo.
  function calcular() {
    var r = calcularBase();
    if (r.placas && conPrecio(r.m) && r.placas < placasMinimas(r.m)) {
      r.minimo = true;
      r.placas = placasMinimas(r.m);
      if (est.modo === "cantidad") r.m2 = r.placas * areaPlaca(r.m);
    }
    return r;
  }

  function lineaDe(r) {
    return {
      id: r.m.id, placas: r.placas, m2: r.m2, modo: est.modo,
      ancho: leerNumero(f.ancho), alto: leerNumero(f.alto),
      ventanal: r.ventanal ? { ancho: r.ventanal.ancho, alto: r.ventanal.alto, resta: r.ventanal.resta } : null,
      cantidad: Math.round(leerNumero(f.cantidad))
    };
  }
  function cargarCampos(l) {
    est.modelo = l.id;
    ponerModo(l.modo || "medidas");
    f.ancho.value = l.ancho || "";
    f.alto.value = l.alto || "";
    ponerVentanal(!!l.ventanal);
    f.vAncho.value = l.ventanal ? l.ventanal.ancho : "";
    f.vAlto.value = l.ventanal ? l.ventanal.alto : "";
    f.cantidad.value = l.cantidad || "";
  }
  function limpiarCampos() {
    f.ancho.value = ""; f.alto.value = ""; f.vAncho.value = ""; f.vAlto.value = ""; f.cantidad.value = "";
    ponerVentanal(false);
  }
  // Guarda la pared actual en el pedido (nueva o editada).
  function confirmarPared() {
    var r = calcular();
    if (!r.placas) return false;
    var l = lineaDe(r);
    if (est.actual !== null && est.pedido[est.actual]) est.pedido[est.actual] = l;
    else { est.pedido.push(l); est.actual = est.pedido.length - 1; }
    return true;
  }
  // El pedido como se ve ahora, contando la pared que se está cargando.
  function lineasEfectivas() {
    var lista = est.pedido.slice();
    var r = calcular();
    if (r.placas) {
      if (est.actual !== null && lista[est.actual]) lista[est.actual] = lineaDe(r);
      else lista.push(lineaDe(r));
    }
    return lista;
  }

  /* ---------------- 3. Extras ---------------- */
  function valor(nombre) { var c = form.querySelector("[name=" + nombre + "]:checked"); return c ? c.value : ""; }
  var retiro = function () { return valor("entrega") === "retiro por la fábrica"; };
  $("#precio-colocacion").textContent = fmt.plata(C.colocacionM2) + " el m²";

  function totales(lista) {
    var t = { placas: 0, plata: 0, m2: 0, completo: true, colocacion: 0 };
    lista.forEach(function (l) {
      var m = porId[l.id];
      t.placas += l.placas;
      t.m2 += l.m2;
      if (conPrecio(m)) t.plata += costoPlacas(m, l.placas); else t.completo = false;
    });
    if (valor("colocacion") === "sí") t.colocacion = t.m2 * C.colocacionM2;
    t.total = t.plata + t.colocacion;
    return t;
  }

  /* ---------------- Dibujo de la pared ---------------- */
  var ultimo = null;
  function dibujar(r) {
    if (!r) return;
    var m = r.m;
    pared.style.backgroundImage = 'url("/img/texturas/' + m.id + '.webp")';
    out.vacia.hidden = !!r.placas;
    pared.hidden = !r.placas;
    if (!r.placas || escena.offsetParent === null) { out.cotaA.textContent = ""; out.cotaH.textContent = ""; return; }
    var cs = getComputedStyle(lienzo);
    var W = lienzo.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var H = lienzo.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var escala = Math.min(W / r.anchoM, H / Math.max(r.altoM, 1.75));
    pared.style.width = (r.anchoM * escala) + "px";
    pared.style.height = (r.altoM * escala) + "px";
    pared.style.setProperty("--pw", (m.ancho / 100 / r.anchoM * 100) + "%");
    pared.style.setProperty("--ph", (m.alto / 100 / r.altoM * 100) + "%");
    persona.style.height = (1.7 * escala) + "px";
    var v = r.ventanal;
    hueco.hidden = !(v && v.entra && est.modo === "medidas");
    if (!hueco.hidden) {
      hueco.classList.toggle("no-resta", !v.resta);
      hueco.style.width = (v.ancho / r.anchoM * 100) + "%";
      hueco.style.height = (v.alto / r.altoM * 100) + "%";
      hueco.style.left = ((r.anchoM - v.ancho) / 2 / r.anchoM * 100) + "%";
      hueco.style.bottom = ((r.altoM - v.alto) / 2 / r.altoM * 100) + "%";
    }
    out.cotaA.textContent = fmt.num(r.anchoM, 2) + " m";
    out.cotaH.textContent = fmt.num(r.altoM, 2) + " m";
  }
  // En el celular el dibujo va dentro del paso 2; en pantallas grandes, en la columna derecha.
  function ubicarEscena() {
    var destino = movil.matches ? $("#slot-movil") : $("#slot-ancho");
    if (escena.parentNode !== destino) destino.appendChild(escena);
    dibujar(ultimo);
  }
  if (movil.addEventListener) movil.addEventListener("change", ubicarEscena); else movil.addListener(ubicarEscena);
  window.addEventListener("resize", function () { dibujar(ultimo); });

  /* ---------------- Render general ---------------- */
  function textoPared(l) {
    if (l.modo === "cantidad") return "cantidad de placas indicada";
    var d = metros(l.ancho) + " × " + metros(l.alto) + " m";
    var v = l.ventanal;
    return d + (v && v.resta ? " (menos un ventanal de " + metros(v.ancho) + " × " + metros(v.alto) + " m)" : "");
  }
  function notaVentanal(r) {
    var v = r.ventanal, n = f.notaVentanal, txt = "";
    if (est.modo === "medidas" && v) {
      var mitad = r.anchoM * r.altoM * VENTANAL_MIN;
      if (!v.entra) txt = "El ventanal no puede ser más grande que la pared.";
      else if (v.resta) txt = "Descontamos el ventanal: " + fmt.num(v.ancho * v.alto, 2) + " m² menos.";
      else txt = "Ocupa " + fmt.num(v.ancho * v.alto, 2) + " m², menos de la mitad de la pared (" + fmt.num(mitad, 2) +
        " m²). No lo descontamos: esas placas se usan para los cortes.";
    }
    n.textContent = txt;
    n.classList.toggle("resta", !!(v && v.resta));
  }
  function filaEntrega() {
    return "<span>" + (retiro() ? "Retiro por la fábrica" : "Envío") + "</span><span>" + (retiro() ? "Sin cargo" : "Según la zona") + "</span>";
  }

  function actualizar() {
    var r = calcular();
    ultimo = r;
    var m = r.m;
    var radio = $("#m-" + m.id);
    if (radio && !radio.checked) radio.checked = true;

    out.nombre.textContent = m.nombre;
    out.desc.textContent = medida(m) + " · " + precioTxt(m);
    out.vistaImg.src = img(m);
    out.vistaImg.alt = "Placa " + m.nombre;
    out.ficha.href = "/modelos/" + m.id + ".html";
    out.ficha.textContent = "Ver ficha de " + m.nombre;
    out.t2modelo.textContent = "Modelo elegido: " + m.nombre + " (" + medida(m) + ").";

    if (r.placas) {
      out.num.textContent = "Necesitás " + fmt.num(r.placas) + " placas" +
        (r.minimo ? " (venta mínima: " + fmt.num(C.minimoM2) + " m²)."
          : est.modo === "medidas" ? " para cubrir " + fmt.num(r.m2, 2) + " m², con 10% extra por cortes." : ".");
    } else {
      out.num.textContent = "";
    }
    notaVentanal(r);
    dibujar(r);
    renderResumen();
    renderMini(r);
    guardar();
  }

  function renderResumen() {
    var lista = lineasEfectivas();
    var t = totales(lista);
    if (!lista.length) {
      out.resumen.innerHTML = '<p class="resumen__vacio">Acá vas a ver el precio a medida que completás los pasos.</p>';
      return;
    }
    var html = "<h3>Tu presupuesto</h3><ul>";
    lista.forEach(function (l, i) {
      var mm = porId[l.id];
      html += "<li><span>Pared " + (i + 1) + ": " + esc(mm.nombre) + " <small>" + fmt.num(l.placas) + " placas</small></span><span>" +
        (conPrecio(mm) ? fmt.plata(costoPlacas(mm, l.placas)) : "A cotizar") + "</span></li>";
    });
    if (t.colocacion) html += "<li><span>Colocación <small>" + fmt.num(t.m2, 2) + " m²</small></span><span>" + fmt.plata(t.colocacion) + "</span></li>";
    html += "<li>" + filaEntrega() + "</li></ul>";
    if (t.completo) html += '<p class="resumen__total"><span>Total estimado</span><b>' + fmt.plata(t.total) + "</b></p>";
    html += '<p class="resumen__nota">Precio de referencia, sujeto a cambios. Mismo precio en efectivo y transferencia.</p>';
    out.resumen.innerHTML = html;
  }

  function renderMini(r) {
    var lista = lineasEfectivas();
    var t = totales(lista);
    if (est.paso === 1 || !lista.length) {
      out.mini.innerHTML = "<b>" + esc(r.m.nombre) + "</b> · " + precioTxt(r.m);
      return;
    }
    out.mini.innerHTML = "<b>" + fmt.num(t.placas) + " placas</b>" + (t.completo ? " · Total <b>" + fmt.plata(t.total) + "</b>" : "");
  }

  function renderPedido() {
    var t = totales(est.pedido);
    if (!est.pedido.length) {
      out.lineas.innerHTML = '<li class="lineas__vacio">Todavía no cargaste ninguna pared.</li>';
    } else {
      out.lineas.innerHTML = est.pedido.map(function (l, i) {
        var m = porId[l.id];
        return '<li class="linea">' +
          '<img src="' + img(m) + '" alt="" width="64" height="64">' +
          '<div class="linea__texto"><b>Pared ' + (i + 1) + ": " + m.nombre + "</b>" +
          "<small>" + textoPared(l) + "</small>" +
          "<small>" + fmt.num(l.placas) + " placas de " + medida(m) + (conPrecio(m) ? " · " + fmt.plata(costoPlacas(m, l.placas)) : "") + "</small></div>" +
          '<div class="linea__acciones">' +
          '<button type="button" class="btn-texto" data-editar="' + i + '">Cambiar</button>' +
          '<button type="button" class="btn-texto btn-texto--quitar" data-quitar="' + i + '">Quitar</button>' +
          "</div></li>";
      }).join("") +
        (t.completo
          ? '<li class="lineas__sub"><span>Placas (' + fmt.num(t.placas) + ")</span><span>" + fmt.plata(t.plata) + "</span></li>" +
            (t.colocacion ? '<li class="lineas__sub"><span>Colocación (' + fmt.num(t.m2, 2) + " m²)</span><span>" + fmt.plata(t.colocacion) + "</span></li>" : "") +
            '<li class="lineas__sub">' + filaEntrega() + "</li>" +
            '<li class="lineas__total"><span>Total estimado</span><span>' + fmt.plata(t.total) + "</span></li>" +
            '<li class="lineas__nota">Precio de referencia, sujeto a cambios.</li>'
          : '<li class="lineas__total"><span>Total</span><span>' + fmt.num(t.placas) + " placas</span></li>");
    }
    btn.wa.disabled = !est.pedido.length;
    btn.form.disabled = !est.pedido.length;
    btn.sumar.textContent = est.pedido.length ? "+ Sumar otra pared u otro modelo" : "Empezar un pedido";
    $("#detalle").value = textoPedido(false);
  }

  out.lineas.addEventListener("click", function (e) {
    var ed = e.target.closest("[data-editar]"), qu = e.target.closest("[data-quitar]");
    if (ed) {
      est.actual = +ed.getAttribute("data-editar");
      cargarCampos(est.pedido[est.actual]);
      irA(2);
    } else if (qu) {
      var i = +qu.getAttribute("data-quitar");
      est.pedido.splice(i, 1);
      if (est.actual === i) { est.actual = null; limpiarCampos(); }
      else if (est.actual !== null && est.actual > i) est.actual--;
      actualizar();
      renderPedido();
    }
  });

  btn.sumar.addEventListener("click", function () {
    est.actual = null;
    limpiarCampos();
    out.msg.textContent = "";
    out.msg.className = "";
    irA(1);
  });

  /* ---------------- Navegación entre pasos ---------------- */
  function validarMedidas() {
    var r = calcular();
    if (r.placas) return true;
    var foco;
    if (est.modo === "cantidad") { out.error.textContent = "Falta la cantidad de placas."; foco = f.cantidad; }
    else if (r.sinSuperficie) { out.error.textContent = "El ventanal ocupa toda la pared. Revisá las medidas."; foco = f.vAncho; }
    else if (!leerNumero(f.ancho)) { out.error.textContent = "Falta el ancho de la pared."; foco = f.ancho; }
    else { out.error.textContent = "Falta el alto de la pared."; foco = f.alto; }
    foco.focus();
    return false;
  }

  function irA(n, opciones) {
    opciones = opciones || {};
    n = Math.max(1, Math.min(TOTAL_PASOS, n));
    // Al pasar de las medidas en adelante, la pared actual tiene que estar completa.
    if (n >= 3 && est.paso <= 2 && !confirmarPared() && !est.pedido.length) {
      if (est.paso !== 2) mostrar(2, opciones);
      validarMedidas();
      return;
    }
    mostrar(n, opciones);
  }

  function urlPaso(n) {
    var limpia = location.search.replace(/[?&](ancho|alto|modelo)=[^&]*/g, "").replace(/^&/, "?");
    return location.pathname + limpia + "#paso-" + n;
  }

  function mostrar(n, opciones) {
    opciones = opciones || {};
    est.paso = n;
    est.maxPaso = Math.max(est.maxPaso, n);
    pasos.forEach(function (p) { p.hidden = +p.getAttribute("data-paso") !== n; });
    botonesBarra.forEach(function (b) {
      var k = +b.getAttribute("data-ir");
      b.parentNode.className = k === n ? "actual" : (k < n ? "hecho" : "");
      if (k === n) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      b.disabled = k > est.maxPaso && !(k >= 3 && est.pedido.length);
    });
    btn.volver.hidden = n === 1;
    btn.siguiente.hidden = n === TOTAL_PASOS;
    btn.siguiente.textContent = n === 3 ? "Ver resumen →" : "Siguiente →";
    form.setAttribute("data-paso-actual", n);
    if (!opciones.desdeHistorial) {
      if (opciones.reemplazar) history.replaceState({ paso: n }, "", urlPaso(n));
      else history.pushState({ paso: n }, "", urlPaso(n));
    }
    actualizar();
    if (n === 4) renderPedido();
    if (!opciones.sinScroll) {
      form.scrollIntoView({ block: "start", behavior: sinMovimiento.matches ? "auto" : "smooth" });
      var h = $("#t" + n);
      if (h) h.focus({ preventScroll: true });
    }
  }

  btn.siguiente.addEventListener("click", function () { irA(est.paso + 1); });
  btn.volver.addEventListener("click", function () { irA(est.paso - 1); });
  botonesBarra.forEach(function (b) {
    b.addEventListener("click", function () { irA(+b.getAttribute("data-ir")); });
  });
  window.addEventListener("popstate", function (e) {
    var n = e.state && e.state.paso;
    if (!n) { var mt = /#paso-(\d)/.exec(location.hash); n = mt ? +mt[1] : 1; }
    irA(n, { desdeHistorial: true });
  });

  /* ---------------- Envío ---------------- */
  function textoPedido(conSaludo) {
    var t = totales(est.pedido);
    var r = [];
    if (conSaludo) r.push("¡Hola Placas Rizo! Quiero cotizar este pedido:", "");
    est.pedido.forEach(function (l, i) {
      var m = porId[l.id];
      r.push("• Pared " + (i + 1) + ": " + m.nombre + ", " + textoPared(l) + " → " + fmt.num(l.placas) + " placas (" + medida(m) + ")" +
        (conPrecio(m) ? " ≈ " + fmt.plata(costoPlacas(m, l.placas)) : ""));
    });
    if (t.completo) {
      r.push("Placas: " + fmt.num(t.placas) + " ≈ " + fmt.plata(t.plata));
      if (t.colocacion) r.push("Colocación (" + fmt.num(t.m2, 2) + " m²) ≈ " + fmt.plata(t.colocacion));
      r.push("Total estimado: " + fmt.plata(t.total) + (retiro() ? "" : " (sin envío)"));
    } else {
      r.push("Total: " + fmt.num(t.placas) + " placas");
    }
    r.push("");
    r.push("Colocación: " + (valor("colocacion") === "sí" ? "sí, que la hagan ustedes" : "no, las coloco yo"));
    r.push("Pegamento y sellajuntas: " + (valor("materiales") === "sí" ? "sí" : "no"));
    if (valor("entrega")) r.push("Entrega: " + valor("entrega"));
    var loc = form.localidad.value.trim(), nombre = form.nombre.value.trim();
    if (loc) r.push("Localidad: " + loc);
    if (nombre) r.push("Nombre: " + nombre);
    return r.join("\n");
  }

  form.addEventListener("change", function (e) {
    if (["colocacion", "materiales", "entrega"].indexOf(e.target.name) >= 0) {
      actualizar();
      if (est.paso === 4) renderPedido();
    }
  });
  form.addEventListener("input", function (e) {
    if (["nombre", "localidad", "telefono"].indexOf(e.target.name) >= 0) {
      $("#detalle").value = textoPedido(false);
      guardar();
    }
  });

  btn.wa.addEventListener("click", function () {
    if (!est.pedido.length) return;
    window.open(linkWhatsApp(textoPedido(true)), "_blank", "noopener");
  });

  var mayorista = $("#res-mayorista");
  mayorista.textContent = C.mayorista.texto;
  mayorista.href = linkWhatsApp(C.mayorista.mensaje);

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    // Enter en un campo de los pasos 1 a 3 = Siguiente.
    if (est.paso < TOTAL_PASOS) { irA(est.paso + 1); return; }
    if (!est.pedido.length) return;
    if (!form.telefono.value.trim()) {
      out.msg.className = "aviso aviso--error";
      out.msg.textContent = "Para que te llamemos necesitamos un teléfono.";
      form.telefono.focus();
      return;
    }
    $("#detalle").value = textoPedido(false);
    var datos = new URLSearchParams(new FormData(form)).toString();
    btn.form.disabled = true;
    fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: datos })
      .then(function (res) {
        if (!res.ok) throw new Error(res.status);
        out.msg.className = "aviso";
        out.msg.textContent = "¡Listo! Recibimos tu pedido. Te llamamos en el día hábil para pasarte el presupuesto.";
        est.pedido = []; est.actual = null; limpiarCampos();
        form.nombre.value = ""; form.telefono.value = "";
        actualizar(); renderPedido();
      })
      .catch(function () {
        out.msg.className = "aviso aviso--error";
        out.msg.textContent = "No se pudo enviar. Probá con el botón de WhatsApp o llamanos al " + C.telefonoVisible + ".";
      })
      .then(function () { btn.form.disabled = !est.pedido.length; });
  });

  /* ---------------- Guardar y retomar ---------------- */
  function guardar() {
    var datos = {
      paso: est.paso, maxPaso: est.maxPaso, modelo: est.modelo, modo: est.modo, pedido: est.pedido, actual: est.actual,
      campos: { ancho: f.ancho.value, alto: f.alto.value, ventanal: est.ventanal, vAncho: f.vAncho.value, vAlto: f.vAlto.value, cantidad: f.cantidad.value },
      extras: { colocacion: valor("colocacion"), materiales: valor("materiales"), entrega: valor("entrega"), localidad: form.localidad.value }
    };
    try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) { /* modo privado */ }
  }
  function marcar(nombre, v) {
    $$("[name=" + nombre + "]", form).forEach(function (r) { r.checked = r.value === v; });
  }
  function retomar() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { d = null; }
    if (!d) return 1;
    est.pedido = (d.pedido || []).filter(function (l) { return porId[l.id] && l.placas > 0; });
    est.actual = typeof d.actual === "number" && est.pedido[d.actual] ? d.actual : null;
    if (porId[d.modelo]) est.modelo = d.modelo;
    ponerModo(d.modo === "cantidad" ? "cantidad" : "medidas");
    var c = d.campos || {};
    f.ancho.value = c.ancho || ""; f.alto.value = c.alto || ""; f.cantidad.value = c.cantidad || "";
    ponerVentanal(!!c.ventanal); f.vAncho.value = c.vAncho || ""; f.vAlto.value = c.vAlto || "";
    var x = d.extras || {};
    if (x.colocacion) marcar("colocacion", x.colocacion);
    if (x.materiales) marcar("materiales", x.materiales);
    if (x.entrega) marcar("entrega", x.entrega);
    form.localidad.value = x.localidad || "";
    est.maxPaso = d.maxPaso || 1;
    return d.paso || 1;
  }

  /* ---------------- Arranque ---------------- */
  var inicio = retomar();
  // Links con medidas o modelo (?ancho=4&alto=2.5&modelo=ladrillo-vista#medir): pared nueva, directo al paso 2.
  var q = new URLSearchParams(location.search);
  var conDatos = q.get("ancho") || q.get("alto") || q.get("modelo");
  if (conDatos || location.hash === "#medir") {
    if (conDatos) { est.actual = null; limpiarCampos(); ponerModo("medidas"); }
    if (q.get("ancho")) f.ancho.value = q.get("ancho");
    if (q.get("alto")) f.alto.value = q.get("alto");
    if (q.get("modelo") && porId[q.get("modelo")]) est.modelo = q.get("modelo");
    inicio = 2;
  } else {
    var mh = /#paso-(\d)/.exec(location.hash);
    if (mh) inicio = +mh[1];
  }
  if (inicio >= 3 && !est.pedido.length) inicio = 2;
  est.maxPaso = Math.max(est.maxPaso, inicio);
  ubicarEscena();
  mostrar(inicio, { reemplazar: true, sinScroll: inicio === 1 && !location.hash });
})();
