# Placas Rizo

Sitio web de Placas Rizo, fábrica de placas antihumedad de yeso en Berazategui (calle 137 n.º 1053, entre 10 y 11).
Es un sitio estático (HTML + CSS + JS vanilla) que muestra el catálogo, cotiza paredes y
manda los pedidos por WhatsApp. El público es local (Argentina): todos los textos van en
español rioplatense ("calculá", "pedí", "tenés").

## Comandos

No hay build, ni dependencias, ni tests, ni linter. `netlify.toml` publica la raíz tal cual.

- Correr local: `npx serve .` o `python -m http.server 8000` desde la raíz.
  No abrir los HTML con doble clic (`file://`): las rutas son absolutas (`/css/...`, `/js/...`) y se rompen.
- Deploy: push a `main` en GitHub (franciscorizo/PFRizoPatron) → Netlify publica solo en
  https://placasrizo.netlify.app. **Un push a main publica en vivo: confirmar antes.**
  Para cambios grandes, usar una rama y el deploy preview de Netlify.
- Probar a mano: menú en celular, calculadora rápida de la portada, cotizador de
  `productos.html` (incluido `?ancho=4&alto=2.5&modelo=ladrillo-vista`) y el formulario de contacto.

## Arquitectura

- `js/catalogo.js`: **fuente única de datos**: modelos, medidas, precios, número de WhatsApp,
  % de desperdicio, umbral mayorista y, por modelo, `descripcion` y `usos`. Define `window.PLACAS_RIZO`.
  El cotizador y la calculadora lo leen en vivo, **pero las fichas de `modelos/` son HTML estático**
  (por SEO): si cambia un modelo (nombre, medida, precio, textos) hay que regenerar las fichas con `node herramientas/generar-modelos.js`.
- `modelos/<id>.html`: una ficha por modelo (15), generada desde `catalogo.js` con el header/footer
  de `contacto.html`. Llevan JSON-LD `Product` (con `offers` solo si hay precio) y `BreadcrumbList`,
  y usan `img/og/<id>.jpg` (600×600) como imagen para compartir.
- `js/main.js`: se carga en todas las páginas. Menú móvil, links `data-wa`, año en
  `data-anio`, calculadora rápida de la portada. Expone globales `linkWhatsApp`, `fmt`, `leerNumero`.
- `js/cotizador.js`: solo en `productos.html`. Cotizador **paso a paso** (1 Modelo y medidas → 2 Extras →
  3 Enviar). No viene ninguna placa elegida: al tocar una se abre el panel de medidas (`#medir`, con el dibujo
  de la pared). En el celular, al elegir una placa se ocultan las demás: queda la elegida (en horizontal), un botón "Cambiar de placa" que vuelve a mostrarlas y el panel debajo; en
  pantallas de 900 px o más va en la columna derecha fija, con el total y "Siguiente" fijos al pie.
  Cada pared es una línea del pedido; al salir del paso 1 se guarda o se actualiza. En el paso 1, "+ Sumar otra pared"
  (al pie del panel) la guarda y abre otra con la misma placa, y arriba de las placas se listan las paredes ya cargadas. Cada paso
  hace `history.pushState` (`#paso-N`), así la flecha atrás del navegador vuelve un paso. Pedido, paso y
  extras se guardan en `localStorage` (clave `placasrizo-pedido-v5`).
  **La cantidad de placas no se le muestra al cliente** (pedido del dueño: si después hacen falta más, genera
  problemas): en pantalla solo medidas y precios; la cantidad va solo en el mensaje de WhatsApp.
  El público es mayormente de 40 años para arriba: letra de 18 px, campos y botones de 56 px, textos simples.
  Su CSS es **mobile first** (base = celular, `min-width` para pantallas grandes); el resto del sitio todavía usa `max-width`.
