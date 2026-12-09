// =====================================================================
//  CARRITO - PC Descomponentes
//  Un único archivo para index.html, carrito.html y formulario.php
//  - Guarda el carrito en localStorage (clave CLAVE)
//  - Aplica límites por producto, límite global y envío gratis
//  - En carrito.html pinta el carrito y gestiona el modal de pago
// =====================================================================
const CLAVE = "carritoPCD";
const ENVIO_BASE = 4.99;
const ENVIO_GRATIS_DESDE = 100.0;
const LIMITE_GLOBAL_UNIDADES = 15;

/* ---------- Utilidades ---------- */
function leerCarrito() {
    try { return JSON.parse(localStorage.getItem(CLAVE)) || []; }
    catch (e) { return []; }
}
function guardarCarrito(c) { localStorage.setItem(CLAVE, JSON.stringify(c)); }
function formatearEuro(n) { return n.toFixed(2).replace(".", ",") + " €"; }
function obtenerTotalUnidades(c) { return (c || leerCarrito()).reduce((s, p) => s + p.cantidad, 0); }

function actualizarContador() {
    const el = document.getElementById("contadorCarrito");
    if (el) el.textContent = obtenerTotalUnidades();
}

function mostrarToast(mensaje) {
    let toast = document.getElementById("toast");
    if (!toast) {                       // index.html y formulario.php no lo traen: se crea
        toast = document.createElement("div");
        toast.id = "toast";
        toast.className = "toast";
        toast.setAttribute("role", "status");
        toast.setAttribute("aria-live", "polite");
        document.body.appendChild(toast);
    }
    toast.textContent = mensaje;
    toast.classList.add("visible");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove("visible"), 3000);
}

/* ---------- Añadir desde la tienda (index.html) ---------- */
function añadirAlCarrito(prod) {
    const carrito = leerCarrito();
    const item = carrito.find((p) => p.id === prod.id);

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
            max: Math.min(prod.stock, prod.max), // el menor entre stock y límite por cliente
            cantidad: 1,
        });
    }
    guardarCarrito(carrito);
    actualizarContador();
    return true;
}

document.querySelectorAll(".btn-añadir").forEach((btn) => {
    btn.addEventListener("click", (e) => {
        e.preventDefault();
        const d = btn.dataset;
        const ok = añadirAlCarrito({
            id: d.id,
            nombre: d.nombre,
            precio: parseFloat(d.precio),
            imagen: d.imagen,
            stock: parseInt(d.stock, 10),
            max: parseInt(d.max, 10),
        });
        if (ok) {
            btn.textContent = "¡Añadido!";
            setTimeout(() => (btn.textContent = "Añadir al carrito"), 1000);
        }
    });
});

/* ---------- Página del carrito (carrito.html) ---------- */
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

        let textoLimite = `Límite: ${item.max} uds. por cliente`;
        if (limiteProducto) textoLimite = `¡Has alcanzado el máximo permitido (${item.max} uds.)!`;
        else if (limiteGlobal) textoLimite = `Límite total del carrito alcanzado (${LIMITE_GLOBAL_UNIDADES} uds.)`;

        return `
            <article class="producto">
                <img src="${item.imagen}" alt="${item.nombre}">
                <div class="info-producto">
                    <h3>${item.nombre}</h3>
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

function eliminarProducto(index) {
    const carrito = leerCarrito();
    const eliminado = carrito.splice(index, 1)[0];
    guardarCarrito(carrito);
    renderizarCarrito();
    if (eliminado) mostrarToast(`"${eliminado.nombre}" eliminado del carrito.`);
}

/* ---------- Modal de pago ---------- */
function abrirModalPago() {
    if (leerCarrito().length === 0) return;
    document.getElementById("modalPago").classList.add("activo");
    document.body.style.overflow = "hidden";
}

function cerrarModalPago() {
    const modal = document.getElementById("modalPago");
    if (!modal) return;
    modal.classList.remove("activo");
    document.body.style.overflow = "";
}

function vaciarTrasPago(mensaje) {
    cerrarModalPago();
    guardarCarrito([]);
    renderizarCarrito();
    mostrarToast(mensaje);
}

function seleccionarMetodoRapido(metodo) {
    vaciarTrasPago(`¡Pago completado con ${metodo}! Gracias por tu compra.`);
}

function procesarPago(event) {
    event.preventDefault();
    document.getElementById("formPago").reset();
    vaciarTrasPago("¡Pago con tarjeta realizado con éxito! Pedido confirmado.");
}

const modalPago = document.getElementById("modalPago");
if (modalPago) {
    modalPago.addEventListener("click", function (e) { if (e.target === this) cerrarModalPago(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrarModalPago(); });

    // Formato automático: tarjeta 0000 0000 0000 0000 y caducidad MM/AA
    document.getElementById("card_number").addEventListener("input", function (e) {
        const v = e.target.value.replace(/\D/g, "").substring(0, 16);
        e.target.value = v.replace(/(.{4})/g, "$1 ").trim();
    });
    document.getElementById("card_expiry").addEventListener("input", function (e) {
        const v = e.target.value.replace(/\D/g, "").substring(0, 4);
        e.target.value = v.length >= 3 ? v.substring(0, 2) + "/" + v.substring(2) : v;
    });
}

/* ---------- Inicio ---------- */
actualizarContador();
renderizarCarrito();
