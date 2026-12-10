<?php
// =====================================================================
//  USUARIOS - funciones compartidas por formulario.php y api.php
//
//  - Los usuarios se guardan en PHP/datos/usuarios.php en formato JSON.
//    La primera línea de ese fichero es código PHP que corta la ejecución:
//    aunque alguien lo pida desde el navegador, nunca verá su contenido.
//  - Las contraseñas NUNCA se guardan tal cual: se cifran con
//    password_hash() y se comprueban con password_verify().
//  - Funciona en PHP 7.4 o superior (XAMPP, php -S...).
// =====================================================================

// Este archivo solo se incluye desde otros; si se abre directamente, 404.
if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) {
    http_response_code(404);
    exit;
}

const FICHERO_USUARIOS = __DIR__ . '/datos/usuarios.php';
const PROTECCION_FICHERO = "<?php http_response_code(404); exit; ?>\n";
const MIN_CONTRASENA = 6;
const MAX_CONTRASENA = 72;                    // límite de bcrypt
const DURACION_RECORDAR = 60 * 60 * 24 * 30;  // 30 días
const COOKIE_CORREO = 'pc_descomp_correo';

/* ---------- Sesión ---------- */
function iniciarSesionSegura(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    ini_set('session.use_strict_mode', '1');
    ini_set('session.gc_maxlifetime', (string) DURACION_RECORDAR);
    session_set_cookie_params([
        'path'     => '/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure'   => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    ]);
    session_start();
}

function usuarioActual(): ?array
{
    return $_SESSION['usuario'] ?? null;
}

function iniciarSesionUsuario(array $usuario, bool $recordar): void
{
    session_regenerate_id(true); // evita el robo de sesión por fijación
    $_SESSION['usuario'] = ['nombre' => $usuario['nombre'], 'correo' => $usuario['correo']];
    $_SESSION['usuario_correo'] = $usuario['correo'];
    $_SESSION['autenticado'] = true;
    $_SESSION['recordar'] = $recordar;

    if ($recordar) {
        $opciones = [
            'expires'  => time() + DURACION_RECORDAR,
            'path'     => '/',
            'httponly' => true,
            'samesite' => 'Lax',
            'secure'   => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        ];
        setcookie(session_name(), session_id(), $opciones); // la sesión sobrevive al cerrar el navegador
        setcookie(COOKIE_CORREO, $usuario['correo'], $opciones); // para rellenar el correo la próxima vez
    }
}

function cerrarSesionUsuario(): void
{
    unset($_SESSION['usuario'], $_SESSION['usuario_correo'], $_SESSION['autenticado'], $_SESSION['recordar']);
    // Nuevo identificador de sesión; su cookie vuelve a ser de las que se
    // borran al cerrar el navegador (anula la de 30 días de «recordar»).
    session_regenerate_id(true);
}

/* ---------- Protección CSRF para los formularios de formulario.php ---------- */
function tokenCsrf(): string
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

function tokenCsrfValido($token): bool
{
    return is_string($token) && !empty($_SESSION['csrf']) && hash_equals($_SESSION['csrf'], $token);
}

/* ---------- Validación (devuelven ['campo' => 'mensaje']; vacío = correcto) ---------- */
function normalizarCorreo(string $correo): string
{
    return strtolower(trim($correo));
}

function validarLogin(string $correo, string $contrasena): array
{
    $errores = [];
    if ($correo === '') {
        $errores['correo'] = 'Introduce tu correo electrónico.';
    } elseif (!filter_var($correo, FILTER_VALIDATE_EMAIL)) {
        $errores['correo'] = 'El formato del correo electrónico no es válido.';
    }

    if ($contrasena === '') {
        $errores['contrasena'] = 'Introduce tu contraseña.';
    } elseif (strlen($contrasena) < MIN_CONTRASENA) {
        $errores['contrasena'] = 'La contraseña debe tener al menos ' . MIN_CONTRASENA . ' caracteres.';
    } elseif (strlen($contrasena) > MAX_CONTRASENA) {
        $errores['contrasena'] = 'La contraseña no puede superar ' . MAX_CONTRASENA . ' caracteres.';
    }
    return $errores;
}

