(function () {
  "use strict";
  var C = window.PLACAS_RIZO;
  var $ = function (s, ctx) { return (ctx || document).querySelector(s); };
  var porId = {};
  C.modelos.forEach(function (m) { porId[m.id] = m; });
  var CLAVE = "placasrizo-pedido-v2"; // v2: cada línea guarda también los m² a colocar

  var img = function (m) { return "/img/productos/" + m.id + ".webp"; };
  // Se muestra lado corto × lado largo, como lo dice el fabricante ("30 × 60 cm").
  var cm = function (v) { return fmt.num(v, v % 1 ? 1 : 0); };
  var medida = function (m) {
    return cm(Math.min(m.ancho, m.alto)) + " × " + cm(Math.max(m.ancho, m.alto)) + " cm";
  };
  var areaPlaca = function (m) { return (m.ancho / 100) * (m.alto / 100); };
  var conPrecio = function (m) { return typeof m.precioM2 === "number"; };
  var precioTxt = function (m) { return conPrecio(m) ? fmt.plata(m.precioM2) + " el m²" : "Consultar precio"; };
  // Se cobra por m² de placa comprada, con un mínimo de venta por modelo.
  var m2Placas = function (m, placas) { return placas * areaPlaca(m); };
  var costoPlacas = function (m, placas) { return Math.max(m2Placas(m, placas), C.minimoM2) * m.precioM2; };
  var placasMinimas = function (m) { return Math.ceil(C.minimoM2 / areaPlaca(m) - 1e-9); };

  /* ---------------- 1. Selector de modelo ---------------- */
  var selector = $("#selector");
  selector.innerHTML = C.modelos.map(function (m, i) {
    return '<div class="opcion">' +
      '<input type="radio" name="modelo" id="m-' + m.id + '" value="' + m.id + '"' + (i === 0 ? " checked" : "") + ">" +
      '<label for="m-' + m.id + '">' +
      '<img src="' + img(m) + '" alt="Placa antihumedad modelo ' + m.nombre + '" width="300" height="300" loading="' + (i < 6 ? "eager" : "lazy") + '">' +
      "<b>" + m.nombre + "</b><small>" + medida(m) + "</small><small>" + precioTxt(m) + "</small>" +
      "</label></div>";
  }).join("");

  /* ---------------- 2. Medidas ---------------- */
  var estado = { modelo: C.modelos[0].id, modo: "medidas" };
  var f = {
    ancho: $("#ancho"), alto: $("#alto"), aberturas: $("#aberturas"), cantidad: $("#cantidad"),
    bloqueMedidas: $("#bloque-medidas"), bloqueCantidad: $("#bloque-cantidad")
  };
  var ficha = $("#res-ficha");
  var pared = $("#pared"), lienzo = $("#lienzo"), persona = $("#persona");
  var out = {
    num: $("#res-num"), det: $("#res-det"), precio: $("#res-precio"), precioDet: $("#res-precio-det"),
    nombre: $("#res-modelo"), desc: $("#res-desc"), agregar: $("#agregar"), agregado: $("#agregado"),
    cotaA: $("#cota-ancho"), cotaH: $("#cota-alto"), mayorista: $("#res-mayorista")
  };

  out.mayorista.textContent = C.mayorista.texto;
  out.mayorista.href = linkWhatsApp(C.mayorista.mensaje);
  document.querySelectorAll("[data-precio-colocacion]").forEach(function (el) {
    el.textContent = "(" + fmt.plata(C.colocacionM2) + " el m²)";
  });

  // Precarga desde la URL (?ancho=4&alto=2.5&modelo=ladrillo-vista)
  var q = new URLSearchParams(location.search);
  if (q.get("ancho")) f.ancho.value = q.get("ancho");
  if (q.get("alto")) f.alto.value = q.get("alto");
  if (q.get("modelo") && porId[q.get("modelo")]) {
    estado.modelo = q.get("modelo");
    $("#m-" + estado.modelo).checked = true;
  }

  document.querySelectorAll(".modo button").forEach(function (b) {
    b.addEventListener("click", function () {
      estado.modo = b.getAttribute("data-modo");
      document.querySelectorAll(".modo button").forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
      f.bloqueMedidas.classList.toggle("oculto", estado.modo !== "medidas");
      f.bloqueCantidad.classList.toggle("oculto", estado.modo !== "cantidad");
      actualizar();
    });
  });

  selector.addEventListener("change", function (e) {
    if (e.target.name === "modelo") {
      estado.modelo = e.target.value;
      actualizar();
      if (window.matchMedia("(max-width: 880px)").matches) $("#medir").scrollIntoView({ block: "start" });
    }
  });
  [f.ancho, f.alto, f.aberturas, f.cantidad].forEach(function (el) { el.addEventListener("input", actualizar); });
  window.addEventListener("resize", function () { dibujar(ultimo); });

  var ultimo = null;
  // Si no llega a la venta mínima, se sube a las placas que entran en el mínimo.
  function calcular() {
    var r = calcularBase();
    if (r.placas && conPrecio(r.m) && r.placas < placasMinimas(r.m)) {
      r.minimo = true;
      r.placas = placasMinimas(r.m);
      if (estado.modo === "cantidad") r.m2 = r.placas * areaPlaca(r.m);
    }
    return r;
  }
  function calcularBase() {
    var m = porId[estado.modelo];
    var ap = areaPlaca(m);
    if (estado.modo === "cantidad") {
      var n = Math.round(leerNumero(f.cantidad));
      if (!n) return { m: m, placas: 0 };
      var cols = Math.max(1, Math.round(Math.sqrt(n * 1.6)));
      var filas = Math.ceil(n / cols);
      return { m: m, placas: n, m2: n * ap, anchoM: cols * m.ancho / 100, altoM: filas * m.alto / 100 };
    }
    var a = leerNumero(f.ancho), h = leerNumero(f.alto);
    if (!a || !h) return { m: m, placas: 0 };
    var neto = Math.max(0, a * h - leerNumero(f.aberturas));
    var placas = Math.ceil((neto / ap) * (1 + C.desperdicio));
    return { m: m, placas: placas, m2: neto, anchoM: a, altoM: h };
  }

  function dibujar(r) {
    if (!r) return;
    var m = r.m;
    pared.style.backgroundImage = 'url("/img/texturas/' + m.id + '.webp")';
    if (!r.placas) { pared.style.width = "0"; pared.style.height = "0"; persona.style.display = "none"; out.cotaA.textContent = ""; out.cotaH.textContent = ""; return; }
    var cs = getComputedStyle(lienzo);
    var W = lienzo.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var H = lienzo.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var escala = Math.min(W / r.anchoM, H / Math.max(r.altoM, 1.75));
    pared.style.width = (r.anchoM * escala) + "px";
    pared.style.height = (r.altoM * escala) + "px";
    pared.style.setProperty("--pw", (m.ancho / 100 / r.anchoM * 100) + "%");
    pared.style.setProperty("--ph", (m.alto / 100 / r.altoM * 100) + "%");
    persona.style.display = "block";
    persona.style.height = (1.7 * escala) + "px";
    out.cotaA.textContent = fmt.num(r.anchoM, 2) + " m";
    out.cotaH.textContent = fmt.num(r.altoM, 2) + " m";
  }

  function actualizar() {
    var r = calcular();
    ultimo = r;
    var m = r.m;
    out.nombre.textContent = m.nombre;
    out.desc.textContent = m.descripcion + " Placa de " + medida(m) + ".";
    ficha.href = "/modelos/" + m.id + ".html";
    ficha.textContent = "Ver ficha de " + m.nombre;
    dibujar(r);
    out.agregado.textContent = "";
    if (!r.placas) {
      out.num.textContent = "—";
      out.det.textContent = estado.modo === "medidas" ? "Cargá el ancho y el alto de la pared." : "Cargá cuántas placas necesitás.";
      out.precio.textContent = "";
      out.precioDet.textContent = "";
      out.agregar.disabled = true;
      return;
    }
    out.agregar.disabled = false;
    out.num.textContent = fmt.num(r.placas) + (r.placas === 1 ? " placa" : " placas");
    out.det.textContent = estado.modo === "medidas"
      ? fmt.num(r.m2, 2) + " m² a cubrir + " + Math.round(C.desperdicio * 100) + "% por cortes."
      : "Cubren aproximadamente " + fmt.num(r.m2, 2) + " m².";
    if (conPrecio(m)) {
      var m2c = m2Placas(m, r.placas);
      out.precio.textContent = "Estimado: " + fmt.plata(costoPlacas(m, r.placas)) + " en placas";
      out.precioDet.textContent = (r.minimo
          ? "Venta mínima: " + fmt.num(C.minimoM2) + " m² (" + placasMinimas(m) + " placas). "
          : fmt.num(m2c, 2) + " m² de placa a " + precioTxt(m) + ". ") +
        "Colocación opcional: " + fmt.plata(r.m2 * C.colocacionM2) + ". Envío según la zona. Precio de referencia, sujeto a cambios.";
    } else {
      out.precio.textContent = "";
      out.precioDet.textContent = "";
    }
  }

  /* ---------------- 3. Pedido ---------------- */
  var pedido = [];
  try { pedido = JSON.parse(localStorage.getItem(CLAVE)) || []; } catch (e) { pedido = []; }
  pedido = pedido.filter(function (l) { return porId[l.id] && l.placas > 0; });
  pedido.forEach(function (l) { if (typeof l.m2 !== "number") l.m2 = m2Placas(porId[l.id], l.placas); });

  var lineas = $("#lineas"), barra = $("#barra-pedido"), form = $("#form-pedido");

  out.agregar.addEventListener("click", function () {
    var r = ultimo;
    if (!r || !r.placas) return;
    var existente = pedido.filter(function (l) { return l.id === r.m.id; })[0];
    if (existente) { existente.placas += r.placas; existente.m2 += r.m2; }
    else pedido.push({ id: r.m.id, placas: r.placas, m2: r.m2 });
    guardar();
    out.agregado.textContent = "Agregaste " + fmt.num(r.placas) + " placas " + r.m.nombre + " al pedido.";
  });

  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(pedido)); } catch (e) { /* modo privado */ }
    renderPedido();
  }

  function quiereColocacion() {
    var c = form.querySelector('[name=extras][value="colocación"]');
    return !!(c && c.checked);
  }
  function totales() {
    var t = { placas: 0, plata: 0, m2: 0, completo: true, colocacion: 0 };
    pedido.forEach(function (l) {
      var m = porId[l.id];
      t.placas += l.placas;
      t.m2 += l.m2;
      if (conPrecio(m)) t.plata += costoPlacas(m, l.placas); else t.completo = false;
    });
    if (quiereColocacion()) t.colocacion = t.m2 * C.colocacionM2;
    t.total = t.plata + t.colocacion;
    return t;
  }

  function renderPedido() {
    if (!pedido.length) {
      lineas.innerHTML = '<li class="lineas__vacio">Todavía no agregaste placas. Elegí un modelo, cargá las medidas y tocá "Agregar al pedido".</li>';
    } else {
      var t = totales();
      lineas.innerHTML = pedido.map(function (l, i) {
        var m = porId[l.id];
        return '<li class="linea">' +
          '<img src="' + img(m) + '" alt="" width="56" height="56">' +
          "<div><b>" + m.nombre + "</b><small>" + medida(m) + (conPrecio(m) ? " | " + precioTxt(m) + " | ≈ " + fmt.plata(costoPlacas(m, l.placas)) : "") + "</small></div>" +
          '<label class="sr-only" for="q-' + i + '">Cantidad de placas ' + m.nombre + "</label>" +
          '<input type="number" min="1" step="1" inputmode="numeric" id="q-' + i + '" data-i="' + i + '" value="' + l.placas + '">' +
          '<button type="button" class="quitar" data-quitar="' + i + '" aria-label="Quitar ' + m.nombre + ' del pedido">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>' +
          "</li>";
      }).join("") +
        (t.completo
          ? '<li class="lineas__sub"><span>Placas (' + fmt.num(t.placas) + ")</span><span>" + fmt.plata(t.plata) + "</span></li>" +
            (t.colocacion ? '<li class="lineas__sub"><span>Colocación (' + fmt.num(t.m2, 2) + " m²)</span><span>" + fmt.plata(t.colocacion) + "</span></li>" : "") +
            '<li class="lineas__sub"><span>Envío</span><span>Según la zona</span></li>' +
            '<li class="lineas__total"><span>Total estimado</span><span>' + fmt.plata(t.total) + "</span></li>" +
            '<li class="lineas__nota">Precio de referencia, sujeto a cambios. Mismo precio en efectivo y transferencia.</li>'
          : '<li class="lineas__total"><span>Total</span><span>' + fmt.num(t.placas) + " placas</span></li>");
    }
    var tt = totales();
    $("#btn-wa").disabled = !pedido.length;
    $("#btn-form").disabled = !pedido.length;
    $("#detalle").value = textoPedido(false);
    barra.querySelector("[data-barra]").textContent = fmt.num(tt.placas) + " placas en tu pedido";
    var mostrar = pedido.length > 0;
    barra.classList.toggle("visible", mostrar);
    document.body.classList.toggle("con-barra", mostrar && window.matchMedia("(max-width: 880px)").matches);
  }

  lineas.addEventListener("change", function (e) {
    var i = e.target.getAttribute("data-i");
    if (i === null) return;
    var v = Math.round(leerNumero(e.target));
    // Si cambia la cantidad a mano, los m² a colocar cambian en la misma proporción.
    if (v > 0) { pedido[i].m2 = pedido[i].m2 * v / pedido[i].placas; pedido[i].placas = v; } else pedido.splice(i, 1);
    guardar();
  });
  lineas.addEventListener("click", function (e) {
    var b = e.target.closest("[data-quitar]");
    if (!b) return;
    pedido.splice(+b.getAttribute("data-quitar"), 1);
    guardar();
  });

  /* ---------------- Envío ---------------- */
  function extrasElegidos() {
    return Array.prototype.slice.call(form.querySelectorAll("[name=extras]:checked")).map(function (c) { return c.value; });
  }
  function textoPedido(conSaludo) {
    var t = totales();
    var r = [];
    if (conSaludo) r.push("¡Hola Placas Rizo! Quiero cotizar este pedido:", "");
    pedido.forEach(function (l) {
      var m = porId[l.id];
      r.push("• " + m.nombre + ": " + fmt.num(l.placas) + " placas (" + medida(m) + ")" +
        (conPrecio(m) ? " ≈ " + fmt.plata(costoPlacas(m, l.placas)) : ""));
    });
    if (t.completo) {
      r.push("Placas: " + fmt.num(t.placas) + " ≈ " + fmt.plata(t.plata));
      if (t.colocacion) r.push("Colocación (" + fmt.num(t.m2, 2) + " m²) ≈ " + fmt.plata(t.colocacion));
      r.push("Total estimado: " + fmt.plata(t.total) + " (sin envío)");
    } else {
      r.push("Total: " + fmt.num(t.placas) + " placas");
    }
    var ex = extrasElegidos();
    if (ex.length) r.push("", "También necesito: " + ex.join(", ") + ".");
    var nombre = form.nombre.value.trim(), loc = form.localidad.value.trim();
    if (nombre || loc) r.push("");
    if (nombre) r.push("Nombre: " + nombre);
    if (loc) r.push("Localidad: " + loc);
    return r.join("\n");
  }

  form.addEventListener("input", function (e) {
    if (e.target.name === "extras") renderPedido();
    else $("#detalle").value = textoPedido(false);
  });

  $("#btn-wa").addEventListener("click", function () {
    if (!pedido.length) return;
    window.open(linkWhatsApp(textoPedido(true)), "_blank", "noopener");
  });

  var msg = $("#form-msg");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!pedido.length) return;
    if (!form.nombre.value.trim() || !form.telefono.value.trim()) {
      msg.className = "aviso aviso--error";
      msg.textContent = "Para que te llamemos necesitamos tu nombre y un teléfono.";
      (form.nombre.value.trim() ? form.telefono : form.nombre).focus();
      return;
    }
    $("#detalle").value = textoPedido(false);
    var datos = new URLSearchParams(new FormData(form)).toString();
    $("#btn-form").disabled = true;
    fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: datos })
      .then(function (res) {
        if (!res.ok) throw new Error(res.status);
        msg.className = "aviso";
        msg.textContent = "Pedido enviado. Te contactamos en el día hábil para pasarte el presupuesto.";
        pedido = []; guardar(); form.reset();
      })
      .catch(function () {
        msg.className = "aviso aviso--error";
        msg.textContent = "No se pudo enviar el formulario. Probá con el botón de WhatsApp o llamanos al " + C.telefonoVisible + ".";
      })
      .then(function () { $("#btn-form").disabled = !pedido.length; });
  });

  actualizar();
  renderPedido();
})();
