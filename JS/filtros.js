// =====================================================================
//  FILTROS DEL CATÁLOGO - index.html
//  Una carta se ve solo si cumple TODOS los filtros a la vez:
//  - Categoría: la del menú superior (index.html?categoria=gaming...)
//  - Búsqueda: texto en el nombre o la marca (sin importar tildes ni mayúsculas)
//  - Marca: si no se marca ninguna, valen todas
//  - Precio máximo (barra deslizante, su tope se calcula con los productos)
//  - Disponibilidad: «En stock» y/o «Solo en oferta»
//  Además se pueden ordenar las cartas y se muestra cuántas quedan.
//  Los datos de cada producto están en el HTML: data-marca, data-oferta y
//  data-categorias en la carta; nombre, precio y stock en su botón «Añadir».
// =====================================================================
(() => {
    const CATEGORIAS = {
        componentes: { nombre: "Componentes", incluye: ["procesadores", "tarjetas-graficas", "placas-base", "memoria-ram", "almacenamiento"] },
        procesadores: { nombre: "Procesadores" },
        "tarjetas-graficas": { nombre: "Tarjetas gráficas" },
        "placas-base": { nombre: "Placas base" },
        "memoria-ram": { nombre: "Memoria RAM" },
        almacenamiento: { nombre: "Almacenamiento" },
        ordenadores: { nombre: "Ordenadores y portátiles" },
        perifericos: { nombre: "Periféricos" },
        monitores: { nombre: "Monitores" },
        gaming: { nombre: "Gaming" },
        configurador: { nombre: "Configurador PC" },
        ofertas: { nombre: "Ofertas" },
    };

    const contenedor = document.querySelector(".contenedorCartas");
    const rangoPrecio = document.getElementById("rangoPrecio");
    const precioActual = document.getElementById("precioActual");
    const buscador = document.getElementById("buscarProducto");
    const ordenarPor = document.getElementById("ordenarPor");
    const contadorResultados = document.getElementById("contadorResultados");
    const btnLimpiar = document.querySelector(".btn-limpiar-filtros");
    const sinResultados = document.getElementById("sinResultados");
    const btnVerTodo = document.getElementById("btnVerTodo");
    const categoriaActiva = document.getElementById("categoriaActiva");
    const nombreCategoria = document.getElementById("nombreCategoria");
    const casillas = document.querySelectorAll('.filtros-sidebar input[type="checkbox"]');

    if (!contenedor || !rangoPrecio) return; // no estamos en el catálogo

    // Se leen una sola vez los datos de cada carta
    const productos = [...contenedor.querySelectorAll(".carta[data-id]")].map((carta, posicion) => {
        const boton = carta.querySelector(".btn-añadir");
        return {
            carta,
            posicion, // orden original = «Destacados»
            nombre: boton.dataset.nombre,
            marca: carta.dataset.marca,
            precio: parseFloat(boton.dataset.precio),
            stock: parseInt(boton.dataset.stock, 10),
            oferta: carta.dataset.oferta === "true",
            categorias: (carta.dataset.categorias || "").split(" "),
        };
    });
    if (productos.length === 0) return;

    const tituloOriginal = document.title;
    let categoria = leerCategoriaDeUrl();

    /* ---------- Utilidades ---------- */
    // "Titán" -> "titan": para buscar sin importar tildes ni mayúsculas
    function normalizar(texto) {
        return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
    }

    function leerCategoriaDeUrl() {
        const slug = new URLSearchParams(window.location.search).get("categoria");
        return slug && CATEGORIAS[slug] ? slug : null;
    }

    function valoresMarcados(nombre) {
        return [...document.querySelectorAll(`.filtros-sidebar input[name="${nombre}"]:checked`)].map((c) => c.value);
    }

    // El tope de la barra de precio se ajusta al producto más caro (redondeado a 50 €)
    function configurarRangoPrecio() {
        const masCaro = Math.max(...productos.map((p) => p.precio));
        const tope = Math.max(50, Math.ceil(masCaro / 50) * 50);
        rangoPrecio.max = String(tope);
        rangoPrecio.value = String(tope);
    }

    // Número de productos de cada marca junto a su casilla
    function pintarContadoresMarca() {
        document.querySelectorAll(".filtro-contador[data-marca]").forEach((span) => {
            span.textContent = productos.filter((p) => p.marca === span.dataset.marca).length;
        });
    }

    /* ---------- Filtrado ---------- */
    function cumpleCategoria(producto) {
        if (!categoria) return true;
        if (categoria === "ofertas") return producto.oferta;
        const buscadas = [categoria, ...(CATEGORIAS[categoria].incluye || [])];
        return buscadas.some((c) => producto.categorias.includes(c));
    }

    function aplicarFiltros() {
        const texto = normalizar(buscador.value);
        const marcas = valoresMarcados("marca");
        const disponibilidad = valoresMarcados("stock");
        const soloEnStock = disponibilidad.includes("inStock");
        const soloOferta = disponibilidad.includes("oferta");
        const maximo = Number(rangoPrecio.value);
        let visibles = 0;

        productos.forEach((p) => {
            const visible =
                cumpleCategoria(p) &&
                (texto === "" || normalizar(`${p.nombre} ${p.marca}`).includes(texto)) &&
                (marcas.length === 0 || marcas.includes(p.marca)) &&
                p.precio <= maximo &&
                (!soloEnStock || p.stock > 0) &&
                (!soloOferta || p.oferta);

            p.carta.hidden = !visible;
            if (visible) visibles++;
        });

        sinResultados.hidden = visibles > 0;
        contadorResultados.textContent = visibles === 0
            ? "Ningún producto coincide con los filtros"
            : `Mostrando ${visibles} de ${productos.length} productos`;
    }

    /* ---------- Ordenación ---------- */
    const COMPARADORES = {
        destacados: (a, b) => a.posicion - b.posicion,
        "precio-asc": (a, b) => a.precio - b.precio,
        "precio-desc": (a, b) => b.precio - a.precio,
        nombre: (a, b) => a.nombre.localeCompare(b.nombre, "es"),
    };

    function ordenar() {
        const comparar = COMPARADORES[ordenarPor.value] || COMPARADORES.destacados;
        // insertBefore mueve la carta: se recolocan en orden y «Sin resultados» queda al final
        [...productos].sort(comparar).forEach((p) => contenedor.insertBefore(p.carta, sinResultados));
    }

    /* ---------- Interfaz ---------- */
    function mostrarCategoria() {
        categoriaActiva.hidden = !categoria;
        nombreCategoria.textContent = categoria ? CATEGORIAS[categoria].nombre : "";
        document.title = categoria ? `PC Descomponentes | ${CATEGORIAS[categoria].nombre}` : tituloOriginal;
    }

    function actualizarTextoPrecio() {
        precioActual.textContent = `${rangoPrecio.value}€`;
    }

    function limpiarFiltros() {
        casillas.forEach((casilla) => (casilla.checked = false));
        buscador.value = "";
        ordenarPor.value = "destacados";
        rangoPrecio.value = rangoPrecio.max;
        actualizarTextoPrecio();
        categoria = null;
        history.replaceState(null, "", window.location.pathname); // quita ?categoria de la URL
        mostrarCategoria();
        ordenar();
        aplicarFiltros();
    }

    /* ---------- Eventos ---------- */
    rangoPrecio.addEventListener("input", () => {
        actualizarTextoPrecio();
        aplicarFiltros();
    });
    buscador.addEventListener("input", aplicarFiltros);
    ordenarPor.addEventListener("change", ordenar);
    casillas.forEach((casilla) => casilla.addEventListener("change", aplicarFiltros));
    btnLimpiar?.addEventListener("click", limpiarFiltros);
    btnVerTodo?.addEventListener("click", (e) => {
        e.preventDefault();
        limpiarFiltros();
    });

    // Al volver con el botón «atrás» el navegador puede recordar lo que había marcado
    window.addEventListener("pageshow", () => {
        actualizarTextoPrecio();
        ordenar();
        aplicarFiltros();
    });

    /* ---------- Inicio ---------- */
    configurarRangoPrecio();
    pintarContadoresMarca();
    actualizarTextoPrecio();
    mostrarCategoria();
    ordenar();
    aplicarFiltros();
})();
