const rangoPrecio = document.getElementById('rangoPrecio');
const precioActual = document.getElementById('precioActual');
const btnLimpiar = document.querySelector('.btn-limpiar-filtros');

function filtrarPorPrecio() {
    if (!rangoPrecio) return;

    const maxPrecio = Number(rangoPrecio.value);
    const cartas = document.querySelectorAll('.contenedorCartas .carta');

    cartas.forEach((carta) => {
        const textoPrecio = carta.querySelector('.precio span')?.textContent || '0';
        const precioNum = parseFloat(textoPrecio.replace('€', '').replace(',', '.'));

        carta.style.display = precioNum <= maxPrecio ? '' : 'none';
    });
}

if (rangoPrecio && precioActual) {
    precioActual.textContent = `${rangoPrecio.value}€`;

    rangoPrecio.addEventListener('input', () => {
        precioActual.textContent = `${rangoPrecio.value}€`;
        filtrarPorPrecio();
    });

    filtrarPorPrecio();
}

btnLimpiar?.addEventListener('click', () => {
    if (!rangoPrecio || !precioActual) return;

    rangoPrecio.value = '10000';
    precioActual.textContent = `${rangoPrecio.value}€`;
    document.querySelectorAll('.filtros-sidebar input[type="checkbox"]').forEach((cb) => {
        cb.checked = false;
    });
    filtrarPorPrecio();
});