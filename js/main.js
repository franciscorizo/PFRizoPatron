(function () {
  "use strict";
  var C = window.PLACAS_RIZO;

  // Menú en celular
  var btn = document.querySelector(".menu-btn");
  var nav = document.getElementById("nav");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var abierto = nav.classList.toggle("abierto");
      btn.setAttribute("aria-expanded", abierto ? "true" : "false");
    });
  }

  // Links de WhatsApp: <a data-wa="mensaje">
  window.linkWhatsApp = function (texto) {
    return "https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent(texto);
  };
  document.querySelectorAll("[data-wa]").forEach(function (a) {
    a.href = window.linkWhatsApp(a.getAttribute("data-wa") || "¡Hola Placas Rizo! Quiero consultar por placas antihumedad.");
    a.target = "_blank";
    a.rel = "noopener";
  });

  // Precio en las tarjetas de modelos: <span data-precio="id-del-modelo">
  document.querySelectorAll("[data-precio]").forEach(function (el) {
    var id = el.getAttribute("data-precio");
    var m = (C.modelos || []).filter(function (x) { return x.id === id; })[0];
    if (m && m.precioM2) el.innerHTML = "$" + m.precioM2.toLocaleString("es-AR") + " <small>el m²</small>";
  });

  document.querySelectorAll("[data-anio]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Formato de números argentinos
  window.fmt = {
    num: function (n, dec) { return n.toLocaleString("es-AR", { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }); },
    plata: function (n) { return "$" + n.toLocaleString("es-AR", { maximumFractionDigits: 0 }); }
  };
  window.leerNumero = function (input) {
    var v = parseFloat(String(input.value).replace(",", "."));
    return isFinite(v) && v > 0 ? v : 0;
  };

  // Calculadora rápida (portada)
  var rapida = document.getElementById("calc-rapida");
  if (rapida) {
    var ancho = rapida.querySelector("[name=ancho]");
    var alto = rapida.querySelector("[name=alto]");
    var salida = rapida.querySelector("[data-salida]");
    var link = rapida.querySelector("[data-link]");
    var selModelo = rapida.querySelector("[name=modelo]");
    selModelo.innerHTML = C.modelos.map(function (m) {
      return "<option value=\"" + m.id + "\">" + m.nombre + "</option>";
    }).join("");
    selModelo.value = "ladrillo-vista";
    var calcular = function () {
      var m = C.modelos.filter(function (x) { return x.id === selModelo.value; })[0] || C.modelos[0];
      var areaPlaca = (m.ancho / 100) * (m.alto / 100);
      var a = window.leerNumero(ancho), h = window.leerNumero(alto);
      if (!a || !h) { salida.textContent = "Cargá ancho y alto"; link.href = "/productos.html?modelo=" + m.id + "#medir"; return; }
      var placas = Math.ceil((a * h / areaPlaca) * (1 + C.desperdicio));
      salida.textContent = "≈ " + window.fmt.num(placas) + " placas";
      link.href = "/productos.html?ancho=" + a + "&alto=" + h + "&modelo=" + m.id + "#medir";
    };
    selModelo.addEventListener("change", calcular);
    ancho.addEventListener("input", calcular);
    alto.addEventListener("input", calcular);
    calcular();
  }
})();
