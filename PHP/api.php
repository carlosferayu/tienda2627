<?php
// =====================================================================
//  API DE USUARIOS (JSON) - la usa JS/login.js desde formulario.html
//
//  GET  api.php?accion=sesion            -> ¿quién ha iniciado sesión?
//  POST accion=login     (correo, contrasena, recordar)
//  POST accion=registro  (nombre, correo, contrasena, confirmacion)
//  POST accion=logout
//
//  Respuesta: { "ok": true|false, "usuario": {...}, "errores": {...} }
//  Las peticiones POST deben llevar la cabecera «X-Requested-With: fetch».
//  Un formulario de otra web no puede añadirla, así que sirve de
//  protección contra CSRF.
// =====================================================================
require __DIR__ . '/usuarios.php';

ini_set('display_errors', '0'); // un aviso de PHP rompería el JSON
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
iniciarSesionSegura();

function responder(array $datos, int $codigo = 200): void
{
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$accion = (string) ($metodo === 'POST' ? ($_POST['accion'] ?? '') : ($_GET['accion'] ?? ''));

if ($metodo === 'GET' && $accion === 'sesion') {
    responder(['ok' => true, 'usuario' => usuarioActual(), 'recordar' => !empty($_SESSION['recordar'])]);
}

if ($metodo !== 'POST') {
    header('Allow: POST');
    responder(['ok' => false, 'errores' => ['general' => 'Método no permitido.']], 405);
}

if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'fetch') {
    responder(['ok' => false, 'errores' => ['general' => 'Petición no válida.']], 403);
}

switch ($accion) {
    case 'login':
        $correo = normalizarCorreo((string) ($_POST['correo'] ?? ''));
        $contrasena = (string) ($_POST['contrasena'] ?? '');

        $errores = validarLogin($correo, $contrasena);
        $usuario = $errores ? null : autenticarUsuario($correo, $contrasena);
        if (!$errores && $usuario === null) {
            // Mensaje genérico: no se dice si el correo existe o no
            $errores['general'] = 'Correo o contraseña incorrectos.';
        }
        if ($errores) {
            responder(['ok' => false, 'errores' => $errores], 422);
        }

        iniciarSesionUsuario($usuario, !empty($_POST['recordar']));
        responder(['ok' => true, 'usuario' => usuarioActual()]);
        break;

    case 'registro':
        $nombre = trim((string) ($_POST['nombre'] ?? ''));
        $correo = normalizarCorreo((string) ($_POST['correo'] ?? ''));
        $contrasena = (string) ($_POST['contrasena'] ?? '');
        $confirmacion = (string) ($_POST['confirmacion'] ?? '');

        $errores = validarRegistro($nombre, $correo, $contrasena, $confirmacion);
        if (!$errores) {
            $errores = registrarUsuario($nombre, $correo, $contrasena);
        }
        if ($errores) {
            responder(['ok' => false, 'errores' => $errores], 422);
        }

        iniciarSesionUsuario(['nombre' => $nombre, 'correo' => $correo], false);
        responder(['ok' => true, 'usuario' => usuarioActual()], 201);
        break;

    case 'logout':
        cerrarSesionUsuario();
        responder(['ok' => true]);
        break;

    default:
        responder(['ok' => false, 'errores' => ['general' => 'Acción desconocida.']], 400);
}
