const {test}=require('node:test');
const assert=require('node:assert/strict');
const util=require('../shared/formatacao');
const {abrirBanco}=require('../src/database/conexao');
const {criarApp}=require('../src/app');

test('Valores brasileiros e quantidade são interpretados sem cortar casas ou separadores',()=>{
  for(const [entrada,esperado] of [['1.200,50',120050],['1200,50',120050],['1200.50',120050],['1.200',120000],['R$ 1.200,50',120050],['0,00',0],['0.01',1]])assert.equal(util.centavos(entrada),esperado);
  for(const entrada of ['1.20050','1,234','-20','1.20,50','abc','',NaN,Infinity])assert.throws(()=>util.centavos(entrada));
  assert.equal(util.quantidade('12,5'),12.5);assert.equal(util.quantidade('0.125'),0.125);
  for(const q of ['0','-1','1,2345','1.000.000'])assert.throws(()=>util.quantidade(q));
});
test('Atraso considera o prazo e a conclusão, com a data de Brasília',()=>{
  assert.equal(util.atraso({prazo:'2026-11-10',status:'Pendente'},'2026-11-22'),12);
  assert.equal(util.atraso({prazo:'2026-11-10',status:'Concluído'},'2026-11-22'),0);
  assert.equal(util.atraso({prazo:'2026-11-22',status:'Em andamento'},'2026-11-22'),0);
  assert.equal(util.hoje(new Date('2026-11-23T01:00:00Z')),'2026-11-22');
});

