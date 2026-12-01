const porId = id => document.getElementById(id);
const moeda = Formatacao.moeda;
const escapar = texto => String(texto).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let clientes = [], servicos = [], consulta = 0;
let aviso;
function avisar(texto) {
  clearTimeout(aviso); porId('mensagem').textContent = texto;
  aviso = setTimeout(()=>{porId('mensagem').textContent='';},6000);
}
async function atualizarResumo() {
  const r = await api('/resumo');
  porId('totalClientes').textContent=r.clientes;
  porId('totalAndamento').textContent=r.andamento;
  porId('valorPendente').textContent=moeda(r.pendente);
  porId('totalAtrasados').textContent=r.atrasados;
}
async function atualizarClientes() {
  clientes = await api('/clientes');
  const selecionado=porId('clienteServico').value;
  porId('listaClientes').replaceChildren();
  porId('clienteServico').replaceChildren(new Option('Selecione um cliente',''));
  porId('vazioClientes').hidden=clientes.length>0;
  clientes.forEach(c=>{
    const li=document.createElement('li');
    li.innerHTML='<strong>'+escapar(c.nome)+'</strong><small>'+escapar(c.telefone || 'Sem telefone')+' · '+escapar(c.email || 'Sem e-mail')+'</small>'+(c.endereco?'<small>'+escapar(c.endereco)+'</small>':'')+
      '<div><button class="acao-texto" data-editar-cliente="'+c.id+'" type="button">Editar</button> <button class="acao-texto" data-excluir-cliente="'+c.id+'" type="button">Excluir</button></div>';
    porId('listaClientes').append(li);porId('clienteServico').add(new Option(c.nome,c.id));
  });
  porId('clienteServico').value=selecionado;
}
function seloPrazo(s) {
  if(s.atrasado)return '<span class="selo-prazo">Atrasado há '+s.dias_atraso+' '+(s.dias_atraso===1?'dia':'dias')+'</span>';
  if(s.status!=='Concluído' && s.prazo===Formatacao.hoje())return '<span class="selo-prazo hoje">Vence hoje</span>';
  return '';
}
function detalhesServico(s) {
  const longa=s.descricao.length>140;
  let html='<strong>'+escapar(longa?s.descricao.slice(0,140)+'…':s.descricao)+'</strong>';
  if(longa)html+='<details><summary>Ver descrição completa</summary><p>'+escapar(s.descricao)+'</p></details>';
  for(const [rotulo,valor] of [['Tipo',s.tipo_servico],['Material',s.material],['Local',s.endereco_servico]]) {
    if(valor)html+='<small>'+rotulo+': '+escapar(valor)+'</small>';
  }
  if(s.quantidade!==null && s.quantidade!==undefined)html+='<small>'+Formatacao.numero(s.quantidade)+' '+escapar(s.unidade)+(s.valor_unitario!==null?' × '+moeda(s.valor_unitario):'')+'</small>';
  return html;
}
function seletorSituacao(s,prefixo) {
  const campo='status-'+prefixo+'-'+s.id;
  return '<label class="'+(prefixo==='tabela'?'sr-only':'')+'" for="'+campo+'">Situação'+(prefixo==='tabela'?' de '+escapar(s.descricao):'')+'</label><select id="'+campo+'" data-status="'+s.id+'">'+['Pendente','Em andamento','Concluído'].map(o=>'<option '+(s.status===o?'selected':'')+'>'+o+'</option>').join('')+'</select>';
}
function acoesServico(s) {
  return '<div class="acoes"><button class="acao-texto" data-pagamento="'+s.id+'" type="button">'+(s.pago?'Marcar pendente':'Marcar pago')+'</button><button class="acao-texto" data-editar-servico="'+s.id+'" type="button">Editar</button><button class="acao-texto" data-excluir-servico="'+s.id+'" type="button">Excluir</button></div>';
}
async function atualizarServicos() {
  const numero=++consulta;
  const filtros=new URLSearchParams({busca:porId('busca').value,status:porId('filtroStatus').value,atrasados:porId('filtroAtrasados').checked?'1':'0'});
  const dados=await api('/servicos?'+filtros);
  if(numero!==consulta)return;
  servicos=dados;
  porId('listaServicos').replaceChildren();porId('cartoesServicos').replaceChildren();porId('vazioServicos').hidden=dados.length>0;
  porId('vazioServicos').textContent=porId('busca').value || porId('filtroStatus').value || porId('filtroAtrasados').checked?'Nenhum serviço encontrado.':'Nenhum serviço cadastrado ainda.';
  dados.forEach(s=>{
    const tr=document.createElement('tr');tr.classList.toggle('atrasado',s.atrasado);
    const prazo=s.prazo.split('-').reverse().join('/');
    tr.innerHTML='<td class="servico-descricao">'+detalhesServico(s)+'</td><td>'+escapar(s.cliente_nome)+'</td><td>'+prazo+'<br>'+seloPrazo(s)+'</td><td>'+moeda(s.valor)+'</td><td>'+seletorSituacao(s,'tabela')+'</td><td>'+(s.pago?'Pago':'Pendente')+'</td><td>'+acoesServico(s)+'</td>';
    porId('listaServicos').append(tr);
    const cartao=document.createElement('article');cartao.className='servico-cartao'+(s.atrasado?' atrasado':'');
    cartao.innerHTML='<p class="cliente-cartao">'+escapar(s.cliente_nome)+'</p><div class="servico-descricao">'+detalhesServico(s)+'</div>'+seloPrazo(s)+'<dl><div><dt>Prazo</dt><dd>'+prazo+'</dd></div><div><dt>Valor total</dt><dd>'+moeda(s.valor)+'</dd></div><div><dt>Pagamento</dt><dd>'+(s.pago?'Pago':'Pendente')+'</dd></div></dl>'+seletorSituacao(s,'cartao')+acoesServico(s);
    porId('cartoesServicos').append(cartao);
  });
}
function conferirDescricao() {
  const campo=porId('descricaoServico'),tamanho=campo.value.length,excedeu=tamanho>1000;
  porId('descricaoAjuda').textContent=tamanho.toLocaleString('pt-BR')+' de 1.000 caracteres. '+(excedeu?'Reduza o texto para salvar. Nada foi cortado.':'O texto não será cortado.');
  porId('descricaoAjuda').classList.toggle('erro-campo',excedeu);
  campo.setCustomValidity(excedeu?'A descrição aceita até 1.000 caracteres. Reduza o texto para salvar.':'');campo.setAttribute('aria-invalid',String(excedeu));
  return !excedeu;
}
function recalcularTotal(exigir=false) {
  const qtd=porId('quantidadeServico').value.trim(),unitario=porId('valorUnitarioServico').value.trim();
  porId('valorServico').readOnly=false;porId('calculoAjuda').classList.remove('erro-campo');
  if(qtd && unitario) {
    try {
      const quantidade=Formatacao.quantidade(qtd),centavos=Formatacao.centavos(unitario);
      const total=Math.round(centavos*Math.round(quantidade*1000)/1000);
      if(total>9999999999)throw new Error('O valor total ultrapassa o limite de R$ 99.999.999,99.');
      porId('valorServico').value=Formatacao.valorCampo(total/100);porId('valorServico').readOnly=true;
      porId('calculoAjuda').textContent='Total calculado: '+Formatacao.numero(quantidade)+' '+porId('unidadeServico').value+' × '+moeda(centavos/100)+' = '+moeda(total/100)+'.';
      porId('valorAjuda').textContent='Total calculado a partir da quantidade e do valor por unidade.';
    }catch(erro){porId('calculoAjuda').textContent=erro.message;porId('calculoAjuda').classList.add('erro-campo');if(exigir)throw erro;}
  }else {
    porId('valorAjuda').textContent='Informe o total em reais. Ex.: 1.200,50.';
    porId('calculoAjuda').textContent='Ao preencher quantidade e valor por unidade, o total será calculado. Caso contrário, informe o total diretamente.';
    if(exigir && unitario)throw new Error('Informe a quantidade para calcular pelo valor unitário.');
    if(exigir && qtd)Formatacao.quantidade(qtd);
  }
}
async function atualizarTudo() {await Promise.all([atualizarClientes(),atualizarServicos(),atualizarResumo()]);}
function cancelarCliente() {porId('formCliente').reset();porId('clienteEditando').value='';porId('cancelarCliente').hidden=true;}
function cancelarServico() {porId('formServico').reset();porId('servicoEditando').value='';porId('cancelarServico').hidden=true;porId('tituloNovoServico').textContent='Novo serviço';porId('detalhesAdicionais').open=false;conferirDescricao();recalcularTotal();}
porId('cancelarCliente').addEventListener('click',cancelarCliente);
porId('cancelarServico').addEventListener('click',cancelarServico);

