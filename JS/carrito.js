// ===== CARRITO (compartido por index.html y carrito.html) =====
const CLAVE = "carritoPCD";
const ENVIO = 4.99;

const leerCarrito = () => {
    try { return JSON.parse(localStorage.getItem(CLAVE)) || []; }
    catch { return []; }
};
const guardarCarrito = (c) => localStorage.setItem(CLAVE, JSON.stringify(c));
const euros = (n) => n.toFixed(2).replace(".", ",") + " €";

function actualizarContador() {
    const total = leerCarrito().reduce((s, p) => s + p.cantidad, 0);
    const el = document.getElementById("contadorCarrito");
    if (el) el.textContent = total;
}

// ---------- Página de inicio: botones "Añadir al carrito" ----------
function añadirAlCarrito(producto) {
    const carrito = leerCarrito();
    const existente = carrito.find((p) => p.id === producto.id);

    if (existente) {
        if (existente.cantidad >= producto.stock) {
            alert("No hay más unidades disponibles de este producto.");
            return;
        }
        existente.cantidad++;
    } else {
        carrito.push({ ...producto, cantidad: 1 });
    }
    guardarCarrito(carrito);
    actualizarContador();
}

document.querySelectorAll(".btn-añadir").forEach((btn) => {
    btn.addEventListener("click", (e) => {
        e.preventDefault();
        const d = btn.dataset;
        añadirAlCarrito({
            id: d.id,
            nombre: d.nombre,
            precio: parseFloat(d.precio),
            imagen: d.imagen,
            stock: parseInt(d.stock, 10),
        });
        btn.textContent = "¡Añadido!";
        setTimeout(() => (btn.textContent = "Añadir al carrito"), 1000);
    });
});

// ---------- Página del carrito ----------
function pintarCarrito() {
    const cont = document.getElementById("productos");
    const resumen = document.getElementById("resumen");
    if (!cont) return; // no estamos en carrito.html

    const carrito = leerCarrito();

    if (carrito.length === 0) {
        cont.innerHTML = '<div class="vacio"><h3>Tu carrito está vacío</h3><p>Añade productos para continuar comprando.</p></div>';
        resumen.style.display = "none";
        actualizarContador();
        return;
    }

    resumen.style.display = "";
    cont.innerHTML = carrito.map((p) => `
        <div class="producto">
            <img src="${p.imagen}" alt="${p.nombre}">
            <div class="info-producto">
                <h3>${p.nombre}</h3>
                <p class="precio">Precio: ${euros(p.precio)}</p>
                <div class="cantidad">
                    <button type="button" data-accion="restar" data-id="${p.id}" aria-label="Quitar una unidad">-</button>
                    <span>${p.cantidad}</span>
                    <button type="button" data-accion="sumar" data-id="${p.id}" aria-label="Añadir una unidad">+</button>
                </div>
                <button type="button" class="eliminar" data-accion="eliminar" data-id="${p.id}">Eliminar producto</button>
            </div>
            <strong>${euros(p.precio * p.cantidad)}</strong>
        </div>`).join("");

    const subtotal = carrito.reduce((s, p) => s + p.precio * p.cantidad, 0);
    document.getElementById("totalProductos").textContent = euros(subtotal);
    document.getElementById("total").textContent = euros(subtotal + ENVIO);
    actualizarContador();
}

document.getElementById("productos")?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-accion]");
    if (!btn) return;

    let carrito = leerCarrito();
    const p = carrito.find((x) => x.id === btn.dataset.id);
    if (!p) return;

    if (btn.dataset.accion === "sumar" && p.cantidad < p.stock) p.cantidad++;
    if (btn.dataset.accion === "restar" && p.cantidad > 1) p.cantidad--;
    if (btn.dataset.accion === "eliminar") carrito = carrito.filter((x) => x.id !== p.id);

    guardarCarrito(carrito);
    pintarCarrito();
});

function finalizarCompra() {
    alert("¡Gracias por tu compra! Esta es una demostración.");
    guardarCarrito([]);
    pintarCarrito();
}

actualizarContador();
pintarCarrito();
