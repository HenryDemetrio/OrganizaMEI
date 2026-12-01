const {falhar}=require('./validacao');
const normalizar=valor=>String(valor??'').normalize('NFD').replace(/\p{M}/gu,'').trim().replace(/\s+/g,' ').toLocaleLowerCase('pt-BR');
function conferirClienteDuplicado(db,usuario,d,ignorar=0) {
  const igual=db.prepare('SELECT * FROM clientes WHERE usuario_id=? AND id<>?').all(usuario,ignorar).some(c=>{
    if(normalizar(c.nome)!==normalizar(d.nome))return false;
    const telefone=String(d.telefone).replace(/\D/g,''),salvo=String(c.telefone).replace(/\D/g,'');
    if(telefone && salvo===telefone)return true;
    if(d.email && normalizar(c.email)===normalizar(d.email))return true;
    return !telefone && !salvo && !d.email && !c.email && normalizar(c.endereco)===normalizar(d.endereco);
  });
  if(igual)falhar('Já existe um cliente com esse nome e contato. Confira a lista antes de cadastrar novamente.',409);
}
function conferirServicoDuplicado(db,usuario,d,ignorar=0) {
  const campos=['descricao','endereco_servico','tipo_servico','material','unidade'];
  const igual=db.prepare('SELECT * FROM servicos WHERE usuario_id=? AND cliente_id=? AND prazo=? AND id<>?').all(usuario,d.cliente_id,d.prazo,ignorar).some(s=>
    campos.every(c=>normalizar(s[c])===normalizar(d[c])) && s.valor_centavos===d.valor_centavos && s.quantidade===d.quantidade && s.valor_unitario_centavos===d.valor_unitario_centavos);
  if(igual)falhar('Este serviço já está cadastrado para esse cliente e prazo. Confira a lista antes de salvar novamente.',409);
}
module.exports={conferirClienteDuplicado,conferirServicoDuplicado};
