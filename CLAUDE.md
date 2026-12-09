# Placas Rizo

Sitio web de Placas Rizo, fábrica de placas antihumedad de yeso en Sourigues (Berazategui).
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
  `productos.html` (incluido `?ancho=4&alto=2.5&modelo=ladrillo`) y el formulario de contacto.

## Arquitectura

- `js/catalogo.js`: **fuente única de datos**: modelos, medidas, precios, número de WhatsApp,
  % de desperdicio y umbral mayorista. Define `window.PLACAS_RIZO`. Para cambiar precios o
  modelos se toca solo este archivo.
- `js/main.js`: se carga en todas las páginas. Menú móvil, links `data-wa`, año en
  `data-anio`, calculadora rápida de la portada. Expone globales `linkWhatsApp`, `fmt`, `leerNumero`.
- `js/cotizador.js`: solo en `productos.html`. Selector de modelo, cálculo de placas,
  dibujo de la pared y pedido guardado en `localStorage` (clave `placasrizo-pedido-v1`).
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
- `contacto.html`: formulario de Netlify Forms (`data-netlify="true"`, honeypot `bot-field`)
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

- **Header y footer están copiados en las 6 páginas** (no hay includes). Un cambio en el
  menú, el logo o el footer hay que repetirlo en todos los `.html`.
- **El texto "13 modelos"** está escrito a mano en `index.html` (meta y bajada). Si se agrega
  o saca un modelo en `catalogo.js`, actualizarlo.
- Los datos de contacto (teléfono, dirección) están repetidos en `catalogo.js`, el JSON-LD de
  `index.html`, `contacto.html` y los footers. Cambiarlos en todos lados.
- **Datos sin confirmar**: las medidas están confirmadas salvo Marbella (50×50 provisoria) y todos los `precio` están en `null`
  (muestra "Consultar precio"). Formas de pago y zona de envío tampoco están confirmadas.
  No inventar precios ni condiciones: preguntar al dueño.
- Si cambia la forma de los datos del pedido en `localStorage`, subir la versión de la clave
  (`-v2`) para no romper pedidos guardados.
- No agregar Bootstrap, jQuery, npm ni un paso de build: el sitio viejo los tenía y se sacaron a propósito.
- No borrar las redirecciones de `netlify.toml`: conservan el posicionamiento en Google del sitio de 2022.
- Al agregar o renombrar una página, actualizar `sitemap.xml` (y su `lastmod`) y los links del menú.
- No romper el `name="contacto"` ni el honeypot del formulario: Netlify lo detecta por esos atributos.
