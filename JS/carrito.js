// =====================================================================
//  CARRITO - PC Descomponentes
//  Lo cargan TODAS las páginas (contador de la cabecera y avisos «toast»)
//  - Guarda el carrito en localStorage (clave CLAVE)
//  - Aplica límites por producto, límite global y envío gratis
//  - En carrito.html pinta el carrito y gestiona el modal de pago
// =====================================================================
const CLAVE = "carritoPCD";        // nombre del dato en localStorage
const CLAVE_VENDIDAS = "stockVendidoPCD"; // { idProducto: unidades vendidas } (localStorage)
const CLAVE_AVISOS = "avisosPCD";         // [{ id, correo, fecha }] peticiones de «Avísame» (localStorage)
const ENVIO_BASE = 4.99;            // coste de envío (€)
const ENVIO_GRATIS_DESDE = 100.0;   // a partir de este subtotal el envío es gratis
const LIMITE_GLOBAL_UNIDADES = 15;  // máximo de unidades en todo el carrito

/* ---------- Utilidades ---------- */
// Devuelve el carrito guardado: [{ id, nombre, precio, imagen, max, cantidad }, ...]
// Si no hay nada o el dato está corrupto, devuelve un carrito vacío.
function leerCarrito() {
    try {
        const carrito = JSON.parse(localStorage.getItem(CLAVE));
        return Array.isArray(carrito) ? carrito.map(actualizarRutaImagen).map(ajustarLimites) : [];
    } catch (e) { return []; }
}

// Las fotos se movieron de IMG/ a IMG/Productos/PCs/. Los carritos guardados antes del
// cambio conservan la ruta antigua (../IMG/producto1.webp): se corrige al leerlos.
function actualizarRutaImagen(item) {
    const imagen = String(item.imagen).replace(/^\.\.\/IMG\/(producto\d+\.\w+)$/, "../IMG/Productos/PCs/$1");
    return { ...item, imagen };
}
/* ---------- Stock ----------
   El stock de partida de cada producto es el data-stock de su botón en index.html.
   Cada compra suma unidades vendidas en localStorage y el stock disponible es
   «stock de partida - vendidas». Para volver a empezar (pruebas):
   localStorage.removeItem("stockVendidoPCD") */
function leerVendidas() {
    try {
        const v = JSON.parse(localStorage.getItem(CLAVE_VENDIDAS));
        return v && typeof v === "object" && !Array.isArray(v) ? v : {};
    } catch (e) { return {}; }
}

function stockDisponible(id, stockBase) {
    return Math.max(0, stockBase - (Number(leerVendidas()[id]) || 0));
}

// Resta del stock las unidades de un pedido pagado
function descontarStock(carrito) {
    const vendidas = leerVendidas();
    carrito.forEach((p) => { vendidas[p.id] = (Number(vendidas[p.id]) || 0) + p.cantidad; });
    localStorage.setItem(CLAVE_VENDIDAS, JSON.stringify(vendidas));
}

// Recalcula cuántas unidades se pueden comprar de un producto del carrito:
// el menor entre el stock que queda y el límite por cliente. Los carritos
// guardados antes de existir el stock (sin stockBase) se dejan como estaban.
function ajustarLimites(item) {
    if (item.stockBase === undefined) return item;
    const disponible = stockDisponible(item.id, item.stockBase);
    return { ...item, disponible, max: Math.min(disponible, item.limite) };
}

function guardarCarrito(c) { localStorage.setItem(CLAVE, JSON.stringify(c)); }
function formatearEuro(n) { return n.toFixed(2).replace(".", ",") + " €"; }
function obtenerTotalUnidades(c) { return (c || leerCarrito()).reduce((s, p) => s + p.cantidad, 0); }

