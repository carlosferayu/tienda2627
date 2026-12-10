// =====================================================================
//  LOGIN Y REGISTRO - formulario.html
//  1. Valida los campos en el navegador (al salir del campo y al enviar).
//  2. Si todo es correcto, envía los datos al backend PHP (../PHP/api.php)
//     con fetch y muestra la respuesta del servidor.
//  3. Si no hay servidor PHP (GitHub Pages, Live Server, doble clic...)
//     avisa de que esta parte necesita PHP.
//  Va dentro de una función que se ejecuta sola para que sus constantes
//  no choquen con las de carrito.js (todas comparten el ámbito global).
// =====================================================================
(() => {
    const URL_API = "../PHP/api.php";
    const PATRON_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const MIN_CONTRASENA = 6;
    const MAX_CONTRASENA = 72; // límite de password_hash (bcrypt)
    const SIN_SERVIDOR =
        "No se ha podido conectar con el servidor de usuarios (PHP). Para iniciar sesión o registrarte abre la tienda desde un servidor con PHP, por ejemplo XAMPP o «php -S localhost:8000».";

    /* ---------- Referencias al DOM ---------- */
    const formLogin = document.getElementById("formLogin");
    const inputCorreo = document.getElementById("correo");
    const inputContrasena = document.getElementById("contrasena");
    const checkRecordar = document.getElementById("recordar");
    const errorCorreo = document.getElementById("errorCorreo");
    const errorContrasena = document.getElementById("errorContrasena");
    const errorLogin = document.getElementById("errorLogin");

    const formRegistro = document.getElementById("formRegistro");
    const btnMostrarRegistro = document.getElementById("btnMostrarRegistro");
    const accionRegistro = document.getElementById("accionRegistro");
    const errorRegistro = document.getElementById("errorRegistro");
    const camposRegistro = {
        nombre: [document.getElementById("regNombre"), document.getElementById("errorRegNombre")],
        correo: [document.getElementById("regCorreo"), document.getElementById("errorRegCorreo")],
        contrasena: [document.getElementById("regContrasena"), document.getElementById("errorRegContrasena")],
        confirmacion: [document.getElementById("regConfirmacion"), document.getElementById("errorRegConfirmacion")],
    };

    const panelSesion = document.getElementById("panelSesion");
    const correoSesion = document.getElementById("correoSesion");
    const tituloLogin = document.getElementById("tituloLogin");
    const textoLogin = document.getElementById("textoLogin");
    const btnCerrarSesion = document.getElementById("btnCerrarSesion");
    const tituloRegistro = document.getElementById("tituloRegistro");
    const textoRegistro = document.getElementById("textoRegistro");
    const tituloOriginal = tituloLogin.textContent;
    const textoOriginal = textoLogin.textContent;
    const tituloRegistroOriginal = tituloRegistro.textContent;
    const textoRegistroOriginal = textoRegistro.innerHTML;

    /* ---------- Mensajes de validación (cadena vacía = correcto) ---------- */
    function mensajeCorreo(valor) {
        const correo = valor.trim();
        if (correo === "") return "Introduce tu correo electrónico.";
        if (!PATRON_EMAIL.test(correo)) return "Introduce un correo válido (ej. usuario@dominio.com).";
        return "";
    }

    function mensajeContrasena(valor) {
        if (valor === "") return "Introduce tu contraseña.";
        if (valor.length < MIN_CONTRASENA) return `La contraseña debe tener al menos ${MIN_CONTRASENA} caracteres.`;
        if (valor.length > MAX_CONTRASENA) return `La contraseña no puede superar ${MAX_CONTRASENA} caracteres.`;
        return "";
    }

    function mensajeNombre(valor) {
        const nombre = valor.trim();
        if (nombre === "") return "Introduce tu nombre.";
        if (!/^[\p{L}][\p{L}\p{M}\s'.-]{1,59}$/u.test(nombre)) return "El nombre solo puede tener letras y espacios (2-60 caracteres).";
        return "";
    }

    function mensajeConfirmacion(valor) {
        if (valor === "") return "Repite la contraseña.";
        if (valor !== camposRegistro.contrasena[0].value) return "Las contraseñas no coinciden.";
        return "";
    }

    /* ---------- Utilidades de validación ---------- */
    function marcarError(input, spanError, mensaje) {
        spanError.textContent = mensaje;
        input.classList.toggle("campo-invalido", Boolean(mensaje));
        input.setAttribute("aria-invalid", mensaje ? "true" : "false");
    }

    function validarCampo(input, spanError, obtenerMensaje) {
        const mensaje = obtenerMensaje(input.value);
        marcarError(input, spanError, mensaje);
        return mensaje === "";
    }

    // Valida al salir del campo y, si ya tenía error, mientras se escribe
    function validarEnVivo(input, spanError, obtenerMensaje) {
        input.addEventListener("blur", () => validarCampo(input, spanError, obtenerMensaje));
        input.addEventListener("input", () => {
            if (input.classList.contains("campo-invalido")) validarCampo(input, spanError, obtenerMensaje);
        });
    }

    // Valida una lista [input, span, funcion] y devuelve el primer input con error (o null)
    function validarTodos(lista) {
        let primerInvalido = null;
        lista.forEach(([input, span, funcion]) => {
            if (!validarCampo(input, span, funcion) && !primerInvalido) primerInvalido = input;
        });
        return primerInvalido;
    }

    // Pinta los errores que devuelve el servidor: { campo: "mensaje", general: "mensaje" }
    function mostrarErroresServidor(errores, campos, spanGeneral) {
        Object.entries(errores || {}).forEach(([campo, mensaje]) => {
            if (campos[campo]) marcarError(campos[campo][0], campos[campo][1], mensaje);
        });
        spanGeneral.textContent = (errores && errores.general) || "";
    }

    /* ---------- Comunicación con el servidor ---------- */
    async function llamarApi(accion, datos) {
        const opciones = { headers: { "X-Requested-With": "fetch", Accept: "application/json" } };
        let url = `${URL_API}?accion=${encodeURIComponent(accion)}`;
        if (datos) {
            const cuerpo = new FormData();
            cuerpo.append("accion", accion);
            Object.entries(datos).forEach(([clave, valor]) => cuerpo.append(clave, valor));
            opciones.method = "POST";
            opciones.body = cuerpo;
            url = URL_API;
        }

        let respuesta;
        try {
            respuesta = await fetch(url, opciones);
        } catch (e) {
            throw new Error(SIN_SERVIDOR); // sin red o abierto con file://
        }
        // GitHub Pages o Live Server devuelven HTML o el propio .php, no JSON
        if (!(respuesta.headers.get("Content-Type") || "").includes("application/json")) {
            throw new Error(SIN_SERVIDOR);
        }
        try {
            return await respuesta.json();
        } catch (e) {
            throw new Error("El servidor ha respondido con un error inesperado. Inténtalo de nuevo.");
        }
    }

    async function enviarFormulario(form, accion, datos, campos, spanGeneral) {
        const boton = form.querySelector('button[type="submit"]');
        boton.disabled = true;
        spanGeneral.textContent = "";
        try {
            const respuesta = await llamarApi(accion, datos);
            if (!respuesta.ok) mostrarErroresServidor(respuesta.errores, campos, spanGeneral);
            return respuesta;
        } catch (error) {
            spanGeneral.textContent = error.message;
            return { ok: false };
        } finally {
            boton.disabled = false;
        }
    }

    /* ---------- Estado de la página: con o sin sesión ---------- */
    function mostrarConSesion(usuario) {
        tituloLogin.textContent = `¡Hola, ${usuario.nombre}!`;
        textoLogin.textContent = "Ya puedes seguir comprando con tu cuenta de PC Descomponentes.";
        correoSesion.textContent = usuario.correo;
        tituloRegistro.textContent = "Ventajas de tu cuenta";
        textoRegistro.textContent = "Como cliente de PC Descomponentes disfrutas de:";
        panelSesion.hidden = false;
        formLogin.hidden = true;
        formRegistro.hidden = true;
        accionRegistro.hidden = true;
    }

    function mostrarSinSesion() {
        tituloLogin.textContent = tituloOriginal;
        textoLogin.textContent = textoOriginal;
        tituloRegistro.textContent = tituloRegistroOriginal;
        textoRegistro.innerHTML = textoRegistroOriginal; // texto fijo del propio HTML
        panelSesion.hidden = true;
        formLogin.hidden = false;
        accionRegistro.hidden = !formRegistro.hidden;
    }

    /* ---------- Login ---------- */
    validarEnVivo(inputCorreo, errorCorreo, mensajeCorreo);
    validarEnVivo(inputContrasena, errorContrasena, mensajeContrasena);

    formLogin.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        const primerInvalido = validarTodos([
            [inputCorreo, errorCorreo, mensajeCorreo],
            [inputContrasena, errorContrasena, mensajeContrasena],
        ]);
        if (primerInvalido) {
            primerInvalido.focus();
            return;
        }

        const recordar = checkRecordar.checked;
        const respuesta = await enviarFormulario(
            formLogin,
            "login",
            { correo: inputCorreo.value.trim(), contrasena: inputContrasena.value, recordar: recordar ? "1" : "" },
            { correo: [inputCorreo, errorCorreo], contrasena: [inputContrasena, errorContrasena] },
            errorLogin
        );
        if (respuesta.ok) {
            formLogin.reset();
            guardarSesionCliente(respuesta.usuario, recordar);
            mostrarConSesion(respuesta.usuario);
            mostrarToast(`¡Hola, ${respuesta.usuario.nombre}! Has iniciado sesión.`);
        }
    });

    /* ---------- Registro ---------- */
    const listaRegistro = [
        [...camposRegistro.nombre, mensajeNombre],
        [...camposRegistro.correo, mensajeCorreo],
        [...camposRegistro.contrasena, mensajeContrasena],
        [...camposRegistro.confirmacion, mensajeConfirmacion],
    ];
    listaRegistro.forEach(([input, span, funcion]) => validarEnVivo(input, span, funcion));

    btnMostrarRegistro.addEventListener("click", (evento) => {
        evento.preventDefault();
        formRegistro.hidden = false;
        accionRegistro.hidden = true;
        camposRegistro.nombre[0].focus();
    });

    formRegistro.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        const primerInvalido = validarTodos(listaRegistro);
        if (primerInvalido) {
            primerInvalido.focus();
            return;
        }

        const respuesta = await enviarFormulario(
            formRegistro,
            "registro",
            {
                nombre: camposRegistro.nombre[0].value.trim(),
                correo: camposRegistro.correo[0].value.trim(),
                contrasena: camposRegistro.contrasena[0].value,
                confirmacion: camposRegistro.confirmacion[0].value,
            },
            camposRegistro,
            errorRegistro
        );
        if (respuesta.ok) {
            formRegistro.reset();
            guardarSesionCliente(respuesta.usuario, false);
            mostrarConSesion(respuesta.usuario);
            mostrarToast(`¡Cuenta creada! Bienvenido, ${respuesta.usuario.nombre}.`);
        }
    });

    /* ---------- Cerrar sesión ---------- */
    btnCerrarSesion.addEventListener("click", async () => {
        btnCerrarSesion.disabled = true;
        try {
            await llamarApi("logout", {});
        } catch (e) {
            /* Sin servidor no hay sesión que cerrar: basta con olvidarla aquí */
        }
        btnCerrarSesion.disabled = false;
        borrarSesionCliente();
        mostrarSinSesion();
        mostrarToast("Has cerrado sesión.");
    });

    /* ---------- Al cargar: ¿hay sesión? ---------- */
    const usuarioGuardado = leerSesionCliente();
    if (usuarioGuardado) mostrarConSesion(usuarioGuardado);

    // El servidor manda: si su sesión caducó (o se abrió en formulario.php) se sincroniza
    llamarApi("sesion")
        .then((respuesta) => {
            if (respuesta.usuario) {
                guardarSesionCliente(respuesta.usuario, Boolean(respuesta.recordar));
                mostrarConSesion(respuesta.usuario);
            } else if (usuarioGuardado) {
                borrarSesionCliente();
                mostrarSinSesion();
            }
        })
        .catch(() => { /* sin PHP: se mantiene lo que diga el navegador */ });
})();
