/*
  CATÁLOGO DE PLACAS RIZO
  ------------------------------------------------------------
  Este es el único archivo que hay que tocar para cambiar
  modelos, medidas o precios. Todo el sitio lee de acá.

  - ancho / alto: medida de UNA placa en centímetros.
  - precioM2: precio por METRO CUADRADO de placa en pesos, sin puntos
              (ej: 13000), sin colocación. Si ponés null, el sitio muestra
              "Consultar precio" y el cotizador calcula solo las placas.
  - destacado: true = aparece en la portada.
*/
window.PLACAS_RIZO = {
  whatsapp: "5491166762015",          // con 549 + característica, sin 0 ni 15
  telefonoVisible: "11 6676-2015",
  desperdicio: 0.10,                  // 10% extra por cortes
  colocacionM2: 10000,                // colocación por nuestro equipo, por m²
  minimoM2: 1,                        // venta mínima por modelo, en m²
  // Mayorista: sin precio fijo, solo un botón para consultar por WhatsApp.
  mayorista: { texto: "¿Comprás para obra, corralón o reventa? Consultá precio mayorista", mensaje: "¡Hola Placas Rizo! Quiero consultar precio mayorista de placas antihumedad." },

  modelos: [
    // Medidas confirmadas por el dueño (09/12/2026), Marbella confirmada el mismo día (27 × 57).
    // Precios por m² confirmados el 09/12/2026 (sin colocación; lista = efectivo = transferencia).
    // ancho = lado horizontal colocada; en pantalla se muestra "lado corto × lado largo".
    { id: "laja-serrana",   nombre: "Laja Serrana",   ancho: 60, alto: 30, precioM2: 25000, destacado: true,
      descripcion: "Lajas apiladas de distinto espesor. Relieve marcado, ideal para frentes y paredes de acento.",
      usos: ["Frentes y medianeras", "Paredes de acento en el living", "Quinchos y parrillas", "Con luz lateral el relieve marca sombras profundas"] },
    { id: "ladrillo-vista", nombre: "Ladrillo Vista", ancho: 49, alto: 45, precioM2: 20000, destacado: true,
      descripcion: "Ladrillo visto de junta fina, con la textura del ladrillo a la vista.",
      usos: ["Livings y comedores", "Galerías y frentes", "Estilo industrial o de campo", "Se puede pintar del color que quieras: blanco, gris o terracota"] },
    { id: "mar-del-plata",  nombre: "Mar del Plata",  ancho: 52, alto: 25, precioM2: 13000, destacado: true,
      descripcion: "Piedra partida estilo chalet marplatense, en bloques grandes.",
      usos: ["Frentes estilo chalet", "Quinchos y galerías", "Zócalos y bases de pared con humedad", "Bloques grandes que cubren rápido"] },
    { id: "punta-diamante", nombre: "Punta Diamante", ancho: 50, alto: 50, precioM2: 20000, destacado: true,
      descripcion: "Facetas geométricas que juegan con la luz. Diseño 3D moderno.",
      usos: ["Respaldos de cama", "Paredes de TV y livings", "Locales comerciales", "Diseño 3D que cambia con la luz del día"] },
    { id: "ondas",          nombre: "Ondas",          ancho: 47.5, alto: 28, precioM2: 13000, destacado: true,
      descripcion: "Ondas amplias y profundas, de relieve marcado.",
      usos: ["Paredes de TV y livings", "Recepciones y consultorios", "Pasillos amplios", "Relieve profundo que se nota de lejos"] },
    { id: "marmol",         nombre: "Mármol",         ancho: 52, alto: 25, precioM2: 13000, destacado: true,
      descripcion: "Bloques rectangulares con veta de piedra natural.",
      usos: ["Frentes y pasillos", "Livings de estilo sobrio", "Paredes con humedad de cimientos", "Bloques largos que alargan visualmente la pared"] },
    { id: "alicante",       nombre: "Alicante",       ancho: 60, alto: 60, precioM2: 25000,
      descripcion: "Rombos en bajorrelieve, prolijo y sobrio.",
      usos: ["Dormitorios y livings", "Oficinas", "Paredes grandes: es la placa más grande del catálogo", "Diseño prolijo que no recarga"] },
    { id: "adoquin",        nombre: "Adoquín",        ancho: 40, alto: 40, precioM2: 13000,
      descripcion: "Adoquines rústicos en cuadrícula.",
      usos: ["Medianeras y patios cubiertos", "Galerías", "Paredes de quincho", "Aspecto rústico de piedra en cuadrícula"] },
    { id: "marbella",       nombre: "Marbella",       ancho: 57, alto: 27, precioM2: 15000,
      descripcion: "Piedras irregulares combinadas con superficies lisas.",
      usos: ["Frentes", "Paredes de acento rústico", "Quinchos", "Combina relieve de piedra con partes lisas"] },
    { id: "travertino",     nombre: "Travertino",     ancho: 52, alto: 25, precioM2: 13000,
      descripcion: "Textura suave, casi lisa. Para quien busca disimular sin recargar.",
      usos: ["Dormitorios y pasillos", "Paredes con humedad donde no se quiere relieve marcado", "Ambientes chicos", "Textura suave, casi lisa"] },
    { id: "duna",           nombre: "Duna",           ancho: 40, alto: 40, precioM2: 13000,
      descripcion: "Ondas suaves y finas, efecto arena.",
      usos: ["Dormitorios y respaldos", "Livings", "Ambientes luminosos", "Ondas finas y suaves"] },
    { id: "flor",           nombre: "Flor",           ancho: 40, alto: 40, precioM2: 13000,
      descripcion: "Motivo floral en relieve. Muy usado en techos.",
      usos: ["Techos", "Paredes de estilo clásico", "Dormitorios", "Motivo floral en relieve"] },
    { id: "sol",            nombre: "Sol",            ancho: 52, alto: 25, precioM2: 13000,
      descripcion: "Trazo radial fino que parte del centro de la placa.",
      usos: ["Techos", "Paredes donde se busca textura fina", "Pasillos", "Trazo radial que parte del centro de cada placa"] },
    // Bariloche y Círculo: medidas confirmadas el 09/12/2026. Descripciones a partir de la foto.
    { id: "bariloche",      nombre: "Bariloche",      ancho: 50, alto: 30, precioM2: 13000,
      descripcion: "Lajas de piedra apiladas en hileras irregulares, estilo cabaña de montaña.",
      usos: ["Frentes y galerías", "Quinchos y parrillas", "Paredes de acento en el living", "Lajas finas con sombras marcadas entre hileras"] },
    { id: "circulo",        nombre: "Círculo",        ancho: 40, alto: 40, precioM2: 13000,
      descripcion: "Círculos de distintos tamaños en bajorrelieve sobre fondo liso. Diseño moderno y suave.",
      usos: ["Dormitorios y respaldos", "Livings y paredes de TV", "Locales y consultorios", "Diseño moderno que no recarga"] }
  ],

  // Extras que el cliente puede sumar al pedido (sin precio fijo: se cotizan).
  extras: [
    { id: "materiales", nombre: "Materiales de colocación (pegamento y sellajuntas)" },
    { id: "colocacion", nombre: "Colocación por nuestro equipo" },
    { id: "envio",      nombre: "Envío a domicilio" }
  ]
};
