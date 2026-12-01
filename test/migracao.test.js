const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mkdtempSync,rmSync,readdirSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {abrirBanco}=require('../src/database/conexao');
test('Banco antigo é atualizado sem perder cadastros e gera uma única cópia de segurança',()=>{
 const pasta=mkdtempSync(path.join(tmpdir(),'organizamei-migracao-'));const arquivo=path.join(pasta,'antigo.sqlite');let db;
 try {
  db=new DatabaseSync(arquivo);
  db.exec(`PRAGMA foreign_keys=ON;
   CREATE TABLE usuarios(id INTEGER PRIMARY KEY,nome TEXT,email TEXT,senha_hash TEXT,criado_em TEXT);
   CREATE TABLE clientes(id INTEGER PRIMARY KEY,usuario_id INTEGER REFERENCES usuarios(id),nome TEXT,telefone TEXT DEFAULT '',email TEXT DEFAULT '',criado_em TEXT,UNIQUE(id,usuario_id));
   CREATE TABLE servicos(id INTEGER PRIMARY KEY,usuario_id INTEGER REFERENCES usuarios(id),cliente_id INTEGER,descricao TEXT CHECK(length(descricao)<=100),prazo TEXT,valor_centavos INTEGER,status TEXT,pago INTEGER,criado_em TEXT,FOREIGN KEY(cliente_id,usuario_id) REFERENCES clientes(id,usuario_id));
   INSERT INTO usuarios VALUES(1,'Conta antiga','antiga@example.com','hash','2026-10-26');
   INSERT INTO clientes VALUES(7,1,'Cliente antigo','','','2026-10-26');
   INSERT INTO servicos VALUES(9,1,7,'Serviço antigo','2026-11-10',45050,'Em andamento',1,'2026-10-26');`);
  db.close();db=abrirBanco(arquivo);
  const s=db.prepare('SELECT * FROM servicos').get();assert.equal(s.id,9);assert.equal(s.valor_centavos,45050);assert.equal(s.pago,1);assert.equal(s.criado_em,'2026-10-26');assert.equal(s.endereco_servico,'');assert.equal(s.quantidade,null);
  assert.equal(db.prepare('SELECT nome,endereco FROM clientes').get().nome,'Cliente antigo');
  db.prepare('UPDATE servicos SET descricao=? WHERE id=9').run('a'.repeat(110));
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
  assert.equal(Object.values(db.prepare('PRAGMA integrity_check').get())[0],'ok');
  db.close();db=abrirBanco(arquivo);assert.equal(db.prepare('SELECT descricao FROM servicos WHERE id=9').get().descricao.length,110);
  const copias=readdirSync(path.join(pasta,'migracoes'));assert.equal(copias.length,1);
  const backup=new DatabaseSync(path.join(pasta,'migracoes',copias[0]),{readOnly:true});assert.equal(backup.prepare('SELECT descricao FROM servicos WHERE id=9').get().descricao,'Serviço antigo');backup.close();
 }finally{db?.close();rmSync(pasta,{recursive:true,force:true});}
});
