<?php
// =====================================================================
//  INICIO DE SESIÓN Y REGISTRO (versión servidor)
//  - GET  formulario.php                 -> formulario de login
//  - GET  formulario.php?vista=registro  -> además, formulario de registro
//  - POST accion=login | registro | logout
//  Tras un POST correcto se redirige (patrón POST/Redirect/GET) para que
//  al recargar la página no se reenvíe el formulario.
// =====================================================================
require __DIR__ . '/usuarios.php';
iniciarSesionSegura();

function redirigirConMensaje(string $mensaje): void
{
    $_SESSION['mensaje'] = $mensaje;
    header('Location: formulario.php', true, 303);
    exit;
}

$vista = (($_GET['vista'] ?? '') === 'registro') ? 'registro' : 'login';
$errores = [];
$erroresRegistro = [];
$correoPrevio = (string) ($_COOKIE[COOKIE_CORREO] ?? '');
$registroPrevio = ['nombre' => '', 'correo' => ''];
$recordarMarcado = false;

// Mensaje que deja la redirección anterior (se muestra una sola vez)
$mensaje = (string) ($_SESSION['mensaje'] ?? '');
unset($_SESSION['mensaje']);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $accion = (string) ($_POST['accion'] ?? 'login');

    if (!tokenCsrfValido($_POST['csrf'] ?? null)) {
        // Se conservan los datos escritos (nunca la contraseña) para no tener que repetirlos
        $aviso = 'El formulario ha caducado o no es válido. Vuelve a intentarlo.';
        if ($accion === 'registro') {
            $vista = 'registro';
            $erroresRegistro['general'] = $aviso;
            $registroPrevio = [
                'nombre' => trim((string) ($_POST['nombre'] ?? '')),
                'correo' => normalizarCorreo((string) ($_POST['correo'] ?? '')),
            ];
        } else {
            $errores['general'] = $aviso;
            $correoPrevio = normalizarCorreo((string) ($_POST['correo'] ?? ''));
            $recordarMarcado = !empty($_POST['recordar']);
        }
    } elseif ($accion === 'logout') {
        cerrarSesionUsuario();
        redirigirConMensaje('Has cerrado sesión correctamente.');
    } elseif ($accion === 'registro') {
        $vista = 'registro';
        $nombre = trim((string) ($_POST['nombre'] ?? ''));
        $correo = normalizarCorreo((string) ($_POST['correo'] ?? ''));
        $contrasena = (string) ($_POST['contrasena'] ?? '');
        $confirmacion = (string) ($_POST['confirmacion'] ?? '');
        $registroPrevio = ['nombre' => $nombre, 'correo' => $correo];

        $erroresRegistro = validarRegistro($nombre, $correo, $contrasena, $confirmacion);
        if (!$erroresRegistro) {
            $erroresRegistro = registrarUsuario($nombre, $correo, $contrasena);
        }
        if (!$erroresRegistro) {
            iniciarSesionUsuario(['nombre' => $nombre, 'correo' => $correo], false);
            redirigirConMensaje('¡Cuenta creada! Ya has iniciado sesión.');
        }
    } else {
        $correoPrevio = normalizarCorreo((string) ($_POST['correo'] ?? ''));
        $contrasena = (string) ($_POST['contrasena'] ?? '');
        $recordarMarcado = !empty($_POST['recordar']);

        $errores = validarLogin($correoPrevio, $contrasena);
        $usuarioValido = $errores ? null : autenticarUsuario($correoPrevio, $contrasena);
        if (!$errores && $usuarioValido === null) {
            // Mensaje genérico: no se dice si el correo existe o no
            $errores['general'] = 'Correo o contraseña incorrectos.';
        }
        if (!$errores) {
            iniciarSesionUsuario($usuarioValido, $recordarMarcado);
            redirigirConMensaje('Has iniciado sesión correctamente.');
        }
    }
}

$usuario = usuarioActual();
$csrf = tokenCsrf();
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>PC Descomponentes | <?= $usuario ? 'Mi cuenta' : 'Iniciar sesión' ?></title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="../CSS/estilos.css">
    <link rel="stylesheet" href="../CSS/formulario.css">
    <style>
        .error-texto {
            display: block;
            color: #dc2626;
            font-size: 0.85rem;
            margin-top: 0.35rem;
        }
        .campo-invalido {
            border-color: #dc2626 !important;
        }
    </style>