// Evita que un texto se interprete como HTML al pintarlo con innerHTML
function escaparHTML(texto) {
    return String(texto).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// Número rojo del icono del carrito en la cabecera (total de unidades)
function actualizarContador() {
    const el = document.getElementById("contadorCarrito");
    if (el) el.textContent = obtenerTotalUnidades();
}

// Ningún CSS del proyecto define .toast, así que el aviso se coloca con
// estilos en línea: flota abajo en el centro y desaparece solo.
function prepararToast(toast) {
    if (toast.dataset.preparado) return;
    Object.assign(toast.style, {
        position: "fixed",
        left: "50%",
        bottom: "24px",
        transform: "translateX(-50%)",
        zIndex: "10000",
        maxWidth: "min(90vw, 480px)",
        padding: "0.8rem 1.25rem",
        borderRadius: "8px",
        background: "#0a192f",
        color: "#f8fafc",
        boxShadow: "0 10px 25px rgba(0, 0, 0, 0.3)",
        fontFamily: "'Inter', sans-serif",
        fontSize: "0.95rem",
        lineHeight: "1.4",
        textAlign: "center",
        pointerEvents: "none",
        transition: "opacity 0.25s ease, visibility 0.25s ease",
    });
    toast.dataset.preparado = "1";
}

function ocultarToast(toast) {
    toast.classList.remove("visible");
    toast.style.opacity = "0";
    toast.style.visibility = "hidden";
}

// Muestra un aviso flotante durante «duracion» milisegundos
function mostrarToast(mensaje, duracion = 3000) {
    let toast = document.getElementById("toast");
    if (!toast) {                       // solo carrito.html lo trae en el HTML: se crea
        toast = document.createElement("div");
        toast.id = "toast";
        toast.className = "toast";
        toast.setAttribute("role", "status");
        toast.setAttribute("aria-live", "polite");
        document.body.appendChild(toast);
    }
    prepararToast(toast);
    toast.textContent = mensaje;
    toast.classList.add("visible");
    toast.style.opacity = "1";
    toast.style.visibility = "visible";
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => ocultarToast(toast), duracion);
}

/* ---------- Añadir desde la tienda (index.html) ---------- */
// Añade una unidad de «prod» respetando el límite global y el del producto.
// Devuelve true si se ha añadido y false si no (y avisa del motivo).
function añadirAlCarrito(prod) {
    const carrito = leerCarrito();
    const item = carrito.find((p) => p.id === prod.id);

    if (prod.stock <= 0) {
        mostrarToast(`${prod.nombre} está agotado.`);
        return false;
    }
    if (obtenerTotalUnidades(carrito) >= LIMITE_GLOBAL_UNIDADES) {
        mostrarToast(`No puedes superar el límite de ${LIMITE_GLOBAL_UNIDADES} productos en total.`);
        return false;
    }
    if (item) {
        if (item.cantidad >= item.max) {
            mostrarToast(`Límite alcanzado: máximo ${item.max} unidades de ${item.nombre}.`);
            return false;
        }
        item.cantidad++;
    } else {
        carrito.push({
            id: prod.id,
            nombre: prod.nombre,
            precio: prod.precio,
            imagen: prod.imagen,
            stockBase: prod.stockBase,           // stock de partida del producto
            limite: prod.max,                    // máximo por cliente
            max: Math.min(prod.stock, prod.max), // el menor entre stock y límite por cliente
            cantidad: 1,
        });
    }
    guardarCarrito(carrito);
    actualizarContador();
    return true;
}

// Pinta en la tienda el stock que queda de cada producto (stock de partida - vendidas).
// Guarda el de partida en data-stock-base y deja el disponible en data-stock,
// que es el que lee filtros.js para el filtro «En stock».
function aplicarStockEnTienda() {
    document.querySelectorAll(".btn-añadir").forEach((btn) => {
        const d = btn.dataset;
        if (d.stockBase === undefined) d.stockBase = d.stock;
        const disponible = stockDisponible(d.id, parseInt(d.stockBase, 10));
        d.stock = String(disponible);

        const texto = btn.closest(".descripcionProd")?.querySelector(".stock span");
        if (texto) texto.textContent = disponible === 0 ? "Agotado" : `${disponible} ${disponible === 1 ? "unidad" : "unidades"}`;

        // Agotado: capa gris con etiqueta roja sobre la carta y botón «Avísame»
        const carta = btn.closest(".carta");
        if (carta) {
            carta.classList.toggle("agotada", disponible === 0);
            carta.querySelector(".capa-agotado")?.remove();
            if (disponible === 0) {
                carta.insertAdjacentHTML("beforeend", '<div class="capa-agotado" aria-hidden="true"><span>Agotado</span></div>');
            }
        }
        btn.classList.toggle("agotado", disponible === 0);
        btn.textContent = disponible === 0 ? "🔔 Avísame" : "Añadir al carrito";
    });
}
aplicarStockEnTienda();

/* ---------- «Avísame cuando vuelva a haber stock» ----------
   Simulado: la petición se guarda en localStorage (CLAVE_AVISOS) y no se envía ningún correo. */
