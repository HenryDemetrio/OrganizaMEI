const { randomBytes, scryptSync, timingSafeEqual } = require('node:crypto');
const { texto, email, falhar } = require('../validacao');
const { hashToken } = require('../middleware/autenticacao');

function gerarHash(senha) {
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + scryptSync(senha, salt, 64).toString('hex');
}
function conferirSenha(senha, salvo) {
  const [salt, hash] = salvo.split(':');
  return timingSafeEqual(Buffer.from(hash, 'hex'), scryptSync(senha, salt, 64));
}
function controllers(db) {
  function iniciarSessao(res, usuario) {
    const token = randomBytes(32).toString('hex');
    db.prepare('DELETE FROM sessoes WHERE expira_em<=?').run(Date.now());
    db.prepare('INSERT INTO sessoes(token_hash, usuario_id, expira_em) VALUES(?,?,?)').run(hashToken(token), usuario.id, Date.now()+8*60*60*1000);
    res.cookie('organizamei_sessao', token, {httpOnly:true, sameSite:'strict', secure:process.env.COOKIE_SECURE==='true', maxAge:8*60*60*1000, path:'/'});
  }
  return {
    cadastrar(req,res) {
      const nome = texto(req.body.nome, 'nome', 80);
      if (nome.length < 2) falhar('Informe seu nome.');
      const endereco = email(req.body.email);
      const senha = texto(req.body.senha, 'senha', 128);
      if (senha.length < 8) falhar('Use uma senha com pelo menos 8 caracteres.');
      if (db.prepare('SELECT id FROM usuarios WHERE email=?').get(endereco)) falhar('Este e-mail já está cadastrado.',409);
      const resultado = db.prepare('INSERT INTO usuarios(nome,email,senha_hash) VALUES(?,?,?)').run(nome,endereco,gerarHash(senha));
      const usuario = {id:Number(resultado.lastInsertRowid),nome,email:endereco};
      iniciarSessao(res, usuario); res.status(201).json(usuario);
    },
    entrar(req,res) {
      const endereco = email(req.body.email);
      const senha = texto(req.body.senha, 'senha', 128);
      const usuario = db.prepare('SELECT * FROM usuarios WHERE email=?').get(endereco);
      if (!usuario || !conferirSenha(senha, usuario.senha_hash)) falhar('E-mail ou senha incorretos.',401);
      iniciarSessao(res,usuario); res.json({id:usuario.id,nome:usuario.nome,email:usuario.email});
    },
    atual(req,res) {res.json(req.usuario);},
    sair(req,res) {
      db.prepare('DELETE FROM sessoes WHERE token_hash=?').run(req.tokenHash);
      res.clearCookie('organizamei_sessao',{path:'/',httpOnly:true,sameSite:'strict'}); res.status(204).end();
    }
  };
}
module.exports = { controllers, gerarHash };
