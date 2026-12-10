// =====================================================================
//  RECUADRO DE BIENVENIDA - index.html
//  Se muestra la primera vez que se entra en la tienda en cada sesión
//  del navegador (no cada vez que se vuelve a la portada).
// =====================================================================
document.addEventListener("DOMContentLoaded", () => {
    const CLAVE_BIENVENIDA = "bienvenidaVistaPCD";
    const modal = document.getElementById("modalBienvenida");
    const btnEntrar = document.getElementById("btnEntrarBienvenida");
    const btnCerrarX = document.getElementById("cerrarXBienvenida");

    if (!modal) return;

    let yaVista = false;
    try {
        yaVista = sessionStorage.getItem(CLAVE_BIENVENIDA) === "1";
        sessionStorage.setItem(CLAVE_BIENVENIDA, "1");
    } catch (e) { /* navegación privada sin almacenamiento: se muestra siempre */ }
    if (yaVista) return;

    // Mostrar el recuadro al cargar la página
    modal.classList.add("activo");
    btnEntrar?.focus();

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