function leerAvisos() {
    try {
        const a = JSON.parse(localStorage.getItem(CLAVE_AVISOS));
        return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
}

// Guarda la petición. Devuelve false si ese correo ya la había hecho para ese producto.
function guardarAviso(id, correo) {
    const avisos = leerAvisos();
    if (avisos.some((a) => a.id === id && a.correo === correo)) return false;
    avisos.push({ id, correo, fecha: new Date().toISOString() });
    localStorage.setItem(CLAVE_AVISOS, JSON.stringify(avisos));
    return true;
}

let productoAviso = null; // producto para el que está abierta la ventana

function cerrarAviso() {
    document.getElementById("modalAviso")?.classList.remove("activo");
    document.body.style.overflow = "";
    productoAviso = null;
}

function crearModalAviso() {
    const overlay = document.createElement("div");
    overlay.id = "modalAviso";
    overlay.className = "aviso-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "avisoTitulo");
    overlay.innerHTML = `
        <form class="aviso-modal" novalidate>
            <h2 id="avisoTitulo">Avísame cuando vuelva</h2>
            <p id="avisoTexto"></p>
            <label for="avisoCorreo">Correo electrónico</label>
            <input id="avisoCorreo" type="email" autocomplete="email" placeholder="tucorreo@ejemplo.com">
            <p class="aviso-error" id="avisoError" role="alert"></p>
            <div class="aviso-botones">
                <button type="button" id="avisoCancelar">Cancelar</button>
                <button type="submit">Avisarme</button>
            </div>
        </form>`;
    document.body.appendChild(overlay);

    overlay.addEventListener("click", (e) => { if (e.target === overlay) cerrarAviso(); });
    document.getElementById("avisoCancelar").addEventListener("click", cerrarAviso);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrarAviso(); });
    overlay.querySelector("form").addEventListener("submit", enviarAviso);
    return overlay;
}

function abrirAviso(prod) {
    const overlay = document.getElementById("modalAviso") || crearModalAviso();
    productoAviso = prod;
    document.getElementById("avisoTexto").textContent =
        `${prod.nombre} está agotado. Déjanos tu correo y te avisaremos cuando vuelva a haber stock.`;
    document.getElementById("avisoCorreo").value = "";
    document.getElementById("avisoError").textContent = "";
    overlay.classList.add("activo");
    document.body.style.overflow = "hidden";
    document.getElementById("avisoCorreo").focus();
}

function enviarAviso(e) {
    e.preventDefault();
    if (!productoAviso) return;
    const correo = document.getElementById("avisoCorreo").value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) {
        document.getElementById("avisoError").textContent = "Escribe un correo electrónico válido.";
        return;
    }
    const nombre = productoAviso.nombre;
    const nuevo = guardarAviso(productoAviso.id, correo);
    cerrarAviso();
    mostrarToast(nuevo
        ? `Listo: te avisaremos a ${correo} cuando ${nombre} vuelva a estar disponible.`
        : `Ya habías pedido el aviso de ${nombre} con ese correo.`, 5000);
}

// Cada botón «Añadir al carrito» lleva los datos del producto en atributos
// data-* (data-id, data-precio, data-stock...). Su href a la ficha solo se
// usa si falla el JavaScript.
document.querySelectorAll(".btn-añadir").forEach((btn) => {
    btn.addEventListener("click", (e) => {
        e.preventDefault();
        const d = btn.dataset;
        if (parseInt(d.stock, 10) <= 0) {   // agotado: el botón es «Avísame»
            abrirAviso({ id: d.id, nombre: d.nombre });
            return;
        }
        const ok = añadirAlCarrito({
            id: d.id,
            nombre: d.nombre,
            precio: parseFloat(d.precio),
            imagen: d.imagen,
            stock: parseInt(d.stock, 10),
            stockBase: parseInt(d.stockBase, 10),
            max: parseInt(d.max, 10),
        });
        if (ok) {
            btn.textContent = "¡Añadido!";
            setTimeout(() => (btn.textContent = "Añadir al carrito"), 1000);
        }
    });
});

