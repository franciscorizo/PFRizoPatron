/*
  CATÁLOGO DE PLACAS RIZO
  ------------------------------------------------------------
  Este es el único archivo que hay que tocar para cambiar
  modelos, medidas o precios. Todo el sitio lee de acá.

  - ancho / alto: medida de UNA placa en centímetros.
  - precio: precio por placa en pesos, sin puntos (ej: 4500).
            Si ponés null, el sitio muestra "Consultar precio"
            y el cotizador calcula solo la cantidad de placas.
  - destacado: true = aparece en la portada.
*/
window.PLACAS_RIZO = {
  whatsapp: "5491166762015",          // con 549 + característica, sin 0 ni 15
  telefonoVisible: "11 6676-2015",
  desperdicio: 0.10,                  // 10% extra por cortes
  // Cotizaciones mayoristas: a partir de esta cantidad de placas
  // se muestra un aviso de precio por cantidad.
  mayorista: { desde: 100, texto: "Comprando 100 placas o más tenés precio por cantidad. Lo vemos al cotizar." },

  modelos: [
    // Medidas confirmadas por el dueño (09/12/2026), salvo Marbella (provisoria).
    // ancho = lado horizontal colocada; en pantalla se muestra "lado corto × lado largo".
    { id: "laja-serrana",   nombre: "Laja Serrana",   ancho: 60, alto: 30, precio: null, destacado: true,
      descripcion: "Lajas apiladas de distinto espesor. Relieve marcado, ideal para frentes y paredes de acento." },
    { id: "ladrillo",       nombre: "Ladrillo Vista", ancho: 49, alto: 45, precio: null, destacado: true,
      descripcion: "Ladrillo visto de junta fina. El más pedido para livings, galerías y frentes." },
    { id: "mar-del-plata",  nombre: "Mar del Plata",  ancho: 52, alto: 25, precio: null, destacado: true,
      descripcion: "Piedra partida estilo chalet marplatense, en bloques grandes." },
    { id: "punta-diamante", nombre: "Punta Diamante", ancho: 50, alto: 50, precio: null, destacado: true,
      descripcion: "Facetas geométricas que juegan con la luz. Diseño 3D moderno." },
    { id: "ondas",          nombre: "Ondas",          ancho: 47.5, alto: 28, precio: null, destacado: true,
      descripcion: "Ondas amplias y profundas, de relieve marcado." },
    { id: "marmol",         nombre: "Mármol",         ancho: 52, alto: 25, precio: null, destacado: true,
      descripcion: "Bloques rectangulares con veta de piedra natural." },
    { id: "alicante",       nombre: "Alicante",       ancho: 60, alto: 60, precio: null,
      descripcion: "Rombos en bajorrelieve, prolijo y sobrio." },
    { id: "adoquin",        nombre: "Adoquín",        ancho: 40, alto: 40, precio: null,
      descripcion: "Adoquines rústicos en cuadrícula." },
    { id: "marbella",       nombre: "Marbella",       ancho: 50, alto: 50, precio: null,  // medida PROVISORIA
      descripcion: "Piedras irregulares combinadas con superficies lisas." },
    { id: "travertino",     nombre: "Travertino",     ancho: 52, alto: 25, precio: null,
      descripcion: "Textura suave, casi lisa. Para quien busca disimular sin recargar." },
    { id: "duna",           nombre: "Duna",           ancho: 40, alto: 40, precio: null,
      descripcion: "Ondas suaves y finas, efecto arena." },
    { id: "flor",           nombre: "Flor",           ancho: 40, alto: 40, precio: null,
      descripcion: "Motivo floral en relieve. Muy usado en techos." },
    { id: "sol",            nombre: "Sol",            ancho: 52, alto: 25, precio: null,
      descripcion: "Trazo radial fino que parte del centro de la placa." }
  ],

  // Extras que el cliente puede sumar al pedido (sin precio fijo: se cotizan).
  extras: [
    { id: "materiales", nombre: "Materiales de colocación (pegamento y sellajuntas)" },
    { id: "colocacion", nombre: "Colocación por nuestro equipo" },
    { id: "envio",      nombre: "Envío a domicilio" }
  ]
};
