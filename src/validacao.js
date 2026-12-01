function falhar(mensagem, status = 400) {
  const erro = new Error(mensagem); erro.status = status; throw erro;
}
function texto(valor, campo, max, obrigatorio = true) {
  if (valor === undefined && !obrigatorio) return '';
  if (typeof valor !== 'string') falhar('Confira o campo ' + campo + '.');
  const limpo = valor.trim();
  if ((obrigatorio && !limpo) || limpo.length > max) falhar('Confira o campo ' + campo + '.');
  return limpo;
}
function email(valor, obrigatorio = true) {
  const limpo = texto(valor, 'e-mail', 100, obrigatorio).toLowerCase();
  if (limpo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpo)) falhar('Informe um e-mail válido.');
  return limpo;
}
function id(valor) {
  if (!/^[1-9]\d*$/.test(String(valor)) || !Number.isSafeInteger(Number(valor))) falhar('Identificador inválido.');
  return Number(valor);
}
function dadosCliente(body) {
  return {nome: texto(body.nome, 'nome', 80), telefone: texto(body.telefone, 'telefone', 20, false), email: email(body.email, false),endereco:texto(body.endereco,'endereço',240,false)};
}
function dadosServico(body) {
  const cliente_id = id(body.cliente_id);
  const descricao = texto(body.descricao, 'descrição (até 1.000 caracteres)', 1000);
  const prazo = texto(body.prazo, 'prazo', 10);
  const data = new Date(prazo + 'T12:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(prazo) || Number.isNaN(data.getTime()) || data.toISOString().slice(0,10) !== prazo) falhar('Informe uma data válida.');
  const util=require('../shared/formatacao');
  let qtd,unitario,total;
  try {
    qtd=util.quantidade(body.quantidade);
    unitario=body.valor_unitario===undefined || body.valor_unitario===null || body.valor_unitario===''?null:util.centavos(body.valor_unitario);
    if(unitario!==null && qtd===null)falhar('Informe a quantidade para calcular pelo valor unitário.');
    total=unitario!==null?Math.round(unitario*Math.round(qtd*1000)/1000):util.centavos(body.valor);
    if(total>9999999999)falhar('O valor total ultrapassa o limite de R$ 99.999.999,99.');
  }catch(erro){falhar(erro.message);}
  const unidade=body.unidade===undefined?'un':texto(body.unidade,'unidade',12);
  if(!['un','m','m²','hora','dia','kg','litro','serviço'].includes(unidade))falhar('Selecione uma unidade de medida válida.');
  return {cliente_id,descricao,prazo,valor_centavos:total,endereco_servico:texto(body.endereco_servico,'local do serviço',240,false),tipo_servico:texto(body.tipo_servico,'tipo de serviço',80,false),material:texto(body.material,'material',120,false),quantidade:qtd,unidade,valor_unitario_centavos:unitario};
}
module.exports = { falhar, texto, email, id, dadosCliente, dadosServico };