/* ---------- Página del carrito (carrito.html) ---------- */
// Vuelve a pintar toda la lista y el resumen a partir de localStorage.
// Se llama al cargar y después de cada cambio (+, -, eliminar, pagar).
function renderizarCarrito() {
    const contenedor = document.getElementById("productos");
    const resumen = document.getElementById("resumen");
    if (!contenedor) return;            // no estamos en carrito.html

    const carrito = leerCarrito();
    const totalUnidades = obtenerTotalUnidades(carrito);
    actualizarContador();

    if (carrito.length === 0) {
        contenedor.innerHTML = `
            <div class="vacio">
                <h3>Tu carrito está vacío</h3>
                <p>Añade componentes o equipos desde nuestro catálogo para continuar.</p>
                <a href="index.html" class="btn-volver">Explorar productos</a>
            </div>`;
        resumen.style.display = "none";
        return;
    }

    resumen.style.display = "block";
    let subtotalGeneral = 0;

    contenedor.innerHTML = carrito.map((item, index) => {
        const subtotalItem = item.precio * item.cantidad;
        subtotalGeneral += subtotalItem;

        const limiteProducto = item.cantidad >= item.max;
        const limiteGlobal = totalUnidades >= LIMITE_GLOBAL_UNIDADES;
        const bloquearMas = limiteProducto || limiteGlobal;

        const limitadoPorStock = item.disponible !== undefined && item.disponible < item.limite;
        let textoLimite = limitadoPorStock
            ? `Quedan ${item.disponible} uds. en stock`
            : `Límite: ${item.max} uds. por cliente`;
        if (limiteProducto) textoLimite = limitadoPorStock ? `¡Has cogido todo el stock disponible (${item.max} uds.)!` : `¡Has alcanzado el máximo permitido (${item.max} uds.)!`;
        else if (limiteGlobal) textoLimite = `Límite total del carrito alcanzado (${LIMITE_GLOBAL_UNIDADES} uds.)`;

        const nombre = escaparHTML(item.nombre);
        return `
            <article class="producto">
                <img src="${escaparHTML(item.imagen)}" alt="${nombre}">
                <div class="info-producto">
                    <h3>${nombre}</h3>
                    <p class="precio">Precio unitario: ${formatearEuro(item.precio)}</p>
                    <div class="cantidad-wrapper">
                        <div class="cantidad">
                            <button type="button" onclick="cambiarCantidad(${index}, -1)" ${item.cantidad <= 1 ? "disabled" : ""} aria-label="Quitar una unidad">-</button>
                            <span>${item.cantidad}</span>
                            <button type="button" onclick="cambiarCantidad(${index}, 1)" ${bloquearMas ? "disabled" : ""} aria-label="Añadir una unidad">+</button>
                        </div>
                        <span class="limite-badge ${bloquearMas ? "limite-alcanzado" : ""}">${textoLimite}</span>
                    </div>
                    <button type="button" class="eliminar" onclick="eliminarProducto(${index})">Eliminar producto</button>
                </div>
                <strong class="subtotal-item">${formatearEuro(subtotalItem)}</strong>
            </article>`;
    }).join("");

    const envio = subtotalGeneral >= ENVIO_GRATIS_DESDE ? 0 : ENVIO_BASE;
    const totalFinal = subtotalGeneral + envio;

    document.getElementById("resumenUnidades").textContent = totalUnidades;
    document.getElementById("totalProductos").textContent = formatearEuro(subtotalGeneral);
    document.getElementById("costoEnvio").textContent = envio === 0 ? "GRATIS" : formatearEuro(envio);
    document.getElementById("total").textContent = formatearEuro(totalFinal);
    document.getElementById("btnConfirmarPago").textContent = `Pagar ${formatearEuro(totalFinal)}`;

    const aviso = document.getElementById("envioAviso");
    if (envio === 0) {
        aviso.textContent = "✓ ¡Tienes envío gratuito en este pedido!";
        aviso.className = "envio-aviso gratis";
    } else {
        aviso.textContent = `Añade ${formatearEuro(ENVIO_GRATIS_DESDE - subtotalGeneral)} más para conseguir envío gratis.`;
        aviso.className = "envio-aviso";
    }
}

// Suma (delta = 1) o resta (delta = -1) una unidad del producto en la posición «index»
function cambiarCantidad(index, delta) {
    const carrito = leerCarrito();
    const item = carrito[index];
    if (!item) return;

    const nueva = item.cantidad + delta;
    if (nueva < 1) return;

    if (delta > 0) {
        if (nueva > item.max) {
            mostrarToast(`Límite alcanzado: máximo ${item.max} unidades de ${item.nombre}.`);
            return;
        }
        if (obtenerTotalUnidades(carrito) + delta > LIMITE_GLOBAL_UNIDADES) {
            mostrarToast(`No puedes superar el límite de ${LIMITE_GLOBAL_UNIDADES} productos en total.`);
            return;
        }
    }
    item.cantidad = nueva;
    guardarCarrito(carrito);
    renderizarCarrito();
}

