const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const {criarApp}=require('../src/app');
const {abrirBanco}=require('../src/database/conexao');

test('Integração da API com SQLite',async t=>{
  const pasta=mkdtempSync(path.join(tmpdir(),'organizamei-teste-'));
  const arquivo=path.join(pasta,'teste.sqlite');
  let db=abrirBanco(arquivo),servidor=criarApp(db).listen(0,'127.0.0.1');
  await new Promise(r=>servidor.once('listening',r));
  let base='http://127.0.0.1:'+servidor.address().port;
  const fechar=()=>new Promise(r=>servidor.close(r));
  async function req(rota,method='GET',body,cookie,extra={}) {
    const r=await fetch(base+'/api'+rota,{method,headers:{'Content-Type':'application/json',...(cookie?{cookie}:{}),...extra},body:body===undefined?undefined:JSON.stringify(body)});
    return {status:r.status,body:r.status===204?null:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};
  }
  let cookieA,cookieB,cliente,servico;
  try {
    await t.test('Banco conectado',async()=>{assert.deepEqual((await req('/health')).body,{status:'ok',banco:'conectado'});});
    await t.test('Consulta sem sessão retorna 401',async()=>{assert.equal((await req('/clientes')).status,401);});
    await t.test('Cadastro inválido é recusado',async()=>{assert.equal((await req('/auth/cadastro','POST',{nome:'A',email:'invalido',senha:'1'})).status,400);});
    await t.test('Cadastro cria conta e cookie HttpOnly',async()=>{
      const r=await fetch(base+'/api/auth/cadastro',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({nome:'Conta A',email:'a@example.com',senha:'Senha123!'})});
      assert.equal(r.status,201);assert.match(r.headers.get('set-cookie'),/HttpOnly/);cookieA=r.headers.get('set-cookie').split(';')[0];
    });
    await t.test('Senha não é salva em texto',async()=>{const u=db.prepare('SELECT senha_hash FROM usuarios').get();assert(!u.senha_hash.includes('Senha123!'));});
    await t.test('E-mail duplicado retorna 409',async()=>{assert.equal((await req('/auth/cadastro','POST',{nome:'Conta A',email:'A@example.com',senha:'Senha123!'})).status,409);});
    await t.test('Senha incorreta retorna 401',async()=>{assert.equal((await req('/auth/login','POST',{email:'a@example.com',senha:'errada'})).status,401);});
    await t.test('Login correto e consulta da conta',async()=>{cookieA=(await req('/auth/login','POST',{email:'a@example.com',senha:'Senha123!'})).cookie;assert.equal((await req('/auth/me','GET',undefined,cookieA)).body.nome,'Conta A');});
    await t.test('Cliente é gravado no banco',async()=>{const r=await req('/clientes','POST',{nome:'Cliente A',telefone:'190000000',email:'cliente@example.com'},cookieA);assert.equal(r.status,201);cliente=r.body;assert.equal(db.prepare('SELECT nome FROM clientes WHERE id=?').get(cliente.id).nome,'Cliente A');});
    await t.test('Consulta e edição de cliente',async()=>{assert.equal((await req('/clientes','GET',undefined,cookieA)).body.length,1);assert.equal((await req('/clientes/'+cliente.id,'PUT',{nome:'Cliente atualizado',telefone:'',email:''},cookieA)).status,200);});
    await t.test('Serviço cadastrado e relacionado ao cliente',async()=>{const r=await req('/servicos','POST',{cliente_id:cliente.id,descricao:'Instalação',prazo:'2026-10-29',valor:123.45},cookieA);assert.equal(r.status,201);servico=r.body;assert.equal(servico.valor_centavos,12345);});
    await t.test('Data inexistente e valor negativo são recusados',async()=>{
      for(const d of [{prazo:'2026-02-30',valor:10},{prazo:'2026-10-29',valor:-1},{prazo:'2026-10-29',valor:1.234}])assert.equal((await req('/servicos','POST',{cliente_id:cliente.id,descricao:'Inválido',...d},cookieA)).status,400);
    });
    await t.test('Situação e pagamento atualizam o resumo',async()=>{assert.equal((await req('/servicos/'+servico.id,'PATCH',{status:'Em andamento',pago:true},cookieA)).status,200);const r=(await req('/resumo','GET',undefined,cookieA)).body;assert.equal(r.andamento,1);assert.equal(r.pendente,0);});
    await t.test('Situação inválida e pagamento em texto são recusados',async()=>{for(const d of [{status:'Qualquer'},{pago:'sim'}])assert.equal((await req('/servicos/'+servico.id,'PATCH',d,cookieA)).status,400);});
    await t.test('Busca por cliente e filtro de situação',async()=>{assert.equal((await req('/servicos?busca=ATUALIZADO&status=Em%20andamento','GET',undefined,cookieA)).body.length,1);assert.equal((await req('/servicos?status=Concluído','GET',undefined,cookieA)).body.length,0);});
    await t.test('Cliente com serviço não pode ser excluído',async()=>{assert.equal((await req('/clientes/'+cliente.id,'DELETE',undefined,cookieA)).status,409);});
    await t.test('Segunda conta começa sem dados',async()=>{cookieB=(await req('/auth/cadastro','POST',{nome:'Conta B',email:'b@example.com',senha:'Senha123!'})).cookie;assert.deepEqual((await req('/clientes','GET',undefined,cookieB)).body,[]);assert.deepEqual((await req('/servicos','GET',undefined,cookieB)).body,[]);});
    await t.test('Outra conta não pode editar ou remover registros',async()=>{assert.equal((await req('/clientes/'+cliente.id,'PUT',{nome:'Outra conta',telefone:'',email:''},cookieB)).status,404);assert.equal((await req('/servicos/'+servico.id,'DELETE',undefined,cookieB)).status,404);});
    await t.test('Outra conta não pode vincular cliente alheio',async()=>{assert.equal((await req('/servicos','POST',{cliente_id:cliente.id,descricao:'Teste',prazo:'2026-10-29',valor:10},cookieB)).status,400);});
    await t.test('Relacionamento também é protegido no SQL',async()=>{const outro=db.prepare('SELECT id FROM usuarios WHERE email=?').get('b@example.com');assert.throws(()=>db.prepare('INSERT INTO servicos(usuario_id,cliente_id,descricao,prazo,valor_centavos) VALUES(?,?,?,?,?)').run(outro.id,cliente.id,'Teste','2026-10-29',100));});
    await t.test('Alterações vindas de outra origem são recusadas',async()=>{assert.equal((await req('/clientes','POST',{nome:'Teste'},cookieA,{Origin:'https://outro.example'})).status,403);});
    await t.test('Parâmetros SQL não executam texto de injeção',async()=>{assert.equal((await req('/clientes/1%20OR%201=1','DELETE',undefined,cookieA)).status,400);});
    await t.test('Edição completa de serviço mantém situação e pagamento',async()=>{const r=await req('/servicos/'+servico.id,'PUT',{cliente_id:cliente.id,descricao:'Instalação revisada',prazo:'2026-10-30',valor:200},cookieA);assert.equal(r.body.valor,200);assert.equal(r.body.pago,true);});
    await t.test('Dados e sessão persistem após reabrir o banco e a API',async()=>{
      await fechar();db.close();db=abrirBanco(arquivo);servidor=criarApp(db).listen(0,'127.0.0.1');await new Promise(r=>servidor.once('listening',r));base='http://127.0.0.1:'+servidor.address().port;
      assert.equal((await req('/servicos','GET',undefined,cookieA)).body[0].descricao,'Instalação revisada');
    });
    await t.test('Exclusão de serviço libera exclusão de cliente',async()=>{assert.equal((await req('/servicos/'+servico.id,'DELETE',undefined,cookieA)).status,204);assert.equal((await req('/clientes/'+cliente.id,'DELETE',undefined,cookieA)).status,204);assert.equal((await req('/resumo','GET',undefined,cookieA)).body.clientes,0);});
    await t.test('Logout invalida a sessão no servidor',async()=>{assert.equal((await req('/auth/logout','POST',undefined,cookieA)).status,204);assert.equal((await req('/clientes','GET',undefined,cookieA)).status,401);});
    await t.test('Sessão expirada perde acesso',async()=>{db.prepare('UPDATE sessoes SET expira_em=0').run();assert.equal((await req('/clientes','GET',undefined,cookieB)).status,401);});
  }finally{await fechar();db.close();rmSync(pasta,{recursive:true,force:true});}
});