</head>
<body>

    <!-- MENÚ SUPERIOR (cabecera + categorías): se queda fijo arriba al hacer scroll (pantallas grandes) -->
    <div class="barra-superior">
    <header class="main-header">
        <div class="header-container">
            <a href="#top" class="logo" aria-label="PC Descomponentes - Ir al principio de la página">
                <img src="../IMG/Logos/logo-pcdescomponentes.png" alt="PC Descomponentes" width="138" height="44">
            </a>

            <nav class="nav-principal" aria-label="Navegación principal">
                <a href="../HTML/index.html">Inicio</a>
                <a href="../HTML/nosotros.html">Nosotros</a>
                <a href="../HTML/contacto.html">Contacto</a>
            </nav>

            <div class="acciones">
                <a href="formulario.php" class="btn-sesion" aria-current="page">Iniciar sesión</a>
                <a href="../HTML/carrito.html" class="btn-carrito" aria-label="Carrito de compras">
                    <img src="../IMG/Logos/carrito-de-compras.png" alt="" width="24" height="24">
                    <span class="carrito-contador" id="contadorCarrito">0</span>
                </a>
            </div>
        </div>
    </header>

    <!-- CATEGORÍAS DE PRODUCTOS -->
    <nav class="categorias" aria-label="Categorías de productos">
        <ul>
            <li>
                <a href="../HTML/index.html?categoria=componentes">Componentes</a>
                <ul>
                    <li><a href="../HTML/index.html?categoria=procesadores">Procesadores</a></li>
                    <li><a href="../HTML/index.html?categoria=tarjetas-graficas">Tarjetas gráficas</a></li>
                    <li><a href="../HTML/index.html?categoria=placas-base">Placas base</a></li>
                    <li><a href="../HTML/index.html?categoria=memoria-ram">Memoria RAM</a></li>
                    <li><a href="../HTML/index.html?categoria=almacenamiento">Almacenamiento</a></li>
                </ul>
            </li>
            <li><a href="../HTML/index.html?categoria=ordenadores">Ordenadores y portátiles</a></li>
            <li><a href="../HTML/index.html?categoria=perifericos">Periféricos</a></li>
            <li><a href="../HTML/index.html?categoria=monitores">Monitores</a></li>
            <li><a href="../HTML/index.html?categoria=gaming">Gaming</a></li>
            <li><a href="../HTML/index.html?categoria=configurador">Configurador PC</a></li>
            <li><a href="../HTML/index.html?categoria=ofertas" class="oferta">Ofertas</a></li>
        </ul>
    </nav>
    </div>


    <main class="main-content">
        <div class="auth-grid">

            <!-- Columna izquierda: login o datos de la sesión -->
            <section class="card login-card">
<?php if ($usuario): ?>
                <div class="card-header">
                    <h2>¡Hola, <?= e($usuario['nombre']) ?>!</h2>
                    <p>Ya puedes seguir comprando con tu cuenta de PC Descomponentes.</p>
                </div>

                <ul class="benefits-list">
<?php if ($mensaje !== ''): ?>
                    <li><span class="check-icon">✓</span> <?= e($mensaje) ?></li>
<?php endif; ?>
                    <li><span class="check-icon">✓</span> <span>Has iniciado sesión como <strong><?= e($usuario['correo']) ?></strong>.</span></li>
                </ul>

                <form action="formulario.php" method="post">
                    <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
                    <input type="hidden" name="accion" value="logout">
                    <button type="submit" class="btn btn-secondary">CERRAR SESIÓN</button>
                </form>
<?php else: ?>
                <div class="card-header">
                    <h2>¡Bienvenido de nuevo!</h2>
                    <p>Accede a tu cuenta para disfrutar de todas las ventajas de PC Descomponentes.</p>
                </div>

<?php if ($mensaje !== ''): ?>
                <ul class="benefits-list">
                    <li><span class="check-icon">✓</span> <?= e($mensaje) ?></li>
                </ul>
<?php endif; ?>

                <form class="login-form" id="formLogin" action="formulario.php" method="post" novalidate>
                    <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
                    <input type="hidden" name="accion" value="login">
                    <fieldset>
                        <legend>Iniciar sesión</legend>

                        <div class="form-group">
                            <label for="correo">Correo electrónico</label>
                            <input
                                type="email"
                                id="correo"
                                name="correo"
                                placeholder="ejemplo@correo.com"
                                value="<?= e($correoPrevio) ?>"
                                class="<?= isset($errores['correo']) ? 'campo-invalido' : '' ?>"
                                autocomplete="email"
                                required
<?php if ($vista === 'login'): ?>
                                autofocus
