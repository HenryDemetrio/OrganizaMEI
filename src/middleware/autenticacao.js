const { createHash } = require('node:crypto');
const hashToken = token => createHash('sha256').update(token).digest('hex');
function autenticar(db) {
  return (req, res, next) => {
    const cookie = (req.headers.cookie || '').split(';').map(p => p.trim()).find(p => p.startsWith('organizamei_sessao='));
    const token = cookie ? cookie.slice('organizamei_sessao='.length) : '';
    const usuario = db.prepare(`SELECT u.id, u.nome, u.email FROM sessoes s
      JOIN usuarios u ON u.id=s.usuario_id WHERE s.token_hash=? AND s.expira_em>?`).get(hashToken(token), Date.now());
    if (!usuario) return res.status(401).json({erro:'Entre na sua conta para continuar.'});
    req.usuario = usuario; req.tokenHash = hashToken(token); next();
  };
}
module.exports = { autenticar, hashToken };
