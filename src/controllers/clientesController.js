const {id,dadosCliente,falhar} = require('../validacao');
const {conferirClienteDuplicado}=require('../duplicidade');
module.exports = db => ({
  listar(req,res) {res.json(db.prepare('SELECT id,nome,telefone,email,endereco FROM clientes WHERE usuario_id=? ORDER BY nome COLLATE NOCASE').all(req.usuario.id));},
  cadastrar(req,res) {
    const d=dadosCliente(req.body);
    conferirClienteDuplicado(db,req.usuario.id,d);
    const r=db.prepare('INSERT INTO clientes(usuario_id,nome,telefone,email,endereco) VALUES(?,?,?,?,?)').run(req.usuario.id,d.nome,d.telefone,d.email,d.endereco);
    res.status(201).json({id:Number(r.lastInsertRowid),...d});
  },
  editar(req,res) {
    const codigo=id(req.params.id), d=dadosCliente(req.body);
    if(!db.prepare('SELECT id FROM clientes WHERE id=? AND usuario_id=?').get(codigo,req.usuario.id))falhar('Cliente não encontrado.',404);
    conferirClienteDuplicado(db,req.usuario.id,d,codigo);
    const r=db.prepare('UPDATE clientes SET nome=?,telefone=?,email=?,endereco=? WHERE id=? AND usuario_id=?').run(d.nome,d.telefone,d.email,d.endereco,codigo,req.usuario.id);
    if (!r.changes) falhar('Cliente não encontrado.',404);
    res.json({id:codigo,...d});
  },
  excluir(req,res) {
    const codigo=id(req.params.id);
    if (!db.prepare('SELECT id FROM clientes WHERE id=? AND usuario_id=?').get(codigo,req.usuario.id)) falhar('Cliente não encontrado.',404);
    if (db.prepare('SELECT id FROM servicos WHERE cliente_id=? AND usuario_id=?').get(codigo,req.usuario.id)) falhar('Este cliente tem serviços cadastrados. Exclua os serviços antes de remover o cliente.',409);
    db.prepare('DELETE FROM clientes WHERE id=? AND usuario_id=?').run(codigo,req.usuario.id);res.status(204).end();
  }
});