test('Melhorias de cadastro e acompanhamento pela API',async t=>{
  const db=abrirBanco(':memory:');const servidor=criarApp(db).listen(0,'127.0.0.1');
  await new Promise(r=>servidor.once('listening',r));
  const base='http://127.0.0.1:'+servidor.address().port+'/api';let cookie,cliente,servico;
  async function req(rota,method='GET',body,sessao=cookie) {
    const r=await fetch(base+rota,{method,headers:{'Content-Type':'application/json',...(sessao?{cookie:sessao}:{})},body:body===undefined?undefined:JSON.stringify(body)});
    return {status:r.status,body:r.status===204?null:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};
  }
  const contato={nome:'José Teste',telefone:'(19) 90000-0000',email:'jose@example.com',endereco:'Rua A, 10, Campinas'};
  const trabalho=()=>({cliente_id:cliente.id,descricao:'Instalação com acabamento',prazo:'2026-11-10',valor:'1.200,50',endereco_servico:'Rua B, 20',tipo_servico:'Instalação',material:'Alumínio',quantidade:'15',unidade:'m',valor_unitario:'80,00'});
  try {
    cookie=(await req('/auth/cadastro','POST',{nome:'Conta melhorias',email:'melhorias@example.com',senha:'Senha123!'})).cookie;
    await t.test('Endereço do cliente é gravado e consultado',async()=>{const r=await req('/clientes','POST',contato);assert.equal(r.status,201);cliente=r.body;assert.equal((await req('/clientes')).body[0].endereco,contato.endereco);});
    await t.test('Cliente repetido com variação de nome e telefone é bloqueado',async()=>{assert.equal((await req('/clientes','POST',{...contato,nome:'  JOSE   TESTE ',telefone:'19900000000'})).status,409);assert.equal((await req('/clientes')).body.length,1);});
    await t.test('Editar o próprio cliente não é duplicidade; homônimo com outro contato é permitido',async()=>{assert.equal((await req('/clientes/'+cliente.id,'PUT',contato)).status,200);assert.equal((await req('/clientes','POST',{...contato,telefone:'19999999999',email:'outro@example.com'})).status,201);});
    await t.test('Endereço e dados opcionais do serviço persistem; total é calculado no servidor',async()=>{const r=await req('/servicos','POST',trabalho());assert.equal(r.status,201);servico=r.body;assert.equal(servico.valor,1200);assert.equal(servico.valor_unitario,80);assert.equal(servico.endereco_servico,'Rua B, 20');assert.equal(servico.material,'Alumínio');assert.equal(servico.tipo_servico,'Instalação');assert.equal(servico.quantidade,15);assert.equal(servico.unidade,'m');assert.equal((await req('/servicos')).body[0].endereco_servico,'Rua B, 20');});
    await t.test('Serviço idêntico é bloqueado e serviço em outra data é permitido',async()=>{assert.equal((await req('/servicos','POST',{...trabalho(),descricao:'  INSTALACAO   COM ACABAMENTO  '})).status,409);assert.equal((await req('/servicos','POST',{...trabalho(),prazo:'2026-12-03'})).status,201);});
    await t.test('Editar mantém os campos e respeita duplicidades',async()=>{assert.equal((await req('/servicos/'+servico.id,'PUT',trabalho())).status,200);const outro=(await req('/servicos')).body.find(s=>s.id!==servico.id);assert.equal((await req('/servicos/'+outro.id,'PUT',trabalho())).status,409);});
    await t.test('Valor manual brasileiro e descrição de 110 caracteres são preservados',async()=>{const r=await req('/servicos','POST',{cliente_id:cliente.id,descricao:'a'.repeat(110),prazo:'2026-12-04',valor:'1.200,50'});assert.equal(r.status,201);assert.equal(r.body.descricao.length,110);assert.equal(r.body.valor,1200.5);assert.equal(r.body.quantidade,null);});
    await t.test('Descrição de 1.000 caracteres é aceita e excesso é recusado sem salvar',async()=>{const d={cliente_id:cliente.id,descricao:'b'.repeat(1000),prazo:'2026-12-05',valor:10};assert.equal((await req('/servicos','POST',d)).status,201);const antes=(await req('/servicos')).body.length;assert.equal((await req('/servicos','POST',{...d,descricao:'b'.repeat(1001)})).status,400);assert.equal((await req('/servicos')).body.length,antes);});
    await t.test('Valores inválidos, quantidade sem precisão permitida e unidade desconhecida são recusados',async()=>{for(const d of [{valor:'1.20050'},{quantidade:0},{quantidade:'1,1234'},{unidade:'qualquer'},{valor_unitario:10},{quantidade:1,valor_unitario:-1}]){const r=await req('/servicos','POST',{cliente_id:cliente.id,descricao:'Inválido',prazo:'2026-12-07',valor:1,...d});assert.equal(r.status,400,JSON.stringify(d));}});
    await t.test('Medição fracionada funciona e total excedente é rejeitado',async()=>{const d={...trabalho(),prazo:'2026-12-08',quantidade:'2,5',unidade:'hora',valor_unitario:'50,10',valor:1};assert.equal((await req('/servicos','POST',d)).body.valor,125.25);assert.equal((await req('/servicos','POST',{...d,quantidade:'1000000',valor_unitario:'99.999.999,99'})).status,400);});
    await t.test('Serviço antigo fica atrasado, aparece no filtro e sai após a conclusão',async()=>{let r=await req('/servicos?atrasados=1');assert.equal(r.body.length,1);assert.equal(r.body[0].atrasado,true);assert((await req('/resumo')).body.atrasados===1);await req('/servicos/'+servico.id,'PATCH',{status:'Concluído'});r=await req('/servicos?atrasados=1');assert.deepEqual(r.body,[]);assert.equal((await req('/resumo')).body.atrasados,0);});
    await t.test('Busca encontra local, tipo e material',async()=>{for(const busca of ['Rua B','Alumínio','Instalação'])assert((await req('/servicos?busca='+encodeURIComponent(busca))).body.length>0);});
    await t.test('Dados iguais em contas diferentes permanecem separados',async()=>{const outra=(await req('/auth/cadastro','POST',{nome:'Outra conta',email:'outra-melhoria@example.com',senha:'Senha123!'})).cookie;assert.equal((await req('/clientes','POST',contato,outra)).status,201);assert.equal((await req('/servicos','GET',undefined,outra)).body.length,0);});
  }finally{await new Promise(r=>servidor.close(r));db.close();}
});
