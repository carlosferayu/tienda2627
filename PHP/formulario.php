<?php
session_start();

$errores = [];
$loginCorrecto = false;
$correoPrevio = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $correoPrevio = trim($_POST['correo'] ?? '');
    $contrasena   = $_POST['contrasena'] ?? '';
    $recordar     = isset($_POST['recordar']);

    // Validar correo
    if ($correoPrevio === '') {
        $errores['correo'] = 'Introduce tu correo electrónico.';
    } elseif (!filter_var($correoPrevio, FILTER_VALIDATE_EMAIL)) {
        $errores['correo'] = 'El formato del correo electrónico no es válido.';
    }

    // Validar contraseña
    if ($contrasena === '') {
        $errores['contrasena'] = 'Introduce tu contraseña.';
    } elseif (strlen($contrasena) < 6) {
        $errores['contrasena'] = 'La contraseña debe tener al menos 6 caracteres.';
    }

    // Si pasa la validación de formato, verificar credenciales en BD (ejemplo ilustrativo)
    if (empty($errores)) {
        // Aquí consultarías con PDO usando password_verify($contrasena, $hashBD)
        $_SESSION['usuario_correo'] = $correoPrevio;
        $_SESSION['autenticado'] = true;

        if ($recordar) {
            setcookie('pc_descomp_correo', $correoPrevio, [
                'expires'  => time() + 60 * 60 * 24 * 30,
                'path'     => '/',
                'httponly' => true,
                'samesite' => 'Lax',
            ]);
        }

        $loginCorrecto = true;
    }
} elseif (!empty($_COOKIE['pc_descomp_correo'])) {
    $correoPrevio = $_COOKIE['pc_descomp_correo'];
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>PC Descomponentes | Iniciar sesión</title>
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

    <!-- CABECERA -->
    <header class="main-header">
        <div class="header-container">
            <a href="../HTML/index.html" class="logo" aria-label="PC Descomponentes - Inicio">
                <img src="../IMG/logo-pcdescomponentes.png" alt="PC Descomponentes" width="138" height="44">
            </a>

            <nav class="nav-principal" aria-label="Navegación principal">
                <a href="../HTML/index.html">Inicio</a>
                <a href="../HTML/nosotros.html">Nosotros</a>
                <a href="#">Contacto</a>
            </nav>

            <div class="acciones">
                <a href="formulario.php" class="btn-sesion">Iniciar sesión</a>
                <a href="../HTML/carrito.html" class="btn-carrito" aria-label="Carrito de compras">
                    <img src="../IMG/carrito-de-compras.png" alt="" width="24" height="24">
                    <span class="carrito-contador" id="contadorCarrito">0</span>
                </a>
            </div>
        </div>
    </header>

    <!-- CATEGORÍAS DE PRODUCTOS -->
    <nav class="categorias" aria-label="Categorías de productos">
        <ul>
            <li>
                <a href="#">Componentes</a>
                <ul>
                    <li><a href="#">Procesadores</a></li>
                    <li><a href="#">Tarjetas gráficas</a></li>
                    <li><a href="#">Placas base</a></li>
                    <li><a href="#">Memoria RAM</a></li>
                    <li><a href="#">Almacenamiento</a></li>
                </ul>
            </li>
            <li><a href="#">Ordenadores y portátiles</a></li>
            <li><a href="#">Periféricos</a></li>
            <li><a href="#">Monitores</a></li>
            <li><a href="#">Gaming</a></li>
            <li><a href="#">Configurador PC</a></li>
            <li><a href="#" class="oferta">Ofertas</a></li>
        </ul>
    </nav>

    <main class="main-content">
        <div class="auth-grid">

            <!-- Columna izquierda: formulario de login -->
            <section class="card login-card">
                <div class="card-header">
                    <h2>¡Bienvenido de nuevo!</h2>
                    <p>Accede a tu cuenta para disfrutar de todas las ventajas de PC Descomponentes.</p>
                </div>

                <form class="login-form" id="formLogin" action="" method="post" novalidate>
                    <fieldset>
                        <legend>Iniciar sesión</legend>

                        <div class="form-group">
                            <label for="correo">Correo electrónico</label>
                            <input
                                type="email"
                                id="correo"
                                name="correo"
                                placeholder="ejemplo@correo.com"
                                value="<?= htmlspecialchars($correoPrevio, ENT_QUOTES, 'UTF-8') ?>"
                                class="<?= isset($errores['correo']) ? 'campo-invalido' : '' ?>"
                                required
                                autofocus
                            >
                            <span class="error-texto" id="errorCorreo">
                                <?= htmlspecialchars($errores['correo'] ?? '', ENT_QUOTES, 'UTF-8') ?>
                            </span>
                        </div>

                        <div class="form-group">
                            <label for="contrasena">Contraseña</label>
                            <input
                                type="password"
                                id="contrasena"
                                name="contrasena"
                                placeholder="Introduce tu contraseña"
                                class="<?= isset($errores['contrasena']) ? 'campo-invalido' : '' ?>"
                                required
                            >
                            <span class="error-texto" id="errorContrasena">
                                <?= htmlspecialchars($errores['contrasena'] ?? '', ENT_QUOTES, 'UTF-8') ?>
                            </span>
                        </div>

                        <div class="form-options">
                            <label class="checkbox-label" for="recordar">
                                <input
                                    type="checkbox"
                                    id="recordar"
                                    name="recordar"
                                    <?= isset($_POST['recordar']) ? 'checked' : '' ?>
                                >
                                <span>Mantener mi sesión iniciada</span>
                            </label>
                            <a href="#" class="forgot-link">¿Has olvidado tu contraseña?</a>
                        </div>

                        <button type="submit" class="btn btn-primary">INICIAR SESIÓN</button>
                    </fieldset>
                </form>
            </section>

            <!-- Columna derecha: registro y beneficios -->
            <section class="card register-card">
                <div class="card-header">
                    <h3>¿Todavía no tienes una cuenta?</h3>
                    <p>Regístrate en <strong>PC Descomponentes</strong> y disfruta de:</p>
                </div>

                <ul class="benefits-list">
                    <li><span class="check-icon">✓</span> Seguimiento en tiempo real de tus pedidos.</li>
                    <li><span class="check-icon">✓</span> Ofertas exclusivas y descuentos flash para clientes.</li>
                    <li><span class="check-icon">✓</span> Listas de deseos y configuraciones personalizadas.</li>
                    <li><span class="check-icon">✓</span> Historial completo de compras y facturas.</li>
                    <li><span class="check-icon">✓</span> Gestión rápida de tus datos y garantías.</li>
                </ul>

                <div class="register-action">
                    <a href="#" class="btn btn-secondary">CREAR UNA CUENTA</a>
                </div>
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
            <p class="footer-brand"><strong>PC DESCOMPONENTES</strong> — Tu tecnología, tus reglas.</p>
            <nav class="footer-nav" aria-label="Enlaces legales">
                <a href="#">Política de privacidad</a>
                <span>•</span>
                <a href="#">Condiciones de uso</a>
                <span>•</span>
                <a href="#">Ayuda y contacto</a>
            </nav>
            <p class="copyright">&copy; 2026 PC Descomponentes. Todos los derechos reservados.</p>
        </div>
    </footer>

    <script src="../JS/carrito.js"></script>
    <script>
        const formLogin = document.getElementById('formLogin');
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
            } else if (contrasena.length < 6) {
                marcarError(inputContrasena, errorContrasena, 'La contraseña debe tener al menos 6 caracteres.');
                valido = false;
            } else {
                marcarError(inputContrasena, errorContrasena, '');
            }

            if (!valido) {
                evento.preventDefault();
                console.warn('Envío detenido en JS: hay campos inválidos.');
            }
        });

        <?php if ($loginCorrecto): ?>
        document.addEventListener('DOMContentLoaded', () => {
            alert('Sesión validada para <?= htmlspecialchars($_SESSION['usuario_correo'] ?? '', ENT_QUOTES, 'UTF-8') ?>.');
            // Aquí puedes disparar otra acción en JS, como redirigir a index.html o actualizar el header
        });
        <?php endif; ?>
    </script>
</body>
</html>