<?php endif; ?>
                            >
                            <span class="error-texto" id="errorCorreo"><?= e($errores['correo'] ?? '') ?></span>
                        </div>

                        <div class="form-group">
                            <label for="contrasena">Contraseña</label>
                            <input
                                type="password"
                                id="contrasena"
                                name="contrasena"
                                placeholder="Introduce tu contraseña"
                                class="<?= isset($errores['contrasena']) ? 'campo-invalido' : '' ?>"
                                autocomplete="current-password"
                                required
                            >
                            <span class="error-texto" id="errorContrasena"><?= e($errores['contrasena'] ?? '') ?></span>
                        </div>

                        <div class="form-options">
                            <label class="checkbox-label" for="recordar">
                                <input
                                    type="checkbox"
                                    id="recordar"
                                    name="recordar"
                                    value="1"
                                    <?= $recordarMarcado ? 'checked' : '' ?>
                                >
                                <span>Mantener mi sesión iniciada</span>
                            </label>
                            <a href="../HTML/contacto.html?asunto=Recuperar%20contrase%C3%B1a" class="forgot-link">¿Has olvidado tu contraseña?</a>
                        </div>

                        <button type="submit" class="btn btn-primary">INICIAR SESIÓN</button>
                        <span class="error-texto" id="errorLogin" role="alert"><?= e($errores['general'] ?? '') ?></span>
                    </fieldset>
                </form>
<?php endif; ?>
            </section>

            <!-- Columna derecha: registro y beneficios -->
            <section class="card register-card">
                <div class="card-header">
                    <h3><?= $usuario ? 'Ventajas de tu cuenta' : '¿Todavía no tienes una cuenta?' ?></h3>
                    <p><?= $usuario ? 'Como cliente de <strong>PC Descomponentes</strong> disfrutas de:' : 'Regístrate en <strong>PC Descomponentes</strong> y disfruta de:' ?></p>
                </div>

                <ul class="benefits-list">
                    <li><span class="check-icon">✓</span> Seguimiento en tiempo real de tus pedidos.</li>
                    <li><span class="check-icon">✓</span> Ofertas exclusivas y descuentos flash para clientes.</li>
                    <li><span class="check-icon">✓</span> Listas de deseos y configuraciones personalizadas.</li>
                    <li><span class="check-icon">✓</span> Historial completo de compras y facturas.</li>
                    <li><span class="check-icon">✓</span> Gestión rápida de tus datos y garantías.</li>
                </ul>

<?php if ($usuario): ?>
                <div class="register-action">
                    <a href="../HTML/index.html" class="btn btn-primary">IR A LA TIENDA</a>
                </div>
<?php elseif ($vista === 'registro'): ?>
                <form class="login-form" id="registro" action="formulario.php?vista=registro" method="post">
                    <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
                    <input type="hidden" name="accion" value="registro">
                    <fieldset>
                        <legend>Crear una cuenta</legend>

                        <div class="form-group">
                            <label for="regNombre">Nombre</label>
                            <input type="text" id="regNombre" name="nombre" placeholder="Tu nombre"
                                value="<?= e($registroPrevio['nombre']) ?>"
                                class="<?= isset($erroresRegistro['nombre']) ? 'campo-invalido' : '' ?>"
                                autocomplete="name" minlength="2" maxlength="60" required autofocus>
                            <span class="error-texto"><?= e($erroresRegistro['nombre'] ?? '') ?></span>
                        </div>

                        <div class="form-group">
                            <label for="regCorreo">Correo electrónico</label>
                            <input type="email" id="regCorreo" name="correo" placeholder="ejemplo@correo.com"
                                value="<?= e($registroPrevio['correo']) ?>"
                                class="<?= isset($erroresRegistro['correo']) ? 'campo-invalido' : '' ?>"
                                autocomplete="email" required>
                            <span class="error-texto"><?= e($erroresRegistro['correo'] ?? '') ?></span>
                        </div>

                        <div class="form-group">
                            <label for="regContrasena">Contraseña</label>
                            <input type="password" id="regContrasena" name="contrasena" placeholder="Mínimo <?= MIN_CONTRASENA ?> caracteres"
                                class="<?= isset($erroresRegistro['contrasena']) ? 'campo-invalido' : '' ?>"
                                autocomplete="new-password" minlength="<?= MIN_CONTRASENA ?>" maxlength="<?= MAX_CONTRASENA ?>" required>
                            <span class="error-texto"><?= e($erroresRegistro['contrasena'] ?? '') ?></span>
                        </div>

                        <div class="form-group">
                            <label for="regConfirmacion">Repite la contraseña</label>
                            <input type="password" id="regConfirmacion" name="confirmacion" placeholder="Vuelve a escribirla"
                                class="<?= isset($erroresRegistro['confirmacion']) ? 'campo-invalido' : '' ?>"
                                autocomplete="new-password" maxlength="<?= MAX_CONTRASENA ?>" required>
                            <span class="error-texto"><?= e($erroresRegistro['confirmacion'] ?? '') ?></span>
                        </div>

                        <button type="submit" class="btn btn-primary">CREAR CUENTA</button>
                        <span class="error-texto" role="alert"><?= e($erroresRegistro['general'] ?? '') ?></span>
                    </fieldset>
                </form>
