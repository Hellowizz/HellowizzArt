// Chargé uniquement par `yarn start` : simule contact.php en local.
// Aucun mail n'est envoyé, le message s'affiche dans le terminal.
module.exports = function (app) {
  app.post('/contact.php', (req, res) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      let message = '';
      try {
        message = String(JSON.parse(body).message || '').trim();
      } catch (e) { /* corps invalide : traité comme un message vide */ }

      if (!message) {
        res.status(400).json({ ok: false });
        return;
      }
      console.log(`\n--- Message de contact (simulation, aucun mail envoyé) ---\n${message}\n---\n`);
      res.json({ ok: true });
    });
  });
};