- `css/styles.css`: una sola hoja; variables de diseño en `:root`. Paleta de marca: `--marron` (#2B180C)
  y `--salvia` (#95BFA4) del sitio original, más `--cobre` (#BD7A50) de los logos. El dueño rechazó la
  paleta blanco/verde: no volver a ella. Texto blanco nunca sobre salvia ni cobre (no se lee).
- Logo: SVG de tres cuadrados en cobre con un cuadradito blanco, más "PLACAS RIZO" en Montserrat 600
  espaciada. Está copiado en el header y el footer de cada página, y también en `favicon.svg`.
- `img/`: todo en `.webp`. Fotos en dos anchos (`-800`/`-1600`) para `srcset`.
  `img/productos/<id>.webp` debe coincidir con el `id` del modelo en `catalogo.js`.
  `img/texturas/<id>.webp` es la misma foto recortada a la proporción `ancho:alto` de la placa
  (480 px de ancho); la usa el dibujo de la pared del cotizador. **Si cambia la medida de un
  modelo, hay que regenerar su textura** o el dibujo deforma la foto.
- `nosotros.html`: quiénes somos, qué hacemos y fotos de trabajos (`img/obras/<nombre>-600|1200.webp`). Las fotos
  originales que pasa el dueño quedan en `img/Trabajos/` (sin publicar en el repo).
- `consejos.html` + `consejos/<slug>.html`: artículos para SEO (JSON-LD `Article` + `BreadcrumbList`). Al sumar uno,
  agregarlo al índice de `consejos.html` y a `sitemap.xml`. Los textos los tiene que revisar el dueño.
- `contacto.html`: solo contacto (la parte de "nosotros" pasó a `nosotros.html`). Formulario de Netlify Forms (`data-netlify="true"`, honeypot `bot-field`)
  que redirige a `gracias.html`. Solo funciona en Netlify, no en local.
- `netlify.toml`: redirecciones 301 desde las URLs del sitio viejo (`/pages/*.html`) y headers de caché.

## Convenciones

- JS en ES5: IIFE con `"use strict"`, `var`, funciones clásicas. Sin módulos, sin frameworks, sin bundler.
- Nombres de variables, clases CSS e ids en español (`abierto`, `oculto`, `calc-rapida`).
- Orden de scripts al final del `<body>`: `catalogo.js` → `main.js` → `cotizador.js`. Los últimos dependen de los primeros.
- Comportamiento enganchado con atributos `data-*` (`data-wa`, `data-anio`, `data-salida`).
- Números y precios con `fmt.num` / `fmt.plata` (formato `es-AR`), nunca a mano.
- Accesibilidad: mantener `aria-expanded`/`aria-pressed`, link "saltar al contenido",
  `alt` descriptivos y `prefers-reduced-motion`.
- Cada página lleva su propio `<head>` con title, description, canonical y Open Graph.

## Cosas frágiles / qué NO hacer

- **Header y footer están copiados en las 26 páginas** (8 sueltas + 3 de `consejos/` + 15 de `modelos/`, no hay includes). Un cambio en el
  menú, el logo o el footer hay que repetirlo en todos los `.html`. El menú tiene 5 opciones y pasa a hamburguesa
  debajo de 960 px; entre 961 y 1100 px el botón de WhatsApp del header queda solo con el ícono.
- **El texto "15 modelos"** está escrito a mano en `index.html` (meta y bajada). Si se agrega
  o saca un modelo en `catalogo.js`, actualizarlo, junto con el índice "Fichas de cada modelo" de
  `productos.html`, la ficha en `modelos/` y `sitemap.xml`.
- **SEO**: "revestimiento" va siempre combinado ("revestimiento de yeso", "símil piedra"), nunca solo.
  Títulos de hasta ~60 caracteres y descripciones de hasta ~155. No inventar datos (ventas, "el más
  pedido", reseñas): el dueño tiene que confirmarlos.
- Los datos de contacto (teléfono, dirección) están repetidos en `catalogo.js`, el JSON-LD de
  `index.html`, `contacto.html` y los footers. Cambiarlos en todos lados.
- **Precios** (actualizados por el dueño el 14/12/2026): `precioM2` por modelo en `catalogo.js` es por m² de placa,
  sin colocación; `colocacionM2` ($10.000) y `minimoM2` (1 m² por modelo). Mismo precio en efectivo y transferencia.
  El envío se cotiza según la distancia a la fábrica (confirmado 26/12/2026) y el mayorista es solo un link de consulta por WhatsApp. Los precios también están
  escritos a mano en las preguntas de precio de `index.html` y `placas-antihumedad.html` (texto y JSON-LD) y en
  las metas "desde $13.000": si cambian, actualizarlos ahí y regenerar las fichas.
- **Horario**: todos los días de 8 a 18 h (confirmado 26/12/2026; está en `contacto.html`, `nosotros.html`, portada con su JSON-LD y el paso 3 del cotizador).
  La colocación cuesta lo mismo en todo el AMBA.
- **Datos sin confirmar**: garantía (qué cubre y cuánto dura), pasos de colocación y rinde del pegamento. No inventar condiciones: preguntar al dueño.
- Si cambia la forma de los datos del pedido en `localStorage`, subir la versión de la clave
  (`-v2`) para no romper pedidos guardados.
- No agregar Bootstrap, jQuery, npm ni un paso de build: el sitio viejo los tenía y se sacaron a propósito.
- No borrar las redirecciones de `netlify.toml`: conservan el posicionamiento en Google del sitio de 2022.
- Al agregar o renombrar una página, actualizar `sitemap.xml` (y su `lastmod`) y los links del menú.
- No romper el `name="contacto"` ni el honeypot del formulario: Netlify lo detecta por esos atributos.