// Quita del carrito el producto en la posición «index»
function eliminarProducto(index) {
    const carrito = leerCarrito();
    const eliminado = carrito.splice(index, 1)[0];
    guardarCarrito(carrito);
    renderizarCarrito();
    if (eliminado) mostrarToast(`"${eliminado.nombre}" eliminado del carrito.`);
}

/* ---------- Modal de pago (simulado: no se cobra nada) ---------- */
function abrirModalPago() {
    if (leerCarrito().length === 0) return;
    document.getElementById("modalPago").classList.add("activo");
    document.body.style.overflow = "hidden";
    document.getElementById("card_holder").focus();
}

function cerrarModalPago() {
    const modal = document.getElementById("modalPago");
    if (!modal || !modal.classList.contains("activo")) return;
    modal.classList.remove("activo");
    document.body.style.overflow = "";
    document.getElementById("btnAbrirPago")?.focus();
}

function generarNumeroPedido() {
    return "PCD-" + Date.now().toString().slice(-6);
}

// Importes del pedido (los mismos que calcula renderizarCarrito)
function calcularImportes(carrito) {
    const subtotal = carrito.reduce((s, p) => s + p.precio * p.cantidad, 0);
    const envio = subtotal >= ENVIO_GRATIS_DESDE ? 0 : ENVIO_BASE;
    return { subtotal, envio, total: subtotal + envio };
}

// Antes de cobrar comprueba que sigue habiendo stock de todo lo que hay en el carrito
// (puede haberse vendido en otra pestaña). Si falta, ajusta el carrito y avisa.
// Devuelve true si se puede cobrar.
function revisarStockCarrito() {
    const avisos = [];
    const ajustado = [];
    leerCarrito().forEach((item) => {
        if (item.cantidad <= item.max) { ajustado.push(item); return; }
        if (item.max <= 0) {
            avisos.push(`"${item.nombre}" se ha agotado y lo hemos quitado del carrito.`);
        } else {
            avisos.push(`Solo quedan ${item.max} uds. de "${item.nombre}"; hemos ajustado tu pedido.`);
            ajustado.push({ ...item, cantidad: item.max });
        }
    });
    if (avisos.length === 0) return true;
    guardarCarrito(ajustado);
    renderizarCarrito();
    mostrarToast(avisos.join(" "), 6000);
    return false;
}

// Tras un pago correcto: descuenta el stock, guarda los datos del pedido, cierra el
// modal de pago, vacía el carrito y muestra la ventana «Compra realizada».
// Devuelve false (y no cobra) si el stock ha cambiado.
function vaciarTrasPago(metodo) {
    if (!revisarStockCarrito()) {
        cerrarModalPago();
        return false;
    }
    const carrito = leerCarrito();
    const pedido = {
        numero: generarNumeroPedido(),
        metodo,
        unidades: obtenerTotalUnidades(carrito),
        total: calcularImportes(carrito).total,
    };
    descontarStock(carrito);
    cerrarModalPago();
    guardarCarrito([]);
    renderizarCarrito();
    mostrarModalCompra(pedido);
    return true;
}

/* ---------- Ventana «Compra realizada» ---------- */
function mostrarModalCompra(pedido) {
    const modal = document.getElementById("modalCompra");
    if (!modal) return;
    document.getElementById("compraNumero").textContent = pedido.numero;
    document.getElementById("compraMetodo").textContent = pedido.metodo;
    document.getElementById("compraUnidades").textContent = pedido.unidades;
    document.getElementById("compraTotal").textContent = formatearEuro(pedido.total);
    modal.classList.add("activo");
    document.body.style.overflow = "hidden";
    document.getElementById("btnCompraVolver").focus();
}

function cerrarModalCompra() {
    const modal = document.getElementById("modalCompra");
    if (!modal || !modal.classList.contains("activo")) return;
    modal.classList.remove("activo");
    document.body.style.overflow = "";
}

// Botones PayPal / Apple Pay / Google Pay (simulados)
function seleccionarMetodoRapido(metodo) {
    vaciarTrasPago(metodo);
}