<?php else: ?>
                <div class="register-action">
                    <a href="formulario.php?vista=registro#registro" class="btn btn-secondary">CREAR UNA CUENTA</a>
                </div>
<?php endif; ?>
            </section>

        </div>

        <!-- Barra de confianza -->
        <section class="trust-banner">
            <h3>Compra con total confianza</h3>
            <div class="trust-grid">
                <div class="trust-item"><span class="trust-icon">🔒</span><p>Pago 100% seguro y protegido</p></div>
                <div class="trust-item"><span class="trust-icon">🚚</span><p>Envíos rápidos en 24/48h</p></div>
                <div class="trust-item"><span class="trust-icon">🛠️</span><p>Asesoramiento especializado</p></div>
                <div class="trust-item"><span class="trust-icon">💻</span><p>Los mejores componentes al mejor precio</p></div>
            </div>
        </section>
    </main>

    <!-- PIE DE PÁGINA -->
    <footer class="main-footer">
        <div class="footer-container">
            <p class="footer-brand"><a href="../MiniJuego/pingpong.html" class="footer-marca"><strong>PC DESCOMPONENTES</strong></a> — Tu tecnología, tus reglas.</p>
            <nav class="footer-nav" aria-label="Enlaces legales">
                <a href="../HTML/legal.html#privacidad">Política de privacidad</a>
                <span>•</span>
                <a href="../HTML/legal.html#condiciones">Condiciones de uso</a>
                <span>•</span>
                <a href="../HTML/contacto.html">Ayuda y contacto</a>
            </nav>
            <p class="copyright">&copy; 2026 PC Descomponentes. Todos los derechos reservados.</p>
        </div>
    </footer>

    <script src="../JS/carrito.js"></script>
    <script src="../JS/sesion.js"></script>
    <script src="../JS/menu.js"></script>
    <script>
        // Cabecera «Mi cuenta» en todas las páginas: se sincroniza con la sesión de PHP
<?php if ($usuario): ?>
        guardarSesionCliente(<?= json_encode($usuario, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>, <?= !empty($_SESSION['recordar']) ? 'true' : 'false' ?>);
<?php else: ?>
        borrarSesionCliente();
<?php endif; ?>

        // Validación en el navegador del login (el servidor vuelve a validar siempre)
        const formLogin = document.getElementById('formLogin');
        if (formLogin) {
            const inputCorreo = document.getElementById('correo');
            const inputContrasena = document.getElementById('contrasena');
            const errorCorreo = document.getElementById('errorCorreo');
            const errorContrasena = document.getElementById('errorContrasena');

            function marcarError(input, spanError, mensaje) {
                spanError.textContent = mensaje;
                input.classList.toggle('campo-invalido', Boolean(mensaje));
            }

            formLogin.addEventListener('submit', (evento) => {
                let valido = true;

                const correo = inputCorreo.value.trim();
                const patronEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

                if (correo === '') {
                    marcarError(inputCorreo, errorCorreo, 'Introduce tu correo electrónico.');
                    valido = false;
                } else if (!patronEmail.test(correo)) {
                    marcarError(inputCorreo, errorCorreo, 'Introduce un correo válido (ej. usuario@dominio.com).');
                    valido = false;
                } else {
                    marcarError(inputCorreo, errorCorreo, '');
                }

                const contrasena = inputContrasena.value;
                if (contrasena === '') {
                    marcarError(inputContrasena, errorContrasena, 'Introduce tu contraseña.');
                    valido = false;
                } else if (contrasena.length < <?= MIN_CONTRASENA ?>) {
                    marcarError(inputContrasena, errorContrasena, 'La contraseña debe tener al menos <?= MIN_CONTRASENA ?> caracteres.');
                    valido = false;
                } else {
                    marcarError(inputContrasena, errorContrasena, '');
                }

                if (!valido) {
                    evento.preventDefault();
                    (inputCorreo.classList.contains('campo-invalido') ? inputCorreo : inputContrasena).focus();
                }
            });
        }
    </script>
</body>
</html>
