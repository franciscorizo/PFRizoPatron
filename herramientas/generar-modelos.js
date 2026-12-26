// Genera modelos/<id>.html (una página por modelo) a partir de js/catalogo.js
// y del encabezado/pie de contacto.html. Solo Node, sin dependencias.
// Uso, desde la raíz del sitio: node herramientas/generar-modelos.js
// Correrlo cada vez que cambie un modelo en catalogo.js o el header/footer de contacto.html.
const fs = require("fs"), path = require("path"), vm = require("vm");
const raiz = process.argv[2] || path.join(__dirname, "..");
const R = (f) => path.join(raiz, f);
const SITIO = "https://placasrizo.netlify.app";

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(R("js/catalogo.js"), "utf8"), ctx);
const C = ctx.window.PLACAS_RIZO;

const base = fs.readFileSync(R("contacto.html"), "utf8");
const head = base.slice(0, base.indexOf("</head>"));
const header = base.slice(base.indexOf("<body>"), base.indexOf("<main"))
  .replace(' aria-current="page"', "")
  .replace('<a href="/productos.html">', '<a href="/productos.html" aria-current="page">');
const footer = base.slice(base.indexOf("</main>") + 7, base.indexOf('<script src="/js/catalogo.js">'));

const num = (n, d) => n.toLocaleString("es-AR", { minimumFractionDigits: d, maximumFractionDigits: d });
const cm = (v) => num(v, v % 1 ? 1 : 0);
const medida = (m) => cm(Math.min(m.ancho, m.alto)) + " × " + cm(Math.max(m.ancho, m.alto)) + " cm";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const WA = C.whatsapp;

fs.mkdirSync(R("modelos"), { recursive: true });

