<?php
// Reçoit les messages du formulaire de contact et les envoie par mail.
// L'adresse de destination est dans contact-config.php, ignoré par git
// car le dépôt est public. Contenu de ce fichier :
//   return array('to' => 'adresse@exemple.fr');  (après la balise PHP ouvrante)

header('Content-Type: application/json; charset=utf-8');

function reply($status, $ok) {
    http_response_code($status);
    echo json_encode(array('ok' => $ok));
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') reply(405, false);

// Exiger du JSON empêche un autre site de poster ici avec un simple formulaire
$type = isset($_SERVER['CONTENT_TYPE']) ? $_SERVER['CONTENT_TYPE'] : '';
if (stripos($type, 'application/json') !== 0) reply(415, false);

$data = json_decode(file_get_contents('php://input'), true);
$message = isset($data['message']) && is_string($data['message']) ? trim($data['message']) : '';

// Champ piège invisible : seul un robot le remplit. On fait semblant d'accepter.
if (!empty($data['website'])) reply(200, true);

if ($message === '' || strlen($message) > 20000) reply(400, false);

$configFile = __DIR__ . '/contact-config.php';
if (!is_file($configFile)) reply(500, false);
$config = require $configFile;

$subject = '=?UTF-8?B?' . base64_encode('Nouveau message depuis hellowizz.fr') . '?=';
$headers = implode("\r\n", array(
    'From: Hellowizz <noreply@hellowizz.fr>',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
));

$sent = mail($config['to'], $subject, chunk_split(base64_encode($message)), $headers);
reply($sent ? 200 : 500, (bool) $sent);
