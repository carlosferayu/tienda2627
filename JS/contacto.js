// =====================================================================
//  FORMULARIO DE CONTACTO - contacto.html
//  La web no tiene servidor de correo, así que, tras validar, se abre el
//  programa de correo del usuario con el mensaje ya escrito (mailto:)
//  dirigido al miembro del equipo elegido en «Enviar a».
//  Admite ?asunto=... en la URL para rellenar el asunto (lo usa el enlace
//  «¿Has olvidado tu contraseña?» del inicio de sesión).
// =====================================================================
(() => {
    const form = document.getElementById("formContacto");
    if (!form) return;

    const campos = {
        nombre: document.getElementById("nombre"),
        correo: document.getElementById("correo"),
        destinatario: document.getElementById("destinatario"),
        asunto: document.getElementById("asunto"),
        mensaje: document.getElementById("mensaje"),
    };

    // Asunto que llega por la URL (contacto.html?asunto=...)
    const asuntoUrl = new URLSearchParams(window.location.search).get("asunto");
    if (asuntoUrl) campos.asunto.value = asuntoUrl.slice(0, Number(campos.asunto.maxLength) || 120);

    // El navegador ya comprueba «required» y el formato del correo; aquí se
    // añade que no valgan los campos rellenos solo con espacios.
    function comprobarEspacios() {
        ["nombre", "asunto", "mensaje"].forEach((clave) => {
            const campo = campos[clave];
            campo.setCustomValidity(campo.value.trim() === "" ? "Este campo no puede estar vacío." : "");
        });
    }

    Object.values(campos).forEach((campo) => {
        campo.addEventListener("input", () => campo.setCustomValidity(""));
    });

    form.addEventListener("submit", (evento) => {
        evento.preventDefault();
        comprobarEspacios();
        if (!form.reportValidity()) return;

        const destino = campos.destinatario.value;
        const nombre = campos.nombre.value.trim();
        const correo = campos.correo.value.trim();
        const cuerpo = `${campos.mensaje.value.trim()}\n\n--\n${nombre} <${correo}>`;
        const enlace =
            `mailto:${destino}` +
            `?subject=${encodeURIComponent(campos.asunto.value.trim())}` +
            `&body=${encodeURIComponent(cuerpo)}`;

        mostrarToast(`Abriendo tu programa de correo para enviar el mensaje a ${destino}…`, 5000);
        window.location.href = enlace;
    });
})();