C.modelos.forEach((m, i) => {
  const url = `${SITIO}/modelos/${m.id}.html`;
  const area = (m.ancho / 100) * (m.alto / 100);
  const porM2 = 1 / area;
  const ejemplo = Math.ceil((10.4 / area) * (1 + C.desperdicio));
  const muestra = Math.ceil(6 / area); // pared de 3 × 2 m, sin desperdicio
  const plata = (n) => "$" + Math.round(n).toLocaleString("es-AR");
  const hayPrecio = typeof m.precioM2 === "number";
  const precio = hayPrecio ? plata(m.precioM2) + " el m²" : "Consultar";
  const precioCorto = (o) => typeof o.precioM2 === "number" ? plata(o.precioM2) + " <small>el m²</small>" : "Consultar";
  const costoEjemplo = hayPrecio ? Math.max(ejemplo * area, C.minimoM2) * m.precioM2 : 0;
  const titulo = `Placa antihumedad ${m.nombre} ${medida(m)} | Placas Rizo`;
  const desc = `Revestimiento de yeso ${m.nombre} (${medida(m)}) para paredes con humedad: ${num(porM2, 1)} placas por m²${hayPrecio ? ", " + plata(m.precioM2) + " el m²" : ""}. Fábrica en Berazategui.`;
  const otros = [1, 2, 3, 4, 5, 6].map((k) => C.modelos[(i + k) % C.modelos.length]);

  const producto = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `Placa antihumedad ${m.nombre}`,
    description: m.descripcion,
    image: [`${SITIO}/img/og/${m.id}.jpg`],
    brand: { "@type": "Brand", name: "Placas Rizo" },
    category: "Revestimiento antihumedad de yeso",
    material: "Yeso cerámico y cemento blanco",
    width: { "@type": "QuantitativeValue", value: m.ancho, unitCode: "CMT" },
    height: { "@type": "QuantitativeValue", value: m.alto, unitCode: "CMT" },
    url
  };
  if (hayPrecio) {
    const m2 = { "@type": "QuantitativeValue", value: 1, unitCode: "MTK" };
    producto.offers = {
      "@type": "Offer", price: m.precioM2, priceCurrency: "ARS", availability: "https://schema.org/InStock", url,
      priceSpecification: { "@type": "UnitPriceSpecification", price: m.precioM2, priceCurrency: "ARS", unitCode: "MTK", referenceQuantity: m2 },
      eligibleQuantity: { "@type": "QuantitativeValue", minValue: C.minimoM2, unitCode: "MTK" },
      seller: { "@type": "Organization", name: "Placas Rizo" }
    };
  }
  const migas = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITIO}/` },
      { "@type": "ListItem", position: 2, name: "Modelos y precios", item: `${SITIO}/productos.html` },
      { "@type": "ListItem", position: 3, name: m.nombre, item: url }
    ]
  };

  let h = head
    .replace(/<title>.*?<\/title>/, () => `<title>${esc(titulo)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + `${esc(desc)}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, (_, a) => a + `${esc(titulo)}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, (_, a) => a + `${esc(desc)}`)
    .replace(/(<meta property="og:url" content=")[^"]*/, (_, a) => a + `${url}`)
    .replace(/(<meta property="og:image" content=")[^"]*/, (_, a) => a + `${SITIO}/img/og/${m.id}.jpg`)
    .replace(/(<link rel="canonical" href=")[^"]*/, (_, a) => a + `${url}`)
    .replace(/(<meta property="og:type" content=")[^"]*/, (_, a) => a + "product");
  h = h.trimEnd() + `\n\n  <script type="application/ld+json">\n  ${JSON.stringify(producto)}\n  </script>\n  <script type="application/ld+json">\n  ${JSON.stringify(migas)}\n  </script>\n`;

  const main = `<main id="contenido">
  <nav class="migas contenedor" aria-label="Estás en">
    <ol>
      <li><a href="/">Inicio</a></li>
      <li><a href="/productos.html">Modelos y precios</a></li>
      <li aria-current="page">${m.nombre}</li>
    </ol>
  </nav>

  <section class="contenedor ficha">
    <div class="ficha__foto">
      <img src="/img/productos/${m.id}.webp" width="600" height="600" alt="Placa antihumedad de yeso modelo ${m.nombre}, vista de frente" fetchpriority="high">
    </div>
    <div>
      <h1>Placa antihumedad ${m.nombre}</h1>
      <p class="bajada">${m.descripcion}</p>
      <dl class="ficha__datos">
        <div><dt>Medida</dt><dd>${medida(m)}</dd></div>
        <div><dt>Superficie por placa</dt><dd>${num(area, Math.round(area * 10000) % 100 ? 3 : 2)} m²</dd></div>
        <div><dt>Placas por m²</dt><dd>${num(porM2, 1)}</dd></div>
        <div><dt>Material</dt><dd>Yeso cerámico y cemento blanco</dd></div>
        <div><dt>Terminación</dt><dd>Se puede pintar. En exterior, con pintura satinada para exterior</dd></div>
        <div><dt>Precio</dt><dd>${precio}</dd></div>
${hayPrecio ? `        <div><dt>Colocación</dt><dd>${plata(C.colocacionM2)} el m² (opcional)</dd></div>
` : ""}
      </dl>
${hayPrecio ? `      <p class="chico" style="margin-top:.75rem">Precio por m² de placa, sin colocación. Venta mínima: ${num(C.minimoM2, 0)} m². Mismo precio en efectivo y transferencia. Trabajamos en AMBA y enviamos a todo el país, con costo según la zona. Precio de referencia, sujeto a cambios.</p>
` : ""}      <div class="fila-acciones" style="margin-top:1.5rem">
        <a class="btn btn--primario" href="/productos.html?modelo=${m.id}#medir">Calcular cuántas necesito</a>
        <a class="btn btn--borde" data-wa="¡Hola Placas Rizo! Quiero consultar por la placa ${m.nombre}." href="https://wa.me/${WA}">Consultar por WhatsApp</a>
      </div>
    </div>
  </section>

  <section class="seccion seccion--blanca">
    <div class="contenedor ficha__usos">
      <div>
        <h2>Así se ve en una pared</h2>
        <div class="pared muestra" style="--pw: ${(m.ancho / 300 * 100).toFixed(3)}%; --ph: ${(m.alto / 200 * 100).toFixed(3)}%; background-image: url('/img/texturas/${m.id}.webp')" role="img" aria-label="Simulación de una pared de 3 por 2 metros revestida con placas ${m.nombre}"></div>
        <p class="chico" style="margin-top:.75rem">Simulación de una pared de 3 × 2 m: entran unas ${muestra} placas.</p>
      </div>
      <div>
        <h2>Dónde y cómo usarla</h2>
        <ul class="lista-usos">
${m.usos.map((u) => `          <li>${u}</li>`).join("\n")}
        </ul>
        <p>Como todas nuestras placas, la placa ${m.nombre} se puede pintar 24 horas después de colocada y va en interior, exterior o techo, siempre que no esté en contacto directo con agua. En exterior hay que pintarla con pintura satinada para exterior.${m.usos.indexOf("Techos") >= 0 ? " En techos lleva estructura tipo durlock: esa colocación no la hacemos, solo vendemos la placa." : ""}</p>
        <a href="/placas-antihumedad.html">Cómo funcionan y cómo se colocan</a>
      </div>
    </div>
  </section>

  <section class="seccion">
    <div class="contenedor">
      <h2>¿Cuántas placas ${m.nombre} necesito?</h2>
      <p>Cada placa cubre ${num(area, Math.round(area * 10000) % 100 ? 3 : 2)} m², o sea que entran ${num(porM2, 1)} placas por metro cuadrado. Para una pared de 4 m de ancho por 2,60 m de alto (10,4 m²) necesitás ${ejemplo} placas, contando un 10% extra por cortes.${hayPrecio ? ` Eso son unos ${plata(Math.round(costoEjemplo / 1000) * 1000)} en placas, más ${plata(10.4 * C.colocacionM2)} si querés que las coloquemos nosotros (envío aparte).` : ""}</p>
      <p><a class="btn btn--primario" href="/productos.html?modelo=${m.id}#medir">Calcular mi pared</a></p>
    </div>
  </section>

  <section class="seccion seccion--blanca">
    <div class="contenedor">
      <div class="seccion__cabeza"><h2>Otros modelos de revestimiento</h2></div>
      <div class="modelos">
${otros.map((o) => `        <a class="modelo" href="/modelos/${o.id}.html">
          <div class="modelo__img"><img src="/img/productos/${o.id}.webp" width="600" height="600" alt="Placa antihumedad modelo ${o.nombre}" loading="lazy"></div>
          <div class="modelo__cuerpo"><h3>${o.nombre}</h3><p>${medida(o)}</p><span class="modelo__pie"><span class="modelo__precio">${precioCorto(o)}</span><span class="modelo__ver">Ver modelo →</span></span></div>
        </a>`).join("\n")}
      </div>
      <div class="fila-acciones"><a class="btn btn--borde" href="/productos.html">Ver los ${C.modelos.length} modelos</a></div>
    </div>
  </section>

  <section class="seccion cta">
    <div class="contenedor">
      <h2>¿Te gusta la placa ${m.nombre}? Pedí tu presupuesto</h2>
      <div class="fila-acciones" style="margin-top:0">
        <a class="btn btn--blanco" href="/productos.html?modelo=${m.id}#medir">Cotizar ahora</a>
        <a class="btn btn--borde" data-wa="¡Hola Placas Rizo! Quiero un presupuesto de placas ${m.nombre}." href="https://wa.me/${WA}">Consultar por WhatsApp</a>
      </div>
    </div>
  </section>
</main>`;

  const out = h.trimEnd() + "\n</head>\n" + header + main + "\n" + footer.trimEnd() +
    '\n\n  <script src="/js/catalogo.js"></script>\n  <script src="/js/main.js"></script>\n</body>\n</html>\n';
  fs.writeFileSync(R(`modelos/${m.id}.html`), out);
  console.log("ok", m.id, "| ejemplo 10,4 m²:", ejemplo, "| por m²:", num(porM2, 1));
});
