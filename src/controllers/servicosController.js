const {id,dadosServico,falhar} = require('../validacao');
const {conferirServicoDuplicado}=require('../duplicidade');
const {atraso}=require('../../shared/formatacao');
const apresentar = r => ({...r, valor:r.valor_centavos/100, valor_unitario:r.valor_unitario_centavos===null?null:r.valor_unitario_centavos/100,pago:Boolean(r.pago),atrasado:atraso(r)>0,dias_atraso:atraso(r)});
module.exports = db => {
  function encontrar(codigo,usuario) {
    const r=db.prepare('SELECT * FROM servicos WHERE id=? AND usuario_id=?').get(codigo,usuario);
    if (!r) falhar('Serviço não encontrado.',404); return r;
  }
  function conferirCliente(codigo,usuario) {
    if (!db.prepare('SELECT id FROM clientes WHERE id=? AND usuario_id=?').get(codigo,usuario)) falhar('Selecione um cliente da sua conta.');
  }
  return {
    listar(req,res) {
      const busca=String(req.query.busca || '').trim().toLocaleLowerCase('pt-BR');
      const status=String(req.query.status || '');
      const linhas=db.prepare(`SELECT s.*,c.nome AS cliente_nome FROM servicos s JOIN clientes c
        ON c.id=s.cliente_id AND c.usuario_id=s.usuario_id WHERE s.usuario_id=? ORDER BY s.prazo,s.id`).all(req.usuario.id);
      res.json(linhas.filter(r=>(!status || r.status===status) && (req.query.atrasados!=='1' || atraso(r)>0) && [r.descricao,r.cliente_nome,r.endereco_servico,r.tipo_servico,r.material].join(' ').toLocaleLowerCase('pt-BR').includes(busca)).map(apresentar));
    },
    cadastrar(req,res) {
      const d=dadosServico(req.body);conferirCliente(d.cliente_id,req.usuario.id);
      conferirServicoDuplicado(db,req.usuario.id,d);
      const r=db.prepare('INSERT INTO servicos(usuario_id,cliente_id,descricao,prazo,valor_centavos,endereco_servico,tipo_servico,material,quantidade,unidade,valor_unitario_centavos) VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(req.usuario.id,d.cliente_id,d.descricao,d.prazo,d.valor_centavos,d.endereco_servico,d.tipo_servico,d.material,d.quantidade,d.unidade,d.valor_unitario_centavos);
      res.status(201).json(apresentar(encontrar(Number(r.lastInsertRowid),req.usuario.id)));
    },
    editar(req,res) {
      const codigo=id(req.params.id);encontrar(codigo,req.usuario.id);
      const d=dadosServico(req.body);conferirCliente(d.cliente_id,req.usuario.id);
      conferirServicoDuplicado(db,req.usuario.id,d,codigo);
      db.prepare('UPDATE servicos SET cliente_id=?,descricao=?,prazo=?,valor_centavos=?,endereco_servico=?,tipo_servico=?,material=?,quantidade=?,unidade=?,valor_unitario_centavos=? WHERE id=? AND usuario_id=?').run(d.cliente_id,d.descricao,d.prazo,d.valor_centavos,d.endereco_servico,d.tipo_servico,d.material,d.quantidade,d.unidade,d.valor_unitario_centavos,codigo,req.usuario.id);
      res.json(apresentar(encontrar(codigo,req.usuario.id)));
    },
    atualizar(req,res) {
      const codigo=id(req.params.id), antigo=encontrar(codigo,req.usuario.id);
      const {status=antigo.status,pago=Boolean(antigo.pago)}=req.body;
      if (!['Pendente','Em andamento','Concluído'].includes(status)) falhar('Situação inválida.');
      if (typeof pago!=='boolean') falhar('Pagamento inválido.');
      db.prepare('UPDATE servicos SET status=?,pago=? WHERE id=? AND usuario_id=?').run(status,Number(pago),codigo,req.usuario.id);
      res.json(apresentar(encontrar(codigo,req.usuario.id)));
    },
    excluir(req,res) {
      const codigo=id(req.params.id);encontrar(codigo,req.usuario.id);
      db.prepare('DELETE FROM servicos WHERE id=? AND usuario_id=?').run(codigo,req.usuario.id);res.status(204).end();
    }
  };
};
