/* masinfo.js — ficha de producto de masinfo.html
   Recibe ?categoria=...&id=... (lo manda el formulario «Más info» de index.html),
   elige el producto con un switch y pinta su foto y su información. */
(function () {
    'use strict';

    /* ---------- 1. DATOS: un array por categoría ----------
       id = posición del producto DENTRO de su categoría (lo que manda el formulario) */
    const ORDENADORES = [
        { id: 1, nombre: 'NovaWork Studio i5', marca: 'ASUS', imagen: '../IMG/Productos/PCs/producto1.webp',
          precio: 609, oferta: false, stock: 23, max: 5,
          descripcion: 'Sobremesa para trabajar y estudiar sin complicaciones: arranca en segundos y mueve varias aplicaciones a la vez.',
          specs: [['Procesador', 'Intel Core i5-12400'], ['Memoria RAM', '16 GB DDR4'], ['Almacenamiento', 'SSD NVMe 512 GB'], ['Gráficos', 'Intel UHD 730 (integrada)'], ['Sistema operativo', 'Windows 11 Home']] },
        { id: 2, nombre: 'Aether Mini S1', marca: 'MSI', imagen: '../IMG/Productos/PCs/producto2.webp',
          precio: 777.77, oferta: false, stock: 3, max: 3,
          descripcion: 'Un PC completo en formato mini: ocupa muy poco y tiene potencia de sobra para ofimática, vídeo y multitarea.',
          specs: [['Procesador', 'AMD Ryzen 5 5600H'], ['Memoria RAM', '16 GB DDR4 SO-DIMM'], ['Almacenamiento', 'SSD NVMe 512 GB'], ['Gráficos', 'AMD Radeon (integrada)'], ['Sistema operativo', 'Windows 11 Home']] },
        { id: 3, nombre: 'TitanCore Workstation Z9', marca: 'Gigabyte', imagen: '../IMG/Productos/PCs/producto3.webp',
          precio: 69.69, precioNormal: 89.99, oferta: true, stock: 5, max: 5,
          descripcion: 'Estación de trabajo para edición de vídeo, modelado 3D y cargas profesionales, con refrigeración para trabajar horas seguidas.',
          specs: [['Procesador', 'Intel Core i9-13900'], ['Memoria RAM', '64 GB DDR5'], ['Almacenamiento', 'SSD NVMe 2 TB'], ['Gráfica', 'NVIDIA RTX A2000 12 GB'], ['Sistema operativo', 'Windows 11 Pro']] },
        { id: 4, nombre: 'Vortex Gaming Pro X7', marca: 'Corsair', imagen: '../IMG/Productos/PCs/producto4.png',
          precio: 33.33, precioNormal: 49.99, oferta: true, stock: 33, max: 10,
          descripcion: 'Torre gaming para jugar a 1440p con todo al máximo, con refrigeración líquida e iluminación RGB.',
          specs: [['Procesador', 'AMD Ryzen 7 7700X'], ['Memoria RAM', '32 GB DDR5 6000 MHz'], ['Almacenamiento', 'SSD NVMe Gen4 1 TB'], ['Gráfica', 'NVIDIA GeForce RTX 4070 12 GB'], ['Refrigeración', 'Líquida 240 mm']] },
        { id: 5, nombre: 'PcCom Lite RTX 3050', marca: 'PcCom', imagen: '../IMG/Productos/PCs/producto5.webp',
          precio: 849, oferta: false, stock: 12, max: 3,
          descripcion: 'Equipo gaming de acceso para jugar a 1080p con buena fluidez.',
          specs: [['Procesador', 'AMD Ryzen 5 5500'], ['Memoria RAM', '16 GB'], ['Almacenamiento', 'SSD 500 GB'], ['Gráfica', 'NVIDIA GeForce RTX 3050']] },
        { id: 6, nombre: 'PcCom Lite V2 RTX 4060', marca: 'PcCom', imagen: '../IMG/Productos/PCs/producto6.webp',
          precio: 1159, oferta: false, stock: 8, max: 3,
          descripcion: 'Versión mejorada del PcCom Lite: más almacenamiento y una gráfica de nueva generación para jugar a 1080p con ajustes altos.',
          specs: [['Procesador', 'AMD Ryzen 5 5500'], ['Memoria RAM', '16 GB'], ['Almacenamiento', 'SSD 1 TB'], ['Gráfica', 'NVIDIA GeForce RTX 4060']] }
    ];

    const MONITORES = [
        { id: 1, nombre: 'ASUS Monitor Gaming 24', marca: 'ASUS', imagen: '../IMG/Productos/Monitores/monitor1.png',
          precio: 179, oferta: false, stock: 10, max: 3,
          descripcion: 'Monitor gaming de 24 pulgadas a 144 Hz: la forma más económica de ganar fluidez en tus partidas.',
          specs: [['Tamaño', '24 pulgadas'], ['Panel', 'IPS'], ['Resolución', 'Full HD 1920×1080'], ['Frecuencia', '144 Hz'], ['Conectividad', 'HDMI 2.0 y DisplayPort 1.2']] },
        { id: 2, nombre: 'MSI Monitor Gaming 27', marca: 'MSI', imagen: '../IMG/Productos/Monitores/monitor2.avif',
          precio: 229, precioNormal: 279, oferta: true, stock: 7, max: 3,
          descripcion: 'Pantalla curva de 27 pulgadas que te mete en el juego, con 165 Hz y respuesta de 1 ms.',
          specs: [['Tamaño', '27 pulgadas'], ['Panel', 'VA curvo 1500R'], ['Resolución', 'Full HD 1920×1080'], ['Frecuencia', '165 Hz'], ['Conectividad', '2× HDMI 2.0 y DisplayPort 1.2']] },
        { id: 3, nombre: 'Gigabyte Monitor UltraWide', marca: 'Gigabyte', imagen: '../IMG/Productos/Monitores/monitor3.avif',
          precio: 349, oferta: false, stock: 5, max: 2,
          descripcion: 'Formato ultrapanorámico 21:9 con espacio de sobra para trabajar con varias ventanas o jugar a pantalla completa.',
          specs: [['Tamaño', '34 pulgadas'], ['Panel', 'IPS 21:9'], ['Resolución', 'UWQHD 3440×1440'], ['Frecuencia', '144 Hz'], ['Conectividad', '2× HDMI 2.0 y DisplayPort 1.4']] },
        { id: 4, nombre: 'Corsair Monitor Pro 32', marca: 'Corsair', imagen: '../IMG/Productos/Monitores/monitor4.png',
          precio: 429, oferta: false, stock: 6, max: 2,
          descripcion: 'Pantalla 4K de 32 pulgadas para trabajar con color y detalle: edición, diseño y multitarea.',
          specs: [['Tamaño', '32 pulgadas'], ['Panel', 'IPS'], ['Resolución', '4K UHD 3840×2160'], ['Frecuencia', '60 Hz'], ['Conectividad', 'HDMI 2.0, DisplayPort 1.4 y USB-C']] },
        { id: 5, nombre: 'ASUS TUF Gaming 27', marca: 'ASUS', imagen: '../IMG/Productos/Monitores/monitor5.png',
          precio: 259, precioNormal: 319, oferta: true, stock: 9, max: 3,
          descripcion: 'Monitor resistente y rápido para jugar en QHD a 180 Hz con respuesta de 0,5 ms.',
          specs: [['Tamaño', '27 pulgadas'], ['Panel', 'Fast IPS'], ['Resolución', 'QHD 2560×1440'], ['Frecuencia', '180 Hz'], ['Conectividad', '2× HDMI y DisplayPort']] },
        { id: 6, nombre: 'MSI Optix 34', marca: 'MSI', imagen: '../IMG/Productos/Monitores/monitor6.webp',
          precio: 519, oferta: false, stock: 4, max: 2,
          descripcion: 'Ultrapanorámico curvo de 34 pulgadas para sumergirte en tus juegos y trabajar con todo a la vista.',
          specs: [['Tamaño', '34 pulgadas'], ['Panel', 'VA curvo 1500R'], ['Resolución', 'UWQHD 3440×1440'], ['Frecuencia', '165 Hz'], ['Conectividad', '2× HDMI 2.0 y DisplayPort 1.2']] }
    ];

    /* ---------- 2. LEER LA URL ---------- */
    const params = new URLSearchParams(window.location.search);
    const categoria = (params.get('categoria') || '').toLowerCase();
    const id = parseInt(params.get('id'), 10);

    /* ---------- 3. SWITCH: la categoría decide en qué lista buscar ----------
       Para una categoría nueva: crea su array arriba y añade un case aquí. */
    let lista = [];
    let nombreCat = '';
    switch (categoria) {
        case 'ordenadores':
            lista = ORDENADORES; nombreCat = 'Ordenadores y portátiles'; break;
        case 'monitores':
            lista = MONITORES; nombreCat = 'Monitores'; break;
        // case 'procesadores': lista = PROCESADORES; nombreCat = 'Procesadores'; break;
        default:
            lista = [];
    }

    /* ---------- 4. El id elige el producto dentro de esa categoría ---------- */
    const producto = lista.find(function (p) { return p.id === id; });

    /* ---------- 5. PINTAR ---------- */
    const cont = document.getElementById('masinfo');
    const esc = function (s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    };

    if (producto) { pintarFicha(producto); } else { pintarVacio(); }

    function pintarFicha(p) {
        const urlCat = 'index.html?categoria=' + categoria;
        const pocas = p.stock <= 5;
        document.title = p.nombre + ' | PC Descomponentes';
        cont.innerHTML = `
            <nav class="masinfo-migas" aria-label="Ruta de navegación"><ol>
                <li><a href="index.html">Inicio</a></li>
                <li><a href="${urlCat}">${nombreCat}</a></li>
                <li aria-current="page">${esc(p.nombre)}</li>
            </ol></nav>
            <article class="masinfo-ficha">
                <div class="masinfo-galeria">
                    ${p.oferta ? '<span class="masinfo-etiqueta">Oferta</span>' : ''}
                    <img src="${esc(p.imagen)}" alt="${esc(p.nombre)}">
                </div>
                <div class="masinfo-info">
                    <p class="masinfo-marca">${esc(p.marca)}</p>
                    <h1>${esc(p.nombre)}</h1>
                    <p class="masinfo-descripcion">${esc(p.descripcion)}</p>
                    <div class="masinfo-precio${p.oferta ? ' es-oferta' : ''}">
                        <span class="masinfo-precio-etiqueta">${p.oferta ? 'Oferta' : 'Precio'}:</span>
                        ${p.precioNormal ? '<s class="masinfo-precio-normal">' + p.precioNormal + '€</s>' : ''}
                        <span class="masinfo-precio-valor">${p.precio}€</span>
                    </div>
                    <p class="masinfo-stock${pocas ? ' poco' : ''}">${pocas ? '¡Últimas unidades!' : 'En stock'} · ${p.stock} unidades</p>
                    <p class="masinfo-limite">Máximo ${p.max} unidades por cliente</p>
                    <section class="masinfo-especs" aria-labelledby="tituloEspecs">
                        <h2 id="tituloEspecs">Especificaciones técnicas</h2>
                        <dl>${p.specs.map(function (s) {
                            return '<div class="masinfo-espec"><dt>' + esc(s[0]) + '</dt><dd>' + esc(s[1]) + '</dd></div>';
                        }).join('')}</dl>
                    </section>
                </div>
            </article>
            <div class="masinfo-pie">
                <a href="index.html" class="masinfo-btn masinfo-btn-principal">&larr; Volver a los componentes</a>
            </div>`;
    }

    function pintarVacio() {
        document.title = 'Producto no encontrado | PC Descomponentes';
        cont.innerHTML = `
            <div class="masinfo-vacio">
                <h1>No hemos encontrado este producto</h1>
                <p>Puede que el enlace sea antiguo o que el producto ya no esté disponible.</p>
                <a href="index.html" class="masinfo-btn masinfo-btn-principal">Ver el catálogo</a>
            </div>`;
    }
})();
