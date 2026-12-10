// =====================================================================
//  INDICADOR DE SESIÓN - PC Descomponentes (lo cargan todas las páginas)
//  - La sesión de verdad la controla el servidor PHP (PHP/api.php).
//  - Aquí solo se recuerda en el navegador el nombre y el correo de quien
//    ha iniciado sesión (NUNCA la contraseña) para cambiar el botón
//    «Iniciar sesión» de la cabecera por «Mi cuenta».
//  - Con «Mantener mi sesión iniciada» se guarda en localStorage (dura
//    aunque cierres el navegador); si no, en sessionStorage.
// =====================================================================
const CLAVE_SESION = "sesionPCD";

function leerSesionCliente() {
    for (const almacen of [sessionStorage, localStorage]) {
        try {
            const usuario = JSON.parse(almacen.getItem(CLAVE_SESION));
            if (usuario && usuario.correo) return usuario;
        } catch (e) { /* dato corrupto: se ignora */ }
    }
    return null;
}

function guardarSesionCliente(usuario, recordar) {
    const datos = JSON.stringify({ nombre: usuario.nombre, correo: usuario.correo });
    sessionStorage.removeItem(CLAVE_SESION);
    localStorage.removeItem(CLAVE_SESION);
    (recordar ? localStorage : sessionStorage).setItem(CLAVE_SESION, datos);
    actualizarCabeceraSesion();
}

function borrarSesionCliente() {
    sessionStorage.removeItem(CLAVE_SESION);
    localStorage.removeItem(CLAVE_SESION);
    actualizarCabeceraSesion();
}

function actualizarCabeceraSesion() {
    const usuario = leerSesionCliente();
    document.querySelectorAll(".btn-sesion").forEach((boton) => {
        if (!boton.dataset.textoOriginal) boton.dataset.textoOriginal = boton.textContent.trim();
        boton.textContent = usuario ? "Mi cuenta" : boton.dataset.textoOriginal;
        if (usuario) boton.title = `Sesión iniciada: ${usuario.correo}`;
        else boton.removeAttribute("title");
    });
}

// Si se inicia o cierra sesión en otra pestaña, se actualiza también aquí
window.addEventListener("storage", (e) => {
    if (e.key === CLAVE_SESION || e.key === null) actualizarCabeceraSesion();
});

actualizarCabeceraSesion();