/* ---------- Validación de la tarjeta (cadena vacía = correcto) ---------- */
function mensajeTitular(valor) {
    const titular = valor.trim();
    if (titular === "") return "Escribe el nombre del titular de la tarjeta.";
    if (!/^[\p{L}][\p{L}\p{M}\s'.-]{2,}$/u.test(titular)) return "El nombre del titular solo puede contener letras (mínimo 3).";
    return "";
}

// Algoritmo de Luhn: la comprobación que usan todos los números de tarjeta
function pasaLuhn(digitos) {
    let suma = 0;
    for (let i = 0; i < digitos.length; i++) {
        let n = Number(digitos[digitos.length - 1 - i]);
        if (i % 2 === 1) {
            n *= 2;
            if (n > 9) n -= 9;
        }
        suma += n;
    }
    return suma % 10 === 0;
}

function mensajeNumeroTarjeta(valor) {
    const digitos = valor.replace(/\s/g, "");
    if (!/^\d{16}$/.test(digitos)) return "El número de tarjeta debe tener 16 dígitos.";
    if (!pasaLuhn(digitos)) return "El número de tarjeta no es válido. Revísalo.";
    return "";
}

function mensajeCaducidad(valor, hoy = new Date()) {
    const partes = /^(\d{2})\/(\d{2})$/.exec(valor);
    if (!partes) return "Escribe la caducidad con el formato MM/AA.";
    const mes = Number(partes[1]);
    const anio = 2000 + Number(partes[2]);
    if (mes < 1 || mes > 12) return "El mes de caducidad debe estar entre 01 y 12.";
    const primerDiaMesSiguiente = new Date(anio, mes, 1); // la tarjeta vale hasta el último día de su mes
    if (primerDiaMesSiguiente <= hoy) return "La tarjeta está caducada.";
    return "";
}

function mensajeCvv(valor) {
    return /^\d{3,4}$/.test(valor) ? "" : "El CVV debe tener 3 o 4 dígitos.";
}

// Usa los mensajes nativos del navegador (setCustomValidity), así no hace falta CSS nuevo
function validarPago() {
    const reglas = [
        ["card_holder", mensajeTitular],
        ["card_number", mensajeNumeroTarjeta],
        ["card_expiry", mensajeCaducidad],
        ["card_cvv", mensajeCvv],
    ];
    reglas.forEach(([id, obtenerMensaje]) => {
        const campo = document.getElementById(id);
        campo.setCustomValidity(obtenerMensaje(campo.value));
    });
    return document.getElementById("formPago").reportValidity();
}

// Envío del formulario de tarjeta (onsubmit en carrito.html)
function procesarPago(event) {
    event.preventDefault();
    if (leerCarrito().length === 0) return cerrarModalPago();
    if (!validarPago()) return;
    if (vaciarTrasPago("Tarjeta de crédito")) document.getElementById("formPago").reset();
}

const modalPago = document.getElementById("modalPago");
if (modalPago) {
    modalPago.addEventListener("click", function (e) { if (e.target === this) cerrarModalPago(); });
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") { cerrarModalPago(); cerrarModalCompra(); }
    });
    document.getElementById("modalCompra")?.addEventListener("click", function (e) { if (e.target === this) cerrarModalCompra(); });

    // Al corregir un campo se borra su error para poder volver a enviar
    ["card_holder", "card_number", "card_expiry", "card_cvv"].forEach((id) => {
        document.getElementById(id).addEventListener("input", (e) => e.target.setCustomValidity(""));
    });

    // Formato automático: tarjeta 0000 0000 0000 0000, caducidad MM/AA y CVV solo números
    document.getElementById("card_number").addEventListener("input", function (e) {
        const v = e.target.value.replace(/\D/g, "").substring(0, 16);
        e.target.value = v.replace(/(.{4})/g, "$1 ").trim();
    });
    document.getElementById("card_expiry").addEventListener("input", function (e) {
        const v = e.target.value.replace(/\D/g, "").substring(0, 4);
        e.target.value = v.length >= 3 ? v.substring(0, 2) + "/" + v.substring(2) : v;
    });
    document.getElementById("card_cvv").addEventListener("input", function (e) {
        e.target.value = e.target.value.replace(/\D/g, "").substring(0, 4);
    });
}

/* ---------- Inicio ---------- */
// Si el carrito cambia en otra pestaña, se actualiza también en esta
window.addEventListener("storage", (e) => {
    if (e.key !== CLAVE && e.key !== null) return;
    actualizarContador();
    renderizarCarrito();
});

actualizarContador();
renderizarCarrito();
