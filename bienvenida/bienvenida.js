document.addEventListener("DOMContentLoaded", () => {
    const modal = document.getElementById("modalBienvenida");
    const btnEntrar = document.getElementById("btnEntrarBienvenida");
    const btnCerrarX = document.getElementById("cerrarXBienvenida");

    if (!modal) return;

    // Mostrar el recuadro al cargar la página
    modal.classList.add("activo");

    function cerrarModal() {
        modal.classList.remove("activo");
    }

    btnEntrar?.addEventListener("click", cerrarModal);
    btnCerrarX?.addEventListener("click", cerrarModal);

    // Cerrar al hacer clic en el fondo oscuro
    modal.addEventListener("click", (e) => {
        if (e.target === modal) {
            cerrarModal();
        }
    });

    // Cerrar con la tecla Escape
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modal.classList.contains("activo")) {
            cerrarModal();
        }
    });
    //  <!-- RECUADRO DE BIENVENIDA -->
    // <div id="modalBienvenida" class="modal-bienvenida" role="dialog" aria-modal="true" aria-labelledby="tituloBienvenida">
    //     <div class="modal-contenido">
    //         <button type="button" class="modal-cerrar-x" id="cerrarXBienvenida" aria-label="Cerrar mensaje">&times;</button>
    //         <h2 id="tituloBienvenida">¡Bienvenido a PCdescomponentes!</h2>
    //         <p>Explora nuestros componentes, configurador de PCs y ofertas exclusivas.</p>
    //         <button type="button" class="btn-bienvenida" id="btnEntrarBienvenida">Empezar a navegar</button>
    //     </div>
    // </div>
});