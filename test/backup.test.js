const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const {abrirBanco}=require('../src/database/conexao');
const {criarBackup}=require('../scripts/backup');

test('Backup mantém os dados e pode ser aberto como banco restaurado',()=>{
  const pasta=mkdtempSync(path.join(tmpdir(),'organizamei-backup-'));
  let origem,copia;
  try {
    const arquivo=path.join(pasta,'original.sqlite'),destino=path.join(pasta,'copia.sqlite');
    origem=abrirBanco(arquivo);
    origem.prepare('INSERT INTO usuarios(nome,email,senha_hash) VALUES(?,?,?)').run('Conta teste','backup@example.com','hash-teste');
    origem.prepare('INSERT INTO clientes(usuario_id,nome) VALUES(1,?)').run('Cliente preservado');
    origem.prepare('INSERT INTO servicos(usuario_id,cliente_id,descricao,prazo,valor_centavos) VALUES(1,1,?,?,?)').run('Serviço preservado','2026-12-03',12345);
    assert.equal(criarBackup({arquivo,destino}),destino);
    origem.prepare('UPDATE clientes SET nome=? WHERE id=1').run('Mudança posterior');
    copia=abrirBanco(destino);
    assert.equal(copia.prepare('SELECT nome FROM clientes WHERE id=1').get().nome,'Cliente preservado');
    assert.equal(copia.prepare('SELECT valor_centavos FROM servicos WHERE id=1').get().valor_centavos,12345);
    assert.equal(origem.prepare('SELECT nome FROM clientes WHERE id=1').get().nome,'Mudança posterior');
    assert.deepEqual(copia.prepare('PRAGMA foreign_key_check').all(),[]);
  } finally {copia?.close();origem?.close();rmSync(pasta,{recursive:true,force:true});}
});
test('Backup recusa sobrescrever uma cópia existente',()=>{
  const pasta=mkdtempSync(path.join(tmpdir(),'organizamei-backup-'));
  try {
    const arquivo=path.join(pasta,'original.sqlite'),destino=path.join(pasta,'copia.sqlite');
    abrirBanco(arquivo).close();
    criarBackup({arquivo,destino});
    assert.throws(()=>criarBackup({arquivo,destino}),/já existe/);
  } finally {rmSync(pasta,{recursive:true,force:true});}
});