function validarRegistro(string $nombre, string $correo, string $contrasena, string $confirmacion): array
{
    $errores = [];
    if ($nombre === '') {
        $errores['nombre'] = 'Introduce tu nombre.';
    } elseif (!preg_match("/^\\p{L}[\\p{L}\\p{M}\\s'.-]{1,59}$/u", $nombre)) {
        $errores['nombre'] = 'El nombre solo puede tener letras y espacios (2-60 caracteres).';
    }

    $errores += validarLogin($correo, $contrasena);

    if ($confirmacion === '') {
        $errores['confirmacion'] = 'Repite la contraseña.';
    } elseif ($confirmacion !== $contrasena) {
        $errores['confirmacion'] = 'Las contraseñas no coinciden.';
    }
    return $errores;
}

/* ---------- Almacén de usuarios ---------- */
function decodificarUsuarios(string $contenido): array
{
    if (strpos($contenido, PROTECCION_FICHERO) === 0) {
        $contenido = substr($contenido, strlen(PROTECCION_FICHERO));
    }
    $datos = json_decode($contenido, true);
    return is_array($datos) ? $datos : [];
}

function buscarUsuario(string $correo): ?array
{
    if (!is_file(FICHERO_USUARIOS)) {
        return null;
    }
    $usuarios = decodificarUsuarios((string) file_get_contents(FICHERO_USUARIOS));
    return $usuarios[$correo] ?? null;
}

function autenticarUsuario(string $correo, string $contrasena): ?array
{
    $usuario = buscarUsuario($correo);
    if ($usuario === null || !password_verify($contrasena, $usuario['hash'])) {
        return null;
    }
    return $usuario;
}

// Devuelve [] si se ha registrado o ['campo' => 'mensaje'] si no.
function registrarUsuario(string $nombre, string $correo, string $contrasena): array
{
    $carpeta = dirname(FICHERO_USUARIOS);
    if (!is_dir($carpeta) && !@mkdir($carpeta, 0770, true) && !is_dir($carpeta)) {
        return ['general' => 'No se ha podido crear la carpeta de datos (PHP/datos). Revisa los permisos.'];
    }

    // Se bloquea el fichero mientras se lee y se escribe para que dos
    // registros a la vez no se pisen.
    $fichero = @fopen(FICHERO_USUARIOS, 'c+');
    if ($fichero === false) {
        return ['general' => 'No se ha podido guardar el usuario. Revisa los permisos de PHP/datos.'];
    }
    flock($fichero, LOCK_EX);
    $usuarios = decodificarUsuarios((string) stream_get_contents($fichero));

    if (isset($usuarios[$correo])) {
        flock($fichero, LOCK_UN);
        fclose($fichero);
        return ['correo' => 'Ya existe una cuenta con ese correo electrónico.'];
    }

    $usuarios[$correo] = [
        'nombre' => $nombre,
        'correo' => $correo,
        'hash'   => password_hash($contrasena, PASSWORD_DEFAULT),
        'alta'   => date('c'),
    ];
    // JSON_HEX_TAG escribe < y > como \u003C y \u003E: ningún dato puede abrir una etiqueta <?php
    $json = json_encode($usuarios, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG);

    ftruncate($fichero, 0);
    rewind($fichero);
    $escrito = fwrite($fichero, PROTECCION_FICHERO . $json);
    fflush($fichero);
    flock($fichero, LOCK_UN);
    fclose($fichero);

    return $escrito === false ? ['general' => 'No se ha podido guardar el usuario.'] : [];
}

/* ---------- Utilidades ---------- */
function e(string $texto): string
{
    return htmlspecialchars($texto, ENT_QUOTES, 'UTF-8');
}