porId('formCliente').addEventListener('submit',async evento=>{
  evento.preventDefault();const botao=evento.currentTarget.querySelector('[type=submit]');botao.disabled=true;
  try {
    const id=porId('clienteEditando').value;
    await api('/clientes'+(id?'/'+id:''),{method:id?'PUT':'POST',body:JSON.stringify({nome:porId('nomeCliente').value,telefone:porId('telefoneCliente').value,email:porId('emailCliente').value,endereco:porId('enderecoCliente').value})});
    cancelarCliente();await atualizarTudo();avisar('Cliente salvo.');
  } catch(erro) {avisar(erro.message);} finally {botao.disabled=false;}
});
porId('formServico').addEventListener('submit',async evento=>{
  evento.preventDefault();const botao=evento.currentTarget.querySelector('[type=submit]');botao.disabled=true;
  try {
    const id=porId('servicoEditando').value;
    if(!conferirDescricao()) {porId('descricaoServico').reportValidity();return;}
    recalcularTotal(true);Formatacao.centavos(porId('valorServico').value);
    await api('/servicos'+(id?'/'+id:''),{method:id?'PUT':'POST',body:JSON.stringify({cliente_id:Number(porId('clienteServico').value),descricao:porId('descricaoServico').value,prazo:porId('prazoServico').value,valor:porId('valorServico').value,endereco_servico:porId('enderecoServico').value,tipo_servico:porId('tipoServico').value,material:porId('materialServico').value,quantidade:porId('quantidadeServico').value,unidade:porId('unidadeServico').value,valor_unitario:porId('valorUnitarioServico').value})});
    cancelarServico();await atualizarTudo();avisar('Serviço salvo.');
  } catch(erro) {avisar(erro.message);} finally {botao.disabled=false;}
});
porId('listaClientes').addEventListener('click',async evento=>{
  const botao=evento.target.closest('button');if(!botao)return;
  try {
    if(botao.dataset.editarCliente) {
      const c=clientes.find(c=>c.id===Number(botao.dataset.editarCliente));
      porId('clienteEditando').value=c.id;porId('nomeCliente').value=c.nome;porId('telefoneCliente').value=c.telefone;porId('emailCliente').value=c.email;porId('enderecoCliente').value=c.endereco;porId('cancelarCliente').hidden=false;porId('nomeCliente').focus();
    } else if(botao.dataset.excluirCliente && confirm('Excluir este cliente?')) {
      await api('/clientes/'+botao.dataset.excluirCliente,{method:'DELETE'});cancelarCliente();await atualizarTudo();avisar('Cliente excluído.');
    }
  }catch(erro){avisar(erro.message);}
});
porId('acompanhamento').addEventListener('change',async evento=>{
  const id=evento.target.dataset.status;if(!id)return;
  evento.target.disabled=true;
  try{await api('/servicos/'+id,{method:'PATCH',body:JSON.stringify({status:evento.target.value})});await Promise.all([atualizarServicos(),atualizarResumo()]);avisar('Situação atualizada.');}
  catch(erro){avisar(erro.message);await atualizarServicos().catch(()=>{});}
});
porId('acompanhamento').addEventListener('click',async evento=>{
  const b=evento.target.closest('button');if(!b)return;
  try{
    if(b.dataset.pagamento){
      b.disabled=true;const s=servicos.find(s=>s.id===Number(b.dataset.pagamento));
      await api('/servicos/'+s.id,{method:'PATCH',body:JSON.stringify({pago:!s.pago})});await Promise.all([atualizarServicos(),atualizarResumo()]);avisar('Pagamento atualizado.');
    }else if(b.dataset.editarServico){
      const s=servicos.find(s=>s.id===Number(b.dataset.editarServico));
      porId('servicoEditando').value=s.id;porId('clienteServico').value=s.cliente_id;porId('descricaoServico').value=s.descricao;porId('prazoServico').value=s.prazo;porId('valorServico').value=Formatacao.valorCampo(s.valor);porId('enderecoServico').value=s.endereco_servico;porId('tipoServico').value=s.tipo_servico;porId('materialServico').value=s.material;porId('quantidadeServico').value=s.quantidade===null?'':String(s.quantidade).replace('.',',');porId('unidadeServico').value=s.unidade;porId('valorUnitarioServico').value=s.valor_unitario===null?'':Formatacao.valorCampo(s.valor_unitario);porId('detalhesAdicionais').open=Boolean(s.tipo_servico || s.material || s.quantidade);conferirDescricao();recalcularTotal();porId('cancelarServico').hidden=false;porId('tituloNovoServico').textContent='Editar serviço';location.hash='servicos';porId('descricaoServico').focus();
    }else if(b.dataset.excluirServico && confirm('Excluir este serviço?')){
      await api('/servicos/'+b.dataset.excluirServico,{method:'DELETE'});cancelarServico();await atualizarTudo();avisar('Serviço excluído.');
    }
  }catch(erro){avisar(erro.message);b.disabled=false;}
});
let espera;
porId('busca').addEventListener('input',()=>{clearTimeout(espera);espera=setTimeout(()=>atualizarServicos().catch(e=>avisar(e.message)),200);});
porId('filtroStatus').addEventListener('change',()=>atualizarServicos().catch(e=>avisar(e.message)));
porId('sair').addEventListener('click',async()=>{
  try{await api('/auth/logout',{method:'POST'});location.replace('login.html?saiu=1');}catch(erro){avisar(erro.message);}
});
async function iniciar(){
  try{const usuario=await api('/auth/me');porId('nomeConta').textContent=usuario.nome;await atualizarTudo();porId('aplicacao').hidden=false;}
  catch(erro){avisar(erro.message);}
}
iniciar();
window.addEventListener('pageshow',evento=>{
  if(evento.persisted){porId('aplicacao').hidden=true;iniciar();}
});

porId('descricaoServico').addEventListener('input',conferirDescricao);
for(const id of ['quantidadeServico','valorUnitarioServico','unidadeServico'])porId(id).addEventListener('input',()=>recalcularTotal());
for(const id of ['valorServico','valorUnitarioServico'])porId(id).addEventListener('blur',()=>{
  if(!porId(id).value.trim())return;
  try {porId(id).value=Formatacao.valorCampo(Formatacao.centavos(porId(id).value)/100);}catch{/* A mensagem é exibida ao salvar, sem alterar o texto digitado. */}
});
porId('usarEnderecoCliente').addEventListener('click',()=>{
  const cliente=clientes.find(c=>c.id===Number(porId('clienteServico').value));
  if(!cliente)return avisar('Selecione um cliente primeiro.');
  if(!cliente.endereco)return avisar('Esse cliente ainda não tem endereço cadastrado.');
  porId('enderecoServico').value=cliente.endereco;
});
porId('filtroAtrasados').addEventListener('change',()=>atualizarServicos().catch(e=>avisar(e.message)));
