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
});